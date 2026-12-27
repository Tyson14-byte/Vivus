import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { ApiError } from "./errors";

const NO_STORE = {
  "Cache-Control": "no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
} as const;

export function jsonOk<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ ok: true, ...data }, { status, headers: NO_STORE });
}

export function jsonError(
  status: number,
  code: string,
  error: string,
  extra?: { details?: Record<string, string>; retryAfterSec?: number },
): NextResponse {
  const headers: Record<string, string> = { ...NO_STORE };
  if (extra?.retryAfterSec) headers["Retry-After"] = String(extra.retryAfterSec);
  return NextResponse.json(
    { ok: false, code, error, ...(extra?.details ? { details: extra.details } : {}) },
    { status, headers },
  );
}

/** Converts thrown errors into a safe, generic JSON response. Never leaks stack traces. */
export function errorResponse(error: unknown): NextResponse {
  if (error instanceof ApiError) {
    return jsonError(error.status, error.code, error.message, {
      details: error.details,
      retryAfterSec: error.retryAfterSec,
    });
  }

  // Log only the error class/name — never the request body, headers or secrets.
  console.error(
    `[api] unexpected ${error instanceof Error ? error.name : "error"}`,
  );
  return jsonError(
    500,
    "INTERNAL_ERROR",
    "कुछ गड़बड़ हो गई। थोड़ी देर बाद फिर कोशिश कीजिए।",
  );
}

/**
 * Same-origin guard for every state-changing request.
 * Browsers send Origin (and/or Sec-Fetch-Site) on cross-site mutations; both
 * are checked. Non-browser clients without either header (curl/tests) are
 * allowed only when they can also satisfy the endpoint's own auth/CSRF rules.
 * Intentionally there is no CORS Access-Control-Allow-Origin header anywhere.
 */
export function assertSameOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  const fetchSite = req.headers.get("sec-fetch-site");

  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "none") {
    throw new ApiError(403, "CROSS_ORIGIN", "यह अनुरोध अनुमति नहीं है।");
  }

  if (origin) {
    if (origin === "null") {
      throw new ApiError(403, "CROSS_ORIGIN", "यह अनुरोध अनुमति नहीं है।");
    }
    let originHost = "";
    try {
      originHost = new URL(origin).host.toLowerCase();
    } catch {
      throw new ApiError(403, "CROSS_ORIGIN", "यह अनुरोध अनुमति नहीं है।");
    }
    const allowedHosts = new Set<string>();
    const host = req.headers.get("host");
    const forwardedHost = req.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    if (host) allowedHosts.add(host.toLowerCase());
    if (forwardedHost) allowedHosts.add(forwardedHost.toLowerCase());
    if (!originHost || !allowedHosts.has(originHost)) {
      throw new ApiError(403, "CROSS_ORIGIN", "यह अनुरोध अनुमति नहीं है।");
    }
  }
}

const IP_PATTERN = /^[0-9a-fA-F:.]{2,45}$/;

function cleanIp(value: string | null | undefined): string {
  const ip = value?.trim() ?? "";
  return IP_PATTERN.test(ip) ? ip : "";
}

function firstIp(header: string | null | undefined): string {
  return cleanIp(header?.split(",")[0]);
}

function lastIp(header: string | null | undefined): string {
  const parts = header?.split(",") ?? [];
  return cleanIp(parts[parts.length - 1]);
}

/**
 * Best-effort client IP for rate limiting only. Raw IPs are never stored:
 * rate-limit buckets hash them. When not behind a trusted proxy we cannot see
 * the socket address from a Route Handler, so all visitors share one bucket
 * (safe, if stricter). See docs/DEPLOYMENT.md.
 *
 * Platform headers are handled explicitly because `CF-Connecting-IP` is a
 * normal client header unless Cloudflare sits in front of the app. Vercel and
 * Render overwrite the forwarded headers at their edge, so on those platforms
 * we use those headers and ignore a client-supplied `CF-Connecting-IP` (which
 * would otherwise let a visitor pick a fresh rate-limit bucket per request).
 */
export function getClientIp(req: Request): string {
  if (process.env.VERCEL === "1") {
    return (
      firstIp(req.headers.get("x-vercel-forwarded-for")) ||
      firstIp(req.headers.get("x-forwarded-for")) ||
      cleanIp(req.headers.get("x-real-ip")) ||
      "shared"
    );
  }
  if (process.env.RENDER === "true") {
    // Render's edge appends/overwrites the real client address; take the
    // right-most entry so a client-sent prefix cannot spoof the bucket.
    return (
      lastIp(req.headers.get("x-forwarded-for")) ||
      cleanIp(req.headers.get("x-real-ip")) ||
      "shared"
    );
  }
  if (process.env.TRUST_PROXY_HEADERS === "1" || process.env.NODE_ENV !== "production") {
    return (
      cleanIp(req.headers.get("cf-connecting-ip")) ||
      firstIp(req.headers.get("x-forwarded-for")) ||
      cleanIp(req.headers.get("x-real-ip")) ||
      "shared"
    );
  }
  return "shared";
}

/** Reads and size-limits a JSON body. Throws ApiError(413/400) on abuse. */
export async function readJsonBody(
  req: Request,
  maxBytes = 32_768,
): Promise<unknown> {
  const contentType = req.headers.get("content-type") ?? "";
  if (!contentType.toLowerCase().includes("application/json")) {
    throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "केवल JSON अनुरोध स्वीकार हैं।");
  }
  const declared = Number(req.headers.get("content-length") ?? "0");
  if (Number.isFinite(declared) && declared > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "भेजी गई जानकारी बहुत बड़ी है।");
  }
  const text = await req.text();
  if (text.length > maxBytes) {
    throw new ApiError(413, "PAYLOAD_TOO_LARGE", "भेजी गई जानकारी बहुत बड़ी है।");
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new ApiError(400, "INVALID_JSON", "अनुरोध सही नहीं है।");
  }
  return parsed;
}

export async function parseWith<T>(req: Request, schema: ZodType<T>, maxBytes = 32_768): Promise<T> {
  const body = await readJsonBody(req, maxBytes);
  const result = schema.safeParse(body);
  if (!result.success) {
    throw new ApiError(400, "VALIDATION_ERROR", "भेजी गई जानकारी अधूरी या गलत है।");
  }
  return result.data;
}
