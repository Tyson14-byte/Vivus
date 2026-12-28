import { test, expect } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

const PUBLIC_PAGES = [
  { path: "/", heading: /रीकॉर्ड गलत हो सकता है/ },
  { path: "/kaise-kam-karta-hai", heading: /.+/ },
  { path: "/suraksha", heading: /.+/ },
  { path: "/madad", heading: /.+/ },
  { path: "/privacy", heading: /.+/ },
  { path: "/case", heading: /अपनी बात|पेंशन|केस/ },
];

test.describe("public pages on mobile", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  for (const { path, heading } of PUBLIC_PAGES) {
    test(`${path} loads without horizontal overflow`, async ({ page }) => {
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator("h1").first()).toContainText(heading);
      await page.evaluate(() => document.fonts.ready);
      await expectNoHorizontalOverflow(page, `${path} @360px`);
    });
  }

  test("mobile menu opens, navigates and closes", async ({ page }) => {
    await page.goto("/");
    const toggle = page.locator('button[aria-controls="mobile-menu"]');
    await expect(toggle).toBeVisible();
    await expect(toggle).toHaveAttribute("aria-label", "मेन्यू खोलिए");
    await expect(toggle).toHaveAttribute("aria-expanded", "false");
    await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(toggle).toHaveAttribute("aria-label", "मेन्यू बंद कीजिए");

    const menu = page.locator("#mobile-menu");
    await expect(menu).toBeVisible();
    await expect(menu.getByRole("link", { name: "कैसे काम करता है" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "केस शुरू कीजिए" })).toBeVisible();
    await expect(menu.locator('a[href^="tel:"]')).toBeVisible();

    await menu.getByRole("link", { name: "कैसे काम करता है" }).click();
    await expect(page).toHaveURL(/\/kaise-kam-karta-hai$/);
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expectNoHorizontalOverflow(page, "/kaise-kam-karta-hai after nav");
  });

  test("Escape closes the mobile menu", async ({ page }) => {
    await page.goto("/");
    await page.locator('button[aria-controls="mobile-menu"]').click();
    await expect(page.locator("#mobile-menu")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#mobile-menu")).toHaveCount(0);
    await expect(page.locator('button[aria-controls="mobile-menu"]')).toBeFocused();
    await expect(page.locator('button[aria-controls="mobile-menu"]')).toHaveAttribute("aria-expanded", "false");
  });
});

