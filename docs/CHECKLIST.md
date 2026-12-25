# Launch & security checklist

Status legend:

- **Done + verified locally** — implemented and exercised by unit/E2E tests in this workspace.
- **Done — needs real credential / live check** — the code/config hook is in place and works with values absent; a live production check requires real credentials/infrastructure that were not available here.
- **Open — human/external action** — cannot be completed from code alone.

Last local verification: 25 Dec 2026 — `npm run check` (lint, typecheck, 93 unit tests, production build of 29 static pages) and Playwright E2E (41 tests, Chrome channel, production server on port 3100) all pass; `npm audit` reports 0 vulnerabilities.

---

## A. Launch checklist

| # | Item | Status | Where / how |
| --- | --- | --- | --- |
| 1 | Custom 404 page | Done + verified locally | `src/app/not-found.tsx` + `NotFoundContent`; HTTP 404 + recovery links verified in E2E in Hindi and English (`/en/...` 404 is in English and its home link goes to `/en`) |
| 2 | Meta descriptions on every public page | Done + verified locally | `pageMetadata()` in `src/lib/site.ts`; E2E checks every Hindi page has a description > 40 chars and `language.spec.ts` checks the same (in English) for all five `/en` public pages; `case-language.spec.ts` checks the English metadata of `/en/case` |
| 3 | Sitemap | Done + verified locally | `src/app/sitemap.ts` → `/sitemap.xml`; lists all 12 public URLs (6 Hindi + 6 English with `hreflang` alternates: home, how it works, safety, help, privacy, case); E2E checks the public pages are present and `/admin` is absent. Uses `NEXT_PUBLIC_SITE_URL` (**needs real domain at build**) |
| 4 | Consent-gated Google Analytics 4 | Done — needs real GA ID | `src/components/site/Analytics.tsx` + `CookieNotice.tsx`; no script loads before “allow analytics”; revocation disables GA (`ga-disable-<ID>`). E2E confirms no GA script without consent/ID. Live hit check needs `NEXT_PUBLIC_GA_ID` |
| 5 | Image alt text | Done + verified locally | Decorative SVGs are `aria-hidden`; the brand mark has a descriptive `aria-label` localized to the page language (`BrandMark lang`); the only `<img>` (uploaded photo preview) has a descriptive, localized `alt` (`CASE_COPY[lang].document.previewAlt`) |
| 6 | Internal links | Done + verified locally | Header/footer/CTA links exercised in E2E (logo, header CTA, footer privacy, 404 recovery, mobile menu); no dead nav items. English pages keep nav/footer/CTA links under `/en` (E2E), including “Start your case” → `/en/case`; inside the English case app the brand, Help link, safety/help footnotes and footer also stay under `/en`. `/case` and `/en/case` link to each other through the language toggle |
| 7 | HTTPS / HSTS | Code done — needs live domain | HSTS `max-age=63072000; includeSubDomains; preload` and CSP sent on every response (E2E header checks). TLS termination + Cloudflare setup is external (see `docs/DEPLOYMENT.md`) |
| 8 | Spam protection (Cloudflare Turnstile) | Done — needs real keys | Widget + server `siteverify` with hostname check (`src/lib/security/turnstile.ts`, `ContactForm.tsx`). With keys absent, signed timing token + honeypot + rate limit still apply. Live Turnstile check needs keys |
| 9 | Privacy policy + cookie notice | Done + verified locally | `/privacy` and `/en/privacy` (cover local case storage, contact data, consent-gated analytics, optional AI); cookie banner with accept/essential choices in both languages, persists choice, links to the matching-language privacy policy, re-openable from footer button (E2E) |
| 10 | Search Console verification hook | Done — needs real property | `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` adds the meta tag only when set; DNS verification recommended in docs |
| 11 | Social preview image | Done + verified locally | `public/og-image.png` (1200×630), `OG_IMAGE` metadata with alt/width/height; E2E checks `og:image` and that the file is served as `image/png` |
| 12 | Working contact form | Done + verified locally | `/madad` and `/en/madad` → `POST /api/contact` → SQLite inbox → `VVS-XXXXXX` reference shown in UI (E2E), visible in `/admin` (E2E); validation, token tamper, cross-origin and honeypot paths tested. English form labels/topics/client-side validation are exercised in `language.spec.ts`; server API error strings are Hindi-only on the wire and mapped to English client-side by error code |
| 13 | Authentic social proof only | Done + verified locally | No seeded testimonials. Home shows pilot disclosure until admin records a testimonial with consent + truthfulness attestations and approves it (unit + E2E). DB refuses to publish without both |
| 14 | No placeholder text | Done + verified locally | E2E checks the home page contains no “lorem ipsum / coming soon / TODO / placeholder”. Support email, GA ID, GSC tag, Turnstile render only when configured — no fake values |
| 15 | Indexable public pages | Done + verified locally | All 12 public pages (6 Hindi + 6 English, including `/case` and `/en/case`) return 200 with canonical URLs and no `noindex`; E2E checks Hindi pages, `language.spec.ts` checks every `/en` public page and `case-language.spec.ts` checks `/en/case` (canonical, `hreflang` pair, `og:locale`, robots, description); `robots.txt` allows them; `/admin` is noindex + disallowed; `/api/*` sends `X-Robots-Tag: noindex, nofollow` |
| 16 | Mobile menu | Done + verified locally | Accessible toggle (`aria-expanded`, localized dynamic label), focus return on Escape, closes on navigation; links stay under `/en` on English pages; E2E on 360px viewport in Hindi and English. E2E caught and we fixed a real CSS stacking bug caused by `backdrop-filter` on the header |
| 17 | Favicon | Done + verified locally | `public/favicon.ico`, `public/icon.svg`, `icon-192.png`, `icon-512.png`, `apple-icon.png`; linked in `<head>` and served (E2E) |
| 18 | Clickable logo | Done + verified locally | `Brand` renders `<Link href="/">` (or `/en` on English pages, including inside the English case app header) with a localized accessible label; E2E clicks it |
| 19 | Page titles | Done + verified locally | Root title template `%s · Vivus`; per-page titles via `pageMetadata` in Hindi and English (home pages use an absolute title); admin title “एडमिन” with noindex; English 404 tab title set client-side |
| 20 | Footer links | Done + verified locally | Public pages, privacy, safety, help, admin removal from public nav; helplines as `tel:` |
| 21 | Correct copyright year | Done + verified locally | `SiteFooter` computes the year via a cached clock helper (`"use cache"` + `cacheLife("days")`); E2E asserts `© <current year> Vivus` |
| 22 | Working buttons with success/error messages | Done + verified locally | Case flow, contact form, admin login/messages/testimonials/logout, theme text-size — success and error states all exercised in E2E |
| 23 | Unused nav removed | Done | Public nav has only home, how it works, safety, help; `/admin` is not linked anywhere public |
| 24 | No horizontal / mobile overflow | Done + verified locally | E2E measures `scrollWidth` and offending elements at 360–390px on every public page and at 1366px on desktop, plus after the mobile menu navigation. `language.spec.ts` repeats the 360px check on all five English public pages, after English menu navigation and after toggling back to Hindi, including the compact `EN`/`हिं` toggle; `case-language.spec.ts` checks `/case` and `/en/case` (start, sample document, facts, application) at 360px |
| 25 | Compressed images | Done + verified locally | Only small static brand assets (icons 0.4–4 KB, OG PNG 187 KB at 1200×630); next/image configured for AVIF/WebP; user photos are client-resized to ≤1200px JPEG; self-hosted woff2 fonts |
| 26 | Clickable phone and email | Done + verified locally | Official helplines use `tel:` links in header/footer/help pages and `tel:` in the mobile menu; emergency 112; `mailto:` appears only when a real `NEXT_PUBLIC_SUPPORT_EMAIL` is set |
| 27 | Home page motion showcase | Done + verified locally | Hero 3D tiles (Three.js, ≥1280px only, WebGL fallback), Motion blur swap + blur reveals, GSAP scroll-lit words, CSS marquee, Tailwind-styled carousel + looping demo cards (Lottie waveform). E2E in `showcase.spec.ts`: function, 360px no overflow, no console errors, reduced-motion fallbacks. `docs/DESIGN.md` |
| 28 | Motion accessibility & performance | Done + verified locally | `prefers-reduced-motion: reduce` disables all decorative motion and shows static final states (E2E); `<noscript>` reveals stay visible; WebGL loads only after idle on wide desktops, pauses off-screen/hidden and disposes; marquee hides its duplicate half from assistive tech; animated hero copy is `aria-hidden` with an `sr-only` equivalent; no new third-party origins/CDN |
| 29 | No fake logos or testimonials in motion sections | Done + verified locally | Marquee repeats only real Vivus capabilities; hero ticker phrases are labelled illustrative (“अक्सर यही बातें सुनने को मिलती हैं” / “Things we often hear”); every demo card carries a “नमूना” / “Sample” chip; no partner logos or invented reviews |
| 30 | Hindi + English language option | Done + verified locally | Path-based bilingual product: Hindi default at existing routes (including `/case`), English under `/en/...` (including `/en/case`); `Link` toggle (`[data-lang-switch]`, `EN`/`हिं` compact below 420px) on every public page and in the case app header; language survives navigation/reload via the URL; no extra `localStorage` key. `tests/e2e/language.spec.ts`, `tests/e2e/case-language.spec.ts`, `tests/unit/i18n.test.ts` |
| 31 | English public pages and case app are fully localized | Done + verified locally | Public pages: home, how it works, safety & trust, help & contact (helplines, FAQ, contact form, cookie notice, larger-text labels, skip link), privacy policy, 404 and error copy, metadata, JSON-LD. Case app at `/en/case`: steps 1–4, validation messages, sample document/facts, mismatch card, English application letter + read-aloud script, print/PDF A4 letter and guide, family slip, wallet cards, `.ics` reminder, dates, voice/reader language (`en-IN`); the shared `vivus.case.v1` case opens in either language via the toggle. E2E (`language.spec.ts`, `case-language.spec.ts`) confirms English copy, English print/ICS output and no console errors; approved user testimonials are shown as written. `/admin` remains Hindi-only, and server API error strings stay Hindi on the wire (mapped to English client-side) — documented |
| 32 | Bilingual SEO & sharing | Done + verified locally | `hreflang` alternates (`hi-IN`, `en-IN`, `x-default` → Hindi) + self-canonical + `og:locale` emitted for all six paired pages including `/case` ↔ `/en/case` (E2E for public pages and `/en/case`); sitemap lists both languages (12 URLs) with alternates; English titles/descriptions; OG image artwork itself is still Hindi |

