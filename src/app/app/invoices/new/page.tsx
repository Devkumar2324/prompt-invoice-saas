"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useParams } from "next/navigation";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Sparkles, Plus, Trash2, Loader2, Save, ArrowLeft, Wand2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { toast } from "sonner";
import { computeTotals, formatMoney, todayISO, addDaysISO } from "@/lib/invoice";

interface BusinessProfile {
  id: string;
  businessName: string;
  email: string;
  address: string;
  phone: string;
  taxId: string;
  logoDataUrl: string | null;
  stampDataUrl: string | null;
  signatureDataUrl: string | null;
  signatureName: string;
  signatureTitle: string;
  defaultTaxPercent: number;
  defaultCurrency: string;
}

interface InvoiceItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

interface InvoiceForm {
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  status: "draft" | "sent" | "paid" | "overdue";
  currency: "USD" | "EUR" | "GBP";
  taxPercent: number;
  fromBusinessName: string;
  fromEmail: string;
  fromAddress: string;
  fromPhone: string;
  fromTaxId: string;
  logoDataUrl: string | null;
  stampDataUrl: string | null;
  signatureDataUrl: string | null;
  signatureName: string;
  signatureTitle: string;
  clientName: string;
  clientEmail: string;
  clientAddress: string;
  clientPhone: string;
  notes: string;
  items: InvoiceItem[];
  aiSource?: string;
}

const emptyForm: InvoiceForm = {
  invoiceNumber: "",
  issueDate: todayISO(),
  dueDate: addDaysISO(14),
  status: "draft",
  currency: "USD",
  taxPercent: 0,
  fromBusinessName: "",
  fromEmail: "",
  fromAddress: "",
  fromPhone: "",
  fromTaxId: "",
  logoDataUrl: null,
  stampDataUrl: null,
  signatureDataUrl: null,
  signatureName: "",
  signatureTitle: "",
  clientName: "",
  clientEmail: "",
  clientAddress: "",
  clientPhone: "",
  notes: "",
  items: [{ id: "1", description: "", qty: 1, unitPrice: 0 }],
};

