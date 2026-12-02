/** GET /api/dashboard/stats — KPI numbers + revenue series for the last 6 months. */
import { db } from "@/lib/db";
import { ok, withErrors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getMonthlyUsage, getCurrentPlan } from "@/lib/usage";
import { getPlan } from "@/lib/stripe";

export const GET = withErrors(async () => {
  const user = await requireUser();

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const startOfLastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [invoices, paidInvoices, draftInvoices, sentInvoices, overdueInvoices, lastMonthPaid] = await Promise.all([
    db.invoice.count({ where: { ownerId: user.id } }),
    db.invoice.count({ where: { ownerId: user.id, status: "paid" } }),
    db.invoice.count({ where: { ownerId: user.id, status: "draft" } }),
    db.invoice.count({ where: { ownerId: user.id, status: "sent" } }),
    db.invoice.count({ where: { ownerId: user.id, status: "overdue" } }),
    db.invoice.aggregate({
      _sum: { total: true },
      where: { ownerId: user.id, status: "paid", paidAt: { gte: startOfLastMonth, lt: startOfMonth } },
    }),
  ]);

  // Revenue series: last 6 months, sum of paid invoices grouped by month
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const paid = await db.invoice.findMany({
    where: { ownerId: user.id, status: "paid", paidAt: { gte: sixMonthsAgo } },
    select: { total: true, currency: true, paidAt: true },
  });

  const series: { month: string; revenue: number }[] = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const monthStart = d;
    const monthEnd = new Date(now.getFullYear(), now.getMonth() - i + 1, 1);
    const sum = paid
      .filter((p) => p.paidAt && p.paidAt >= monthStart && p.paidAt < monthEnd)
      .reduce((acc, p) => acc + (p.currency === "USD" ? p.total : p.total), 0);
    series.push({ month: d.toLocaleString("en-US", { month: "short" }), revenue: Math.round(sum * 100) / 100 });
  }

  const outstanding = await db.invoice.aggregate({
    _sum: { total: true },
    where: { ownerId: user.id, status: { in: ["sent", "overdue"] } },
  });
  const collected = await db.invoice.aggregate({
    _sum: { total: true },
    where: { ownerId: user.id, status: "paid" },
  });

  const usage = await getMonthlyUsage(user.id);
  const planId = await getCurrentPlan(user.id);
  const plan = getPlan(planId);

  return ok({
    counts: { invoices, paid: paidInvoices, draft: draftInvoices, sent: sentInvoices, overdue: overdueInvoices },
    outstanding: outstanding._sum.total ?? 0,
    collected: collected._sum.total ?? 0,
    lastMonthRevenue: lastMonthPaid._sum.total ?? 0,
    revenueSeries: series,
    plan: { id: plan.id, name: plan.name, invoiceLimit: plan.invoiceLimit },
    usage,
  });
});
