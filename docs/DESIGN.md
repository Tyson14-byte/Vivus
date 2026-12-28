# Design & motion system

This note records how the homepage showcase is built, which motion library does what, how it stays accessible and cheap to load, and how to extend it without breaking the warm “paper case file” identity.

> **Honest scope:** the site is implemented entirely in code. There are no Figma or Framer project files or Lottie/Rive exports from a designer in this workspace, and no Mobbin/Awwwards/Dribbble/Cosmos assets were copied. Those tools were used as *inspiration and handoff vocabulary* only. Every asset on the page is either original CSS/SVG/Three.js geometry, an icon from Lucide, a self-hosted font, or the hand-authored `voice-pulse.json` Lottie file. No stock photos, partner logos or invented testimonials are used.

---

## 1. Visual language

| Token | Value | Used for |
| --- | --- | --- |
| `paper` / `paper-2` | `#fbf6ec` / `#f2ebdd` | Page and warm section backgrounds |
| `ink` / `ink-2` | `#14213d` / `#3d4660` | Headlines, body copy, ink bands |
| `marigold` / `-soft` / `-deep` | `#f4a261` / `#fce3cc` / `#9a4a12` | Primary actions, highlights, 3D tile accents |
| `teal` / `-soft` / `-deep` | `#2a9d8f` / `#ddf1ec` / `#0f6b61` | Trust cues, “saved / done” states |
| `muted` / `line` | `#5b6475` / `#ded4c3` | Secondary text, hairline borders |
| Display font | Tiro Devanagari Hindi (self-hosted) | Headlines in Hindi |
| UI font | Mukta (self-hosted) | Body copy and controls |

The existing custom design system lives in `src/app/globals.css` (CSS variables + component classes). The showcase adds **Tailwind CSS v4 utilities** on top of the same tokens:

- `src/app/globals.css` starts with `@layer theme; @import "tailwindcss/theme.css" layer(theme); @import "tailwindcss/utilities.css" source(none); @source "../components/showcase";` followed by a small `@theme` block that maps `paper`, `ink`, `marigold`, `teal` (with `-soft` / `-deep` shades), `line`, `muted`, `font-hindi` and `font-ui` to the existing variables.
- Only `src/components/showcase/` is scanned for class names, so utility CSS stays small. Tailwind Preflight is intentionally **not** loaded; legacy component styles remain authoritative.
- `next.config.ts` wires `@tailwindcss/turbopack` for `*.css` so classes compile in both `next dev` and `next build`.
- Gotcha: keep the `tailwindcss/theme.css` import. Without it Tailwind v4 emits no spacing or `white` values and layout silently breaks.
- Gotcha: the legacy `:root` defines `--radius-sm`; don’t use Tailwind’s `rounded-sm` in the showcase (the legacy value wins). Use `rounded-full`, `rounded-2xl`, arbitrary radii or legacy classes instead.

---

## 2. Homepage flow

Order of sections on `/` (the English home page at `/en` follows the same order with English copy):

1. **Hero** — unchanged H1 (“रीकॉर्ड गलत हो सकता है। आप नहीं।”) with three added layers:
   - `HeroTiles` (Three.js canvas behind the copy, desktop ≥1280px only),
   - `HeroTicker` (rotating illustrative phrases about a stopped pension; not testimonials),
   - `BlurReveal` around the hero art, ledger card and print preview.
2. **Capability marquee** — `ShowcaseMarquee`, a factual strip of what Vivus does.
3. **Four steps** — unchanged.
4. **“पूरा सफ़र, एक नज़र में”** — `ScrollHighlight`, words turn from soft grey/blur to ink one by one as you scroll.
5. **Mismatch section** — unchanged content; ledger card enters with a blur reveal.
6. **Print preview** — unchanged content; sheet enters with a blur reveal.
7. **`#jhalak` showcase** — `ShowcaseSection`: sideways feature carousel (6 cards) and three looping mini UI demos.
8. **Trust band, testimonials/pilot section, FAQ preview, final CTA** — unchanged.

