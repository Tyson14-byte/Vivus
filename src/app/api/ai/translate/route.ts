import { z } from "zod";
import { sarvamEnabled, translateText } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
  parseWith,
} from "@/lib/security/http";
import { cleanupExpiredRateLimits, rateLimit } from "@/lib/security/rate-limit";

const schema = z
  .object({
    text: z.string().trim().min(1).max(4000),
    source: z.enum(["auto", "hi-IN", "en-IN"]).optional(),
    target: z.enum(["hi-IN", "en-IN"]),
    model: z.enum(["mayura:v1", "sarvam-translate:v1"]).optional(),
  })
  .strict();

/**
 * Mayura / Sarvam Translate: translates a pasted paper or letter. The text is
 * sent to Sarvam and returned for on-screen reading; Vivus does not store it.
 * Translations are advisory and labelled as AI output in the UI.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "AI अनुवाद सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:translate", getClientIp(req), 20, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा अनुवाद भेजे गए। थोड़ी देर रुकिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const body = await parseWith(req, schema, 16 * 1024);
    const result = await translateText(body.text, {
      source: body.source ?? "auto",
      target: body.target,
      model: body.model,
    });
    return jsonOk({ text: result.text, chunks: result.chunks, model: result.model });
  } catch (error) {
    return errorResponse(error);
  }
}
