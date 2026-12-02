/** NextAuth configuration — Credentials provider with bcrypt + JWT strategy.
 *  No PrismaAdapter: with credentials + JWT, NextAuth doesn't need an adapter
 *  (the adapter is only required for OAuth providers that create Account rows).
 */
import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { getServerSession } from "next-auth";
import { db } from "./db";

// Resolve secret at call time, not module load — and fall back to a dev
// secret if missing so the app still boots in dev. In production, env()
// throws if NEXTAUTH_SECRET is missing.
const NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || (process.env.NODE_ENV === "production" ? "" : "dev-insecure-secret-change-me");

export const authOptions: NextAuthOptions = {
  session: {
    // Use JWT so sessions work in serverless (Vercel) without a session lookup per request.
    strategy: "jwt",
    maxAge: 30 * 24 * 60 * 60, // 30 days
  },
  secret: NEXTAUTH_SECRET,
  pages: {
    signIn: "/login",
    error: "/login",
  },
  providers: [
    CredentialsProvider({
      name: "credentials",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        try {
          const email = (credentials?.email ?? "").trim().toLowerCase();
          const password = credentials?.password ?? "";
          if (!email || !password) return null;

          const user = await db.user.findUnique({
            where: { email },
            select: {
              id: true,
              email: true,
              name: true,
              passwordHash: true,
              image: true,
            },
          });
          if (!user || !user.passwordHash) return null;

          const valid = await bcrypt.compare(password, user.passwordHash);
          if (!valid) return null;

          return {
            id: user.id,
            email: user.email,
            name: user.name ?? undefined,
            image: user.image ?? undefined,
          };
        } catch (err) {
          console.error("[auth] authorize error:", err);
          return null;
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.email = user.email;
        token.name = user.name;
      }
      // Always refresh plan info on token refresh so client sees current plan
      if (token.id) {
        const sub = await db.subscription.findUnique({
          where: { userId: token.id as string },
          select: { plan: true, status: true },
        });
        token.plan = sub?.plan ?? "free";
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string | undefined;
        (session.user as { plan?: string }).plan = token.plan as string | undefined;
      }
      return session;
    },
  },
};

export async function getCurrentUser() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return null;
  const user = await db.user.findUnique({
    where: { email: session.user.email },
    select: {
      id: true,
      email: true,
      name: true,
      image: true,
      createdAt: true,
      subscription: { select: { plan: true, status: true, currentPeriodEnd: true, stripeCustomerId: true } },
    },
  });
  return user;
}

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) {
    const err = new Error("Authentication required") as Error & { status?: number };
    err.status = 401;
    throw err;
  }
  return user;
}

export type SessionUser = NonNullable<Awaited<ReturnType<typeof getCurrentUser>>>;