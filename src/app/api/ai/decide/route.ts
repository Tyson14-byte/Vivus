import { z } from "zod";
import { decide, DECIDE_MAX_CHARS, sarvamEnabled } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
  parseWith,
} from "@/lib/security/http";
import { cleanupExpiredRateLimits, rateLimit } from "@/lib/security/rate-limit";

const schema = z.discriminatedUnion("kind", [
  z
    .object({
      kind: z.literal("mismatch"),
      text: z.string().trim().min(1).max(DECIDE_MAX_CHARS.mismatch),
    })
    .strict(),
  z
    .object({
      kind: z.literal("document"),
      text: z.string().trim().min(1).max(DECIDE_MAX_CHARS.document),
    })
    .strict(),
]);

/**
 * Sarvam Prism advisory signals. Question sets are fixed on the server; the
 * browser only picks the kind and supplies bounded text. Answers carry a
 * probability and are advisory only — rules and the person decide.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "AI सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:decide", getClientIp(req), 20, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा कोशिशें। थोड़ी देर बाद फिर कीजिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const body = await parseWith(req, schema, 12 * 1024);
    const result = await decide(body.kind, body.text);
    return jsonOk({ result });
  } catch (error) {
    return errorResponse(error);
  }
}
