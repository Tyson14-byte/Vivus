# Security notes

This document describes the threat model, the controls implemented in this repository, how each item of the 20-point checklist maps to code, and the residual risks that remain before a public launch. It reflects the code as built; nothing here is a claim that a penetration test or live production verification has been performed.

---

## 1. What is worth protecting

| Asset | Where it lives | Notes |
| --- | --- | --- |
| A family’s case (story, fields, photo, submission, logs) | Visitor’s browser only (`localStorage`, key `vivus.case.v1`) | Never stored on Vivus’s server. Without an AI key nothing is sent at all. With a key, only the item the visitor presses a button for is forwarded to Sarvam for that job (story text, 30 s audio, pasted letter text, compressed photo on “read with AI”, or a Sahayak question) — see `docs/SARVAM.md` §4. The photo is re-encoded in the browser and never uploaded by itself. |
| Contact messages (name, email/phone, message) | SQLite `contact_messages` | Visible only in the authenticated admin dashboard. |
| Admin credentials and sessions | SQLite `admin_users`, `admin_sessions` | scrypt password hashes, TOTP secrets, SHA-256 session hashes. |
| AI provider key | Server environment (`SARVAM_API_KEY`) | Never sent to the browser. |
| Testimonials | SQLite `testimonials` | Only published with consent + truthfulness attestations. |
| Rate-limit state | SQLite `rate_limits` | Keyed by SHA-256 hashes of action + identity. No raw IPs. |

Trust boundaries:

1. **Browser ↔ Next.js server** — all `/api/*` routes validate origin, content type, size, schema, and (where relevant) auth, CSRF and rate limits.
2. **Next.js server ↔ third parties** — Sarvam AI (fixed host), Cloudflare Turnstile `siteverify` (fixed host), optional Google Analytics (browser-side, consent-gated only).

---

## 2. Checklist mapping

Each item from the launch/security brief, with implementation location and how it was verified locally.

### 2.1 SQL injection
- **Control:** every SQL statement uses `node:sqlite` prepared statements with bound parameters (see `src/lib/db.ts`, `src/lib/admin.ts`, `src/lib/contact.ts`, `src/lib/testimonials.ts`, `src/lib/security/rate-limit.ts`). No string-built SQL, no ORM. Table/column names are static.
- **Verified by:** code review + unit tests exercising the DB functions with Hindi/Unicode input and `'`/`;`-style payloads in message content.

### 2.2 Cross-site scripting (XSS)
- **Control:** all user-supplied content (contact messages, testimonials, case fields) is rendered through React text nodes, which escape automatically. The only `dangerouslySetInnerHTML` is `src/components/site/JsonLd.tsx`, which serialises **static build-time** structured data and escapes `<` to `\u003c`. The client never renders HTML from `innerHTML`; the application letter is built from plain strings. User input is length-capped and normalised (`slice`, `trim`, NFKC where relevant).
- **Defence in depth:** the global CSP restricts scripts to self + Google Tag Manager + Cloudflare Turnstile; `object-src 'none'`, `base-uri 'self'`, `frame-ancestors 'none'`.
- **Residual:** `script-src` includes `'unsafe-inline'` because Next.js emits inline hydration scripts (see §5).

### 2.3 CSRF
- **Control:**
  - Every state-changing API route (`POST`/`PATCH`/`DELETE`) calls `assertSameOrigin(req)` (`src/lib/security/http.ts`): rejects requests whose `Origin` does not match `Host`, whose `Sec-Fetch-Site` is `cross-site`/`same-site`, or whose `Origin` is `null`. Requests with neither header (curl/tests) are allowed to proceed only if they satisfy the endpoint’s own token/CSRF rules.
  - Admin mutations additionally require the per-session CSRF token in `x-vivus-csrf` (`requireAdminCsrf` in `src/lib/admin.ts`), compared in constant time. The token is kept only in the admin page’s memory.
  - The admin session cookie is `SameSite=Strict`.
