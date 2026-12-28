<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Vivus project notes

- **Repo:** <https://github.com/Tyson14-byte/Vivus>, branch `main`. Never commit `.env.local` or real keys; `.env.example` is tracked with empty values.
- **Product rules:** AI listens, reads, translates and drafts only; rules decide steps, templates write legal wording, the person approves everything. Never let AI invent a government step, form, fee, officer or deadline. Unverified Haryana procedure stays labelled “असत्यापित / कार्यालय में सत्यापित करें”.
- **Bilingual:** Hindi is default at existing routes; English lives under `src/app/(site)/en/...` and `/en/case`; `/admin` and server API error strings are Hindi-only (localized clients map errors). UI copy for the case app lives in `src/lib/case/copy.ts` (`CASE_COPY[lang]`); public page copy lives in `src/components/pages/*Content.tsx`. Keep English copy free of Devanagari (E2E checks `/en*`).
- **Optional Sarvam AI (server-only):** `src/lib/ai/sarvam.ts` (official `sarvamai` SDK, all model calls and pure helpers), `types.ts`, `capabilities.ts`, `knowledge.ts`, `sahayak.ts`, `voice-tool.ts`; routes under `src/app/api/ai/{status,dictate,transcribe,speak,structure,document,decide,translate,ask}` and `src/app/api/voice/tool`. No key → `/api/ai/status` all `false`, AI routes `503 AI_NOT_CONFIGURED`, UI hides AI panels (static Sahayak card). Never hard-code keys; models: `dictate-v1`, `saaras:v4`, `bulbul:v4-flash`, `sarvam-105b`, `sarvam-prism`, `mayura:v1`, `sarvam-translate:v1`, `sarvam-vision-v1`, `embeddinggemma-2` — never `saaras:v3`, `sarvam-m`, `sarvam-30b`. Full details and live smoke checklist: `docs/SARVAM.md`.
- **Env vars:** `SARVAM_API_KEY`, `SARVAM_TTS_SPEAKER` (empty = `aparna_hi_customer` hi / `simran_en_customer` en), `SARVAM_API_BASE`, `VOICE_AGENT_TOOL_SECRET` (≥16 chars, enables `/api/voice/tool`), plus `NEXT_PUBLIC_SITE_URL`, `APP_SECRET`, `VIVUS_DB_PATH`, `TRUST_PROXY_HEADERS`, GA/GSC/Turnstile/support-email vars — see `.env.example`.
- **Operator artefacts (not in the app bundle):** `sarvam/voice-agents/` (dashboard agent prompts, tools, knowledge base), `sarvam/content-studio/` and `sarvam/cowork/` (playbooks; no APIs), `scripts/dub-shorts.ts` (`npm run dub:shorts`, needs `SARVAM_API_KEY` + `--confirm-cost`, never run live).
- **Tests & checks:** `npm run check` (lint → typecheck → Vitest → build), `npm run test:e2e` (build + Playwright on port 3100 with `channel: "chrome"` and `SARVAM_API_KEY=""`), `npm audit`. Unit tests: `tests/unit/*.test.ts` (193 total; 88 Sarvam tests in `sarvam.test.ts`, plus `applyAiStoryFields`/`verifyAiIdentifier` tests in `case-parser.test.ts`, and Vercel/Render client-IP tests in `security.test.ts`). E2E: `tests/e2e/*.spec.ts` (51 total; 10 AI tests in `ai-features.spec.ts`). Update the counts in `README.md` and `docs/CHECKLIST.md` when adding tests. Use `:visible` after client `<Link>` navigation (Next 16 keeps old trees in the DOM).
- **Deployments:** live on Vercel (<https://vivus-psi.vercel.app>) and Render (<https://vivus-tqpy.onrender.com>), deployed 28 Dec 2026 with the real Sarvam key; hosted via Vercel CLI (project linked in git-ignored `.vercel/`) and Render API, with `render.yaml` Blueprint in the repo. Both are free-tier, single-instance pilots with **ephemeral SQLite** (inbox/admin/rate limits do not persist reliably; Render free spins down after idle). `src/lib/db.ts` uses `/tmp/vivus.db` on Vercel; `src/lib/site.ts` falls back to `VERCEL_PROJECT_PRODUCTION_URL`/`VERCEL_URL`/`RENDER_EXTERNAL_URL`; `src/lib/security/http.ts` keys Vercel on `x-vercel-forwarded-for` and Render on right-most `x-forwarded-for` (client `CF-Connecting-IP` ignored on PaaS); `package.json` requires Node `24.x`. Details and live smoke record: `docs/DEPLOYMENT.md` §12. Never commit `.env.local`, `.vercel/` or platform tokens. If changing env vars, set them in both platforms as well as locally.
- **Honesty:** docs must stay accurate about verification. State that Sarvam was live-smoke-tested on 27 Dec 2026 with a real key on localhost (see `docs/SARVAM.md` §7) and that the Vercel + Render deployments were smoke-tested live on 28 Dec 2026 (pages, headers, canonicals, `/api/ai/status`, contact token, live `/api/ai/structure` + `/api/ai/ask`; see `docs/DEPLOYMENT.md` §12), while `402`/`401`/`429` live paths, the dashboard Voice Agent, Dubbing, real phone photos, `/en/case` live UI, and Turnstile/GA/GSC remain unverified; a custom domain/Cloudflare is not configured. Say “playbook only” for Content Studio/Cowork and “no live agent / not run live” for Voice Agents/Dubbing. `sarvam-105b` needs the worked example in `structureSystemPrompt`; never let AI override the local phone/PPP (use `applyAiStoryFields`).
