import { test, expect, type Page } from "@playwright/test";
import { E2E_BASE_URL } from "./constants";
import { expectNoHorizontalOverflow } from "./helpers";

/**
 * Optional Sarvam AI features.
 *
 * The E2E server runs with SARVAM_API_KEY="" (see playwright.config.ts), so
 * these tests cover the default, key-less behaviour: every capability is off,
 * the UI shows its local fallbacks, and the AI routes refuse safely. A second
 * block mocks /api/ai/status to prove the opt-in UI only appears when the
 * server reports a capability and still sends nothing to Sarvam until the
 * visitor presses a button.
 */

const DEVANAGARI = /[\u0900-\u097F]/;

const OFF_CAPS = {
  stt: false,
  tts: false,
  structure: false,
  dictate: false,
  translate: false,
  document: false,
  decide: false,
  embeddings: false,
  qa: false,
  voiceAgent: false,
  provider: "local",
};

const ON_CAPS = {
  stt: true,
  tts: true,
  structure: true,
  dictate: true,
  translate: true,
  document: true,
  decide: true,
  embeddings: true,
  qa: true,
  voiceAgent: false,
  provider: "sarvam",
};

/**
 * Collects page and console errors. Chrome logs a console error for every
 * non-2xx response; the tests that deliberately mock a 402 or 503 pass
 * `allowStatus` so only the expected network message is ignored.
 */
function collectErrors(page: Page, allowStatus: number[] = []): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const text = message.text();
    if (
      text.startsWith("Failed to load resource") &&
      allowStatus.some((status) => text.includes(`status of ${status}`))
    ) {
      return;
    }
    errors.push(`console: ${text}`);
  });
  return errors;
}

/** A real PNG (a tiny screenshot) to upload as a “photo of a paper”. */
async function realPng(page: Page): Promise<Buffer> {
  return page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 80 } });
}

async function openDocumentStep(page: Page, path: string, buttonName: string) {
  await page.goto(path);
  await page.fill(
    "#story-text",
    "मेरा नाम कमला देवी है। मैं गाँव आदमपुर, ज़िला हिसार में रहती हूँ। मेरी उम्र 70 साल है। मेरा परिवार पहचान पत्र नंबर 112233445 है। मेरी वृद्धावस्था पेंशन रुक गई है।",
  );
  await page.getByRole("button", { name: buttonName, exact: true }).click();
  await expect(page.locator(".case-step--document")).toBeVisible();
}

