# Vivus

**रीकॉर्ड गलत हो सकता है। आप नहीं।**

Vivus is a voice-first Hindi (Haryana) companion for families whose pension has stopped because a Family ID / PPP record wrongly shows them as “deceased”. It listens to the story in the user’s own words, helps prepare a plain-language application letter and a document checklist, prints a family slip, and tracks follow-ups until the pension is actually credited. The whole product is **bilingual — Hindi (default) and English** — with a one-click language toggle on every public page and inside the case app.

> Vivus is **not** a government website or service. It does not submit anything on the user’s behalf and does not promise any official procedure, fee, form or deadline. The exact Haryana process, document list and fees are marked **असत्यापित / कार्यालय में सत्यापन करें** throughout the product.

---

## What works today

| Area | Status |
| --- | --- |
| Bilingual public site (Hindi default at existing routes; English under `/en`): home, how it works, safety & trust, help/contact, privacy, custom 404 | Built |
| Home page motion showcase: 3D hero tiles, blur text swap, scroll-lit words, feature carousel, looping UI demos, capability marquee (all with reduced-motion fallbacks) | Built |
| Bilingual voice-first case app: Hindi at `/case`, English at `/en/case` (same on-device case shared between languages; Web Speech API locally; optional Sarvam STT/TTS/structuring) | Built |
| Optional document-photo check (sample paper or user’s own photo, processed only in the browser) | Built |
| Facts confirmation with source labels per field, mismatch decision, application letter preview / read-aloud | Built |
| Print / save-as-PDF: 2-page A4 application letter + one-page family slip + wallet cards | Built |
| Tracking: submission details, timeline, follow-up date, `.ics` reminder (10:00 IST, 60-min alert), conversation log | Built |
| Closing only on explicit user confirmation that pension is credited | Built |
| Contact form with DB inbox, reference number (`VVS-XXXXXX`), signed timing token + honeypot + optional Turnstile | Built |
| `/admin` dashboard (noindex): email + password + TOTP login, messages, testimonials with consent/truthfulness gating | Built |
| SEO & launch basics: metadata, canonicals, sitemap, robots, JSON-LD, manifest, icons, OG image, consent-gated GA4 | Built |
| Tests | 93 unit tests + 41 Playwright E2E tests, all passing locally |
| Real domain, HTTPS/Cloudflare, GA4 ID, GSC property, support inbox, Turnstile keys, Sarvam key | **Not provided** — config hooks are ready; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) |

The case lives entirely in the visitor’s browser (`localStorage`, key `vivus.case.v1`). No account is needed and no case data is sent to the server. AI features are optional: with no `SARVAM_API_KEY`, voice input falls back to the browser’s Web Speech API (where available) and a local Hindi parser, and read-aloud falls back to the browser’s speech synthesis.

### Language: Hindi + English

