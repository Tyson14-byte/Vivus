import { test, expect, type APIRequestContext } from "@playwright/test";
import {
  E2E_ADMIN_EMAIL,
  E2E_ADMIN_PASSWORD,
  E2E_TOTP_SECRET,
} from "./constants";
import { totp } from "./helpers";

/** Creates a real contact message through the public API (token must age 1.5s). */
async function sendContactViaApi(
  request: APIRequestContext,
  input: { name: string; email: string; message: string; topic?: string },
): Promise<string> {
  const tokenRes = await request.get("/api/contact/token");
  expect(tokenRes.status()).toBe(200);
  const { token } = (await tokenRes.json()) as { token: string };
  await new Promise((resolve) => setTimeout(resolve, 1800));
  const res = await request.post("/api/contact", {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    data: {
      name: input.name,
      email: input.email,
      phone: "",
      topic: input.topic ?? "pilot",
      message: input.message,
      consent: true,
      website: "",
      token,
      turnstileToken: "",
    },
  });
  expect(res.status(), await res.text()).toBe(201);
  const body = (await res.json()) as { ok: boolean; reference: string };
  expect(body.ok).toBe(true);
  expect(body.reference).toMatch(/^VVS-[A-Z2-9]{6}$/);
  return body.reference;
}

test.describe("admin dashboard (/admin)", () => {
  test("rejects wrong credentials with a generic error and sets no session", async ({
    page,
  }) => {
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "एडमिन लॉगिन" })).toBeVisible();
    await page.fill("#admin-email", E2E_ADMIN_EMAIL);
    await page.fill("#admin-password", "Wrong-Password-2026!");
    await page.fill("#admin-totp", "000000");
    await page.getByRole("button", { name: "लॉगिन कीजिए" }).click();

    await expect(page.locator(".admin-login .form-error-banner")).toBeVisible();
    await expect(page.getByRole("heading", { name: "एडमिन लॉगिन" })).toBeVisible();
    const session = (await page.context().cookies()).find(
      (c) => c.name === "vivus_admin_session",
    );
    expect(session).toBeUndefined();
  });

  test("logs in with email + password + TOTP, keeps tokens out of web storage, and guards mutations with CSRF", async ({
    page,
    request,
  }) => {
    const reference = await sendContactViaApi(request, {
      name: "सुनीता देवी",
      email: "sunita@example.com",
      message: "पायलट में शामिल होना चाहती हूँ, कृपया संपर्क कीजिए। यह E2E परीक्षण का संदेश है।",
    });

    await page.goto("/admin");
    await page.fill("#admin-email", E2E_ADMIN_EMAIL);
    await page.fill("#admin-password", E2E_ADMIN_PASSWORD);
    await page.fill("#admin-totp", totp(E2E_TOTP_SECRET));
    await page.getByRole("button", { name: "लॉगिन कीजिए" }).click();

    await expect(
      page.getByRole("heading", { name: "संदेश और प्रतिक्रियाएँ" }),
    ).toBeVisible({ timeout: 15_000 });

    // Session cookie is HttpOnly + SameSite=Strict and never readable from JS.
    const session = (await page.context().cookies()).find(
      (c) => c.name === "vivus_admin_session",
    );
    expect(session?.httpOnly).toBe(true);
    expect(session?.sameSite).toBe("Strict");
    const exposed = await page.evaluate(() => ({
      cookie: document.cookie,
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
    }));
    expect(exposed.cookie).not.toContain("vivus_admin_session");
    expect(exposed.local).toEqual([]);
    expect(exposed.session).toEqual([]);

    // The newly submitted message appears in the "new" tab.
    const item = page.locator(".admin-msg", { hasText: "सुनीता देवी" });
    await expect(item).toBeVisible({ timeout: 15_000 });
    await expect(item).toContainText(reference);
    await expect(item.locator(".admin-msg-body")).toContainText("पायलट में शामिल");

    // Status change is a PATCH guarded by the in-memory CSRF header.
    const patchPromise = page.waitForRequest(
      (req) =>
        req.method() === "PATCH" && req.url().includes("/api/admin/messages/"),
    );
    await item.getByRole("button", { name: "पढ़ा हुआ" }).click();
    const patchReq = await patchPromise;
    const csrf = patchReq.headers()["x-vivus-csrf"];
    expect(csrf && csrf.length).toBeGreaterThanOrEqual(32);
    await expect(page.locator(".admin-notice")).toContainText("पढ़ा हुआ");

    // The message moved from "new" to "read".
    await page.getByRole("tab", { name: /पढ़े/ }).click();
    const readItem = page.locator(".admin-msg", { hasText: "सुनीता देवी" });
    await expect(readItem).toBeVisible();
    await expect(readItem.locator(".admin-badge")).toContainText("पढ़ा हुआ");

    // The same PATCH without the CSRF header is refused even with a valid cookie.
    const messageId = patchReq.url().split("/api/admin/messages/")[1];
    expect(messageId).toBeTruthy();
    const noCsrf = await page.request.patch(`/api/admin/messages/${messageId}`, {
      data: { status: "resolved" },
    });
    expect(noCsrf.status()).toBe(403);
    expect((await noCsrf.json()).code).toBe("CSRF_FAILED");

    // Cross-site PATCH with a valid cookie is refused before anything else.
    const forged = await page.request.patch(`/api/admin/messages/${messageId}`, {
      headers: { Origin: "https://evil.example" },
      data: { status: "resolved" },
    });
    expect(forged.status()).toBe(403);
    expect((await forged.json()).code).toBe("CROSS_ORIGIN");

    // ---- Testimonials: consent + truthfulness attestation is enforced ----
    const quote = "रिकॉर्ड सुधरने के बाद पेंशन फिर से शुरू हो गई। पूरा परिवार राहत में है।";
    await page.fill("#tst-name", "कमला देवी");
    await page.fill("#tst-role", "बरवाला, हिसार");
    await page.fill("#tst-quote", quote);
    await page.selectOption("#tst-status", "approved");

    const attest = page.locator(".admin-attest input[type='checkbox']");
    await expect(attest).toHaveCount(2);

    const tstForm = page.locator(".admin-tst-form");
    await tstForm.getByRole("button", { name: "प्रतिक्रिया सहेजिए" }).click();
    await expect(tstForm.locator(".form-error-banner")).toContainText(
      "सहमति और सत्यता",
    );
    // Nothing was created without both attestations.
    await expect(page.locator(".admin-tst-list-wrap")).toContainText(
      "अभी कोई प्रतिक्रिया दर्ज नहीं है",
    );

    await attest.nth(0).check();
    await attest.nth(1).check();
    await tstForm.getByRole("button", { name: "प्रतिक्रिया सहेजिए" }).click();
    await expect(tstForm.locator(".inline-success")).toContainText("प्रकाशित हो गई");
    await expect(page.locator(".admin-tst-list")).toContainText("कमला देवी");
    await expect(page.locator(".admin-tst-list")).toContainText(quote);

    // Published testimonial is now visible on the public home page.
    await page.goto("/");
    const publicSection = page.locator("section[aria-labelledby='pilot-title']");
    await expect(publicSection).toContainText("कमला देवी", { timeout: 15_000 });
    await expect(publicSection).toContainText(quote);

    // ---- Logout destroys the server-side session ----
    await page.goto("/admin");
    await expect(
      page.getByRole("heading", { name: "संदेश और प्रतिक्रियाएँ" }),
    ).toBeVisible();
    await page.getByRole("button", { name: "लॉगआउट" }).click();
    await expect(page.getByRole("heading", { name: "एडमिन लॉगिन" })).toBeVisible();

    const afterLogout = await page.request.get("/api/admin/session");
    expect(afterLogout.status()).toBe(200);
    expect(await afterLogout.json()).toEqual({ ok: true, authenticated: false });
    await page.goto("/admin");
    await expect(page.getByRole("heading", { name: "एडमिन लॉगिन" })).toBeVisible();
  });
});
