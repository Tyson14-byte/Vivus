import fs from "node:fs";
import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow, localDate } from "./helpers";

/**
 * English case app at /en/case. The Hindi case app at /case is covered by
 * case.spec.ts and must keep working unchanged. Both routes share the same
 * language-neutral case storage (vivus.case.v1), so a case started in one
 * language opens in the other with its data intact.
 */

declare global {
  interface Window {
    __printCalls?: number;
  }
}

const DEVANAGARI = /[\u0900-\u097F]/;

async function stubPrint(page: Page) {
  await page.addInitScript(() => {
    window.__printCalls = 0;
    window.print = () => {
      window.__printCalls = (window.__printCalls ?? 0) + 1;
    };
  });
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe("English case app (/en/case) on desktop", () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test("Start your case from /en opens an English case app; toggle switches to Hindi and back with the same case", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/en");

    // The main CTA on the English site leads to the English case app.
    const cta = page.locator(".site-header .header-cta");
    await expect(cta).toHaveText(/Start your case/);
    await expect(cta).toHaveAttribute("href", "/en/case");
    await cta.click();
    await expect(page).toHaveURL(/\/en\/case$/);

    // English intro + chrome; the header stays English and links stay under /en.
    // (Next keeps the previous route's tree hidden in the DOM for instant back
    // navigation, so chrome assertions are scoped with :visible.)
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("main:visible h1").first()).toHaveText(
      "Pension stopped? Start here, one step at a time.",
    );
    await expect(page).toHaveTitle(/Start your pension case/);

    // English metadata: description, self-canonical, hreflang pair, og locale, indexable.
    const description = await page.locator('meta[name="description"]').getAttribute("content");
    expect(description && description.length).toBeGreaterThan(40);
    expect(description).not.toMatch(DEVANAGARI);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
    expect(canonical).toBeTruthy();
    expect(new URL(canonical as string).pathname).toBe("/en/case");
    const alternates = await page
      .locator('link[rel="alternate"][hrefLang]')
      .evaluateAll((els) =>
        Object.fromEntries(
          els.map((el) => [el.getAttribute("hrefLang"), el.getAttribute("href")]),
        ),
      );
    expect(Object.keys(alternates).sort()).toEqual(["en-IN", "hi-IN", "x-default"]);
    expect(new URL(alternates["en-IN"]).pathname).toBe("/en/case");
    expect(new URL(alternates["hi-IN"]).pathname).toBe("/case");
    expect(alternates["x-default"]).toBe(alternates["hi-IN"]);
    await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_IN");
    const robots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute("content") ?? "").join(","));
    expect(robots).not.toMatch(/noindex/i);

    const brand = page.locator(".site-header:visible .brand");
    await expect(brand).toHaveAttribute("href", "/en");
    await expect(page.locator(".site-header:visible .header-cta")).toHaveText("Help");
    await expect(page.locator(".site-header:visible .header-cta")).toHaveAttribute("href", "/en/madad");
    const toggle = page.locator("[data-lang-switch]:visible");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("href", "/case");
    await expect(toggle).toHaveAttribute("aria-label", "हिं हिंदी में देखिए");
    const headerText = (await page.locator(".site-header:visible").innerText()).replace("हिंदी", "").replace("हिं", "");
    expect(headerText).not.toMatch(DEVANAGARI);
    expect(await page.locator("main:visible").innerText()).not.toMatch(DEVANAGARI);
    expect(await page.locator(".site-footer:visible").innerText()).not.toMatch(DEVANAGARI);

    // Step 1 is in English, including validation and quick-add suggestions.
    await expect(page.locator(".case-step h2")).toContainText("Tell your story");
    await expect(page.locator(".case-stepper-item").first()).toContainText("Tell us");
    await expect(page.locator(".case-stepper")).not.toContainText(DEVANAGARI);
    await expect(page.locator(".suggestion-row")).toContainText("Record shows deceased");
    await page.fill("#story-text", "pension");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expect(page.locator(".case-step .field-error[role='alert']")).toContainText(
      "Tell us a little more",
    );
    await expect(page.locator(".case-step h2")).toContainText("Tell your story");

    // A real English story: parsed locally, no sample tag.
    await page.fill(
      "#story-text",
      "My name is Sunita Devi. My husband's name is Rameshwar Singh. I am 65 years old. I live in Narnaund village, Hisar district. My Family ID number is 987654321. My widow pension has stopped and the papers show me as deceased.",
    );
    await page.getByRole("button", { name: "Continue", exact: true }).click();

    // Document step: optional, English, skippable.
    await expect(page.locator(".case-step--document")).toBeVisible();
    await expect(page.locator(".doc-choice").first()).toContainText("See a sample paper");
    await expect(page.locator(".tag-sample:visible")).toHaveCount(0);
    await page.getByRole("button", { name: "Continue without papers" }).click();

    // Facts: English labels and values, stored canonical scheme shown in English.
    await expect(page.locator(".case-step h2")).toContainText("Match your details");
    const factsCard = page.locator(".facts-card");
    await expect(factsCard).toContainText("Sunita Devi");
    await expect(factsCard).toContainText("Rameshwar Singh");
    await expect(factsCard).toContainText("Narnaund");
    await expect(factsCard).toContainText("987654321");
    await expect(factsCard).toContainText("Widow pension");
    await expect(factsCard).not.toContainText("विधवा");
    await expect(page.locator(".mismatch-card")).toContainText("The record is wrong");
    await expect(page.locator(".case-step")).not.toContainText(DEVANAGARI);

    // Editing in English shows English validation messages.
    await factsCard.locator(".fact-row").nth(2).getByRole("button", { name: "Change" }).click();
    await factsCard.locator(".fact-edit input").fill("999");
    await factsCard.getByRole("button", { name: "Save" }).click();
    await expect(factsCard.locator(".fact-row.has-error .field-error")).toContainText(
      "Write an age between 1 and 120.",
    );
    await factsCard.getByRole("button", { name: "Cancel" }).click();

    // The Hindi toggle lands on /case with the same saved case in Hindi chrome.
    await toggle.click();
    await expect(page).toHaveURL(/\/case$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.locator("main:visible h1").first()).toContainText("पेंशन रुकी है?");
    await expect(page.locator(".case-step:visible h2")).toContainText("जानकारी मिलाइए");
    await expect(page.locator(".facts-card:visible")).toContainText("Sunita Devi");
    await expect(page.locator(".facts-card:visible")).toContainText("विधवा पेंशन");
    await expect(page.locator("[data-lang-switch]:visible")).toHaveAttribute("href", "/en/case");
    await expect(page.locator(".site-header:visible .header-cta")).toHaveAttribute("href", "/madad");

    // And back to English: same case, English UI again.
    await page.locator("[data-lang-switch]:visible").click();
    await expect(page).toHaveURL(/\/en\/case$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator(".case-step:visible h2")).toContainText("Match your details");
    await expect(page.locator(".facts-card:visible")).toContainText("Sunita Devi");
    await expect(page.locator(".facts-card:visible")).not.toContainText("विधवा");
    await expect(page.locator(".site-header:visible .brand")).toHaveAttribute("href", "/en");

    // The saved case is the same language-neutral record.
    const saved = await page.evaluate(() =>
      JSON.parse(window.localStorage.getItem("vivus.case.v1") || "{}"),
    );
    expect(saved.isSample).toBe(false);
    expect(saved.fields.fullName).toBe("Sunita Devi");
    expect(saved.fields.pensionType).toBe("विधवा पेंशन");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});

