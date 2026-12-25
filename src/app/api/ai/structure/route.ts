import { z } from "zod";
import { sarvamEnabled, structureStory } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
  parseWith,
} from "@/lib/security/http";
import {
  cleanupExpiredRateLimits,
  rateLimit,
} from "@/lib/security/rate-limit";

const schema = z.object({
  transcript: z.string().min(1).max(2500),
  lang: z.enum(["hi", "en"]).optional(),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "AI सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:structure", getClientIp(req), 20, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा कोशिशें। थोड़ी देर बाद फिर कीजिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const { transcript, lang } = await parseWith(req, schema, 12 * 1024);
    const fields = await structureStory(transcript, lang ?? "hi");
    return jsonOk({ fields });
  } catch (error) {
    return errorResponse(error);
  }
}