test.describe("without a Sarvam key, every AI feature is off", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("/api/ai/status reports every capability false and is never cached", async ({ request }) => {
    const res = await request.get("/api/ai/status");
    expect(res.status()).toBe(200);
    expect(res.headers()["cache-control"]).toContain("no-store");
    expect(res.headers()["x-content-type-options"]).toBe("nosniff");
    const body = (await res.json()) as { ok: boolean; capabilities: Record<string, unknown> };
    expect(body.ok).toBe(true);
    expect(body.capabilities).toEqual(OFF_CAPS);
    expect(Object.values(body.capabilities).filter((value) => value === true)).toHaveLength(0);
  });

  test("AI routes refuse with a Hindi 503 and the voice-agent webhook stays disabled", async ({
    request,
  }) => {
    const headers = {
      "content-type": "application/json",
      origin: E2E_BASE_URL,
    };

    const ask = await request.post("/api/ai/ask", {
      headers,
      data: { question: "मेरी जानकारी कहाँ रहती है?", lang: "hi" },
    });
    expect(ask.status()).toBe(503);
    const askBody = (await ask.json()) as { ok: boolean; code: string; error: string };
    expect(askBody).toMatchObject({ ok: false, code: "AI_NOT_CONFIGURED" });
    expect(askBody.error).toMatch(DEVANAGARI);

    const decide = await request.post("/api/ai/decide", {
      headers,
      data: { kind: "mismatch", text: "मैं जीवित हूँ।" },
    });
    expect(decide.status()).toBe(503);
    expect(await decide.json()).toMatchObject({ ok: false, code: "AI_NOT_CONFIGURED" });

    const translate = await request.post("/api/ai/translate", {
      headers,
      data: { text: "नमस्ते", target: "en-IN" },
    });
    expect(translate.status()).toBe(503);
    expect(await translate.json()).toMatchObject({ ok: false, code: "AI_NOT_CONFIGURED" });

    const document = await request.post("/api/ai/document", { headers });
    expect(document.status()).toBe(503);
    expect(await document.json()).toMatchObject({ ok: false, code: "AI_NOT_CONFIGURED" });

    const poll = await request.get("/api/ai/document?jobId=job_abcdef");
    expect(poll.status()).toBe(503);
    expect(await poll.json()).toMatchObject({ ok: false, code: "AI_NOT_CONFIGURED" });

    // No VOICE_AGENT_TOOL_SECRET is configured in the E2E environment.
    const tool = await request.post("/api/voice/tool", {
      headers,
      data: { action: "helplines", lang: "hi" },
    });
    expect(tool.status()).toBe(503);
    expect(await tool.json()).toMatchObject({ ok: false, code: "VOICE_AGENT_NOT_CONFIGURED" });
  });

  test("/madad shows the static Sahayak card between helplines and the FAQ, with no question box", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const response = await page.goto("/madad");
    expect(response?.status()).toBe(200);

    const staticCard = page.locator('[data-sahayak="off"]');
    await expect(staticCard).toBeVisible();
    await expect(staticCard).toContainText("AI सहायक अभी उपलब्ध नहीं है");
    await expect(staticCard.locator('a[href="#faq"]')).toContainText("आम सवाल पढ़िए");
    await expect(staticCard.locator('a[href="#helplines"]')).toContainText("हेल्पलाइन");

    // No AI question UI is rendered at all.
    await expect(page.locator('[data-sahayak="on"]')).toHaveCount(0);
    await expect(page.locator("#sahayak-question")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "जवाब पूछिए" })).toHaveCount(0);

    // Order on the page: helplines → Sahayak → FAQ (anchor targets exist).
    await expect(page.locator("#helplines")).toBeVisible();
    await expect(page.locator("#sahayak")).toBeVisible();
    await expect(page.locator("#faq")).toBeVisible();
    const order = await page.evaluate(() => {
      const y = (id: string) =>
        document.getElementById(id)?.getBoundingClientRect().top ?? Number.NaN;
      return { helplines: y("helplines"), sahayak: y("sahayak"), faq: y("faq") };
    });
    expect(order.helplines).toBeLessThan(order.sahayak);
    expect(order.sahayak).toBeLessThan(order.faq);

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/madad @360px (AI off)");
    expect(errors).toEqual([]);
  });

  test("/en/madad shows the English static card with no Devanagari and no AI controls", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const response = await page.goto("/en/madad");
    expect(response?.status()).toBe(200);

    const section = page.locator("#sahayak");
    const staticCard = section.locator('[data-sahayak="off"]');
    await expect(staticCard).toBeVisible();
    await expect(staticCard).toContainText("The AI helper is not available right now");
    await expect(staticCard.locator('a[href="#faq"]')).toContainText("Read common questions");
    await expect(section).not.toContainText(DEVANAGARI);
    await expect(page.locator('[data-sahayak="on"]')).toHaveCount(0);
    await expect(page.locator("#sahayak-question")).toHaveCount(0);

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/en/madad @360px (AI off)");
    expect(errors).toEqual([]);
  });

  test("/case photo upload stays on-device: no AI card, no translate panel, no /api/ai call", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    // Watch for AI requests from the very first page load.
    const aiRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/ai/") && !req.url().endsWith("/api/ai/status")) {
        aiRequests.push(`${req.method()} ${req.url()}`);
      }
    });
    await openDocumentStep(page, "/case", "आगे बढ़िए");

    await expect(page.locator(".doc-privacy")).toContainText("अपने आप कहीं अपलोड नहीं होती");
    await expect(page.locator(".doc-ai-card")).toHaveCount(0);
    await expect(page.locator(".doc-translate")).toHaveCount(0);
    await expect(page.locator(".case-step--document")).not.toContainText("AI से पढ़वाइए");

    await page.setInputFiles("#doc-file", {
      name: "passbook.png",
      mimeType: "image/png",
      buffer: await realPng(page),
    });
    await expect(page.locator(".doc-upload-preview img")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".doc-upload-preview figcaption")).toContainText(
      "सिर्फ़ आपके फ़ोन में है",
    );
    await expect(page.locator(".doc-image-info")).toContainText("EXIF/GPS");
    await expect(page.locator(".doc-ai-card")).toHaveCount(0);
    await expect(page.locator(".doc-translate")).toHaveCount(0);
    await expect(page.locator(".doc-explain")).toContainText("ख़ुद जानकारी नहीं निकालता");
    await expect(page.locator(".case-step--document")).not.toContainText("AI से पढ़वाइए");
    await expect(page.locator("#doc-translate-text")).toHaveCount(0);

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/case upload @360px (AI off)");
    expect(aiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });

  test("/en/case photo upload also hides every AI control", async ({ page }) => {
    const errors = collectErrors(page);
    const aiRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/ai/") && !req.url().endsWith("/api/ai/status")) {
        aiRequests.push(`${req.method()} ${req.url()}`);
      }
    });
    await openDocumentStep(page, "/en/case", "Continue");

    await expect(page.locator(".doc-privacy")).toContainText("never uploaded by itself");
    await expect(page.locator(".doc-ai-card")).toHaveCount(0);
    await expect(page.locator(".doc-translate")).toHaveCount(0);

    await page.setInputFiles("#doc-file", {
      name: "passbook.png",
      mimeType: "image/png",
      buffer: await realPng(page),
    });
    await expect(page.locator(".doc-upload-preview img")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".doc-upload-preview figcaption")).toContainText(
      "only on your phone. Look at it and match",
    );
    await expect(page.locator(".doc-ai-card")).toHaveCount(0);
    await expect(page.locator(".doc-translate")).toHaveCount(0);
    await expect(page.locator(".case-step--document")).not.toContainText("Read the paper with AI");
    await expect(page.locator("#doc-translate-text")).toHaveCount(0);

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/en/case upload @360px (AI off)");
    expect(aiRequests).toEqual([]);
    expect(errors).toEqual([]);
  });
});

