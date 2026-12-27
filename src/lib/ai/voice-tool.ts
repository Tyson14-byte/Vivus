import { createHash, timingSafeEqual } from "node:crypto";
import { checklistNote, enclosureSuggestions } from "@/lib/case/template";
import { FAQ_ITEMS, FAQ_ITEMS_EN } from "@/lib/faq";
import type { AiLang } from "./sarvam";

/**
 * Pure helpers for the Sarvam Voice Agent tool webhook (/api/voice/tool).
 * A voice agent deployed in Sarvam's dashboard (Samvaad) can call this webhook
 * mid-call to read Vivus's fixed suggestions. It answers from static content
 * only — no model call happens here, so nothing can be invented.
 */

export type VoiceToolAction = "checklist" | "helplines" | "how_it_works" | "faq";

export interface VoiceToolReply {
  language: AiLang;
  title: string;
  /** Short sentence the agent can say as-is. */
  speak: string;
  /** Longer answer text (empty for list-style actions). */
  answer: string;
  /** List items (suggested papers, helpline numbers). */
  items: string[];
  /** For FAQ lookups: whether a matching published answer was found; null otherwise. */
  grounded: boolean | null;
  disclaimer: string;
}

/** Constant-time comparison of the shared tool secret (hashed to equal length). */
export function toolSecretMatches(provided: string, expected: string): boolean {
  if (!provided || !expected) return false;
  const a = createHash("sha256").update(provided, "utf8").digest();
  const b = createHash("sha256").update(expected, "utf8").digest();
  return timingSafeEqual(a, b);
}

const DISCLAIMER: Record<AiLang, string> = {
  hi: "Vivus कोई सरकारी पोर्टल नहीं है। यह कुछ जमा नहीं करता। काग़ज़, शुल्क और समय-सीमा की पुष्टि कार्यालय या सरकारी हेल्पलाइन से कीजिए।",
  en: "Vivus is not a government portal and submits nothing. Confirm papers, fees and deadlines with the office or the government helpline.",
};

const STOPWORDS = new Set([
  "क्या", "का", "की", "के", "में", "है", "हैं", "से", "को", "और", "या", "कि", "पर", "यह", "वह",
  "मैं", "मेरा", "मेरी", "मेरे", "कैसे", "कब", "कहाँ", "कौन", "क्यों", "एक", "भी", "तो", "ही",
  "what", "how", "is", "are", "the", "a", "an", "to", "of", "in", "for", "my", "i", "do", "does",
  "can", "will", "on", "and", "or", "it", "me", "when", "where", "who", "why", "with", "about",
]);

export function queryTokens(text: string): string[] {
  const seen = new Set<string>();
  const tokens: string[] = [];
  // `\p{M}` keeps Devanagari vowel signs and nasal marks inside their word
  // (Mc/Mn marks are not `\p{L}`), so “जानकारी” stays one token.
  for (const raw of text.toLowerCase().split(/[^\p{L}\p{N}\p{M}]+/u)) {
    const token = raw.trim();
    if (token.length < 2 || STOPWORDS.has(token) || seen.has(token)) continue;
    seen.add(token);
    tokens.push(token);
  }
  return tokens;
}

/**
 * Pure: local keyword lookup over the published FAQ. No AI is involved, so the
 * voice agent only ever hears reviewed answers. Returns grounded=false when
 * no published answer matches.
 */