- **Verified by:** unit tests for `assertSameOrigin` and `requireAdminCsrf`; E2E tests for cross-origin POST rejection (`CROSS_ORIGIN`) and for PATCH failing with `CSRF_FAILED` without the header.

### 2.4 File uploads
- **Document photo (local by default):** `prepareDocumentImage` (`src/lib/case/image.ts`) checks MIME allowlist (JPEG/PNG/WebP), size (8 MB), and magic bytes, then re-draws the image on a canvas (stripping EXIF/GPS) and re-encodes as JPEG (long edge ≤ 1200 px, aiming under ~500 KB). It stays in the browser’s `localStorage` and is not uploaded by itself.
- **AI paper reading (opt-in):** only when `SARVAM_API_KEY` is set **and** the visitor presses “काग़ज़ AI से पढ़वाइए / Read the paper with AI”, the browser posts the compressed JPEG to `POST /api/ai/document`. The route requires same-origin, a JSON-free multipart `Content-Type`, an opt-in rate limit (8 / 10 min / IP), a declared and actual size ≤ 8 MB, and JPEG or PNG magic bytes (`validateImageBuffer`; WebP is rejected → `415`). The server-fixed extraction schema and instructions live in code — the client cannot send a schema, prompt, URL or model id. The bytes are forwarded once to Sarvam Document AI and never written to disk or logged. `GET /api/ai/document?jobId=` accepts only ids matching `^[A-Za-z0-9][A-Za-z0-9_-]{5,79}$` and holds no server-side state beyond the upstream job.
- **AI audio:** `POST /api/ai/dictate` (primary) and `POST /api/ai/transcribe` (fallback) validate declared and actual size (≤ 2 MB), declared MIME and magic bytes (`src/lib/security/files.ts`) before forwarding to Sarvam. Nothing is written to disk. Audio is accepted only for the allowlisted formats, both routes are rate-limited, same-origin and disabled without a key. The optional `lang` form field is reduced to an allowlisted `"hi" | "en"` choice that only selects the fixed Sarvam `language_code` (`hi-IN` / `en-IN`); no client string reaches the outbound request.
- **Verified by:** unit tests for audio/image magic-byte checks and file-size limits, Document AI route validation and job-id validation; E2E tests uploading a spoofed PNG, a disallowed text file and a real PNG (no `/api/ai/*` request without a key and without a button press).

### 2.5 SSRF
- **Control:** no endpoint fetches a user-supplied URL. Outbound requests go only to fixed third-party hosts: Sarvam (`https://api.sarvam.ai`, overridable only via the server-side `SARVAM_API_BASE` env var — never user input), Turnstile (`https://challenges.cloudflare.com/turnstile/v0/siteverify`), and none for image handling. Contact-form tokens are signed locally (no callbacks or webhooks fetching URLs). The bilingual `lang` option on the AI routes is a `zod` enum (`"hi" | "en"`) that only switches a fixed `language_code` / fixed prompt wording; the translate route accepts only fixed language codes and two fixed model ids; the story, document and Sahayak routes accept no URL, model, prompt or schema fields. The `translate` route forwards only the visitor’s pasted text (≤ 4 000 chars, chunked) to Sarvam; `ask` forwards only the question (≤ 400 chars) + retrieved published pages. The single-time `PUT` upload URL used by the operator dubbing script comes from the Sarvam Dubbing API response and is used only by that CLI script, never by the app.
- **Verified by:** code review of `src/lib/ai/sarvam.ts`, the `/api/ai/*` route schemas and `src/lib/security/turnstile.ts`; unit tests for strict body validation and rejection of extra keys, unknown models and bad kinds.

