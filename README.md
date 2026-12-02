# PromptToInvoice

**AI-powered invoicing SaaS for US and European freelancers.** Turn one sentence
into a polished, tax-ready invoice. Generate, share publicly, email, and export
to PDF — built on a production-grade Next.js 16 + TypeScript + Prisma stack.

![PromptToInvoice](https://img.shields.io/badge/Next.js-16-black) ![TypeScript](https://img.shields.io/badge/TypeScript-5-blue) ![Prisma](https://img.shields.io/badge/Prisma-6-cyan) ![Stripe](https://img.shields.io/badge/Stripe-integrated-purple) ![Gemini](https://img.shields.io/badge/Google%20Gemini-2.5-orange)

## ✨ Features

- **AI invoice generation** — describe the work in plain English; Google Gemini
  2.5 Flash returns a structured invoice JSON you can review and edit.
- **Public invoice links** — every invoice gets an unguessable token URL
  (`/i/<token>`) that clients can open without an account.
- **PDF export** — server-side PDFKit rendering with logo, signature, and tax
  breakdown. Crisp on every device and printer.
- **Email delivery** — branded invoice emails via Resend, with a "View invoice"
  button linking to the public page.
- **Stripe billing** — Free / Pro / Business tiers with monthly and yearly
  plans. Stripe Checkout handles upgrades, Customer Portal handles management,
  webhooks sync subscription state.
- **Multi-currency + manual tax** — USD, EUR, GBP, and a per-invoice tax
  percent (US sales tax or EU VAT — your call).
- **Production-grade security** — NextAuth credentials, bcrypt-hashed
  passwords, JWT sessions, zod-validated inputs, per-user rate limits, and
  owner-scoped queries on every read/write.
- **Polished UX** — shadcn/ui New York style, emerald accent, dark mode by
  default with light toggle, fully responsive.

## 🛠️ Tech stack

| Layer        | Choice                                    |
| ------------ | ----------------------------------------- |
| Framework    | Next.js 16 (App Router) + TypeScript 5    |
| Styling      | Tailwind CSS 4 + shadcn/ui (New York)     |
| Database     | Prisma ORM + SQLite (Turso for prod)      |
| Auth         | NextAuth.js v4 (credentials + JWT)        |
| AI           | Google Gemini 2.5 Flash (`@google/genai`) |
| Billing      | Stripe Checkout + Customer Portal + webhooks |
| Email        | Resend                                    |
| PDF          | PDFKit                                    |
| Charts       | Recharts                                  |
| State        | TanStack Query + Zustand                  |

## 🚀 Quick start

```bash
# 1. Install dependencies
bun install

# 2. Copy env vars and fill them in
cp .env.example .env
# Edit .env — at minimum set NEXTAUTH_SECRET (openssl rand -base64 32)

# 3. Push the Prisma schema to SQLite
bun run db:push

# 4. Start the dev server
bun run dev
```

Open <http://localhost:3000>. Sign up, create a business profile, then generate
your first invoice with AI or manually.

> The dev server starts automatically in this sandbox. In your own environment
> run `bun run dev` (or `npm run dev`) manually.

## ⚙️ Environment variables

See [`.env.example`](./.env.example) for the full list with comments.

**Required for core functionality:**
- `DATABASE_URL` — SQLite file path (dev) or Turso libsql URL (prod)
- `NEXTAUTH_SECRET` — long random string (`openssl rand -base64 32`)
- `NEXTAUTH_URL` — public URL of the app
- `APP_PUBLIC_URL` — same as NEXTAUTH_URL, used for absolute links in emails

**Optional — features gracefully degrade if missing:**
- `GEMINI_API_KEY` — without it, the AI generate endpoint returns 503
- `STRIPE_SECRET_KEY` + `STRIPE_PRICE_*` — without these, the upgrade buttons
  show but checkout returns 503
- `STRIPE_WEBHOOK_SECRET` — needed to sync subscription state from Stripe
- `RESEND_API_KEY` + `EMAIL_FROM` — without them, the email button returns 503

## 📁 Project structure

```
src/
├── app/
│   ├── api/
│   │   ├── auth/[...nextauth]/route.ts   # NextAuth handler
│   │   ├── auth/register/route.ts        # Email+password registration
│   │   ├── business-profile/route.ts     # GET / POST / PUT
│   │   ├── invoices/route.ts             # GET (list) / POST (create)
│   │   ├── invoices/[id]/route.ts        # GET / PUT / DELETE
│   │   ├── invoices/[id]/pdf/route.ts    # PDFKit PDF stream
│   │   ├── invoices/[id]/email/route.ts  # Send via Resend
│   │   ├── ai/generate/route.ts          # Gemini invoice generation
│   │   ├── clients/route.ts              # Lightweight CRM
│   │   ├── dashboard/stats/route.ts      # KPIs + revenue series
│   │   ├── public/invoice/[token]/route.ts # Public read-only view
│   │   └── stripe/
│   │       ├── checkout/route.ts         # Create Checkout session
│   │       ├── portal/route.ts           # Open Customer Portal
│   │       └── webhook/route.ts          # Stripe webhook handler
│   ├── login/                            # Sign-in page
│   ├── signup/                           # Sign-up page
│   ├── i/[token]/page.tsx                # Public invoice page
│   ├── app/                              # Authenticated app
│   │   ├── layout.tsx                    # AppShell + auth gate
│   │   ├── dashboard/page.tsx
│   │   ├── invoices/page.tsx             # List
│   │   ├── invoices/new/page.tsx         # Create (with AI modal)
│   │   ├── invoices/[id]/page.tsx        # Preview
│   │   ├── invoices/[id]/edit/page.tsx   # Edit (reuses create)
│   │   ├── business/page.tsx             # Business profile
│   │   └── settings/page.tsx             # Profile + billing
│   ├── layout.tsx                        # Root layout + providers
│   ├── page.tsx                          # Marketing landing
│   └── globals.css                       # Theme tokens + helpers
├── components/
│   ├── ui/                               # shadcn/ui (pre-installed)
│   ├── marketing/                        # Landing page sections
│   ├── app/app-shell.tsx                 # Sidebar + topbar
│   ├── providers.tsx                     # Theme + Session + Query
│   └── theme-toggle.tsx
└── lib/
    ├── auth.ts                           # NextAuth config + helpers
    ├── api.ts                            # ok/fail/validate wrappers
    ├── db.ts                             # Prisma client singleton
    ├── email.ts                          # Resend client + templates
    ├── env.ts                            # Zod-validated env config
    ├── gemini.ts                         # Gemini client + prompt
    ├── invoice.ts                        # Currency + totals helpers
    ├── rate-limit.ts                     # In-memory rate limiter
    ├── stripe.ts                         # Stripe client + plan catalog
    ├── usage.ts                          # Plan limits + metering
    └── utils.ts                          # cn() classnames helper
```

## 🌐 API reference

All routes under `/api/*` return `{ success, data, message }` (or
`{ success, message, code, detail }` on error). Authenticated routes require a
`Cookie: next-auth.session-token=...` header (set automatically by NextAuth
after sign-in).

| Method | Route                                | Description                                |
| ------ | ------------------------------------ | ------------------------------------------ |
| POST   | `/api/auth/register`                 | Email+password registration                |
| POST   | `/api/auth/callback/credentials`     | NextAuth credentials sign-in               |
| GET    | `/api/auth/me` (via session)         | Current user                               |
| GET    | `/api/business-profile`              | Get current user's profile                 |
| POST   | `/api/business-profile`              | Upsert profile                             |
| PUT    | `/api/business-profile`              | Update profile                             |
| GET    | `/api/invoices`                      | List invoices (search, status, cursor)     |
| POST   | `/api/invoices`                      | Create invoice                             |
| GET    | `/api/invoices/:id`                  | Get invoice (with items)                   |
| PUT    | `/api/invoices/:id`                  | Update invoice                             |
| DELETE | `/api/invoices/:id`                  | Delete invoice                             |
| GET    | `/api/invoices/:id/pdf`              | Download PDF                               |
| POST   | `/api/invoices/:id/email`            | Send invoice email via Resend              |
| POST   | `/api/ai/generate`                   | Gemini invoice generation                  |
| GET    | `/api/clients`                       | List clients                               |
| POST   | `/api/clients`                       | Upsert client                              |
| GET    | `/api/dashboard/stats`               | KPIs + revenue series + usage              |
| GET    | `/api/public/invoice/:token`         | Public read-only invoice                   |
| POST   | `/api/stripe/checkout`               | Create Stripe Checkout session             |
| POST   | `/api/stripe/portal`                 | Open Stripe Customer Portal                |
| POST   | `/api/stripe/webhook`                | Stripe webhook receiver                    |

## 💳 SaaS plans

| Plan     | Price (mo/yr)   | Invoice limit | AI limit | Email | Branding  |
| -------- | --------------- | ------------- | -------- | ----- | --------- |
| Free     | $0              | 5 / month     | 10 / mo  | —     | Default   |
| Pro      | $19 / $190      | 100 / month   | 200 / mo | ✓     | Custom    |
| Business | $49 / $490      | Unlimited     | Unlimited| ✓     | No branding |

Plans are defined in [`src/lib/stripe.ts`](./src/lib/stripe.ts). To make them
purchasable, create matching Price IDs in Stripe and set them as
`STRIPE_PRICE_PRO_MONTHLY`, etc.

## 🌍 Deploy to Vercel

1. Push this repo to GitHub.
2. Import it on [vercel.com](https://vercel.com) — Vercel auto-detects Next.js.
3. Add all env vars from `.env.example` in **Project Settings → Environment Variables**.
4. For the database, create a Turso database and set `DATABASE_URL` to the
   libsql connection string. Run `bun run db:push` once locally with that URL
   to create tables.
5. In Stripe, create the 4 prices (Pro monthly, Pro yearly, Business monthly,
   Business yearly) and a webhook endpoint pointing to
   `https://<your-domain>/api/stripe/webhook` listening to
   `checkout.session.completed`, `customer.subscription.created`,
   `customer.subscription.updated`, `customer.subscription.deleted`.
6. Deploy.

## 🧱 Local production build

```bash
bun run db:generate
bun run build
bun run start
```

The build outputs a standalone server in `.next/standalone/`.

## 🔒 Security notes

- Passwords are bcrypt-hashed (cost factor 10).
- JWT sessions are signed with `NEXTAUTH_SECRET` (30-day expiry).
- Every Prisma query that touches user-owned data is scoped by `ownerId`.
- API inputs are validated with zod schemas; malformed payloads return 400.
- The AI route enforces both a per-user monthly usage limit (from plan) and a
  per-minute rate limit (5 calls).
- The Stripe webhook verifies the signature against the raw body.
- Public invoice tokens use Prisma's `cuid()` — 24-character unguessable strings.

## 📝 License

MIT.
