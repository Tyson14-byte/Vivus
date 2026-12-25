import crypto from "node:crypto";
import { getDb } from "@/lib/db";
import { sha256 } from "./crypto";

export interface RateLimitResult {
  ok: boolean;
  remaining: number;
  retryAfterSec: number;
}

/**
 * Fixed-window limiter backed by SQLite. Bucket keys are hashed so raw IPs and
 * email addresses never touch the rate_limits table.
 * Synchronous single-statement logic is safe within one Node process; for
 * multi-instance deployments put Cloudflare WAF rate limiting in front too.
 */
export function rateLimit(
  action: string,
  identity: string,
  limit: number,
  windowMs: number,
): RateLimitResult {
  const db = getDb();
  const bucket = crypto
    .createHash("sha256")
    .update(`${action}:${identity}`)
    .digest("hex");
  const now = Date.now();
  const row = db
    .prepare("SELECT count, reset_at FROM rate_limits WHERE bucket = ?")
    .get(bucket) as { count: number; reset_at: number } | undefined;

  if (!row || row.reset_at <= now) {
    db.prepare(
      `INSERT INTO rate_limits (bucket, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(bucket) DO UPDATE SET count = 1, reset_at = excluded.reset_at`,
    ).run(bucket, now + windowMs);
    return { ok: true, remaining: limit - 1, retryAfterSec: 0 };
  }

  if (row.count >= limit) {
    return {
      ok: false,
      remaining: 0,
      retryAfterSec: Math.max(1, Math.ceil((row.reset_at - now) / 1000)),
    };
  }

  db.prepare("UPDATE rate_limits SET count = count + 1 WHERE bucket = ?").run(bucket);
  return { ok: true, remaining: Math.max(0, limit - row.count - 1), retryAfterSec: 0 };
}

/** Occasionally removes expired buckets so the table stays small. */
export function cleanupExpiredRateLimits(): void {
  if (crypto.randomInt(0, 50) !== 0) return;
  try {
    getDb()
      .prepare("DELETE FROM rate_limits WHERE reset_at < ?")
      .run(Date.now() - 24 * 60 * 60 * 1000);
  } catch {
    // Cleanup is best-effort and must never block a request.
  }
}

export function hashIdentity(value: string): string {
  return sha256(value.trim().toLowerCase());
}
