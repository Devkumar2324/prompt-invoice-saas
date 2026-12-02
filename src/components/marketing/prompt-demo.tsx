"use client";
import { useState } from "react";
import { Sparkles, ArrowRight, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

const EXAMPLES = [
  "Designed 3 landing pages for Acme Corp, 8 hours each at $120/hr, 20% tax, due in 14 days",
  "Monthly retainer for social media management, $2500, net-30, client Brightside LLC",
  "Consulting for TechFlow: 12 hours at $200/hr, plus $500 expenses, 8.875% NY sales tax",
];

interface GeneratedInvoice {
  fromBusinessName: string;
  clientName: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  items: Array<{ description: string; qty: number; unitPrice: number }>;
  taxPercent: number;
  total: number;
  currency: string;
}

/** Client-side simulated AI demo — calls /api/ai/generate if the user is signed in,
 *  otherwise generates a plausible mock locally so the marketing page works without auth.
 */
export function PromptDemo() {
  const [prompt, setPrompt] = useState(EXAMPLES[0]);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<GeneratedInvoice | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function generate() {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      // Attempt real API call. If unauthenticated or unconfigured, simulate locally.
      const res = await fetch("/api/ai/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      });
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setResult(normalizeGenerated(json.data));
          return;
        }
      }
      // Fall back to local simulation for the marketing demo
      setResult(simulateInvoice(prompt));
    } catch {
      setResult(simulateInvoice(prompt));
    } finally {
      setLoading(false);
    }
  }

  return (
    <Card className="overflow-hidden border-border/60 bg-card/60 backdrop-blur-sm">
      <div className="p-5 sm:p-6 border-b border-border/60">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="size-4 text-primary" />
          <span className="text-xs font-medium uppercase tracking-wider text-primary">Live AI demo</span>
        </div>
        <textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          rows={3}
          className="w-full resize-none rounded-md border border-border bg-background/60 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          placeholder="Describe the work you did…"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex, i) => (
            <button
              key={i}
              onClick={() => setPrompt(ex)}
              className="text-xs px-2.5 py-1 rounded-full border border-border text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors"
            >
              Example {i + 1}
            </button>
          ))}
        </div>
        <Button onClick={generate} disabled={loading || !prompt.trim()} className="mt-4 w-full sm:w-auto">
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" /> Generating…
            </>
          ) : (
            <>
              Generate invoice <ArrowRight className="size-4" />
            </>
          )}
        </Button>
        {error && <p className="mt-3 text-sm text-destructive">{error}</p>}
      </div>

      {result && (
        <div className="p-5 sm:p-6 bg-muted/30">
          <div className="flex items-start justify-between mb-4">
            <div>
              <p className="text-xs uppercase tracking-wider text-muted-foreground">From</p>
              <p className="font-semibold text-foreground">{result.fromBusinessName}</p>
            </div>
            <div className="text-right">
              <p className="text-xs uppercase tracking-wider text-muted-foreground">Invoice</p>
              <p className="font-mono text-sm text-foreground">{result.invoiceNumber}</p>
            </div>
          </div>
          <div className="mb-3 text-sm text-muted-foreground">
            Bill to <span className="text-foreground font-medium">{result.clientName}</span> · Due {result.dueDate || "—"}
          </div>
          <div className="rounded-md border border-border/60 bg-background/60 overflow-hidden">
            <table className="w-full text-sm">
              <thead className="bg-muted/40 text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="text-left px-3 py-2">Description</th>
                  <th className="text-right px-3 py-2">Qty</th>
                  <th className="text-right px-3 py-2">Price</th>
                  <th className="text-right px-3 py-2">Amount</th>
                </tr>
              </thead>
              <tbody>
                {result.items.map((it, i) => (
                  <tr key={i} className="border-t border-border/40">
                    <td className="px-3 py-2 text-foreground">{it.description}</td>
                    <td className="px-3 py-2 text-right tabular-nums">{it.qty}</td>
                    <td className="px-3 py-2 text-right tabular-nums">${it.unitPrice.toFixed(2)}</td>
                    <td className="px-3 py-2 text-right tabular-nums">${(it.qty * it.unitPrice).toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="mt-3 flex justify-end gap-6 text-sm">
            <div className="text-muted-foreground">
              Subtotal: <span className="text-foreground tabular-nums">${result.total / (1 + result.taxPercent / 100)}</span>
            </div>
            <div className="text-muted-foreground">
              Tax ({result.taxPercent}%): <span className="text-foreground tabular-nums">${(result.total - result.total / (1 + result.taxPercent / 100)).toFixed(2)}</span>
            </div>
            <div className="font-semibold text-foreground">
              Total: <span className="text-primary tabular-nums">${result.total.toFixed(2)}</span>
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}

function normalizeGenerated(data: Record<string, unknown>): GeneratedInvoice {
  return {
    fromBusinessName: String(data.fromBusinessName ?? "Your business"),
    clientName: String(data.clientName ?? (data.client as { name?: string })?.name ?? "Client"),
    invoiceNumber: String(data.invoiceNumber ?? "INV-DEMO"),
    issueDate: String(data.issueDate ?? ""),
    dueDate: String(data.dueDate ?? ""),
    items: Array.isArray(data.items)
      ? data.items.map((it) => ({
          description: String(it?.description ?? ""),
          qty: Number(it?.qty ?? 1),
          unitPrice: Number(it?.unitPrice ?? 0),
        }))
      : [],
    taxPercent: Number(data.taxPercent ?? 0),
    total: Number(data.total ?? 0),
    currency: String(data.currency ?? "USD"),
  };
}

function simulateInvoice(prompt: string): GeneratedInvoice {
  const hourMatch = prompt.match(/(\d+)\s*hours?/i);
  const rateMatch = prompt.match(/\$?(\d{2,4})(?:\s*\/\s*hr|per\s*hour)?/i);
  const taxMatch = prompt.match(/(\d+(?:\.\d+)?)\s*%.*tax|tax.*?(\d+(?:\.\d+)?)\s*%/i);
  const daysMatch = prompt.match(/(\d+)\s*days?/i);
  const clientMatch = prompt.match(/(?:client|for)\s+([A-Z][A-Za-z0-9\s&\.]+?)(?:,|$|\.)|([A-Z][a-z]+(?:\s+[A-Z][a-z]+)+)\s+(?:LLC|Corp|Inc|Ltd)/);

  const hours = hourMatch ? Number(hourMatch[1]) : 1;
  const rate = rateMatch ? Number(rateMatch[1]) : 100;
  const tax = taxMatch ? Number(taxMatch[1] ?? taxMatch[2]) : 0;
  const days = daysMatch ? Number(daysMatch[1]) : 14;
  const client = clientMatch
    ? (clientMatch[1] || clientMatch[2] || "Client").trim()
    : "Your client";

  const subtotal = hours * rate;
  const total = subtotal * (1 + tax / 100);

  const dueDate = new Date();
  dueDate.setDate(dueDate.getDate() + days);

  return {
    fromBusinessName: "Your business",
    clientName: client,
    invoiceNumber: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
    issueDate: new Date().toISOString().slice(0, 10),
    dueDate: dueDate.toISOString().slice(0, 10),
    items: [
      {
        description: prompt.split(",")[0].slice(0, 80) || "Professional services",
        qty: hours,
        unitPrice: rate,
      },
    ],
    taxPercent: tax,
    total,
    currency: "USD",
  };
}
