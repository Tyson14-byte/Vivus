# Deployment guide

This guide takes Vivus from the local build to a public HTTPS site. Sections 1–11 describe a **self-hosted** deployment (a Linux server with a persistent disk and a Cloudflare-fronted domain); none of that path has been executed against real domain/Cloudflare credentials — no custom domain, Cloudflare zone, GA4 property, Search Console property or support inbox is configured. Section 12 covers **managed hosting on Vercel and Render**, which have both been deployed and smoke-tested with a real Sarvam key (see §12 for the live URLs, caveats and what was verified).

---

## 1. What you need

| Item | Notes |
| --- | --- |
| Linux server or container host | 1 small instance is enough for the pilot (single instance — see §9) |
| Node.js **22.5+** (24 LTS or newer recommended) | `node:sqlite` is built in; no native compile step |
| A persistent disk | SQLite database + `-wal`/`-shm` files |
| Domain + Cloudflare account | Proxy ON for HTTPS, HSTS is sent by the app |
| Optional: Cloudflare Turnstile keys | Contact form spam protection |
| Optional: GA4 measurement ID | Loads only after consent |
| Optional: Search Console property | For sitemap submission and indexing |
| Optional: a monitored support inbox | Shown only if configured |
| Optional: Sarvam AI API key | Server-side voice (Dictate / Saaras / Bulbul), story structuring, Document AI, Prism hints, translation and Sahayak Q&A. Without it every AI feature is off — see `docs/SARVAM.md`. |

> Keep `devDependencies` installed on the server: `next build` needs TypeScript/ESLint, and `npm run admin:create` runs through `tsx`. Alternatively run `admin:create` on a machine that has them and copy the SQLite file (do not do this while the server is running; see §7).

---

## 2. Environment variables

Create `.env.production` (or set these in your process manager / host panel). Next.js inlines `NEXT_PUBLIC_*` values **at build time**, so set them before `npm run build` and rebuild whenever they change.

| Variable | Required | Value in production |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://your-real-domain.example` (no trailing slash). Canonicals, sitemap, robots, OG URLs and JSON-LD use it. |
| `APP_SECRET` | Yes | `openssl rand -hex 32` — 32+ random bytes. Rotating it invalidates only in-flight contact-form tokens. |
| `VIVUS_DB_PATH` | Yes | e.g. `/var/lib/vivus/vivus.db` on the persistent disk. |
| `TRUST_PROXY_HEADERS` | Yes behind a proxy | `1` only when a trusted proxy (Cloudflare/nginx/Caddy) overwrites `CF-Connecting-IP` or `X-Forwarded-For`. Without it all visitors share one rate-limit bucket. |
| `NEXT_PUBLIC_GA_ID` | Optional | `G-XXXXXXXXXX`. Analytics loads only after the visitor opts in. |
| `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` | Optional | HTML-tag token from Search Console; DNS TXT verification is preferred and needs no env var. |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Optional | Both from the same Turnstile widget. Server-side verification runs only when the secret is present. |
| `TURNSTILE_EXPECTED_HOSTNAME` | Recommended with Turnstile | e.g. `vivus.example` — checked against the `hostname` in Cloudflare's `siteverify` response. |
| `NEXT_PUBLIC_SUPPORT_EMAIL` | Optional | A real, monitored inbox. Leave unset rather than showing a placeholder. |
| `SARVAM_API_KEY` | Optional | Server-side only. Without it the app uses browser voice + local text parsing and every AI feature stays off (`503 AI_NOT_CONFIGURED`). With it, the full optional Sarvam suite is enabled — see `docs/SARVAM.md`. |
| `SARVAM_TTS_SPEAKER` | Optional | Bulbul speaker override for both languages (`^[a-z0-9][a-z0-9_]{2,63}$`). Empty = per-language defaults `aparna_hi_customer` (Hindi) and `simran_en_customer` (English). |
| `SARVAM_API_BASE` | No | Leave unset (default `https://api.sarvam.ai`). Override only for a trusted egress proxy. |
| `VOICE_AGENT_TOOL_SECRET` | Optional | Shared secret (16+ chars) for the Sarvam Voice Agent tool webhook `/api/voice/tool`. Empty = webhook returns `503 VOICE_AGENT_NOT_CONFIGURED`. |

Never commit `.env*` files. Never prefix a secret with `NEXT_PUBLIC_`.