---

## 3. Motion map

| Effect | Component | Library / technique | Details |
| --- | --- | --- | --- |
| Floating 3D tiles, rings, coins and dots around the headline | `showcase/HeroTiles.tsx` | Three.js (`three`), dynamically imported | Rounded extruded tiles, torus rings, coin cylinders and dot particles placed at screen-space frame anchors. Desktop ≥1280px only. DPR capped at 1.75. Runs only while visible (`IntersectionObserver` + `visibilitychange`). Clean dispose and `forceContextLoss` on unmount. Silent `try/catch` fallback to plain hero if WebGL is unavailable. |
| Text swap with blur in the hero | `showcase/BlurSwap.tsx`, `showcase/HeroTicker.tsx` | Motion (`motion/react`) | Crossfades + blurs/rises through four illustrative phrases every 3.2 s. First phrase is present as `sr-only` for assistive tech and no-JS; the animated copy is `aria-hidden`. Under reduced motion the first phrase stays put. |
| Pictures unblur into focus | `showcase/Reveal.tsx` (`BlurReveal`) | Motion | `opacity 0 → 1`, `blur(14px) → 0`, small `y` rise once on first view. Renders a plain wrapper when reduced motion is preferred. `<noscript>` CSS in `RootDocument.tsx` forces reveals visible without JavaScript. |
| Words turn black one by one on scroll | `showcase/ScrollHighlight.tsx` | GSAP + ScrollTrigger | `gsap.set()` dims all words first to 65 % ink (≈4.9:1 on paper, still WCAG AA) with a light blur, then a scrubbed `gsap.to()` (stagger `0.085`, `scrub: 0.6`, start “top 78%”, end “bottom 72%”) brings each word to full ink. Server-rendered markup is full ink; GSAP reverts everything on cleanup. Under reduced motion the effect is never initialised. |
| Feature cards sliding sideways with arrows | `showcase/FeatureCarousel.tsx` | CSS scroll-snap + small React state | Native horizontal scrolling, swipe and trackpad work; prev/next arrows, page dots, a polite live status (“कार्ड 2 / 6 …”) and disabled end states. Smooth scrolling degrades to instant under reduced motion. |
| Cards with small looping UI demos | `showcase/LiveDemoCards.tsx`, `showcase/VoiceLottie.tsx` | Motion + Lottie (`lottie-web` light build) | Three sample cards: voice → transcript, fact correction (“मृत” → “जीवित”), approval gate → printed sheet. Steps advance every 1.6 s, hold 2.7 s, loop only while in view. Voice waveform is a self-authored Lottie JSON bundled locally. Reduced motion jumps to and holds the final state; Lottie shows a still mid-frame. |
| Marquee strip | `showcase/ShowcaseMarquee.tsx` | CSS `@keyframes` | Two duplicated halves, 52 s linear loop (`--animate-marquee`), pauses on hover. Second half is `aria-hidden`; items describe real features, not partner logos. |

### Desktop-only 3D

The Three.js canvas exists in the DOM at every viewport (`.hero-tiles` in `globals.css`) but is `display: none` below 1280px, and `HeroTiles` checks the same media query before downloading Three.js. Phones and tablets never pay the WebGL cost and never show decorative clutter behind the copy. The loader runs in `requestIdleCallback` after first paint.

### Mobile behaviour

- No 3D tiles.
- Carousel shows one card per page with arrow buttons, dots and swipe.
- Demo cards stack in a single column.
- Marquee clips its own overflow (`overflow-hidden`), so the page never scrolls sideways at 360px (covered by E2E).

---

## 4. Accessibility and reduced motion

