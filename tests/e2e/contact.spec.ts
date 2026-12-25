import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

test.describe("contact form (/madad)", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("shows field errors, then delivers a valid message with a reference number", async ({
    page,
  }) => {
    await page.goto("/madad");
    await expectNoHorizontalOverflow(page, "/madad @390px");

    const submit = page.locator(".contact-form button[type='submit']");
    await expect(submit).toBeVisible();

    // Empty submit: client-side validation blocks the request.
    await submit.click();
    await expect(page.locator("#contact-name-error")).toBeVisible();
    await expect(page.locator("#contact-message-error")).toBeVisible();
    await expect(page.locator("#contact-consent-error")).toBeVisible();

    // Bad email is rejected on the client.
    await page.fill("#contact-name", "सुनीता देवी");
    await page.fill("#contact-email", "not-an-email");
    await page.fill("#contact-message", "पायलट के बारे में जानकारी चाहिए। मेरी मौसी का रिकॉर्ड भी गलत है।");
    await page.check("#contact-consent");
    await submit.click();
    await expect(page.locator("#contact-email-error")).toBeVisible();

    // Fix the email and send. The signed timing token must be at least 1.5s old.
    const loadedAt = Date.now();
    await page.fill("#contact-email", "sunita@example.com");
    await page.fill("#contact-phone", "98765 43210");
    await page.selectOption("#contact-topic", "feedback");
    const elapsed = Date.now() - loadedAt;
    if (elapsed < 1900) await page.waitForTimeout(1900 - elapsed);

    // Honeypot is pushed off-screen (not readable by real users) and stays empty.
    await expect(page.locator("#contact-website")).toHaveValue("");
    const hpBox = await page.locator(".hp-field").boundingBox();
    expect(hpBox).not.toBeNull();
    expect(hpBox!.x + hpBox!.width).toBeLessThan(0);

    await submit.click();
    const success = page.locator(".form-success");
    await expect(success).toBeVisible({ timeout: 20_000 });
    await expect(success.locator("h3")).toContainText("आपका संदेश हमें मिल गया");
    const reference = success.locator(".reference-box strong");
    await expect(reference).toHaveText(/^VVS-[A-Z2-9]{6}$/);
    await expectNoHorizontalOverflow(page, "/madad success @390px");
  });

  test("server rejects malformed and tampered tokens with clear errors", async ({
    request,
  }) => {
    const base = {
      name: "परीक्षण नाम",
      email: "test@example.com",
      phone: "",
      topic: "general",
      message: "यह एक परीक्षण संदेश है जिसमें गलत टोकन है।",
      consent: true,
      website: "",
      turnstileToken: "",
    };
    const headers = { "Content-Type": "application/json", Accept: "application/json" };

    // Too-short / malformed token never reaches signature verification.
    const malformed = await request.post("/api/contact", {
      headers,
      data: { ...base, token: "abc.def" },
    });
    expect(malformed.status()).toBe(400);
    expect((await malformed.json()).code).toBe("VALIDATION_ERROR");

    // Structurally valid token with a forged signature is rejected as expired/invalid.
    const forgedBody = Buffer.from(
      JSON.stringify({ v: 1, ts: Date.now() - 5_000, n: "c_forged" }),
    ).toString("base64url");
    const forged = await request.post("/api/contact", {
      headers,
      data: { ...base, token: `${forgedBody}.${"0".repeat(64)}` },
    });
    expect(forged.status()).toBe(400);
    const forgedBodyJson = await forged.json();
    expect(forgedBodyJson.ok).toBe(false);
    expect(forgedBodyJson.code).toBe("TOKEN_EXPIRED");
    expect(forgedBodyJson.error).toBeTruthy();
  });
});
