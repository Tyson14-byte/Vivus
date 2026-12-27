# Sarvam AI in Vivus

Vivus uses the Sarvam AI suite through the official `sarvamai` SDK (pinned at `1.1.25`), **server-side only**. Every Sarvam feature is optional and opt-in: when `SARVAM_API_KEY` is empty, `/api/ai/status` reports every capability as `false`, all AI routes return `503 AI_NOT_CONFIGURED` before touching the network, and the UI shows its local fallback. Nothing in the product depends on AI to work.

> **Verification status (honest):** all code, wiring, unit tests and key-less E2E tests are complete and passing locally. **No live Sarvam request has been made yet** because no API key was available while building. Request fields, model ids and response shapes were written against the installed SDK’s TypeScript types and the Sarvam documentation (`https://docs.sarvam.ai`). Run the [live smoke checklist](#live-smoke-checklist-once-a-key-is-provided) as soon as a key is provided, before any public launch.

---

## 1. Suite map

| Sarvam suite piece | What Vivus uses it for | Model / SDK call (API path) | Server route | Where the user sees it | Status |
| --- | --- | --- | --- | --- | --- |
| **Sarvam 105B** | Story → structured draft fields (JSON schema); Sahayak answer generation from retrieved pages | `sarvam-105b` · `client.chat.completionsV2` (`POST /v2/chat/completions`) | `/api/ai/structure`, `/api/ai/ask` | Start step (pre-fills fields, local parser is the fallback); Sahayak answer on Help page | Built; not live-tested |
| **Token Factory** | Embeddings for Sahayak retrieval; also the place the operator manages the API key and credits | `embeddinggemma-2` · `client.fetch("/v2/embeddings")` (POST; ≤32 inputs, ≤6 000 chars each, 768-dim query prefix `task: search result \| query: …`, document prefix `title: … \| text: …`) | `/api/ai/ask` | Sahayak on `/madad`, `/en/madad` | Built; not live-tested |
| **Sarvam Prism** | Two fixed, server-defined decision questions: `mismatch` (does the story clearly say “alive, wrongly marked dead”?) and `document` (which kind of paper is it?) | `sarvam-prism` · `client.decisions.create` (`POST /v2/systemone`) | `/api/ai/decide` | Facts step advisory line (only when mismatch is detected and confidence ≥ 0.9); Document step paper-kind hint | Built; not live-tested |
| **Saaras** | Speech-to-text fallback when Dictate is unavailable or fails | `saaras:v4` · `client.speechToText.transcribe` (`POST /speech-to-text`) | `/api/ai/transcribe` | Start step microphone (via `useVoice`) | Built; not live-tested |
| **Bulbul** | Read-aloud of the generated application letter, Sahayak’s translated text and case text | `bulbul:v4-flash` · `client.textToSpeech.convert` (`POST /text-to-speech`, WAV 22 050 Hz, pace 0.9, preprocessing on) | `/api/ai/speak` | “सुनिए / Listen” on the application letter and the translate panel | Built; not live-tested |
| **Dictate** | Primary voice input: cleans the spoken story with a Haryana pension vocabulary (`vocabulary`, `context`, style `clean`); returns raw transcript when cleanup degrades | `dictate-v1` · `client.dictate.transcribe` (`POST /v2/dictate`) | `/api/ai/dictate` | Start step microphone — tried before Saaras when configured | Built; not live-tested |
| **Mayura / Sarvam Translate** | Translate a pasted paper or letter into the other language, chunked; Mayura auto-detects the source, `sarvam-translate:v1` requires an explicit source | `mayura:v1`, `sarvam-translate:v1` · `client.text.translate` (`POST /translate`) | `/api/ai/translate` | “काग़ज़ या पत्र समझिए — अनुवाद कीजिए / Understand a paper or letter — translate it” panel at the bottom of the document step | Built; not live-tested |
| **Document AI** | Optional “read the paper with AI”: image → extract job → draft fields, per-field confidence, “deceased” mention flag, pages | `sarvam-vision-v1` · `client.docAi.extract` (`POST /doc-ai/v1/job/extract`), `getStatus` (`GET …/status`), `getResults` (`GET …/results`) | `POST /api/ai/document`, `GET /api/ai/document?jobId=` | “काग़ज़ AI से पढ़वाइए / Read the paper with AI” card in the document step (review → *fill* / *discard*) | Built; not live-tested |
| **Voice Agents** | Tool webhook for an operator-configured outbound/inbound agent; reviewed agent prompts, tools and knowledge base | HTTP tool call from the Sarvam dashboard to Vivus (no SDK call) | `POST /api/voice/tool` | Not in the web UI — a phone agent the operator sets up in the Sarvam dashboard | Webhook built + tested with a secret; **no live agent deployed** |
| **Content Studio** | Promotion playbook for short videos: scripts, rules, production steps | No public API used | — | Not in the app | Playbook only (`sarvam/content-studio/`) |
| **Cowork** (Sarvam Indus Cowork) | Back-office playbook: what an operator assistant may and may not do | Invite-only, no public API | — | Not in the app | Playbook only (`sarvam/cowork/`) |
| **Dubbing** | Operator-only helper to dub one public short video and download the result | `client.dubbing.create` / `start` / `getLiveStatus` / `getExportStatus`, then `PUT` to the returned upload URL | none (CLI script) | Not in the app | Script built + linted; **not run live** (`npm run dub:shorts`) |

**Deliberately not used:** `saaras:v3`, `sarvam-m`, `sarvam-30b` (superseded / retired per the Sarvam docs). The SDK is configured with `apiSubscriptionKey` (sent as the `api-subscription-key` header), an explicit `model` on every call, a base URL of `https://api.sarvam.ai` (overridable only by the server env var `SARVAM_API_BASE`) and SDK logging level `error`.

### How each piece is wired

- **Client-safe facts:** `src/lib/ai/types.ts` (wire types) and `src/lib/ai/capabilities.ts` (`AiCapabilities`, `NO_AI_CAPABILITIES`) can be imported by client components. `src/lib/ai/sarvam.ts` (SDK client, model calls, pure helpers), `src/lib/ai/sahayak.ts` (retrieval + prompt + cache) and `src/lib/ai/voice-tool.ts` are server-only.
- **Case app:** `CaseApp` fetches `/api/ai/status` once, then passes `serverStt`, `serverDictate`, `serverTts` and the capability flags down. `useVoice` tries `/api/ai/dictate` first when Dictate is on, skips the Saaras fallback on `429/413/415` from Dictate, and otherwise falls back to `/api/ai/transcribe` and then the browser Web Speech API. `DocumentStep` shows the AI card only when `caps.document`; `FactsStep` calls `/api/ai/decide` only when `caps.decide` and the story already mentions the mismatch; `DocumentTranslate` appears only when `caps.translate`.
- **Help page:** `SahayakPanel` fetches `/api/ai/status`. When `qa` is `false` it renders a static card (`data-sahayak="off"`) linking to `#faq` and `#helplines`. When `qa` is `true` it renders the question box (`data-sahayak="on"`, `#sahayak-question`), three FAQ chips, and answers with their source links and a disclaimer.
- **No automatic AI calls:** in the case app nothing is sent to Sarvam until the visitor presses a button (mic, listen, “read with AI”, translate, fill). The only request on page load is the same-origin `GET /api/ai/status` (and `GET /api/ai/document?jobId=` while polling a job the visitor started).

---

## 2. Environment variables

All are server-side only. None is exposed to the browser; `/api/ai/status` returns booleans, never values.

| Variable | Required? | Meaning |
| --- | --- | --- |
| `SARVAM_API_KEY` | For any AI: yes | Read at request time. Empty / whitespace = every capability `false`. Never hard-code it; never commit `.env.local`. |
| `SARVAM_TTS_SPEAKER` | No | Bulbul speaker for both languages. Must match `^[a-z0-9][a-z0-9_]{2,63}$`; invalid or empty → per-language defaults `aparna_hi_customer` (Hindi) and `simran_en_customer` (English). |
| `SARVAM_API_BASE` | No | Default `https://api.sarvam.ai`. Only for a trusted egress proxy; never user-controlled. |
| `VOICE_AGENT_TOOL_SECRET` | For `/api/voice/tool`: yes | Shared secret of 16+ characters. Empty or shorter = the webhook answers `503 VOICE_AGENT_NOT_CONFIGURED`. Send it from the agent as `x-vivus-tool-secret: <secret>` or `Authorization: Bearer <secret>` (compared in constant time). |
| `TRUST_PROXY_HEADERS` | Production, behind Cloudflare: `1` | Needed for per-visitor rate limits on all `/api/*` routes (see `docs/DEPLOYMENT.md`). |

Capability flags reported by `GET /api/ai/status`: `stt`, `tts`, `structure`, `dictate`, `translate`, `document`, `decide`, `embeddings`, `qa`, `voiceAgent`, `provider` (`"sarvam"` when a key is set, otherwise `"local"`). All except `voiceAgent` are `true` exactly when `SARVAM_API_KEY` is non-empty; `voiceAgent` also needs a valid `VOICE_AGENT_TOOL_SECRET`.

---

## 3. What each endpoint accepts and returns

Every `/api/ai/*` route: same-origin check for writes (`Origin`/`Sec-Fetch-Site`), JSON content type where applicable, strict `zod` schemas (no extra keys), a SQLite fixed-window rate limit per IP, `Cache-Control: no-store`, `X-Content-Type-Options: nosniff`. `/api/voice/tool` is the one write route **without** a same-origin check (the caller is Sarvam’s voice-agent platform, not a browser): it requires the shared `VOICE_AGENT_TOOL_SECRET` header instead, and still validates with `zod` and is rate-limited. Success bodies are `{ ok: true, … }`; errors are `{ ok: false, code, error, details?, retryAfterSec? }` with **Hindi-only `error` strings** (English UIs map codes/statuses locally and never display the raw server string). Upstream Sarvam response bodies are never forwarded.

| Route | Rate limit (per IP) | Input | Output |
| --- | --- | --- | --- |
| `GET /api/ai/status` | — | — | `{ capabilities }` |
| `POST /api/ai/dictate` | 12 / 10 min | multipart `file` (audio, validated by magic bytes, ≤ 2 MB) + `lang` (`hi` \| `en`) | `{ transcript, cleaned }` (raw transcript with `cleaned: false` when Dictate cleanup degrades; text capped at 3 000 chars) |
| `POST /api/ai/transcribe` | 12 / 10 min | multipart `file` (audio, ≤ 2 MB) + `lang` | `{ transcript }` |
| `POST /api/ai/speak` | 40 / 10 min | JSON `{ text (≤ 2 500 chars), lang? }` | audio bytes (`audio/wav`) |
| `POST /api/ai/structure` | 20 / 10 min | JSON `{ transcript (≤ 2 500 chars), lang? }` | `{ fields }` validated against the strict story schema (pension scheme is a canonical value or omitted) |
| `POST /api/ai/document` | 8 / 10 min | multipart `file` (JPG or PNG only, magic-byte validated, ≤ 8 MB) + `lang` | `{ jobId, status }` |
| `GET /api/ai/document?jobId=` | 150 / 10 min | `jobId` matching `^[A-Za-z0-9][A-Za-z0-9_-]{5,79}$` | `{ job: { jobId, status, statusText, deceasedMention, pages, fields, confidence } }` (`status`: `processing` \| `completed` \| `partially_completed` \| `failed` \| `rejected`) |
| `POST /api/ai/decide` | 20 / 10 min | JSON `{ kind: "mismatch", text (≤ 2 500 chars) }` or `{ kind: "document", text (≤ 1 500 chars) }` | `{ result: { kind, answers: [{ question, code, probability, confident }] } }` |
| `POST /api/ai/translate` | 20 / 10 min | JSON `{ text (1–4 000 chars), source?: "auto" \| "hi-IN" \| "en-IN", target: "hi-IN" \| "en-IN", model?: "mayura:v1" \| "sarvam-translate:v1" }` | `{ text, chunks, model }` |
| `POST /api/ai/ask` | 15 / 10 min | JSON `{ question (2–400 chars), lang? }` | Sahayak result: `{ grounded, answer, sourceIds, closestSourceId, topScore }` |
| `POST /api/voice/tool` | 120 / 10 min | secret header + JSON `{ action: "checklist" \| "helplines" \| "how_it_works" \| "faq", lang?, query? (≤ 300 chars) }` | `{ language, title, speak, answer, items, grounded, disclaimer, aiConfigured }` |

### Model calls in `src/lib/ai/sarvam.ts`

| Function | Model | Notes |
| --- | --- | --- |
| `transcribeAudio` | `saaras:v4` | `language_code` `hi-IN` / `en-IN`, `mode: "transcribe"`; empty transcript → `502 AI_BAD_RESPONSE`. |
| `dictateAudio` | `dictate-v1` | `mode: "transcribe"`, `style: { preset: "clean" }`, `vocabulary` (`{ word }` entries, Haryana pension terms) and `context` (topic text, not instructions). `degraded != null` → raw `transcript` used with `fallback: true`; both empty → `502`. Timeout 45 s. |
| `synthesizeSpeech` | `bulbul:v4-flash` | `output_audio_codec: "wav"`, `speech_sample_rate: 22050`, `pace: 0.9`, `temperature: 0.4`, `enable_preprocessing: true`; requires `audios[0]` base64 of plausible size (≥ 100 chars, decoded 44 B – 15 MB). |
| `chatText` | `sarvam-105b` | Defaults `temperature: 0.1`, `reasoning_effort: "low"`, `max_tokens: 1200`; empty content → caller-supplied Hindi `AI_BAD_RESPONSE` message. |
| `structureStory` | `sarvam-105b` | `response_format` JSON schema (`strict: true`, `additionalProperties: false`), `temperature: 0`, `max_tokens: 1800`; output re-parsed with `zod`. |
| `translateText` | `mayura:v1` / `sarvam-translate:v1` | Chunks on sentence boundaries (≤ 900 chars for Mayura, ≤ 1 800 for Sarvam Translate; > 6 chunks → `413`); Mayura is called with `source_language_code: "auto"`; `sarvam-translate:v1` with `auto` → `400`; same explicit source and target → text returned trimmed with `chunks: 0` and no API call; joined result ≤ 12 000 chars. |
| `extractDocument` | `sarvam-vision-v1` | Multipart with server-fixed JSON `schema`, `instructions`, `mode: "basic"`, `output_format: "json"`, `language` `hi-IN`/`en-IN`; `maxRetries: 0`, timeout 60 s; job id must match the poll pattern or → `502`. |
| `getDocumentJob` | `sarvam-vision-v1` | `getStatus` first; `pending`/`running` or unknown → `processing` (no results call); `failed`/`rejected` → empty extraction (no results call); `completed` / `partially_completed` → `getResults`; a `409` from results is treated as still processing. |
| `decide` | `sarvam-prism` | Fixed question sets `DECIDE_QUESTIONS` live on the server — the client cannot send its own questions. `mismatch` is a `noul` question; `document` is a `choice` question with criteria for `family_id`, `pension_record`, `letter`, `other`. Timeout 25 s. Confidence gate `0.9`: below it, or for `other`/unknown choices, the code is `mismatch_unclear` / `doc_unclear` with `confident: false`. |
| `embedRaw` | `embeddinggemma-2` | Calls `POST /v2/embeddings` through `client.fetch` (the SDK has no typed embeddings resource at this version), `encoding_format: "float"`; max 32 inputs, 6 000 chars each; results re-ordered by `index`; vector length must be 32–4096 or → `502`. |

### Helper shields around AI output

- **Document AI extraction** (`parseDocAiExtract`): maps only the eight fixed fields (`member_name`, `guardian_name`, `age`, `village`, `district`, `family_id_number`, `pension_scheme`, `status_text`); converts Devanagari digits; cleans control characters; caps lengths (name 80, age 3, village/district 120); maps the scheme to a canonical Hindi key (`वृद्धावस्था पेंशन`, `विधवा पेंशन`, `दिव्यांग पेंशन`) or leaves it blank; never extracts a phone number; confidence is clamped to 0–1 and rounded to 3 decimals. `deceasedMention` matches “मृत”, “deceased”, “expired” as words, so “अमृत” does not trigger it.
- **Sahayak grounding** (`src/lib/ai/sahayak.ts`): corpus = the published FAQ (`FAQ_ITEMS` / `FAQ_ITEMS_EN`) + four safety notes per language (`src/lib/ai/knowledge.ts`). Question is trimmed to 400 chars, embedded with the query prefix; corpus embeddings are cached in memory per language. If the top cosine score is below `0.42`, the API returns `grounded: false` and makes **no** chat call. Otherwise Sarvam 105B is asked to answer only from the four retrieved sources and cite them as `[doc-id]`. `parseSahayakAnswer` keeps only citations that are in the allowed set, strips markdown and remaining bracket tokens, caps the answer at 900 chars; `INSUFFICIENT`, an empty answer or no valid citation → `grounded: false`. On the client, a grounded answer always shows its source links and disclaimer; the model’s uncited text is never shown.
- **Prompt-injection surface:** story text, paper text, document extractions and questions are treated as data; the Prism question sets are fixed server-side; Sahayak answers only from retrieved published pages; tool replies for voice agents are deterministic functions of published content.

---

## 4. Privacy and data flow (matches `/privacy`, `/en/privacy`, `/suraksha`, `/en/suraksha`)

| When | What goes to Sarvam (via Vivus’s server) | Stored by Vivus? |
| --- | --- | --- |
| Pressing the microphone (AI voice input on) | Up to 30 s of audio (Dictate first; Saaras if Dictate fails) and the language | No — handled in memory, never written to disk or DB |
| Pressing “Listen” on a letter or translation | The text to be spoken (Bulbul) and the language | No |
| Advancing from the story step with AI on | The typed/spoken story text (Sarvam 105B) | No (the resulting fields stay in browser `localStorage`) |
| Pressing “Read the paper with AI” | The compressed JPEG photo (Document AI) and language; then a short summary of paper kind/status text (Prism) for the advisory hint | No — the photo is not written to disk; the browser already holds the user-approved copy in `localStorage` |
| Pressing “Translate” in the letter-understanding panel | The pasted text only (Mayura / Sarvam Translate) | No — shown on screen, never saved |
| Asking Sahayak a question | The question text (embeddings), the question + published pages (Sarvam 105B) | No |
| Before pressing any of the above | Nothing. The only background call is `GET /api/ai/status` (no user data). | — |

Sarvam processes these requests under its own terms as a data processor; see the privacy policy bullets for the wording shown to visitors. Do not send real Aadhaar numbers, bank account numbers or other documents that are not needed for the draft. The server logs only `[sarvam] upstream status <N>` on upstream errors — never bodies, headers, keys or user text.

---

## 5. Errors, costs and degradation

| Upstream situation | Mapped `ApiError` | Client behaviour |
| --- | --- | --- |
| `402` (empty credits) | `402 AI_NO_CREDITS` — **never retried** | Translate panel and Sahayak show a local “AI credits are finished, read the FAQs or call the helpline” message; other panels fall back to local behaviour |
| `401` / `403` (bad or missing key on speech/text/chat) | `503 AI_AUTH` | Same local fallbacks; check the key and restart |
| `429` | `429 AI_BUSY` with `Retry-After: 20` | “Too many requests, wait a while” message |
| `409` (results not ready; also Sarvam Prism validation) | `409 AI_NOT_READY` | Document polling treats it as still processing |
| `408` / `504` / timeout / abort | `504 AI_TIMEOUT` | Local fallback or retry message |
| anything else (5xx, malformed body, network) | `502 AI_UPSTREAM` / `502 AI_BAD_RESPONSE` | Local fallback or retry message |

The SDK is created with `maxRetries: 1` (so a transient 408/429/5xx may be retried once by the SDK; 401/402/403 are not retried); Document AI extract and poll calls use `maxRetries: 0` so polling and the visitor stay in control. **Costs** depend on the Sarvam plan and usage: every AI action is started by a single button press, requests are length-capped and chunked, Sahayak refuses low-similarity questions before calling the chat model, and Vivus rate-limits every AI route per IP. Add Cloudflare edge rate limits (see `docs/DEPLOYMENT.md`) and keep a monthly budget alert in the Sarvam dashboard.

---

## 6. Operator artefacts (not part of the app bundle)

### `sarvam/voice-agents/` — phone agent (dashboard setup)

- `agent-hi.md`, `agent-en.md`: first message, instructions, fixed facts (only verified numbers and behaviour), forbidden list (never claims to be a government office, never invents fees/forms/deadlines, never gives legal advice, never asks for Aadhaar/bank/OTP, ends with emergency `112` guidance when needed), conversation flow and tool mapping.
- `tools.json` / `tool-schema.json`: eight tools `vivus_{checklist,helplines,how_it_works,faq}_{hi,en}` pointing at `https://<your-domain>/api/voice/tool`, authenticated with `Authorization: Bearer $VIVUS_TOOL_SECRET`, with failure messages that tell the agent to apologise and read the helplines.
- `knowledge-base.md`: reviewed Hindi/English answers the operator can upload in the dashboard.
- `README.md`: step-by-step dashboard instructions, the exact webhook contract (request/response), how to verify the secret and set the edge rate limit. **No live agent exists yet.** Treat voice agents as a pilot only after the live tool smoke test.

### `sarvam/content-studio/README.md` — promotion playbook

Scripts and production rules for short videos (no fake proof, no invented fees or promises, no real person’s data, AI-voice disclosure, “not a government portal” line). Content Studio has no public API in the docs used here, so nothing is automated.

### `sarvam/cowork/README.md` — back-office playbook

Sarvam Indus Cowork is invite-only with no public API. The playbook lists back-office tasks an operator may do (summary drafts from public pages, review checklist, translation drafts of public copy) and strictly forbidden data (case data, contact messages, keys, Aadhaar/bank data, anything that would advise a specific family). Every draft needs a human review before use.

### `scripts/dub-shorts.ts` — Dubbing helper

Operator CLI, never imported by the app. `npm run dub:shorts -- --video ./short.mp4 --source hi-IN --targets en-IN --confirm-cost`: creates a dubbing job via the SDK, uploads the file to the one-time URL with a plain `PUT` (`Content-Type` + `x-ms-blob-type: BlockBlob`), starts the job, polls live and export status, downloads the dubbed file and prints the path. Voice cloning is disabled. It refuses to run without `--confirm-cost`, never logs the key or upload URL, handles `401/403/402/429`/timeouts with clear messages, and accepts `or-IN` only where Dubbing expects it. **It has not been run live.**

---

## 7. Live smoke checklist (once a key is provided)

Set `SARVAM_API_KEY` in `.env.local` (never commit it), restart the dev/prod server, then:

1. `curl -s http://localhost:3000/api/ai/status` → every capability `true` (and `provider: "sarvam"`). If the key is wrong, the first call below returns `503 AI_AUTH`; if credits are empty, `402 AI_NO_CREDITS`.
2. `/case` → press the microphone and say one sentence → check the transcript appears (Dictate). Temporarily unset nothing; if Dictate fails with `429`/`413`/`415` the client falls back to Saaras; a `402`/`503` stops cleanly with a message.
3. Story step → “आगे बढ़िए” → fields pre-fill; confirm the pension scheme, village and district are correct and that any wrong AI value is marked as changed when you correct it.
4. Document step → upload a photo → press **“काग़ज़ AI से पढ़वाइए”** → the job completes within 75 s, draft fields and confidence show, “भरिए” fills the form and “छोड़िए” discards. Confirm the `deceasedMention` flag on a sample marked “मृत”.
5. Translate panel → paste a Hindi sentence on `/case` → English translation appears and “Listen” plays Bulbul audio; repeat on `/en/case` in the other direction.
6. Facts step with a sample case → the Prism advisory line appears only with the mismatch story and confidence ≥ 90 % (check the `data-confident` attribute).
7. Help page → ask “मेरी जानकारी कहाँ रहती है?” → grounded answer with `/madad#faq` source and disclaimer; ask an unrelated question → the “not found on Vivus’s pages” box, no made-up answer.
8. With `VOICE_AGENT_TOOL_SECRET` set: `curl -s -X POST http://localhost:3000/api/voice/tool -H 'content-type: application/json' -H "authorization: Bearer $VOICE_AGENT_TOOL_SECRET" -d '{"action":"faq","lang":"hi","query":"क्या काग़ज़ मुफ़्त है"}'` → grounded reply; without the header → `401`; with the env var unset → `503`.
9. Check the server log contains no keys, user text or upstream bodies; then record the date and results of this smoke test in the commit message or a follow-up note.
10. Only after 1–8 pass: consider enabling the Voice Agent in the Sarvam dashboard and running the dubbing script on one public video.

---

## 8. Known limitations and things to re-check when live

- **Response-shape drift:** responses were validated only against the SDK types; if Sarvam changes a field (for example `SystemOneAnswer` or Document AI `annotations`), the mappers may return `AI_BAD_RESPONSE` or empty fields. The unit tests document the exact shapes assumed.
- **Dictate vocabulary format:** the vocabulary sent is an array of `{ word }` objects; confirm against the live API that this is the accepted shape (a rejection surfaces as `AI_UPSTREAM`).
- **Speakers:** `aparna_hi_customer` and `simran_en_customer` are the documented customer-persona defaults at the time of writing; confirm both with a live key, or set `SARVAM_TTS_SPEAKER`.
- **Embeddings endpoint:** called through `client.fetch("/v2/embeddings")` because the SDK version pinned here has no typed embeddings resource; vector compatibility between query and corpus vectors produced by the same model is assumed.
- **Sahayak threshold** (`0.42`) and top-4 retrieval were chosen without live embedding data; tune them only after seeing real scores, and re-run the smoke checklist after changing them.
- **Document AI basic mode** accepts only JPG/PNG here (WebP is rejected server-side); HEIC photos fail the browser’s image check unless the browser can decode them.
- **No streaming:** replies arrive as complete responses; long stories or documents take as long as the upstream call (timeouts: 25 s default, 45 s Dictate, 60 s Document AI).
- **Single voice secret, no rotation:** `/api/voice/tool` supports one shared secret; rotate it in the dashboard and env together.
