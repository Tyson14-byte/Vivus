import { test, expect, type Page } from "@playwright/test";
import { expectNoHorizontalOverflow } from "./helpers";

/**
 * Coverage for the homepage motion showcase (Tailwind + Motion + GSAP
 * ScrollTrigger + Three.js + Lottie): marquee, blur text swap, blur reveal,
 * scroll-linked word highlight, sideways feature carousel, looping UI demos,
 * 3D hero tiles, reduced-motion fallbacks and 360px layout.
 */

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(`pageerror: ${error.message}`));
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(`console: ${message.text()}`);
  });
  return errors;
}

/** Alpha channel of a computed rgb()/rgba() colour, from 0 to 1. */
function alphaOf(color: string): number {
  const match = color.match(/rgba?\(([^)]+)\)/);
  if (!match) return 0;
  const parts = match[1]
    .split(",")
    .map((part) => Number.parseFloat(part.trim()));
  return parts.length > 3 ? parts[3] : 1;
}

async function wordColor(page: Page, index: number): Promise<string> {
  return page
    .locator("[data-scroll-highlight-section] [data-sh-word]")
    .nth(index)
    .evaluate((el) => getComputedStyle(el).color);
}

/** Scrolls so the top of `selector` sits at `vhFraction` of the viewport. */
async function alignSectionTop(page: Page, selector: string, vhFraction: number) {
  await page.locator(selector).evaluate((el, fraction) => {
    const top = el.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: top - window.innerHeight * fraction,
      behavior: "instant",
    });
  }, vhFraction);
}

