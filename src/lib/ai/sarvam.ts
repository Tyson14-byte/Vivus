import { z } from "zod";
import { ApiError } from "@/lib/security/errors";
import type { DetectedAudio } from "@/lib/security/files";

/**
 * Minimal, server-only Sarvam REST client. The API key never leaves the server.
 * Endpoints and payloads follow docs.sarvam.ai (checked 24 Dec 2026):
 *  - POST /speech-to-text        model=saaras:v4
 *  - POST /text-to-speech        model=bulbul:v4-flash
 *  - POST /v2/chat/completions   model=sarvam-105b, JSON-schema response
 */

const DEFAULT_BASE = "https://api.sarvam.ai";

export function sarvamKey(): string {
  return (process.env.SARVAM_API_KEY ?? "").trim();
}

export function sarvamEnabled(): boolean {
  return sarvamKey().length > 0;
}

export function aiCapabilities() {
  const enabled = sarvamEnabled();
  return {
    stt: enabled,
    tts: enabled,
    structure: enabled,
    provider: enabled ? "sarvam" : "local",
  } as const;
}

function baseUrl(): string {
  return (process.env.SARVAM_API_BASE ?? DEFAULT_BASE).replace(/\/+$/, "");
}

async function sarvamFetch(
  path: string,
  init: RequestInit,
  timeoutMs = 25_000,
): Promise<Response> {
  const key = sarvamKey();
  if (!key) throw new ApiError(503, "AI_NOT_CONFIGURED", "AI सुविधा अभी चालू नहीं है।");

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${baseUrl()}${path}`, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        "api-subscription-key": key,
      },
      signal: controller.signal,
      cache: "no-store",
    });
    if (!res.ok) {
      // Never forward upstream bodies or headers; they may echo request data.
      console.warn(`[sarvam] upstream status ${res.status} for ${path}`);
      if (res.status === 429) {
        throw new ApiError(429, "AI_BUSY", "AI सेवा पर अभी भीड़ है। थोड़ी देर बाद कोशिश कीजिए।", {
          retryAfterSec: 20,
        });
      }
      throw new ApiError(502, "AI_UPSTREAM", "AI सेवा से जवाब नहीं मिला। फिर कोशिश कीजिए।");
    }
    return res;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    throw new ApiError(504, "AI_TIMEOUT", "AI सेवा में देर हो रही है। फिर कोशिश कीजिए।");
  } finally {
    clearTimeout(timer);
  }
}

export type AiLang = "hi" | "en";

export async function transcribeAudio(
  audio: Uint8Array,
  kind: DetectedAudio,
  lang: AiLang = "hi",
): Promise<string> {
  const form = new FormData();
  form.append(
    "file",
    new Blob([audio as BlobPart], { type: kind.mime }),
    `voice.${kind.ext}`,
  );
  form.append("model", "saaras:v4");
  form.append("mode", "transcribe");
  form.append("language_code", lang === "en" ? "en-IN" : "hi-IN");

  const res = await sarvamFetch("/speech-to-text", { method: "POST", body: form }, 30_000);
  const data = (await res.json().catch(() => null)) as { transcript?: unknown } | null;
  if (!data || typeof data.transcript !== "string") {
    throw new ApiError(502, "AI_BAD_RESPONSE", "आवाज़ समझ नहीं आई। फिर बोलकर देखिए।");
  }
  return data.transcript.trim().slice(0, 3000);
}

export const TTS_MAX_CHARS = 2500;

export async function synthesizeSpeech(
  text: string,
  lang: AiLang = "hi",
): Promise<Uint8Array> {
  const clean = text.trim();
  if (!clean) throw new ApiError(400, "VALIDATION_ERROR", "सुनाने के लिए पाठ खाली है।");
  if (clean.length > TTS_MAX_CHARS) {
    throw new ApiError(413, "TEXT_TOO_LONG", "पाठ बहुत लंबा है।");
  }

  const res = await sarvamFetch(
    "/text-to-speech",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        text: clean,
        language_code: lang === "en" ? "en-IN" : "hi-IN",
        speaker: process.env.SARVAM_TTS_SPEAKER || "shubh_enhi_ads",
        model: "bulbul:v4-flash",
        pace: 0.9,
        temperature: 0.4,
        output_audio_codec: "wav",
        speech_sample_rate: 22050,
        enable_preprocessing: true,
      }),
    },
    30_000,
  );

  const data = (await res.json().catch(() => null)) as { audios?: unknown } | null;
  const b64 = data && Array.isArray(data.audios) ? data.audios[0] : null;
  if (typeof b64 !== "string" || b64.length < 100) {
    throw new ApiError(502, "AI_BAD_RESPONSE", "आवाज़ तैयार नहीं हो सकी।");
  }
  const bytes = Buffer.from(b64, "base64");
  if (bytes.length < 44 || bytes.length > 15 * 1024 * 1024) {
    throw new ApiError(502, "AI_BAD_RESPONSE", "आवाज़ तैयार नहीं हो सकी।");
  }
  return new Uint8Array(bytes);
}

const storyFieldsSchema = {
  type: "object",
  additionalProperties: false,
  properties: {
    fullName: { type: ["string", "null"], description: "Applicant's own name as stated, in Devanagari if Hindi." },
    guardianName: { type: ["string", "null"], description: "Father's or husband's name as stated." },
    age: { type: ["integer", "null"], description: "Age in years if explicitly stated." },
    village: { type: ["string", "null"], description: "Village, town or locality if stated." },
    district: { type: ["string", "null"], description: "District in Haryana if stated." },
    pppId: { type: ["string", "null"], description: "Family ID / PPP number if explicitly stated." },
    pensionType: {
      type: ["string", "null"],
      enum: ["वृद्धावस्था पेंशन", "विधवा पेंशन", "दिव्यांग पेंशन", null],
      description: "Only if the speaker names the pension scheme; else null.",
    },
    phone: { type: ["string", "null"], description: "10-digit mobile number if stated." },
  },
  required: [
    "fullName",
    "guardianName",
    "age",
    "village",
    "district",
    "pppId",
    "pensionType",
    "phone",
  ],
} as const;

const storyOutputSchema = z.object({
  fullName: z.string().max(120).nullable(),
  guardianName: z.string().max(120).nullable(),
  age: z.number().int().min(1).max(120).nullable(),
  village: z.string().max(120).nullable(),
  district: z.string().max(120).nullable(),
  pppId: z.string().max(40).nullable(),
  pensionType: z
    .enum(["वृद्धावस्था पेंशन", "विधवा पेंशन", "दिव्यांग पेंशन"])
    .nullable(),
  phone: z.string().max(20).nullable(),
});

export type StoryFields = z.infer<typeof storyOutputSchema>;

/**
 * Optional: extracts only explicitly stated facts from a Hindi voice transcript.
 * This never decides steps, forms, fees or deadlines — those come from the rule pack.
 */
export async function structureStory(
  transcript: string,
  lang: AiLang = "hi",
): Promise<StoryFields> {
  const clean = transcript.trim();
  if (!clean) throw new ApiError(400, "VALIDATION_ERROR", "कहानी खाली है।");
  if (clean.length > 2500) throw new ApiError(413, "TEXT_TOO_LONG", "कहानी बहुत लंबी है।");

  const res = await sarvamFetch(
    "/v2/chat/completions",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "sarvam-105b",
        temperature: 0,
        max_tokens: 700,
        messages: [
          {
            role: "system",
            content:
              "You extract facts from a Hindi/Hinglish/English voice note for a pension record-correction helper in Haryana. " +
              "Return ONLY facts the speaker explicitly stated. Missing facts must be null. Never guess a name, number, age or place. " +
              "Do not give advice, steps, legal wording, fees or deadlines. Do not invent a PPP number. " +
              "Keep the speaker's spelling for names and places and keep " +
              (lang === "en" ? "English names and places in Latin script. " : "Devanagari names and places in Devanagari. ") +
              "pensionType must be one of the allowed enum values or null.",
          },
          { role: "user", content: clean },
        ],
        response_format: {
          type: "json_schema",
          json_schema: {
            name: "vivus_story_fields",
            strict: true,
            schema: storyFieldsSchema,
          },
        },
      }),
    },
    30_000,
  );

  const data = (await res.json().catch(() => null)) as {
    choices?: Array<{ message?: { content?: string | null } }>;
  } | null;
  const content = data?.choices?.[0]?.message?.content;
  if (typeof content !== "string") {
    throw new ApiError(502, "AI_BAD_RESPONSE", "कहानी से जानकारी नहीं निकल सकी।");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(content);
  } catch {
    throw new ApiError(502, "AI_BAD_RESPONSE", "कहानी से जानकारी नहीं निकल सकी।");
  }
  const parsed = storyOutputSchema.safeParse(raw);
  if (!parsed.success) {
    throw new ApiError(502, "AI_BAD_RESPONSE", "कहानी से जानकारी नहीं निकल सकी।");
  }
  return parsed.data;
}
