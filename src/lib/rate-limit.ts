/** Lightweight in-memory rate limiter for API routes.
 *  Suitable for single-instance deployments (Vercel serverless with caveats).
 *  For multi-instance, swap with @upstash/ratelimit + Redis.
 */
interface Bucket {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, Bucket>();

interface RateLimitOptions {
  /** Unique key — usually `${userId}:${route}` or `ip:${ip}:${route}`. */
  key: string;
  /** Maximum events in the window. */
  limit: number;
  /** Window size in ms. */
  windowMs: number;
}

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  resetAt: number;
}

export function rateLimit(opts: RateLimitOptions): RateLimitResult {
  const now = Date.now();
  const existing = buckets.get(opts.key);
  if (!existing || existing.resetAt < now) {
    const bucket: Bucket = { count: 1, resetAt: now + opts.windowMs };
    buckets.set(opts.key, bucket);
    return { ok: true, remaining: opts.limit - 1, resetAt: bucket.resetAt };
  }
  if (existing.count >= opts.limit) {
    return { ok: false, remaining: 0, resetAt: existing.resetAt };
  }
  existing.count += 1;
  return { ok: true, remaining: opts.limit - existing.count, resetAt: existing.resetAt };
}

/** Convenience: per-user limiter that throws a 429-style Error if exceeded. */
export function enforceRateLimit(opts: RateLimitOptions): void {
  const r = rateLimit(opts);
  if (!r.ok) {
    const err = new Error("Rate limit exceeded. Try again later.") as Error & { status?: number };
    err.status = 429;
    throw err;
  }
}

/** Prune expired buckets periodically to prevent memory growth. */
if (typeof setInterval !== "undefined") {
  setInterval(() => {
    const now = Date.now();
    for (const [k, b] of buckets) {
      if (b.resetAt < now) buckets.delete(k);
    }
  }, 60_000).unref?.();
}