- **`prefers-reduced-motion: reduce`** (verified by `tests/e2e/showcase.spec.ts`):
  - blur reveals are plain, fully visible wrappers;
  - the hero ticker stays on phrase 0;
  - the marquee loop is neutralised by the existing global reduced-motion CSS;
  - the scroll-highlight section renders all words in full ink with no GSAP setup;
  - demo cards show their completed state and stay there;
  - Lottie renders a static frame; no WebGL canvas is created.
- The project uses its own `showcase/usePrefersReducedMotion.ts` hook (and direct `matchMedia` inside effect-only components) because Motion’s built-in `useReducedMotion()` returned inconsistent values under Playwright’s emulated reduced motion in this setup.
- The animated hero copy is `aria-hidden` with an `sr-only` equivalent; decorative canvases, Lottie, icons and ornaments are `aria-hidden`.
- Carousel arrows have localized `aria-label`s (Hindi on `/`, English on `/en`); the live status is `aria-live="polite"`; cards announce `1 / 6: title` (or `Card 1 / 6: title`).
- Sample-data chips (“नमूना” / “Sample”) stay on every demo card; the copy says these are not real cases.

---

## 5. Performance notes

- Motion, GSAP and the Lottie player are loaded by client components only; the home page itself stays statically prerendered.
- Three.js is behind a dynamic `import()` and only runs on ≥1280px desktop after idle.
- Lottie JSON is local (`showcase/voice-pulse.json`); no CDN or third-party script is requested. The only third-party scripts remain consent-gated GA4 and optional Turnstile.
- `HeroTiles` pauses rendering off-screen and when the tab is hidden, caps DPR, and disposes geometry/material/renderer on unmount.
- No CSP change was needed: Motion/GSAP/Three/Lottie are bundled into self-hosted chunks and use inline styles that the existing `style-src 'self' 'unsafe-inline'` already allows. There is no `eval` and no new origin.
- Images are still limited to the existing small brand assets; the showcase uses CSS, SVG and canvas only.

---

## 6. Extending the showcase

- Add a feature card by editing `CARDS` in `FeatureCarousel.tsx`; the layout is percentage-based (`86% / 47% / 31.7%`) and pages/dots recalc through `ResizeObserver`.
- Add a hero phrase in `HeroTicker.tsx` (`PHRASES`); keep them illustrative and clearly not testimonials.
- Tune the marquee speed with `--animate-marquee` in the `@theme` block of `globals.css`.
- Adjust scroll-highlight pacing via `start`, `end`, `scrub` and `stagger` in `ScrollHighlight.tsx`. Keep the server-rendered text fully legible before hydration.
- Add Tailwind classes only inside `src/components/showcase/` (or extend `@source`). For everything else, keep using the legacy classes in `globals.css` so tokens and RTL-free Hindi typography stay consistent.
- If a Figma/Framer handoff arrives later, map its tokens onto the variables in `globals.css` first; don’t introduce a second colour system.

---

## 7. Bilingual layout (Hindi + English)