- **Hindi is the default** at the existing routes: `/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case` and the custom 404. The original Hindi URLs and copy are unchanged.
- **English** lives at `/en`, `/en/kaise-kam-karta-hai`, `/en/suraksha`, `/en/madad`, `/en/privacy`, `/en/case` (plus an English 404). Every public page and the case app have a language toggle (`[data-lang-switch]`) in the header — a plain link to the same page in the other language. Because the language is part of the URL, it works without client-side language state, survives reloads and can be bookmarked or shared. On phones (< 420px) the toggle compacts to `EN` / `हिं`.
- **English CTAs stay English:** “Start your case” on English pages opens `/en/case`; the header, “Help” link, brand link, safety link and footer inside the English case app all stay under `/en`. `/case` still opens the Hindi app, and `/admin` stays Hindi-only.
- **Translated:** navigation, mobile menu, footer, cookie notice, skip link, larger-text labels, the home page (including the showcase: ticker phrases, marquee, carousel, sample demos, scroll statement), how it works, safety & trust, help & contact (helplines, FAQ, contact form labels/topics/client-side validation), privacy policy, 404/error copy, page titles and descriptions, `og:locale`, JSON-LD and `hreflang` alternates (`hi-IN`, `en-IN`, `x-default` → Hindi). The sitemap lists both language versions (12 URLs) with alternates.
- **The case app is bilingual too:** at `/en/case` the interface, validation messages, sample case, voice/read-aloud language (`en-IN`), dates, the generated application letter (including its read-aloud script), the printable A4 letter/guide, family slip, wallet cards and the `.ics` reminder file are all English. The stored case (`vivus.case.v1`) is language-neutral and shared: a case started in one language opens in the other with its data intact, and pension schemes are stored as canonical keys with labels localized at display time. The `.ics` filenames and 10:00 IST / 60-minute-alert schedule are identical in both languages.
- **Not translated (by design):** `/admin` remains Hindi-only. Server API responses (for example `/api/contact` validation errors, and the AI endpoints’ error strings) are Hindi-only on the wire; the English contact form and case app map error codes locally to English in the browser and never show raw server error text. Voice clips are sent to Sarvam with `language_code: "en-IN"` when the English case app uses server STT/TTS. Approved testimonials are shown exactly as the person wrote them (so a Hindi quote can appear on the English home page), and the OG image artwork is Hindi.
- **How it works:** there is no i18n library or client language provider. `src/lib/i18n.ts` holds `Lang = "hi" | "en"`, `langFromPathname`, `localePath(lang, path)` and `alternateLocalePath`. Each route is a thin wrapper around a bilingual content component in `src/components/pages/` (for example `<HomeContent lang="en" />`) or the case app (`<CaseApp lang="en" />`); shared chrome derives the language from `usePathname()`. Case copy lives in `src/lib/case/copy.ts` (`CASE_COPY[lang]`), with Hindi strings kept byte-for-byte as the original. No new `localStorage` key is used.
- **`<html lang>` caveat:** the root layout renders `<html lang="hi">` so that the Hindi home page stays statically prerendered. On `/en` routes the page content is wrapped in `lang="en"` server-side and `<HtmlLang />` sets `document.documentElement.lang` to `en` after hydration; the tab title for the English 404 is likewise set client-side.

---

## Tech stack

- **Next.js 16.5.3** (App Router, Cache Components), React 19.3.1, TypeScript 5
- Custom “warm paper case file” design system in `src/app/globals.css`; **Tailwind CSS v4** utilities (no preflight, scoped to `src/components/showcase/`) for the new homepage showcase
- **Motion** (`motion/react`) for blur reveals and the hero text swap, **GSAP + ScrollTrigger** for scroll-linked word highlighting
- **Three.js** for the floating 3D tiles around the headline (wide desktops ≥1280px only) and **Lottie** (`lottie-web` light build with a locally bundled JSON) for the voice waveform
- `lucide-react` icons, `zod` validation
- Self-hosted fonts via `@fontsource` (Tiro Devanagari Hindi for display, Mukta for UI)
- **SQLite** through Node’s built-in `node:sqlite` — no external database or account service
- **Tests:** Vitest (unit), Playwright (E2E, uses the locally installed Google Chrome channel)

### Home page design & motion

| Where | What happens | How |
| --- | --- | --- |
| Hero background | Floating 3D tiles, rings, coins and dots around the headline | Three.js, lazy-loaded after idle, ≥1280px only, paused off-screen, WebGL fallback |
| Hero under the H1 | Rotating phrases about a stopped pension swap with a blur | Motion (`BlurSwap`, `HeroTicker`); illustrative phrases, not testimonials |
| Hero art, ledger card, print sheet | Blurry → sharp and risen into place on first view | Motion (`BlurReveal`); `<noscript>` CSS keeps them visible without JS |
| After hero | Capability marquee strip | CSS `@keyframes`, pauses on hover; describes real features, not partner logos |
| After four steps | Words darken one by one as the section scrolls through | GSAP ScrollTrigger scrubbed stagger |
| `#jhalak` section | Six feature cards sliding sideways with arrows, dots and live status; three looping sample UI demos (voice via Lottie, fact correction, approval gate) | Tailwind utilities + CSS scroll-snap; Motion + Lottie; loops only while visible |

All motion respects `prefers-reduced-motion: reduce` (static reveals, first phrase only, no scroll scrub, demos in their completed state, no WebGL canvas, stopped marquee) and never blocks the page: the home page stays statically prerendered. Details, tokens and extension notes are in [docs/DESIGN.md](docs/DESIGN.md).

---

## Quick start

Requirements: **Node.js 22.5+** (developed and tested on Node 26; needed for `node:sqlite`), npm.

```bash
cd vivus
npm install
cp .env.example .env.local   # optional for local dev; defaults work
npm run dev
```

