import { z } from "zod";
import { SAHAYAK_MAX_QUESTION_CHARS, askSahayak } from "@/lib/ai/sahayak";
import { sarvamEnabled } from "@/lib/ai/sarvam";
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
    question: z.string().trim().min(2).max(SAHAYAK_MAX_QUESTION_CHARS),
    lang: z.enum(["hi", "en"]).optional(),
  })
  .strict();

/**
 * Sahayak: grounded Q&A over Vivus's own FAQ and safety pages (Token Factory
 * EmbeddingGemma 2 + Sarvam 105B). Answers cite their sources; below the
 * similarity threshold the helper returns grounded=false instead of guessing.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "AI सहायक अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:ask", getClientIp(req), 15, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा सवाल भेजे गए। थोड़ी देर रुककर पूछिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const { question, lang } = await parseWith(req, schema, 4 * 1024);
    const result = await askSahayak(question, lang ?? "hi");
    return jsonOk(result);
  } catch (error) {
    return errorResponse(error);
  }
}
