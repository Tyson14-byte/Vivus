# Vivus

**रीकॉर्ड गलत हो सकता है। आप नहीं।**

Vivus is a voice-first Hindi (Haryana) companion for families whose pension has stopped because a Family ID / PPP record wrongly shows them as “deceased”. It listens to the story in the user’s own words, helps prepare a plain-language application letter and a document checklist, prints a family slip, and tracks follow-ups until the pension is actually credited. The whole product is **bilingual — Hindi (default) and English** — with a one-click language toggle on every public page and inside the case app. Every AI feature is **optional and opt-in**: it is wired to the Sarvam AI suite and degrades cleanly to local browser features when no `SARVAM_API_KEY` is configured (see [docs/SARVAM.md](docs/SARVAM.md)).

> Vivus is **not** a government website or service. It does not submit anything on the user’s behalf and does not promise any official procedure, fee, form or deadline. The exact Haryana process, document list and fees are marked **असत्यापित / कार्यालय में सत्यापन करें** throughout the product.

**Live pilots (free tier, ephemeral SQLite — contact inbox and `/admin` accounts do not persist):**
- Vercel — <https://vivus-psi.vercel.app>
- Render — <https://vivus-tqpy.onrender.com> (free plan spins down after ~15 min idle; first visit can be slow)

Deployment details, environment variables, caveats and live smoke results: [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) §12.

---

## What works today

| Area | Status |
| --- | --- |
| Bilingual public site (Hindi default at existing routes; English under `/en`): home, how it works, safety & trust, help/contact, privacy, custom 404 | Built |
| Home page motion showcase: 3D hero tiles, blur text swap, scroll-lit words, feature carousel, looping UI demos, capability marquee (all with reduced-motion fallbacks) | Built |
| Bilingual voice-first case app: Hindi at `/case`, English at `/en/case` (same on-device case shared between languages; Web Speech API, local parser and browser speech synthesis when no AI key is set) | Built |
| Optional document-photo check (sample paper or user’s own photo; resized and stripped of EXIF/GPS only in the browser) | Built |
| Optional Sarvam AI features (key required): Dictate v1 + Saaras v4 voice input, Bulbul v4 Flash read-aloud with a speaker per language, Sarvam 105B story structuring, Document AI paper reading + Prism hint, Prism “dead in record” mismatch hint, Mayura / Sarvam Translate for a pasted paper or letter, and Sahayak — grounded Q&A that answers only from Vivus’s own published pages | **Built and live-smoke-tested** with a real key on 27 Dec 2026 (browser walkthrough included) — see [docs/SARVAM.md](docs/SARVAM.md) for exactly what was verified |
| Sarvam Voice Agent tool webhook (`/api/voice/tool`, secret-gated) with reviewed Hindi/English agent prompts, tools and knowledge base in `sarvam/voice-agents/` | Built; no live agent deployed (operator setup in the Sarvam dashboard) |
| Content Studio promotion playbook (`sarvam/content-studio/`) and Cowork back-office playbook (`sarvam/cowork/`) | Operator artefacts only — no API exists to integrate |
| Dubbing helper script (`npm run dub:shorts`, operator-only, cost-confirmed) | Built; no live run without a key |
| Facts confirmation with source labels per field, mismatch decision, application letter preview / read-aloud | Built |
| Print / save-as-PDF: 2-page A4 application letter + one-page family slip + wallet cards | Built |
| Tracking: submission details, timeline, follow-up date, `.ics` reminder (10:00 IST, 60-min alert), conversation log | Built |
| Closing only on explicit user confirmation that pension is credited | Built |
| Contact form with DB inbox, reference number (`VVS-XXXXXX`), signed timing token + honeypot + optional Turnstile | Built |
| `/admin` dashboard (noindex): email + password + TOTP login, messages, testimonials with consent/truthfulness gating | Built |
| SEO & launch basics: metadata, canonicals, sitemap, robots, JSON-LD, manifest, icons, OG image, consent-gated GA4 | Built |
| Managed hosting (Vercel + Render), live with the real Sarvam key | **Live and smoke-tested on 28 Dec 2026** (latest deploy `cef04e5`) — HTTPS, security headers, server-rendered `lang`, sitemap/robots/canonicals, all AI capabilities on, live story structuring and grounded Sahayak answer, zero console errors on `/admin` and audit pages, axe-core 0 violations; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) §12 |
| Tests | 193 unit tests + 51 Playwright E2E tests, all passing locally (E2E runs key-less; live Sarvam calls were verified separately — see [docs/SARVAM.md](docs/SARVAM.md) §7) |
| Custom domain/Cloudflare, GA4 ID, GSC property, support inbox, Turnstile keys | **Not provided** — config hooks are ready; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md). A Sarvam key **was** provided for live smoke tests on 27 Dec 2026 (localhost) and 28 Dec 2026 (Vercel + Render) |

