import crypto from "node:crypto";
import { beforeEach, describe, expect, it } from "vitest";
import {
  contactSchema,
  createContactMessage,
  createContactToken,
  deleteContactMessage,
  listContactMessages,
  updateContactStatus,
  verifyContactToken,
} from "@/lib/contact";
import {
  createTestimonial,
  deleteTestimonial,
  listAllTestimonials,
  listPublicTestimonials,
  updateTestimonialStatus,
} from "@/lib/testimonials";
import {
  authenticateAdmin,
  createAdminSession,
  destroyAdminSession,
  getAdminSession,
  newAdminId,
  requireAdmin,
  requireAdminCsrf,
  SESSION_TTL_MS,
} from "@/lib/admin";
import { getDb } from "@/lib/db";
import { signToken, sha256, randomToken } from "@/lib/security/crypto";
import { hashPassword } from "@/lib/security/passwords";
import { currentTotpStep, generateTotp, generateTotpSecret } from "@/lib/security/totp";

function validContact() {
  return {
    name: "सुनीता देवी",
    email: "Sunita@Example.com",
    phone: "98765 43210",
    topic: "general",
    message: "मेरी पेंशन रुक गई है, कृपया मार्गदर्शन कीजिए।",
    consent: true,
    website: "",
    token: "x".repeat(20),
  };
}

describe("contact schema", () => {
  it("normalises and accepts a valid submission", () => {
    const parsed = contactSchema.safeParse(validContact());
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.email).toBe("sunita@example.com");
      expect(parsed.data.phone).toBe("9876543210");
    }
  });

  it("requires at least one reply channel", () => {
    const parsed = contactSchema.safeParse({ ...validContact(), email: "", phone: "" });
    expect(parsed.success).toBe(false);
  });

  it("requires consent and rejects honeypot or unknown topics", () => {
    expect(contactSchema.safeParse({ ...validContact(), consent: false }).success).toBe(false);
    expect(contactSchema.safeParse({ ...validContact(), website: "spam" }).success).toBe(false);
    expect(contactSchema.safeParse({ ...validContact(), topic: "ads" }).success).toBe(false);
  });

  it("validates lengths, email and phone shapes", () => {
    expect(contactSchema.safeParse({ ...validContact(), name: "स" }).success).toBe(false);
    expect(
      contactSchema.safeParse({ ...validContact(), message: "छोटा" }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...validContact(), message: "क".repeat(2001) }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...validContact(), email: "not-an-email" }).success,
    ).toBe(false);
    expect(
      contactSchema.safeParse({ ...validContact(), phone: "12345" }).success,
    ).toBe(false);
  });
});

describe("contact token", () => {
  it("issues a signed, short-lived token", () => {
    const token = createContactToken();
    expect(token.split(".")).toHaveLength(2);
    // Freshly issued tokens are rejected until they are at least 1.5s old.
    expect(verifyContactToken(token)).toBe(false);
  });

  it("accepts only tokens aged 1.5s..2h with the right shape and signature", () => {
    const now = Date.now();
    const old = signToken({ v: 1, ts: now - 2_000, n: "c_abc" });
    expect(verifyContactToken(old)).toBe(true);

    const tooOld = signToken({ v: 1, ts: now - 2 * 60 * 60 * 1000 - 1_000, n: "c_old" });
    expect(verifyContactToken(tooOld)).toBe(false);

    const wrongVersion = signToken({ v: 2, ts: now - 2_000, n: "c_abc" });
    expect(verifyContactToken(wrongVersion)).toBe(false);

    const [body] = old.split(".");
    expect(verifyContactToken(`${body}.AAAA`)).toBe(false);
    expect(verifyContactToken("")).toBe(false);
  });
});