### 2.6 BOLA / IDOR
- **Control:** admin APIs are all-or-nothing authenticated — every `/api/admin/*` handler (except `login`) calls `requireAdmin`/`requireAdminCsrf`; there is a single admin role and no object-level ownership model. Message/testimonial IDs are random (`randomId` with `crypto.randomBytes`) and never used to grant access without a valid session. Unauthenticated calls to protected admin endpoints receive 401 with no data; the session probe `GET /api/admin/session` answers `200 {ok:true, authenticated:false}` (no user data, `Cache-Control: no-store`) so the login screen loads without a console error. The session probe never issues a session or CSRF token unless a valid HttpOnly cookie is present. There is no public API to read a case; cases never leave the browser.
- **Verified by:** E2E test that every admin GET without a session returns 401 and leaks no message/testimonial payload; admin routes are also disallowed in `robots.txt`, marked `noindex` in metadata and given `X-Robots-Tag: noindex, nofollow` under `/api/*`.

### 2.7 Rate limiting
- **Control:** SQLite-backed fixed-window limiter (`src/lib/security/rate-limit.ts`) keyed by SHA-256 of `action:identity`. Limits:

  | Action | Limit |
  | --- | --- |
  | Contact submit | 5 / hour / IP |
  | Contact token | 60 / 10 min / IP |
  | Admin login | 10 / 15 min / IP **and** 5 / 15 min per hashed email |
  | AI dictate | 12 / 10 min / IP |
  | AI transcribe | 12 / 10 min / IP |
  | AI speak | 40 / 10 min / IP |
  | AI structure | 20 / 10 min / IP |
  | AI document upload | 8 / 10 min / IP |
  | AI document poll | 150 / 10 min / IP |
  | AI decide (Prism) | 20 / 10 min / IP |
  | AI translate | 20 / 10 min / IP |
  | AI ask (Sahayak) | 15 / 10 min / IP |
  | Voice agent tool webhook | 120 / 10 min / IP (in addition to the shared secret) |

  Exceeded limits return `429` with a `Retry-After` header and a Hindi message. Expired buckets are cleaned opportunistically. `getClientIp` trusts `CF-Connecting-IP` / `X-Forwarded-For` / `X-Real-IP` only when `TRUST_PROXY_HEADERS=1` (or non-production) and validates the IP’s format; otherwise it returns `"shared"`. On managed platforms (detected from `VERCEL` / `RENDER` env vars) it uses only platform-controlled headers: `x-vercel-forwarded-for` on Vercel, the right-most `x-forwarded-for` hop on Render (with `x-real-ip` fallback); a client-supplied `CF-Connecting-IP` is ignored there. `x-vercel-forwarded-for` is stripped/overwritten at Vercel’s edge; Render appends the client IP to `x-forwarded-for`. Both paths are covered by unit tests in `tests/unit/security.test.ts`.
- **Important deployment note:** without `TRUST_PROXY_HEADERS=1` behind a trusted proxy, all visitors share one bucket (availability risk, not bypass). With it, add Cloudflare edge rate limits as described in `docs/DEPLOYMENT.md` so a distributed attacker is limited before reaching the app.
- **Verified by:** unit tests for limit blocking, retry-after, per-identity isolation, window reset and hash-only storage.

### 2.8 Password hashing
- **Control:** scrypt via `node:crypto` with random per-password salt (`src/lib/security/passwords.ts`), stored as `scrypt$N$r$p$salt$hash`; verification uses constant-time comparison. Unknown emails still run a dummy scrypt verification to reduce timing differences (`dummyVerify`). Password strength requires 12–128 characters and at least 3 of 4 character classes.
- **Verified by:** unit tests for round-trip verification, wrong password, malformed hash, salt uniqueness and strength rules.

### 2.9 Multi-factor authentication
- **Control:** TOTP (RFC 6238, SHA-1, 6 digits, 30 s) is mandatory for admin login. `generateTotp`/`verifyTotp` in `src/lib/security/totp.ts` accept only ±1 step and reject codes at or below `totp_last_step` (replay prevention). Secrets are 20 random bytes in base32. Login requires email + password + a fresh code; failure uses one generic message (`INVALID_CREDENTIALS`) for wrong email, password or code.
- **Verified by:** unit tests against the RFC 6238 SHA-1 test vector, ±1-step acceptance, replay rejection and wrong-secret rejection; E2E login with a TOTP generated independently in the test helper.

