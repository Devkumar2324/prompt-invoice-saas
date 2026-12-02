"use client";

import Link from "next/link";
import {
  ArrowRight,
  FileText,
  Github,
  Linkedin,
  Twitter,
  Zap,
  ShieldCheck,
  Globe,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/theme-toggle";
import { FeaturesGrid } from "@/components/marketing/features-grid";
import { PromptDemo } from "@/components/marketing/prompt-demo";
import { PricingTable } from "@/components/marketing/pricing-table";
import { Faq } from "@/components/marketing/faq";

export default function Home() {
  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* ─── Nav ─────────────────────────────────────────────────────────── */}
      <header className="sticky top-0 z-40 border-b border-border/40 bg-background/80 backdrop-blur-md">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2">
            <div className="size-8 rounded-lg bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
              <FileText className="size-4 text-primary" />
            </div>
            <span className="font-semibold text-foreground tracking-tight">PromptToInvoice</span>
          </Link>
          <nav className="hidden md:flex items-center gap-7 text-sm">
            <a href="#features" className="text-muted-foreground hover:text-foreground transition-colors">Features</a>
            <a href="#demo" className="text-muted-foreground hover:text-foreground transition-colors">AI demo</a>
            <a href="#pricing" className="text-muted-foreground hover:text-foreground transition-colors">Pricing</a>
            <a href="#faq" className="text-muted-foreground hover:text-foreground transition-colors">FAQ</a>
          </nav>
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
              <Link href="/login">Sign in</Link>
            </Button>
            <Button asChild size="sm">
              <Link href="/signup">
                Start free <ArrowRight className="size-3.5" />
              </Link>
            </Button>
          </div>
        </div>
      </header>

      {/* ─── Hero ────────────────────────────────────────────────────────── */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-grid opacity-50" aria-hidden />
        <div className="absolute inset-0 bg-radial-emerald" aria-hidden />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-12 sm:pb-20 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-medium text-primary mb-6">
            <Zap className="size-3" />
            Powered by Gemini 2.5 Flash
          </div>
          <h1 className="mx-auto max-w-4xl text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-foreground">
            Turn one sentence into a{" "}
            <span className="bg-gradient-to-r from-primary to-emerald-400 bg-clip-text text-transparent">
              polished, tax-ready invoice
            </span>
          </h1>
          <p className="mx-auto mt-6 max-w-2xl text-base sm:text-lg text-muted-foreground leading-relaxed">
            PromptToInvoice is the AI-powered invoicing SaaS for US and European freelancers.
            Generate, share, email, and export invoices — without spreadsheets, templates, or
            copy-paste.
          </p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            <Button asChild size="lg">
              <Link href="/signup">
                Create your first invoice <ArrowRight className="size-4" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#demo">Try the live AI demo</a>
            </Button>
          </div>
          <div className="mt-10 flex flex-wrap items-center justify-center gap-x-8 gap-y-3 text-xs text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="size-3.5 text-primary" /> No credit card required
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Globe className="size-3.5 text-primary" /> USD · EUR · GBP
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="size-3.5 text-primary" /> PDF export included
            </span>
          </div>
        </div>
      </section>

      {/* ─── Live demo ──────────────────────────────────────────────────── */}
      <section id="demo" className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center mb-10">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            From prompt to invoice in seconds
          </h2>
          <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
            Edit the prompt below or pick an example, then hit Generate. This is the exact
            Gemini call your account makes when you sign up.
          </p>
        </div>
        <PromptDemo />
      </section>

      {/* ─── Features ───────────────────────────────────────────────────── */}
      <section id="features" className="border-t border-border/40 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Everything you need to get paid
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              A complete invoicing workflow — from AI generation to delivery — wrapped in a
              production-grade SaaS architecture.
            </p>
          </div>
          <FeaturesGrid />
        </div>
      </section>

      {/* ─── How it works ──────────────────────────────────────────────── */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {[
            { step: "01", title: "Describe the work", desc: "Type a sentence: 'Designed 3 landing pages for Acme, 8 hours at $120/hr, 20% tax, due in 14 days.' Gemini returns a complete invoice JSON." },
            { step: "02", title: "Review & customize", desc: "Tweak line items, attach your logo and signature, set the tax percent and currency. Everything auto-recomputes." },
            { step: "03", title: "Send and get paid", desc: "Email the invoice via Resend, share a public link, or download a PDF. Clients pay you directly — no platform fees." },
          ].map((s) => (
            <div key={s.step} className="relative">
              <div className="text-5xl font-bold text-primary/20 mb-3">{s.step}</div>
              <h3 className="text-lg font-semibold text-foreground mb-2">{s.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ─── Pricing ────────────────────────────────────────────────────── */}
      <section id="pricing" className="border-t border-border/40 bg-muted/20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
          <div className="text-center mb-12">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Simple, transparent pricing
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              Start free, upgrade when you grow. No platform fees on the invoices you send.
            </p>
          </div>
          <PricingTable />
        </div>
      </section>

      {/* ─── FAQ ────────────────────────────────────────────────────────── */}
      <section id="faq" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:py-24">
        <div className="text-center mb-12">
          <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
            Frequently asked questions
          </h2>
        </div>
        <Faq />
      </section>

      {/* ─── Final CTA ──────────────────────────────────────────────────── */}
      <section className="border-t border-border/40">
        <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 py-16 sm:py-20">
          <div className="rounded-2xl bg-gradient-to-br from-primary/15 via-primary/5 to-transparent border border-primary/20 p-8 sm:p-12 text-center">
            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-foreground">
              Ship your first invoice in under a minute
            </h2>
            <p className="mt-4 text-muted-foreground max-w-2xl mx-auto">
              No credit card. No setup. Just sign up, describe your work, and send.
            </p>
            <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
              <Button asChild size="lg">
                <Link href="/signup">
                  Start free <ArrowRight className="size-4" />
                </Link>
              </Button>
              <Button asChild size="lg" variant="outline">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* ─── Footer ─────────────────────────────────────────────────────── */}
      <footer className="mt-auto border-t border-border/40 bg-background">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div className="col-span-2 md:col-span-1">
              <div className="flex items-center gap-2 mb-3">
                <div className="size-7 rounded-lg bg-primary/15 ring-1 ring-primary/30 flex items-center justify-center">
                  <FileText className="size-3.5 text-primary" />
                </div>
                <span className="font-semibold text-foreground">PromptToInvoice</span>
              </div>
              <p className="text-sm text-muted-foreground max-w-xs">
                AI-powered invoicing for US and European freelancers. Built on Next.js 16,
                Prisma, and Stripe.
              </p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-foreground mb-3">Product</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#features" className="text-muted-foreground hover:text-foreground">Features</a></li>
                <li><a href="#demo" className="text-muted-foreground hover:text-foreground">AI demo</a></li>
                <li><a href="#pricing" className="text-muted-foreground hover:text-foreground">Pricing</a></li>
                <li><a href="#faq" className="text-muted-foreground hover:text-foreground">FAQ</a></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-medium text-foreground mb-3">Account</h4>
              <ul className="space-y-2 text-sm">
                <li><Link href="/signup" className="text-muted-foreground hover:text-foreground">Sign up</Link></li>
                <li><Link href="/login" className="text-muted-foreground hover:text-foreground">Sign in</Link></li>
                <li><Link href="/app/dashboard" className="text-muted-foreground hover:text-foreground">Dashboard</Link></li>
                <li><Link href="/app/business" className="text-muted-foreground hover:text-foreground">Business profile</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-sm font-medium text-foreground mb-3">Legal</h4>
              <ul className="space-y-2 text-sm">
                <li><a href="#" className="text-muted-foreground hover:text-foreground">Privacy</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-foreground">Terms</a></li>
                <li><a href="#" className="text-muted-foreground hover:text-foreground">Security</a></li>
              </ul>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-8 border-t border-border/40">
            <p className="text-xs text-muted-foreground">
              © {new Date().getFullYear()} PromptToInvoice. All rights reserved.
            </p>
            <div className="flex items-center gap-3 text-muted-foreground">
              <a href="#" aria-label="Twitter" className="hover:text-foreground"><Twitter className="size-4" /></a>
              <a href="#" aria-label="GitHub" className="hover:text-foreground"><Github className="size-4" /></a>
              <a href="#" aria-label="LinkedIn" className="hover:text-foreground"><Linkedin className="size-4" /></a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