---

## 3. Build and start

```bash
# on the server, from the project directory
npm ci
npm run check        # lint + typecheck + 193 unit tests + production build
npm run start -- -H 127.0.0.1 -p 3000
```

- Bind `next start` to `127.0.0.1` so only the reverse proxy is reachable from the internet.
- Serve exclusively over HTTPS. The app sends HSTS (`max-age=63072000; includeSubDomains; preload`) on every response, so enable TLS before exposing the domain.
- `npm run build` output should show all routes as expected: every public page in Hindi (`/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case`) and English (`/en`, `/en/kaise-kam-karta-hai`, `/en/suraksha`, `/en/madad`, `/en/privacy`, `/en/case`) is static with a daily revalidate (12 pages), `/admin` is static noindex, API routes are dynamic, and no build-time errors should appear.

### systemd unit example

```ini
# /etc/systemd/system/vivus.service
[Unit]
Description=Vivus (Next.js)
After=network.target

[Service]
Type=simple
User=vivus
Group=vivus
WorkingDirectory=/opt/vivus
EnvironmentFile=/opt/vivus/.env.production
ExecStart=/usr/bin/env npm run start -- -H 127.0.0.1 -p 3000
Restart=always
RestartSec=3
# hardening
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=/var/lib/vivus

[Install]
WantedBy=multi-user.target
```

Set `VIVUS_DB_PATH=/var/lib/vivus/vivus.db` and make `/var/lib/vivus` writable by `vivus`.

---

## 4. Reverse proxy, HTTPS and Cloudflare

### Option A — Cloudflare proxy in front of nginx

1. Put the domain on Cloudflare (proxied, orange cloud) and set SSL/TLS mode to **Full (strict)**.
2. Install a Cloudflare Origin Certificate (or Let’s Encrypt) on nginx.
3. nginx terminates TLS and forwards to `127.0.0.1:3000`, overwriting forwarded headers.

```nginx
server {
    listen 443 ssl http2;
    server_name your-real-domain.example;

    ssl_certificate     /etc/ssl/certs/vivus-origin.pem;
    ssl_certificate_key /etc/ssl/private/vivus-origin.key;

    # Do not log query strings or request bodies; default access logs are fine.
    client_max_body_size 12m;   # /api/ai/document allows up to 8 MB image + multipart overhead (audio routes cap at 2 MB)

    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        # The app trusts CF-Connecting-IP first; nginx overwrites X-Forwarded-For too.
        proxy_set_header X-Forwarded-For $remote_addr;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_read_timeout 120s;
    }
}

server {
    listen 80;
    server_name your-real-domain.example;
    return 301 https://$host$request_uri;
}
```

Set `TRUST_PROXY_HEADERS=1`. **Only** do this when the app’s port is unreachable except through this proxy; otherwise visitors could spoof `X-Forwarded-For` to bypass rate limits.

### Option B — Cloudflare Tunnel

Run `cloudflared tunnel` on the host pointing at `http://127.0.0.1:3000`. Cloudflare overwrites `CF-Connecting-IP`; set `TRUST_PROXY_HEADERS=1`.

### Cloudflare dashboard checklist

| Setting | Value |
| --- | --- |
| SSL/TLS | Full (strict); Always Use HTTPS ON; Automatic HTTPS Rewrites ON; HSTS is already sent by the app (avoid double HSTS conflicts) |
| Speed → Optimization | Leave Rocket Loader **OFF** (it rewrites scripts and conflicts with the strict CSP); Brotli ON is fine |
| Caching | Do not cache `/admin`, `/api/*`, or HTML containing dynamic state; static `/_next/static/*` and `/og-image.png` are fine |
| WAF → Custom rules / Rate limiting | Add edge rate limits for `/api/contact` (e.g. 10 requests / 10 min / IP), `/api/contact/token` (e.g. 30 / 10 min), `/api/admin/login` (e.g. 10 / 15 min), all `/api/ai/*` routes and `/api/voice/tool` (e.g. 30 / 10 min / IP; the tool webhook is secret-gated, not same-origin). The app also enforces its own limits in SQLite. |
| Security → Bots | Bot Fight Mode may be enabled; it does not break Turnstile |
| Scrape Shield → Email Address Obfuscation | Either value is fine; the only public email is the configured support address |

### Turnstile