Open <http://localhost:3000>. To try the case app with fictional sample data, open <http://localhost:3000/case?demo=1> (Hindi) or <http://localhost:3000/en/case?demo=1> (English), or press “नमूना केस भरकर देखिए” / “Try a sample case” on the first step.

### Scripts

| Command | What it does |
| --- | --- |
| `npm run dev` | Start the dev server |
| `npm run build` | Production build |
| `npm run start` | Serve the production build (`npm run start -- -p 3000`) |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm test` | Unit tests (Vitest) |
| `npm run test:e2e` | Production build + Playwright E2E suite |
| `npm run test:e2e:only` | Playwright only, against an existing build |
| `npm run admin:create` | Create an admin account (email + password + TOTP) in the configured SQLite DB |
| `npm run check` | lint → typecheck → unit tests → production build |

To regenerate brand images (`public/og-image.png`, favicons, app icons):

```bash
node scripts/generate-assets.mjs
```

The script uses Playwright with `channel: "chrome"`; edit the channel if you use a different Chromium.

---

## Environment variables

Copy `.env.example` to `.env.local` (or set these in your host). Only `NEXT_PUBLIC_*` values reach the browser. Everything except `NEXT_PUBLIC_SITE_URL` and `APP_SECRET` is optional.

| Variable | Purpose |
| --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Public origin, no trailing slash. Used for canonicals, sitemap, robots, Open Graph. **Build-time** value for static pages. |
| `APP_SECRET` | 32+ random bytes (`openssl rand -hex 32`). Signs short-lived contact-form tokens. If unset, an ephemeral per-process secret is used (fine locally; set it in production). |
| `VIVUS_DB_PATH` | SQLite file path. Default `./data/vivus.db`. Use a persistent volume in production. |
| `TRUST_PROXY_HEADERS` | Set to `1` **only** behind a trusted proxy that overwrites `CF-Connecting-IP` / `X-Forwarded-For`. Without it (or Vercel), rate limits share a single `"shared"` bucket. |
| `NEXT_PUBLIC_GA_ID` | GA4 measurement ID. Analytics loads **only** after the visitor chooses “allow analytics”, and is disabled again on revocation. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional Search Console HTML-tag token (DNS verification is preferable). |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile for the contact form. Server-side verification activates only when the secret is set (and is skipped entirely when both are empty — token, honeypot and rate limits still apply). |
| `TURNSTILE_EXPECTED_HOSTNAME` | Optional hostname check for Turnstile `siteverify`. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | A real, monitored inbox. Rendered only when set; otherwise the UI shows the contact form + official helplines only. |
| `SARVAM_API_KEY` | Optional Sarvam AI key for server-side STT (`saaras:v4`), TTS (`bulbul:v4-flash`) and story structuring (`sarvam-105b`). Never exposed to the browser. |
| `SARVAM_TTS_SPEAKER`, `SARVAM_API_BASE` | Optional TTS speaker override and base URL (fixed to `https://api.sarvam.ai`; override only for a trusted proxy). |
| `VIVUS_ADMIN_PASSWORD` | Only read by `scripts/create-admin.ts` for non-interactive account creation. |

---

## Admin account

There are **no default credentials** and no seeded admin. Create the first account with the CLI; it validates password strength (12+ chars, 3 of 4 character classes), hashes it with `scrypt`, generates a TOTP secret, prints an `otpauth://` URI for your authenticator app, and stores the account in the SQLite database:

```bash
npm run admin:create -- --email you@example.org
# prompts for the password interactively (masked)
# or non-interactive:
VIVUS_ADMIN_PASSWORD='a-long-unique-passphrase' npm run admin:create -- --email you@example.org
```

Log in at `/admin` with email + password + 6-digit authenticator code. Sessions are opaque random tokens stored only as SHA-256 hashes in SQLite, delivered in a `HttpOnly`, `Secure` (in production), `SameSite=Strict` cookie with an 8-hour lifetime. The CSRF token is kept only in the page’s memory and sent as `x-vivus-csrf` on mutations. Logging out deletes the session server-side.

> The admin dashboard is for contact messages and testimonials only. It cannot see or edit any visitor’s case.

### Testimonials policy

The home page **never invents reviews**. Until the admin explicitly records a testimonial with both a consent attestation and a truthfulness attestation (and marks it approved), the home page shows a plain “पहला पायलट अभी चल रहा है” section. The database and API refuse to publish a testimonial unless both attestations were given at creation time.