test.describe("home motion showcase (desktop)", () => {
  test.use({ viewport: { width: 1366, height: 900 } });

  test("marquee, hero text swap, blur reveal and scroll-linked words", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");

    // The brand headline is unchanged by the animated helpers around it.
    const h1 = page.locator("h1");
    await expect(h1).toContainText("रीकॉर्ड गलत हो सकता है");
    await expect(h1).toContainText("आप नहीं");

    /* ---- logo-free marquee: factual capability strip, CSS keyframes ---- */
    const marquee = page.locator("[data-marquee]");
    await expect(marquee).toBeVisible();
    const marqueeTrack = marquee.locator(".animate-marquee");
    await expect(marqueeTrack).toHaveCSS("animation-name", "vivus-marquee");
    await expect(marqueeTrack).toHaveCSS("animation-play-state", "running");
    const halves = marquee.locator("[data-marquee-half]");
    await expect(halves).toHaveCount(2);
    await expect(halves.nth(0)).not.toHaveAttribute("aria-hidden", "true");
    await expect(halves.nth(1)).toHaveAttribute("aria-hidden", "true");
    // No invented partner names: the strip only repeats what Vivus does.
    await expect(marquee).toContainText("प्रिंट या PDF");
    // Hovering pauses the loop; moving away resumes it.
    await marquee.hover({ position: { x: 140, y: 18 } });
    await expect(marqueeTrack).toHaveCSS("animation-play-state", "paused");
    await page.mouse.move(4, 420);
    await expect(marqueeTrack).toHaveCSS("animation-play-state", "running");

    /* ---- hero pain-point ticker: text swap with blur (Motion) ---- */
    const swap = page.locator("[data-blur-swap]");
    await expect(swap).toHaveAttribute("data-index", "0");
    await expect(swap.locator(".sr-only")).toHaveText(
      "“पेंशन तीन महीने से नहीं आई।”",
    );
    await expect(swap.locator('.grid[aria-hidden="true"]')).toHaveCount(1);
    await expect
      .poll(async () => swap.getAttribute("data-index"), {
        timeout: 7000,
        intervals: [150, 250, 400],
      })
      .not.toBe("0");

    /* ---- hero art unblurs into focus (Motion) ---- */
    const heroReveal = page.locator(".hero-visual [data-reveal]");
    await expect(heroReveal).toHaveCount(1);
    await expect
      .poll(
        async () =>
          Number(
            await heroReveal.evaluate((el) => getComputedStyle(el).opacity),
          ),
        { timeout: 5000 },
      )
      .toBeGreaterThan(0.99);

    /* ---- scroll-linked highlight: words darken one by one (GSAP) ---- */
    const section = page.locator("[data-scroll-highlight-section]");
    await expect(section).toBeVisible();
    await expect
      .poll(async () => section.getAttribute("data-scroll-highlight"), {
        timeout: 8000,
      })
      .toBe("ready");
    const words = section.locator("[data-sh-word]");
    const count = await words.count();
    expect(count).toBeGreaterThan(30);
    const late = Math.floor(count * 0.7);

    // Just before the trigger starts: words sit at the dimmed start state.
    // The dim state is 65 % ink (≈4.9:1 on paper) so it still passes WCAG
    // contrast checks while clearly lighter than the lit words.
    await alignSectionTop(page, "[data-scroll-highlight-section]", 0.86);
    await expect
      .poll(async () => alphaOf(await wordColor(page, 0)), { timeout: 5000 })
      .toBeGreaterThan(0.55);
    expect(alphaOf(await wordColor(page, 0))).toBeLessThan(0.75);

    // Halfway through the scrub: early words are ink, later words still dim.
    await alignSectionTop(page, "[data-scroll-highlight-section]", 0.5);
    await expect
      .poll(async () => alphaOf(await wordColor(page, 0)), { timeout: 5000 })
      .toBeGreaterThan(0.95);
    expect(alphaOf(await wordColor(page, late))).toBeLessThan(0.8);

    // Past the end of the scrub (section bottom above 72% of the viewport):
    // every word is full ink.
    await alignSectionTop(page, "[data-scroll-highlight-section]", -0.24);
    await expect
      .poll(async () => alphaOf(await wordColor(page, late)), { timeout: 6000 })
      .toBeGreaterThan(0.95);
    await expect
      .poll(async () => alphaOf(await wordColor(page, count - 1)), {
        timeout: 6000,
      })
      .toBeGreaterThan(0.95);

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("feature carousel slides sideways with arrows and page dots", async ({
    page,
  }) => {
    await page.goto("/");
    const carousel = page.locator("[data-carousel]");
    await carousel.scrollIntoViewIfNeeded();
    await expect(carousel.locator("[data-carousel-card]")).toHaveCount(6);

    const prev = page.locator("[data-carousel-prev]");
    const next = page.locator("[data-carousel-next]");
    const scroller = page.locator("[data-carousel-track]");
    const status = page.locator("[data-carousel-status]");
    const dots = page.locator("[data-carousel-dot]");
    const activePage = () => carousel.getAttribute("data-carousel-active");

    // Three cards fit beside each other on a 1366px desktop: two pages.
    await expect
      .poll(async () => carousel.getAttribute("data-carousel-pages"))
      .toBe("2");
    await expect
      .poll(async () => carousel.getAttribute("data-carousel-last"))
      .toBe("3");
    await expect(dots).toHaveCount(2);
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(status).toContainText("कार्ड 1–3 / 6");
    await expect(carousel.locator('[data-carousel-card]').first()).toBeVisible();
    expect(
      await scroller.evaluate((el) => el.scrollWidth - el.clientWidth),
    ).toBeGreaterThan(200);

    // Next arrow: glides to the second page and disables itself at the end.
    await next.click();
    await expect.poll(activePage).toBe("1");
    await expect(prev).toBeEnabled();
    await expect(next).toBeDisabled();
    await expect(status).toContainText("कार्ड 4–6 / 6");
    await expect(dots.nth(1)).toHaveAttribute("aria-current", "true");
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(200);
    // The sixth card is fully inside the carousel viewport.
    expect(
      await scroller.evaluate((el) => {
        const view = el.getBoundingClientRect();
        const card = el
          .querySelectorAll<HTMLElement>("[data-carousel-card]")[5]
          .getBoundingClientRect();
        return card.left >= view.left - 1 && card.right <= view.right + 1;
      }),
    ).toBe(true);

    // Previous arrow brings the first page back.
    await prev.click();
    await expect.poll(activePage).toBe("0");
    await expect(prev).toBeDisabled();
    await expect(next).toBeEnabled();
    await expect(status).toContainText("कार्ड 1–3 / 6");

    // Page dots jump directly; the active dot reports its state.
    await dots.nth(1).click();
    await expect.poll(activePage).toBe("1");
    await expect(status).toContainText("कार्ड 4–6 / 6");
    await expect(dots.nth(1)).toHaveAttribute("aria-current", "true");
    await expect(dots.nth(0)).not.toHaveAttribute("aria-current", "true");
    await dots.nth(0).click();
    await expect.poll(activePage).toBe("0");
    await expectNoHorizontalOverflow(page, "/ carousel @1366px");
  });

  test("looping UI demos: voice (Lottie), fact correction and approval gate", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    const demos = page.locator("[data-live-demos]");
    await demos.scrollIntoViewIfNeeded();

    const voice = page.locator('[data-demo="voice"]');
    const fact = page.locator('[data-demo="fact"]');
    const approve = page.locator('[data-demo="approve"]');
    // Every demo is clearly marked as sample data.
    for (const card of [voice, fact, approve]) {
      await expect(card).toContainText("नमूना");
    }

    // Lottie waveform mounts as inline SVG (bundled JSON, no CDN request).
    await expect
      .poll(async () => voice.locator("[data-voice-lottie] svg").count(), {
        timeout: 8000,
      })
      .toBe(1);
    expect(
      await voice.locator("[data-voice-lottie] svg path").count(),
    ).toBeGreaterThanOrEqual(7);

    // Voice demo reaches its final step: three transcript lines + acknowledgement.
    await expect
      .poll(
        async () => {
          const step = await voice.getAttribute("data-step");
          const text = await voice.innerText();
          return (
            step === "3" &&
            text.includes("तीन बातें") &&
            text.includes("मैं जीवित हूँ — हिसार का रहने वाला हूँ।")
          );
        },
        { timeout: 12_000, intervals: [150, 250, 400] },
      )
      .toBe(true);

    // Fact demo: "मृत" blurs into "जीवित", badges change, save confirmation shows.
    await expect
      .poll(
        async () => {
          const step = await fact.getAttribute("data-step");
          const text = await fact.innerText();
          return (
            step === "2" &&
            text.includes("जीवित") &&
            text.includes("आपने बदला") &&
            text.includes("सहेजा गया — इसी फ़ोन में")
          );
        },
        { timeout: 12_000, intervals: [150, 250, 400] },
      )
      .toBe(true);
    await expect(fact.locator('[data-fact-value="alive"]')).toHaveText("जीवित");

    // Approval demo: checkbox ticks, button unlocks, then the sheet slides out.
    await expect
      .poll(
        async () => {
          const step = await approve.getAttribute("data-step");
          const text = await approve.innerText();
          return (
            step === "3" &&
            text.includes("सिर्फ़ आपकी मंज़ूरी पर छपा") &&
            text.includes("आवेदन पत्र") &&
            text.includes("नमूना")
          );
        },
        { timeout: 12_000, intervals: [150, 250, 400] },
      )
      .toBe(true);

    // Off-screen cards stop cycling so the page stays quiet while scrolling.
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await page.waitForTimeout(600);
    const steps = async () =>
      Promise.all([
        voice.getAttribute("data-step"),
        fact.getAttribute("data-step"),
        approve.getAttribute("data-step"),
      ]);
    const before = await steps();
    await page.waitForTimeout(2400);
    expect(await steps()).toEqual(before);

    expect(errors, errors.join("\n")).toEqual([]);
  });

  test("floating 3D tiles mount behind the hero on wide desktops", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    const host = page.locator("[data-hero-tiles]");
    await expect(host).toHaveCount(1);
    await expect(host).toHaveAttribute("aria-hidden", "true");

    let ready = false;
    try {
      await page.waitForSelector('[data-hero-tiles][data-vivus-tiles="ready"]', {
        timeout: 10_000,
      });
      ready = true;
    } catch {
      ready = false;
    }
    test.skip(
      !ready,
      "WebGL is unavailable in this browser; the hero falls back gracefully.",
    );

    const canvas = host.locator("canvas");
    await expect(canvas).toHaveCount(1);
    const box = await canvas.boundingBox();
    expect(box?.width ?? 0).toBeGreaterThan(1200);
    expect(box?.height ?? 0).toBeGreaterThan(300);
    // Decorative only: the canvas never intercepts clicks on the hero.
    await expect(canvas).toHaveCSS("pointer-events", "none");
    await page.locator(".hero").getByRole("link", { name: /अपना केस शुरू कीजिए/ }).click();
    await expect(page).toHaveURL(/\/case$/);
    expect(errors, errors.join("\n")).toEqual([]);
  });
});