1. Cloudflare dashboard → Turnstile → Add widget for the production hostname.
2. Put the **site key** in `NEXT_PUBLIC_TURNSTILE_SITE_KEY` and the **secret key** in `TURNSTILE_SECRET_KEY`; set `TURNSTILE_EXPECTED_HOSTNAME` to the hostname.
3. Rebuild (site key is inlined at build time) and restart.
4. Verify: the widget appears in the contact form; submitting without completing it returns a Hindi “सुरक्षा जाँच” message. The server calls `siteverify` and checks the returned hostname.
5. If the keys are absent, Turnstile is skipped and the signed timing token (minimum 1.5 s, maximum 2 h), honeypot, same-origin check and 5/hour/IP limit still apply. Do not run a public launch without Turnstile plus the Cloudflare edge limits.

---

## 5. Google Analytics 4 and cookie consent

1. Create a GA4 web data stream and copy the measurement ID (`G-…`).
2. Set `NEXT_PUBLIC_GA_ID`, rebuild, restart.
3. Behaviour to verify: on first visit **no** request is made to `googletagmanager.com` or `google-analytics.com`; the cookie notice offers “सिर्फ़ ज़रूरी” and “एनालिटिक्स की अनुमति”. Only after the visitor allows analytics is `gtag.js` injected (`anonymize_ip: true`). Revoking consent sets `ga-disable-<ID>` to `true` and reloads no scripts.
4. The footer button (“कुकी पसंद”) reopens preferences. The consent choice is stored in `localStorage` under `vivus.cookieConsent.v1`, not in a cookie.
5. Update `/privacy` if your legal review requires a different retention statement or a cookie table. The page currently explains essential storage, the consent-gated analytics, that the case stays on the device, and — when a Sarvam key is configured — each opt-in AI flow that forwards a specific item to Sarvam (see `docs/SARVAM.md` §4). If you deploy **without** `SARVAM_API_KEY`, review the AI paragraphs and remove them or state that AI features are disabled.

> GA4 is optional. Leaving `NEXT_PUBLIC_GA_ID` empty means no Google script is ever loaded, and the banner says only essential storage is used. If you use another analytics tool or Cloudflare Web Analytics, add its origins to the CSP in `next.config.ts` and gate it the same way.

---

## 6. Search Console, sitemap and social previews

1. Add the domain property in Google Search Console. DNS TXT verification is recommended and needs no rebuild. If you prefer the HTML tag, set `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION` before building.
2. After deploy, submit `https://your-real-domain.example/sitemap.xml`. It lists the 12 public URLs — six Hindi pages (`/`, `/kaise-kam-karta-hai`, `/suraksha`, `/madad`, `/privacy`, `/case`) and their six English counterparts under `/en/...` (including `/en/case`) — with `lastmod` taken from `LAST_REVIEWED_ISO` in `src/lib/site.ts` (update that date when content materially changes and rebuild). Every bilingual pair, including `/case` ↔ `/en/case`, also emits `hreflang` alternates (`hi-IN`, `en-IN`, `x-default` → Hindi) and a self-referencing canonical. A single domain property in Search Console covers both languages.
3. `robots.txt` allows the public pages (Hindi and `/en/...`) and disallows `/admin`, `/admin/` and `/api/`; check that it references the production host.
4. Preview the social card: `https://your-real-domain.example/og-image.png` (1200×630). It is generated by `node scripts/generate-assets.mjs`. The artwork is Hindi-only; the English pages (including `/en/case`) still share this image, with `og:locale=en_IN` and English title/description.
5. All metadata derives from `NEXT_PUBLIC_SITE_URL`, so ensure it is `https://` with no trailing slash and **rebuild** after changing it — canonicals, `hreflang`, sitemap, robots, OG URLs and JSON-LD are baked into the static pages at build time.
6. Run Lighthouse on `/`, `/en`, `/case` and `/en/case` over HTTPS. Fonts are self-hosted with `font-display: swap`; images are static compressed assets.
7. Optional: have a Hindi/English editor proofread the public copy and the English case app (especially the English privacy policy and the English application-letter template), and add a professional English OG image if you want one card per language.
8. If `SARVAM_API_KEY` is configured, run the live smoke checklist in [SARVAM.md](SARVAM.md) §7 on `/case` and `/en/case` (Dictate / Saaras voice input, Bulbul read-aloud with the per-language default speakers, story structuring, Document AI paper reading + Prism hint, translation, Sahayak grounded/ungrounded and the `/api/voice/tool` webhook). Confirm both TTS speakers read naturally, or set `SARVAM_TTS_SPEAKER`.

