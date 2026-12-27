# Vivus Voice Agent (Sarvam Voice Agents / Samvaad)

An optional phone agent that answers simple questions about Vivus in Hindi or
English. It is **operator-configured in the Sarvam dashboard** — this folder
holds the exact configuration to paste there. Nothing here runs automatically,
and `npm run check` does not need it.

> **Honest status:** no live phone number or agent is deployed. Deploying one
> needs a Sarvam workspace, a phone number, credits (Voice Agents are billed
> per minute) and someone to answer or transfer calls. Until then the product
> works without it, and nothing on the website claims a phone line exists.

## What the agent may and may not say

- It explains **how Vivus works**, reads the **suggested papers** (labelled as
  suggestions, not an official list), gives the **government helpline numbers**
  from `src/lib/site.ts`, and answers questions from `knowledge-base.md`.
- It never gives government fees, deadlines, form names, officer names,
  eligibility rules or legal advice. It never says a pension is guaranteed.
- It never asks for an Aadhaar OTP, bank password, ATM PIN or money. It does
  not take the caller's PPP number, Aadhaar number or bank details.
- It tells every caller that Vivus is **not a government portal**, submits
  nothing, and that papers, fees and deadlines must be confirmed with the
  office or the government helpline.
- If something is not in its sources, it says it does not know and gives the
  helpline number: **0172-2715090** (Haryana Social Welfare Helpline) or
  **1800-2000-023** (toll-free). For emergencies only: **112**.
- For anything a human must handle (a specific case, a complaint, a request to
  delete data), it gives the Help page (`/madad`) and does not improvise.

## Files

| File | What it is |
| --- | --- |
| `agent-hi.md` | Hindi agent: instruction text, voice, language, first message, states and tool rules |
| `agent-en.md` | English agent (same structure, English wording) |
| `knowledge-base.md` | Reviewed knowledge-base text to upload in the dashboard (Hindi + English) |
| `tools.json` | The API tools to create: URL, method, auth, request bodies, response templates and failure messages |
| `tool-schema.json` | Machine-readable contract of `POST /api/voice/tool` (request + response) |

## Step-by-step setup (dashboard)

1. In Sarvam **Voice Agents** (`indus.sarvam.ai/samvaad/build/my-agents`),
   create an agent. Choose Hindi (`hi-IN`) for the Hindi agent, English
   (`en-IN`) for the English one, or make one bilingual agent with language
   switching if your workspace supports it.
2. Paste the instruction from `agent-hi.md` / `agent-en.md` into the
   **Instructions** box.
3. Upload `knowledge-base.md` as the agent's **Knowledge Base**.
4. Deploy Vivus with a long random secret on the server:
   `VOICE_AGENT_TOOL_SECRET=<at least 16 random characters>`
   (for example `openssl rand -hex 24`). Without it `POST /api/voice/tool`
   answers `503` and the agent gets no data.
5. In Voice Agents **Settings → Secrets**, store the same value as a workspace
   secret (for example `VIVUS_TOOL_SECRET`).
6. Create the API tools listed in `tools.json`:
   - URL: `https://<your-domain>/api/voice/tool`
   - Method: `POST`
   - Header: `Content-Type: application/json`
   - Auth: **Bearer token** → choose the workspace secret above. (The route
     also accepts the same secret in `x-vivus-tool-secret`.)
   - Body: the fixed JSON for that tool (for example
     `{"action":"checklist","lang":"hi"}`).
   - Press **Test** and confirm you see `ok: true` and the Hindi/English reply.
7. Allowlist Sarvam's egress IPs on your firewall if needed (from Sarvam's
   tool docs at the time of writing: `4.213.167.70` and `35.154.84.150`).
8. Test a real call in the dashboard's test panel before pointing any number
   at the agent. Log the tool's error rate in the Tools tab.

## The webhook contract (`POST /api/voice/tool`)

- **No browser origin:** this is a server-to-server call, so the same-origin
  guard used by `/api/ai/*` does not apply. Instead every call must carry the
  shared secret (`Authorization: Bearer <secret>` or `x-vivus-tool-secret`),
  compared in constant time. Missing/wrong secret → `401`; secret not
  configured → `503`; more than 120 calls per 10 minutes from one IP → `429`.
- **Body (strict JSON):**

  | Field | Type | Notes |
  | --- | --- | --- |
  | `action` | `"checklist" \| "helplines" \| "how_it_works" \| "faq"` | required |
  | `lang` | `"hi" \| "en"` | optional, default `hi` |
  | `query` | string, ≤ 300 chars | only for `faq`; short keywords from the caller's question |

- **Reply (`200`):** `ok`, `language`, `title`, `speak` (a short sentence the
  agent can say as-is), `answer`, `items[]`, `grounded` (`true`/`false` for
  FAQ lookups, `null` otherwise), `disclaimer`, `aiConfigured`.
- **No AI call is made inside the webhook.** It returns fixed text and a
  keyword match over the published FAQ, so the agent cannot invent a fee,
  form, officer or deadline. `speak` is written for text-to-speech.

## Limitations to keep in mind

- The automatic FAQ match is a simple keyword lookup. If no published answer
  scores high enough it returns `grounded: false` with a “not found” sentence —
  the agent must read that sentence and **not** improvise.
- Voice Agents, phone numbers and per-minute billing are managed by Sarvam,
  not by Vivus. Check current pricing and limits in your Sarvam dashboard.
- The agent cannot read a caller's case, cannot submit anything, and has no
  access to `/admin`, the database or any AI route.
- Keep the deployed instruction in sync with this folder when the FAQ or
  helpline numbers change.
