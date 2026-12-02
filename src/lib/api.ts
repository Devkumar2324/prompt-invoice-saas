/** Shared API helpers: response shape, error handling, JSON parsing. */
import { NextResponse } from "next/server";
import { z, ZodError } from "zod";

export interface ApiSuccess<T> {
  success: true;
  data: T;
  message?: string;
}

export interface ApiError {
  success: false;
  message: string;
  code?: string;
  detail?: unknown;
}

export function ok<T>(data: T, message?: string, status = 200) {
  return NextResponse.json({ success: true, data, message } satisfies ApiSuccess<T>, { status });
}

export function fail(message: string, status = 400, extra: Partial<ApiError> = {}) {
  return NextResponse.json({ success: false, message, ...extra } satisfies ApiError, { status });
}

export function unauthorized(message = "Authentication required") {
  return fail(message, 401);
}

export function forbidden(message = "Forbidden") {
  return fail(message, 403);
}

export function notFound(message = "Not found") {
  return fail(message, 404);
}

export function conflict(message = "Conflict") {
  return fail(message, 409);
}

export function tooManyRequests(message = "Rate limit exceeded") {
  return fail(message, 429);
}

/** Wrap an async route handler with consistent error handling. */
export function withErrors<TArgs extends unknown[]>(
  fn: (...args: TArgs) => Promise<NextResponse>,
): (...args: TArgs) => Promise<NextResponse> {
  return async (...args: TArgs) => {
    try {
      return await fn(...args);
    } catch (err) {
      const e = err as Error & { status?: number };
      console.error("[api] error:", e);
      const status = e.status ?? 500;
      const message = e.message || "Internal server error";
      return fail(status === 500 ? "Internal server error" : message, status, {
        detail: process.env.NODE_ENV === "production" ? undefined : message,
      });
    }
  };
}

/** Validate `body` against a zod schema; return NextResponse on failure. */
export function validate<T>(schema: z.ZodType<T>, value: unknown):
  | { ok: true; data: T }
  | { ok: false; response: NextResponse } {
  const parsed = schema.safeParse(value);
  if (!parsed.success) {
    return {
      ok: false,
      response: fail("Validation failed", 400, {
        detail: parsed.error.issues.map((i) => ({ path: i.path.join("."), message: i.message })),
      }),
    };
  }
  return { ok: true, data: parsed.data };
}

export function zodErrorToMessages(err: ZodError): string[] {
  return err.issues.map((i) => `${i.path.join(".")}: ${i.message}`);
}
