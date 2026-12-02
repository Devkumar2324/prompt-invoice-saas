/** GET /api/public/invoice/:token — public, read-only invoice view (no auth). */
import { db } from "@/lib/db";
import { ok, notFound, withErrors } from "@/lib/api";

export const GET = withErrors(async (_req: Request, { params }: { params: Promise<{ token: string }> }) => {
  const { token } = await params;
  const invoice = await db.invoice.findUnique({
    where: { publicToken: token },
    include: { items: { orderBy: { id: "asc" } } },
  });
  if (!invoice) return notFound("Invoice not found or link is invalid");
  // Return a safe subset — no internal ids, no ownerId
  return ok({
    invoiceNumber: invoice.invoiceNumber,
    issueDate: invoice.issueDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    currency: invoice.currency,
    taxPercent: invoice.taxPercent,
    fromBusinessName: invoice.fromBusinessName,
    fromEmail: invoice.fromEmail,
    fromAddress: invoice.fromAddress,
    fromPhone: invoice.fromPhone,
    fromTaxId: invoice.fromTaxId,
    logoDataUrl: invoice.logoDataUrl,
    signatureDataUrl: invoice.signatureDataUrl,
    signatureName: invoice.signatureName,
    signatureTitle: invoice.signatureTitle,
    clientName: invoice.clientName,
    clientEmail: invoice.clientEmail,
    clientAddress: invoice.clientAddress,
    clientPhone: invoice.clientPhone,
    items: invoice.items.map((it) => ({
      description: it.description,
      qty: it.qty,
      unitPrice: it.unitPrice,
      amount: it.qty * it.unitPrice,
    })),
    subtotal: invoice.subtotal,
    tax: invoice.tax,
    total: invoice.total,
    notes: invoice.notes,
  });
});
