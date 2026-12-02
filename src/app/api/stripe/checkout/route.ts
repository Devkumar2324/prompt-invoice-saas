/** POST /api/stripe/checkout — create a Checkout session for a plan upgrade. */
import { z } from "zod";
import { db } from "@/lib/db";
import { ok, fail, withErrors, validate } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getStripe, PLANS, type PlanId } from "@/lib/stripe";
import { env, stripeConfigured } from "@/lib/env";

const schema = z.object({
  plan: z.enum(["pro", "business"]),
  interval: z.enum(["monthly", "yearly"]),
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();

  if (!stripeConfigured()) {
    return fail("Stripe is not configured on this server.", 503, { code: "STRIPE_NOT_CONFIGURED" });
  }

  const body = await req.json().catch(() => ({}));
  const v = validate(schema, body);
  if (!v.ok) return v.response;

  const plan = PLANS.find((p) => p.id === (v.data.plan as PlanId));
  if (!plan) return fail("Unknown plan", 400);
  const priceId = v.data.interval === "monthly" ? plan.stripePrices.monthly : plan.stripePrices.yearly;
  if (!priceId) return fail("This plan is not available for purchase yet.", 400, { code: "NO_PRICE" });

  const stripe = getStripe()!;
  const sub = await db.subscription.findUnique({ where: { userId: user.id } });
  let customerId = sub?.stripeCustomerId ?? undefined;

  // Reuse existing Stripe customer if we already have one
  if (!customerId) {
    const customer = await stripe.customers.create({
      email: user.email,
      name: user.name ?? undefined,
      metadata: { userId: user.id },
    });
    customerId = customer.id;
    await db.subscription.upsert({
      where: { userId: user.id },
      create: { userId: user.id, stripeCustomerId: customerId, plan: "free", status: "active" },
      update: { stripeCustomerId: customerId },
    });
  }

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    customer: customerId,
    line_items: [{ price: priceId, quantity: 1 }],
    success_url: `${env().APP_PUBLIC_URL}/app/settings?upgrade=success`,
    cancel_url: `${env().APP_PUBLIC_URL}/app/settings?upgrade=cancelled`,
    metadata: { userId: user.id, plan: plan.id, interval: v.data.interval },
    subscription_data: { metadata: { userId: user.id, plan: plan.id } },
  });

  return ok({ url: session.url });
});
