/** Resend email client. */
import { Resend } from "resend";
import { env, resendConfigured } from "./env";

let client: Resend | null = null;

export function getResend(): Resend | null {
  if (!resendConfigured()) return null;
  if (!client) client = new Resend(env().RESEND_API_KEY!);
  return client;
}

interface SendArgs {
  to: string | string[];
  subject: string;
  html: string;
  replyTo?: string;
}

export async function sendEmail(args: SendArgs): Promise<{ id: string | null } | { error: string }> {
  const resend = getResend();
  if (!resend) {
    return { error: "Email service not configured. Set RESEND_API_KEY." };
  }
  try {
    const { data, error } = await resend.emails.send({
      from: env().EMAIL_FROM,
      to: args.to,
      subject: args.subject,
      html: args.html,
      reply_to: args.replyTo,
    });
    if (error) return { error: error.message };
    return { id: data?.id ?? null };
  } catch (err) {
    return { error: (err as Error)?.message ?? "Failed to send email" };
  }
}

/** HTML for the "invoice sent" email — inline styles, no external CSS deps. */
export function invoiceEmailHtml(opts: {
  businessName: string;
  clientName: string;
  invoiceNumber: string;
  total: number;
  currency: string;
  publicUrl: string;
  note?: string;
}): string {
  const fmt = new Intl.NumberFormat("en-US", { style: "currency", currency: opts.currency });
  return `<!doctype html>
<html>
  <body style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; background: #f8fafc; margin: 0; padding: 24px;">
    <div style="max-width: 560px; margin: 0 auto; background: white; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.08);">
      <div style="background: linear-gradient(135deg, #059669, #10b981); padding: 32px 40px;">
        <h1 style="color: white; margin: 0; font-size: 22px; font-weight: 600;">Invoice from ${escapeHtml(opts.businessName)}</h1>
        <p style="color: rgba(255,255,255,0.85); margin: 6px 0 0; font-size: 14px;">Invoice #${escapeHtml(opts.invoiceNumber)}</p>
      </div>
      <div style="padding: 32px 40px;">
        <p style="margin: 0 0 16px; color: #0f172a; font-size: 16px;">Hi ${escapeHtml(opts.clientName || "there")},</p>
        <p style="margin: 0 0 24px; color: #334155; font-size: 14px; line-height: 1.6;">
          You have a new invoice for <strong style="color: #059669; font-size: 18px;">${fmt.format(opts.total)}</strong>.
          ${opts.note ? `<br/><br/>${escapeHtml(opts.note)}` : ""}
        </p>
        <a href="${opts.publicUrl}" style="display: inline-block; background: #059669; color: white; text-decoration: none; padding: 12px 24px; border-radius: 8px; font-weight: 600; font-size: 14px;">
          View invoice
        </a>
        <p style="margin: 24px 0 0; color: #64748b; font-size: 12px;">
          This link opens a read-only invoice page. No account required.
        </p>
      </div>
    </div>
  </body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}
