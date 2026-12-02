/** POST /api/stripe/webhook — handle Stripe events.
 *  Verify the signature, then update the user's subscription record.
 *
 *  Important: this route must receive the raw body (no JSON parsing middleware
 *  above it). Next.js Route Handlers give us req.text() which we pass to
 *  Stripe for verification.
 */
import Stripe from "stripe";
import { db } from "@/lib/db";
import { getStripe } from "@/lib/stripe";
import { env } from "@/lib/env";

// Always treat this route as dynamic and skip body parsing
export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export async function POST(req: Request) {
  const sig = req.headers.get("stripe-signature");
  if (!sig) return new Response("Missing signature", { status: 400 });

  const webhookSecret = env().STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) return new Response("Webhook secret not configured", { status: 500 });

  const stripe = getStripe();
  if (!stripe) return new Response("Stripe not configured", { status: 500 });

  const rawBody = await req.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(rawBody, sig, webhookSecret);
  } catch (err) {
    console.error("[stripe] webhook signature verification failed:", (err as Error).message);
    return new Response(`Webhook Error: ${(err as Error).message}`, { status: 400 });
  }

  try {
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const userId = session.metadata?.userId;
        const plan = session.metadata?.plan;
        if (userId && plan) {
          await db.subscription.update({
            where: { userId },
            data: {
              plan,
              status: "active",
              stripeSubscriptionId: session.subscription as string | null,
              currentPeriodEnd: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
            },
          });
        }
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.created": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata.userId;
        if (userId) {
          const plan = sub.metadata.plan ?? "free";
          const priceId = sub.items.data[0]?.price.id;
          const periodEnd = sub.current_period_end ? new Date(sub.current_period_end * 1000) : null;
          await db.subscription.update({
            where: { userId },
            data: {
              plan,
              status: sub.status,
              stripeSubscriptionId: sub.id,
              stripePriceId: priceId,
              currentPeriodEnd: periodEnd,
              cancelAtPeriodEnd: sub.cancel_at_period_end,
            },
          });
        }
        break;
      }
      case "customer.subscription.deleted": {
        const sub = event.data.object as Stripe.Subscription;
        const userId = sub.metadata.userId;
        if (userId) {
          await db.subscription.update({
            where: { userId },
            data: { plan: "free", status: "canceled", currentPeriodEnd: null },
          });
        }
        break;
      }
      default:
        // Acknowledge unhandled events
        break;
    }
  } catch (err) {
    console.error("[stripe] webhook handler error:", err);
    return new Response("Internal error", { status: 500 });
  }

  return Response.json({ received: true });
}
