import { z } from "zod";
import { sarvamEnabled, voiceAgentSecret } from "@/lib/ai/sarvam";
import { buildVoiceToolReply, toolSecretMatches } from "@/lib/ai/voice-tool";
import { ApiError } from "@/lib/security/errors";
import { errorResponse, getClientIp, jsonOk, parseWith } from "@/lib/security/http";
import { cleanupExpiredRateLimits, rateLimit } from "@/lib/security/rate-limit";

const schema = z
  .object({
    action: z.enum(["checklist", "helplines", "how_it_works", "faq"]),
    lang: z.enum(["hi", "en"]).optional(),
    query: z.string().trim().max(300).optional(),
  })
  .strict();

/**
 * The shared secret may arrive either as `x-vivus-tool-secret` or as
 * `Authorization: Bearer <secret>` (Samvaad's built-in “Bearer token” auth stores
 * the secret in Sarvam Secrets and sends it in this header).
 */
function presentedSecret(req: Request): string {
  const direct = (req.headers.get("x-vivus-tool-secret") ?? "").trim();
  if (direct) return direct;
  const auth = (req.headers.get("authorization") ?? "").trim();
  const match = /^Bearer\s+(.+)$/i.exec(auth);
  return match ? match[1].trim() : "";
}

/**
 * Tool webhook for a Sarvam Voice Agent (Samvaad). Server-to-server: there is no
 * browser origin, so instead of a same-origin check every call must present the
 * shared secret in `x-vivus-tool-secret` or as `Authorization: Bearer <secret>`
 * (set VOICE_AGENT_TOOL_SECRET, 16+ chars). Disabled unless that secret is
 * configured. Replies are static and deterministic.
 */
export async function POST(req: Request) {
  try {
    cleanupExpiredRateLimits();

    const expected = voiceAgentSecret();
    if (!expected) {
      throw new ApiError(
        503,
        "VOICE_AGENT_NOT_CONFIGURED",
        "Voice agent tool is not configured on this server.",
      );
    }

    if (!toolSecretMatches(presentedSecret(req), expected)) {
      throw new ApiError(401, "UNAUTHORIZED", "Tool secret is missing or wrong.");
    }

    // Best-effort throttle; Sarvam calls may share egress IPs, so the limit is generous.
    const limit = rateLimit("voice:tool", getClientIp(req), 120, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "Too many tool calls. Try again shortly.", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const body = await parseWith(req, schema, 4 * 1024);
    const reply = buildVoiceToolReply(body.action, body.lang ?? "hi", body.query ?? "");
    // `sarvamEnabled` is informational so an operator can confirm the AI key
    // state from a tool call log without exposing the key itself.
    return jsonOk({ ...reply, aiConfigured: sarvamEnabled() });
  } catch (error) {
    return errorResponse(error);
  }
}