export function answerFaqLocal(
  query: string,
  lang: AiLang,
): { grounded: boolean; question: string; answer: string } {
  const tokens = queryTokens(query);
  if (tokens.length === 0) return { grounded: false, question: "", answer: "" };
  const faqs = lang === "en" ? FAQ_ITEMS_EN : FAQ_ITEMS;
  let best = -1;
  let bestScore = 0;
  faqs.forEach((item, index) => {
    const question = item.q.toLowerCase();
    const answer = item.a.toLowerCase();
    let score = 0;
    for (const token of tokens) {
      if (question.includes(token)) score += 3;
      else if (answer.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = index;
    }
  });
  if (best < 0 || bestScore < 2) return { grounded: false, question: "", answer: "" };
  return { grounded: true, question: faqs[best].q, answer: faqs[best].a };
}

const HELPLINE_LABELS: Record<AiLang, Array<{ label: string; note: string }>> = {
  hi: [
    { label: "हरियाणा समाज कल्याण हेल्पलाइन", note: "सार्वजनिक सरकारी स्रोत से। समय और सेवा की पुष्टि फ़ोन पर कर लें।" },
    { label: "टोल-फ़्री हेल्पलाइन", note: "सार्वजनिक सरकारी स्रोत से। कार्यालय जाने से पहले पुष्टि कर लें।" },
  ],
  en: [
    { label: "Haryana Social Welfare Helpline", note: "From a public government source. Confirm timings and service on the call." },
    { label: "Toll-free Helpline", note: "From a public government source. Confirm before visiting an office." },
  ],
};
const HELPLINE_NUMBERS = ["0172-2715090", "1800-2000-023"];

const HOW_IT_WORKS: Record<AiLang, string> = {
  hi: "Vivus चार कदमों में काम करता है: (1) आप अपनी बात बोलकर या लिखकर बताते हैं, (2) काग़ज़ से मिलाकर जानकारी जाँचते और सुधारते हैं, (3) तैयार आवेदन पत्र पढ़ते या सुनते हैं और प्रिंट या PDF करते हैं, (4) कार्यालय में ख़ुद जमा करके तारीख़, संदर्भ नंबर और आगे की बातचीत यहाँ दर्ज करते हैं। Vivus कुछ भी अपने आप जमा नहीं करता।",
  en: "Vivus works in four steps: (1) you tell your story by voice or text, (2) you check the details against your paper and correct them, (3) you read or listen to the prepared application letter and print or save it as PDF, (4) you submit it yourself at the office and record the date, reference number and follow-ups here. Vivus never submits anything automatically.",
};

/** Builds the deterministic reply for one tool call. */
export function buildVoiceToolReply(
  action: VoiceToolAction,
  lang: AiLang,
  query = "",
): VoiceToolReply {
  const disclaimer = DISCLAIMER[lang];

  if (action === "checklist") {
    const items = [...enclosureSuggestions(lang)];
    const note = checklistNote(lang);
    return {
      language: lang,
      title: lang === "en" ? "Suggested papers (not an official list)" : "सुझावित काग़ज़ (सरकारी सूची नहीं)",
      speak:
        lang === "en"
          ? "These are only suggested papers, not an official list. Please confirm with the office which papers and how many copies are needed."
          : "यह सिर्फ़ सुझाव सूची है, सरकारी सूची नहीं। कार्यालय में पुष्टि करें कि कौन-से काग़ज़ और कितनी प्रतियाँ चाहिए।",
      answer: note,
      items,
      grounded: null,
      disclaimer,
    };
  }

  if (action === "helplines") {
    const labels = HELPLINE_LABELS[lang];
    const items = labels.map((entry, i) => `${entry.label}: ${HELPLINE_NUMBERS[i]}`);
    return {
      language: lang,
      title: lang === "en" ? "Government helpline numbers" : "सरकारी हेल्पलाइन नंबर",
      speak:
        lang === "en"
          ? "For immediate help, call the Haryana Social Welfare Helpline at 0 1 7 2, 2 7 1 5 0 9 0, or the toll-free helpline at 1 8 0 0, 2 0 0 0, 0 2 3. For emergencies only, call 1 1 2."
          : "तुरंत मदद के लिए हरियाणा समाज कल्याण हेल्पलाइन 0 1 7 2, 2 7 1 5 0 9 0 पर, या टोल-फ़्री हेल्पलाइन 1 8 0 0, 2 0 0 0, 0 2 3 पर कॉल कीजिए। सिर्फ़ आपात स्थिति में 1 1 2 पर कॉल कीजिए।",
      answer: labels.map((entry) => `${entry.label} — ${entry.note}`).join(" "),
      items: [...items, lang === "en" ? "Emergency help only: 112" : "सिर्फ़ आपातकालीन मदद: 112"],
      grounded: null,
      disclaimer,
    };
  }

  if (action === "how_it_works") {
    return {
      language: lang,
      title: lang === "en" ? "How Vivus works" : "Vivus कैसे काम करता है",
      speak: HOW_IT_WORKS[lang],
      answer: HOW_IT_WORKS[lang],
      items: [],
      grounded: null,
      disclaimer,
    };
  }

  const faq = answerFaqLocal(query, lang);
  if (faq.grounded) {
    return {
      language: lang,
      title: faq.question,
      speak: faq.answer,
      answer: faq.answer,
      items: [faq.question],
      grounded: true,
      disclaimer,
    };
  }
  const notFound =
    lang === "en"
      ? "I could not find this in Vivus's published questions. Please call the government helpline or ask the concerned office — I will not guess."
      : "Vivus के प्रकाशित सवालों में इसका जवाब नहीं मिला। कृपया सरकारी हेल्पलाइन पर कॉल कीजिए या संबंधित कार्यालय से पूछिए — मैं अंदाज़ा नहीं लगाऊँगा।";
  return {
    language: lang,
    title: lang === "en" ? "Not found in Vivus's questions" : "Vivus के सवालों में नहीं मिला",
    speak: notFound,
    answer: notFound,
    items: [],
    grounded: false,
    disclaimer,
  };
}