### 2.10 Server-side permission checks
- **Control:** authorisation is enforced in route handlers through `requireAdmin` / `requireAdminCsrf`, never in client code. The admin UI hiding controls is cosmetic; every PATCH/DELETE/POST re-checks session + CSRF on the server.
- **Verified by:** E2E and unit tests calling the API directly without a session/CSRF.

### 2.11 Row-level security or equivalent
- **Control:** this project uses SQLite directly with no client-reachable database. The equivalent of RLS is: (a) all database access happens in server-only modules (`src/lib/db.ts` and callers, none imported by client components); (b) every admin read/write passes through session checks; (c) the database file lives on the server filesystem with restricted permissions. Browser storage holds no admin data at all.
- **Verified by:** module import graph review; the admin session cookie is HttpOnly so scripts cannot read it.

### 2.12 JWT or better for session tokens
- **Control:** no JWTs. Admin sessions are opaque 256-bit random tokens (`randomToken(32)`), stored server-side **only as SHA-256 hashes** in `admin_sessions`, expiring after 8 hours. `SameSite=Strict` + `HttpOnly` + `Secure` (in production). Logout deletes the server-side row, so a copied cookie is immediately useless. Contact-form tokens are HMAC-signed short-lived blobs (not auth tokens) with a minimum age of 1.5 s and maximum age of 2 h.
- **Verified by:** unit tests asserting the stored row id equals `sha256(token)` and differs from the token, expiry handling, session destruction, and token tamper/expiry checks.

### 2.13 API keys and secrets stay server-side
- **Control:** `SARVAM_API_KEY`, `SARVAM_TTS_SPEAKER`, `SARVAM_API_BASE`, `VOICE_AGENT_TOOL_SECRET`, `TURNSTILE_SECRET_KEY`, `APP_SECRET`, `VIVUS_ADMIN_PASSWORD` and `TURNSTILE_EXPECTED_HOSTNAME` are read only in server code and never exposed through `NEXT_PUBLIC_*`. The browser learns only booleans from `/api/ai/status` (never the key, secret, speaker override or base URL) and the public Turnstile site key. `/api/voice/tool` compares the presented secret (`x-vivus-tool-secret` or `Authorization: Bearer …`) with `VOICE_AGENT_TOOL_SECRET` using a timing-safe hash comparison and fails closed (`503`) when the env var is missing or shorter than 16 characters. `.env*` files are git-ignored and `.env.example` contains no real values.
- **Verified by:** grep of `NEXT_PUBLIC_` usage in `src/` (only site URL, GA ID, Turnstile site key, support email, GSC verification).

### 2.14 No auth tokens in localStorage / sessionStorage
- **Control:** the admin page keeps the CSRF token in component state only (memory). Everything sensitive is in an HttpOnly cookie. `localStorage` contains only the local case (`vivus.case.v1`), cookie consent choice (`vivus.cookieConsent.v1`) and text-size preference (`vivus.textSize`). The Hindi/English choice is **not** stored in the browser at all — it is part of the URL (`/en/...` vs. the original paths, including `/case` ↔ `/en/case`), so the bilingual feature adds no storage key and no new client-side state to protect. The same language-neutral case record is shared by both case routes; switching language does not duplicate or merge cases.
- **Verified by:** E2E assertions that `localStorage`/`sessionStorage` have no admin keys after login, that `document.cookie` does not expose the session, and that saved case keys contain no token-like entries.

### 2.15 HttpOnly cookies
- **Control:** `vivus_admin_session` is set with `httpOnly: true`, `sameSite: "strict"`, `secure: NODE_ENV === "production"`, `path: "/"`, `maxAge: 8h` (`sessionCookieOptions` in `src/lib/admin.ts`). Logout clears it with `maxAge: 0`.
- **Verified by:** E2E cookie inspection (HttpOnly, SameSite=Strict) and unit tests of session lifecycle.