---

## Case rules (what the code enforces)

- **No invented government facts.** Rules and templates know only what is in `src/lib/case/*`. Anything about fees, extra copies, exact forms or timelines is shown as a suggestion and marked unverified. Out of scope: automatic portal submission, Aadhaar verification, legal advice, payments.
- **User approves everything.** Printing and moving past the application step are disabled until the user ticks that they read/heard the letter, then confirms. Facts are shown with their source (“आपने बताया”, “काग़ज़ से”, “आपने बदला”).
- **Stage can only move forward:** `draft → submitted → record_fixed → closed`. A conversation log can move `submitted → record_fixed`, never to `closed`. Closing requires the explicit “पेंशन मेरे खाते में आ गई है” checkbox and confirmation button on the tracking step, and records a `pension_credited` log entry.
- **Sample vs real never mixes.** Sample data (`?demo=1` or “नमूना केस भरकर देखिए”) is always watermarked. A saved real case is never overwritten by `?demo=1`. Typing a new story into a sample case turns it into a real case. Sample data never silently enters a real application.
- **Photos stay on the device.** The document photo is validated (MIME + magic bytes + 8 MB max) and re-drawn on a canvas (stripping EXIF/GPS) into a JPEG data URL in `localStorage`. It is never uploaded. Text is not auto-extracted from photos; the user compares and fills values themselves.
- **Reminders:** `.ics` at 10:00 IST on the follow-up date with a 60-minute alert. Generated in the browser.
- **Limits:** case text and notes are length-capped; the tracker works without any network or AI key.

---

## AI layer (optional)

| Endpoint | Purpose | Rate limit |
| --- | --- | --- |
| `GET /api/ai/status` | Tells the client which capabilities are configured (`stt`, `tts`, `structure`) | none |
| `POST /api/ai/transcribe` | Audio → transcript via Sarvam `saaras:v4` (`language_code` `hi-IN` by default, `en-IN` when `lang: "en"`) | 12 / 10 min / IP |
| `POST /api/ai/speak` | Text → speech via Sarvam `bulbul:v4-flash` (accepts optional `lang: "hi" \| "en"`) | 40 / 10 min / IP |
| `POST /api/ai/structure` | Story → structured fields via `sarvam-105b` with a JSON schema (English prompt when `lang: "en"`; pension schemes still stored as canonical Hindi keys) | 20 / 10 min / IP |

Audio is checked for allowed type and magic bytes and is not stored. The AI only listens, reads and structures; the rules engine decides steps and the templates write the wording. Server-side keys never reach the client. Without keys, all AI endpoints report unavailable and the app degrades gracefully (browser speech recognition/synthesis and the local parser).

---

## Testing

```bash
npm test                  # 93 unit tests, ~0.5s
npm run test:e2e          # builds, then runs 41 Playwright tests (~60s)
npm run check             # lint + typecheck + unit tests + build
```

