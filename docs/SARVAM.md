# Sarvam AI in Vivus

Vivus uses the Sarvam AI suite through the official `sarvamai` SDK (pinned at `1.1.25`), **server-side only**. Every Sarvam feature is optional and opt-in: when `SARVAM_API_KEY` is empty, `/api/ai/status` reports every capability as `false`, all AI routes return `503 AI_NOT_CONFIGURED` before touching the network, and the UI shows its local fallback. Nothing in the product depends on AI to work.

> **Verification status (honest, updated 27 Dec 2026):** a real `SARVAM_API_KEY` was provided after the first build and a **live smoke test against the real Sarvam API on localhost passed** for every feature in the table below, including a headless-Chrome walkthrough of `/case` (story structuring → translate panel → upload → Document AI review → fill → Prism mismatch advisory). Three real issues were found live and fixed (story-structuring prompt, numeric `age` merge + phone/PPP guard, local PPP regex) — see §7 for the exact record and for what is **still unverified** (`402` empty credits, `401/403` bad key, `429` busy, 402/401 through the browser UI, voice-agent dashboard, dubbing, speakers judged by ear). The unit tests still stub the network and E2E still runs with `SARVAM_API_KEY=""`.

---

## 1. Suite map

| Sarvam suite piece | What Vivus uses it for | Model / SDK call (API path) | Server route | Where the user sees it | Status |
| --- | --- | --- | --- | --- | --- |
| **Sarvam 105B** | Story → structured draft fields (JSON schema); Sahayak answer generation from retrieved pages | `sarvam-105b` · `client.chat.completionsV2` (`POST /v2/chat/completions`) | `/api/ai/structure`, `/api/ai/ask` | Start step (pre-fills fields, local parser is the fallback); Sahayak answer on Help page | Built; **live-verified 27 Dec 2026** |
| **Token Factory** | Embeddings for Sahayak retrieval; also the place the operator manages the API key and credits | `embeddinggemma-2` · `client.fetch("/v2/embeddings")` (POST; ≤32 inputs, ≤6 000 chars each, 768-dim query prefix `task: search result \| query: …`, document prefix `title: … \| text: …`) | `/api/ai/ask` | Sahayak on `/madad`, `/en/madad` | Built; **live-verified 27 Dec 2026** (768-dim embeddings + grounded answer) |
| **Sarvam Prism** | Two fixed, server-defined decision questions: `mismatch` (does the story clearly say “alive, wrongly marked dead”?) and `document` (which kind of paper is it?) | `sarvam-prism` · `client.decisions.create` (`POST /v2/systemone`) | `/api/ai/decide` | Facts step advisory line (only when mismatch is detected and confidence ≥ 0.9); Document step paper-kind hint | Built; **live-verified 27 Dec 2026** |
| **Saaras** | Speech-to-text fallback when Dictate is unavailable or fails | `saaras:v4` · `client.speechToText.transcribe` (`POST /speech-to-text`) | `/api/ai/transcribe` | Start step microphone (via `useVoice`) | Built; **live-verified 27 Dec 2026** |
| **Bulbul** | Read-aloud of the generated application letter, Sahayak’s translated text and case text | `bulbul:v4-flash` · `client.textToSpeech.convert` (`POST /text-to-speech`, WAV 22 050 Hz, pace 0.9, preprocessing on) | `/api/ai/speak` | “सुनिए / Listen” on the application letter and the translate panel | Built; **live-verified 27 Dec 2026** |
| **Dictate** | Primary voice input: cleans the spoken story with a Haryana pension vocabulary (`vocabulary`, `context`, style `clean`); returns raw transcript when cleanup degrades | `dictate-v1` · `client.dictate.transcribe` (`POST /v2/dictate`) | `/api/ai/dictate` | Start step microphone — tried before Saaras when configured | Built; **live-verified 27 Dec 2026** |
| **Mayura / Sarvam Translate** | Translate a pasted paper or letter into the other language, chunked; Mayura auto-detects the source, `sarvam-translate:v1` requires an explicit source | `mayura:v1`, `sarvam-translate:v1` · `client.text.translate` (`POST /translate`) | `/api/ai/translate` | “काग़ज़ या पत्र समझिए — अनुवाद कीजिए / Understand a paper or letter — translate it” panel at the bottom of the document step | Built; **live-verified 27 Dec 2026** |
| **Document AI** | Optional “read the paper with AI”: image → extract job → draft fields, per-field confidence, “deceased” mention flag, pages | `sarvam-vision-v1` · `client.docAi.extract` (`POST /doc-ai/v1/job/extract`), `getStatus` (`GET …/status`), `getResults` (`GET …/results`) | `POST /api/ai/document`, `GET /api/ai/document?jobId=` | “काग़ज़ AI से पढ़वाइए / Read the paper with AI” card in the document step (review → *fill* / *discard*) | Built; **live-verified 27 Dec 2026** |
| **Voice Agents** | Tool webhook for an operator-configured outbound/inbound agent; reviewed agent prompts, tools and knowledge base | HTTP tool call from the Sarvam dashboard to Vivus (no SDK call) | `POST /api/voice/tool` | Not in the web UI — a phone agent the operator sets up in the Sarvam dashboard | Webhook built + **live-verified** with a secret; **no live agent deployed** |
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
| `structureStory` | `sarvam-105b` | `response_format` JSON schema (`strict: true`, `additionalProperties: false`), `temperature: 0`, `reasoning_effort: "low"`, `max_tokens: 1800`; output re-parsed with `zod`. System prompt = `structureSystemPrompt(lang)`: a per-language worked example plus the canonical scheme map (added after live calls without them returned all nulls / missed the scheme; verified live in Hindi and English). `age` is returned as a JSON number, other fields as strings or null. |
| `translateText` | `mayura:v1` / `sarvam-translate:v1` | Chunks on sentence boundaries (≤ 900 chars for Mayura, ≤ 1 800 for Sarvam Translate; > 6 chunks → `413`); Mayura is called with `source_language_code: "auto"`; `sarvam-translate:v1` with `auto` → `400`; same explicit source and target → text returned trimmed with `chunks: 0` and no API call; joined result ≤ 12 000 chars. |
| `extractDocument` | `sarvam-vision-v1` | Multipart with server-fixed JSON `schema`, `instructions`, `mode: "basic"`, `output_format: "json"`, `language` `hi-IN`/`en-IN`; `maxRetries: 0`, timeout 60 s; job id must match the poll pattern or → `502`. |
| `getDocumentJob` | `sarvam-vision-v1` | `getStatus` first; `pending`/`running` or unknown → `processing` (no results call); `failed`/`rejected` → empty extraction (no results call); `completed` / `partially_completed` → `getResults`; a `409` from results is treated as still processing. |
| `decide` | `sarvam-prism` | Fixed question sets `DECIDE_QUESTIONS` live on the server — the client cannot send its own questions. `mismatch` is a `noul` question; `document` is a `choice` question with criteria for `family_id`, `pension_record`, `letter`, `other`. Timeout 25 s. Confidence gate `0.9`: below it, or for `other`/unknown choices, the code is `mismatch_unclear` / `doc_unclear` with `confident: false`. |
| `embedRaw` | `embeddinggemma-2` | Calls `POST /v2/embeddings` through `client.fetch` (the SDK has no typed embeddings resource at this version), `encoding_format: "float"`; max 32 inputs, 6 000 chars each; results re-ordered by `index`; vector length must be 32–4096 or → `502`. |

