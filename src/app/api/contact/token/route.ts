import { connection } from "next/server";
import { createContactToken } from "@/lib/contact";
import { ApiError } from "@/lib/security/errors";
import { errorResponse, getClientIp, jsonOk } from "@/lib/security/http";
import {
  cleanupExpiredRateLimits,
  rateLimit,
} from "@/lib/security/rate-limit";

export async function GET(req: Request) {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    cleanupExpiredRateLimits();
    const ip = getClientIp(req);
    const limit = rateLimit("contact:token", ip, 60, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा कोशिशें। थोड़ी देर बाद फिर खोलिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }
    return jsonOk({ token: createContactToken(), maxAgeMs: 2 * 60 * 60 * 1000 });
  } catch (error) {
    return errorResponse(error);
  }
}