The case lives in the visitor’s browser (`localStorage`, key `vivus.case.v1`); no account is needed and no case data is stored on Vivus’s server. AI features are optional: with no `SARVAM_API_KEY`, `/api/ai/status` reports every capability as `false`, the AI routes answer `503 AI_NOT_CONFIGURED`, the Help page shows a static Sahayak card, the document step shows no AI card or translate panel, voice input falls back to the browser’s Web Speech API (where available) and a local parser, and read-aloud falls back to the browser’s speech synthesis. When a Sarvam key is set, AI never acts on its own: every call is started by a button press, nothing is submitted or saved by the AI, and every AI answer is labelled as advisory.

### Language: Hindi + English

- **Hindi is the default** at the existing routes: `/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case` and the custom 404. The original Hindi URLs and copy are unchanged.
- **English** lives at `/en`, `/en/kaise-kam-karta-hai`, `/en/suraksha`, `/en/madad`, `/en/privacy`, `/en/case` (plus an English 404). Every public page and the case app have a language toggle (`[data-lang-switch]`) in the header — a plain link to the same page in the other language. Because the language is part of the URL, it works without client-side language state, survives reloads and can be bookmarked or shared. On phones (< 420px) the toggle compacts to `EN` / `हिं`.
- **English CTAs stay English:** “Start your case” on English pages opens `/en/case`; the header, “Help” link, brand link, safety link and footer inside the English case app all stay under `/en`. `/case` still opens the Hindi app, and `/admin` stays Hindi-only.
- **Translated:** navigation, mobile menu, footer, cookie notice, skip link, larger-text labels, the home page (including the showcase: ticker phrases, marquee, carousel, sample demos, scroll statement), how it works, safety & trust, help & contact (helplines, FAQ, contact form labels/topics/client-side validation), privacy policy, 404/error copy, page titles and descriptions, `og:locale`, JSON-LD and `hreflang` alternates (`hi-IN`, `en-IN`, `x-default` → Hindi). The sitemap lists both language versions (12 URLs) with alternates.
- **The case app is bilingual too:** at `/en/case` the interface, validation messages, sample case, voice/read-aloud language (`en-IN`), dates, the generated application letter (including its read-aloud script), the printable A4 letter/guide, family slip, wallet cards and the `.ics` reminder file are all English. The stored case (`vivus.case.v1`) is language-neutral and shared: a case started in one language opens in the other with its data intact, and pension schemes are stored as canonical keys with labels localized at display time. The `.ics` filenames and 10:00 IST / 60-minute-alert schedule are identical in both languages.
- **Not translated (by design):** `/admin` remains Hindi-only. Server API responses (for example `/api/contact` validation errors, and the AI endpoints’ error strings) are Hindi-only on the wire; the English contact form and case app map error codes locally to English in the browser and never show raw server error text. Voice clips are sent to Sarvam with `language_code: "en-IN"` when the English case app uses server STT/TTS. Approved testimonials are shown exactly as the person wrote them (so a Hindi quote can appear on the English home page), and the OG image artwork is Hindi.
- **How it works:** there is no i18n library or client language provider. `src/lib/i18n.ts` holds `Lang = "hi" | "en"`, `langFromPathname`, `localePath(lang, path)` and `alternateLocalePath`. Each route is a thin wrapper around a bilingual content component in `src/components/pages/` (for example `<HomeContent lang="en" />`) or the case app (`<CaseApp lang="en" />`); shared chrome derives the language from `usePathname()`. Case copy lives in `src/lib/case/copy.ts` (`CASE_COPY[lang]`), with Hindi strings kept byte-for-byte as the original. No new `localStorage` key is used.
- **`<html lang>` is server-rendered:** the app uses two root layouts — Hindi under `src/app/(hi)/` (`<html lang="hi">`) and English under `src/app/(en)/` (`<html lang="en">`) — so every Hindi and English page ships the correct `lang` in the server HTML. Unmatched URLs are rendered by `src/app/global-not-found.tsx` (HTTP 404, Hindi server HTML); for an `/en/...` miss the chrome, `lang` and tab title switch to English after hydration because the server does not know the unmatched path. The language toggle is a full page load across the two root layouts.