describe("contact inbox functions", () => {
  beforeEach(() => {
    getDb().prepare("DELETE FROM contact_messages").run();
  });

  it("stores, lists, updates and deletes messages with human-friendly references", () => {
    const a = createContactMessage({
      name: "सुनीता देवी",
      email: "sunita@example.com",
      phone: "",
      topic: "general",
      message: "पहला संदेश है, कृपया उत्तर दीजिए।",
    });
    const b = createContactMessage({
      name: "राम कुमार",
      email: "",
      phone: "9876543210",
      topic: "feedback",
      message: "दूसरा संदेश है, साइट अच्छी लगी।",
    });
    expect(a.reference).toMatch(/^VVS-[A-Z2-9]{6}$/);
    expect(a.reference).not.toBe(b.reference);

    expect(listContactMessages()).toHaveLength(2);
    expect(listContactMessages("new")).toHaveLength(2);

    expect(updateContactStatus(a.id, "read")).toBe(true);
    expect(listContactMessages("read").map((m) => m.id)).toEqual([a.id]);
    // topic is stored with its Hindi label, so raw markup or scripts are never echoed.
    expect(listContactMessages("read")[0].topic).toBe("सामान्य सवाल");

    expect(deleteContactMessage(a.id)).toBe(true);
    expect(deleteContactMessage(a.id)).toBe(false);
    expect(listContactMessages()).toHaveLength(1);
  });
});

describe("testimonials gating", () => {
  beforeEach(() => {
    getDb().prepare("DELETE FROM testimonials").run();
  });

  it("never publishes without both consent and verification", () => {
    const noConsent = createTestimonial({
      name: "नाम",
      role: "",
      quote: "बिना सहमति वाली प्रतिक्रिया, कभी नहीं दिखनी चाहिए।",
      consentConfirmed: false,
      verified: true,
      status: "approved",
    });
    const noVerify = createTestimonial({
      name: "नाम",
      role: "",
      quote: "बिना सत्यापन वाली प्रतिक्रिया, कभी नहीं दिखनी चाहिए।",
      consentConfirmed: true,
      verified: false,
      status: "approved",
    });
    expect(listPublicTestimonials()).toHaveLength(0);
    expect(listAllTestimonials().every((t) => t.status === "draft")).toBe(true);
    expect(updateTestimonialStatus(noConsent.id, "approved")).toBe(false);
    expect(updateTestimonialStatus(noVerify.id, "approved")).toBe(false);
    expect(updateTestimonialStatus("missing", "approved")).toBe(false);
  });

  it("publishes only approved, consented, verified entries", () => {
    const draft = createTestimonial({
      name: "कमला देवी",
      role: "बरवाला, हिसार",
      quote: "रिकॉर्ड सुधरने के बाद पेंशन फिर से शुरू हो गई।",
      consentConfirmed: true,
      verified: true,
      status: "draft",
    });
    expect(listPublicTestimonials()).toHaveLength(0);

    expect(updateTestimonialStatus(draft.id, "approved")).toBe(true);
    const pub = listPublicTestimonials();
    expect(pub).toHaveLength(1);
    expect(pub[0].name).toBe("कमला देवी");
    expect(pub[0].publishedAt).toBeGreaterThan(0);

    expect(updateTestimonialStatus(draft.id, "draft")).toBe(true);
    expect(listPublicTestimonials()).toHaveLength(0);

    expect(deleteTestimonial(draft.id)).toBe(true);
    expect(listAllTestimonials()).toHaveLength(0);
  });
});