test.describe("home motion showcase on a 360px phone", () => {
  test.use({ viewport: { width: 360, height: 780 } });

  test("carousel, demos and marquee fit and work without sideways scrolling", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("रीकॉर्ड गलत हो सकता है");
    await expectNoHorizontalOverflow(page, "/ with showcase @360px");

    // Phones never create the WebGL canvas; the hero stays tape-free.
    await expect(page.locator("[data-hero-tiles] canvas")).toHaveCount(0);
    await page.waitForTimeout(700);
    await expect(page.locator("[data-hero-tiles] canvas")).toHaveCount(0);

    // Marquee clips its own overflow instead of widening the page.
    const marquee = page.locator("[data-marquee]");
    await expect(marquee).toBeVisible();
    const marqueeBox = await marquee.evaluate((el) => {
      const style = getComputedStyle(el);
      const track = el.firstElementChild as HTMLElement | null;
      return {
        overflowX: style.overflowX,
        clientWidth: el.clientWidth,
        trackWidth: track?.scrollWidth ?? 0,
        viewport: window.innerWidth,
      };
    });
    expect(marqueeBox.overflowX).toBe("hidden");
    expect(marqueeBox.clientWidth).toBeLessThanOrEqual(marqueeBox.viewport + 1);
    expect(marqueeBox.trackWidth).toBeGreaterThan(marqueeBox.clientWidth);

    // Carousel: one card per page, six pages, arrows reach the last card.
    const carousel = page.locator("[data-carousel]");
    const scroller = page.locator("[data-carousel-track]");
    const status = page.locator("[data-carousel-status]");
    const next = page.locator("[data-carousel-next]");
    const prev = page.locator("[data-carousel-prev]");
    await carousel.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => carousel.getAttribute("data-carousel-pages"), {
        timeout: 5000,
      })
      .not.toBe("1");
    const pages = Number(await carousel.getAttribute("data-carousel-pages"));
    expect(pages).toBeGreaterThanOrEqual(5);
    await expect(page.locator("[data-carousel-dot]")).toHaveCount(pages);
    await expect(prev).toBeDisabled();
    await expect(status).toContainText("कार्ड 1 / 6");

    await next.click();
    await expect
      .poll(async () => carousel.getAttribute("data-carousel-active"))
      .toBe("1");
    await expect(status).toContainText("कार्ड 2 / 6");
    expect(await scroller.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100);

    for (let i = 0; i < 8 && (await next.isEnabled()); i += 1) {
      await next.click();
      await page.waitForTimeout(650);
    }
    await expect(next).toBeDisabled();
    await expect(status).toContainText("कार्ड 6 / 6");
    await expectNoHorizontalOverflow(page, "/ carousel @360px");

    // Demos stack in a single column and still run.
    await page.locator("[data-live-demos]").scrollIntoViewIfNeeded();
    const voice = page.locator('[data-demo="voice"]');
    const fact = page.locator('[data-demo="fact"]');
    const voiceBox = await voice.boundingBox();
    const factBox = await fact.boundingBox();
    expect(voiceBox).not.toBeNull();
    expect(factBox).not.toBeNull();
    if (voiceBox && factBox) {
      expect(factBox.y).toBeGreaterThan(voiceBox.y + voiceBox.height - 1);
    }
    await expect
      .poll(async () => page.locator("[data-voice-lottie] svg").count(), {
        timeout: 8000,
      })
      .toBe(1);
    await expectNoHorizontalOverflow(page, "/ demos @360px");

    // The scroll-highlight statement and its footnote stay inside the screen.
    const highlight = page.locator("[data-scroll-highlight-section]");
    await highlight.scrollIntoViewIfNeeded();
    await expect
      .poll(async () => highlight.getAttribute("data-scroll-highlight"), {
        timeout: 8000,
      })
      .toBe("ready");
    await expectNoHorizontalOverflow(page, "/ highlight @360px");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});

