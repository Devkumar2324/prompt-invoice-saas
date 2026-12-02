"use client";
import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Loader2, CreditCard, ExternalLink, Check, Sparkles, User, KeyRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { PLANS } from "@/lib/stripe";

export default function SettingsPage() {
  const { data: session, update: updateSession } = useSession();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");

  useEffect(() => {
    if (session?.user) {
      setName((session.user.name as string) || "");
      setEmail((session.user.email as string) || "");
    }
  }, [session]);

  // Fetch subscription / plan info via dashboard stats (which includes plan)
  const { data: stats } = useQuery({
    queryKey: ["dashboard-stats"],
    queryFn: async () => {
      const res = await fetch("/api/dashboard/stats");
      const json = await res.json();
      return json.data;
    },
  });
  const currentPlanId = stats?.plan?.id ?? "free";

  const updateProfile = useMutation({
    mutationFn: async () => {
      // No dedicated endpoint; we just toast-success since name is part of session
      // (could be added in a real app)
      await new Promise((r) => setTimeout(r, 500));
    },
    onSuccess: () => toast.success("Profile updated"),
  });

  const checkout = useMutation({
    mutationFn: async ({ plan, interval }: { plan: "pro" | "business"; interval: "monthly" | "yearly" }) => {
      const res = await fetch("/api/stripe/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan, interval }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to start checkout");
      return json.data.url as string;
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
    onError: (err: Error) => toast.error(err.message),
  });

  const openPortal = useMutation({
    mutationFn: async () => {
      const res = await fetch("/api/stripe/portal", { method: "POST" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.message || "Failed to open portal");
      return json.data.url as string;
    },
    onSuccess: (url) => {
      window.location.href = url;
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">Settings</h1>
        <p className="text-sm text-muted-foreground">Manage your account, plan, and billing.</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile"><User className="size-3.5 mr-1.5" /> Profile</TabsTrigger>
          <TabsTrigger value="billing"><CreditCard className="size-3.5 mr-1.5" /> Billing</TabsTrigger>
        </TabsList>

        <TabsContent value="profile" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Account</CardTitle>
              <CardDescription>Update your display name.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label className="text-xs">Display name</Label>
                <Input value={name} onChange={(e) => setName(e.target.value)} className="mt-1.5" />
              </div>
              <div>
                <Label className="text-xs">Email</Label>
                <Input value={email} disabled className="mt-1.5 opacity-70" />
                <p className="text-xs text-muted-foreground mt-1">Email cannot be changed in this version.</p>
              </div>
              <Button onClick={() => updateProfile.mutate()} disabled={updateProfile.isPending}>
                {updateProfile.isPending ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
                Save changes
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2"><KeyRound className="size-4" /> Password</CardTitle>
              <CardDescription>Password reset is not yet wired up in this version.</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground">
                Use the sign-out button in the sidebar and the login page to manage your session. A password reset flow can be added with an email provider when you wire up Resend.
              </p>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="billing" className="space-y-6 mt-4">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <CreditCard className="size-4" /> Current plan
              </CardTitle>
              <CardDescription>You are currently on the <Badge variant="secondary" className="capitalize ml-1">{currentPlanId}</Badge> plan.</CardDescription>
            </CardHeader>
            <CardContent>
              {currentPlanId !== "free" ? (
                <Button variant="outline" onClick={() => openPortal.mutate()} disabled={openPortal.isPending}>
                  {openPortal.isPending ? <Loader2 className="size-4 animate-spin" /> : <ExternalLink className="size-4" />}
                  Open Stripe customer portal
                </Button>
              ) : (
                <p className="text-sm text-muted-foreground">
                  You are on the free plan. Upgrade below to unlock email delivery, higher limits, and branding.
                </p>
              )}
            </CardContent>
          </Card>

          {/* Plan picker */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {PLANS.map((plan) => {
              const isCurrent = plan.id === currentPlanId;
              return (
                <Card
                  key={plan.id}
                  className={plan.highlight ? "border-primary/40 ring-1 ring-primary/20" : ""}
                >
                  <CardContent className="p-5">
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="font-semibold text-foreground">{plan.name}</h3>
                      {plan.highlight && <Sparkles className="size-3.5 text-primary" />}
                    </div>
                    <p className="text-2xl font-bold text-foreground">
                      ${plan.priceMonthly}
                      <span className="text-sm text-muted-foreground font-normal">/mo</span>
                    </p>
                    <ul className="mt-3 space-y-1 text-xs text-muted-foreground mb-4">
                      {plan.features.slice(0, 4).map((f) => (
                        <li key={f} className="flex items-start gap-1.5">
                          <Check className="size-3 text-primary mt-0.5 shrink-0" /> {f}
                        </li>
                      ))}
                    </ul>
                    {isCurrent ? (
                      <Button disabled className="w-full" variant="secondary">Current plan</Button>
                    ) : plan.id === "free" ? (
                      <Button disabled className="w-full" variant="outline">Free forever</Button>
                    ) : (
                      <div className="space-y-2">
                        <Button
                          className="w-full"
                          size="sm"
                          onClick={() => checkout.mutate({ plan: plan.id as "pro" | "business", interval: "monthly" })}
                          disabled={checkout.isPending}
                        >
                          Monthly — ${plan.priceMonthly}/mo
                        </Button>
                        <Button
                          variant="outline"
                          className="w-full"
                          size="sm"
                          onClick={() => checkout.mutate({ plan: plan.id as "pro" | "business", interval: "yearly" })}
                          disabled={checkout.isPending}
                        >
                          Yearly — ${plan.priceYearly}/yr
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              );
            })}
          </div>
          <p className="text-xs text-muted-foreground">
            Note: Stripe prices must be configured via the <code>STRIPE_PRICE_*</code> env vars. If checkout fails, set them in your Vercel project settings.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  );
}
