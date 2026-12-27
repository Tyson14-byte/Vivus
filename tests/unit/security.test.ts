import crypto from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  randomId,
  randomToken,
  safeEqual,
  sha256,
  signToken,
  verifySignedToken,
} from "@/lib/security/crypto";
import {
  dummyVerify,
  hashPassword,
  validatePasswordStrength,
  verifyPassword,
} from "@/lib/security/passwords";
import {
  base32Decode,
  base32Encode,
  currentTotpStep,
  generateTotp,
  generateTotpSecret,
  otpauthUri,
  verifyTotp,
} from "@/lib/security/totp";
import {
  validateAudioBuffer,
  validateAudioFile,
  validateImageBuffer,
} from "@/lib/security/files";
import {
  assertSameOrigin,
  getClientIp,
  jsonError,
  parseWith,
  readJsonBody,
} from "@/lib/security/http";
import { ApiError } from "@/lib/security/errors";
import { rateLimit } from "@/lib/security/rate-limit";
import { getDb } from "@/lib/db";
import { z } from "zod";

describe("crypto helpers", () => {
  it("creates URL-safe random tokens with the requested entropy", () => {
    const token = randomToken(32);
    expect(token).toMatch(/^[A-Za-z0-9_-]+$/);
    expect(Buffer.from(token, "base64url").length).toBe(32);
    expect(token).not.toBe(randomToken(32));
  });

  it("prefixes IDs and hashes deterministically", () => {
    expect(randomId("msg_")).toMatch(/^msg_[A-Za-z0-9_-]+$/);
    expect(sha256("abc")).toHaveLength(64);
    expect(sha256("abc")).toBe(sha256("abc"));
  });

  it("compares in constant time only for equal values", () => {
    expect(safeEqual("same", "same")).toBe(true);
    expect(safeEqual("same", "diff")).toBe(false);
    expect(safeEqual("short", "much-longer")).toBe(false);
  });

  it("signs and verifies tokens, rejecting tampering and expiry", () => {
    const token = signToken({ v: 1, ts: Date.now(), n: "nonce" });
    expect(verifySignedToken(token, 60_000)?.n).toBe("nonce");

    const [body, sig] = token.split(".");
    const forgedBody = Buffer.from(
      JSON.stringify({ v: 1, ts: Date.now(), n: "evil" }),
    ).toString("base64url");
    expect(verifySignedToken(`${forgedBody}.${sig}`, 60_000)).toBeNull();
    expect(verifySignedToken(`${body}.${sig}x`, 60_000)).toBeNull();
    expect(verifySignedToken("not-a-token", 60_000)).toBeNull();

    const expired = signToken({ v: 1, ts: Date.now() - 120_000, n: "old" });
    expect(verifySignedToken(expired, 60_000)).toBeNull();

    const future = signToken({ v: 1, ts: Date.now() + 60_000, n: "future" });
    expect(verifySignedToken(future, 60_000)).toBeNull();
  });
});

describe("password hashing", () => {
  it("hashes with scrypt and verifies only the right password", async () => {
    const hash = await hashPassword("Vivus-Strong-Pass-2026!");
    expect(hash).toMatch(/^scrypt\$/);
    expect(hash).not.toContain("Vivus-Strong-Pass-2026!");
    expect(await verifyPassword("Vivus-Strong-Pass-2026!", hash)).toBe(true);
    expect(await verifyPassword("wrong-password-123", hash)).toBe(false);
    expect(await verifyPassword("Vivus-Strong-Pass-2026!", "garbage")).toBe(false);
  });

  it("produces a different salt each time", async () => {
    const a = await hashPassword("Vivus-Strong-Pass-2026!");
    const b = await hashPassword("Vivus-Strong-Pass-2026!");
    expect(a).not.toBe(b);
  });

  it("dummy verification always fails", async () => {
    expect(await dummyVerify("anything")).toBe(false);
  });

  it("enforces password strength rules", () => {
    expect(validatePasswordStrength("short1A!")).toBeTruthy();
    expect(validatePasswordStrength("alllowercaseletters")).toBeTruthy();
    expect(validatePasswordStrength("A".repeat(129) + "a1!")).toBeTruthy();
    expect(validatePasswordStrength("Vivus-Strong-Pass-2026!")).toBeNull();
  });
});

