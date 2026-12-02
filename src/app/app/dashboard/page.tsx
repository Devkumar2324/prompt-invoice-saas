"use client";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import {
  DollarSign,
  FileText,
  Clock,
  CheckCircle2,
  ArrowUpRight,
  ArrowDownRight,
  Plus,
  Sparkles,
} from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Badge } from "@/components/ui/badge";

interface Stats {
  counts: { invoices: number; paid: number; draft: number; sent: number; overdue: number };
  outstanding: number;
  collected: number;
  lastMonthRevenue: number;
  revenueSeries: { month: string; revenue: number }[];
  plan: { id: string; name: string; invoiceLimit: number | null };
  usage: { invoicesThisMonth: number; aiThisMonth: number; emailsThisMonth: number };
}

async function fetchStats(): Promise<Stats> {
  const res = await fetch("/api/dashboard/stats");
  const json = await res.json();
  return json.data;
}

export default function DashboardPage() {
  const { data, isLoading } = useQuery({ queryKey: ["dashboard-stats"], queryFn: fetchStats });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground">Dashboard</h1>
          <p className="text-sm text-muted-foreground">Track invoices, revenue, and usage at a glance.</p>
        </div>
        <Button asChild>
          <Link href="/app/invoices/new">
            <Plus className="size-4" /> New invoice
          </Link>
        </Button>
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <KpiCard
          label="Collected"
          value={data ? formatMoney(data.collected) : null}
          icon={<DollarSign className="size-4" />}
          loading={isLoading}
          accent="up"
          hint="Total of paid invoices"
        />
        <KpiCard
          label="Outstanding"
          value={data ? formatMoney(data.outstanding) : null}
          icon={<Clock className="size-4" />}
          loading={isLoading}
          accent="warn"
          hint="Sent + overdue"
        />
        <KpiCard
          label="Invoices"
          value={data ? String(data.counts.invoices) : null}
          icon={<FileText className="size-4" />}
          loading={isLoading}
          hint={`${data ? data.counts.paid : 0} paid`}
        />
        <KpiCard
          label="Overdue"
          value={data ? String(data.counts.overdue) : null}
          icon={<ArrowUpRight className="size-4" />}
          loading={isLoading}
          accent="danger"
          hint={data && data.counts.overdue > 0 ? "Needs attention" : "All good"}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Revenue chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Revenue (last 6 months)</CardTitle>
            <CardDescription>Sum of paid invoices per month, in USD</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : (
              <RevenueChart data={data?.revenueSeries ?? []} />
            )}
          </CardContent>
        </Card>

        {/* Usage card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plan &amp; usage</CardTitle>
            <CardDescription>{data?.plan.name ?? "Free"} plan</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <UsageRow
              label="Invoices this month"
              used={data?.usage.invoicesThisMonth ?? 0}
              limit={data?.plan.invoiceLimit ?? null}
            />
            <UsageRow label="AI generations" used={data?.usage.aiThisMonth ?? 0} limit={data?.plan.id === "free" ? 10 : data?.plan.id === "pro" ? 200 : null} />
            <UsageRow label="Emails sent" used={data?.usage.emailsThisMonth ?? 0} limit={data?.plan.id === "free" ? 0 : null} />
            <Button asChild variant="outline" size="sm" className="w-full">
              <Link href="/app/settings">Manage plan</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* AI helper banner */}
      <Card className="border-primary/30 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent">
        <CardContent className="flex flex-wrap items-center justify-between gap-3 p-6">
          <div className="flex items-start gap-3">
            <div className="size-10 rounded-lg bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
              <Sparkles className="size-5 text-primary" />
            </div>
            <div>
              <p className="font-medium text-foreground">Generate an invoice from a sentence</p>
              <p className="text-sm text-muted-foreground">Describe your work in plain English and let Gemini build the invoice.</p>
            </div>
          </div>
          <Button asChild>
            <Link href="/app/invoices/new">
              Try AI invoice <ArrowUpRight className="size-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>
    </div>
  );
}

function KpiCard({
  label,
  value,
  icon,
  loading,
  accent,
  hint,
}: {
  label: string;
  value: string | null;
  icon: React.ReactNode;
  loading?: boolean;
  accent?: "up" | "warn" | "danger";
  hint?: string;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs uppercase tracking-wider text-muted-foreground">{label}</span>
          <span className={
            accent === "up" ? "text-primary" :
            accent === "warn" ? "text-amber-500" :
            accent === "danger" ? "text-destructive" :
            "text-muted-foreground"
          }>{icon}</span>
        </div>
        <div className="mt-2 text-2xl font-bold tracking-tight text-foreground tabular-nums">
          {loading ? <Skeleton className="h-7 w-24" /> : value ?? "—"}
        </div>
        {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
      </CardContent>
    </Card>
  );
}

function UsageRow({ label, used, limit }: { label: string; used: number; limit: number | null }) {
  const pct = limit === null ? 0 : Math.min(100, Math.round((used / limit) * 100));
  return (
    <div>
      <div className="flex justify-between text-sm">
        <span className="text-muted-foreground">{label}</span>
        <span className="text-foreground tabular-nums">
          {used}
          {limit !== null ? ` / ${limit}` : ""}
        </span>
      </div>
      {limit !== null && (
        <div className="mt-1.5 h-1.5 rounded-full bg-muted overflow-hidden">
          <div className="h-full bg-primary rounded-full transition-all" style={{ width: `${pct}%` }} />
        </div>
      )}
      {limit === null && <Badge variant="secondary" className="mt-1.5 text-[10px]">Unlimited</Badge>}
    </div>
  );
}

function RevenueChart({ data }: { data: { month: string; revenue: number }[] }) {
  const max = Math.max(1, ...data.map((d) => d.revenue));
  return (
    <div className="flex items-end justify-between gap-2 sm:gap-4 h-64 pt-4">
      {data.map((d, i) => {
        const height = Math.max(4, (d.revenue / max) * 100);
        return (
          <div key={i} className="flex-1 flex flex-col items-center gap-2">
            <div className="w-full flex-1 flex items-end">
              <div
                className="w-full rounded-t-md bg-gradient-to-t from-primary/40 to-primary transition-all hover:from-primary hover:to-primary/80"
                style={{ height: `${height}%` }}
                title={`${d.month}: ${formatMoney(d.revenue)}`}
              />
            </div>
            <span className="text-xs text-muted-foreground">{d.month}</span>
          </div>
        );
      })}
    </div>
  );
}

function formatMoney(n: number) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(n || 0);
}