- **Unit tests** (`tests/unit/`) cover the Hindi and English parser, validation and stage rules, application templates, `.ics` generation, formatting helpers, crypto/token/TOTP/password primitives, upload magic-byte checks, same-origin guard, JSON body limits, rate limiting, contact/testimonial/admin database logic, and the path-based language helpers (`i18n.test.ts`: locale detection, path localization including `/case` ↔ `/en/case` with hash fragments, language-toggle targets).
- **E2E tests** (`tests/e2e/`) run against a production server on port `3100` with a throwaway SQLite DB in `tests/e2e/.tmp/` (recreated by `globalSetup`; a throwaway admin account is seeded by `scripts/e2e-prepare.ts`). They use the local Google Chrome channel (`channel: "chrome"` in `playwright.config.ts`).
- E2E covers: public pages on 360–390 px phones without horizontal overflow; mobile menu behaviour (this caught a real CSS bug where `backdrop-filter` on the sticky header trapped the fixed menu); cookie notice + text-size persistence; 404; metadata/canonicals/sitemap/robots/manifest/icons/OG image; security headers and cross-origin rejection; the full sample case flow including print gating, `.ics` download and explicit-only closing; a typed real story that persists and is not overwritten by `?demo=1`; on-device photo validation/re-encoding; the contact form; and the admin login, message status/CSRF, testimonial attestation gating and logout.
- `tests/e2e/language.spec.ts` covers the bilingual site: Hindi → English → Hindi toggling on home/How it works with language kept across navigation and reload; every English public page has English main/footer copy (approved testimonials excepted), English metadata, self-canonical, `hreflang` pair (`hi-IN`, `en-IN`, `x-default`), `og:locale=en_IN`, internal links and the case CTA kept under `/en` and no console errors; English cookie notice, larger-text control and contact-form validation (no message is sent); English 404; 360px English pages and menu without horizontal overflow with the compact toggle; and reduced motion on `/en`.
- `tests/e2e/case-language.spec.ts` covers the bilingual case app: “Start your case” on `/en` opens English `/en/case` with English chrome; the language toggle moves to `/case` and back with the same saved case (English UI ↔ Hindi UI); a full English sample-case walkthrough (document → facts → application → English letter and `Suggested · Unverified` checklist → approval-gated print → submission validation → track → English `.ics` → conversation log → explicit close → family-slip print → reload persistence); 360px fit on both `/case` and `/en/case` with the compact toggle; and no console errors. The Hindi `/case` flow in `case.spec.ts` is unchanged.
- `tests/e2e/showcase.spec.ts` additionally covers the home motion showcase: marquee animation and hover pause, hero ticker advancing, blur reveal reaching full opacity, scroll-highlight words dimming and darkening with scroll position, carousel arrows/dots/status/disabled states, demo cards reaching each final step with the Lottie SVG mounted and pausing off-screen, the Three.js canvas mounting behind the hero without blocking clicks (gracefully skipped if WebGL is unavailable), 360px layout, and the full reduced-motion fallback set. The scroll-highlight checks look at the first and quarter words because GSAP leaves the trailing words unstyled until the playhead reaches them.

> E2E rate limits use a shared bucket because the test server does not trust proxy headers. Keep an eye on the contact POST count (limit 5/hour) if you add more tests to the same run; global setup resets the DB between runs.

---

## Project structure

```
src/
  app/
    (site)/            Public Hindi pages (default): /, /kaise-kam-karta-hai, /suraksha, /madad, /privacy
      en/              English pages: /en, /en/kaise-kam-karta-hai, /en/suraksha, /en/madad, /en/privacy
    case/              /case — Hindi case app shell (Hindi-only route wrapper)
    en/case/           /en/case — English case app shell (same components, lang="en")
    admin/             /admin — noindex dashboard shell (Hindi-only)
    api/               Route handlers: contact, testimonials, ai, admin
    not-found.tsx, error.tsx, robots.ts, sitemap.ts, layout.tsx
  components/
    pages/             Bilingual page bodies: HomeContent, HowItWorksContent, SafetyContent,
                       HelpContent, PrivacyContent (each takes lang: "hi" | "en")
    site/              Header (with language toggle), footer, brand, HtmlLang, skip link,
                       cookie notice, analytics, JSON-LD, FAQ, NotFoundContent, PageHero
    home/              Hero art, testimonials section
    showcase/          Motion showcase: HeroTiles (Three.js), BlurSwap/HeroTicker (Motion),
                       Reveal, ScrollHighlight (GSAP), ShowcaseMarquee, FeatureCarousel,
                       LiveDemoCards, VoiceLottie + voice-pulse.json (Lottie), usePrefersReducedMotion
    contact/           ContactForm (token, honeypot, optional Turnstile)
    case/              CaseApp, steps, PrintSheet, hooks (useVoice, useReader), stepper
    admin/             AdminApp
  lib/
    case/              types, sample, parser, rules, template, format, ics, image, storage,
                       copy.ts (CASE_COPY: all hi/en case-app strings)
    security/          crypto, passwords, totp, http, errors, rate-limit, files, turnstile
    ai/sarvam.ts       Optional Sarvam client (server-only)
    db.ts, admin.ts, contact.ts, contact-shared.ts, testimonials.ts, site.ts, faq.ts,
    i18n.ts            Path-based Hindi/English helpers (Lang, localePath, alternateLocalePath)
scripts/
  create-admin.ts      Admin provisioning CLI
  generate-assets.mjs  OG image / icons generator
  e2e-prepare.ts       Throwaway E2E database seeder
tests/
  unit/                Vitest
  e2e/                 Playwright
docs/
  DEPLOYMENT.md        Production setup, Cloudflare, GA4, GSC, backups
  SECURITY.md          Threat model and 20-point security checklist
  CHECKLIST.md         Launch + security checklist with honest status
  DESIGN.md            Design tokens, homepage motion map, reduced-motion and performance notes
```

