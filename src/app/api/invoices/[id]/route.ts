/** GET    /api/invoices/:id  — get one invoice (with items)
 *  PUT    /api/invoices/:id  — update
 *  DELETE /api/invoices/:id  — delete
 */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, notFound, forbidden, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { computeTotals, sanitizeItems, todayISO } from "@/lib/invoice";

const itemSchema = z.object({
  id: z.string().optional(),
  description: z.string().min(1),
  qty: z.number().positive(),
  unitPrice: z.number().nonnegative(),
});

const updateSchema = z.object({
  invoiceNumber: z.string().trim().max(40).optional(),
  issueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  dueDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")).optional(),
  status: z.enum(["draft", "sent", "paid", "overdue"]).optional(),
  currency: z.enum(["USD", "EUR", "GBP"]).optional(),
  taxPercent: z.number().min(0).max(100).optional(),
  fromBusinessName: z.string().max(120).optional(),
  fromEmail: z.string().max(120).optional(),
  fromAddress: z.string().max(500).optional(),
  fromPhone: z.string().max(40).optional(),
  fromTaxId: z.string().max(60).optional(),
  logoDataUrl: z.string().nullable().optional(),
  stampDataUrl: z.string().nullable().optional(),
  signatureDataUrl: z.string().nullable().optional(),
  signatureName: z.string().max(80).optional(),
  signatureTitle: z.string().max(80).optional(),
  clientId: z.string().nullable().optional(),
  clientName: z.string().max(120).optional(),
  clientEmail: z.string().max(120).optional(),
  clientAddress: z.string().max(500).optional(),
  clientPhone: z.string().max(40).optional(),
  notes: z.string().max(2000).optional(),
  items: z.array(itemSchema).min(1).optional(),
});

export const GET = withErrors(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const invoice = await db.invoice.findFirst({
    where: { id, ownerId: user.id },
    include: { items: { orderBy: { id: "asc" } }, client: true },
  });
  if (!invoice) return notFound("Invoice not found");
  return ok(invoice);
});

export const PUT = withErrors(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const existing = await db.invoice.findFirst({ where: { id, ownerId: user.id }, include: { items: true } });
  if (!existing) return notFound("Invoice not found");

  const body = await req.json().catch(() => ({}));
  const v = validate(updateSchema, body);
  if (!v.ok) return v.response;

  const data = v.data;
  const items = data.items ? sanitizeItems(data.items) : undefined;
  if (items !== undefined && items.length === 0) return fail("At least one item is required", 400);

  // If invoice number is being changed, ensure uniqueness within user scope
  if (data.invoiceNumber && data.invoiceNumber !== existing.invoiceNumber) {
    const dup = await db.invoice.findFirst({
      where: { ownerId: user.id, invoiceNumber: data.invoiceNumber, NOT: { id } },
      select: { id: true },
    });
    if (dup) return fail("Invoice number already in use", 409);
  }

  // Recompute totals if items or tax changed
  const taxPercent = data.taxPercent ?? existing.taxPercent;
  const totals = items ? computeTotals(items, taxPercent) : data.taxPercent !== undefined
    ? computeTotals(existing.items.map((it) => ({ id: it.id, description: it.description, qty: it.qty, unitPrice: it.unitPrice })), taxPercent)
    : undefined;

  // Update items if provided — simple strategy: wipe + recreate
  if (items) {
    await db.invoiceItem.deleteMany({ where: { invoiceId: id } });
  }

  const updated = await db.invoice.update({
    where: { id },
    data: {
      ...(data.invoiceNumber !== undefined ? { invoiceNumber: data.invoiceNumber } : {}),
      ...(data.issueDate !== undefined ? { issueDate: data.issueDate } : {}),
      ...(data.dueDate !== undefined ? { dueDate: data.dueDate } : {}),
      ...(data.status !== undefined ? { status: data.status, ...(data.status === "sent" && !existing.sentAt ? { sentAt: new Date() } : {}), ...(data.status === "paid" && !existing.paidAt ? { paidAt: new Date() } : {}) } : {}),
      ...(data.currency !== undefined ? { currency: data.currency } : {}),
      ...(data.taxPercent !== undefined ? { taxPercent: data.taxPercent } : {}),
      ...(data.fromBusinessName !== undefined ? { fromBusinessName: data.fromBusinessName } : {}),
      ...(data.fromEmail !== undefined ? { fromEmail: data.fromEmail } : {}),
      ...(data.fromAddress !== undefined ? { fromAddress: data.fromAddress } : {}),
      ...(data.fromPhone !== undefined ? { fromPhone: data.fromPhone } : {}),
      ...(data.fromTaxId !== undefined ? { fromTaxId: data.fromTaxId } : {}),
      ...(data.logoDataUrl !== undefined ? { logoDataUrl: data.logoDataUrl } : {}),
      ...(data.stampDataUrl !== undefined ? { stampDataUrl: data.stampDataUrl } : {}),
      ...(data.signatureDataUrl !== undefined ? { signatureDataUrl: data.signatureDataUrl } : {}),
      ...(data.signatureName !== undefined ? { signatureName: data.signatureName } : {}),
      ...(data.signatureTitle !== undefined ? { signatureTitle: data.signatureTitle } : {}),
      ...(data.clientId !== undefined ? { clientId: data.clientId } : {}),
      ...(data.clientName !== undefined ? { clientName: data.clientName } : {}),
      ...(data.clientEmail !== undefined ? { clientEmail: data.clientEmail } : {}),
      ...(data.clientAddress !== undefined ? { clientAddress: data.clientAddress } : {}),
      ...(data.clientPhone !== undefined ? { clientPhone: data.clientPhone } : {}),
      ...(data.notes !== undefined ? { notes: data.notes } : {}),
      ...(totals ? { subtotal: totals.subtotal, tax: totals.tax, total: totals.total } : {}),
      ...(items ? { items: { create: items.map((it) => ({ description: it.description, qty: it.qty, unitPrice: it.unitPrice })) } } : {}),
    },
    include: { items: { orderBy: { id: "asc" } } },
  });

  return ok(updated, "Invoice updated");
});

export const DELETE = withErrors(async (_req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  const { id } = await params;
  const existing = await db.invoice.findFirst({ where: { id, ownerId: user.id }, select: { id: true } });
  if (!existing) return notFound("Invoice not found");
  await db.invoice.delete({ where: { id } });
  return ok({ id }, "Invoice deleted");
});
