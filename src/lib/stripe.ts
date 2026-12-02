/** Stripe client + plan catalog.
 *
 * IMPORTANT: env() is NOT called at module load — the PLANS array uses
 * getters for stripe price IDs so this module is safe to import from client
 * components (the pricing table) without crashing when server-only env vars
 * aren't present in the browser bundle.
 */
import Stripe from "stripe";
import { env, stripeConfigured } from "./env";

let stripeClient: Stripe | null = null;

export function getStripe(): Stripe | null {
  if (!stripeConfigured()) return null;
  if (!stripeClient) {
    stripeClient = new Stripe(env().STRIPE_SECRET_KEY!, {
      // Pin to a known-good API version. Newer versions may have breaking changes.
      apiVersion: "2025-08-27.basil" as Stripe.LatestApiVersion,
      typescript: true,
    });
  }
  return stripeClient;
}

export type PlanId = "free" | "pro" | "business";

export interface PlanConfig {
  id: PlanId;
  name: string;
  priceMonthly: number; // USD
  priceYearly: number; // USD
  invoiceLimit: number | null; // null = unlimited
  features: string[];
  highlight?: boolean;
  stripePrices: {
    monthly?: string;
    yearly?: string;
  };
}

/** Single source of truth for SaaS plans, mirrored on the marketing page.
 *  stripePrices is a getter so env() is only read on the server (when the
 *  checkout route calls `plan.stripePrices.monthly`). The browser bundle
 *  never triggers env validation.
 */
export const PLANS: PlanConfig[] = [
  {
    id: "free",
    name: "Free",
    priceMonthly: 0,
    priceYearly: 0,
    invoiceLimit: 5,
    features: [
      "5 invoices / month",
      "1 business profile",
      "AI invoice generation (10 / month)",
      "Public invoice links",
      "PDF download",
    ],
    get stripePrices() {
      return {};
    },
  },
  {
    id: "pro",
    name: "Pro",
    priceMonthly: 19,
    priceYearly: 190,
    invoiceLimit: 100,
    features: [
      "100 invoices / month",
      "Unlimited business profiles",
      "AI invoice generation (200 / month)",
      "Email invoices via Resend",
      "Custom logo, stamp & signature",
      "Priority support",
    ],
    highlight: true,
    get stripePrices() {
      return {
        monthly: env().STRIPE_PRICE_PRO_MONTHLY,
        yearly: env().STRIPE_PRICE_PRO_YEARLY,
      };
    },
  },
  {
    id: "business",
    name: "Business",
    priceMonthly: 49,
    priceYearly: 490,
    invoiceLimit: null,
    features: [
      "Unlimited invoices",
      "Unlimited AI generation",
      "Bulk email invoices",
      "Remove PromptToInvoice branding",
      "API access",
      "Dedicated support",
    ],
    get stripePrices() {
      return {
        monthly: env().STRIPE_PRICE_BUSINESS_MONTHLY,
        yearly: env().STRIPE_PRICE_BUSINESS_YEARLY,
      };
    },
  },
];

export function getPlan(id: PlanId | string | undefined): PlanConfig {
  return PLANS.find((p) => p.id === id) ?? PLANS[0];
}

export function isFeatureAvailableForPlan(plan: PlanId, feature: "email" | "ai" | "bulk"): boolean {
  if (feature === "email") return plan !== "free";
  if (feature === "ai") return true;
  if (feature === "bulk") return plan === "business";
  return true;
}