describe("TOTP (RFC 6238 compatible)", () => {
  // RFC 6238 Appendix B test secret for SHA-1 ("12345678901234567890").
  const rfcSecret = base32Encode(Buffer.from("12345678901234567890", "ascii"));

  it("matches the RFC 6238 SHA-1 vector at T=59s (last 6 digits)", () => {
    expect(generateTotp(rfcSecret, Math.floor(59 / 30))).toBe("287082");
  });

  it("round-trips base32", () => {
    const bytes = crypto.randomBytes(20);
    expect(base32Decode(base32Encode(bytes)).equals(bytes)).toBe(true);
    expect(generateTotpSecret()).toMatch(/^[A-Z2-7]{32}$/);
  });

  it("accepts +/- one step and rejects replay and distant steps", () => {
    const secret = generateTotpSecret();
    const step = currentTotpStep();
    const now = step * 30_000;
    expect(verifyTotp(secret, generateTotp(secret, step), null, now)).toBe(step);
    expect(verifyTotp(secret, generateTotp(secret, step - 1), null, now)).toBe(step - 1);
    expect(verifyTotp(secret, generateTotp(secret, step + 1), null, now)).toBe(step + 1);
    expect(verifyTotp(secret, generateTotp(secret, step + 2), null, now)).toBeNull();
    expect(verifyTotp(secret, generateTotp(secret, step - 2), null, now)).toBeNull();

    // Replay prevention: a step at or before lastUsedStep is rejected.
    expect(verifyTotp(secret, generateTotp(secret, step), step, now)).toBeNull();
    expect(verifyTotp(secret, generateTotp(secret, step + 1), step, now)).toBe(step + 1);
    expect(verifyTotp(secret, generateTotp(secret, step), step + 1, now)).toBeNull();
  });

  it("rejects malformed codes and builds a standard otpauth URI", () => {
    const secret = generateTotpSecret();
    expect(verifyTotp(secret, "12345")).toBeNull();
    expect(verifyTotp(secret, "abcdef")).toBeNull();
    const uri = otpauthUri("Admin@Example.com", secret);
    expect(uri).toContain("otpauth://totp/");
    expect(uri).toContain(`secret=${secret}`);
    expect(uri).toContain("issuer=Vivus");
    expect(uri).toContain("digits=6");
  });
});

