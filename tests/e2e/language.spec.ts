import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

/**
 * Bilingual coverage: the public site is available in Hindi (default, at the
 * existing routes) and English (under /en/...). The toggle is a plain link, so
 * the chosen language lives in the URL and survives navigation and reloads.
 */

const EN_PAGES = [
  { path: "/en", hiPath: "/", heading: /The record can be wrong/ },
  {
    path: "/en/kaise-kam-karta-hai",
    hiPath: "/kaise-kam-karta-hai",
    heading: /Four steps, and you are in control/,
  },
  {
    path: "/en/suraksha",
    hiPath: "/suraksha",
    heading: /Your story stays yours/,
  },
  {
    path: "/en/madad",
    hiPath: "/madad",
    heading: /If you are stuck/,
  },
  {
    path: "/en/privacy",
    hiPath: "/privacy",
    heading: /What we do with your information/,
  },
];

const DEVANAGARI = /[\u0900-\u097F]/;

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

test.describe("language toggle on desktop", () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test("toggle switches home to English and back; language stays in the URL across navigation and reload", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");

    // Hindi is the default at the existing routes.
    await expect(page.locator("h1").first()).toContainText("रीकॉर्ड गलत हो सकता है");
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");

    const toggle = page.locator("[data-lang-switch]");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("href", "/en");
    await expect(toggle).toHaveAttribute("aria-label", "EN English — अंग्रेज़ी में देखिए");
    await expect(toggle).toHaveAttribute("lang", "en");
    await expect(toggle.locator(".lang-switch-long")).toBeVisible();
    await expect(toggle.locator(".lang-switch-long")).toHaveText("English");
    await expect(toggle.locator(".lang-switch-short")).toBeHidden();

    // One click moves to the English home page.
    await toggle.click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("h1").first()).toContainText("The record can be wrong.");
    await expect(page.locator("h1").first()).toContainText("You are not.");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle(/The record can be wrong/);

    // The toggle now offers Hindi and points back to the Hindi home page.
    await expect(toggle).toHaveAttribute("href", "/");
    await expect(toggle).toHaveAttribute("aria-label", "हिं हिंदी में देखिए");
    await expect(toggle).toHaveAttribute("lang", "hi");
    await expect(toggle.locator(".lang-switch-long")).toHaveText("हिंदी");

    // English chrome: nav links and the case CTA stay under /en.
    const nav = page.locator(".desktop-nav");
    await expect(nav.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en");
    await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "/en/kaise-kam-karta-hai",
    );
    await expect(nav.getByRole("link", { name: "Safety & trust" })).toHaveAttribute(
      "href",
      "/en/suraksha",
    );
    await expect(nav.getByRole("link", { name: "Help" })).toHaveAttribute("href", "/en/madad");
    await expect(page.locator(".site-header .header-cta")).toHaveAttribute("href", "/en/case");
    await expect(page.locator(".site-footer a[href='/en/privacy']").first()).toBeVisible();
    await expect(page.locator(".site-footer a[href='/en/privacy#cookies']")).toBeVisible();
    await expect(page.locator(".site-footer a[href='/en/madad#contact']")).toBeVisible();

    // Navigating inside the English site keeps English.
    await nav.getByRole("link", { name: "How it works" }).click();
    await expect(page).toHaveURL(/\/en\/kaise-kam-karta-hai$/);
    await expect(page.locator("h1").first()).toContainText("Four steps, and you are in control");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(toggle).toHaveAttribute("href", "/kaise-kam-karta-hai");
    await expect(toggle).toHaveAttribute("aria-label", "हिं हिंदी में देखिए");

    // Reload keeps the English page because the language is part of the URL.
    await page.reload();
    await expect(page.locator("h1").first()).toContainText("Four steps, and you are in control");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // Toggle returns to the same page in Hindi.
    await toggle.click();
    await expect(page).toHaveURL(/\/kaise-kam-karta-hai$/);
    await expect(page.locator("h1").first()).toContainText("चार कदम");
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expect(toggle).toHaveAttribute("href", "/en/kaise-kam-karta-hai");
    await expect(toggle).toHaveAttribute("aria-label", "EN English — अंग्रेज़ी में देखिए");

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("every English public page is fully localized, indexable and keeps links inside /en", async ({
    page,
  }) => {
    const errors = collectErrors(page);

    for (const entry of EN_PAGES) {
      await page.goto(entry.path);
      await page.evaluate(() => document.fonts.ready);

      // Visible English content (the only Devanagari on an English page is
      // the "हिंदी" label on the language toggle in the header).
      await expect(page.locator("h1").first()).toContainText(entry.heading);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      // Approved testimonials are shown exactly as the person wrote them, so a
      // Hindi quote may legitimately appear on the English home page. Everything
      // else in the main content is written by us and must be English.
      const mainText = await page.locator("main").innerText();
      const testimonialSection = page.locator('main section[aria-labelledby="pilot-title"]');
      const testimonialText =
        (await testimonialSection.count()) > 0 ? await testimonialSection.innerText() : "";
      const staticText = testimonialText ? mainText.replace(testimonialText, "") : mainText;
      expect(staticText, `${entry.path} main content`).not.toMatch(DEVANAGARI);
      const footerText = await page.locator(".site-footer").innerText();
      expect(footerText, `${entry.path} footer`).not.toMatch(DEVANAGARI);
      await expect(page.locator(".site-footer")).toContainText("Content last reviewed: 24 December 2026");

      // Metadata: English description, self-canonical, hreflang pair, og locale.
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description && description.length, `${entry.path} description`).toBeGreaterThan(40);
      expect(description, `${entry.path} description language`).not.toMatch(DEVANAGARI);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, `${entry.path} canonical`).toBeTruthy();
      expect(new URL(canonical as string).pathname, `${entry.path} canonical path`).toBe(entry.path);
      const alternates = await page
        .locator('link[rel="alternate"][hrefLang]')
        .evaluateAll((els) =>
          Object.fromEntries(
            els.map((el) => [el.getAttribute("hrefLang"), el.getAttribute("href")]),
          ),
        );
      expect(Object.keys(alternates).sort(), `${entry.path} hreflang`).toEqual([
        "en-IN",
        "hi-IN",
        "x-default",
      ]);
      expect(new URL(alternates["en-IN"]).pathname, `${entry.path} en-IN`).toBe(entry.path);
      expect(new URL(alternates["hi-IN"]).pathname, `${entry.path} hi-IN`).toBe(entry.hiPath);
      expect(alternates["x-default"]).toBe(alternates["hi-IN"]);
      await expect(page.locator('meta[property="og:locale"]')).toHaveAttribute("content", "en_IN");
      const robots = await page
        .locator('meta[name="robots"]')
        .evaluateAll((els) => els.map((el) => el.getAttribute("content") ?? "").join(","));
      expect(robots, `${entry.path} robots`).not.toMatch(/noindex/i);

      // The language toggle points at this page's Hindi URL.
      await expect(page.locator("[data-lang-switch]")).toHaveAttribute("href", entry.hiPath);

      // Navigation inside the English site never drops back to Hindi by accident.
      const navHrefs = await page
        .locator(".desktop-nav a")
        .evaluateAll((els) => els.map((el) => el.getAttribute("href")));
      expect(navHrefs.length, `${entry.path} nav links`).toBe(4);
      for (const href of navHrefs) expect(href, `${entry.path} nav ${href}`).toMatch(/^\/en(\/|$)/);
      const footerHrefs = await page
        .locator(".site-footer a[href^='/']")
        .evaluateAll((els) => els.map((el) => el.getAttribute("href") ?? ""));
      for (const href of footerHrefs) {
        expect(href.startsWith("/en"), `${entry.path} footer link ${href}`).toBe(true);
      }
      await expect(page.locator(".site-header .header-cta")).toHaveAttribute("href", "/en/case");
    }

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("English cookie notice, larger-text control and contact-form validation work in English", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    const contactPosts: string[] = [];
    page.on("request", (request) => {
      if (request.method() === "POST" && request.url().includes("/api/contact")) {
        contactPosts.push(request.url());
      }
    });

    await page.goto("/en");

    // Cookie notice is in English and links to the English privacy page.
    const notice = page.locator(".cookie-notice");
    await expect(notice).toBeVisible();
    await expect(notice).toHaveAttribute("lang", "en");
    await expect(notice.locator(".cookie-title")).toHaveText("Cookies and your choice");
    await expect(notice.getByRole("link", { name: "Read the cookie notice" })).toHaveAttribute(
      "href",
      "/en/privacy#cookies",
    );
    await notice.getByRole("button", { name: "Got it" }).click();
    await expect(notice).toHaveCount(0);
    expect(await page.evaluate(() => window.localStorage.getItem("vivus.cookieConsent.v1"))).toBe(
      "essential",
    );

    // Text size control uses English labels and still persists.
    const sizeBtn = page.getByRole("button", {
      name: "Larger text 100% — make text larger. Currently 100 percent.",
    });
    await expect(sizeBtn).toBeVisible();
    await sizeBtn.click();
    await expect(page.locator("html")).toHaveAttribute("data-textsize", "115");
    await expect(
      page.getByRole("button", {
        name: "Larger text 115% — make text larger. Currently 115 percent.",
      }),
    ).toBeVisible();

    // Contact form: English labels, topics and client-side validation messages.
    await page.goto("/en/madad#contact");
    await expect(page.locator("#contact-topic")).toContainText("Data request or complaint");
    const form = page.locator(".contact-form");
    await expect(form.getByLabel(/Your name/)).toBeVisible();
    await expect(form.locator('a[href="/en/privacy"]').first()).toBeVisible();

    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.locator("#contact-name-error")).toHaveText("Please enter your name.");
    await expect(form.locator("#contact-email-error")).toHaveText(
      "Please give at least one — an email address or a mobile number.",
    );
    await expect(form.locator("#contact-message-error")).toContainText(
      "Please write a little more (at least",
    );
    await expect(form.locator("#contact-consent-error")).toHaveText(
      "Please tick the consent box to continue.",
    );

    // Invalid email is reported in English too.
    await form.getByLabel(/Your name/).fill("Sunita");
    await form.locator("#contact-email").fill("not-an-email");
    await form.getByRole("button", { name: "Send message" }).click();
    await expect(form.locator("#contact-email-error")).toHaveText(
      "That email address doesn’t look right.",
    );

    // Failed client-side validation never sends the message or uses the rate limit.
    expect(contactPosts).toEqual([]);
    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("English 404 page is in English and offers English routes plus the Hindi toggle", async ({
    page,
  }) => {
    const response = await page.goto("/en/koi-purana-link-jo-nahi-hai");
    expect(response?.status()).toBe(404);

    await expect(page.locator("h1").first()).toHaveText("This page is not here.");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expect(page).toHaveTitle("Page not found (404) | Vivus");

    const toggle = page.locator("[data-lang-switch]");
    await expect(toggle).toHaveAttribute("aria-label", "हिं हिंदी में देखिए");
    await expect(toggle).toHaveAttribute("href", "/");

    const home = page.locator(".notfound-actions").getByRole("link", { name: "Go to the home page" });
    await expect(home).toHaveAttribute("href", "/en");
    await page.locator(".notfound-links").getByRole("link", { name: "How it works" }).click();
    await expect(page).toHaveURL(/\/en\/kaise-kam-karta-hai$/);
    await expect(page.locator("h1").first()).toContainText("Four steps, and you are in control");

    // The Hindi 404 stays Hindi and offers English.
    await page.goto("/koi-purana-link-jo-nahi-hai");
    await expect(page.locator("h1").first()).toHaveText("यह पेज यहाँ नहीं है।");
    await expect(page.locator("[data-lang-switch]")).toHaveAttribute("href", "/en");
  });
});

