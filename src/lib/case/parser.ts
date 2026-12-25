import { EMPTY_FIELDS, type CaseFields } from "./types";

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
    /(?:परिवार\s+पहचान\s+पत्र|परिवार\s+पहचान|पीपीपी|फैमिली\s+आईडी|फ़ैमिली\s+आईडी|परिवार\s+आईडी|family\s+id|family\s+identification|ppp\s+(?:id|number|card))(?:\s*(?:number|no\.?|card))?(?:\s+is\s+|\s*[:\-]?\s*)(?=[A-Za-z/-]*\d)([A-Za-z0-9/-]{6,20})/i.exec(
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