---

## Tech stack

- **Next.js 16.5.3** (App Router, Cache Components), React 19.3.1, TypeScript 5
- Custom “warm paper case file” design system in `src/app/globals.css`; **Tailwind CSS v4** utilities (no preflight, scoped to `src/components/showcase/`) for the new homepage showcase
- **Motion** (`motion/react`) for blur reveals and the hero text swap, **GSAP + ScrollTrigger** for scroll-linked word highlighting
- **Three.js** for the floating 3D tiles around the headline (wide desktops ≥1280px only) and **Lottie** (`lottie-web` light build with a locally bundled JSON) for the voice waveform
- `lucide-react` icons, `zod` validation
- Self-hosted fonts via `@fontsource` (Tiro Devanagari Hindi for display, Mukta for UI)
- **SQLite** through Node’s built-in `node:sqlite` — no external database or account service
- **Sarvam AI** through the official `sarvamai` SDK (server-only; see [docs/SARVAM.md](docs/SARVAM.md))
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
| `npm run dub:shorts` | Operator-only: send one public short video to Sarvam Dubbing and download the result. Needs `SARVAM_API_KEY` and `--confirm-cost`; not part of the app or the build. See [docs/SARVAM.md](docs/SARVAM.md) |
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
| `NEXT_PUBLIC_SITE_URL` | Public origin, no trailing slash. Used for canonicals, sitemap, robots, Open Graph. **Build-time** value for static pages. If unset, the app falls back to the platform’s own URL (`VERCEL_PROJECT_PRODUCTION_URL` / `VERCEL_URL` on Vercel, `RENDER_EXTERNAL_URL` on Render) and then `http://localhost:3000`. |
| `APP_SECRET` | 32+ random bytes (`openssl rand -hex 32`). Signs short-lived contact-form tokens. If unset, an ephemeral per-process secret is used (fine locally; set it in production). |
| `VIVUS_DB_PATH` | SQLite file path. Default `./data/vivus.db` (and `/tmp/vivus.db` automatically on Vercel, whose bundle filesystem is read-only — ephemeral per instance). Use a persistent disk for the inbox/admin in production. |
| `TRUST_PROXY_HEADERS` | Set to `1` **only** behind a self-hosted trusted proxy that overwrites `CF-Connecting-IP` / `X-Forwarded-For`. Without it (and outside Vercel/Render/non-production), rate limits share a single `"shared"` bucket. On Vercel the app keys on `x-vercel-forwarded-for`; on Render on the right-most `x-forwarded-for` hop; client-supplied `CF-Connecting-IP` is ignored on both. |
| `NEXT_PUBLIC_GA_ID` | GA4 measurement ID. Analytics loads **only** after the visitor chooses “allow analytics”, and is disabled again on revocation. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional Search Console HTML-tag token (DNS verification is preferable). |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Cloudflare Turnstile for the contact form. Server-side verification activates only when the secret is set (and is skipped entirely when both are empty — token, honeypot and rate limits still apply). |
| `TURNSTILE_EXPECTED_HOSTNAME` | Optional hostname check for Turnstile `siteverify`. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | A real, monitored inbox. Rendered only when set; otherwise the UI shows the contact form + official helplines only. |
| `SARVAM_API_KEY` | Optional Sarvam AI key. When set, enables server-side Dictate (`dictate-v1`), Saaras (`saaras:v4`), Bulbul (`bulbul:v4-flash`), Sarvam 105B (`sarvam-105b`), Prism (`sarvam-prism`), Mayura (`mayura:v1`) / Sarvam Translate (`sarvam-translate:v1`), Document AI (`sarvam-vision-v1`) and Token Factory embeddings (`embeddinggemma-2`). Never exposed to the browser. Without it every AI feature is off and the UI shows its local fallback. |
| `SARVAM_TTS_SPEAKER` | Optional Bulbul speaker override (lowercase letters, digits, underscores; 3–64 chars). Empty = per-language defaults `aparna_hi_customer` (Hindi) and `simran_en_customer` (English). |
| `SARVAM_API_BASE` | Optional base URL, default `https://api.sarvam.ai`; override only for a trusted egress proxy. |
| `VOICE_AGENT_TOOL_SECRET` | Optional shared secret (16+ chars) for the Sarvam Voice Agent tool webhook `/api/voice/tool`. Empty = webhook answers `503 VOICE_AGENT_NOT_CONFIGURED`. Also needs `SARVAM_API_KEY` for the grounded FAQ action. |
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
- **Photos stay on the device by default.** The document photo is validated (MIME + magic bytes + 8 MB max) and re-drawn on a canvas (stripping EXIF/GPS) into a JPEG data URL in `localStorage`. It is not uploaded on its own. The only exception is an explicit owner action: when `SARVAM_API_KEY` is set and the user presses **“काग़ज़ AI से पढ़वाइए” / “Read the paper with AI”**, the JPEG is sent once to Sarvam Document AI, Vivus does not store it, and the draft it returns is advisory — it fills the form only when the user presses fill/apply. Without a key the card is not rendered at all, and the user compares and fills values themselves.
- **Reminders:** `.ics` at 10:00 IST on the follow-up date with a 60-minute alert. Generated in the browser.
- **Limits:** case text and notes are length-capped; the tracker works without any network or AI key.

