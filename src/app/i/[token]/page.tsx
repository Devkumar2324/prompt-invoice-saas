"use client";
import { useQuery } from "@tanstack/react-query";
import { useParams } from "next/navigation";
import Link from "next/link";
import { FileText, Loader2, Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ThemeToggle } from "@/components/theme-toggle";
import { formatMoney } from "@/lib/invoice";

interface PublicInvoice {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: string;
  currency: string;
  taxPercent: number;
  fromBusinessName: string;
  fromEmail: string;
  fromAddress: string;
  fromPhone: string;
  fromTaxId: string;
  logoDataUrl: string | null;
  signatureDataUrl: string | null;
  signatureName: string;
  signatureTitle: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  clientPhone: string;
  items: Array<{ description: string; qty: number; unitPrice: number; amount: number }>;
  subtotal: number;
  tax: number;
  total: number;
  notes: string;
}

export default function PublicInvoicePage() {
  const params = useParams<{ token: string }>();
  const token = params.token;

  const { data: invoice, isLoading } = useQuery<PublicInvoice>({
    queryKey: ["public-invoice", token],
    queryFn: async () => {
      const res = await fetch(`/api/public/invoice/${token}`);
      const json = await res.json();
      return json.data;
    },
    retry: false,
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3">
        <FileText className="size-10 text-muted-foreground/50" />
        <p className="text-muted-foreground">This invoice link is invalid or no longer available.</p>
        <Button asChild variant="outline">
          <Link href="/">Go to PromptToInvoice</Link>
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-muted/30">
      <header className="border-b border-border/40 bg-background/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="mx-auto max-w-4xl px-4 sm:px-6 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="size-6 rounded-md bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
              <FileText className="size-3 text-primary" />
            </div>
            <span className="font-semibold text-foreground text-sm">PromptToInvoice</span>
          </Link>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={() => window.print()} className="no-print">
              <Printer className="size-3.5" /> Print
            </Button>
            <ThemeToggle />
          </div>
        </div>
      </header>

      <main className="flex-1 mx-auto max-w-4xl w-full px-4 sm:px-6 py-8">
        <div className="print-area">
          <Card className="p-8 sm:p-12 bg-card">
            {/* Header */}
            <div className="flex flex-wrap items-start justify-between gap-6 mb-10">
              <div className="flex items-start gap-4">
                {invoice.logoDataUrl && (
                  <img src={invoice.logoDataUrl} alt="logo" className="max-h-16 max-w-[160px] object-contain" />
                )}
                <div>
                  <h2 className="text-xl font-bold text-foreground">{invoice.fromBusinessName || "—"}</h2>
                  {invoice.fromEmail && <p className="text-sm text-muted-foreground">{invoice.fromEmail}</p>}
                  {invoice.fromAddress && <p className="text-sm text-muted-foreground">{invoice.fromAddress}</p>}
                  {invoice.fromPhone && <p className="text-sm text-muted-foreground">{invoice.fromPhone}</p>}
                  {invoice.fromTaxId && <p className="text-xs text-muted-foreground mt-1">Tax ID: {invoice.fromTaxId}</p>}
                </div>
              </div>
              <div className="text-right">
                <p className="text-3xl font-bold tracking-tight text-foreground">INVOICE</p>
                <p className="font-mono text-sm text-muted-foreground mt-1">{invoice.invoiceNumber}</p>
                <Badge className="mt-2 capitalize" variant={invoice.status === "paid" ? "default" : invoice.status === "overdue" ? "destructive" : "secondary"}>
                  {invoice.status}
                </Badge>
              </div>
            </div>

            {/* Bill-to + dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 mb-8">
              <div>
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-1">Bill to</p>
                <p className="font-medium text-foreground">{invoice.clientName || "—"}</p>
                {invoice.clientEmail && <p className="text-sm text-muted-foreground">{invoice.clientEmail}</p>}
                {invoice.clientAddress && <p className="text-sm text-muted-foreground">{invoice.clientAddress}</p>}
                {invoice.clientPhone && <p className="text-sm text-muted-foreground">{invoice.clientPhone}</p>}
              </div>
              <div className="sm:text-right">
                <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm">
                  <span className="text-muted-foreground">Issue date</span>
                  <span className="text-foreground sm:text-left">{invoice.issueDate}</span>
                  {invoice.dueDate && (
                    <>
                      <span className="text-muted-foreground">Due date</span>
                      <span className="text-foreground sm:text-left">{invoice.dueDate}</span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {/* Items */}
            <div className="rounded-md border border-border overflow-hidden mb-6">
              <table className="w-full text-sm">
                <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="text-left px-4 py-3 font-medium">Description</th>
                    <th className="text-right px-4 py-3 font-medium w-20">Qty</th>
                    <th className="text-right px-4 py-3 font-medium w-32">Unit price</th>
                    <th className="text-right px-4 py-3 font-medium w-32">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoice.items.map((it, i) => (
                    <tr key={i} className="border-t border-border/40">
                      <td className="px-4 py-3 text-foreground">{it.description}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{it.qty}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(it.unitPrice, invoice.currency)}</td>
                      <td className="px-4 py-3 text-right tabular-nums">{formatMoney(it.amount, invoice.currency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totals */}
            <div className="flex justify-end mb-8">
              <div className="w-full sm:w-72 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums text-foreground">{formatMoney(invoice.subtotal, invoice.currency)}</span>
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax ({invoice.taxPercent}%)</span>
                  <span className="tabular-nums text-foreground">{formatMoney(invoice.tax, invoice.currency)}</span>
                </div>
                <div className="flex justify-between font-semibold text-base border-t border-border pt-2">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary tabular-nums">{formatMoney(invoice.total, invoice.currency)}</span>
                </div>
              </div>
            </div>

            {/* Notes */}
            {invoice.notes && (
              <div className="border-t border-border pt-6">
                <p className="text-xs uppercase tracking-wider text-muted-foreground mb-2">Notes</p>
                <p className="text-sm text-muted-foreground whitespace-pre-wrap">{invoice.notes}</p>
              </div>
            )}

            {/* Signature */}
            {invoice.signatureName && (
              <div className="border-t border-border pt-6 mt-6 flex items-end gap-4">
                {invoice.signatureDataUrl && (
                  <img src={invoice.signatureDataUrl} alt="signature" className="max-h-16 object-contain" />
                )}
                <div>
                  <p className="font-medium text-foreground">{invoice.signatureName}</p>
                  {invoice.signatureTitle && <p className="text-sm text-muted-foreground">{invoice.signatureTitle}</p>}
                </div>
              </div>
            )}
          </Card>
        </div>

        <div className="mt-6 text-center no-print">
          <p className="text-xs text-muted-foreground mb-3">
            This invoice was generated with{" "}
            <Link href="/" className="text-primary hover:underline">PromptToInvoice</Link>.
          </p>
          <Button variant="outline" size="sm" onClick={() => window.print()}>
            <Download className="size-3.5" /> Save as PDF
          </Button>
        </div>
      </main>
    </div>
  );
}
