"use client";
import { useEffect, useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Building2, Loader2, Save, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";

interface Profile {
  id?: string;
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
  defaultCurrency: "USD" | "EUR" | "GBP";
}

const empty: Profile = {
  businessName: "",
  email: "",
  address: "",
  phone: "",
  taxId: "",
  logoDataUrl: null,
  stampDataUrl: null,
  signatureDataUrl: null,
  signatureName: "",
  signatureTitle: "",
  defaultTaxPercent: 0,
  defaultCurrency: "USD",
};

export default function BusinessProfilePage() {
  const qc = useQueryClient();
  const [form, setForm] = useState<Profile>(empty);

  const { data, isLoading } = useQuery<Profile | null>({
    queryKey: ["business-profile"],
    queryFn: async () => {
      const res = await fetch("/api/business-profile");
      const json = await res.json();
      return json.data;
    },
  });

  useEffect(() => {
    if (data) setForm({ ...empty, ...data });
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/business-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to save");
      return json.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["business-profile"] });
      toast.success("Business profile saved");
    },
    onError: (err: Error) => toast.error(err.message),
  });

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="size-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground flex items-center gap-2">
          <Building2 className="size-6 text-primary" /> Business profile
        </h1>
        <p className="text-sm text-muted-foreground">
          Saved once and applied to every new invoice. Update any time — existing invoices keep their snapshot.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Business details</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Field label="Business name" value={form.businessName} onChange={(v) => setForm({ ...form, businessName: v })} full required />
          <Field label="Email" value={form.email} onChange={(v) => setForm({ ...form, email: v })} type="email" />
          <Field label="Phone" value={form.phone} onChange={(v) => setForm({ ...form, phone: v })} />
          <Field label="Tax ID (EIN / VAT)" value={form.taxId} onChange={(v) => setForm({ ...form, taxId: v })} />
          <div>
            <Label className="text-xs">Default currency</Label>
            <Select value={form.defaultCurrency} onValueChange={(v) => setForm({ ...form, defaultCurrency: v as Profile["defaultCurrency"] })}>
              <SelectTrigger className="mt-1.5"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="USD">USD</SelectItem>
                <SelectItem value="EUR">EUR</SelectItem>
                <SelectItem value="GBP">GBP</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Field label="Default tax %" type="number" value={String(form.defaultTaxPercent)} onChange={(v) => setForm({ ...form, defaultTaxPercent: Number(v) })} />
          <Field label="Address" value={form.address} onChange={(v) => setForm({ ...form, address: v })} full />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Branding &amp; signature</CardTitle>
          <CardDescription>
            Logo, stamp, and signature are stored as base64 data URLs (max 512 KB each). They render directly on invoices and PDFs.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ImageUpload label="Logo" value={form.logoDataUrl} onChange={(v) => setForm({ ...form, logoDataUrl: v })} />
            <ImageUpload label="Stamp" value={form.stampDataUrl} onChange={(v) => setForm({ ...form, stampDataUrl: v })} />
            <ImageUpload label="Signature" value={form.signatureDataUrl} onChange={(v) => setForm({ ...form, signatureDataUrl: v })} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <Field label="Signature name" value={form.signatureName} onChange={(v) => setForm({ ...form, signatureName: v })} />
            <Field label="Signature title" value={form.signatureTitle} onChange={(v) => setForm({ ...form, signatureTitle: v })} />
          </div>
        </CardContent>
      </Card>

      <div className="flex justify-end">
        <Button onClick={() => save.mutate()} disabled={save.isPending || !form.businessName.trim()}>
          {save.isPending ? <Loader2 className="size-4 animate-spin" /> : <Save className="size-4" />}
          Save profile
        </Button>
      </div>
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  full,
  required,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  placeholder?: string;
  full?: boolean;
  required?: boolean;
}) {
  return (
    <div className={full ? "sm:col-span-2" : ""}>
      <Label className="text-xs">
        {label}
        {required && <span className="text-destructive ml-0.5">*</span>}
      </Label>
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

function ImageUpload({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string | null;
  onChange: (v: string | null) => void;
}) {
  async function handleFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 512 * 1024) {
      toast.error("Image is too large (max 512 KB)");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => onChange(reader.result as string);
    reader.readAsDataURL(file);
  }
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <div className="mt-1.5 rounded-md border border-border bg-background/60 p-3 flex flex-col items-center gap-2">
        {value ? (
          <img src={value} alt={label} className="max-h-20 object-contain" />
        ) : (
          <div className="h-20 w-full flex items-center justify-center text-xs text-muted-foreground">
            No {label.toLowerCase()} uploaded
          </div>
        )}
        <label className="cursor-pointer">
          <span className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-3 py-1.5 text-xs text-foreground hover:bg-muted transition-colors">
            <Upload className="size-3" /> Upload
          </span>
          <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
        </label>
        {value && (
          <button onClick={() => onChange(null)} className="text-xs text-destructive hover:underline">
            Remove
          </button>
        )}
      </div>
    </div>
  );
}
