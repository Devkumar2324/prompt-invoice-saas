/** GET /api/business-profile  — current user's profile
 *  POST /api/business-profile — create or upsert (since users have 1 profile)
 *  PUT  /api/business-profile — update current profile
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";

const MAX_DATA_URL = 512 * 1024; // 512 KB cap on base64 image strings

const dataUrlSchema = z
  .string()
  .max(MAX_DATA_URL, "Image is too large (max 512KB)")
  .regex(/^data:(image\/(png|jpeg|jpg|webp));base64,[A-Za-z0-9+/=]+$/, "Invalid image format")
  .nullable()
  .optional();

const profileSchema = z.object({
  businessName: z.string().trim().min(1, "Business name is required").max(120),
  email: z.string().trim().toLowerCase().email().or(z.literal("")).default(""),
  address: z.string().max(500).default(""),
  phone: z.string().max(40).default(""),
  taxId: z.string().max(60).default(""),
  logoDataUrl: dataUrlSchema,
  stampDataUrl: dataUrlSchema,
  signatureDataUrl: dataUrlSchema,
  signatureName: z.string().max(80).default(""),
  signatureTitle: z.string().max(80).default(""),
  defaultTaxPercent: z.number().min(0).max(100).default(0),
  defaultCurrency: z.enum(["USD", "EUR", "GBP"]).default("USD"),
});

export const GET = withErrors(async () => {
  const user = await requireUser();
  const profile = await db.businessProfile.findUnique({
    where: { ownerId: user.id },
  });
  if (!profile) return ok(null);
  return ok(profile);
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json().catch(() => ({}));
  const v = validate(profileSchema, body);
  if (!v.ok) return v.response;

  // Upsert: one profile per user
  const profile = await db.businessProfile.upsert({
    where: { ownerId: user.id },
    create: { ownerId: user.id, ...v.data },
    update: v.data,
  });
  return ok(profile, "Business profile saved", 201);
});

export const PUT = withErrors(async (req: Request) => {
  const user = await requireUser();
  const body = await req.json().catch(() => ({}));
  const v = validate(profileSchema.partial(), body);
  if (!v.ok) return v.response;

  const existing = await db.businessProfile.findUnique({ where: { ownerId: user.id } });
  if (!existing) return fail("Business profile not found", 404);

  const updated = await db.businessProfile.update({
    where: { ownerId: user.id },
    data: v.data,
  });
  return ok(updated, "Profile updated");
});
