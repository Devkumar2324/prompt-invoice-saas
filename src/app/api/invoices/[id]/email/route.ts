/** POST /api/invoices/:id/email — send the invoice to the client via Resend. */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, notFound, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { sendEmail, invoiceEmailHtml } from "@/lib/email";
import { env, resendConfigured } from "@/lib/env";
import { enforceLimit, recordUsage } from "@/lib/usage";
import { formatMoney } from "@/lib/invoice";

const schema = z.object({
  to: z.union([
    z.string().email(),
    z.array(z.string().email()).min(1),
  ]),
  note: z.string().max(1000).optional(),
});

export const POST = withErrors(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  const user = await requireUser();
  await enforceLimit(user.id, "email");

  if (!resendConfigured()) {
    return fail("Email delivery is not configured. Set RESEND_API_KEY.", 503, { code: "EMAIL_NOT_CONFIGURED" });
  }

  const { id } = await params;
  const invoice = await db.invoice.findFirst({
    where: { id, ownerId: user.id },
    include: { items: true },
  });
  if (!invoice) return notFound("Invoice not found");

  const body = await req.json().catch(() => ({}));
  const v = validate(schema, body);
  if (!v.ok) return v.response;

  const publicUrl = `${env().APP_PUBLIC_URL}/i/${invoice.publicToken}`;
  const html = invoiceEmailHtml({
    businessName: invoice.fromBusinessName || user.name || "Your vendor",
    clientName: invoice.clientName,
    invoiceNumber: invoice.invoiceNumber,
    total: invoice.total,
    currency: invoice.currency,
    publicUrl,
    note: v.data.note,
  });

  const result = await sendEmail({
    to: v.data.to,
    subject: `Invoice #${invoice.invoiceNumber} from ${invoice.fromBusinessName || "your vendor"}`,
    html,
    replyTo: invoice.fromEmail || undefined,
  });

  if ("error" in result) {
    return fail(result.error, 502, { code: "EMAIL_FAILED" });
  }

  // Mark as sent if it was a draft
  if (invoice.status === "draft") {
    await db.invoice.update({ where: { id }, data: { status: "sent", sentAt: new Date() } });
  }

  await recordUsage(user.id, "email.send", { invoiceId: invoice.id });
  return ok({ messageId: result.id }, "Invoice emailed");
});
