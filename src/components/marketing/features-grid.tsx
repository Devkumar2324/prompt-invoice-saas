"use client";
import { Sparkles, FileText, Link2, Mail, CreditCard, ShieldCheck, Zap } from "lucide-react";
import { Card } from "@/components/ui/card";

const FEATURES = [
  {
    icon: Sparkles,
    title: "AI invoice generation",
    desc: "Describe the work in plain English. Gemini 2.5 turns it into a structured, tax-ready invoice in seconds.",
  },
  {
    icon: Link2,
    title: "Public invoice links",
    desc: "Every invoice gets a shareable URL your clients can open without an account. View, download, or pay in one click.",
  },
  {
    icon: FileText,
    title: "PDF export",
    desc: "Server-side PDF rendering with your logo, signature, and tax breakdown. Crisp on every device and printer.",
  },
  {
    icon: Mail,
    title: "Email delivery",
    desc: "Send invoices directly from PromptToInvoice via Resend. Clients get a branded email with a View Invoice button.",
  },
  {
    icon: CreditCard,
    title: "Stripe billing",
    desc: "Built-in SaaS billing with monthly and yearly plans. Stripe Checkout and Customer Portal handle the entire lifecycle.",
  },
  {
    icon: ShieldCheck,
    title: "Production-grade security",
    desc: "NextAuth credentials, hashed passwords, per-user rate limits, validated inputs, and scoped data access on every query.",
  },
];

export function FeaturesGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
      {FEATURES.map((f) => (
        <Card
          key={f.title}
          className="p-6 border-border/60 bg-card/50 backdrop-blur-sm hover:border-primary/40 hover:bg-card transition-all"
        >
          <div className="size-10 rounded-lg bg-primary/10 text-primary flex items-center justify-center mb-4 ring-1 ring-primary/20">
            <f.icon className="size-5" />
          </div>
          <h3 className="text-base font-semibold text-foreground mb-2">{f.title}</h3>
          <p className="text-sm text-muted-foreground leading-relaxed">{f.desc}</p>
        </Card>
      ))}
    </div>
  );
}
