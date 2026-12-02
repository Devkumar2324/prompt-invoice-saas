"use client";
import { ChevronDown } from "lucide-react";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";

const FAQS = [
  {
    q: "Do I need a credit card to try it?",
    a: "No. The Free plan lets you create up to 5 invoices a month, generate up to 10 AI invoices, and share public links — no card required. Upgrade only when you outgrow the limits.",
  },
  {
    q: "Which currencies and tax regimes are supported?",
    a: "USD, EUR, and GBP are built in. You set a manual tax percent per invoice (or a default on your business profile) — perfect for US sales tax or EU VAT. We don't lock you to a specific tax engine.",
  },
  {
    q: "How does AI invoice generation work?",
    a: "You describe the work in plain English ('Designed a landing page for Acme, 8 hours at $120/hr, 20% tax'). Google Gemini 2.5 Flash parses your text and returns a structured invoice JSON which you can review and edit before saving.",
  },
  {
    q: "Are my invoices and clients private?",
    a: "Every query is scoped to your user id — no one else can read your data. Passwords are bcrypt-hashed, sessions are JWT-based, and all API inputs are zod-validated. Public invoice links use unguessable tokens and only expose the invoice they refer to.",
  },
  {
    q: "Can I send invoices by email?",
    a: "Yes — Pro and Business plans integrate with Resend to deliver branded invoice emails with a 'View invoice' button. Free plan users can still share the public link manually.",
  },
  {
    q: "What happens if I cancel?",
    a: "Your subscription cancels at the end of the current billing period and you drop back to the Free plan. Your invoices and business profile stay intact.",
  },
];

export function Faq() {
  return (
    <Accordion type="single" collapsible className="max-w-3xl mx-auto">
      {FAQS.map((f, i) => (
        <AccordionItem key={i} value={`item-${i}`}>
          <AccordionTrigger className="text-left text-base font-medium text-foreground hover:no-underline">
            {f.q}
            <ChevronDown className="size-4 text-muted-foreground" />
          </AccordionTrigger>
          <AccordionContent className="text-sm text-muted-foreground leading-relaxed">
            {f.a}
          </AccordionContent>
        </AccordionItem>
      ))}
    </Accordion>
  );
}
