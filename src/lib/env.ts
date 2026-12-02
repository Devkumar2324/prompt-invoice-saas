/**
 * Centralized, validated runtime config.
 *
 * Browser-safe: when imported into a client bundle (where process.env only has
 * NEXT_PUBLIC_* vars), env() returns a permissive partial object instead of
 * throwing. The full validation only runs server-side.
 *
 * Throws early if any required env var is missing in production.
 */
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  NEXTAUTH_URL: z.string().url().or(z.literal("http://localhost:3000")).default("http://localhost:3000"),
  NEXTAUTH_SECRET: z.string().min(8, "NEXTAUTH_SECRET must be at least 8 chars"),

  // Optional providers — features gracefully degrade if absent
  GEMINI_API_KEY: z.string().optional(),
  STRIPE_SECRET_KEY: z.string().optional(),
  STRIPE_WEBHOOK_SECRET: z.string().optional(),
  STRIPE_PRICE_PRO_MONTHLY: z.string().optional(),
  STRIPE_PRICE_PRO_YEARLY: z.string().optional(),
  STRIPE_PRICE_BUSINESS_MONTHLY: z.string().optional(),
  STRIPE_PRICE_BUSINESS_YEARLY: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  // Accept both bare email ("a@b.com") and RFC 5322 "Name <a@b.com>" format
  EMAIL_FROM: z
    .string()
    .refine(
      (v) => /^[^@]+@[^@]+\.[^@]+$/.test(v.replace(/^.*<(.+)>$/, "$1")),
      "Must be a valid email or 'Name <email>'",
    )
    .default("no-reply@example.com"),

  // Public app URL used for absolute links in emails / public invoice page
  APP_PUBLIC_URL: z.string().url().or(z.literal("http://localhost:3000")).default("http://localhost:3000"),
});

export type Env = z.infer<typeof schema>;

const isBrowser = typeof window !== "undefined";

let cached: Env | null = null;

export function env(): Env {
  if (cached) return cached;

  // Browsers only see NEXT_PUBLIC_* vars, so any server-only env access would
  // fail validation. Return a permissive stub so client-side imports of modules
  // that reference env() (like the PLANS catalog) don't crash.
  if (isBrowser) {
    const browserStub = {
      ...(process.env as unknown as Record<string, string>),
      NODE_ENV: process.env.NODE_ENV ?? "development",
      NEXTAUTH_URL: "http://localhost:3000",
      NEXTAUTH_SECRET: "",
      DATABASE_URL: "",
      APP_PUBLIC_URL: "http://localhost:3000",
      EMAIL_FROM: "no-reply@example.com",
    } as unknown as Env;
    cached = browserStub;
    return cached;
  }

  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join(".")}: ${i.message}`)
      .join("\n");
    if (process.env.NODE_ENV === "production") {
      throw new Error(`Invalid environment configuration:\n${issues}`);
    }
    console.warn(
      "[env] Invalid configuration (running in dev, will continue with defaults):\n" + issues,
    );
    // fall back to raw values for the optional ones
    cached = process.env as unknown as Env;
    return cached;
  }
  cached = parsed.data;
  return cached;
}

/** True when Stripe is fully configured (key + at least one price). Server-only. */
export function stripeConfigured(): boolean {
  if (isBrowser) return false;
  const e = env();
  return Boolean(
    e.STRIPE_SECRET_KEY && (e.STRIPE_PRICE_PRO_MONTHLY || e.STRIPE_PRICE_BUSINESS_MONTHLY),
  );
}

/** True when Gemini AI is configured. Server-only. */
export function geminiConfigured(): boolean {
  if (isBrowser) return false;
  return Boolean(env().GEMINI_API_KEY);
}

/** True when Resend email is configured. Server-only. */
export function resendConfigured(): boolean {
  if (isBrowser) return false;
  return Boolean(env().RESEND_API_KEY);
}