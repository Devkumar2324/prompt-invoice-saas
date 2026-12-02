"use client";
import { useState } from "react";
import Link from "next/link";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Plus, Search, FileText, Loader2, Trash2, Eye, Pencil, MoreHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { toast } from "sonner";

interface Invoice {
  id: string;
  invoiceNumber: string;
  status: string;
  total: number;
  currency: string;
  clientName: string;
  issueDate: string;
  dueDate: string;
}

async function fetchInvoices(search?: string, status?: string): Promise<{ items: Invoice[] }> {
  const url = new URL("/api/invoices", window.location.origin);
  if (search) url.searchParams.set("search", search);
  if (status) url.searchParams.set("status", status);
  const res = await fetch(url.toString());
  const json = await res.json();
  return { items: json.data.items ?? [] };
}

async function deleteInvoice(id: string) {
  const res = await fetch(`/api/invoices/${id}`, { method: "DELETE" });
  if (!res.ok) throw new Error("Failed to delete");
  return id;
}

export default function InvoicesPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState<string | undefined>();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["invoices", search, status],
    queryFn: () => fetchInvoices(search, status),
  });

  const del = useMutation({
    mutationFn: deleteInvoice,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["invoices"] });
      qc.invalidateQueries({ queryKey: ["dashboard-stats"] });
      toast.success("Invoice deleted");
    },
    onError: () => toast.error("Failed to delete invoice"),
  });

  const invoices = data?.items ?? [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Invoices</h1>
          <p className="text-sm text-muted-foreground">Search, filter, and manage every invoice you&apos;ve created.</p>
        </div>
        <Button asChild>
          <Link href="/app/invoices/new">
            <Plus className="size-4" /> New invoice
          </Link>
        </Button>
      </div>

      <Card className="overflow-hidden">
        <div className="border-b border-border/40 p-4 flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
            <Input
              placeholder="Search by number, client, email…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <div className="flex gap-1.5">
            {["all", "draft", "sent", "paid", "overdue"].map((s) => (
              <Button
                key={s}
                variant={(status ?? "all") === s ? "default" : "outline"}
                size="sm"
                onClick={() => setStatus(s === "all" ? undefined : s)}
                className="capitalize"
              >
                {s}
              </Button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : invoices.length === 0 ? (
          <div className="p-12 text-center">
            <FileText className="size-10 text-muted-foreground/50 mx-auto mb-3" />
            <p className="text-muted-foreground mb-4">No invoices yet. Create your first one in seconds.</p>
            <Button asChild>
              <Link href="/app/invoices/new">
                <Plus className="size-4" /> Create invoice
              </Link>
            </Button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-4 py-3 font-medium">Invoice</th>
                  <th className="text-left px-4 py-3 font-medium">Client</th>
                  <th className="text-left px-4 py-3 font-medium">Status</th>
                  <th className="text-right px-4 py-3 font-medium">Total</th>
                  <th className="text-left px-4 py-3 font-medium hidden md:table-cell">Issued</th>
                  <th className="text-right px-4 py-3 font-medium w-20">Actions</th>
                </tr>
              </thead>
              <tbody>
                {invoices.map((inv) => (
                  <tr key={inv.id} className="border-t border-border/40 hover:bg-muted/20 transition-colors">
                    <td className="px-4 py-3">
                      <Link href={`/app/invoices/${inv.id}`} className="font-mono text-foreground hover:text-primary">
                        {inv.invoiceNumber}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-foreground">{inv.clientName || "—"}</td>
                    <td className="px-4 py-3"><StatusBadge status={inv.status} /></td>
                    <td className="px-4 py-3 text-right tabular-nums text-foreground">{formatMoney(inv.total, inv.currency)}</td>
                    <td className="px-4 py-3 text-muted-foreground hidden md:table-cell">{inv.issueDate}</td>
                    <td className="px-4 py-3 text-right">
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" size="icon" className="size-8">
                            <MoreHorizontal className="size-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuItem asChild>
                            <Link href={`/app/invoices/${inv.id}`}><Eye className="size-3.5 mr-2" /> View</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem asChild>
                            <Link href={`/app/invoices/${inv.id}/edit`}><Pencil className="size-3.5 mr-2" /> Edit</Link>
                          </DropdownMenuItem>
                          <DropdownMenuItem
                            className="text-destructive focus:text-destructive"
                            onClick={() => {
                              if (confirm("Delete this invoice?")) del.mutate(inv.id);
                            }}
                          >
                            <Trash2 className="size-3.5 mr-2" /> Delete
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    draft: { label: "Draft", variant: "secondary" },
    sent: { label: "Sent", variant: "default" },
    paid: { label: "Paid", variant: "default" },
    overdue: { label: "Overdue", variant: "destructive" },
  };
  const v = map[status] ?? { label: status, variant: "outline" as const };
  return <Badge variant={v.variant} className={status === "paid" ? "bg-primary text-primary-foreground" : ""}>{v.label}</Badge>;
}

function formatMoney(n: number, currency: string) {
  try {
    return new Intl.NumberFormat("en-US", { style: "currency", currency }).format(n || 0);
  } catch {
    return `$${(n || 0).toFixed(2)}`;
  }
}