---

## AI layer (optional, Sarvam)

Full model map, environment, cost/`402` handling and verification status: **[docs/SARVAM.md](docs/SARVAM.md)**. All AI is called **server-side only** through the official SDK; **no audio, photo or request text is stored on Vivus’s server**; every AI result is advisory and is shown to the user for approval before it is used. The AI listens, reads, translates and drafts — the rules engine decides the steps and the templates write the legal wording. The AI is never asked to invent a government step, form, fee, officer or deadline.

| Endpoint | Purpose (model) | Rate limit |
| --- | --- | --- |
| `GET /api/ai/status` | Reports which capabilities are configured (`stt`, `tts`, `structure`, `dictate`, `translate`, `document`, `decide`, `embeddings`, `qa`, `voiceAgent`, `provider`) | none |
| `POST /api/ai/dictate` | Audio → clean transcript with Haryana pension vocabulary (Dictate `dictate-v1`, cleanup style `clean`; falls back to the raw transcript if cleanup degrades) | 12 / 10 min / IP |
| `POST /api/ai/transcribe` | Audio → transcript (Saaras `saaras:v4`; fallback when Dictate is off or fails) | 12 / 10 min / IP |
| `POST /api/ai/speak` | Text → speech (Bulbul `bulbul:v4-flash`; speaker per language, or `SARVAM_TTS_SPEAKER`) | 40 / 10 min / IP |
| `POST /api/ai/structure` | Story → structured fields (Sarvam 105B `sarvam-105b` with a strict JSON schema; pension schemes stay canonical Hindi keys; local parser stays the fallback) | 20 / 10 min / IP |
| `POST /api/ai/document` | Upload a JPG/PNG paper photo → Document AI extract job (`sarvam-vision-v1`, server-fixed schema; returns `jobId`, never the image or upstream body) | 8 / 10 min / IP |
| `GET /api/ai/document?jobId=` | Poll the job (`pending`/`running` → `processing`; completed → draft fields + per-field confidence + “deceased” mention flag; failed/rejected → empty extraction) | 150 / 10 min / IP |
| `POST /api/ai/decide` | Fixed questions to Prism (`sarvam-prism`): `{kind:"mismatch"}` 90 %-confidence hint that the story says “alive, wrongly marked dead”; `{kind:"document"}` paper-kind hint. Low confidence → “unclear”, never a guess | 20 / 10 min / IP |
| `POST /api/ai/translate` | Pasted paper/letter text → other language (Mayura `mayura:v1` in ≤900-char chunks; `sarvam-translate:v1` in ≤1800-char chunks needs an explicit source; ≤4 000 chars, >6 chunks → `413`) | 20 / 10 min / IP |
| `POST /api/ai/ask` | Sahayak grounded Q&A: question → embeddings (`embeddinggemma-2`) → top-4 of Vivus’s own FAQ + safety pages → Sarvam 105B answer with `[doc-id]` citations. Below the similarity threshold or `INSUFFICIENT` → no answer, no guessing | 15 / 10 min / IP |
| `POST /api/voice/tool` | Sarvam Voice Agent tool webhook: `checklist`, `helplines`, `how_it_works`, `faq` in Hindi/English. Deterministic local replies from published content; requires `VOICE_AGENT_TOOL_SECRET` (+ `SARVAM_API_KEY` for the grounded `faq` action) | 120 / 10 min / IP |