describe("upload validation", () => {
  it("accepts allowlisted audio MIME and real magic bytes", () => {
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(validateAudioBuffer(webm, "audio/webm")).toEqual({
      ext: "webm",
      mime: "audio/webm",
    });
    const wav = new Uint8Array(16);
    wav.set(Buffer.from("RIFF"), 0);
    wav.set(Buffer.from("WAVE"), 8);
    expect(validateAudioBuffer(wav, "audio/wav").ext).toBe("wav");
  });

  it("rejects mismatched MIME, wrong magic and short buffers", () => {
    const webm = new Uint8Array([0x1a, 0x45, 0xdf, 0xa3, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(() => validateAudioBuffer(webm, "text/html")).toThrow("AUDIO_TYPE");
    expect(() => validateAudioBuffer(new Uint8Array(12), "audio/webm")).toThrow(
      "AUDIO_MAGIC",
    );
    expect(() => validateAudioBuffer(new Uint8Array(4), "audio/webm")).toThrow(
      "AUDIO_EMPTY",
    );
  });

  it("checks file size and MIME before reading", () => {
    const ok = new File([new Uint8Array([1, 2, 3])], "voice.webm", {
      type: "audio/webm;codecs=opus",
    });
    expect(validateAudioFile(ok)).toEqual({ ext: "webm", mime: "audio/webm" });
    const badType = new File(["x"], "evil.exe", { type: "application/octet-stream" });
    expect(() => validateAudioFile(badType)).toThrow("AUDIO_TYPE");
    const tooBig = new File([new Uint8Array(2 * 1024 * 1024 + 1)], "big.webm", {
      type: "audio/webm",
    });
    expect(() => validateAudioFile(tooBig)).toThrow("AUDIO_TOO_LARGE");
  });

  it("detects real image signatures", () => {
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
    expect(validateImageBuffer(png, "image/png")).toBe("png");
    const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(validateImageBuffer(jpg, "image/jpeg")).toBe("jpg");
    // The real type is read from magic bytes, never trusted from the declared MIME.
    expect(validateImageBuffer(png, "image/jpeg")).toBe("png");
    expect(() => validateImageBuffer(new Uint8Array(12), "image/png")).toThrow(
      "IMAGE_MAGIC",
    );
    expect(() => validateImageBuffer(png, "image/svg+xml")).toThrow("IMAGE_TYPE");
  });
});

describe("same-origin guard", () => {
  const base = "https://vivus.example";

  it("accepts same-origin browser mutations", () => {
    const req = new Request(`${base}/api/contact`, {
      method: "POST",
      headers: { origin: base, "sec-fetch-site": "same-origin", host: "vivus.example" },
    });
    expect(() => assertSameOrigin(req)).not.toThrow();
  });

  it("rejects cross-site requests, null origins and host mismatches", () => {
    const crossSite = new Request(`${base}/api/contact`, {
      method: "POST",
      headers: { origin: "https://evil.example", "sec-fetch-site": "cross-site" },
    });
    expect(() => assertSameOrigin(crossSite)).toThrow(ApiError);

    const nullOrigin = new Request(`${base}/api/contact`, {
      method: "POST",
      headers: { origin: "null" },
    });
    expect(() => assertSameOrigin(nullOrigin)).toThrow(ApiError);

    const hostMismatch = new Request(`${base}/api/contact`, {
      method: "POST",
      headers: { origin: "https://evil.example", host: "vivus.example" },
    });
    expect(() => assertSameOrigin(hostMismatch)).toThrow(ApiError);
  });

  it("allows non-browser clients without Origin/Sec-Fetch-Site (curl/tests)", () => {
    const req = new Request(`${base}/api/contact`, { method: "POST" });
    expect(() => assertSameOrigin(req)).not.toThrow();
    const directNav = new Request(`${base}/api/contact`, {
      method: "POST",
      headers: { "sec-fetch-site": "none" },
    });
    expect(() => assertSameOrigin(directNav)).not.toThrow();
  });
});

describe("JSON body parsing", () => {
  const schema = z.object({ name: z.string() });

  it("parses a valid JSON body", async () => {
    const req = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "राम" }),
    });
    await expect(parseWith(req, schema)).resolves.toEqual({ name: "राम" });
  });

  it("rejects non-JSON content types, oversized and malformed bodies", async () => {
    const form = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/x-www-form-urlencoded" },
      body: "name=x",
    });
    await expect(readJsonBody(form)).rejects.toMatchObject({ status: 415 });

    const big = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ name: "x".repeat(20_000) }),
    });
    await expect(readJsonBody(big, 16_384)).rejects.toMatchObject({ status: 413 });

    const bad = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{oops",
    });
    await expect(readJsonBody(bad)).rejects.toMatchObject({ status: 400 });

    const invalid = new Request("http://localhost/api", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ wrong: true }),
    });
    await expect(parseWith(invalid, schema)).rejects.toMatchObject({ status: 400 });
  });

  it("returns safe generic JSON errors without leaking details", () => {
    const res = jsonError(400, "BAD", "गलत अनुरोध");
    expect(res.status).toBe(400);
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-content-type-options")).toBe("nosniff");
  });
});