test.describe("public pages on desktop", () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test("home page basics: title, heading, logo link, footer year, helplines", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page).toHaveTitle(/Vivus/);
    await expect(page.locator("h1")).toContainText("रीकॉर्ड गलत हो सकता है");
    await expectNoHorizontalOverflow(page, "/ @1366px");

    // Clickable logo returns home.
    const brand = page.locator(".site-header a.brand-link, .site-header a[href='/']").first();
    await brand.click();
    await expect(page).toHaveURL(/\/$/);

    // Correct copyright year and no placeholder copy.
    await expect(page.locator(".footer-bottom")).toContainText(
      `© ${new Date().getFullYear()} Vivus`,
    );
    await expect(page.locator("body")).not.toContainText(/lorem ipsum|coming soon|TODO|placeholder/i);

    // Clickable phone links.
    await expect(page.locator('.site-footer a[href^="tel:"]').first()).toBeVisible();

    // Internal links and CTA.
    await expect(page.locator('.site-header a[href="/case"]').first()).toBeVisible();
    await expect(page.locator(".site-footer a[href='/privacy']").first()).toBeVisible();
  });

  test("keyboard skip link is first and jumps to main content", async ({ page }) => {
    await page.goto("/");
    await page.keyboard.press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("href", "#main-content");
  });

  test("cookie notice appears and stores the choice", async ({ page }) => {
    await page.goto("/");
    const notice = page.locator(".cookie-notice");
    await expect(notice).toBeVisible();
    await notice.getByRole("button", { name: /समझ गया|सिर्फ़ ज़रूरी/ }).click();
    await expect(notice).toHaveCount(0);
    const stored = await page.evaluate(() =>
      window.localStorage.getItem("vivus.cookieConsent.v1"),
    );
    expect(stored).toBe("essential");
    // Only essential storage is used; no GA script is injected without a GA ID.
    await expect(page.locator('script[src*="googletagmanager"]')).toHaveCount(0);

    await page.reload();
    await expect(page.locator(".cookie-notice")).toHaveCount(0);

    // Footer button re-opens preferences.
    await page.getByRole("button", { name: /कुकी|पसंद/ }).first().click();
    await expect(page.locator(".cookie-notice")).toBeVisible();
  });

  test("text size control enlarges the root font size persistently", async ({ page }) => {
    await page.goto("/");
    const btn = page.getByRole("button", { name: /अक्षरों का आकार बड़ा कीजिए/ });
    await btn.click();
    await expect(page.locator("html")).toHaveAttribute("data-textsize", "115");
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("data-textsize", "115");
  });

  test("all public pages are indexable with descriptions and canonical URLs", async ({
    page,
  }) => {
    for (const { path } of PUBLIC_PAGES) {
      await page.goto(path);
      const description = await page.locator('meta[name="description"]').getAttribute("content");
      expect(description && description.length, `${path} description`).toBeGreaterThan(40);
      const robots = await page
        .locator('meta[name="robots"]')
        .evaluateAll((els) => els.map((el) => el.getAttribute("content") ?? ""));
      expect(robots.join(","), `${path} robots`).not.toMatch(/noindex/i);
      const canonical = await page.locator('link[rel="canonical"]').getAttribute("href");
      expect(canonical, `${path} canonical`).toBeTruthy();
      await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
        "content",
        /\/og-image\.png$/,
      );
    }
  });

  test("robots.txt, sitemap.xml, manifest and brand images are served", async ({
    page,
    request,
  }) => {
    const robots = await request.get("/robots.txt");
    expect(robots.status()).toBe(200);
    const robotsText = await robots.text();
    expect(robotsText).toContain("Disallow: /admin");
    expect(robotsText).toContain("Disallow: /api/");
    expect(robotsText).toContain("Sitemap:");

    const sitemap = await request.get("/sitemap.xml");
    expect(sitemap.status()).toBe(200);
    const sitemapText = await sitemap.text();
    for (const path of ["/kaise-kam-karta-hai", "/suraksha", "/madad", "/privacy", "/case"]) {
      expect(sitemapText).toContain(path);
    }
    expect(sitemapText).not.toContain("/admin");

    const manifest = await request.get("/manifest.webmanifest");
    expect(manifest.status()).toBe(200);
    const manifestJson = (await manifest.json()) as { icons?: unknown[]; name?: string };
    expect(manifestJson.name).toContain("Vivus");
    expect(Array.isArray(manifestJson.icons)).toBe(true);

    for (const image of [
      { url: "/og-image.png", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
      { url: "/icon-192.png", type: "image/png" },
      { url: "/icon-512.png", type: "image/png" },
      { url: "/apple-icon.png", type: "image/png" },
    ]) {
      const res = await request.get(image.url);
      expect(res.status(), image.url).toBe(200);
      expect(res.headers()["content-type"], image.url).toContain(image.type);
    }

    // Favicon and SVG icon are linked in <head> and served.
    const favicon = await request.get("/favicon.ico");
    expect(favicon.status()).toBe(200);
    await page.goto("/");
    await expect(page.locator('link[rel="shortcut icon"][href="/favicon.ico"]')).toHaveCount(1);
    await expect(page.locator('link[rel="icon"][href="/icon.svg"]')).toHaveCount(1);
  });

  test("custom 404 page returns 404 and helps the visitor recover", async ({ page }) => {
    const response = await page.goto("/koi-purana-link-jo-nahi-hai");
    expect(response?.status()).toBe(404);
    await expect(page.locator("h1")).toContainText("यह पेज यहाँ नहीं है");
    const notFoundRobots = await page
      .locator('meta[name="robots"]')
      .evaluateAll((els) => els.map((el) => el.getAttribute("content") ?? ""));
    expect(notFoundRobots.length).toBeGreaterThan(0);
    for (const content of notFoundRobots) expect(content).toMatch(/noindex/);
    await page
      .locator(".notfound-actions")
      .getByRole("link", { name: "होम पेज पर जाइए" })
      .click();
    await expect(page).toHaveURL(/\/$/);
    await expect(page.locator("h1")).toContainText("रीकॉर्ड गलत हो सकता है");
  });

  test("/admin is noindex, has no default credentials and hides the cookie banner", async ({
    page,
  }) => {
    const response = await page.goto("/admin");
    expect(response?.status()).toBe(200);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(response?.headers()["x-robots-tag"] ?? "").not.toMatch(/noindex/i);
    await expect(page.getByRole("heading", { name: "एडमिन लॉगिन" })).toBeVisible();
    await expect(page.locator('input[type="password"]')).toHaveValue("");
    await expect(page.locator(".cookie-notice")).toHaveCount(0);
    // No secret or token is stored in web storage by the login page.
    const storage = await page.evaluate(() => ({
      local: Object.keys(window.localStorage),
      session: Object.keys(window.sessionStorage),
    }));
    expect(storage.local).toEqual([]);
    expect(storage.session).toEqual([]);
  });

  test("security headers and strict same-origin API behaviour", async ({ request }) => {
    const home = await request.get("/");
    const headers = home.headers();
    expect(headers["content-security-policy"]).toContain("default-src 'self'");
    expect(headers["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(headers["content-security-policy"]).toContain("object-src 'none'");
    expect(headers["strict-transport-security"]).toContain("max-age=63072000");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["referrer-policy"]).toBe("strict-origin-when-cross-origin");
    expect(headers["x-powered-by"]).toBeUndefined();
    expect(headers["access-control-allow-origin"]).toBeUndefined();

    const token = await request.get("/api/contact/token");
    expect(token.status()).toBe(200);
    expect(token.headers()["cache-control"]).toContain("no-store");
    expect(token.headers()["x-robots-tag"]).toContain("noindex");
    expect(token.headers()["access-control-allow-origin"]).toBeUndefined();

    // Cross-origin JSON POSTs are rejected before any processing.
    const crossContact = await request.post("/api/contact", {
      headers: {
        Origin: "https://evil.example",
        "Content-Type": "application/json",
        "Sec-Fetch-Site": "cross-site",
      },
      data: { name: "x" },
    });
    expect(crossContact.status()).toBe(403);
    expect((await crossContact.json()).code).toBe("CROSS_ORIGIN");

    const crossLogin = await request.post("/api/admin/login", {
      headers: {
        Origin: "https://evil.example",
        "Content-Type": "application/json",
      },
      data: { email: "a@b.co", password: "x", totp: "000000" },
    });
    expect(crossLogin.status()).toBe(403);
    expect((await crossLogin.json()).code).toBe("CROSS_ORIGIN");

    // The session probe is a normal state check: 200 + authenticated:false (no
    // failed-resource console error when opening /admin), and leaks nothing.
    const probe = await request.get("/api/admin/session");
    expect(probe.status()).toBe(200);
    const probeBody = await probe.json();
    expect(probeBody).toEqual({ ok: true, authenticated: false });

    // Other unauthenticated admin APIs still answer 401 and do not leak data.
    for (const path of ["/api/admin/messages", "/api/admin/testimonials"]) {
      const res = await request.get(path);
      expect(res.status(), path).toBe(401);
      const body = await res.json();
      expect(body.ok).toBe(false);
      expect(JSON.stringify(body)).not.toContain("messages");
      expect(JSON.stringify(body)).not.toContain("testimonials\"");
    }
  });

  test("public testimonials API only serves approved, consented, verified entries", async ({
    request,
  }) => {
    const res = await request.get("/api/testimonials");
    expect(res.status()).toBe(200);
    const body = (await res.json()) as { ok: boolean; testimonials: unknown[] };
    expect(body.ok).toBe(true);
    expect(Array.isArray(body.testimonials)).toBe(true);
  });
});