---

## 7. SQLite: storage, backups, restore

The database file defaults to `./data/vivus.db`; in production set `VIVUS_DB_PATH` to a path on the persistent disk. The app creates the directory and runs in WAL mode. Files you will see: `vivus.db`, `vivus.db-wal`, `vivus.db-shm`.

What is stored: admin accounts (scrypt hashes, TOTP secrets), admin sessions (SHA-256 hashes only), contact messages, testimonials, and hashed rate-limit buckets. **Case data is never stored on the server.** Raw IP addresses are never stored.

### Backup (safe with WAL, while the server is running)

Use SQLite’s online backup so the result is consistent:

```bash
sqlite3 /var/lib/vivus/vivus.db ".backup '/var/backups/vivus/vivus-$(date +%F-%H%M).db'"
gzip /var/backups/vivus/vivus-$(date +%F-%H%M).db
```

Schedule this daily with cron or a systemd timer and keep copies off the host (encrypted or access-controlled, because the DB contains contact messages and TOTP secrets). `sqlite3` is available in `sqlite3` packages on Debian/Ubuntu/RHEL; if unavailable, `node -e` with `node:sqlite`’s `VACUUM INTO` works, but the `sqlite3 .backup` command is simplest.

### Restore

```bash
systemctl stop vivus
rm -f /var/lib/vivus/vivus.db-wal /var/lib/vivus/vivus.db-shm
gunzip -c /var/backups/vivus/vivus-YYYY-MM-DD-HHMM.db.gz > /var/lib/vivus/vivus.db
chown vivus:vivus /var/lib/vivus/vivus.db
systemctl start vivus
```

Keep the directory mode `750` and the file mode `640`, owned by the service user.

### Admin account lifecycle

```bash
cd /opt/vivus
npm run admin:create -- --email team@your-real-domain.example
```

- Uses `VIVUS_DB_PATH` from your environment (export it or load `.env.production`).
- Refuses duplicate emails and weak passwords (12+ characters, 3 of 4 classes: lower, upper, digit, symbol).
- Prints the TOTP setup key and an `otpauth://` URI once. Add it to your authenticator app; it is not shown again.
- To revoke an admin: delete their row in `admin_users` (sessions cascade) and remove the entry from the authenticator. To rotate TOTP, delete and recreate the account. There is no self-service password reset — by design, for a single-team pilot.
- Lost authenticator and no second admin: `sqlite3` access on the server is required; recreate the account with `npm run admin:create` after deleting the old row.

---

## 8. Optional Sarvam AI

Full details (suite map, models, endpoints, data flow, costs, smoke checklist) are in **[SARVAM.md](SARVAM.md)**. Short version:

1. Obtain an API key from Sarvam and set `SARVAM_API_KEY` (server-side only). Optionally set `VOICE_AGENT_TOOL_SECRET` (16+ chars) if you will connect a Sarvam Voice Agent to `/api/voice/tool`.
2. Rebuild and restart. `GET /api/ai/status` should now report every AI capability `true` (`voiceAgent` only with a valid secret). With a key the case app can use Dictate (`dictate-v1`) / Saaras (`saaras:v4`) voice input, Bulbul (`bulbul:v4-flash`) read-aloud, Sarvam 105B (`sarvam-105b`) story structuring, Document AI (`sarvam-vision-v1`) + Prism (`sarvam-prism`) paper reading, Prism mismatch hints, Mayura / Sarvam Translate translation and Sahayak grounded Q&A (Token Factory `embeddinggemma-2` + `sarvam-105b`). The live voice agent itself is configured in the Sarvam dashboard — see `sarvam/voice-agents/README.md`; Content Studio (`sarvam/content-studio/`) and Cowork (`sarvam/cowork/`) are operator playbooks only, and `npm run dub:shorts` is an operator-only Dubbing script.
3. Check Sarvam’s data-protection terms before sending real visitors’ audio, photos or text. Vivus forwards each item only for the job the visitor pressed a button for, stores none of it on its server, and discloses this on `/privacy` and `/suraksha`. Users can always type instead.
4. Costs and credits are yours to manage. Empty credits return `402` from Sarvam, which the app maps to `402 AI_NO_CREDITS` and **never retries**; set a budget alert in the Sarvam dashboard. The app rate-limits every AI route per IP (dictate 12 / 10 min, transcribe 12 / 10 min, speak 40 / 10 min, structure 20 / 10 min, document 8 / 10 min + poll 150 / 10 min, decide 20 / 10 min, translate 20 / 10 min, ask 15 / 10 min, voice tool 120 / 10 min) in addition to any edge limits.
5. Without a key, every AI endpoint returns `503 AI_NOT_CONFIGURED` before any network call; voice input relies on the browser Web Speech API, read-aloud on browser speech synthesis, the document step shows no AI card or translate panel, and the Help page shows the static Sahayak card.
6. The main live smoke test was completed on 27 Dec 2026 on localhost with a real key (see [SARVAM.md](SARVAM.md) §7). Before launch, repeat the “Still not verified live” items there on staging — especially `402` empty credits, `401/403` bad key, real phone photos, a real microphone clip, `/en/case` with live AI, and the dashboard Voice Agent / Dubbing run. Keep the key only in the server env, set a Sarvam budget alert, and never commit `.env.local`.