- **What the user sees when a key is present:** the Start step can use Dictate/Saaras for voice input and Bulbul for read-aloud; the Document step shows an optional **AI read card** (upload → job → poll → review fields with confidence → *fill* / *discard*; a low-confidence paper-kind hint from Prism is shown only as advisory) and a **“समझिए / Translate”** panel for pasted text; the Facts step shows a Prism advisory chip only when the mismatch is clearly stated and confidence is ≥ 0.9; the Help page replaces the static card with **Sahayak**, which shows the answer, its source links and a disclaimer.
- **What the user sees when a key is absent:** `/api/ai/status` reports every capability `false`; all AI routes return `503 AI_NOT_CONFIGURED` (Hindi message) before any network call; Sahayak stays a static card linking to `#faq` and `#helplines`; the document step renders no AI card and no translate panel; voice uses the browser APIs and the local parser.
- **Errors:** `402` upstream (empty Sarvam credits) maps to `402 AI_NO_CREDITS` and is never retried; bad key `401/403` → `503 AI_AUTH`; `429` → `429 AI_BUSY` with `Retry-After`; upstream timeouts → `504 AI_TIMEOUT`; everything else → `502 AI_UPSTREAM`. Upstream response bodies are never reflected to the client, and the server logs only `[sarvam] upstream status N`.
- **Suite pieces that are operator artefacts, not app code:** Voice Agents (agent prompts, tools and knowledge base in `sarvam/voice-agents/`; the live agent is configured in the Sarvam dashboard — no live agent is deployed here), Content Studio (promotion playbook in `sarvam/content-studio/`), Cowork (back-office playbook in `sarvam/cowork/`; invite-only, no public API) and Dubbing (`scripts/dub-shorts.ts`, operator-only).

The integration uses the official `sarvamai` SDK with the `api-subscription-key` header and reads `SARVAM_API_KEY` at request time — never hard-coded. It deliberately does **not** use the discontinued `saaras:v3`, `sarvam-m` or `sarvam-30b` models.

**Live smoke test — 27 Dec 2026 (real key, localhost):** `GET /api/ai/status` reported every capability `true`. Verified live through the real routes: Prism (`mismatch` 98 %, `document` 97 %), Mayura (hi↔en) and Sarvam Translate (`sarvam-translate:v1`, explicit source), Bulbul WAV output (hi + en, 22 050 Hz mono PCM), Dictate (`dictate-v1`, `cleaned: true`) and Saaras (`saaras:v4`) round-tripping Bulbul-generated Hindi speech, story structuring (hi + en), Document AI (PNG sample → 2 polls → 7 fields with ≥ 0.97 confidence, `deceasedMention: true`, no phone extracted), Sahayak grounded (hi + en, source link) and ungrounded (refused, `grounded: false`), and `/api/voice/tool` (`401` without/with wrong secret, `200` helplines, checklist, grounded `faq`, ungrounded `faq`). A headless-Chrome walkthrough on `/case` with the live server exercised story structuring → translate panel → upload → Document AI review → fill → Facts step with the Prism mismatch advisory (98 %), with zero console errors and no 390 px overflow. Three real findings were fixed: (1) `sarvam-105b` returned all nulls without a worked example → added per-language example + canonical scheme map and verified live; (2) the client skipped the numeric `age` returned by the API and let AI text override phone/PPP → new `applyAiStoryFields` merge that applies numeric age and only accepts AI identifiers that appear verbatim in the transcript (live 105B misread `9812345678` as `9812345698` in two runs, so this guard is load-bearing); (3) local PPP regex missed “परिवार आईडी नंबर …” → added Hindi number words. Full record and what is still unverified: [docs/SARVAM.md](docs/SARVAM.md) §7.

---

## Testing

```bash
npm test                  # 193 unit tests, ~0.5s
npm run test:e2e          # builds, then runs 51 Playwright tests (~70s)
npm run check             # lint + typecheck + unit tests + build
```