test.describe("English case app (/en/case) on a small phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("English sample case walks through every step; letters, print and reminders are English", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await stubPrint(page);
    await page.goto("/en/case?demo=1");

    // Sample case opens on the document step with an English, watermarked demo paper.
    await expect(page.locator(".case-id")).toContainText("Sample — demo");
    await expect(page).toHaveURL(/\/en\/case$/);
    await expect(page.locator(".doc-watermark")).toContainText("Sample — demo");
    const docLayout = page.locator(".doc-sample-layout");
    await expect(docLayout).toContainText("Member's status");
    await expect(docLayout).toContainText("Deceased");
    await expect(docLayout).toContainText("Ram Kumar");
    await expect(docLayout).not.toContainText(DEVANAGARI);
    await expectNoHorizontalOverflow(page, "/en/case sample document @390px");

    await page.getByRole("button", { name: "Continue with these details" }).click();

    // ---- Facts: prefilled from the sample paper, mismatch decision required ----
    await expect(page.locator(".case-step h2")).toContainText("Match your details");
    const factsCard = page.locator(".facts-card");
    await expect(factsCard).toContainText("Ram Kumar");
    await expect(factsCard).toContainText("123456789");
    await expect(factsCard).toContainText("Barwala");
    await expect(factsCard).toContainText("Old-age pension");
    await expect(factsCard).not.toContainText(DEVANAGARI);
    await expect(page.locator(".mismatch-card")).toBeVisible();
    await expect(page.locator(".case-id")).toContainText("Sample — demo");
    await expect(page.locator(".case-step")).not.toContainText(DEVANAGARI);
    await expectNoHorizontalOverflow(page, "/en/case sample facts @390px");

    await page.getByRole("button", { name: "Prepare application" }).click();
    await expect(page.locator(".mismatch-card .field-error")).toContainText(
      "Please choose one of the two routes.",
    );
    await expect(page.locator(".case-step h2")).toContainText("Match your details");

    await page.locator('.mismatch-option input[value="alive"]').check();
    await page.getByRole("button", { name: "Prepare application" }).click();

    // ---- Application: English letter, English checklist, approval gates ----
    await expect(page.locator(".case-step h2")).toContainText("Your application letter is ready.");
    const letter = page.locator(".a4-preview");
    await expect(letter).toContainText("Ram Kumar");
    await expect(letter).toContainText("123456789");
    await expect(letter).toContainText("Hari Singh");
    await expect(letter).toContainText("Subject:");
    await expect(letter).toContainText("District Social Welfare Officer");
    await expect(letter).toContainText("Yours faithfully");
    await expect(letter).toContainText("Old-age pension");
    await expect(letter).not.toContainText(DEVANAGARI);
    await expect(page.locator(".sample-banner")).toContainText("Sample — demo");
    const checklist = page.locator(".checklist-card");
    await expect(checklist).toContainText("Suggested · Unverified");
    await expect(checklist).toContainText("ask the office or the official helpline");
    await expect(checklist).not.toContainText(DEVANAGARI);

    const printApp = page.getByRole("button", { name: "Print / PDF application" });
    const printFamily = page.getByRole("button", { name: "Slip & wallet card" });
    const nextBtn = page.getByRole("button", {
      name: /Confirm the letter first|Enter submission details/,
    });
    await expect(printApp).toBeDisabled();
    await expect(printFamily).toBeDisabled();
    await expect(nextBtn).toContainText("Confirm the letter first");

    // Ticking without submitting is not enough.
    await page.locator(".confirm-form input[type='checkbox']").check();
    await expect(printApp).toBeDisabled();
    await nextBtn.click();
    await expect(page.locator(".case-step h2")).toContainText("Your application letter is ready.");

    // Submitting the approval unlocks print + next.
    await page.getByRole("button", { name: "Approve and unlock printing" }).click();
    await expect(page.locator(".confirm-card.is-confirmed")).toBeVisible();
    await expect(printApp).toBeEnabled();
    await expect(printFamily).toBeEnabled();
    await expect(nextBtn).toContainText("Enter submission details");

    // Print panel mounts only while printing; the paper copy is English and watermarked.
    await printApp.click();
    await expect(page.locator(".print-root")).toHaveCount(1);
    await expect(page.locator(".print-root .print-sample-tag").first()).toContainText(
      "Sample — demo",
    );
    const printText = await page.locator(".print-root").textContent();
    expect(printText).toContain("General application letter");
    expect(printText).toContain("Yours faithfully");
    expect(printText).toContain("What to carry and what happens next");
    expect(printText).not.toMatch(DEVANAGARI);
    await expect
      .poll(() => page.evaluate(() => window.__printCalls ?? 0))
      .toBe(1);
    await expect(page.locator("html")).toHaveAttribute("data-print", "application");
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator(".print-root")).toHaveCount(0);
    await expect(page.locator("html")).not.toHaveAttribute("data-print", /.+/);

    await nextBtn.click();

    // ---- Submit: English validation messages, then save ----
    await expect(page.locator(".case-step h2")).toContainText(
      "Submitted the application? Record the details here.",
    );
    await page.fill("#submit-date", "");
    await page.getByRole("button", { name: "Save submission details" }).click();
    await expect(page.locator("#submit-date-error")).toHaveText("Choose the date of submission.");
    await expect(page.locator("#submit-office-error")).toContainText("Enter the office name");
    await expect(page.locator("#submit-ref-error")).toContainText(
      "Enter the reference number, or tick",
    );

    await page.fill("#submit-date", localDate(-1));
    await page.fill("#submit-office", "District Social Welfare Office, Hisar");
    await page.fill("#submit-ref", "2451/2026");
    await page.getByRole("button", { name: "Save submission details" }).click();

    // ---- Track: English status, timeline, reminder, log ----
    await expect(page.locator(".case-step h2")).toContainText(
      "A record with you, until the pension arrives.",
    );
    const status = page.locator(".track-status");
    await expect(status).toContainText("2451/2026");
    await expect(status).toContainText("District Social Welfare Office, Hisar");
    await expect(page.locator(".timeline-node.is-done")).toHaveCount(3);
    await expect(page.locator(".closed-card")).toHaveCount(0);
    await expect(page.locator(".case-step--track")).not.toContainText(DEVANAGARI);
    await expectNoHorizontalOverflow(page, "/en/case track @390px");

    // .ics reminder: same fixed schedule, English content.
    const icsPromise = page.waitForEvent("download");
    await page.getByRole("button", { name: "Calendar reminder (.ics)", exact: true }).click();
    const download = await icsPromise;
    expect(download.suggestedFilename()).toMatch(
      new RegExp(`^vivus-reminder-VV-\\d{4}-\\d+-${localDate(6)}\\.ics$`),
    );
    const icsPath = await download.path();
    expect(icsPath).toBeTruthy();
    const ics = fs.readFileSync(icsPath as string, "utf8");
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("PRODID:-//Vivus//Pension Case Reminder//EN");
    expect(ics).toContain(`DTSTART:${localDate(6).replace(/-/g, "")}T043000Z`);
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(ics).toContain("2451/2026");
    expect(ics).toContain("Vivus: pension case");
    expect(ics).not.toMatch(DEVANAGARI);
    await expect(page.locator(".track-ics-note")).toContainText("Reminder file downloaded");

    // Save a conversation: logged, moves the follow-up date, never closes the case.
    await page.fill("#log-note", "The clerk said the file is under review. Call again next week.");
    await page.getByRole("button", { name: "Save conversation" }).click();
    await expect(page.locator(".log-form .inline-success")).toContainText(
      "Conversation recorded and the next date set.",
    );
    await expect(page.locator(".logs-list .log-item")).toHaveCount(1);
    await expect(page.locator(".logs-list .log-item")).toContainText("The clerk said the file");
    await expect(page.locator(".closed-card")).toHaveCount(0);
    await expect(page.locator(".case-step--track")).not.toContainText(DEVANAGARI);

    // ---- Closing requires the explicit checkbox + confirmation ----
    const closeCard = page.locator(".close-card");
    await closeCard.getByRole("button", { name: "The pension has arrived in my account" }).click();
    const closeConfirm = page.locator(".close-confirm");
    await closeConfirm.getByRole("button", { name: "Yes, close the case" }).click();
    await expect(closeConfirm.locator(".field-error")).toHaveText("Tick the confirmation box first.");
    await expect(page.locator(".closed-card")).toHaveCount(0);

    await closeConfirm.locator("input[type='checkbox']").check();
    await closeConfirm.getByRole("button", { name: "Yes, close the case" }).click();
    await expect(page.locator(".closed-card")).toBeVisible();
    await expect(page.locator(".closed-card h3")).toContainText("Case complete");
    await expect(page.locator(".logs-list .log-item").first()).toContainText("You confirmed that the pension");

    // Family slip print from the closed state.
    await page.getByRole("button", { name: "Print slip and card" }).click();
    await expect(page.locator(".print-root")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("data-print", "family");
    const slipText = await page.locator(".print-root").textContent();
    expect(slipText).toContain("Pension case slip");
    expect(slipText).toContain("Wallet card");
    expect(slipText).not.toMatch(DEVANAGARI);
    await expect
      .poll(() => page.evaluate(() => window.__printCalls ?? 0))
      .toBe(2);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator(".print-root")).toHaveCount(0);

    // Reload: the closed English case is still there and no auth-like keys exist.
    await page.reload();
    await expect(page.locator(".closed-card")).toBeVisible();
    await expect(page.locator(".closed-card h3")).toContainText("Case complete");
    await expect(page.locator(".case-id")).toContainText("Sample — demo");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    expect(await page.locator("main").innerText()).not.toMatch(DEVANAGARI);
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

    // Switching to Hindi shows the very same closed case in Hindi chrome.
    await page.locator("[data-lang-switch]:visible").click();
    await expect(page).toHaveURL(/\/case$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(page.locator(".closed-card:visible h3")).toContainText("केस पूरा हो गया");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});