describe("client IP and rate limiting", () => {
  it("uses proxy headers when trusted and validates their format", () => {
    const req = new Request("http://localhost/api", {
      headers: { "cf-connecting-ip": "203.0.113.9" },
    });
    expect(getClientIp(req)).toBe("203.0.113.9");
    const spoof = new Request("http://localhost/api", {
      headers: { "x-forwarded-for": "evil<script>, 10.0.0.1" },
    });
    expect(getClientIp(spoof)).toBe("shared");
  });

  it("on Vercel ignores a spoofed CF-Connecting-IP and uses the platform headers", () => {
    vi.stubEnv("VERCEL", "1");
    try {
      const spoof = new Request("http://localhost/api", {
        headers: {
          "cf-connecting-ip": "198.51.100.7",
          "x-forwarded-for": "203.0.113.9",
          "x-vercel-forwarded-for": "203.0.113.10",
        },
      });
      expect(getClientIp(spoof)).toBe("203.0.113.10");
      const noVercelHeader = new Request("http://localhost/api", {
        headers: { "cf-connecting-ip": "198.51.100.7", "x-forwarded-for": "203.0.113.9" },
      });
      expect(getClientIp(noVercelHeader)).toBe("203.0.113.9");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("on Render takes the right-most forwarded hop and ignores CF-Connecting-IP", () => {
    vi.stubEnv("RENDER", "true");
    try {
      const req = new Request("http://localhost/api", {
        headers: {
          "cf-connecting-ip": "198.51.100.7",
          "x-forwarded-for": "198.51.100.7, 203.0.113.9",
        },
      });
      expect(getClientIp(req)).toBe("203.0.113.9");
      const bad = new Request("http://localhost/api", {
        headers: { "x-forwarded-for": "198.51.100.7, evil<script>" },
      });
      expect(getClientIp(bad)).toBe("shared");
    } finally {
      vi.unstubAllEnvs();
    }
  });

  it("blocks after the limit, returns retryAfterSec and never stores raw identity", () => {
    const identity = "203.0.113.77";
    const action = `test:${Date.now()}:${Math.random()}`;
    expect(rateLimit(action, identity, 2, 60_000).ok).toBe(true);
    expect(rateLimit(action, identity, 2, 60_000).ok).toBe(true);
    const blocked = rateLimit(action, identity, 2, 60_000);
    expect(blocked.ok).toBe(false);
    expect(blocked.retryAfterSec).toBeGreaterThan(0);

    // Another identity has its own bucket.
    expect(rateLimit(action, "203.0.113.78", 2, 60_000).ok).toBe(true);

    const rows = getDb().prepare("SELECT bucket FROM rate_limits").all() as Array<{
      bucket: string;
    }>;
    expect(JSON.stringify(rows)).not.toContain(identity);
    expect(rows.every((r) => /^[0-9a-f]{64}$/.test(r.bucket))).toBe(true);
  });

  it("resets the window after expiry", () => {
    const action = `reset:${Date.now()}:${Math.random()}`;
    expect(rateLimit(action, "1.2.3.4", 1, 30).ok).toBe(true);
    expect(rateLimit(action, "1.2.3.4", 1, 30).ok).toBe(false);
    // Simulate window expiry by moving the bucket's reset_at into the past.
    return new Promise<void>((resolve) => {
      setTimeout(() => {
        expect(rateLimit(action, "1.2.3.4", 1, 1000).ok).toBe(true);
        resolve();
      }, 40);
    });
  });
});

describe("database hygiene", () => {
  beforeEach(() => {
    // no-op: DB is isolated per test file via VIVUS_DB_PATH=:memory:
  });

  it("initialises all expected tables", () => {
    const tables = (
      getDb()
        .prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name")
        .all() as Array<{ name: string }>
    ).map((t) => t.name);
    for (const expected of [
      "admin_sessions",
      "admin_users",
      "contact_messages",
      "rate_limits",
      "testimonials",
    ]) {
      expect(tables).toContain(expected);
    }
  });
});