- **Unit tests** (`tests/unit/`) cover the Hindi and English parser, validation and stage rules, application templates, `.ics` generation, formatting helpers, crypto/token/TOTP/password primitives, upload magic-byte checks, same-origin guard, JSON body limits, rate limiting, contact/testimonial/admin database logic, and the path-based language helpers (`i18n.test.ts`: locale detection, path localization including `/case` ↔ `/en/case` with hash fragments, language-toggle targets).
- **Sarvam tests** (`tests/unit/sarvam.test.ts`, 88 tests) stub `globalThis.fetch` (the SDK’s fetch function is read at call time) and call the real route handlers. They cover: capability flags and “no key → no network call”; upstream error mapping (`402` → `AI_NO_CREDITS` without retry, `401/403` → `AI_AUTH`, `429` → `AI_BUSY`, timeouts → `AI_TIMEOUT`); pure helpers (Dictate cleanup fallback, TTS speaker selection, translate chunking, Document AI field extraction/confidence/deceased regex, Prism 0.9 confidence gate and `other` handling, cosine ranking, embedding input prefixes); every SDK call shape (paths, `api-subscription-key` header, multipart fields, model ids); Document AI job polling including `409` results-not-ready; Sahayak grounding, citation filtering, threshold refusal, caching and verbatim fallback; knowledge-source links; voice-tool secret comparison, FAQ matching and replies; and route-level validation, same-origin rejection and the secret-gated `/api/voice/tool` webhook. A live smoke test with a real key followed on 27 Dec 2026; see [docs/SARVAM.md](docs/SARVAM.md) §7 for what was verified live and what remains unverified (voice-agent dashboard, dubbing, `402`/`401` live paths). The story-structuring prompt assertions cover the worked example and scheme map added after live `sarvam-105b` calls returned all nulls without them; `tests/unit/case-parser.test.ts` covers the client-side merge guard added after live 105B calls misread a phone digit.
- **E2E tests** (`tests/e2e/`) run against a production server on port `3100` with a throwaway SQLite DB in `tests/e2e/.tmp/` (recreated by `globalSetup`; a throwaway admin account is seeded by `scripts/e2e-prepare.ts`). They use the local Google Chrome channel (`channel: "chrome"` in `playwright.config.ts`).
- E2E covers: public pages on 360–390 px phones without horizontal overflow; mobile menu behaviour (this caught a real CSS bug where `backdrop-filter` on the sticky header trapped the fixed menu); cookie notice + text-size persistence; 404; metadata/canonicals/sitemap/robots/manifest/icons/OG image; security headers and cross-origin rejection; the full sample case flow including print gating, `.ics` download and explicit-only closing; a typed real story that persists and is not overwritten by `?demo=1`; on-device photo validation/re-encoding; the contact form; and the admin login, message status/CSRF, testimonial attestation gating and logout.
- `tests/e2e/language.spec.ts` covers the bilingual site: Hindi → English → Hindi toggling on home/How it works with language kept across navigation and reload; every English public page has English main/footer copy (approved testimonials excepted), English metadata, self-canonical, `hreflang` pair (`hi-IN`, `en-IN`, `x-default`), `og:locale=en_IN`, internal links and the case CTA kept under `/en` and no console errors; English cookie notice, larger-text control and contact-form validation (no message is sent); English 404; 360px English pages and menu without horizontal overflow with the compact toggle; and reduced motion on `/en`.
- `tests/e2e/case-language.spec.ts` covers the bilingual case app: “Start your case” on `/en` opens English `/en/case` with English chrome; the language toggle moves to `/case` and back with the same saved case (English UI ↔ Hindi UI); a full English sample-case walkthrough (document → facts → application → English letter and `Suggested · Unverified` checklist → approval-gated print → submission validation → track → English `.ics` → conversation log → explicit close → family-slip print → reload persistence); 360px fit on both `/case` and `/en/case` with the compact toggle; and no console errors. The Hindi `/case` flow in `case.spec.ts` is unchanged.
- `tests/e2e/showcase.spec.ts` additionally covers the home motion showcase: marquee animation and hover pause, hero ticker advancing, blur reveal reaching full opacity, scroll-highlight words dimming and darkening with scroll position, carousel arrows/dots/status/disabled states, demo cards reaching each final step with the Lottie SVG mounted and pausing off-screen, the Three.js canvas mounting behind the hero without blocking clicks (gracefully skipped if WebGL is unavailable), 360px layout, and the full reduced-motion fallback set. The scroll-highlight checks look at the first and quarter words because GSAP leaves the trailing words unstyled until the playhead reaches them.
- `tests/e2e/ai-features.spec.ts` (10 tests) runs with `SARVAM_API_KEY=""`. It proves the key-less contract: `/api/ai/status` reports every capability false and is `no-store`; the AI routes and `/api/voice/tool` answer `503` with Hindi messages; `/madad` and `/en/madad` show the static Sahayak card (`[data-sahayak="off"]`) between helplines and FAQ with no question box; the `/case` and `/en/case` upload flow shows no AI card or translate panel and makes **no** `/api/ai/*` request other than the status check; and 360px layouts do not overflow. A second block mocks `/api/ai/status` to prove the opt-in UI appears only when the server reports a capability, sends nothing to Sarvam until a button is pressed, renders Sahayak’s grounded answer, source link and disclaimer, maps `402` to the no-credits message, and drops unknown citation ids. A tenth test mocks `/api/ai/structure` and walks to the Facts step to prove a JSON-number `age` is applied, AI text fields fill the form, and a misread AI phone number never replaces the deterministic local phone.