test.describe("language option on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("English pages fit without sideways scrolling and the compact toggle is visible", async ({
    page,
  }) => {
    const errors = collectErrors(page);

    // Hindi home: compact "EN" toggle.
    await page.goto("/");
    await page.evaluate(() => document.fonts.ready);
    const toggle = page.locator("[data-lang-switch]");
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("href", "/en");
    await expect(toggle.locator(".lang-switch-long")).toBeHidden();
    await expect(toggle.locator(".lang-switch-short")).toBeVisible();
    await expect(toggle.locator(".lang-switch-short")).toHaveText("EN");
    await expectNoHorizontalOverflow(page, "/ header with language toggle @360px");

    await toggle.click();
    await expect(page).toHaveURL(/\/en$/);
    await expect(page.locator("h1").first()).toContainText("The record can be wrong.");
    await expect(toggle).toHaveAttribute("aria-label", "हिं हिंदी में देखिए");
    await expect(toggle.locator(".lang-switch-short")).toHaveText("हिं");

    for (const entry of EN_PAGES) {
      const response = await page.goto(entry.path);
      expect(response?.status(), entry.path).toBe(200);
      await expect(page.locator("h1").first()).toContainText(entry.heading);
      await page.evaluate(() => document.fonts.ready);
      await expectNoHorizontalOverflow(page, `${entry.path} @360px`);
    }

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("English mobile menu opens, navigates within /en, and the toggle returns to Hindi", async ({
    page,
  }) => {
    await page.goto("/en");
    const menuToggle = page.locator('button[aria-controls="mobile-menu"]');
    await expect(menuToggle).toHaveAttribute("aria-label", "Open menu");
    await menuToggle.click();
    await expect(menuToggle).toHaveAttribute("aria-expanded", "true");
    await expect(menuToggle).toHaveAttribute("aria-label", "Close menu");

    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "Home" })).toHaveAttribute("href", "/en");
    await expect(menu.getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "/en/kaise-kam-karta-hai",
    );
    await expect(menu.getByRole("link", { name: "Safety & trust" })).toHaveAttribute(
      "href",
      "/en/suraksha",
    );
    await expect(menu.getByRole("link", { name: "Help", exact: true })).toHaveAttribute(
      "href",
      "/en/madad",
    );
    await expect(menu.getByRole("link", { name: "Start your case" })).toHaveAttribute(
      "href",
      "/en/case",
    );
    await expect(menu).toContainText("Government helpline");

    await menu.getByRole("link", { name: "How it works" }).click();
    await expect(page).toHaveURL(/\/en\/kaise-kam-karta-hai$/);
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
    await expect(page.locator("h1").first()).toContainText("Four steps, and you are in control");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await expectNoHorizontalOverflow(page, "/en/kaise-kam-karta-hai after menu nav @360px");

    // Toggle back to Hindi at the same page.
    await page.locator("[data-lang-switch]").click();
    await expect(page).toHaveURL(/\/kaise-kam-karta-hai$/);
    await expect(page.locator("h1").first()).toContainText("चार कदम");
    await expect(page.locator("html")).toHaveAttribute("lang", "hi");
    await expectNoHorizontalOverflow(page, "/kaise-kam-karta-hai after toggle @360px");
  });
});

