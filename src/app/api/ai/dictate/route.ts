import { dictateAudio, sarvamEnabled } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import { MAX_AUDIO_BYTES, validateAudioBuffer } from "@/lib/security/files";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
} from "@/lib/security/http";
import { cleanupExpiredRateLimits, rateLimit } from "@/lib/security/rate-limit";

/**
 * Dictate v1: primary server voice path. Cleans filler words and self-corrections
 * with a Haryana pension vocabulary. The client falls back to /api/ai/transcribe
 * (Saaras v4) if this route is unavailable. Audio is never stored.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(
        503,
        "AI_NOT_CONFIGURED",
        "सर्वर की आवाज़ सुविधा अभी चालू नहीं है। लिखकर बताइए।",
      );
    }

    const ip = getClientIp(req);
    const limit = rateLimit("ai:dictate", ip, 12, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा आवाज़ भेजी गईं। थोड़ी देर रुकिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    // Reject oversized bodies before parsing multipart data.
    const declared = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > MAX_AUDIO_BYTES + 64 * 1024) {
      throw new ApiError(413, "PAYLOAD_TOO_LARGE", "आवाज़ की फ़ाइल बहुत बड़ी है।");
    }

    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "केवल आवाज़ की फ़ाइल स्वीकार है।");
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "BAD_UPLOAD", "आवाज़ की फ़ाइल नहीं पढ़ी जा सकी।");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(400, "FILE_MISSING", "आवाज़ रिकॉर्ड नहीं मिली।");
    }
    if (file.size > MAX_AUDIO_BYTES) {
      throw new ApiError(413, "FILE_TOO_LARGE", "आवाज़ 30 सेकंड से छोटी रखिए।");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let kind;
    try {
      kind = validateAudioBuffer(bytes, file.type);
    } catch {
      throw new ApiError(415, "FILE_TYPE", "यह ऑडियो फ़ाइल स्वीकार नहीं है।");
    }

    const lang = form.get("lang") === "en" ? "en" : "hi";
    const result = await dictateAudio(bytes, kind, lang);
    return jsonOk({ transcript: result.transcript, cleaned: result.cleaned });
  } catch (error) {
    return errorResponse(error);
  }
}