---

## Local-first case data (browser storage keys)

| Key | Contents |
| --- | --- |
| `vivus.case.v1` | The single case on this device: fields, sources, submission, logs, follow-up date. No auth tokens. |
| `vivus.cookieConsent.v1` | `essential` or `accepted` — your cookie choice. |
| `vivus.textSize` | `100`, `115` or `130` — chosen text size. |

Clearing the case from the tracking step (“नया केस शुरू कीजिए” → delete) removes `vivus.case.v1`.

The website language is **not** stored in `localStorage`: it is part of the URL (`/en/...` for English, original paths for Hindi), so there is no extra key and no language flash on load.

The website language changes how the **public pages and the case app** are written: `/case` (and the application letter, print sheets and reminders it produces) is Hindi, while `/en/case` produces the English equivalents from the same template logic. The stored case is the same in both languages. `/admin` and server API error strings remain Hindi-only on the wire (the English UI maps errors locally).

---

## Honest limitations

- **Not verified against an official source in this build:** exact Haryana correction procedure, forms, fees, document list, escalation chain and timelines. Everything procedural in the UI is labelled as a suggestion to confirm at the office or on the official helplines (`0172-2715090`, `1800-2000-023`; emergency `112`). Have a domain expert or the department confirm the wording before a public launch.
- **No real infrastructure credentials were available in this environment:** no live domain/HTTPS, no Cloudflare zone or Turnstile keys, no GA4 ID, no Search Console property, no production support inbox, no Sarvam key. The code paths and configuration hooks exist and are tested with keys absent; Turnstile and Sarvam calls are only exercised structurally. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **Browser voice input (no Sarvam key):** relies on the Web Speech API, which is not available in every browser; typing is always available as a fallback.
- **Single-instance SQLite:** fine for the pilot. Multi-instance deployments need a shared database and edge rate limiting; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **CSP uses `'unsafe-inline'` for scripts** because Next.js hydration scripts are inline; everything else is restricted and user content is rendered through React. A nonce-based CSP upgrade path is described in [docs/SECURITY.md](docs/SECURITY.md).
- **Motion showcase scope:** the 3D hero tiles load only on screens ≥1280px wide, after first paint, and silently fall back to the plain hero when WebGL is unavailable or reduced motion is preferred. Motion, GSAP, Three.js and Lottie are installed npm packages bundled locally (no CDN); there are no Figma/Framer project files or third-party animation exports in this workspace. No partner logos or testimonials are fabricated — the marquee lists real Vivus capabilities and the hero ticker phrases are labelled as illustrative. See [docs/DESIGN.md](docs/DESIGN.md).
- **Bilingual scope:** English covers the whole public website (header/footer, all five public pages, cookie notice, forms, 404/error copy, metadata and structured data) and the case app at `/en/case` (interface, validation, sample case, voice/read-aloud language, generated application letter, print sheets, family slip, wallet cards and `.ics` reminder). `/admin`, server API message strings, the OG image artwork and user-written testimonials are not translated — see [Language: Hindi + English](#language-hindi--english). The English copy — especially the English application-letter template, AI voice disclosures and English privacy policy — has not been reviewed by a professional translator or a legal reviewer; have a Hindi/English editor and a legal reviewer check it before a public launch. Server TTS speaker selection (`SARVAM_TTS_SPEAKER`) is shared by both languages and defaults to `shubh_enhi_ads`; confirm it reads English naturally when a Sarvam key is configured.
- **No git repository** was initialised in this workspace; treat the directory as the source of truth and put it under version control before deploying.

---

## Documentation

- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — production setup, environment, TLS/Cloudflare, Turnstile, GA4, Search Console, backups, upgrades
- [docs/SECURITY.md](docs/SECURITY.md) — threat model, controls, 20-point checklist mapping, residual risks
- [docs/CHECKLIST.md](docs/CHECKLIST.md) — launch + security checklist with what is verified locally vs. what needs real credentials
- [docs/DESIGN.md](docs/DESIGN.md) — design tokens, homepage motion map, reduced-motion fallbacks, performance and extension notes