### 2.16 No default credentials
- **Control:** the schema starts with zero admin users. There is no seeded account, no hardcoded fallback password and no default TOTP secret. The only way to create an admin is `npm run admin:create` on the server with database access; it enforces strong passwords, refuses duplicates, and generates a fresh TOTP secret. The E2E throwaway admin exists only in `tests/e2e/.tmp/e2e.db` created by `scripts/e2e-prepare.ts`.
- **Verified by:** unit tests for `authenticateAdmin` (unknown email and wrong factors fail with a generic 401), inspection of the schema (no seed rows), and the admin CLI smoke test creating the first account in a throwaway database; the E2E suite seeds its own throwaway account only inside `tests/e2e/.tmp/`.

### 2.17 Strict CORS
- **Control:** no `Access-Control-Allow-Origin` header is ever emitted by app code; there is no CORS preflight handling and no wildcard origin. Browsers therefore block cross-origin reads, and cross-origin state-changing requests are rejected by the same-origin guard. CSP also restricts `connect-src` to self, GA and Turnstile only.
- **Managed-hosting note (observed live 28 Dec 2026):** Vercel’s edge adds `access-control-allow-origin: *` to **public prerendered static files** (`/`, `/en`, `/robots.txt`, `/sitemap.xml`, `/og-image.png`). That is Vercel’s CDN behaviour for public static content, not an app header — no file in this repo sets it. Vercel function responses (`/api/*`) and all Render responses carry **no** `access-control-allow-origin`; a cross-origin `POST /api/ai/structure` on the live Vercel URL returns `403 CROSS_ORIGIN`, and only unauthenticated public content is affected by the static header. Render sends the app’s own headers unchanged.
- **Verified by:** E2E assertions that responses on `/`, `/api/contact/token`, and APIs contain no `access-control-allow-origin`, and that cross-origin POST/PATCH return 403 `CROSS_ORIGIN`.

### 2.18 Webhook signature verification
- **Status:** not applicable in the current product — Vivus receives no inbound webhooks. No route accepts callbacks or event payloads.
- **If you add one later:** verify the provider’s HMAC signature over the raw request body in constant time (`crypto.timingSafeEqual`), check timestamps for replay (e.g. ≤ 5 minutes), and restrict the route to the provider’s IPs. The existing `signToken`/`verifySignedToken` in `src/lib/security/crypto.ts` show the pattern used for the contact form token.

### 2.19 Source maps and build artefacts
- **Control:** `productionBrowserSourceMaps: false` in `next.config.ts`; `poweredByHeader: false`. No source maps or server-only code are shipped to the browser. `.next/` is ignored by git.
- **Verified by:** config inspection and production build output.

### 2.20 Production logging
- **Control:** API error handling logs only `[api] unexpected <ErrorName>` — never request bodies, headers, message content, email addresses, tokens or keys. Client error boundary logs only `error.name`. Sarvam warnings log only `[sarvam] upstream status <N>`, `[sarvam] request timed out` or `[sarvam] request failed (<ErrorName>)` — never paths with ids, bodies, headers, prompts, user text, audio, images or keys. Turnstile logs only hostname mismatch. No analytics or logs include case data (which is never stored on Vivus’s server and is never sent to analytics). Raw IPs are never stored in the rate-limit table.
- **Residual:** reverse-proxy access logs (Cloudflare/nginx) will contain client IPs and request paths by standard practice; configure retention accordingly. Do not enable request-body logging for `/api/*` in Cloudflare or nginx.

### 2.21 Dependency audit
- **Control:** `npm audit` reports **0 vulnerabilities** at the time of writing. Dependencies are deliberately minimal (Next, React, lucide-react, zod, fontsource packages, official `sarvamai` SDK; animation: `motion`, `gsap` 3.15.1, `three`, `lottie-web`; dev: TypeScript, ESLint, Vitest, tsx, Playwright, Tailwind CSS v4 + `@tailwindcss/turbopack` for the scoped showcase utilities).
- **Animation libraries are first-party bundles:** Motion, GSAP, Three.js and the Lottie light player are compiled into self-hosted Next.js chunks. No CDN, no remote script, no remote JSON/font fetch. GSAP 3.15.1 is used under its standard free license; its ScrollTrigger plugin is bundled locally.
- **Re-run before launch:** `npm audit` and `npm outdated`; apply patch/minor updates and re-run `npm run check` and `npm run test:e2e`.

