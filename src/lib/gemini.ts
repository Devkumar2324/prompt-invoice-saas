/** Google Gemini client for AI invoice generation. */
import { GoogleGenAI } from "@google/genai";
import { env, geminiConfigured } from "./env";

let client: GoogleGenAI | null = null;

export function getGemini(): GoogleGenAI | null {
  if (!geminiConfigured()) return null;
  if (!client) {
    client = new GoogleGenAI({ apiKey: env().GEMINI_API_KEY! });
  }
  return client;
}

export const GEMINI_MODEL_CANDIDATES = [
  "gemini-3.5-flash-lite",
  "gemini-3.6-flash",
  "gemini-3.7-flash",
] as const;

/** Build the system instruction sent to Gemini for invoice generation. */
export function buildInvoicePrompt(promptText: string): string {
  const today = new Date().toISOString().slice(0, 10);
  const template = {
    invoiceNumber: `INV-${Math.floor(1000 + Math.random() * 9000)}`,
    issueDate: today,
    dueDate: "",
    fromBusinessName: "",
    fromEmail: "",
    fromAddress: "",
    fromPhone: "",
    fromTaxId: "",
    clientName: "",
    clientEmail: "",
    clientAddress: "",
    clientPhone: "",
    items: [
      { id: "1", description: "", qty: 1, unitPrice: 0 },
    ],
    taxPercent: 0,
    currency: "USD",
    notes: "",
  };

  return `You are an invoice generation assistant for a US/Europe SaaS.

Task:
- Analyze the user's input text.
- Produce a valid JSON object ONLY.
- Do not return markdown, code fences, or explanations.
- Include ALL fields from the schema below, even if empty.
- Dates must be YYYY-MM-DD.
- qty, unitPrice, taxPercent must be numbers.
- Currency must be one of: USD, EUR, GBP.

Schema:
${JSON.stringify(template, null, 2)}

User input:
${promptText}

Return JSON only.`;
}

/** Extract the first {...} block from a possibly-markdown-wrapped response. */
export function extractJsonObject(text: string): string | null {
  const first = text.indexOf("{");
  const last = text.lastIndexOf("}");
  if (first === -1 || last === -1 || last <= first) return null;
  return text.slice(first, last + 1);
}

export function extractTextFromResponse(response: unknown): string | null {
  if (!response) return null;
  const r = response as { text?: string; candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }> };
  if (typeof r.text === "string" && r.text.trim()) return r.text.trim();
  if (Array.isArray(r.candidates)) {
    for (const c of r.candidates) {
      const parts = c?.content?.parts;
      if (Array.isArray(parts)) {
        const joined = parts.map((p) => (typeof p?.text === "string" ? p.text : "")).filter(Boolean).join("\n").trim();
        if (joined) return joined;
      }
    }
  }
  try {
    return JSON.stringify(response);
  } catch {
    return String(response);
  }
}

export type GeminiErrorType =
  | "LEAKED_KEY"
  | "INVALID_KEY"
  | "QUOTA_EXCEEDED"
  | "MODEL_NOT_FOUND"
  | "UNKNOWN";

export function classifyGeminiError(err: unknown): { type: GeminiErrorType; message: string } {
  const raw =
    (err as { message?: string })?.message ||
    (err as { error?: { message?: string } })?.error?.message ||
    JSON.stringify(err);
  const text = String(raw);

  if (text.includes("reported as leaked") || text.includes("PERMISSION_DENIED")) {
    return { type: "LEAKED_KEY", message: "Gemini API key was reported as leaked or is blocked. Create a new key." };
  }
  if (text.includes("RESOURCE_EXHAUSTED") || text.includes("quota") || text.includes("429")) {
    return { type: "QUOTA_EXCEEDED", message: "Gemini quota exceeded. Check your Google AI Studio quota and billing." };
  }
  if (text.includes("NOT_FOUND") || text.includes("not found for API version") || text.includes("is not found")) {
    return { type: "MODEL_NOT_FOUND", message: "The configured Gemini model name is invalid or unavailable." };
  }
  if (text.includes("API key not valid") || text.includes("invalid API key")) {
    return { type: "INVALID_KEY", message: "Gemini API key is invalid." };
  }
  return { type: "UNKNOWN", message: text };
}
