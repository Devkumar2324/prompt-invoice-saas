"use client";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  Pencil,
  Download,
  Mail,
  Share2,
  Loader2,
  ExternalLink,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { formatMoney } from "@/lib/invoice";

interface InvoiceItem { description: string; qty: number; unitPrice: number; }
interface Invoice {
  id: string;
  invoiceNumber: string;
  publicToken: string;
  status: string;
  currency: string;
  issueDate: string;
  dueDate: string;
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
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  notes: string;
}

export default function InvoicePreviewPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const id = params.id;

  const { data: invoice, isLoading } = useQuery<Invoice>({
    queryKey: ["invoice", id],
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${id}`);
      const json = await res.json();
      return json.data;
    },
  });

  const emailMutation = useMutation({
    mutationFn: async () => {
      const res = await fetch(`/api/invoices/${id}/email`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to: invoice?.clientEmail }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to send");
      return json;
    },
    onSuccess: () => toast.success("Invoice emailed to " + invoice?.clientEmail),
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  if (!invoice) {
    return (
      <div className="text-center py-12">
        <p className="text-muted-foreground">Invoice not found.</p>
        <Button asChild variant="outline" className="mt-3">
          <Link href="/app/invoices">Back to invoices</Link>
        </Button>
      </div>
    );
  }

  const publicUrl = `${window.location.origin}/i/${invoice.publicToken}`;

  return (
    <div className="space-y-6">
      {/* Top bar */}
      <div className="flex flex-wrap items-end justify-between gap-3 no-print">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
            <Link href="/app/invoices"><ArrowLeft className="size-4" /> Back to invoices</Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            Invoice {invoice.invoiceNumber}
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button variant="outline" size="sm" asChild>
            <Link href={`/app/invoices/${id}/edit`}><Pencil className="size-4" /> Edit</Link>
          </Button>
          <Button variant="outline" size="sm" onClick={() => window.open(`/api/invoices/${id}/pdf`, "_blank")}>
            <Download className="size-4" /> PDF
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
              toast.success("Public link copied");
            }}
          >
            <Share2 className="size-4" /> Copy link
          </Button>
          <Button variant="outline" size="sm" asChild>
            <a href={publicUrl} target="_blank" rel="noreferrer">
              <ExternalLink className="size-4" /> View public
            </a>
          </Button>
          {invoice.clientEmail && (
            <Button
              size="sm"
              onClick={() => emailMutation.mutate()}
              disabled={emailMutation.isPending}
            >
              {emailMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
              Email to client
            </Button>
          )}
        </div>
      </div>

      {/* Invoice card */}
      <div className="print-area">
        <Card className="max-w-3xl mx-auto p-8 sm:p-12 bg-card border-border/60">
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
                <span className="text-muted-foreground sm:text-right">Issue date</span>
                <span className="text-foreground sm:text-left">{invoice.issueDate}</span>
                {invoice.dueDate && (
                  <>
                    <span className="text-muted-foreground sm:text-right">Due date</span>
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
                    <td className="px-4 py-3 text-right tabular-nums">{formatMoney(it.qty * it.unitPrice, invoice.currency)}</td>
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
    </div>
  );
}