### Helper shields around AI output

- **Story structuring merge in the browser** (`applyAiStoryFields` in `src/lib/case/parser.ts`): AI text fields and numeric `age` refine the deterministic local parse (the user still confirms every field). `pensionType` must be a canonical scheme key. `phone` and `pppId` **never** override a value the local regex already read, and an AI identifier is accepted only when the exact digits/characters appear in the normalised transcript (`verifyAiIdentifier`). This guard is load-bearing: in live tests `sarvam-105b` returned `9812345698` for a spoken `9812345678` in two separate runs. Malformed AI output is ignored and the local parse survives. The deterministic local PPP regex now also accepts Hindi number words (`नंबर`, `नम्बर`, `संख्या`, `नं॰`) after the marker — found live when “परिवार आईडी नंबर 123456789012” was not captured.
- **Document AI extraction** (`parseDocAiExtract`): maps only the eight fixed fields (`member_name`, `guardian_name`, `age`, `village`, `district`, `family_id_number`, `pension_scheme`, `status_text`); converts Devanagari digits; cleans control characters; caps lengths (name 80, age 3, village/district 120); maps the scheme to a canonical Hindi key (`वृद्धावस्था पेंशन`, `विधवा पेंशन`, `दिव्यांग पेंशन`) or leaves it blank; never extracts a phone number; confidence is clamped to 0–1 and rounded to 3 decimals. `deceasedMention` matches “मृत”, “deceased”, “expired” as words, so “अमृत” does not trigger it.
- **Sahayak grounding** (`src/lib/ai/sahayak.ts`): corpus = the published FAQ (`FAQ_ITEMS` / `FAQ_ITEMS_EN`) + four safety notes per language (`src/lib/ai/knowledge.ts`). Question is trimmed to 400 chars, embedded with the query prefix; corpus embeddings are cached in memory per language. If the top cosine score is below `0.42`, the API returns `grounded: false` and makes **no** chat call. Otherwise Sarvam 105B is asked to answer only from the four retrieved sources and cite them as `[doc-id]`. `parseSahayakAnswer` keeps only citations that are in the allowed set, strips markdown and remaining bracket tokens, caps the answer at 900 chars; `INSUFFICIENT`, an empty answer or no valid citation → `grounded: false`. On the client, a grounded answer always shows its source links and disclaimer; the model’s uncited text is never shown.
- **Prompt-injection surface:** story text, paper text, document extractions and questions are treated as data; the Prism question sets are fixed server-side; Sahayak answers only from retrieved published pages; tool replies for voice agents are deterministic functions of published content. Live observation: an unrelated question (“Who won the 1994 cricket match in Kanpur?”) scored `topScore: 0.567` — above the `0.42` pre-filter — and the model correctly returned `INSUFFICIENT`, so the API answered `grounded: false` with no text. The threshold is a cost-saving pre-filter; the citation/`INSUFFICIENT` check is the actual gate.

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