export default function CreateInvoicePage() {
  const router = useRouter();
  const params = useParams<{ id?: string }>();
  const editId = params?.id;
  const isEdit = Boolean(editId);

  const [form, setForm] = useState<InvoiceForm>(emptyForm);
  const [aiOpen, setAiOpen] = useState(false);
  const [aiPrompt, setAiPrompt] = useState("");
  const [aiLoading, setAiLoading] = useState(false);

  // Fetch business profile to autofill
  const { data: profile } = useQuery<BusinessProfile | null>({
    queryKey: ["business-profile"],
    queryFn: async () => {
      const res = await fetch("/api/business-profile");
      const json = await res.json();
      return json.data;
    },
  });

  // If editing, fetch the invoice
  const { isLoading: loadingInvoice } = useQuery({
    queryKey: ["invoice", editId],
    enabled: isEdit,
    queryFn: async () => {
      const res = await fetch(`/api/invoices/${editId}`);
      const json = await res.json();
      return json.data;
    },
    onSuccess: (data) => {
      if (data) {
        setForm({
          invoiceNumber: data.invoiceNumber,
          issueDate: data.issueDate,
          dueDate: data.dueDate,
          status: data.status,
          currency: data.currency,
          taxPercent: data.taxPercent,
          fromBusinessName: data.fromBusinessName,
          fromEmail: data.fromEmail,
          fromAddress: data.fromAddress,
          fromPhone: data.fromPhone,
          fromTaxId: data.fromTaxId,
          logoDataUrl: data.logoDataUrl,
          stampDataUrl: data.stampDataUrl,
          signatureDataUrl: data.signatureDataUrl,
          signatureName: data.signatureName,
          signatureTitle: data.signatureTitle,
          clientName: data.clientName,
          clientEmail: data.clientEmail,
          clientAddress: data.clientAddress,
          clientPhone: data.clientPhone,
          notes: data.notes,
          items: data.items?.length ? data.items.map((it: InvoiceItem) => ({ id: it.id || String(Math.random()), description: it.description, qty: it.qty, unitPrice: it.unitPrice })) : emptyForm.items,
          aiSource: data.aiSource,
        });
      }
    },
  });

  // Autofill business profile when it loads (and we're not editing)
  useEffect(() => {
    if (profile && !isEdit) {
      setForm((f) => ({
        ...f,
        fromBusinessName: profile.businessName,
        fromEmail: profile.email,
        fromAddress: profile.address,
        fromPhone: profile.phone,
        fromTaxId: profile.taxId,
        logoDataUrl: profile.logoDataUrl,
        stampDataUrl: profile.stampDataUrl,
        signatureDataUrl: profile.signatureDataUrl,
        signatureName: profile.signatureName,
        signatureTitle: profile.signatureTitle,
        taxPercent: profile.defaultTaxPercent,
        currency: (profile.defaultCurrency as "USD" | "EUR" | "GBP") || "USD",
      }));
    }
  }, [profile, isEdit]);

  const save = useMutation({
    mutationFn: async () => {
      const url = isEdit ? `/api/invoices/${editId}` : "/api/invoices";
      const method = isEdit ? "PUT" : "POST";
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.message || "Failed to save");
      return json.data;
    },
    onSuccess: (data) => {
      toast.success(isEdit ? "Invoice updated" : "Invoice created");
      router.push(`/app/invoices/${data.id}`);
    },
    onError: (err: Error) => toast.error(err.message),
  });

  // AI generate
  async function runAi() {
    setAiLoading(true);
    try {
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt: aiPrompt }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "AI generation failed");
      }
      const data = json.data;
      setForm((f) => ({
        ...f,
        invoiceNumber: data.invoiceNumber || f.invoiceNumber,
        issueDate: data.issueDate || f.issueDate,
        dueDate: data.dueDate || f.dueDate,
        fromBusinessName: data.fromBusinessName || f.fromBusinessName,
        fromEmail: data.fromEmail || f.fromEmail,
        fromAddress: data.fromAddress || f.fromAddress,
        fromPhone: data.fromPhone || f.fromPhone,
        fromTaxId: data.fromTaxId || f.fromTaxId,
        clientName: data.clientName || (data.client?.name ?? f.clientName),
        clientEmail: data.clientEmail || (data.client?.email ?? f.clientEmail),
        clientAddress: data.clientAddress || (data.client?.address ?? f.clientAddress),
        clientPhone: data.clientPhone || (data.client?.phone ?? f.clientPhone),
        taxPercent: data.taxPercent ?? f.taxPercent,
        currency: (data.currency as "USD" | "EUR" | "GBP") || f.currency,
        notes: data.notes || f.notes,
        items: Array.isArray(data.items) && data.items.length > 0
          ? data.items.map((it: { description?: string; qty?: number; unitPrice?: number }, i: number) => ({
              id: String(i + 1),
              description: it.description || "",
              qty: Number(it.qty ?? 1),
              unitPrice: Number(it.unitPrice ?? 0),
            }))
          : f.items,
        aiSource: aiPrompt,
      }));
      setAiOpen(false);
      toast.success("Invoice generated — review and save");
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setAiLoading(false);
    }
  }

  const totals = computeTotals(form.items, form.taxPercent);

  if (loadingInvoice) {
    return (
      <div className="flex items-center justify-center py-12 text-muted-foreground">
        <Loader2 className="size-5 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Button variant="ghost" size="sm" asChild className="mb-2 -ml-2">
            <Link href="/app/invoices"><ArrowLeft className="size-4" /> Back to invoices</Link>
          </Button>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">
            {isEdit ? "Edit invoice" : "Create invoice"}
          </h1>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setAiOpen(true)}>
            <Sparkles className="size-4" /> Generate with AI
          </Button>
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
            {isEdit ? "Save changes" : "Create invoice"}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          {/* Items */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Line items</CardTitle>
              <CardDescription>Add the work or products you&apos;re billing for.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {form.items.map((item, i) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-start">
                  <div className="col-span-12 sm:col-span-6">
                    <Input
                      placeholder="Description"
                      value={item.description}
                      onChange={(e) => updateItem(i, { description: e.target.value })}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Input
                      type="number"
                      step="any"
                      placeholder="Qty"
                      value={item.qty}
                      onChange={(e) => updateItem(i, { qty: Number(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-4 sm:col-span-2">
                    <Input
                      type="number"
                      step="any"
                      placeholder="Unit price"
                      value={item.unitPrice}
                      onChange={(e) => updateItem(i, { unitPrice: Number(e.target.value) })}
                    />
                  </div>
                  <div className="col-span-3 sm:col-span-1 text-right text-sm text-foreground tabular-nums self-center">
                    {formatMoney(item.qty * item.unitPrice, form.currency)}
                  </div>
                  <div className="col-span-1 flex justify-end">
                    {form.items.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        className="size-8 text-muted-foreground hover:text-destructive"
                        onClick={() => removeItem(i)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
              <Button variant="outline" size="sm" onClick={addItem}>
                <Plus className="size-4" /> Add item
              </Button>

              {/* Totals */}
              <div className="border-t border-border pt-4 mt-2 space-y-2">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="tabular-nums text-foreground">{formatMoney(totals.subtotal, form.currency)}</span>
                </div>
                <div className="flex justify-between items-center text-sm">
                  <span className="text-muted-foreground">Tax %</span>
                  <Input
                    type="number"
                    step="any"
                    className="w-24 h-8 text-right"
                    value={form.taxPercent}
                    onChange={(e) => setForm({ ...form, taxPercent: Number(e.target.value) })}
                  />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Tax</span>
                  <span className="tabular-nums text-foreground">{formatMoney(totals.tax, form.currency)}</span>
                </div>
                <div className="flex justify-between text-base font-semibold border-t border-border pt-2">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary tabular-nums">{formatMoney(totals.total, form.currency)}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Client */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Bill to</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Client name" value={form.clientName} onChange={(v) => setForm({ ...form, clientName: v })} />
              <Field label="Client email" value={form.clientEmail} onChange={(v) => setForm({ ...form, clientEmail: v })} type="email" />
              <Field label="Client address" value={form.clientAddress} onChange={(v) => setForm({ ...form, clientAddress: v })} full />
              <Field label="Client phone" value={form.clientPhone} onChange={(v) => setForm({ ...form, clientPhone: v })} />
            </CardContent>
          </Card>

          {/* Notes */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Notes</CardTitle>
              <CardDescription>Payment terms, thank-you note, etc.</CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                rows={3}
                placeholder="e.g. Payment due within 14 days. Late payments incur a 1.5% monthly fee."
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
            </CardContent>
          </Card>
        </div>

        {/* Sidebar — invoice details */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <Field label="Invoice number" value={form.invoiceNumber} onChange={(v) => setForm({ ...form, invoiceNumber: v })} placeholder="INV-0001 (auto-generated if blank)" />
              <div className="grid grid-cols-2 gap-3">
                <Field label="Issue date" value={form.issueDate} onChange={(v) => setForm({ ...form, issueDate: v })} type="date" />
                <Field label="Due date" value={form.dueDate} onChange={(v) => setForm({ ...form, dueDate: v })} type="date" />
              </div>
              <div>
                <Label className="text-xs">Status</Label>
                <Select value={form.status} onValueChange={(v) => setForm({ ...form, status: v as InvoiceForm["status"] })}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Draft</SelectItem>
                    <SelectItem value="sent">Sent</SelectItem>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="overdue">Overdue</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">Currency</Label>
                <Select value={form.currency} onValueChange={(v) => setForm({ ...form, currency: v as InvoiceForm["currency"] })}>
                  <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="USD">USD — US Dollar</SelectItem>
                    <SelectItem value="EUR">EUR — Euro</SelectItem>
                    <SelectItem value="GBP">GBP — British Pound</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">From (your business)</CardTitle>
              {profile && (
                <CardDescription>Auto-filled from your business profile.</CardDescription>
              )}
            </CardHeader>
            <CardContent className="space-y-3">
              <Field label="Business name" value={form.fromBusinessName} onChange={(v) => setForm({ ...form, fromBusinessName: v })} />
              <Field label="Email" value={form.fromEmail} onChange={(v) => setForm({ ...form, fromEmail: v })} type="email" />
              <Field label="Address" value={form.fromAddress} onChange={(v) => setForm({ ...form, fromAddress: v })} full />
              <Field label="Phone" value={form.fromPhone} onChange={(v) => setForm({ ...form, fromPhone: v })} />
              <Field label="Tax ID (EIN/VAT)" value={form.fromTaxId} onChange={(v) => setForm({ ...form, fromTaxId: v })} />
              {!profile && (
                <p className="text-xs text-muted-foreground pt-2">
                  <a href="/app/business" className="text-primary hover:underline">Set up your business profile</a> to autofill this and add your logo.
                </p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* AI modal */}
      <Dialog open={aiOpen} onOpenChange={setAiOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Wand2 className="size-4 text-primary" /> Generate invoice with AI
            </DialogTitle>
            <DialogDescription>
              Describe the work in plain English. Gemini will parse it into a structured invoice you can review.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Textarea
              rows={4}
              placeholder="e.g. Designed 3 landing pages for Acme Corp, 8 hours each at $120/hr, 20% tax, due in 14 days"
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
            />
            <div className="flex flex-wrap gap-1.5">
              {[
                "Monthly retainer for social media management, $2500, net-30, client Brightside LLC",
                "Consulting for TechFlow: 12 hours at $200/hr, plus $500 expenses, 8.875% NY sales tax",
              ].map((ex, i) => (
                <button
                  key={i}
                  className="text-xs px-2 py-1 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/40"
                  onClick={() => setAiPrompt(ex)}
                >
                  Example {i + 1}
                </button>
              ))}
            </div>
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setAiOpen(false)}><X className="size-4" /> Cancel</Button>
            <Button onClick={runAi} disabled={aiLoading || !aiPrompt.trim()}>
              {aiLoading ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
              Generate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );

  function updateItem(i: number, patch: Partial<InvoiceItem>) {
    setForm((f) => {
      const items = [...f.items];
      items[i] = { ...items[i], ...patch };
      return { ...f, items };
    });
  }
  function addItem() {
    setForm((f) => ({
      ...f,
      items: [...f.items, { id: String(f.items.length + 1), description: "", qty: 1, unitPrice: 0 }],
    }));
  }
  function removeItem(i: number) {
    setForm((f) => ({ ...f, items: f.items.filter((_, idx) => idx !== i) }));
  }
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  full,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  full?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={value}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        className="mt-1.5"
      />
    </div>
  );
}