---

## 9. Scaling limits (read before increasing replicas)

The pilot architecture is a **single Node instance + local SQLite**:

- Rate limits, admin sessions and the contact inbox live in that SQLite file.
- Two instances on the same SQLite file are not supported (SQLite locking plus separate in-memory process state), and two instances with different files would not share rate limits or sessions.

If you need more than one instance: move sessions, rate limits and the inbox to a shared store (e.g. Postgres/Redis) or use a single instance behind Cloudflare with **Cloudflare WAF rate limiting** handling abuse at the edge. Cloudflare Turnstile and the signed timing token continue to work unchanged behind any number of replicas.

---

## 10. Upgrades and smoke tests

```bash
cd /opt/vivus
npm ci
npm run check                     # lint, typecheck, unit tests, build
systemctl restart vivus
curl -sS -o /dev/null -w '%{http_code}\n' https://your-real-domain.example/
```

Post-deploy smoke checklist (5 minutes):

1. `/` loads over HTTPS; `curl -sI https://your-real-domain.example/` shows `content-security-policy`, `strict-transport-security`, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`, `permissions-policy`, and **no** `x-powered-by` and **no** `access-control-allow-origin`.
2. `/robots.txt` and `/sitemap.xml` use the production domain; `/admin` and `/api/` are disallowed.
3. `/case?demo=1` (Hindi) and `/en/case?demo=1` (English) → document → facts → choose mismatch option → application → approve → print preview shows the sample watermark in the same language → submit → track → `.ics` downloads in the same language → close with checkbox → reload keeps the closed case. Use the header language toggle on `/en/case` to check that the same case opens on `/case` and back.
   Also check `/en`: its “Start your case” CTA must open `/en/case` (English), not `/case`.
4. `/madad`: send a test message with Turnstile; receive `VVS-XXXXXX`; it appears in `/admin` under “नए”; change to “पढ़ा हुआ”; reply to the test address; delete the test message afterwards.
5. `/admin`: login with TOTP works; wrong password/code shows a generic error; logout clears the session; `https://your-real-domain.example/admin` shows noindex and is absent from the sitemap.
6. Unknown URL returns HTTP 404 with the custom Hindi page; an unknown `/en/...` URL returns the English 404.
7. Consent: with GA configured, a fresh browser profile visits the site and DevTools Network shows no Google requests until “एनालिटिक्स की अनुमति” is clicked.
8. Optional: `curl` an `/api/contact` POST without a token → `TOKEN_EXPIRED`; with `Origin: https://evil.example` → `CROSS_ORIGIN`.

---

## 11. Pre-launch content review (not automatable)

- Have a Hindi-speaking reviewer read every public page and the generated letter for tone, grammar and regional comprehension (target: a first-time smartphone user in a Haryana village).
- Have someone with domain knowledge (or the department/helpline) confirm the procedural wording and the suggested document list. Until then, keep the visible “असत्यापित” and “कार्यालय में सत्यापन करें” notices.
- Replace “पहला पायलट अभी चल रहा है” only with real, consented and verified testimonials entered through `/admin`.
- Decide on a real support mailbox, add it as `NEXT_PUBLIC_SUPPORT_EMAIL`, and document response expectations.
- Share the privacy page and consent wording with whoever owns legal/compliance for the project.