describe("admin authentication and sessions", () => {
  const EMAIL = "admin@vivus.test";
  const PASSWORD = "Vivus-Strong-Pass-2026!";
  let secret = "";

  beforeEach(async () => {
    const db = getDb();
    db.prepare("DELETE FROM admin_sessions").run();
    db.prepare("DELETE FROM admin_users").run();
    secret = generateTotpSecret();
    const hash = await hashPassword(PASSWORD);
    db.prepare(
      `INSERT INTO admin_users (id, email, password_hash, totp_secret, totp_last_step, created_at, last_login_at)
       VALUES (?, ?, ?, ?, NULL, ?, NULL)`,
    ).run(newAdminId(), EMAIL, hash, secret, Date.now());
  });

  function requestWith(cookie?: string, csrf?: string): Request {
    const headers = new Headers();
    if (cookie) headers.set("cookie", `vivus_admin_session=${cookie}`);
    if (csrf) headers.set("x-vivus-csrf", csrf);
    return new Request("http://localhost/api/admin/session", { headers });
  }

  it("logs in with email + password + TOTP and rejects replay of the same code", async () => {
    const user = await authenticateAdmin(EMAIL.toUpperCase(), PASSWORD, generateTotp(secret));
    expect(user.email).toBe(EMAIL);

    // Same time-step code cannot be reused (replay prevention).
    await expect(
      authenticateAdmin(EMAIL, PASSWORD, generateTotp(secret)),
    ).rejects.toMatchObject({ status: 401 });
  });

  it("uses one generic error for wrong email, password or code", async () => {
    await expect(
      authenticateAdmin("nobody@vivus.test", PASSWORD, generateTotp(secret)),
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    // Fresh user secret state isn't consumed by a wrong password.
    await expect(
      authenticateAdmin(EMAIL, "Wrong-Password-2026!", generateTotp(secret)),
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });

    await expect(
      authenticateAdmin(EMAIL, PASSWORD, "000000"),
    ).rejects.toMatchObject({ status: 401, code: "INVALID_CREDENTIALS" });
  });

  it("creates opaque hashed sessions and enforces auth + CSRF on admin APIs", async () => {
    const user = await authenticateAdmin(EMAIL, PASSWORD, generateTotp(secret));
    const session = createAdminSession(user.userId);
    expect(session.token.length).toBeGreaterThan(30);
    expect(session.expiresAt).toBeGreaterThan(Date.now() + SESSION_TTL_MS - 5_000);

    // The raw session token is never stored — only its SHA-256 hash.
    const row = getDb()
      .prepare("SELECT id FROM admin_sessions WHERE user_id = ?")
      .get(user.userId) as { id: string };
    expect(row.id).toBe(sha256(session.token));
    expect(row.id).not.toBe(session.token);

    const okReq = requestWith(session.token, session.csrfToken);
    expect(getAdminSession(okReq)?.email).toBe(EMAIL);
    expect(requireAdmin(okReq).email).toBe(EMAIL);
    expect(requireAdminCsrf(okReq).email).toBe(EMAIL);

    expect(getAdminSession(requestWith())).toBeNull();
    expect(getAdminSession(requestWith("wrong-token"))).toBeNull();
    expect(() => requireAdmin(requestWith())).toThrowError();
    expect(() => requireAdminCsrf(requestWith(session.token))).toThrowError();
    expect(() =>
      requireAdminCsrf(requestWith(session.token, "wrong-csrf")),
    ).toThrowError();

    // Logout / destroy invalidates the session server-side.
    destroyAdminSession(okReq);
    expect(getAdminSession(okReq)).toBeNull();
  });

  it("treats expired sessions as unauthenticated", async () => {
    const user = await authenticateAdmin(EMAIL, PASSWORD, generateTotp(secret));
    const session = createAdminSession(user.userId);
    getDb()
      .prepare("UPDATE admin_sessions SET expires_at = ? WHERE id = ?")
      .run(Date.now() - 1, sha256(session.token));
    expect(getAdminSession(requestWith(session.token))).toBeNull();
  });

  it("rejects a TOTP generated for a different secret", async () => {
    const otherSecret = generateTotpSecret();
    const step = currentTotpStep();
    let code = generateTotp(otherSecret, step);
    if (code === generateTotp(secret, step)) code = generateTotp(otherSecret, step + 3);
    await expect(authenticateAdmin(EMAIL, PASSWORD, code)).rejects.toMatchObject({
      status: 401,
    });
  });

  it("does not use predictable random session tokens", () => {
    expect(randomToken(24)).not.toBe(randomToken(24));
    expect(crypto.randomInt(0, 2)).toBeLessThan(2);
  });
});