test.describe("case app language option on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("both case routes fit without sideways scrolling and the compact toggle switches language", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await stubPrint(page);

    // Hindi /case shows the compact "EN" toggle pointing to /en/case.
    await page.goto("/case");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator("main h1").first()).toContainText("पेंशन रुकी है?");
    let toggle = page.locator("[data-lang-switch]");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("href", "/en/case");
    await expect(toggle.locator(".lang-switch-short")).toBeVisible();
    await expect(toggle.locator(".lang-switch-short")).toHaveText("EN");
    await expect(page.locator(".site-header .header-cta")).toHaveAttribute("href", "/madad");
    await expectNoHorizontalOverflow(page, "/case header with language toggle @360px");

    // Switching lands on the English case app with the compact Hindi toggle.
    await toggle.click();
    await expect(page).toHaveURL(/\/en\/case$/);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page.locator("main:visible h1").first()).toContainText("Pension stopped?");
    toggle = page.locator("[data-lang-switch]:visible");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("href", "/case");
    await expect(toggle.locator(".lang-switch-long")).toBeHidden();
    await expect(toggle.locator(".lang-switch-short")).toBeVisible();
    await expect(toggle.locator(".lang-switch-short")).toHaveText("हिं");
    await expect(page.locator(".site-header:visible .header-cta")).toHaveAttribute("href", "/en/madad");
    await expectNoHorizontalOverflow(page, "/en/case start @360px");

    // English sample case through the application and track steps fits at 360px.
    // Visiting /case above saved an empty draft, so clear it before asking for the demo.
    await page.evaluate(() => window.localStorage.removeItem("vivus.case.v1"));
    await page.goto("/en/case?demo=1");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".doc-sample-layout")).toBeVisible();
    await expectNoHorizontalOverflow(page, "/en/case sample document @360px");
    await page.getByRole("button", { name: "Continue with these details" }).click();
    await expect(page.locator(".mismatch-card")).toBeVisible();
    await expectNoHorizontalOverflow(page, "/en/case sample facts @360px");
    await page.locator('.mismatch-option input[value="alive"]').check();
    await page.getByRole("button", { name: "Prepare application" }).click();
    await expect(page.locator(".a4-preview")).toBeVisible();
    await expectNoHorizontalOverflow(page, "/en/case application @360px");
    await page.evaluate(() => document.fonts.ready);
    await expect(page.locator(".checklist-card")).toContainText("Suggested · Unverified");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
