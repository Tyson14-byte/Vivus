import { z } from "zod";
import { sarvamEnabled, synthesizeSpeech } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  parseWith,
} from "@/lib/security/http";
import {
  cleanupExpiredRateLimits,
  rateLimit,
} from "@/lib/security/rate-limit";

const schema = z.object({
  text: z.string().min(1).max(2500),
  lang: z.enum(["hi", "en"]).optional(),
});

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "सर्वर की आवाज़ सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:speak", getClientIp(req), 40, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा बार सुनाया गया। थोड़ी देर रुकिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const { text, lang } = await parseWith(req, schema, 12 * 1024);
    const audio = await synthesizeSpeech(text, lang ?? "hi");

    return new Response(audio as BodyInit, {
      status: 200,
      headers: {
        "Content-Type": "audio/wav",
        "Content-Length": String(audio.byteLength),
        "Cache-Control": "no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return errorResponse(error);
  }
}
