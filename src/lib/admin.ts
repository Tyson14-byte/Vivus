import type { NextResponse } from "next/server";
import { getDb, type AdminUserRow } from "@/lib/db";
import { randomId, randomToken, safeEqual, sha256 } from "./security/crypto";
import { ApiError } from "./security/errors";
import { dummyVerify, verifyPassword } from "./security/passwords";
import { verifyTotp } from "./security/totp";

export const ADMIN_COOKIE = "vivus_admin_session";
export const SESSION_TTL_SEC = 8 * 60 * 60;
export const SESSION_TTL_MS = SESSION_TTL_SEC * 1000;

export interface AdminSession {
  sessionId: string;
  userId: string;
  email: string;
  csrfToken: string;
  expiresAt: number;
}

export function sessionCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict" as const,
    path: "/",
    maxAge: SESSION_TTL_SEC,
  };
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

export function getSessionToken(req: Request): string | null {
  const cookies = parseCookies(req.headers.get("cookie"));
  return cookies[ADMIN_COOKIE] || null;
}

export function getAdminSession(req: Request): AdminSession | null {
  const token = getSessionToken(req);
  if (!token || token.length > 200) return null;
  const db = getDb();
  const row = db
    .prepare(
      `SELECT s.id AS session_id, s.user_id, s.csrf_token, s.expires_at, u.email
       FROM admin_sessions s JOIN admin_users u ON u.id = s.user_id
       WHERE s.id = ? AND s.expires_at > ?`,
    )
    .get(sha256(token), Date.now()) as
    | {
        session_id: string;
        user_id: string;
        csrf_token: string;
        expires_at: number;
        email: string;
      }
    | undefined;
  if (!row) return null;
  return {
    sessionId: row.session_id,
    userId: row.user_id,
    email: row.email,
    csrfToken: row.csrf_token,
    expiresAt: row.expires_at,
  };
}

export function requireAdmin(req: Request): AdminSession {
  const session = getAdminSession(req);
  if (!session) {
    throw new ApiError(401, "UNAUTHENTICATED", "पहले एडमिन लॉगिन कीजिए।");
  }
  return session;
}

/** Session + per-session CSRF token for every admin mutation. */
export function requireAdminCsrf(req: Request): AdminSession {
  const session = requireAdmin(req);
  const headerToken = req.headers.get("x-vivus-csrf") ?? "";
  if (!headerToken || !safeEqual(headerToken, session.csrfToken)) {
    throw new ApiError(403, "CSRF_FAILED", "सुरक्षा जाँच विफल रही। पेज दोबारा खोलिए।");
  }
  return session;
}

export function createAdminSession(userId: string): {
  token: string;
  csrfToken: string;
  expiresAt: number;
} {
  const db = getDb();
  const now = Date.now();
  db.prepare("DELETE FROM admin_sessions WHERE expires_at <= ?").run(now);
  const token = randomToken(32);
  const csrfToken = randomToken(24);
  const expiresAt = now + SESSION_TTL_MS;
  db.prepare(
    "INSERT INTO admin_sessions (id, user_id, csrf_token, created_at, expires_at) VALUES (?, ?, ?, ?, ?)",
  ).run(sha256(token), userId, csrfToken, now, expiresAt);
  return { token, csrfToken, expiresAt };
}

export function destroyAdminSession(req: Request): void {
  const token = getSessionToken(req);
  if (!token) return;
  getDb().prepare("DELETE FROM admin_sessions WHERE id = ?").run(sha256(token));
}

export function attachSessionCookie(res: NextResponse, token: string): void {
  res.cookies.set(ADMIN_COOKIE, token, sessionCookieOptions());
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(ADMIN_COOKIE, "", { ...sessionCookieOptions(), maxAge: 0 });
}

/**
 * Email + password + TOTP. Generic failure message avoids account enumeration;
 * unknown emails still pay the scrypt cost. Rate limits are applied by the caller.
 */
export async function authenticateAdmin(
  emailInput: string,
  password: string,
  totpInput: string,
): Promise<{ userId: string; email: string }> {
  const email = emailInput.trim().toLowerCase();
  const db = getDb();
  const user = db
    .prepare("SELECT * FROM admin_users WHERE email = ?")
    .get(email) as AdminUserRow | undefined;

  if (!user) {
    await dummyVerify(password);
    throw new ApiError(401, "INVALID_CREDENTIALS", "ईमेल, पासवर्ड या 6 अंकों का कोड सही नहीं है।");
  }

  const passwordOk = await verifyPassword(password, user.password_hash);
  if (!passwordOk) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "ईमेल, पासवर्ड या 6 अंकों का कोड सही नहीं है।");
  }

  const step = verifyTotp(user.totp_secret, totpInput, user.totp_last_step);
  if (step === null) {
    throw new ApiError(401, "INVALID_CREDENTIALS", "ईमेल, पासवर्ड या 6 अंकों का कोड सही नहीं है।");
  }

  const now = Date.now();
  db.prepare(
    "UPDATE admin_users SET totp_last_step = ?, last_login_at = ? WHERE id = ?",
  ).run(step, now, user.id);

  return { userId: user.id, email: user.email };
}

export function adminEmail(): string | null {
  const row = getDb()
    .prepare("SELECT email FROM admin_users ORDER BY created_at ASC LIMIT 1")
    .get() as { email: string } | undefined;
  return row?.email ?? null;
}

export function newAdminId(): string {
  return randomId("adm_");
}