## 7. Live smoke test — record and remaining checks

### Verified live on 27 Dec 2026 (real key, localhost, production build)

Method: `SARVAM_API_KEY` in git-ignored `.env.local`, `npm run build && npm run start`; `curl` against the same-origin routes with `Origin: http://localhost:3000`; a headless-Chrome (Playwright) script against `/case`; and direct SDK calls for prompt iteration. The key, WAV files, sample PNG and scripts were kept under `/tmp` / `.env.local` and never committed.

| # | Check | Live result |
| --- | --- | --- |
| 1 | `GET /api/ai/status` | `provider: "sarvam"`, all 10 capability booleans `true` (`voiceAgent` because a 48-char secret was set) |
| 2 | Prism `mismatch` | `mismatch_likely`, probability 0.979, `confident: true`; in the browser walkthrough 98 %, `data-confident="true"` |
| 3 | Prism `document` | Text naming the paper (“परिवार पंजीकरण पत्र … स्थिति: मृत”) → `doc_family_id`, 0.966, `confident: true`. Text containing only the Document AI field summary (`buildDocSignalText`) → `doc_unclear`, 0.438, `confident: false` (3/3 runs); the UI showed “AI इस बार पक्का संकेत नहीं दे सका” — honest and by design |
| 4 | Mayura `mayura:v1` | Hindi → English and English → Hindi both accurate, `chunks: 1` |
| 5 | Sarvam Translate `sarvam-translate:v1` | Explicit `en-IN` → `hi-IN` translated; `source: "auto"` → `400 VALIDATION_ERROR` with the Hindi validation message |
| 6 | Bulbul `bulbul:v4-flash` | Hindi 516 356 bytes and English 316 484 bytes; `audio/wav`, RIFF PCM 16-bit mono 22 050 Hz; both default speakers accepted (quality not judged by ear) |
| 7 | Dictate `dictate-v1` | Hindi WAV synthesized by Bulbul → transcript identical to the input text, `cleaned: true`; the `vocabulary` shape was accepted |
| 8 | Saaras `saaras:v4` | Same Hindi WAV → identical Hindi transcript; English WAV → identical English transcript |
| 9 | Sarvam 105B `structureStory` | **First run without a worked example:** Hindi returned 3/8 fields, English returned all nulls. **After adding `structureSystemPrompt` (per-language worked example + canonical scheme map):** route returned `fullName`, `guardianName`, `village`, `district`, `pensionType` correctly in both Hindi and English; a third story returned `age: 54` as a JSON number and the right scheme, `pppId: null`. The model misread the spoken phone once (`9812345698` for `9812345678`) and returned it correctly in another run — the client guard (§3) protects `phone`/`pppId` either way |
| 10 | Document AI `sarvam-vision-v1` | 800×1100 PNG sample → `jobId` → two polls (~6 s) → `completed`. 7 fields with confidence 0.976–0.995, `statusText: "(Deceased)"`, `deceasedMention: true`, `pages: 1`, `phone: ""` (by design) |
| 11 | Sahayak grounded | Hindi question → `grounded: true`, `sourceIds: ["hi-faq-3"]`, `topScore: 0.809`; English question → `grounded: true`, `["en-safety-1"]`, 0.782. Answers matched published copy including the opt-in photo wording |
| 12 | Sahayak ungrounded | Irrelevant question → `grounded: false`, `answer: ""`, `sourceIds: []`, `topScore: 0.567` (above the pre-filter, refused by the model’s `INSUFFICIENT` → no text shown) |
| 13 | `/api/voice/tool` | No secret / wrong secret → `401`; helplines (hi), checklist (en), grounded FAQ (hi), ungrounded FAQ (en) → `200`, expected `grounded` values and `aiConfigured: true` |
| 14 | Browser walkthrough `/case` at 390 px (live server, headless Chrome) | Story → document step (live `/api/ai/structure`); translate panel (live Mayura, `(en-IN)` result + disclaimer); upload sample PNG → “काग़ज़ AI से पढ़वाइए” → review with 7 rows + confidence, deceased warning and the conservative Prism advisory; “यह जानकारी फ़ॉर्म में भरिए” → Facts step showed the paper fields (`age: "68"`, `phone` empty) and Prism mismatch advisory 98 %; **zero console/page errors**, no horizontal overflow (`scrollWidth 390`), calls were exactly `structure`, `translate`, `document` POST + 2 polls, `decide` ×2 |