- **Routes:** Hindi stays at the original paths (`/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case`); English lives at `/en`, `/en/kaise-kam-karta-hai`, `/en/suraksha`, `/en/madad`, `/en/privacy`, `/en/case`. `/en*` keeps the same “warm paper case file” identity, type scale and section rhythm — only the copy changes, so no separate English design system or font is introduced (Tiro’s Latin subset and Mukta Latin render the English headings and body text). `/case` and `/en/case` use the same `(app)`-style shell (app-variant header + footer) and the same components; only `lang` differs.
- **Header toggle:** a `<Link class="lang-switch" data-lang-switch>` in the header actions, built for every `variant="site"` page **and** for the case app (`variant="app"`). It is labelled with the **other** language written in that language (`English` on Hindi pages, `हिंदी` on English pages) and carries `lang`/`hrefLang` of the target plus an `aria-label` in the current page language that includes both the visible long and compact labels (“EN English — अंग्रेज़ी में देखिए” / “हिं हिंदी में देखिए”) so voice-control users can say what they see at any width. On wide desktops (≥1200px) the full word is shown; below that it compacts to `EN` / `हिं`. Under 420px the header also hides the text-size percentage and tightens gaps so the logo, toggle, text-size button, CTA/Help and menu button still fit on one 360px row. The app header carries Brand (linking to the localized home), language toggle, text-size control and a localized “मदद” / “Help” link (→ `/madad` or `/en/madad`). There is one toggle per page, in the sticky header; the footer has no second toggle.
- **Copy source — public site:** each bilingual page body lives in `src/components/pages/*Content.tsx` and receives `lang`. Shared chrome (`SiteHeader`, `SiteFooterContent`, `CookieNotice`, `CookiePreferencesButton`, `SkipLink`, `NotFoundContent`, `Brand` / `BrandMark`) reads the language from `usePagePathname()` (a thin wrapper around `usePathname()`; it can be deferred on the global 404 page) / its `href` / `lang` prop. Showcase pieces accept `lang` / `paperLang` with a `"hi"` default so the Hindi home page output is unchanged; `ScrollHighlight` is keyed by language so GSAP re-initialises on the English scroll statement.
- **Copy source — case app:** `CaseApp` and every step (`StartStep`, `DocumentStep`, `FactsStep`, `ApplicationStep`, `SubmitStep`, `TrackStep`, `PrintSheet`, `CaseStepper`) accept `lang?: Lang` (default `"hi"`). All interface copy lives in `CASE_COPY` (`src/lib/case/copy.ts`) with the original Hindi strings kept byte-for-byte. The stored case stays language-neutral: pension schemes are canonical Hindi keys (`PENSION_TYPES`) whose labels are localized through `pensionTypeLabel(value, lang)`, field metadata via `fieldMeta(key, lang)`, log labels via `logModeLabel` / `logOutcomeLabel`, dates via `formatCaseDate` / `formatCaseDateTime`. Rules (`validateFields`, `validateSubmission`, `validateLog`, `buildTimeline`, `statusSummary`), templates (`buildApplication`, `enclosureSuggestions`, `checklistNote`), `.ics` (`buildReminderIcs`, `downloadReminderIcs`), image-validation errors and the voice/reader hooks (`useVoiceInput`, `useReader`) all take `lang` and default to Hindi. Sample data has matching English exports (`SAMPLE_TRANSCRIPT_EN`, `SAMPLE_FIELDS_EN`, `SAMPLE_DOC_ROWS_EN`, `SAMPLE_SUGGESTIONS_EN`); English sample fields still store the canonical scheme key. The English application letter is a separate template function (`buildApplicationEn`) with its own subject/addressee/wording and speech script; Hindi letter wording is unchanged.
- **Shared case across languages:** both routes read/write the same `vivus.case.v1` record, so switching language via the toggle keeps the case open at the same step and data (only chrome and labels change). An English sample case created from `?demo=1` stores English sample field values; a previously saved sample opened in the other language keeps its stored values (only labels/letter language change). The toggle is a plain link (full navigation to the other route), so each route hydrates fresh from storage.
- **Toggle semantics:** `alternateLocalePath(pathname)` maps a Hindi path to its `/en` twin and back, including `/case` ↔ `/en/case` and preserving hash fragments through `localePath`. Unknown `/en/...` paths (the English 404) send the toggle to the Hindi home page; `/admin` uses the admin header variant and shows no toggle. `localePath("en", path)` maps `/case` → `/en/case`; callers append `?demo=1` themselves.
- **AI and voice language:** the case app sends its `lang` to `/api/ai/dictate`, `/api/ai/transcribe`, `/api/ai/speak`, `/api/ai/structure` and `/api/ai/document` (Sarvam `language_code` `en-IN` for English, `hi-IN` for Hindi), and Sahayak sends `lang` to `/api/ai/ask`; the translate panel sends a fixed `hi-IN` / `en-IN` target (opposite of the page language) and reads the result aloud in that language. The browser Web Speech API uses `en-IN` vs `hi-IN`; `useReader` prefers an `en*` voice for English. AI/contact endpoints still return Hindi-only error strings on the wire; the English UI ignores raw server error text and uses its own localized messages. Bulbul uses a default speaker per language (`aparna_hi_customer` for Hindi, `simran_en_customer` for English); `SARVAM_TTS_SPEAKER` overrides both.
- **Accessibility:** two root layouts (`src/app/(hi)/layout.tsx`, `src/app/(en)/layout.tsx`) render `<html lang="hi">` and `<html lang="en">` directly in the server HTML; `HtmlLang` still keeps `document.documentElement.lang` in sync after client-side navigation within a group; each content wrapper, header, footer, cookie notice and the `/en/case` page wrapper also carries a `lang` attribute server-side. `BrandMark` takes a localized `aria-label` via `lang` (passed by `Brand` from its `href`, and by `PrintSheet`). The global 404 (`src/app/global-not-found.tsx`) is Hindi in the server HTML; for an `/en/...` miss `DeferredPathname`/`usePagePathname` resolves the path after mount and switches the chrome, `lang`, heading and tab title to English. Controls whose visible text changes with CSS (language toggle, text-size button) include the visible text in their `aria-label` (WCAG 2.5.3), and the scroll-highlight resting state stays at 65 % ink (≈4.9:1). An axe-core scan (`wcag2a`/`wcag2aa`/`wcag21aa`/`best-practice` defaults) reports **0 violations** on all 15 pages (13 routes + Hindi/English 404) at 1366px and 390px (reduced motion). Note for tests: Next 16 keeps the previous route’s tree in the DOM hidden (`display:none`) after a client-side `<Link>` navigation for instant back navigation — E2E assertions after a link click should scope to `:visible` elements (or the current page) to avoid matching the hidden tree.
- **SEO:** `pageMetadata` emits `hreflang` alternates only when both language routes exist (`hi-IN`, `en-IN`, `x-default` → Hindi), sets `og:locale` to `hi_IN` / `en_IN`, and `sitemap.ts` lists both versions with the same alternates (12 URLs: `/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case` and their `/en` twins; no `/admin`). JSON-LD on the home page, How it works, safety and help pages is generated per language (`inLanguage: hi-IN` / `en-IN`). `/en/case` has its own English title/description, self-canonical, `hreflang` pair and `og:locale`, and is statically prerendered like `/case`.
- **Root layouts:** `src/app/(hi)/layout.tsx` and `src/app/(en)/layout.tsx` are separate root layouts sharing `RootDocument`/`rootMetadata` (`src/components/site/RootDocument.tsx`). Both groups render statically (`○` in the build output). Navigating across groups (e.g. the language toggle) is a full page load; `next.config.ts` enables `experimental.globalNotFound` so unmatched URLs get `src/app/global-not-found.tsx` instead of `/_not-found`.