---

## 12. Managed hosting: Vercel and Render (deployed 28 Dec 2026)

Vivus runs on both platforms with the same codebase and the same optional Sarvam AI key. Both deployments are **free-tier, single-instance pilots** and both have **ephemeral SQLite storage** — see the caveats below before relying on the contact inbox, `/admin` accounts or persistent rate limits.

| | Vercel | Render |
| --- | --- | --- |
| Live URL | <https://vivus-psi.vercel.app> | <https://vivus-tqpy.onrender.com> |
| Platform project | `vivus` (team `ember-3b25`), framework `nextjs`, Node `24.x` | `vivus` (`srv-dcouqct6e07s73c56iig`), Node runtime, region `singapore`, plan `free`, 1 instance |
| Deploy trigger | CLI deploy (`npx vercel@latest deploy --prod --yes`); the GitHub repo is not connected to the Vercel project for auto-deploy | `render.yaml` Blueprint is in the repo (`autoDeploy: true`); the live service was created through the Render API with **auto-deploy off**, so redeploy manually or connect the repo / turn auto-deploy on |
| Build / start | Next.js preset (`npm run build` / Vercel serverless functions) | `npm ci && npm run build` / `npm run start` |
| Health check | `GET /api/ai/status` | `GET /api/ai/status` (used by Render health checks) |
| Canonical origin source | `VERCEL_PROJECT_PRODUCTION_URL` in production, `VERCEL_URL` on previews (since `NEXT_PUBLIC_SITE_URL` is unset) | `RENDER_EXTERNAL_URL` (since `NEXT_PUBLIC_SITE_URL` is unset) |
| Client IP for rate limits | `x-vercel-forwarded-for` (set by Vercel; client-supplied `CF-Connecting-IP` is ignored) | right-most `x-forwarded-for` (set by Render's proxy; client-supplied `CF-Connecting-IP` is ignored) |
| Database | `/tmp/vivus.db` per function instance — **ephemeral**, not shared between instances | `data/vivus.db` on the **ephemeral** app filesystem — lost on every deploy, restart or spin-down |
| Sleep / cold start | Serverless; no idle sleep | Free plan spins down after ~15 min without traffic; the next request waits for a cold start (tens of seconds) |

### 12.1 Vercel

The Vercel project is linked locally via `.vercel/project.json` (git-ignored) and was deployed with the Vercel CLI. Production environment variables (sensitive where applicable):

| Variable | Value |
| --- | --- |
| `SARVAM_API_KEY` | real key, server-side only |
| `APP_SECRET` | 32-byte random hex (contact-form token signing) |
| `VOICE_AGENT_TOOL_SECRET` | random secret (enables `/api/voice/tool`) |
| `VIVUS_DB_PATH` | `/tmp/vivus.db` |
| `NEXT_PUBLIC_SITE_URL` | unset — the app derives `https://vivus-psi.vercel.app` from Vercel's system env vars |

Redeploy after code or env changes:

```bash
npx vercel@latest deploy --prod --yes
```

Vercel notes:

- The bundled filesystem is read-only, so `src/lib/db.ts` falls back to `/tmp/vivus.db` when `VERCEL === "1"`. Each function instance gets its own `/tmp`, and `/tmp` is wiped on cold start. That means **contact messages, admin accounts and rate-limit counters do not persist reliably on Vercel**. The public site, the local-first case app (browser `localStorage`) and the stateless AI proxy routes work normally. Use the self-hosted setup (§1–§10) or a shared database if you need `/admin` and the inbox in production.
- Static pages are prerendered at build time with the production origin, so canonicals, `og:url`, `robots.txt` and `sitemap.xml` point at `https://vivus-psi.vercel.app`. If you attach a custom domain, set `NEXT_PUBLIC_SITE_URL` to it and redeploy.
- Vercel's static edge responses carry an `access-control-allow-origin: *` header added by the platform for public prerendered files; no app code sets CORS headers, API/function responses do not carry it, and cross-origin `POST` to `/api/*` is rejected with `403 CROSS_ORIGIN`.
- To wire up continuous deployment from GitHub, import `https://github.com/Tyson14-byte/Vivus` in the Vercel dashboard (framework preset Next.js, Node 24.x) and copy the four environment variables above.
- **Deployment Protection (why Vercel may ask for a login):** the project has Vercel's default Standard Protection (`ssoProtection.deploymentType: "all_except_custom_domains"`, password protection off). The production alias `https://vivus-psi.vercel.app` is public by design; immutable deployment URLs such as `https://vivus-<hash>-ember-3b25.vercel.app` redirect to Vercel SSO (`vercel.com/sso-api`, “Protected by Vercel Authentication”) for team members only. The site's own login is `/admin` (email + password + TOTP). Do not switch protection to “All Deployments” or add password protection on production unless the site is meant to be private — it would block families from reaching the public pages.

Live smoke on 28 Dec 2026 (`https://vivus-psi.vercel.app`):

- `/`, `/en`, `/case`, `/en/case`, `/madad`, `/admin`, `/sitemap.xml`, `/robots.txt`, `/og-image.png` → `200`; `/nonexistent-page` → `404`; `robots.txt` / sitemap / canonical / `og:url` use `https://vivus-psi.vercel.app`.
- Security headers present: CSP, HSTS (`max-age=63072000; includeSubDomains; preload`), `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`, `permissions-policy`; no `x-powered-by`.
- `GET /api/ai/status` → all capabilities `true`, `provider: "sarvam"`.
- `GET /api/contact/token` → `200` with a signed token (`APP_SECRET` works); `POST` → `405` as designed; cross-origin `POST /api/ai/structure` → `403 CROSS_ORIGIN`.
- Live `POST /api/ai/structure` returned the expected fields (`fullName: "सुनीता देवी"`, `guardianName: "रामकुमार"`, `village: "खानपुर"`, `district: "सोनीपत"`, `pensionType: "वृद्धावस्था पेंशन"`, `age: null`, `pppId: null`, `phone: null`); live `POST /api/ai/ask` returned a grounded answer with a published source.
- Not exercised on Vercel: `/admin` login (no persistent DB), a real browser walkthrough of `/case` against the live origin, Turnstile/GA/GSC (not configured).

### 12.2 Render

`render.yaml` at the repo root is a Render Blueprint that provisions a free Node web service:

- **Blueprint path:** Render Dashboard → **New → Blueprint** → connect `https://github.com/Tyson14-byte/Vivus` (`main`) → Render reads `render.yaml` and prompts for `SARVAM_API_KEY` (set it; leave the optional empty vars blank). `APP_SECRET` and `VOICE_AGENT_TOOL_SECRET` are auto-generated by the Blueprint (`generateValue: true`).
- **Service settings (live):** build `npm ci && npm run build`, start `npm run start`, health check `/api/ai/status`, region `singapore`, plan `free`, 1 instance, Node runtime.
- **Environment variables (live):** `APP_SECRET`, `VOICE_AGENT_TOOL_SECRET`, `SARVAM_API_KEY` set; `SARVAM_TTS_SPEAKER` and `NEXT_PUBLIC_SITE_URL` empty (the app uses per-language voices and derives the origin from `RENDER_EXTERNAL_URL`).
- `RENDER=true` is detected automatically by `getClientIp()` so rate limiting keys on Render's right-most `x-forwarded-for` hop; `RENDER_EXTERNAL_URL` is the canonical fallback used when `NEXT_PUBLIC_SITE_URL` is unset.

Render notes and caveats:

- **Free plan = ephemeral disk.** The SQLite file at `data/vivus.db` (contact messages, admin users, rate-limit buckets, admin sessions) is wiped on every deploy, manual restart or spin-down. The site, local-first case app and stateless AI routes are unaffected. For a persistent inbox/admin, upgrade the service to **Starter** (paid) and uncomment the `disk:` block + `VIVUS_DB_PATH=/var/data/vivus.db` lines in `render.yaml` (or add a disk mounted at `/var/data` in the dashboard and set `VIVUS_DB_PATH=/var/data/vivus.db`).
- **Free plan spins down** after ~15 minutes without traffic, so the first visit after idle can take tens of seconds. Keep the service warm with an external ping only if that delay is unacceptable for a pilot.
- **Keep it at 1 instance.** SQLite + in-process state is single-instance only (see §9).
- The live service was created through the Render API during the deploy session; the API key used was revoked right after. `render.yaml` is the repeatable path for future Blueprint deploys. To have Render auto-deploy on every push, turn auto-deploy on for the service (the Blueprint sets `autoDeploy: true`; the API-created live service has it off).

Live smoke on 28 Dec 2026 (`https://vivus-tqpy.onrender.com`):

- `/` → `200` with CSP, HSTS, `x-content-type-options: nosniff`, `x-frame-options: DENY`, `referrer-policy`, `permissions-policy`; canonical and `og:url` are `https://vivus-tqpy.onrender.com`; `robots.txt` and `sitemap.xml` use the same origin.
- `/en`, `/case`, `/en/case`, `/madad`, `/admin` → `200`; `/nonexistent-page` → `404`.
- `GET /api/ai/status` → all capabilities `true`, `provider: "sarvam"`.
- `GET /api/contact/token` → `200` with a signed token.
- Live `POST /api/ai/structure` with a Hindi widow-pension story returned `fullName: "आशा देवी"`, `guardianName: "सुरेश"`, `age: 54` (JSON number), `district: "रोहतक"`, `pensionType: "विधवा पेंशन"`, `phone: "9812345678"`; live `POST /api/ai/ask` returned `grounded: true` with a published source.
- Not exercised on Render: `/admin` login across a restart (ephemeral DB), a real browser walkthrough of `/case` against the live origin, cold-start latency after spin-down, Turnstile/GA/GSC (not configured).

### 12.3 Update deployed 28 Dec 2026 (commit `cef04e5`)

Vercel was redeployed with `npx vercel@latest deploy --prod --yes`; Render was redeployed from the dashboard (**Manual Deploy → Deploy latest commit**, since the API-created service has auto-deploy off and the temporary API key was revoked). The live service built commit `cef04e54566e9da149d09ff4b4d48d2501ff2bff` with the existing environment variables.

What changed and was re-verified live on **both** origins:

- **Two root layouts:** `src/app/(hi)/` renders `<html lang="hi">` and `src/app/(en)/` renders `<html lang="en">`; the raw HTML of `/en`, `/en/kaise-kam-karta-hai`, `/en/suraksha`, `/en/madad`, `/en/privacy` and `/en/case` now carries `lang="en"` (and Hindi routes `lang="hi"`). Unmatched URLs are rendered by `src/app/global-not-found.tsx` with HTTP `404`; `/en/...` misses switch to English (`lang`, heading, header/footer and tab title) after hydration because the server cannot know the unmatched path. `experimental.globalNotFound: true` in `next.config.ts`.
- **`/admin` loads without a console error:** `GET /api/admin/session` answers `200 {"ok":true,"authenticated":false}` when logged out (no data, no session, no CSRF token); `/api/admin/messages` and other protected endpoints still answer `401`. Logged-out `/admin` now shows the login form with **zero console errors** on both origins.
- **Accessibility (axe-core):** 0 violations on all 15 pages (13 routes + Hindi and English 404) at 1366px and at 390px with reduced motion, both locally and on both live origins. Fixes: scroll-highlight resting dim raised to 65 % ink (≈4.9:1), feature-card numbers `/85`, language-toggle and text-size `aria-label`s include the visible long/short/percent text (WCAG 2.5.3).
- **Live audit:** all 12 public pages + `/admin` + 404 load with no console/page errors (only the expected browser resource log for the 404 document itself), no horizontal overflow at 360px/390px, no placeholder/error/`undefined`/`NaN` text, no localhost/example.com leakage, assets and internal links resolve, sitemap lists 12 URLs, `robots.txt` disallows `/admin` and `/api/`, `/admin` is `noindex, nofollow, nocache`, `/api/ai/status` all capabilities `true`, `/api/contact/token` `200`, cross-origin `POST /api/ai/structure` → `403`, and `.js.map` probes are not served (`403` on Vercel, `404` on Render).
- **Tests:** 193 unit tests, ESLint, `tsc --noEmit` and 51 Playwright E2E tests pass on the production build locally. `npm audit --omit=dev` → 0 vulnerabilities.

### 12.4 Still missing on both platforms

Custom domain + DNS, Cloudflare Turnstile keys, `NEXT_PUBLIC_GA_ID`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `NEXT_PUBLIC_SUPPORT_EMAIL`, GitHub auto-deploy (Vercel), auto-deploy toggle (Render live service), persistent storage for the inbox/admin. Secrets live only in platform environment settings (Vercel production env, Render service env) and in the git-ignored local `.env.local`; none are committed.
