# Sarvam Cowork — operator playbook (no direct integration)

**Indus Cowork** (<https://sarvam.ai/indus-cowork>) is Sarvam's invite-only AI
coworker product. At the time of this build it has **no public API, SDK or
webhook**, so Vivus has no code that calls it. This file is an honest operator
playbook: how a small Vivus team would use Cowork behind the scenes, and what
must never be given to it.

> **Honest status:** not configured, not tested live, access requires a Sarvam
> invitation. Nothing in the product depends on it; the website never claims
> Cowork is part of Vivus.

## Where Cowork can help (back-office only)

| Task | Input (public / sanitized only) | What a person still does |
| --- | --- | --- |
| Keep Hindi and English content in step | `src/lib/faq.ts`, `src/components/pages/*` copy, `sarvam/voice-agents/knowledge-base.md` | Review every diff; English pages must contain no Devanagari; run `npm run check` |
| Draft first-pass translations of new FAQ answers | New Hindi FAQ item + the existing English FAQ for tone | A fluent speaker proofreads; legal/plain-language check |
| Summarise public Sarvam docs / changelog for the team | Public docs URLs only (append `.md` for clean Markdown) | Engineer confirms against the API response and updates `docs/SARVAM.md` |
| Turn approved scripts into caption variants | `sarvam/content-studio/README.md` + reviewed script | Person checks no fee/deadline/form/guarantee claim slips in |
| Draft changelog / release notes | `git log`, changed `docs/` files | Maintainer edits; never paste secrets or `.env.local` |
| Prepare outreach drafts (letters to NGOs, panchayat offices, journalists) | Published pages only | Person sends; no mass messaging, no government impersonation |
| Triage ideas from `docs/CHECKLIST.md` / open issues | Repo issues without personal data | Owner prioritises; facts verified by a person |

## What must NEVER go into Cowork

- `SARVAM_API_KEY`, `APP_SECRET`, `TURNSTILE_SECRET_KEY`, `VOICE_AGENT_TOOL_SECRET`,
  admin passwords, TOTP secrets, session cookies or `.env.local`.
- Real case data: names, addresses, PPP numbers, Aadhaar numbers, bank details,
  paper photos, voice recordings, contact-form messages, testimonials before
  written consent.
- Anything from `/admin` exports or the SQLite database (`data/vivus.db`).
- Unpublished security details, user credentials, or a beneficiary's story.

If any private data is pasted by mistake: stop, delete the conversation/task,
rotate any credential that was exposed, and record it as an incident.

## Working rules

1. **Cowork output is a draft, never a source of truth.** Every factual claim
   about Haryana pensions, fees, deadlines, forms or officers is removed unless
   it is already on Vivus's published pages and marked as to-be-verified.
2. **Naming and tone:** simple Hindi first, then simple English; no
   bureaucratic jargon; never “सरकारी पोर्टल”, never a promise of pension
   restart.
3. **No autonomous posting or sending.** Nothing goes to social media, email,
   WhatsApp or a government office without a named person approving it.
4. **Keep an audit trail.** Save the prompt and the reviewed final version in the
   team's workspace (not inside this repo) so a reviewer can see what changed.
5. **Don't invent an integration.** If someone asks whether Vivus “uses Cowork”,
   the answer is: only as an optional back-office writing aid for the team, with
   no data from users and no connection to the live site.

## Humane use of AI help

Cowork is for saving the team time on writing and organising — not for talking
to beneficiaries, not for deciding eligibility, and not for producing legal
wording. Legal wording in the app comes only from fixed templates
(`src/lib/case/template.ts`) after a person approves the facts.