---

## 3. HTTP security headers

Set globally in `next.config.ts` and verified in E2E:

| Header | Value |
| --- | --- |
| `Content-Security-Policy` | see §5 |
| `Strict-Transport-Security` | `max-age=63072000; includeSubDomains; preload` |
| `X-Content-Type-Options` | `nosniff` |
| `X-Frame-Options` | `DENY` |
| `Referrer-Policy` | `strict-origin-when-cross-origin` |
| `Permissions-Policy` | `camera=(), microphone=(self), geolocation=(), payment=(), usb=()` |
| `Cross-Origin-Opener-Policy` | `same-origin` |
| `Cross-Origin-Resource-Policy` | `same-origin` |
| `X-DNS-Prefetch-Control` | `off` |
| `Cache-Control` (on `/api/*`) | `no-store, max-age=0` |
| `X-Robots-Tag` (on `/api/*`) | `noindex, nofollow` |

`X-Powered-By` is disabled (`poweredByHeader: false`).

---

## 4. Input handling and abuse controls

- **Request bodies:** `readJsonBody`/`parseWith` require `Content-Type: application/json`, enforce a byte limit before and after reading (`16 KB` for contact, `4–8 KB` for admin mutations, `12 KB` for AI speak/structure, `32 KB` default), and reject malformed JSON. Zod schemas validate every field, with Hindi error messages mapped into a generic `details` object (no stack traces or internal messages).
- **Contact form layers:** same-origin check → per-IP limit (5/h) → schema (honeypot must be empty, consent required, email or phone required, lengths) → HMAC timing token (minimum 1.5 s, maximum 2 h, version + nonce) → optional Turnstile server verification (with optional hostname pinning) → insert. Honeypot values fail validation rather than silently succeeding, so bots get no success signal.
- **Admin login layers:** same-origin → rate limits per IP and per hashed email → JSON body limit → schema → dummy scrypt for unknown emails → scrypt verify → TOTP ±1 step with replay prevention. All failures map to 401 `INVALID_CREDENTIALS`.
- **Admin mutations:** session cookie → session row exists and not expired → CSRF header constant-time comparison. Testimonials require both attestations at the API level before a row can be stored or approved.
- **AI routes:** no key → `503 AI_NOT_CONFIGURED` before any network call; otherwise same-origin, rate limited, strict `zod` bodies (`.strict()`, no extra keys), audio/image validated by magic bytes, inputs length-capped, models/questions/schema fixed server-side, upstream errors mapped to short generic `ApiError`s (`402 AI_NO_CREDITS` not retried, `401/403` → `503 AI_AUTH`, `429` → `429 AI_BUSY`, timeouts → `504`, else `502`); upstream response bodies are never reflected to the client. AI output is re-validated (zod story schema, Document AI field allowlist with length caps and no phone extraction, Sahayak citations filtered to the retrieved published ids, Prism confidence gate ≥ 0.9) and shown as advisory only.
- **Voice agent webhook (`/api/voice/tool`):** the only write route without a same-origin check, because the caller is Sarvam’s voice-agent platform, not a browser. It is gated by a ≥16-char shared secret in a header (timing-safe comparison), fails closed when unconfigured, is rate limited (120 / 10 min / IP), validates its body strictly, and returns only deterministic replies built from published content (or a grounded Sahayak answer). It cannot read or change any case, contact message or admin data. Put an edge rate limit in front of it.
- **Client-side input:** form fields have `maxLength` and are re-validated on the server. The local case parser never executes anything; user content is rendered as text.

---

## 5. Content-Security-Policy notes

Current production policy (`next.config.ts`):

```
default-src 'self';
script-src 'self' 'unsafe-inline' https://www.googletagmanager.com https://challenges.cloudflare.com;
style-src 'self' 'unsafe-inline';
img-src 'self' data: blob: https://www.google-analytics.com https://*.google-analytics.com;
font-src 'self';
connect-src 'self' https://www.google-analytics.com https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com;
media-src 'self' blob:;
worker-src 'self' blob:;
frame-src https://challenges.cloudflare.com;
object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'; manifest-src 'self'
```

