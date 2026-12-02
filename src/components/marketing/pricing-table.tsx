"use client";
import { useState } from "react";
import Link from "next/link";
import { Check, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PLANS } from "@/lib/stripe";

type Interval = "monthly" | "yearly";

export function PricingTable() {
  const [interval, setInterval] = useState<Interval>("monthly");

  return (
    <div>
      <div className="flex justify-center mb-8">
        <div className="inline-flex rounded-full border border-border bg-card p-1 text-sm">
          {(["monthly", "yearly"] as const).map((i) => (
            <button
              key={i}
              onClick={() => setInterval(i)}
              className={`px-4 py-1.5 rounded-full transition-colors ${
                interval === i ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {i === "monthly" ? "Monthly" : "Yearly"}
              {i === "yearly" && <span className="ml-1.5 text-xs opacity-80">save ~17%</span>}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6 max-w-5xl mx-auto">
        {PLANS.map((plan) => {
          const price = interval === "monthly" ? plan.priceMonthly : plan.priceYearly;
          const period = interval === "monthly" ? "/mo" : "/yr";
          return (
            <Card
              key={plan.id}
              className={`relative p-6 flex flex-col ${
                plan.highlight
                  ? "border-primary/60 ring-1 ring-primary/30 shadow-lg shadow-primary/10"
                  : "border-border/60"
              }`}
            >
              {plan.highlight && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground flex items-center gap-1">
                  <Sparkles className="size-3" /> Most popular
                </div>
              )}
              <div className="mb-4">
                <h3 className="text-lg font-semibold text-foreground">{plan.name}</h3>
                <div className="mt-2 flex items-baseline gap-1">
                  <span className="text-4xl font-bold tracking-tight text-foreground">${price}</span>
                  <span className="text-sm text-muted-foreground">{price > 0 ? period : ""}</span>
                </div>
                {price === 0 && (
                  <p className="text-sm text-muted-foreground mt-1">Forever free</p>
                )}
              </div>
              <ul className="space-y-2 mb-6 flex-1">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-start gap-2 text-sm text-muted-foreground">
                    <Check className="size-4 text-primary mt-0.5 shrink-0" />
                    <span>{f}</span>
                  </li>
                ))}
              </ul>
              <Button
                asChild
                variant={plan.highlight ? "default" : "outline"}
                className="w-full"
              >
                <Link href={price === 0 ? "/signup" : "/signup"}>
                  {plan.id === "free" ? "Start free" : `Upgrade to ${plan.name}`}
                </Link>
              </Button>
            </Card>
          );
        })}
      </div>
      <p className="text-center text-xs text-muted-foreground mt-6">
        Prices in USD. Cancel anytime. Stripe handles all billing securely.
      </p>
    </div>
  );
}
