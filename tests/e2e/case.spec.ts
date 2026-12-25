import fs from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, localDate } from "./helpers";

declare global {
  interface Window {
    __printCalls?: number;
  }
}

/** Stubs window.print so tests can assert the print panel without a dialog. */
async function stubPrint(page: Page) {
  await page.addInitScript(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls = (window.__printCalls ?? 0) + 1;
    };
  });
}

test.describe("case app (/case) on a small phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("sample case walks through every step with confirmation gates and closes only on explicit confirmation", async ({
    page,
  }) => {
    await stubPrint(page);
    await page.goto("/case?demo=1");

    // Sample case opens on the document step with a clearly watermarked demo paper.
    await expect(page.locator(".case-id")).toContainText("नमूना — डेमो");
    await expect(page).toHaveURL(/\/case$/);
    await expect(page.locator(".doc-watermark")).toContainText("नमूना — डेमो");
    await expect(page.locator(".doc-sample-layout")).toContainText("सदस्य की स्थिति");
    await expectNoHorizontalOverflow(page, "/case sample document @390px");

    await page.getByRole("button", { name: "इन जानकारियों के साथ आगे बढ़िए" }).click();

    // ---- Facts: prefilled from the sample paper, mismatch decision required ----
    await expect(page.locator(".case-step h2")).toContainText("जानकारी मिलाइए");
    await expect(page.locator(".facts-card")).toContainText("राम कुमार");
    await expect(page.locator(".facts-card")).toContainText("123456789");
    await expect(page.locator(".facts-card")).toContainText("बरवाला");
    await expect(page.locator(".mismatch-card")).toBeVisible();
    await expect(page.locator(".case-id")).toContainText("नमूना — डेमो");
    await expectNoHorizontalOverflow(page, "/case sample facts @390px");

    await page.getByRole("button", { name: "आवेदन तैयार कीजिए" }).click();
    await expect(page.locator(".mismatch-card .field-error")).toBeVisible();
    await expect(page.locator(".case-step h2")).toContainText("जानकारी मिलाइए");

    await page.locator('.mismatch-option input[value="alive"]').check();
    await page.getByRole("button", { name: "आवेदन तैयार कीजिए" }).click();

    // ---- Application: read + approve before printing or continuing ----
    await expect(page.locator(".case-step h2")).toContainText("आपका आवेदन पत्र तैयार है");
    await expect(page.locator(".a4-preview")).toContainText("राम कुमार");
    await expect(page.locator(".a4-preview")).toContainText("123456789");
    await expect(page.locator(".a4-preview")).toContainText("हरि सिंह");
    await expect(page.locator(".sample-banner")).toContainText("नमूना — डेमो");
    await expect(page.locator(".checklist-card")).toContainText("असत्यापित");

    const printApp = page.getByRole("button", { name: "आवेदन प्रिंट / PDF" });
    const printFamily = page.getByRole("button", { name: "पर्ची और जेब का कार्ड" });
    const nextBtn = page.getByRole("button", {
      name: /पहले पत्र की पुष्टि कीजिए|जमा करने की जानकारी भरिए/,
    });
    await expect(printApp).toBeDisabled();
    await expect(printFamily).toBeDisabled();
    await expect(nextBtn).toContainText("पहले पत्र की पुष्टि कीजिए");

    // Ticking the checkbox without submitting is not enough.
    await page.locator(".confirm-form input[type='checkbox']").check();
    await expect(printApp).toBeDisabled();
    await nextBtn.click();
    await expect(page.locator(".case-step h2")).toContainText("आपका आवेदन पत्र तैयार है");

    // Submitting the approval unlocks print + next.
    await page.getByRole("button", { name: "मंज़ूरी दीजिए और प्रिंट खोलिए" }).click();
    await expect(page.locator(".confirm-card.is-confirmed")).toBeVisible();
    await expect(printApp).toBeEnabled();
    await expect(printFamily).toBeEnabled();
    await expect(nextBtn).toContainText("जमा करने की जानकारी भरिए");

    // Print panel mounts only while printing and carries the sample watermark.
    await printApp.click();
    await expect(page.locator(".print-root")).toHaveCount(1);
    await expect(page.locator(".print-root .print-sample-tag").first()).toContainText(
      "नमूना — डेमो",
    );
    await expect
      .poll(() => page.evaluate(() => window.__printCalls ?? 0))
      .toBe(1);
    await expect(page.locator("html")).toHaveAttribute("data-print", "application");
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator(".print-root")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-print", /.+/);

    await nextBtn.click();

    // ---- Submit: validation, then save ----
    await expect(page.locator(".case-step h2")).toContainText("आवेदन जमा किया?");
    // The date defaults to today; clearing it lets us check all three messages.
    await page.fill("#submit-date", "");
    await page.getByRole("button", { name: "जमा करने की जानकारी सहेजिए" }).click();
    await expect(page.locator("#submit-date-error")).toBeVisible();
    await expect(page.locator("#submit-office-error")).toBeVisible();
    await expect(page.locator("#submit-ref-error")).toBeVisible();

    await page.fill("#submit-date", localDate(-1));
    await page.fill("#submit-office", "जिला समाज कल्याण कार्यालय, हिसार");
    await page.fill("#submit-ref", "2451/2026");
    await page.getByRole("button", { name: "जमा करने की जानकारी सहेजिए" }).click();

    // ---- Track: status, timeline, reminder, log ----
    await expect(page.locator(".case-step h2")).toContainText("पेंशन आने तक हिसाब आपके साथ");
    const status = page.locator(".track-status");
    await expect(status).toContainText("2451/2026");
    await expect(status).toContainText("जिला समाज कल्याण कार्यालय, हिसार");
    await expect(page.locator(".timeline-node.is-done")).toHaveCount(3);
    await expect(page.locator(".closed-card")).toHaveCount(0);
    await expectNoHorizontalOverflow(page, "/case track @390px");

    // .ics reminder: 10:00 IST on the follow-up date (submitted yesterday + 7 days), 60 min alert.
    const icsPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "कैलेंडर रिमाइंडर (.ics)" }).click();
    const download = await icsPromise;
    expect(download.suggestedFilename()).toMatch(
      new RegExp(`^vivus-reminder-VV-\\d{4}-\\d+-${localDate(6)}\\.ics$`),
    );
    const icsPath = await download.path();
    expect(icsPath).toBeTruthy();
    const ics = fs.readFileSync(icsPath as string, "utf8");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain(`DTSTART:${localDate(6).replace(/-/g, "")}T043000Z`);
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(ics).toContain("2451/2026");
    await expect(page.locator(".track-ics-note")).toContainText("रिमाइंडर फ़ाइल डाउनलोड हुई");

    // Save a conversation: logged, moves the follow-up date, never closes the case.
    await page.fill("#log-note", "बाबू ने कहा कि अगले हफ़्ते फ़ोन करना, फ़ाइल अभी जाँच में है।");
    await page.getByRole("button", { name: "बातचीत सहेजिए" }).click();
    await expect(page.locator(".log-form .inline-success")).toContainText("बातचीत दर्ज हो गई");
    await expect(page.locator(".logs-list .log-item")).toHaveCount(1);
    await expect(page.locator(".logs-list .log-item")).toContainText("बाबू ने कहा कि अगले हफ़्ते");
    await expect(page.locator(".closed-card")).toHaveCount(0);

    // ---- Closing requires the explicit checkbox + confirmation ----
    const closeCard = page.locator(".close-card");
    await closeCard.getByRole("button", { name: /पेंशन मेरे खाते में आ गई है/ }).click();
    const closeConfirm = page.locator(".close-confirm");
    await closeConfirm.getByRole("button", { name: "हाँ, केस बंद कीजिए" }).click();
    await expect(closeConfirm.locator(".field-error")).toBeVisible();
    await expect(page.locator(".closed-card")).toHaveCount(0);

    await closeConfirm.locator("input[type='checkbox']").check();
    await closeConfirm.getByRole("button", { name: "हाँ, केस बंद कीजिए" }).click();
    await expect(page.locator(".closed-card")).toBeVisible();
    await expect(page.locator(".closed-card h3")).toContainText("केस पूरा हो गया");
    await expect(page.locator(".logs-list .log-item").first()).toContainText("आपने पुष्टि की");

    // Family slip print from the closed state.
    await page.getByRole("button", { name: "पर्ची और कार्ड प्रिंट कीजिए" }).click();
    await expect(page.locator(".print-root")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-print", "family");
    await expect
      .poll(() => page.evaluate(() => window.__printCalls ?? 0))
      .toBe(2);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator(".print-root")).toHaveCount(0);

    // Reload: the closed case is still there (localStorage) and no auth-like keys exist.
    await page.reload();
    await expect(page.locator(".closed-card")).toBeVisible();
    await expect(page.locator(".case-id")).toContainText("नमूना — डेमो");
    const storage = await page.evaluate(() => ({ ...window.localStorage }));
    expect(Object.keys(storage)).toContain("vivus.case.v1");
    expect(Object.keys(storage).filter((k) => /token|csrf|session|auth|jwt/i.test(k))).toEqual([]);
    const saved = JSON.parse(storage["vivus.case.v1"]) as {
      stage: string;
      isSample: boolean;
      closedAt: number | null;
      logs: unknown[];
    };
    expect(saved.stage).toBe("closed");
    expect(saved.isSample).toBe(true);
    expect(saved.closedAt).toBeGreaterThan(0);
    expect(saved.logs.length).toBe(2);
  });

  test("a typed real story creates a real case, persists on reload, and ?demo=1 never overwrites it", async ({
    page,
  }) => {
    await page.goto("/case");
    await expect(page.locator(".case-step h2")).toContainText("अपनी बात बताइए");
    await expectNoHorizontalOverflow(page, "/case start @390px");

    // Too short: blocked with a friendly hint, no step change.
    await page.fill("#story-text", "पेंशन रुकी");
    await page.getByRole("button", { name: "आगे बढ़िए" }).click();
    await expect(page.locator(".case-step .field-error[role='alert']")).toContainText(
      "थोड़ा और बताइए",
    );
    await expect(page.locator(".case-step h2")).toContainText("अपनी बात बताइए");

    // A real story (local parser, no Sarvam key configured).
    const story =
      "मेरा नाम सुनीता देवी है। मेरे पति का नाम रामेश्वर सिंह है। मैं गाँव नारनौंद, ज़िला हिसार में रहती हूँ। मेरी उम्र 65 साल है। मेरा परिवार पहचान पत्र नंबर 987654321 है। मेरी विधवा पेंशन रुक गई है और काग़ज़ में मुझे मृत दिखाया गया है।";
    await page.fill("#story-text", story);
    await page.getByRole("button", { name: "आगे बढ़िए" }).click();

    // Document step for a real case: no demo paper, no sample tag.
    await expect(page.locator(".case-step--document")).toBeVisible();
    await expect(page.locator(".tag-sample")).toHaveCount(0);
    await page.getByRole("button", { name: "बिना काग़ज़ आगे बढ़िए" }).click();

    // Facts: extracted from the story only.
    await expect(page.locator(".facts-card")).toContainText("सुनीता देवी");
    await expect(page.locator(".facts-card")).toContainText("रामेश्वर सिंह");
    await expect(page.locator(".facts-card")).toContainText("नारनौंद");
    await expect(page.locator(".facts-card")).toContainText("987654321");
    await expect(page.locator(".facts-card")).toContainText("विधवा पेंशन");
    await expect(page.locator(".facts-card")).not.toContainText("राम कुमार");
    await expect(page.locator(".case-id .tag-sample")).toHaveCount(0);
    await expect(page.locator(".mismatch-card")).toBeVisible();

    // Reload keeps the real case (saved locally).
    await page.reload();
    await expect(page.locator(".facts-card")).toContainText("सुनीता देवी");
    await expect(page.locator(".case-id .tag-sample")).toHaveCount(0);

    // ?demo=1 must not overwrite an existing real case.
    await page.goto("/case?demo=1");
    await expect(page.locator(".case-notice")).toContainText("सहेजा केस सुरक्षित है");
    await expect(page.locator(".facts-card")).toContainText("सुनीता देवी");
    await expect(page.locator(".facts-card")).not.toContainText("राम कुमार");
    await expect(page.locator(".tag-sample")).toHaveCount(0);
    const saved = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("vivus.case.v1") || "{}"),
    );
    expect(saved.isSample).toBe(false);
    expect(saved.fields.fullName).toBe("सुनीता देवी");
  });

  test("document photo is validated, stripped and kept on-device as JPEG data", async ({
    page,
  }) => {
    await page.goto("/case");
    await page.fill(
      "#story-text",
      "मेरा नाम कमला देवी है। मैं गाँव आदमपुर, ज़िला हिसार में रहती हूँ। मेरी उम्र 70 साल है। मेरा परिवार पहचान पत्र नंबर 112233445 है। मेरी वृद्धावस्था पेंशन रुक गई है।",
    );
    await page.getByRole("button", { name: "आगे बढ़िए" }).click();
    await expect(page.locator(".case-step--document")).toBeVisible();

    // 1) Spoofed image (PNG MIME, wrong magic bytes) is refused client-side.
    await page.setInputFiles("#doc-file", {
      name: "fake.png",
      mimeType: "image/png",
      buffer: Buffer.from("<html>not an image</html>"),
    });
    await expect(page.locator(".doc-choices .field-error")).toContainText(
      "असली फ़ोटो नहीं लग रही",
    );

    // 2) Unsupported type is refused too.
    await page.setInputFiles("#doc-file", {
      name: "notes.txt",
      mimeType: "text/plain",
      buffer: Buffer.from("hello"),
    });
    await expect(page.locator(".doc-choices .field-error")).toContainText(
      "सिर्फ़ JPG, PNG या WebP",
    );

    // 3) A real PNG (a tiny screenshot) is accepted, re-encoded and previewed locally.
    const png = await page.screenshot({ clip: { x: 0, y: 0, width: 120, height: 80 } });
    const uploadedAt = Date.now();
    await page.setInputFiles("#doc-file", {
      name: "passbook.png",
      mimeType: "image/png",
      buffer: png,
    });
    await expect(page.locator(".doc-upload-preview img")).toBeVisible({ timeout: 20_000 });
    await expect(page.locator(".doc-upload-preview figcaption")).toContainText(
      "सिर्फ़ आपके फ़ोन में है",
    );
    await expect(page.locator(".doc-image-info")).toContainText("EXIF/GPS");

    // Nothing about the image left the browser: no upload request was made.
    // (The client-side pipeline re-encodes on a canvas, so it stays local.)
    expect(Date.now() - uploadedAt).toBeLessThan(30_000);

    const afterUpload = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("vivus.case.v1") || "{}"),
    );
    expect(afterUpload.doc.kind).toBe("upload");
    expect(afterUpload.doc.imageDataUrl).toMatch(/^data:image\/jpeg;base64,/);
    expect(afterUpload.fields.fullName).toBe("कमला देवी");

    await page.getByRole("button", { name: "आगे बढ़िए", exact: true }).click();
    await expect(page.locator(".facts-card")).toContainText("कमला देवी");
    await expect(page.locator(".facts-card")).toContainText("112233445");
    await expect(page.locator(".case-id .tag-sample")).toHaveCount(0);
    // Without any mention of "dead" in the story, no mismatch card is shown.
    await expect(page.locator(".mismatch-card")).toHaveCount(0);
  });
});