Why `'unsafe-inline'` is present:

- `script-src`: Next.js App Router streams inline hydration/flight scripts. Removing `'unsafe-inline'` without a nonce breaks the app. XSS risk is mitigated by never rendering user HTML (React escaping, one static JSON-LD block with `<` escaped) and by same-origin-only APIs.
- `style-src`: React inline `style` attributes (progress rings, dynamic widths) and Next font CSS variables require inline styles.

**Upgrade path to a nonce-based CSP:** add `middleware`/`proxy.ts` that generates a per-request nonce, sets `Content-Security-Policy` with `script-src 'self' 'nonce-…' 'strict-dynamic' https://www.googletagmanager.com https://challenges.cloudflare.com`, pass the nonce to `<Script nonce>`/analytics and Turnstile script loaders, and opt the affected routes into dynamic rendering. That trades static prerendering (currently all public pages are static with daily revalidate) for stricter CSP; document the trade-off and test with `npm run test:e2e`.

Third-party origins are enumerated explicitly (GA only when configured, Turnstile only when configured). If you add another integration, update the policy and `docs/DEPLOYMENT.md`.

**Bilingual pages (`/en/...`, including `/en/case`):** the English routes required **no CSP, header or origin changes**. They are statically prerendered from the same components (including the case app shell, the 12th static page), served with the same security headers (`next.config.ts` applies them to every route), use the same self-hosted fonts and introduce no external requests or inline scripts. Client-side JS in the language layer only sets `document.documentElement.lang` on route changes and the tab title of the English 404 page; the contact form passes `language: "hi" | "en"` to the already-allowed Turnstile widget when Turnstile is configured. The language toggle is a same-origin `<Link>`; all translated text lives in static source files (no user input is ever interpolated into `href` or `hreflang`). The English case app sends `lang` to the AI routes (`/api/ai/dictate`, `/transcribe`, `/speak`, `/structure`, `/document`, and as `lang` on `/api/ai/ask`; `/api/ai/translate` sends fixed `hi-IN`/`en-IN` codes) after same-origin checks; the value is allowlisted to `hi`/`en`, passes through `assertSameOrigin` + rate limits, and only selects the `language_code`/fixed prompt wording — no new origin, header, file handling or storage is introduced. Outbound API messages remain Hindi-only on the wire; the English contact form and English case app never display raw server error text and map error codes / use local language-specific messages instead. Case input is still rendered only through React (no HTML injection), and the English parser/template outputs are plain strings used as text.

**Sarvam suite panels (Sahayak, AI paper reading, translate, Prism advisories, Dictate/Saaras/Bulbul):** these required **no CSP, header or origin changes**. The browser talks only to same-origin `/api/ai/*` routes; audio returned by `/api/ai/speak` is played from an in-memory object URL, the document photo is read client-side as a data URL, and no Sarvam host, script, frame, font or websocket is contacted by the browser. `connect-src 'self'` is unchanged; the Sarvam SDK runs only in the Node.js server. The new UI panels render only server-returned booleans/strings through React text nodes (no HTML injection), and E2E tests confirm 360px layouts with the panels visible make no unexpected requests and log no console errors.

**Home page motion showcase:** adding Motion, GSAP ScrollTrigger, Three.js and Lottie required **no CSP changes**. Their code ships in same-origin chunks (`script-src 'self'`), their styling uses inline style attributes already allowed by `style-src 'unsafe-inline'`, the Lottie waveform is a locally bundled JSON import (no `connect-src` origin), icons and geometry are inline SVG/canvas, and no `eval`/`new Function` is used. The existing reduced-motion CSS also neutralises the marquee; the JS-driven effects check `prefers-reduced-motion` themselves (see `docs/DESIGN.md`). E2E confirms the home page loads with zero console errors and that the CSP header is unchanged.

---

