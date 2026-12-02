/** POST /api/ai/generate — turn a text prompt into invoice JSON via Gemini. */
import { z } from "zod";
import { ok, fail, withErrors, validate, tooManyRequests } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { enforceLimit, recordUsage } from "@/lib/usage";
import { enforceRateLimit } from "@/lib/rate-limit";
import { geminiConfigured } from "@/lib/env";
import {
  getGemini,
  GEMINI_MODEL_CANDIDATES,
  buildInvoicePrompt,
  extractJsonObject,
  extractTextFromResponse,
  classifyGeminiError,
} from "@/lib/gemini";

const schema = z.object({
  prompt: z.string().trim().min(8, "Describe the invoice you want").max(2000),
});

export const POST = withErrors(async (req: Request) => {
  const user = await requireUser();
  await enforceLimit(user.id, "ai");
  // Hard per-user rate limit: max 5 AI calls / minute
  enforceRateLimit({ key: `ai:${user.id}`, limit: 5, windowMs: 60_000 });

  const body = await req.json().catch(() => ({}));
  const v = validate(schema, body);
  if (!v.ok) return v.response;

  if (!geminiConfigured()) {
    return fail("AI generation is not configured on this server. Set GEMINI_API_KEY.", 503, {
      code: "AI_NOT_CONFIGURED",
    });
  }

  const ai = getGemini()!;
  const prompt = buildInvoicePrompt(v.data.prompt);

  let lastText: string | null = null;
  let lastError: unknown = null;

  for (const modelName of GEMINI_MODEL_CANDIDATES) {
    try {
      const response = await ai.models.generateContent({ model: modelName, contents: prompt });
      lastText = extractTextFromResponse(response);
      if (lastText) break;
    } catch (err) {
      lastError = err;
      const c = classifyGeminiError(err);
      if (c.type === "LEAKED_KEY" || c.type === "INVALID_KEY") {
        return fail(c.message, 502, { code: c.type });
      }
      // For quota / model issues, try the next model
      continue;
    }
  }

  if (!lastText) {
    const c = classifyGeminiError(lastError);
    return fail(c.message || "AI generation failed.", 502, { code: c.type });
  }

  const jsonText = extractJsonObject(lastText);
  if (!jsonText) {
    return fail("AI returned malformed response.", 502, { code: "MALFORMED" });
  }

  let data: unknown;
  try {
    data = JSON.parse(jsonText);
  } catch {
    return fail("AI returned invalid JSON.", 502, { code: "INVALID_JSON" });
  }

  await recordUsage(user.id, "ai.generate", { promptLength: v.data.prompt.length });
  return ok({ data }, "Invoice generated");
});
