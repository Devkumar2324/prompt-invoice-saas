/** GET  /api/invoices       — list current user's invoices (search, status filter)
 *  POST /api/invoices       — create invoice
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { computeTotals, sanitizeItems, generateInvoiceNumber, todayISO, addDaysISO } from "@/lib/invoice";
import { enforceLimit, recordUsage } from "@/lib/usage";

const itemSchema = z.object({
  id: z.string().optional(),
  description: z.string().min(1, "Item description required"),
  qty: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

const invoiceSchema = z.object({
  invoiceNumber: z.string().trim().max(40).optional(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD").default(todayISO()),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).default(""),
  status: z.enum(["draft", "sent", "paid", "overdue"]).default("draft"),
  currency: z.enum(["USD", "EUR", "GBP"]).default("USD"),
  taxPercent: z.number().min(0).max(100).default(0),
  fromBusinessName: z.string().max(120).default(""),
  fromEmail: z.string().max(120).default(""),
  fromAddress: z.string().max(500).default(""),
  fromPhone: z.string().max(40).default(""),
  fromTaxId: z.string().max(60).default(""),
  logoDataUrl: z.string().nullable().optional(),
  stampDataUrl: z.string().nullable().optional(),
  signatureDataUrl: z.string().nullable().optional(),
  signatureName: z.string().max(80).default(""),
  signatureTitle: z.string().max(80).default(""),
  clientId: z.string().optional().nullable(),
  clientName: z.string().max(120).default(""),
  clientEmail: z.string().max(120).default(""),
  clientAddress: z.string().max(500).default(""),
  clientPhone: z.string().max(40).default(""),
  notes: z.string().max(2000).default(""),
  items: z.array(itemSchema).min(1, "At least one item is required"),
  aiSource: z.string().max(2000).optional(),
});

export const GET = withErrors(async (req: Request) => {
  const user = await requireUser();
  const url = new URL(req.url);
  const status = url.searchParams.get("status");
  const search = url.searchParams.get("search")?.trim();
  const limit = Math.min(100, Number(url.searchParams.get("limit") ?? 50));
  const cursor = url.searchParams.get("cursor");

  const where: Record<string, unknown> = { ownerId: user.id };
  if (status && ["draft", "sent", "paid", "overdue"].includes(status)) where.status = status;
  if (search) {
    where.OR = [
      { invoiceNumber: { contains: search } },
      { clientName: { contains: search } },
      { clientEmail: { contains: search } },
      { fromBusinessName: { contains: search } },
    ];
  }

  const invoices = await db.invoice.findMany({
    where: where as never,
    orderBy: { createdAt: "desc" },
    take: limit + 1,
    ...(cursor ? { skip: 1, cursor: { id: cursor } } : {}),
    include: { items: { orderBy: { id: "asc" } } },
  });

  const hasMore = invoices.length > limit;
  const data = hasMore ? invoices.slice(0, limit) : invoices;
  return ok({ items: data, nextCursor: hasMore ? data[data.length - 1]?.id : null });
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  await enforceLimit(user.id, "invoice");

  const body = await req.json().catch(() => ({}));
  const v = validate(invoiceSchema, body);
  if (!v.ok) return v.response;

  const items = sanitizeItems(v.data.items);
  if (!items.length) return fail("At least one item with a description is required", 400);

  const totals = computeTotals(items, v.data.taxPercent);
  let invoiceNumber = v.data.invoiceNumber?.trim() || generateInvoiceNumber();

  // Ensure invoiceNumber is unique for this user
  for (let i = 0; i < 4; i++) {
    const dup = await db.invoice.findFirst({ where: { ownerId: user.id, invoiceNumber }, select: { id: true } });
    if (!dup) break;
    invoiceNumber = generateInvoiceNumber();
  }

  const invoice = await db.invoice.create({
    data: {
      ownerId: user.id,
      clientId: v.data.clientId ?? null,
      invoiceNumber,
      issueDate: v.data.issueDate,
      dueDate: v.data.dueDate,
      status: v.data.status,
      currency: v.data.currency,
      taxPercent: v.data.taxPercent,
      fromBusinessName: v.data.fromBusinessName,
      fromEmail: v.data.fromEmail,
      fromAddress: v.data.fromAddress,
      fromPhone: v.data.fromPhone,
      fromTaxId: v.data.fromTaxId,
      logoDataUrl: v.data.logoDataUrl ?? null,
      stampDataUrl: v.data.stampDataUrl ?? null,
      signatureDataUrl: v.data.signatureDataUrl ?? null,
      signatureName: v.data.signatureName,
      signatureTitle: v.data.signatureTitle,
      clientName: v.data.clientName,
      clientEmail: v.data.clientEmail,
      clientAddress: v.data.clientAddress,
      clientPhone: v.data.clientPhone,
      notes: v.data.notes,
      subtotal: totals.subtotal,
      tax: totals.tax,
      total: totals.total,
      aiSource: v.data.aiSource,
      items: { create: items.map((it) => ({ description: it.description, qty: it.qty, unitPrice: it.unitPrice })) },
    },
    include: { items: true },
  });

  await recordUsage(user.id, "invoice.create", { invoiceId: invoice.id });
  return ok(invoice, "Invoice created", 201);
});