### External items still required before a public launch

| Item | Why it cannot be done here |
| --- | --- |
| Real domain, live HTTPS/Cloudflare zone | No domain or zone credentials were provided |
| Production `NEXT_PUBLIC_SITE_URL`, `APP_SECRET`, database path | Deployment secrets |
| GA4 ID, GSC property, Turnstile keys, support inbox, Sarvam key | No accounts/keys were provided; `docs/DEPLOYMENT.md` §2–§6, §8 explains setup |
| Official confirmation of Haryana’s correction procedure, document list, fees, escalation | Needs a domain expert or the department; UI keeps “असत्यापित / कार्यालय में सत्यापन करें” |
| Legal review of privacy/cookie wording | Human review |
| First admin account in production | Run `npm run admin:create` on the server |
| Real testimonials | Only after real consented users exist |
| Professional English copy edit + legal review of the English policy | English copy, the English application-letter template and AI voice disclosures were written in this build without a professional translator/lawyer; have both reviewed before a public launch. If `SARVAM_API_KEY` is configured, also confirm the shared TTS speaker (`SARVAM_TTS_SPEAKER`, default `shubh_enhi_ads`) reads English naturally |

---

## B. Security checklist (20-point)

| # | Item | Status | Control & evidence |
| --- | --- | --- | --- |
| 1 | SQL injection | Done + verified locally | Prepared statements only (`node:sqlite`); no dynamic SQL. Unit tests exercise DB with quotes/Unicode |
| 2 | XSS | Done + verified locally | React escaping; single static JSON-LD with `<` escaped; length caps; CSP. No user HTML rendering |
| 3 | CSRF | Done + verified locally | `assertSameOrigin` on all mutations; admin `x-vivus-csrf` in-memory token compared in constant time; `SameSite=Strict` cookie. Unit + E2E tests (`CROSS_ORIGIN`, `CSRF_FAILED`) |
| 4 | File upload safety | Done + verified locally | Photos never uploaded (client magic-byte check + canvas re-encode strips EXIF, 8 MB cap). Audio validated by size/MIME/magic bytes, not stored. Unit + E2E tests |
| 5 | SSRF | Done + verified locally | No user-controlled outbound URLs; Sarvam and Turnstile hosts fixed in code |
| 6 | BOLA / IDOR | Done + verified locally | All `/api/admin/*` (except login) require valid session, mutations require CSRF; unauthenticated requests return 401 with no payload (E2E) |
| 7 | Rate limiting | Done + verified locally | SQLite fixed-window limits per action (contact 5/h, token 60/10min, admin login 10/15min/IP + 5/15min/email, AI 12/40/20 per 10min), `429` + `Retry-After`; hashed keys, no raw IPs; proxy trust opt-in via `TRUST_PROXY_HEADERS=1` (unit + E2E). Edge limits recommended in `docs/DEPLOYMENT.md` |
| 8 | Password hashing | Done + verified locally | scrypt with per-password salt, constant-time verify, dummy hash for unknown emails, 12–128 char / 3-of-4-class policy (unit tests) |
| 9 | MFA | Done + verified locally | Mandatory TOTP (RFC 6238, ±1 step, replay prevention via `totp_last_step`) on admin login; verified against RFC vector and E2E login |
| 10 | Server-side permissions | Done + verified locally | `requireAdmin` / `requireAdminCsrf` in every protected route; UI hiding is never relied upon |
| 11 | RLS or equivalent | Done + verified locally | Server-only DB access behind session checks; browser holds no admin data; DB file server-side only |
| 12 | JWT or better | Done + verified locally | No JWT. Opaque 256-bit session tokens stored only as SHA-256 hashes, 8 h TTL, server-side revocation on logout (unit + E2E) |
| 13 | Secrets / server-side API keys | Done + verified locally | Only `NEXT_PUBLIC_*` values reach the browser; Sarvam/Turnstile secrets/APP_SECRET stay server-side; `.env*` ignored; `.env.example` has no real values |
| 14 | No auth tokens in localStorage | Done + verified locally | CSRF token memory-only; HttpOnly cookie session; E2E checks `localStorage`/`sessionStorage`/`document.cookie` after login and reload |
| 15 | HttpOnly cookies | Done + verified locally | `HttpOnly`, `Secure` in production, `SameSite=Strict`, `Path=/`; E2E inspects cookie flags |
| 16 | No default credentials | Done + verified locally | Empty admin table; CLI-only provisioning with strong password + generated TOTP secret; duplicates refused |
| 17 | Strict CORS | Done + verified locally | No `Access-Control-Allow-Origin` emitted; cross-origin preflight not supported; CSP `connect-src` restricted. E2E asserts header absent and cross-origin 403 |
| 18 | Webhook signature verification | N/A (documented) | No inbound webhooks. Guidance for future webhooks in `docs/SECURITY.md` §2.18 |
| 19 | Exposed source maps | Done + verified locally | `productionBrowserSourceMaps: false`; production build checked |
| 20 | Production logs | Done + verified locally | API errors log only `[api] unexpected <ErrorName>`; client logs only `error.name`; no bodies/IPs/secrets; Sarvam logs only path + status |
| + | Dependency audit | Done + verified locally | `npm audit` → 0 vulnerabilities; minimal dependency set; re-run before launch |
| + | HTTP security headers | Done + verified locally | CSP, HSTS, nosniff, X-Frame-Options DENY, Referrer-Policy, Permissions-Policy, COOP, CORP, no `X-Powered-By`; E2E checks |

