import {
  EMPTY_FIELDS,
  FIELD_KEYS,
  PENSION_TYPES,
  type CaseFields,
  type FieldKey,
  type FieldSource,
} from "./types";

/**
 * Local, deterministic Hindi/Hinglish/English fact extractor. It only copies
 * phrases the speaker actually said; missing facts stay blank. When Sarvam is
 * configured the server may refine these fields, but any AI value is still
 * shown to the user for confirmation and never drives the rule engine.
 * Stored values are language-neutral: pension schemes are always saved as the
 * canonical Hindi scheme key.
 */

const DEVANAGARI_DIGITS = "०१२३४५६७८९";

export function normalizeDigits(input: string): string {
  return input.replace(/[०-९]/g, (d) => String(DEVANAGARI_DIGITS.indexOf(d)));
}

const STOP_WORDS = new Set([
  "है",
  "हैं",
  "हूँ",
  "हूं",
  "हू",
  "था",
  "थी",
  "थे",
  "जी",
  "का",
  "की",
  "के",
  "को",
  "में",
  "मे",
  "से",
  "पर",
  "और",
  "एवं",
  "जिला",
  "ज़िला",
  "गाँव",
  "गांव",
  "रहता",
  "रहती",
  "रहता",
  "हूँ।",
  // English stop words (kept lower-case for case-insensitive lookups below)
  "i",
  "am",
  "is",
  "are",
  "my",
  "from",
  "in",
  "of",
  "the",
  "and",
  "live",
  "lives",
  "living",
  "years",
  "year",
  "old",
  "age",
  "aged",
  "village",
  "town",
  "city",
  "district",
  "tehsil",
  "block",
  "number",
  "no",
]);

