import crypto from "node:crypto";

/** Cryptographically strong URL-safe token. */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString("base64url");
}

export function randomId(prefix = ""): string {
  return `${prefix}${crypto.randomUUID()}`;
}

export function sha256(value: string): string {
  return crypto.createHash("sha256").update(value).digest("hex");
}

/** Constant-time comparison for equal-length strings; hashes first so lengths never leak. */
export function safeEqual(a: string, b: string): boolean {
  const ha = crypto.createHash("sha256").update(a).digest();
  const hb = crypto.createHash("sha256").update(b).digest();
  return crypto.timingSafeEqual(ha, hb);
}

type GlobalWithSecret = typeof globalThis & { __vivusEphemeralSecret?: string };

/**
 * Returns APP_SECRET when configured (>= 32 chars), else an ephemeral
 * per-process secret. In production a missing APP_SECRET is logged once so
 * operators notice; contact tokens will not verify across restarts/instances.
 */
export function getAppSecret(): Buffer {
  const configured = process.env.APP_SECRET;
  if (configured && configured.length >= 32) {
    return Buffer.from(configured, "utf8");
  }

  const g = globalThis as GlobalWithSecret;
  if (!g.__vivusEphemeralSecret) {
    g.__vivusEphemeralSecret = crypto.randomBytes(32).toString("hex");
    if (process.env.NODE_ENV === "production") {
      console.warn(
        "[vivus] APP_SECRET is not set; using an ephemeral secret. Set APP_SECRET (32+ chars) in production.",
      );
    }
  }
  return Buffer.from(g.__vivusEphemeralSecret, "utf8");
}

export function hmacHex(value: string, secret: Buffer = getAppSecret()): string {
  return crypto.createHmac("sha256", secret).update(value).digest("hex");
}

export function signToken(payload: Record<string, unknown>): string {
  const body = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = crypto.createHmac("sha256", getAppSecret()).update(body).digest("base64url");
  return `${body}.${sig}`;
}

export function verifySignedToken<T = Record<string, unknown>>(
  token: string,
  maxAgeMs: number,
): (T & { ts: number }) | null {
  if (typeof token !== "string" || token.length > 2048) return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expected = crypto.createHmac("sha256", getAppSecret()).update(body).digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }
  try {
    const payload = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as T & {
      ts?: number;
    };
    if (typeof payload.ts !== "number") return null;
    if (Date.now() - payload.ts > maxAgeMs || payload.ts > Date.now() + 5_000) return null;
    return payload as T & { ts: number };
  } catch {
    return null;
  }
}