> E2E rate limits use a shared bucket because the test server does not trust proxy headers. Keep an eye on the contact POST count (limit 5/hour) if you add more tests to the same run; global setup resets the DB between runs.

---

## Project structure

```
src/
  app/
    (hi)/              Root layout with <html lang="hi">; Hindi pages: /, /kaise-kam-karta-hai, /suraksha,
                       /madad, /privacy, /case, /admin (noindex, Hindi-only); error.tsx
    (en)/              Root layout with <html lang="en">; English pages: /en, /en/kaise-kam-karta-hai,
                       /en/suraksha, /en/madad, /en/privacy, /en/case; error.tsx
    global-not-found.tsx  Custom 404 (HTTP 404) for unmatched URLs; switches to English on /en/... misses
    api/               Route handlers: contact, testimonials, ai (status, dictate, transcribe, speak,
                       structure, document, decide, translate, ask), voice/tool, admin
    robots.ts, sitemap.ts
  components/
    pages/             Bilingual page bodies: HomeContent, HowItWorksContent, SafetyContent,
                       HelpContent, PrivacyContent (each takes lang: "hi" | "en")
    site/              Header (with language toggle), footer, brand, RootDocument, PagePathname,
                       HtmlLang, skip link, cookie notice, analytics, JSON-LD, FAQ,
                       NotFoundContent, PageError, PageHero,
                       SahayakPanel (grounded Q&A / static fallback)
    home/              Hero art, testimonials section
    showcase/          Motion showcase: HeroTiles (Three.js), BlurSwap/HeroTicker (Motion),
                       Reveal, ScrollHighlight (GSAP), ShowcaseMarquee, FeatureCarousel,
                       LiveDemoCards, VoiceLottie + voice-pulse.json (Lottie), usePrefersReducedMotion
    contact/           ContactForm (token, honeypot, optional Turnstile)
    case/              CaseApp, steps, DocumentTranslate (optional), PrintSheet, hooks
                       (useVoice, useReader), stepper
    admin/             AdminApp
  lib/
    case/              types, sample, parser, rules, template, format, ics, image, storage,
                       copy.ts (CASE_COPY: all hi/en case-app strings)
    security/          crypto, passwords, totp, http, errors, rate-limit, files, turnstile
    ai/
      sarvam.ts        Sarvam SDK client, all model calls, pure helpers (server-only)
      types.ts         Client-safe wire types shared with API routes and UI
      capabilities.ts  Client-safe AiCapabilities shape and NO_AI_CAPABILITIES
      knowledge.ts     Published FAQ + safety corpus and source-link helper
      sahayak.ts       Grounded Q&A retrieval, citation parsing, caching
      voice-tool.ts    Deterministic voice-agent tool replies (server-only)
    db.ts, admin.ts, contact.ts, contact-shared.ts, testimonials.ts, site.ts, faq.ts,
    i18n.ts            Path-based Hindi/English helpers (Lang, localePath, alternateLocalePath)
sarvam/
  voice-agents/        Reviewed Hindi/English agent prompts, tools.json, knowledge base, setup notes
  content-studio/      Honest promotion playbook (no API integration)
  cowork/              Back-office playbook for Sarvam Indus Cowork (invite-only, no API)
scripts/
  create-admin.ts      Admin provisioning CLI
  dub-shorts.ts        Operator-only Sarvam Dubbing script (npm run dub:shorts)
  generate-assets.mjs  OG image / icons generator
  e2e-prepare.ts       Throwaway E2E database seeder
tests/
  unit/                Vitest (incl. sarvam.test.ts)
  e2e/                 Playwright (incl. ai-features.spec.ts)
docs/
  SARVAM.md            Sarvam suite map, endpoints, models, env, costs, honest status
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
- **Deployment status and missing infrastructure credentials:** Vivus is live on Vercel (<https://vivus-psi.vercel.app>) and Render (<https://vivus-tqpy.onrender.com>) over HTTPS with the real Sarvam key, on free tiers with **ephemeral SQLite** (contact messages, admin accounts and rate-limit counters do not persist reliably; the Render free instance also spins down after idle). Still missing: a custom domain + Cloudflare zone, Turnstile keys, GA4 ID, Search Console property and a production support inbox — their config hooks exist and work with values absent; Turnstile, GA and GSC remain structurally tested only. See [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) §12.
- **Sarvam AI is live-smoke-tested, with caveats:** a real key was used on 27 Dec 2026 against the real Sarvam API on localhost (details above and in [docs/SARVAM.md](docs/SARVAM.md) §7). Still **not** verified live: the `402` empty-credit path, the `401/403` bad-key path and `429` busy path on a live key (covered only by unit tests with a stubbed fetch), the Sarvam Translate path with a real key in the browser UI (verified via route), the Bulbul speakers judged by ear, Sahayak’s similarity threshold on a wider question set, and latency/cost under load. Voice Agents, Content Studio and Cowork are operator-side only: no live agent, campaign or workspace exists in this build, and the dubbing script has not been run. The local `.env.local` holding the key is git-ignored and must never be committed or deployed as-is.
- **Sahayak answers only from Vivus’s published pages:** its knowledge is the Hindi/English FAQ and the four safety notes per language — not the Haryana rulebook. Below the similarity threshold it refuses; when no citation is produced it shows the best-matching published answer verbatim instead of the model’s uncited text. Even so, AI answers can be wrong and are always shown with the advisory disclaimer; the official helplines remain the authoritative route.
- **Browser voice input (no Sarvam key):** relies on the Web Speech API, which is not available in every browser; typing is always available as a fallback.
- **Single-instance SQLite:** fine for the pilot. Multi-instance deployments need a shared database and edge rate limiting; see [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- **CSP uses `'unsafe-inline'` for scripts** because Next.js hydration scripts are inline; everything else is restricted and user content is rendered through React. A nonce-based CSP upgrade path is described in [docs/SECURITY.md](docs/SECURITY.md).
- **Motion showcase scope:** the 3D hero tiles load only on screens ≥1280px wide, after first paint, and silently fall back to the plain hero when WebGL is unavailable or reduced motion is preferred. Motion, GSAP, Three.js and Lottie are installed npm packages bundled locally (no CDN); there are no Figma/Framer project files or third-party animation exports in this workspace. No partner logos or testimonials are fabricated — the marquee lists real Vivus capabilities and the hero ticker phrases are labelled as illustrative. See [docs/DESIGN.md](docs/DESIGN.md).
- **Bilingual scope:** English covers the whole public website (header/footer, all five public pages, cookie notice, forms, 404/error copy, metadata and structured data) and the case app at `/en/case` (interface, validation, sample case, voice/read-aloud language, generated application letter, print sheets, family slip, wallet cards and `.ics` reminder). `/admin`, server API message strings, the OG image artwork and user-written testimonials are not translated — see [Language: Hindi + English](#language-hindi--english). The English copy — especially the English application-letter template, AI voice disclosures and English privacy policy — has not been reviewed by a professional translator or a legal reviewer; have a Hindi/English editor and a legal reviewer check it before a public launch. Bulbul read-aloud uses one default speaker per language (`aparna_hi_customer` for Hindi, `simran_en_customer` for English) unless `SARVAM_TTS_SPEAKER` overrides both; confirm both voices with a real key.
- **Source control:** the repository is <https://github.com/Tyson14-byte/Vivus> (branch `main`). Never commit `.env.local` or real keys; `.env.example` is tracked as the template.

---

## Documentation

- [docs/SARVAM.md](docs/SARVAM.md) — Sarvam suite map (feature → model → endpoint → UI), environment, no-key behaviour, cost/`402` handling, operator artefacts, live smoke checklist, honest verification status
- [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md) — self-hosted production setup (environment, TLS/Cloudflare, Turnstile, GA4, Search Console, backups, upgrades) and managed hosting on Vercel + Render (§12: live URLs, env, caveats, smoke results)
- [docs/SECURITY.md](docs/SECURITY.md) — threat model, controls, 20-point checklist mapping, residual risks
- [docs/CHECKLIST.md](docs/CHECKLIST.md) — launch + security checklist with what is verified locally vs. what needs real credentials
- [docs/DESIGN.md](docs/DESIGN.md) — design tokens, homepage motion map, reduced-motion fallbacks, performance and extension notes
