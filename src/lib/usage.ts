/** Plan + usage helpers — enforcement happens here, not in the UI. */
import { db } from "./db";
import { getPlan, type PlanId } from "./stripe";

export interface UsageSummary {
  invoicesThisMonth: number;
  aiThisMonth: number;
  emailsThisMonth: number;
}

export async function getMonthlyUsage(userId: string): Promise<UsageSummary> {
  const startOfMonth = new Date();
  startOfMonth.setDate(1);
  startOfMonth.setHours(0, 0, 0, 0);

  const events = await db.usageEvent.findMany({
    where: {
      userId,
      createdAt: { gte: startOfMonth },
    },
    select: { type: true },
  });

  return {
    invoicesThisMonth: events.filter((e) => e.type === "invoice.create").length,
    aiThisMonth: events.filter((e) => e.type === "ai.generate").length,
    emailsThisMonth: events.filter((e) => e.type === "email.send").length,
  };
}

export async function getCurrentPlan(userId: string): Promise<PlanId> {
  const sub = await db.subscription.findUnique({
    where: { userId },
    select: { plan: true, status: true, currentPeriodEnd: true },
  });
  if (!sub || sub.status !== "active") return "free";
  // If subscription ended, downgrade
  if (sub.currentPeriodEnd && sub.currentPeriodEnd < new Date() && sub.plan !== "free") {
    return "free";
  }
  return sub.plan as PlanId;
}

export async function recordUsage(userId: string, type: "invoice.create" | "ai.generate" | "email.send", meta: Record<string, unknown> = {}): Promise<void> {
  await db.usageEvent.create({
    data: { userId, type, meta: JSON.stringify(meta) },
  });
}

/** Throws a 402-style Error if the user has hit their plan limit for the given feature. */
export async function enforceLimit(userId: string, feature: "invoice" | "ai" | "email"): Promise<void> {
  const planId = await getCurrentPlan(userId);
  const plan = getPlan(planId);
  const usage = await getMonthlyUsage(userId);

  if (feature === "invoice") {
    if (plan.invoiceLimit !== null && usage.invoicesThisMonth >= plan.invoiceLimit) {
      const err = new Error(`You've reached your monthly invoice limit (${plan.invoiceLimit}). Upgrade to create more.`) as Error & { status?: number; code?: string };
      err.status = 402;
      err.code = "LIMIT_INVOICE";
      throw err;
    }
  } else if (feature === "ai") {
    const limit = planId === "free" ? 10 : planId === "pro" ? 200 : null;
    if (limit !== null && usage.aiThisMonth >= limit) {
      const err = new Error(`You've reached your monthly AI generation limit (${limit}). Upgrade for more.`) as Error & { status?: number; code?: string };
      err.status = 402;
      err.code = "LIMIT_AI";
      throw err;
    }
  } else if (feature === "email") {
    if (planId === "free") {
      const err = new Error("Email sending requires a Pro plan or higher.") as Error & { status?: number; code?: string };
      err.status = 402;
      err.code = "PLAN_REQUIRED";
      throw err;
    }
  }
}