test.describe("when the server reports capabilities (mocked status)", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("/madad Sahayak asks the API, shows the grounded answer, its source and the AI disclaimer", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.route("**/api/ai/status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, capabilities: ON_CAPS }),
      }),
    );
    let askedBody: unknown = null;
    await page.route("**/api/ai/ask", async (route) => {
      askedBody = route.request().postDataJSON();
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          grounded: true,
          answer: "आपका केस आपके ब्राउज़र में ही रहता है।",
          sourceIds: ["hi-faq-3", "made-up-id"],
          closestSourceId: "hi-faq-3",
          topScore: 0.93,
        }),
      });
    });

    await page.goto("/madad");
    const panel = page.locator('[data-sahayak="on"]');
    await expect(panel).toBeVisible();
    await expect(page.locator('[data-sahayak="off"]')).toHaveCount(0);
    const question = page.locator("#sahayak-question");
    await expect(question).toBeVisible();

    // Submitting an empty question shows the local hint and sends nothing.
    await panel.getByRole("button", { name: "जवाब पूछिए" }).click();
    await expect(panel.locator(".field-error")).toContainText("पहले अपना सवाल लिखिए");
    expect(askedBody).toBeNull();

    await question.fill("मेरी जानकारी कहाँ रहती है?");
    await panel.getByRole("button", { name: "जवाब पूछिए" }).click();

    const answer = panel.locator(".sahayak-answer");
    await expect(answer).toBeVisible();
    await expect(answer.locator(".sahayak-answer-text")).toHaveText(
      "आपका केस आपके ब्राउज़र में ही रहता है।",
    );
    expect(askedBody).toEqual({ question: "मेरी जानकारी कहाँ रहती है?", lang: "hi" });

    // Only the published FAQ id gets a source link; the unknown id is dropped.
    const links = answer.locator(".sahayak-source-link");
    await expect(links).toHaveCount(1);
    await expect(links.first()).toHaveAttribute("href", "/madad#faq");
    await expect(links.first()).toHaveText("आम सवाल 3");
    await expect(answer.locator(".sahayak-disclaimer")).toContainText(
      "यह जवाब AI से तैयार है और सिर्फ़ ऊपर दिए Vivus के पन्नों पर आधारित है",
    );
    await expect(answer.locator(".sahayak-disclaimer")).toContainText("सरकारी आदेश नहीं");

    await expectNoHorizontalOverflow(page, "/madad Sahayak answer @360px");
    expect(errors).toEqual([]);
  });

  test("Sahayak chips ask immediately and a 402 shows the no-credits message", async ({ page }) => {
    const errors = collectErrors(page, [402]);
    await page.route("**/api/ai/status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ ok: true, capabilities: ON_CAPS }),
      }),
    );
    let calls = 0;
    const asked: Array<{ question: string; lang: string }> = [];
    await page.route("**/api/ai/ask", async (route) => {
      calls += 1;
      asked.push(route.request().postDataJSON() as { question: string; lang: string });
      if (calls === 1) {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            ok: true,
            grounded: false,
            answer: "",
            sourceIds: [],
            closestSourceId: "en-faq-1",
            topScore: 0.1,
          }),
        });
      } else {
        await route.fulfill({
          status: 402,
          contentType: "application/json",
          body: JSON.stringify({
            ok: false,
            code: "AI_NO_CREDITS",
            error: "AI क्रेडिट अभी ख़त्म हैं।",
          }),
        });
      }
    });

    await page.goto("/en/madad");
    const panel = page.locator('[data-sahayak="on"]');
    await expect(panel).toBeVisible();
    await expect(panel.locator(".sahayak-chips")).not.toContainText(DEVANAGARI);

    // First chip → mocked "not found on published pages" answer.
    const firstChip = panel.locator(".sahayak-chips .chip-btn").first();
    const chipText = (await firstChip.textContent())?.trim() ?? "";
    await firstChip.click();
    const none = panel.locator(".sahayak-answer--none");
    await expect(none).toBeVisible();
    await expect(none).toContainText("No answer to this was found on Vivus's published pages");
    await expect(none.locator('a[href="/en/madad#faq"]')).toBeVisible();

    // Second chip → mocked 402 → local no-credits message, no answer panel.
    const secondChip = panel.locator(".sahayak-chips .chip-btn").nth(1);
    await secondChip.click();
    await expect(panel.locator(".field-error")).toContainText("no credits right now");
    await expect(panel.locator(".sahayak-answer")).toHaveCount(0);
    expect(calls).toBe(2);
    expect(asked[0]).toEqual({ question: chipText, lang: "en" });
    expect(asked[1].lang).toBe("en");
    expect(asked[1].question).not.toBe(chipText);
    expect(asked[1].question.length).toBeLessThanOrEqual(400);

    await expectNoHorizontalOverflow(page, "/en/madad Sahayak @360px");
    expect(errors).toEqual([]);
  });

  test("/case shows the opt-in AI card and translate panel only when capabilities are on, and sends nothing until pressed", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.route("**/api/ai/status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          // StartStep would otherwise call /api/ai/structure on “आगे बढ़िए”;
          // this test is about the document step's opt-in panels.
          capabilities: { ...ON_CAPS, structure: false, stt: false, dictate: false },
        }),
      }),
    );
    await openDocumentStep(page, "/case", "आगे बढ़िए");
    const aiRequests: string[] = [];
    page.on("request", (req) => {
      if (req.url().includes("/api/ai/")) aiRequests.push(`${req.method()} ${req.url()}`);
    });

    // The privacy line tells the truth about the opt-in Sarvam send.
    await expect(page.locator(".doc-privacy")).toContainText("AI से पढ़वाने पर ही Sarvam");
    await expect(page.locator(".doc-ai-card")).toHaveCount(0); // No photo picked yet.
    await expect(page.locator(".doc-translate")).toBeVisible();
    await expect(page.locator(".doc-translate h3")).toContainText(
      "काग़ज़ या पत्र समझिए — अनुवाद कीजिए",
    );
    await expect(page.locator("#doc-translate-text")).toBeVisible();

    await page.setInputFiles("#doc-file", {
      name: "passbook.png",
      mimeType: "image/png",
      buffer: await realPng(page),
    });
    await expect(page.locator(".doc-upload-preview img")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".doc-upload-preview figcaption")).toContainText(
      "जब तक आप ख़ुद “AI से पढ़वाइए” न दबाएँ",
    );

    // AI reading is opt-in: the card and its button exist, nothing was sent.
    const card = page.locator(".doc-ai-card");
    await expect(card).toBeVisible();
    await expect(card.locator("h3")).toContainText("काग़ज़ AI से पढ़वाइए (चाहें तो)");
    await expect(card.locator(".doc-ai-lead")).toContainText("Sarvam Document AI");
    const readBtn = card.getByRole("button", { name: "काग़ज़ AI से पढ़वाइए" });
    await expect(readBtn).toBeVisible();
    await expect(page.locator(".doc-ai-review")).toHaveCount(0);
    expect(aiRequests.filter((r) => !r.endsWith("/api/ai/status"))).toEqual([]);

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/case upload @360px (AI on, before pressing)");
    expect(errors).toEqual([]);
  });

  test("/case story structuring fills AI fields in the browser, applies numeric age, and never lets a misread phone replace the local one", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.route("**/api/ai/status", (route) =>
      route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          // Voice capabilities off so the test only exercises story structuring.
          capabilities: { ...ON_CAPS, stt: false, dictate: false, tts: false },
        }),
      }),
    );
    const structBodies: unknown[] = [];
    await page.route("**/api/ai/structure", async (route) => {
      structBodies.push(route.request().postDataJSON());
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          ok: true,
          fields: {
            fullName: "कमला देवी",
            guardianName: "रामेश्वर सिंह",
            // The API returns age as a JSON number, not a string.
            age: 70,
            village: "आदमपुर",
            district: "हिसार",
            pppId: "112233445",
            pensionType: "वृद्धावस्था पेंशन",
            // Misread by one digit — must be ignored in favour of the local regex.
            phone: "9876501234",
          },
        }),
      });
    });

    const story =
      "मेरा नाम कमला देवी है। मेरे पति रामेश्वर सिंह हैं। मैं गाँव आदमपुर, ज़िला हिसार में रहती हूँ। मेरी उम्र 70 साल है। मेरा मोबाइल नंबर 9812345678 है। मेरा परिवार पहचान पत्र नंबर 112233445 है। मेरी वृद्धावस्था पेंशन रुक गई है।";
    await page.goto("/case");
    await page.fill("#story-text", story);
    await page.getByRole("button", { name: "आगे बढ़िए", exact: true }).click();
    await expect(page.locator(".case-step--document")).toBeVisible();
    expect(structBodies).toEqual([{ transcript: story, lang: "hi" }]);

    await page.getByRole("button", { name: "बिना काग़ज़ आगे बढ़िए" }).click();
    await expect(page.locator(".case-step--facts")).toBeVisible();

    // AI filled the guardian name and the numeric age.
    await expect(page.locator('.fact-row[data-field="guardianName"] .fact-value')).toHaveText(
      "रामेश्वर सिंह",
    );
    await expect(page.locator('.fact-row[data-field="age"] .fact-value')).toHaveText("70");
    await expect(page.locator('.fact-row[data-field="district"] .fact-value')).toHaveText("हिसार");
    // The local regex phone wins over the AI's misread number.
    await expect(page.locator('.fact-row[data-field="phone"] .fact-value')).toHaveText("9812345678");
    await expect(page.locator(".case-step--facts")).not.toContainText("9876501234");

    await page.evaluate(() => document.fonts.ready);
    await expectNoHorizontalOverflow(page, "/case facts @360px (AI structure mocked)");
    expect(errors).toEqual([]);
  });
});