function tokensAfter(text: string, startIndex: number, maxWords = 3): string[] {
  // Keep dotted English honorifics ("Mr. Kamal Dev") in the same clause.
  const rest = text
    .slice(startIndex)
    .replace(/\b(Mr|Mrs|Ms|Dr|Shri|Smt)\.\s+/gi, "$1 ");
  // stop at the end of the clause/sentence (danda, newline, comma or full stop)
  const clause = rest.split(/[।;\n]|(?:\s*,\s*)|(?:\.\s)|(?:\.$)/)[0] ?? "";
  const words = clause
    .replace(/[?!]/g, " ")
    .split(/\s+/)
    .map((w) => w.replace(/^["'“”‘’]+|["'“”‘’,.]+$/g, ""))
    .filter(Boolean);
  const out: string[] = [];
  for (const word of words) {
    if (out.length >= maxWords) break;
    if (STOP_WORDS.has(word) || STOP_WORDS.has(word.toLowerCase())) break;
    if (/^\d+$/.test(word) && out.length > 0) break;
    out.push(word);
  }
  return out;
}

function captureByMarker(
  text: string,
  marker: RegExp,
  maxWords = 3,
): string {
  const match = marker.exec(text);
  if (!match) return "";
  return tokensAfter(text, (match.index ?? 0) + match[0].length, maxWords).join(" ");
}

function cleanName(value: string): string {
  return value
    .replace(/^(श्रीमती|श्री|श्रीमान|स्वर्गीय|Late|Mr\.?|Mrs\.?|Ms\.?|Shri|Smt\.?)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function extractStoryFields(rawTranscript: string): Partial<CaseFields> {
  const text = normalizeDigits(rawTranscript || "");
  const fields: Partial<CaseFields> = {};

  // Own name — prefer explicit "मेरा नाम" / "My name is", else a sentence starting with "नाम".
  let name =
    captureByMarker(text, /(?:मेरा\s+नाम|मेरा\s+नाम\s+है|अपना\s+नाम)\s*[:\-]?\s*/, 3) ||
    captureByMarker(text, /(?:my\s+name\s+is|name\s+is|name)\s*[:\-]?\s*/i, 3) ||
    captureByMarker(text, /(?:^|[।,]\s*)नाम\s*[:\-]?\s*/, 3);
  name = cleanName(name);
  if (name) fields.fullName = name;

  // Guardian name
  const guardian = cleanName(
    captureByMarker(
      text,
      /(?:पिता|पति|पिताजी|पत्नी|माता|माँ)\s*(?:का|के|की)?\s*नाम\s*(?:है\s*)?[:\-]?\s*/,
      4,
    ) ||
      captureByMarker(
        text,
        /(?:father|husband|mother|wife)(?:'s|’s|s)?\s+name\s*(?:is\s*)?[:\-]?\s*/i,
        4,
      ) ||
      captureByMarker(text, /(?:son|daughter|wife)\s+of\s+/i, 4),
  );
  if (guardian) fields.guardianName = guardian;

  // Age
  const ageMatch =
    /(?:उम्र|आयु)\s*(?:है\s*)?[:\-]?\s*(\d{1,3})/.exec(text) ||
    /(\d{1,3})\s*(?:साल|वर्ष|बरस|की\s+उम्र)/.exec(text) ||
    /(?:i\s+am|age\s*(?:is)?|aged)\s*[:\-]?\s*(\d{1,3})(?:\s*years?\s*old)?/i.exec(text) ||
    /(\d{1,3})\s*years?\s*(?:old|of\s+age)/i.exec(text);
  if (ageMatch) {
    const age = Number(ageMatch[1]);
    if (age >= 1 && age <= 120) fields.age = String(age);
  }

  // Village / locality
  const village = captureByMarker(
    text,
    /(?:गाँव|गांव|ग्राम|मोहल्ला|कॉलोनी|नगर|शहर)\s*(?:में\s+)?/,
    3,
  ) || captureByMarker(
    text,
    /(?:live\s+in|residing\s+in|resident\s+of|my\s+village\s+is|village|town|locality)(?:\s+village)?\s+/i,
    3,
  );
  if (village) fields.village = cleanName(village);

  // District
  const district = captureByMarker(text, /(?:जिला|ज़िला)\s*/, 2) ||
    captureByMarker(text, /(?:my\s+)?district\s*(?:is\s*)?[:\-]?\s*/i, 2) ||
    /([A-Za-z]+)\s+district\b/i.exec(text)?.[1] ||
    "";
  if (district) fields.district = cleanName(district);

  // PPP / Family ID — prefer the identifier near an explicit marker, else a 9-digit number.
  const nearMarker =
    /(?:परिवार\s+पहचान\s+पत्र|परिवार\s+पहचान|पीपीपी|फैमिली\s+आईडी|फ़ैमिली\s+आईडी|परिवार\s+आईडी|family\s+id|family\s+identification|ppp\s+(?:id|number|card))(?:\s*(?:number|no\.?|card|नंबर|नम्बर|संख्या|नं॰))?(?:\s+is\s+|\s*[:\-]?\s*)(?=[A-Za-z/-]*\d)([A-Za-z0-9/-]{6,20})/i.exec(
      text,
    );
  const nineDigit = /(?:^|[^\d])(\d{9})(?!\d)/.exec(text);
  const ppp = nearMarker?.[1] || nineDigit?.[1] || "";
  if (/^[A-Za-z0-9/-]{6,20}$/.test(ppp)) fields.pppId = ppp;

  // Mobile — 10 digits starting 6–9, with optional +91 / 0 prefix and an
  // optional space or dash between the two groups of five (98123 45678).
  const phoneMatch =
    /(?:^|[^\d])(?:\+?91[\s-]?|0)?([6-9]\d{4})[\s-]?(\d{5})(?!\d)/.exec(text);
  if (phoneMatch) fields.phone = `${phoneMatch[1]}${phoneMatch[2]}`;

  // Pension type
  if (/वृद्धावस्था|बुढ़ापा|बुढ़ापे|वृद्ध\s*पेंशन|old[\s-]*age/i.test(text)) {
    fields.pensionType = "वृद्धावस्था पेंशन";
  } else if (/विधवा|widow/i.test(text)) {
    fields.pensionType = "विधवा पेंशन";
  } else if (/दिव्यांग|दिव्यंग|विकलांग|disab/i.test(text)) {
    fields.pensionType = "दिव्यांग पेंशन";
  }

  return fields;
}

/**
 * Identifier claims from an AI extractor are only trusted when the identifier
 * literally appears in the transcript. Live testing showed the model can misread
 * one digit of a spoken phone number (9812345678 -> 9812345698); a single wrong
 * digit must never reach the form from AI. Digit spelling such as Devanagari
 * digits, spaces and dashes is normalised before the check.
 */
export function verifyAiIdentifier(
  kind: "phone" | "pppId",
  value: string,
  transcript: string,
): string {
  const text = normalizeDigits(transcript);
  if (kind === "phone") {
    const digits = normalizeDigits(value).replace(/\D/g, "");
    let ten = digits;
    if (ten.length === 12 && ten.startsWith("91")) ten = ten.slice(2);
    else if (ten.length === 11 && ten.startsWith("0")) ten = ten.slice(1);
    if (!/^[6-9]\d{9}$/.test(ten)) return "";
    return text.replace(/\D/g, "").includes(ten) ? ten : "";
  }
  const cleaned = value.normalize("NFKC").trim().slice(0, 20);
  if (!/^[A-Za-z0-9/-]{6,20}$/.test(cleaned)) return "";
  const squash = (s: string) => s.replace(/[^A-Za-z0-9/-]/g, "").toLowerCase();
  return squash(text).includes(cleaned.toLowerCase()) ? cleaned : "";
}

export interface AiStoryMerge {
  fields: CaseFields;
  sources: Record<FieldKey, FieldSource>;
  structuredByAI: boolean;
}

const AI_TEXT_LIMITS: Record<"fullName" | "guardianName" | "village" | "district", number> = {
  fullName: 120,
  guardianName: 120,
  village: 120,
  district: 120,
};

/**
 * Merges optional Sarvam 105B story fields over the deterministic local parse.
 * - Text fields and age may be refined by AI (the user still confirms them).
 * - `pensionType` must be a canonical scheme key.
 * - `phone` and `pppId` never override a value the local regex already read,
 *   and an AI identifier is accepted only when it appears verbatim in the
 *   transcript (see `verifyAiIdentifier`).
 * - Anything malformed is ignored; the local parse always survives.
 */
export function applyAiStoryFields(
  localFields: CaseFields,
  localSources: Record<FieldKey, FieldSource>,
  aiFields: unknown,
  transcript: string,
): AiStoryMerge {
  const fields: CaseFields = { ...localFields };
  const sources: Record<FieldKey, FieldSource> = { ...localSources };
  if (!aiFields || typeof aiFields !== "object" || Array.isArray(aiFields)) {
    return { fields, sources, structuredByAI: false };
  }
  const rawMap = aiFields as Record<string, unknown>;
  let structuredByAI = false;

  for (const key of FIELD_KEYS) {
    const raw = rawMap[key];
    let value = "";

    if (key === "age") {
      const age =
        typeof raw === "number" && Number.isInteger(raw)
          ? raw
          : typeof raw === "string" && /^\d{1,3}$/.test(raw.trim())
            ? Number(raw.trim())
            : NaN;
      if (!(age >= 1 && age <= 120)) continue;
      value = String(age);
    } else if (typeof raw === "string") {
      value = raw.normalize("NFKC").trim();
    } else {
      continue;
    }
    if (!value) continue;

    if (key === "pensionType") {
      if (!PENSION_TYPES.includes(value as (typeof PENSION_TYPES)[number])) continue;
    } else if (key === "phone" || key === "pppId") {
      // Deterministic regex wins; AI may only fill a blank identifier and
      // only if the exact digits/characters are present in the transcript.
      if (fields[key].trim()) continue;
      value = verifyAiIdentifier(key, value, transcript);
      if (!value) continue;
    } else {
      // `age` has already been handled above, so only text fields reach here.
      const limit = AI_TEXT_LIMITS[key as keyof typeof AI_TEXT_LIMITS];
      value = value.slice(0, limit);
      if (!value) continue;
    }

    fields[key] = value;
    sources[key] = "voice";
    structuredByAI = true;
  }

  return { fields, sources, structuredByAI };
}

export function mergeFields(
  base: CaseFields,
  patch: Partial<CaseFields>,
): CaseFields {
  const out: CaseFields = { ...base };
  for (const key of Object.keys(patch) as Array<keyof CaseFields>) {
    const value = patch[key];
    if (typeof value === "string" && value.trim()) {
      out[key] = value.trim();
    }
  }
  return out;
}

export function buildFieldsFromStory(transcript: string): CaseFields {
  return { ...EMPTY_FIELDS, ...extractStoryFields(transcript) };
}

export function detectsMismatch(transcript: string): boolean {
  return /मृत|मौत|मरे|dead|deceased/i.test(transcript || "");
}