---

## 8. Optional Sarvam AI panels

The AI UI is designed to feel like an optional helper inside the same “warm paper case file” system, never a separate product. All new styles are appended in `src/app/globals.css` before the `REDUCED MOTION` block and reuse the existing colour/radius/typography tokens.

| Panel | Where | Classes / hooks | Notes |
| --- | --- | --- | --- |
| Sahayak grounded Q&A | `/madad`, `/en/madad` between helplines and FAQ (`#sahayak`) | `.sahayak-card`, `.sahayak-form`, `#sahayak-question`, `.sahayak-chips .chip-btn`, `.sahayak-answer` (+ `--none`), `.sahayak-sources`, `.sahayak-source-link`, `.sahayak-disclaimer`; root carries `data-sahayak="on" | "off"` | Off state is a static card (`.sahayak-card--static`) with links to `#faq` and `#helplines`; on state shows the question box, three FAQ chips, answers with source links and a disclaimer. Two-column layout at ≥720px; fits 360px. |
| AI paper-reading card | Case app → document step, only after a photo is picked and only when `caps.document` | `.doc-ai-card`, `.doc-ai-lead`, `.doc-ai-working`, `.doc-ai-review`, `.doc-ai-row`, `.doc-ai-conf` (+ `.is-low`), `.doc-ai-warn`, `.doc-ai-advisory`, `.doc-ai-actions` | Working state has a spinner + status text; review lists extracted fields with confidence, flags a “deceased” mention, shows the Prism hint as advisory, and offers **fill** / **discard**. |
| Translate panel | Bottom of the document step when `caps.translate` | `.doc-translate`, `.doc-translate-head`, `.doc-translate-textarea`, `.doc-translate-result` | Target language is the opposite of the page language; result shows `(en-IN)` / `(hi-IN)`, listen/stop and clear. |
| Prism mismatch advisory | Facts step, only when a mismatch is detected and `caps.decide` | `.mismatch-advisory[data-confident="true" | "false"]` | Low-confidence answers render as “unclear”, not as a verdict. |
| Voice input disclosure | Start step | `copy.disclosureServer` / `disclosureBrowser` | Tells the visitor whether server (Sarvam) voice or browser voice is in use, before the mic is pressed. |

