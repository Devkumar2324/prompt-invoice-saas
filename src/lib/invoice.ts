/** Currency list + formatting helpers used by both server and client. */
export const CURRENCIES = [
  { code: "USD", symbol: "$", label: "US Dollar" },
  { code: "EUR", symbol: "€", label: "Euro" },
  { code: "GBP", symbol: "£", label: "British Pound" },
] as const;

export type CurrencyCode = (typeof CURRENCIES)[number]["code"];

export function formatMoney(amount: number, currency: string = "USD"): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(Number.isFinite(amount) ? amount : 0);
  } catch {
    return `$${(amount || 0).toFixed(2)}`;
  }
}

export function currencySymbol(code: string = "USD"): string {
  return CURRENCIES.find((c) => c.code === code.toUpperCase())?.symbol ?? "$";
}

export interface InvoiceLineItem {
  id: string;
  description: string;
  qty: number;
  unitPrice: number;
}

export interface InvoiceTotals {
  subtotal: number;
  tax: number;
  total: number;
}

export function computeTotals(items: InvoiceLineItem[] = [], taxPercent = 0): InvoiceTotals {
  const safe = Array.isArray(items) ? items.filter(Boolean) : [];
  const subtotal = safe.reduce(
    (sum, item) => sum + Number(item.qty || 0) * Number(item.unitPrice || 0),
    0,
  );
  const tax = (subtotal * Number(taxPercent || 0)) / 100;
  const total = subtotal + tax;
  return { subtotal, tax, total };
}

export function sanitizeItems(raw: unknown): InvoiceLineItem[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item, i) => ({
      id: typeof item?.id === "string" ? item.id : String(i + 1),
      description: typeof item?.description === "string" ? item.description.trim() : "",
      qty: Number(item?.qty ?? 1),
      unitPrice: Number(item?.unitPrice ?? 0),
    }))
    .filter((item) => item.description.length > 0)
    .map((item) => ({
      ...item,
      qty: Number.isFinite(item.qty) && item.qty > 0 ? item.qty : 1,
      unitPrice: Number.isFinite(item.unitPrice) && item.unitPrice >= 0 ? item.unitPrice : 0,
    }));
}

export function generateInvoiceNumber(prefix = "INV"): string {
  const ts = Date.now().toString();
  const suffix = Math.floor(Math.random() * 900000).toString().padStart(6, "0");
  return `${prefix}-${ts.slice(-6)}-${suffix}`;
}

export function todayISO(): string {
  return new Date().toISOString().slice(0, 10);
}

export function addDaysISO(days: number, from: string = todayISO()): string {
  const d = new Date(from + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