**Issues found live and fixed (each covered by new tests):**

1. `sarvam-105b` returned all nulls without a worked example → added `structureSystemPrompt(lang)` with a per-language example and the canonical scheme map; verified live on the route.
2. `CaseApp` skipped the JSON-number `age` from the API (`typeof raw !== "string"`) and let AI text override the deterministic local phone → extracted `applyAiStoryFields` + `verifyAiIdentifier` (numeric age applied; text fields refined; `pensionType` must be canonical; AI `phone`/`pppId` never override local values and are accepted only when they appear verbatim in the transcript).
3. Local PPP regex missed “परिवार आईडी नंबर 123456789012” → added Hindi number words (`नंबर`, `नम्बर`, `संख्या`, `नं॰`) to the suffix group.

New tests: `tests/unit/sarvam.test.ts` prompt assertions (88 tests in file); `tests/unit/case-parser.test.ts` `verifyAiIdentifier` + `applyAiStoryFields` + Hindi-“नंबर” PPP cases; `tests/e2e/ai-features.spec.ts` mocked-structure walkthrough proving number `age` applies and a misread AI phone is rejected in the real browser (10 AI E2E tests). Totals: **193 unit + 51 E2E**, all passing.

### Verified live on 28 Dec 2026 (deployed Vercel + Render, real key in platform env)

`SARVAM_API_KEY` is set as a server-side environment variable in both the Vercel project and the Render service (never committed). Against both live HTTPS origins:

| Check | Vercel (`vivus-psi.vercel.app`) | Render (`vivus-tqpy.onrender.com`) |
| --- | --- | --- |
| `GET /api/ai/status` | all capabilities `true`, `provider: "sarvam"` | all capabilities `true`, `provider: "sarvam"` |
| `POST /api/ai/structure` (Hindi widow-pension story) | `सुनीता देवी` / `रामकुमार` / `खानपुर` / `सोनीपत` / `वृद्धावस्था पेंशन`, nulls where absent | `आशा देवी` / `सुरेश` / `age: 54` (number) / `रोहतक` / `विधवा पेंशन` / `phone: "9812345678"`, `pppId: null` |
| `POST /api/ai/ask` | grounded answer + published source | grounded answer + published source |
| Cross-origin `POST /api/ai/structure` (`Origin: https://evil.example`) | `403 CROSS_ORIGIN` | (same-origin guard is shared code; E2E covers it locally) |