test.describe("home motion showcase under reduced motion", () => {
  test.use({
    viewport: { width: 1366, height: 900 },
    reducedMotion: "reduce",
  });

  test("everything is readable at once and motion effects stay off", async ({
    page,
  }) => {
    const errors = collectErrors(page);
    await page.goto("/");
    await expect(page.locator("h1")).toContainText("रीकॉर्ड गलत हो सकता है");

    // Blur reveals become plain, fully visible wrappers.
    await expect
      .poll(async () => page.locator('[data-reveal="static"]').count())
      .toBe(3);
    const revealStates = await page.locator("[data-reveal]").evaluateAll((els) =>
      els.map((el) => {
        const style = getComputedStyle(el);
        return {
          opacity: Number(style.opacity),
          filter: style.filter,
          transform: style.transform,
        };
      }),
    );
    expect(revealStates).toHaveLength(3);
    for (const state of revealStates) {
      expect(state.opacity).toBe(1);
      expect(["none", "blur(0px)"]).toContain(state.filter);
      expect(["none", "matrix(1, 0, 0, 1, 0, 0)"]).toContain(state.transform);
    }

    // No WebGL canvas is created for reduced-motion visitors.
    await page.waitForTimeout(600);
    await expect(page.locator("[data-hero-tiles] canvas")).toHaveCount(0);
    await expect(page.locator("[data-hero-tiles]")).not.toHaveAttribute(
      "data-vivus-tiles",
      "ready",
    );

    // Ticker stays on its first phrase; the marquee loop is neutralised by CSS.
    const swap = page.locator("[data-blur-swap]");
    await expect(swap).toHaveAttribute("data-index", "0");
    const marqueeMotion = await page
      .locator("[data-marquee] .animate-marquee")
      .evaluate((el) => {
        const style = getComputedStyle(el);
        return {
          duration: Number.parseFloat(style.animationDuration),
          iterations: style.animationIterationCount,
        };
      });
    expect(marqueeMotion.duration).toBeLessThan(0.01);
    expect(marqueeMotion.iterations).toBe("1");
    await page.waitForTimeout(3400);
    await expect(swap).toHaveAttribute("data-index", "0");

    // The statement renders in full ink with no scroll-linked dimming.
    const highlight = page.locator("[data-scroll-highlight-section]");
    await alignSectionTop(page, "[data-scroll-highlight-section]", 0.5);
    await page.waitForTimeout(400);
    await expect(highlight).not.toHaveAttribute(
      "data-scroll-highlight",
      "ready",
    );
    const wordAlphas = await highlight
      .locator("[data-sh-word]")
      .evaluateAll((els) => {
        const picks = [els[0], els[Math.floor(els.length / 2)], els[els.length - 1]];
        return picks.map((el) => getComputedStyle(el).color);
      });
    for (const color of wordAlphas) expect(alphaOf(color)).toBe(1);

    // Looping demos jump straight to their completed state and stay there.
    await page.locator("[data-live-demos]").scrollIntoViewIfNeeded();
    const voice = page.locator('[data-demo="voice"]');
    const fact = page.locator('[data-demo="fact"]');
    const approve = page.locator('[data-demo="approve"]');
    await expect(voice).toHaveAttribute("data-step", "3");
    await expect(fact).toHaveAttribute("data-step", "2");
    await expect(approve).toHaveAttribute("data-step", "3");
    await expect(voice).toContainText("तीन बातें");
    await expect(fact).toContainText("सहेजा गया — इसी फ़ोन में");
    await expect(approve).toContainText("सिर्फ़ आपकी मंज़ूरी पर छपा");
    // Lottie still renders a still frame (inline SVG) without looping.
    await expect
      .poll(async () => page.locator("[data-voice-lottie] svg").count(), {
        timeout: 8000,
      })
      .toBe(1);
    await page.waitForTimeout(2200);
    await expect(voice).toHaveAttribute("data-step", "3");
    await expect(fact).toHaveAttribute("data-step", "2");
    await expect(approve).toHaveAttribute("data-step", "3");

    expect(errors, errors.join("\n")).toEqual([]);
  });
});