Under `prefers-reduced-motion: reduce`, spinners (`.spin`) still communicate progress through text (`role="status"`), and no panel adds scroll or transform animation. All AI panels are client components that render nothing AI-specific until `/api/ai/status` resolves; the server HTML for `/madad` and `/en/madad` therefore contains the static card only.

---

## 9. Verification

`tests/e2e/showcase.spec.ts` covers, on a production build:

1. Marquee animation name/state, hover pause, duplicated half hidden from assistive tech; hero ticker advancing; hero art reveal opacity; scroll-highlight words changing from dim to ink across scroll positions.
2. Carousel page count, visible-card range, arrow navigation, dots, disabled states and no overflow.
3. Demo cards: Lottie SVG mounts, each card reaches its final step, off-screen cards stop cycling.
4. Three.js canvas mounts with `pointer-events: none` on wide desktops (skipped with a clear message if WebGL is unavailable) and hero CTA click still works.
5. 360px phone: no horizontal overflow in hero, carousel, demos or highlight; arrows reach the last card; no canvas.
6. Reduced motion: static reveals, ticker held, marquee stopped, highlight fully inked, demos in final state, no canvas, no console errors.

Manual QA screenshots were also taken at 1440, 1280, 1024, 390 and 360 px and under reduced motion; `npm run check`, the full Playwright suite and `npm audit` are green.

`tests/e2e/language.spec.ts` covers the bilingual layer on a production build: toggle navigation and persistence across reloads (Hindi ↔ English), English `<html lang>` in the server HTML and after navigation, English-only main/footer copy on all five English pages (Hindi quotes from approved testimonials excepted), metadata + `hreflang` + `og:locale` + canonical per page, internal links and the case CTA kept under `/en`, English cookie/text-size/contact-form validation, the English 404, 360px pages and menu without overflow with the compact toggle, and reduced-motion behaviour of the English showcase copy.

`tests/e2e/case-language.spec.ts` covers the bilingual case app on a production build: “Start your case” on `/en` → `/en/case` with English chrome and intro; toggle `/en/case` ↔ `/case` with the same saved case (English ↔ Hindi labels/letter, shared `vivus.case.v1`); a complete English sample-case walkthrough with English document paper, facts, validation, application letter, `Suggested · Unverified` checklist, approval-gated print, submission errors, track page, English `.ics` file, conversation log, explicit-only closing, family-slip/wallet print and reload persistence; 360px fit on both case routes with the compact toggle; and no console errors. Hindi `/case` behaviour in `case.spec.ts` and `tests/unit/case-*.test.ts` (Hindi defaults) stays green; unit tests also cover the English parser, letter template, rules/status copy, date formatting and `.ics`.
