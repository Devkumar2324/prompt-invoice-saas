/** POST /api/stripe/portal — open the Stripe customer portal for subscription management. */
import { db } from "@/lib/db";
import { ok, fail, withErrors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { getStripe } from "@/lib/stripe";
import { env, stripeConfigured } from "@/lib/env";

export const POST = withErrors(async () => {
  const user = await requireUser();
  if (!stripeConfigured()) {
    return fail("Stripe is not configured.", 503, { code: "STRIPE_NOT_CONFIGURED" });
  }
  const sub = await db.subscription.findUnique({ where: { userId: user.id } });
  if (!sub?.stripeCustomerId) {
    return fail("No Stripe customer found for your account.", 404);
  }
  const stripe = getStripe()!;
  const session = await stripe.billingPortal.sessions.create({
    customer: sub.stripeCustomerId,
    return_url: `${env().APP_PUBLIC_URL}/app/settings`,
  });
  return ok({ url: session.url });
});