Not run against the live deployments: browser UI walkthroughs of the AI panels, dictation/read-aloud, Document AI, Prism, translation and Sahayak UI clicks; those were verified on localhost on 27 Dec (§ above) and by mocked E2E. See `docs/DEPLOYMENT.md` §12 for the deployment record.

### Still not verified live — check before/at launch

- [ ] `402 AI_NO_CREDITS` against the real API (zero-credit key) and its message in the browser UI — unit-tested only; the never-retry rule is in code.
- [ ] `401/403` bad-key path and `429` busy path against the live API — unit-tested only.
- [ ] App-side `429 RATE_LIMITED` message in the UI (the limiter itself is unit-tested).
- [ ] Bulbul voices judged by ear on real phones, both languages; `SARVAM_TTS_SPEAKER` override.
- [ ] Real microphone recording through `MediaRecorder` (webm/opus) → Dictate/Saaras. The live audio test used a RIFF WAV generated by Bulbul, which both models accepted.
- [ ] Sarvam Translate (`sarvam-translate:v1`) through the browser UI — verified through the route only.
- [ ] Document AI on a real phone photo (lighting, angle, blur) and on multi-page papers — only a clean PNG sample was tested; the route accepts JPG/PNG only.
- [ ] English `/en/case` UI walkthrough with a live key — route-level English verified; UI covered by mocked E2E only.
- [ ] Sahayak threshold/top-k on a wider set of real Hindi/English questions, and embedding costs.
- [ ] A live Sarvam Voice Agent in the dashboard calling `/api/voice/tool` (the webhook contract was exercised with curl); Content Studio and Cowork are playbooks only; `npm run dub:shorts` not run.
- [ ] Load, latency and cost under concurrency; check the Sarvam dashboard usage after staging traffic.

### Keeping the key safe

- `.env.local` is git-ignored and never committed; do not paste keys into docs, tickets or `NEXT_PUBLIC_*`.
- If a key has been shared in chat or logs, rotate it in the Sarvam dashboard, update env and restart. `GET /api/ai/status` only ever returns booleans.
- The live smoke scripts and sample files live under `/tmp`, not in the repo.

---

## 8. Known limitations and things to re-check

- **Tested live vs. tested with stubs:** §7 is the exact split. Unit tests and E2E still stub the network / run key-less so they stay deterministic and free.
- **Phone and Family ID:** AI never overrides a phone/PPP the local regex read, and AI may fill a blank identifier only when it appears verbatim in the transcript. Speak digits clearly; the user still confirms every field on the Facts step.
- **Prism on a field summary is conservative:** sending only Document AI’s extracted fields gave `doc_unclear` (0.438) and the UI says “AI could not give a confident hint” instead of guessing; a text naming the paper gave 0.966. Do not tune this into a guess.
- **Dictate cleanup:** live run returned the transcript with punctuation and `cleaned: true`; the raw-transcript fallback remains for degraded output.
- **Speakers:** `aparna_hi_customer` and `simran_en_customer` were accepted by Bulbul v4 Flash; quality not judged by ear yet. `SARVAM_TTS_SPEAKER` overrides both.
- **Embeddings endpoint:** still called through `client.fetch("/v2/embeddings")` because the pinned SDK has no typed embeddings resource; live calls produced vectors that ranked relevant pages at 0.78–0.81 and an unrelated question at 0.57. Keep query and corpus on the same model.
- **No streaming:** replies arrive complete; timeouts 25 s default, 35 s structure, 45 s Dictate, 60 s Document AI.
- **Single voice secret, no rotation:** `/api/voice/tool` supports one shared secret; rotate in the dashboard and env together.
- **Credit exhaustion:** `402` is mapped before any retry and never retried; verify with a zero-credit key before launch.