test.describe("English home page under reduced motion", () => {
  test.use({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
  });

  test("showcase is readable at once and English demo copy reaches its final state", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/en");
    await expect(page.locator("h1").first()).toContainText("The record can be wrong.");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");

    // No WebGL canvas or looping motion for reduced-motion visitors.
    await page.waitForTimeout(600);
    await expect(page.locator("[data-hero-tiles] canvas")).toHaveCount(0);
    const swap = page.locator("[data-blur-swap]");
    await expect(swap).toHaveAttribute("data-index", "0");
    await expect(swap.locator(".sr-only")).toContainText("The pension hasn’t come");
    await page.waitForTimeout(3400);
    await expect(swap).toHaveAttribute("data-index", "0");

    // English showcase copy, not the Hindi fallback.
    const marquee = page.locator("[data-marquee]");
    await expect(marquee).toContainText("Print or PDF");
    await expect(marquee).not.toContainText("प्रिंट या PDF");
    await expect(page.locator("[data-carousel-status]")).toContainText("Cards 1–3 / 6");

    // Looping demos land on their completed English state.
    const voice = page.locator('[data-demo="voice"]');
    const fact = page.locator('[data-demo="fact"]');
    const approve = page.locator('[data-demo="approve"]');
    await page.locator("[data-live-demos]").scrollIntoViewIfNeeded();
    await expect(voice).toHaveAttribute("data-step", "3");
    await expect(fact).toHaveAttribute("data-step", "2");
    await expect(approve).toHaveAttribute("data-step", "3");
    await expect(voice).toContainText("three points");
    await expect(voice).toContainText("I am alive — I live in Hisar.");
    await expect(fact).toContainText("Saved — on this phone");
    await expect(fact.locator('[data-fact-value="alive"]')).toHaveText("Alive");
    await expect(approve).toContainText("Printed only with your approval");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
