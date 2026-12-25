import { z } from "zod";
import {
  attachSessionCookie,
  authenticateAdmin,
  createAdminSession,
} from "@/lib/admin";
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
  hashIdentity,
  rateLimit,
} from "@/lib/security/rate-limit";

const loginSchema = z.object({
  email: z.string().trim().toLowerCase().min(3).max(254).email(),
  password: z.string().min(1).max(128),
  totp: z
    .string()
    .transform((v) => v.replace(/\s+/g, ""))
    .pipe(z.string().regex(/^\d{6}$/)),
});

const GENERIC = "ईमेल, पासवर्ड या 6 अंकों का कोड सही नहीं है।";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();
    const ip = getClientIp(req);

    const ipLimit = rateLimit("admin:login:ip", ip, 10, 15 * 60 * 1000);
    if (!ipLimit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा लॉगिन कोशिशें। 15 मिनट बाद फिर कीजिए।", {
        retryAfterSec: ipLimit.retryAfterSec,
      });
    }

    let input;
    try {
      input = await parseWith(req, loginSchema, 4 * 1024);
    } catch {
      throw new ApiError(401, "INVALID_CREDENTIALS", GENERIC);
    }

    const emailLimit = rateLimit(
      "admin:login:email",
      hashIdentity(input.email),
      5,
      15 * 60 * 1000,
    );
    if (!emailLimit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा लॉगिन कोशिशें। 15 मिनट बाद फिर कीजिए।", {
        retryAfterSec: emailLimit.retryAfterSec,
      });
    }

    const user = await authenticateAdmin(input.email, input.password, input.totp);
    const session = createAdminSession(user.userId);

    const res = jsonOk({
      user: { email: user.email },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    });
    attachSessionCookie(res, session.token);
    return res;
  } catch (error) {
    return errorResponse(error);
  }
}
