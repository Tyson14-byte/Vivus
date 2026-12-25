import {
  contactSchema,
  createContactMessage,
  verifyContactToken,
} from "@/lib/contact";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
  readJsonBody,
} from "@/lib/security/http";
import {
  cleanupExpiredRateLimits,
  rateLimit,
} from "@/lib/security/rate-limit";
import { turnstileEnabled, verifyTurnstile } from "@/lib/security/turnstile";

const HINDI_FALLBACK = "यह जानकारी जाँच लीजिए।";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();
    const ip = getClientIp(req);

    const limit = rateLimit("contact:submit", ip, 5, 60 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(
        429,
        "RATE_LIMITED",
        "बहुत ज़्यादा संदेश भेजे गए हैं। एक घंटे बाद फिर कोशिश कीजिए।",
        { retryAfterSec: limit.retryAfterSec },
      );
    }

    const raw = await readJsonBody(req, 16 * 1024);
    const parsed = contactSchema.safeParse(raw);
    if (!parsed.success) {
      const details: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (details[key]) continue;
        const msg = issue.message || HINDI_FALLBACK;
        details[key] = /^[A-Za-z]/.test(msg) ? HINDI_FALLBACK : msg;
      }
      throw new ApiError(400, "VALIDATION_ERROR", "कृपया चिह्नित जानकारी ठीक कीजिए।", {
        details,
      });
    }

    const data = parsed.data;

    if (!verifyContactToken(data.token)) {
      throw new ApiError(
        400,
        "TOKEN_EXPIRED",
        "फ़ॉर्म खोले कुछ समय हो गया है। कृपया फिर से भेजिए।",
      );
    }

    if (turnstileEnabled()) {
      const verdict = await verifyTurnstile(
        data.turnstileToken,
        ip,
        req.headers.get("host") ?? "",
      );
      if (verdict !== "ok") {
        throw new ApiError(
          400,
          "CAPTCHA_FAILED",
          "सुरक्षा जाँच पूरी नहीं हुई। थोड़ी देर बाद फिर कोशिश कीजिए।",
        );
      }
    }

    const { reference } = createContactMessage({
      name: data.name,
      email: data.email,
      phone: data.phone,
      topic: data.topic,
      message: data.message,
    });

    return jsonOk({ reference }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