## 6. Privacy-by-design notes

- **Data minimisation:** no accounts for families, no server-side case storage, no raw IPs, no analytics before consent, no contact-form data in logs.
- **Local-first:** the case is in `localStorage`; the UI tells users it is saved “इसी फ़ोन में” and lets them delete it. Sample data is always marked “नमूना — डेमो”.
- **Photos:** metadata (EXIF/GPS) stripped client-side by canvas re-encoding; never uploaded by themselves. Only an explicit “read with AI” press (when a key is configured) sends the compressed JPEG once to Sarvam Document AI; Vivus does not store it.
- **AI data flow:** with a key set, the story text, audio, pasted paper text, photo (only on button press) and Sahayak questions are forwarded to Sarvam for the single requested job and not stored on Vivus’s server; `/privacy` and `/suraksha` describe each flow. Without a key nothing leaves the browser; the only background call is `GET /api/ai/status`.
- **No fabricated social proof:** testimonials require both consent and truthfulness attestation before they can be stored or published.
- **Out of scope by design:** automatic portal submission, Aadhaar verification, legal advice, payments. The product never asks for Aadhaar numbers, bank account numbers or OTPs.
- **Third-party disclosure:** `/privacy` explains storage, the optional AI layer and contact handling. Review it with your legal owner before launch.

---

## 7. Residual risks and pre-launch actions

1. **Real credentials:** Turnstile verification, GA loading with a real ID and GSC verification are implemented but could only be exercised structurally (unit-level / with keys absent) — verify in staging per `docs/DEPLOYMENT.md`. **Sarvam AI was live-smoke-tested on 27 Dec 2026 with a real key** on localhost (all main AI routes, the secret-gated `/api/voice/tool` 401/200 paths, and a headless-Chrome `/case` walkthrough); error mapping and key-less degradation remain unit-tested with a stubbed `fetch`, and the key-less UI is covered by E2E. Still unverified live: `402` empty credits, `401/403` bad key, `429` busy, and behaviour under load — see `docs/SARVAM.md` §7.
2. **Rate-limit identity depends on deployment:** set `TRUST_PROXY_HEADERS=1` only behind a trusted proxy, and add Cloudflare WAF/rate limiting. The in-app limiter is per-instance and stored in SQLite.
3. **CSP `'unsafe-inline'` for scripts:** see §5 for the nonce upgrade path.
4. **Admin surface:** single role, no password reset flow, no audit log of admin actions. Acceptable for a small team; add an append-only admin audit log and per-user accounts before scaling the team. Failed and successful logins are rate-limited but not logged with identifiers (by design); consider logging admin login events (without secrets) if you need forensics.
5. **Content accuracy:** procedural claims about Haryana’s correction process are unverified against an official source and are labelled as such. Do not remove those labels without expert confirmation.
6. **Backups:** contain contact messages and admin TOTP secrets; store encrypted/access-controlled.
7. **Denial of service:** audio uploads are capped at 2 MB, paper photos at 8 MB, text inputs are length-capped, and every AI route is rate-limited per IP — but upstream AI latency (up to 60 s for Document AI) holds a server request open, and a single-instance Node process can still be saturated. Cloudflare in front and edge rate limits on `/api/ai/*` and `/api/voice/tool` are part of the baseline, not optional. The `/api/voice/tool` webhook is the only route without a same-origin check: if `VOICE_AGENT_TOOL_SECRET` is ever leaked, rotate it in the Sarvam dashboard and the env together; the worst a holder can do is consume the voice-tool and Sahayak rate limits (no data access).
8. **Dependency drift:** re-run `npm audit` and upgrade on a schedule; pin via `package-lock.json`.

---

## 8. Reporting a vulnerability

Until a real security contact is configured (`NEXT_PUBLIC_SUPPORT_EMAIL` or a dedicated page), report issues privately to the project owner. Do not open public issues containing exploit details, personal data from the contact inbox, or admin secrets. When a domain and mailbox exist, add a `/.well-known/security.txt` with a `Contact:` and `Expires:` field.
