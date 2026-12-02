/** POST /api/auth/register — email + password registration. */
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, withErrors, validate } from "@/lib/api";
import { env } from "@/lib/env";

const schema = z.object({
  name: z.string().trim().min(1, "Name is required").max(80),
  email: z.string().trim().toLowerCase().email("A valid email is required"),
  password: z.string().min(8, "Password must be at least 8 characters").max(128),
});

export const POST = withErrors(async (req: Request) => {
  const body = await req.json().catch(() => ({}));
  const v = validate(schema, body);
  if (!v.ok) return v.response;
  const { name, email, password } = v.data;

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return fail("Email already registered", 409);

  const passwordHash = await bcrypt.hash(password, 10);
  const user = await db.user.create({
    data: {
      name,
      email,
      passwordHash,
    },
    select: { id: true, email: true, name: true, createdAt: true },
  });

  // Create a free subscription row so usage queries are simple
  await db.subscription.create({
    data: {
      userId: user.id,
      stripeCustomerId: `cust_free_${user.id}`,
      plan: "free",
      status: "active",
    },
  });

  // Return a hint that the client should call next-auth /credentials to get a session.
  return ok({ user }, "Account created. Sign in with your email and password.", 201);
});