---

## C. Known limitations and watch-items

1. **CSP `'unsafe-inline'` for scripts** is required by Next.js inline hydration without a nonce. User content is never rendered as HTML. Nonce-based upgrade path is documented in `docs/SECURITY.md` §5.
2. **Rate limiting is in-process via SQLite** and relies on `TRUST_PROXY_HEADERS=1` behind a trusted proxy; add Cloudflare WAF rate limits for edge protection. Multi-instance deployment needs a shared store.
3. **Turnstile and Sarvam live calls** are untested against the real services (no keys). Their request/response handling is implemented and the rest of the app works with them disabled.
4. **Procedural content** (documents, fees, timelines) is intentionally unverified and labelled; confirm with official sources before removing labels.
5. **No git history** exists in this workspace; put the project under version control and add CI running `npm run check` and `npm run test:e2e`.
6. **Playwright browser channel:** both the asset script and E2E config use `channel: "chrome"` (local Chrome). On CI, install Chrome or switch the channel to Playwright’s bundled Chromium.
7. **3D hero tiles are desktop-only and progressive:** below 1280px (or with reduced motion, no WebGL, or before idle) the hero is exactly the static version; the 3D E2E test skips with a clear message if the browser running the suite has no WebGL. They are decorative and never intercept clicks.
8. **Design-tool handoff:** Figma/Framer files and designer-made Lottie/Rive assets were not available; the showcase was built from original code and a hand-authored local Lottie JSON. If design source files arrive, map their tokens onto `src/app/globals.css` rather than adding a second colour system.
9. **Bilingual scope:** English covers the public website and the case app at `/en/case` (including the generated application letter, family slip, wallet cards, print sheets, `.ics` reminder, validation and voice/reader language). `/admin`, server API message strings on the wire (mapped to English client-side), the OG image artwork, and approved testimonials (shown as written) are not translated. Server AI/contact responses are Hindi on the wire by design; clients never display raw server error text. On `/en*` routes the server HTML still carries `<html lang="hi">` from the root layout (needed to keep `/` statically prerendered); the content is wrapped in `lang="en"` server-side and `<HtmlLang />` sets `document.documentElement.lang` to `en` after hydration. Moving `<html lang>` itself to the server would need multiple root layouts or a dynamic shell.
10. **Shared TTS speaker:** `SARVAM_TTS_SPEAKER` (default `shubh_enhi_ads`) is not selected per language; verify English pronunciation with a real Sarvam key before launch. Browser Web Speech synthesis uses an `en*` voice on `/en/case`.
11. **Sample case language edge:** a sample case saved while using one language keeps its stored sample field values if reopened in the other language (labels, buttons and the generated letter follow the current language); a fresh `?demo=1` (with no saved case) is created in the language of the route.
