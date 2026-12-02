/** GET  /api/clients       — list current user's clients
 *  POST /api/clients       — create or upsert a client
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const clientSchema = z.object({
  name: z.string().trim().min(1, "Client name is required").max(120),
  email: z.string().trim().toLowerCase().email().or(z.literal("")).default(""),
  address: z.string().max(500).default(""),
  phone: z.string().max(40).default(""),
  taxId: z.string().max(60).default(""),
});

export const GET = withErrors(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);
  const search = url.searchParams.get("search")?.trim();
  const clients = await db.client.findMany({
    where: {
      ownerId: user.id,
      ...(search
        ? { OR: [{ name: { contains: search } }, { email: { contains: search } }] }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 100,
  });
  return ok(clients);
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json().catch(() => ({}));
  const v = validate(clientSchema, body);
  if (!v.ok) return v.response;

  // If user supplied an email and an existing client has the same email, update instead
  if (v.data.email) {
    const existing = await db.client.findFirst({
      where: { ownerId: user.id, email: v.data.email },
    });
    if (existing) {
      const updated = await db.client.update({ where: { id: existing.id }, data: v.data });
      return ok(updated, "Client updated");
    }
  }

  const client = await db.client.create({ data: { ownerId: user.id, ...v.data } });
  return ok(client, "Client created", 201);
});
