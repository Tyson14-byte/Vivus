import type { SarvamAI } from "sarvamai";
import type { SahayakResult } from "@/lib/ai/types";
import { ApiError } from "@/lib/security/errors";
import {
  KNOWLEDGE_DOCS,
  knowledgeDocById,
  type KnowledgeDoc,
} from "./knowledge";
import {
  chatText,
  cosineRank,
  documentEmbeddingInput,
  embedRaw,
  queryEmbeddingInput,
  type AiLang,
} from "./sarvam";

/**
 * Sahayak — grounded Q&A over Vivus's own reviewed pages.
 *
 * 1. The question is embedded with EmbeddingGemma 2 (`task: search result | query: ...`).
 * 2. The Vivus corpus for the page language is embedded once per process
 *    (`title: ... | text: ...`) and ranked by cosine similarity, top 4.
 * 3. If the best match is below SAHAYAK_MIN_SCORE the helper refuses to answer.
 * 4. Otherwise Sarvam 105B may rephrase ONLY the retrieved sources and must cite
 *    their ids. Unknown ids are dropped. If the model gives no valid citation
 *    (or the chat call fails), the best matching source is shown verbatim.
 *
 * The assistant never answers from general knowledge: fees, deadlines, forms
 * and steps are never invented.
 */

export const SAHAYAK_MIN_SCORE = 0.42;
export const SAHAYAK_TOP_K = 4;
export const SAHAYAK_MAX_QUESTION_CHARS = 400;

export type { SahayakResult } from "@/lib/ai/types";

const CITATION_RE = /\[([A-Za-z0-9_-]{2,48})\]/g;

/**
 * Pure: validates the model's citation ids against the retrieved set, drops
 * unknown ids, strips markdown and citation tokens. An empty `sourceIds` means
 * the answer is not grounded and must not be shown as-is.
 */
export function parseSahayakAnswer(
  content: string,
  allowedIds: string[],
): { answer: string; sourceIds: string[] } {
  const allowed = new Set(allowedIds);
  const sourceIds: string[] = [];
  let text = typeof content === "string" ? content : "";

  text = text.replace(CITATION_RE, (_match, id: string) => {
    if (allowed.has(id) && !sourceIds.includes(id)) sourceIds.push(id);
    return " ";
  });

  const answer = text
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/[*_#`>]+/g, " ")
    .replace(/[ \t]+/g, " ")
    .replace(/\s*\n\s*/g, " ")
    .trim()
    .slice(0, 900);

  if (!answer || /^INSUFFICIENT\b/i.test(answer)) return { answer: "", sourceIds: [] };
  if (sourceIds.length === 0) return { answer: "", sourceIds: [] };
  return { answer, sourceIds };
}

/** Pure: system + user prompt for the grounded answer call. */
export function buildSahayakMessages(
  question: string,
  lang: AiLang,
  docs: KnowledgeDoc[],
): SarvamAI.ChatCompletionRequestMessage[] {
  const system =
    "You are Vivus Sahayak, a careful helper for families in Haryana whose pension stopped because a record wrongly shows them as deceased. " +
    "Answer ONLY using the SOURCES given in the user message. Never use outside knowledge. Never state or guess any government fee, deadline, office, officer, form name, helpline number, eligibility rule or step that is not written in the sources. " +
    "Reply in " +
    (lang === "en" ? "simple English" : "simple Hindi in Devanagari script") +
    ", in at most 70 words, as plain text with no markdown, no lists and no greetings. " +
    "After each fact, cite its source id in square brackets exactly as given, for example [hi-faq-2]. Use only ids that appear in SOURCES. " +
    "If the sources do not clearly answer the question, reply with exactly: INSUFFICIENT";
  const sourceText = docs
    .map((doc) => `[${doc.id}] ${doc.title}\n${doc.text}`)
    .join("\n\n");
  return [
    { role: "system", content: system },
    { role: "user", content: `SOURCES:\n${sourceText}\n\nQUESTION: ${question}` },
  ];
}

type CorpusVector = { id: string; vector: number[] };

let corpusCache: Partial<Record<AiLang, CorpusVector[]>> = {};
let corpusPending: Partial<Record<AiLang, Promise<CorpusVector[]>>> = {};

/** Test helper: clears the in-process corpus embedding cache. */
export function resetSahayakCache(): void {
  corpusCache = {};
  corpusPending = {};
}

async function corpusVectors(lang: AiLang): Promise<CorpusVector[]> {
  const cached = corpusCache[lang];
  if (cached) return cached;
  const pending = corpusPending[lang];
  if (pending) return pending;
  const docs = KNOWLEDGE_DOCS.filter((doc) => doc.lang === lang);
  const request = embedRaw(docs.map((doc) => documentEmbeddingInput(doc.title, doc.text)))
    .then((vectors) => {
      const out = docs.map((doc, i) => ({ id: doc.id, vector: vectors[i] }));
      corpusCache[lang] = out;
      return out;
    })
    .finally(() => {
      delete corpusPending[lang];
    });
  corpusPending[lang] = request;
  return request;
}

function verbatimResult(doc: KnowledgeDoc, topScore: number, closestSourceId: string): SahayakResult {
  return {
    grounded: true,
    answer: doc.text,
    sourceIds: [doc.id],
    closestSourceId,
    topScore,
  };
}

export async function askSahayak(questionRaw: string, lang: AiLang = "hi"): Promise<SahayakResult> {
  const question = questionRaw.trim().slice(0, SAHAYAK_MAX_QUESTION_CHARS);
  if (question.length < 2) {
    throw new ApiError(400, "VALIDATION_ERROR", "सवाल लिखकर भेजिए।");
  }

  const [queryVector] = await embedRaw([queryEmbeddingInput(question)]);
  const corpus = await corpusVectors(lang);
  const ranked = cosineRank(queryVector, corpus, SAHAYAK_TOP_K, -1);
  const closestSourceId = ranked[0]?.id ?? null;
  const topScore = ranked[0]?.score ?? 0;

  if (!closestSourceId || topScore < SAHAYAK_MIN_SCORE) {
    return { grounded: false, answer: "", sourceIds: [], closestSourceId, topScore };
  }

  const hits = ranked
    .map((hit) => ({ hit, doc: knowledgeDocById(hit.id) }))
    .filter((entry): entry is { hit: { id: string; score: number }; doc: KnowledgeDoc } =>
      Boolean(entry.doc && entry.doc.lang === lang),
    );
  if (hits.length === 0) {
    return { grounded: false, answer: "", sourceIds: [], closestSourceId: null, topScore };
  }
  const docs = hits.map((entry) => entry.doc);
  const allowedIds = docs.map((doc) => doc.id);

  let content: string;
  try {
    content = await chatText(
      buildSahayakMessages(question, lang, docs),
      { maxTokens: 1200, temperature: 0.1, reasoningEffort: "low", timeoutInSeconds: 30 },
      "सहायक से जवाब नहीं मिला। फिर कोशिश कीजिए।",
    );
  } catch (error) {
    // Retrieval already succeeded; show the best matching published answer verbatim.
    if (
      error instanceof ApiError &&
      (error.code === "AI_TIMEOUT" || error.code === "AI_UPSTREAM" || error.code === "AI_BAD_RESPONSE")
    ) {
      return verbatimResult(docs[0], topScore, closestSourceId);
    }
    throw error;
  }

  if (/^INSUFFICIENT\b/i.test(content.trim())) {
    return { grounded: false, answer: "", sourceIds: [], closestSourceId, topScore };
  }

  const parsed = parseSahayakAnswer(content, allowedIds);
  if (!parsed.answer || parsed.sourceIds.length === 0) {
    return verbatimResult(docs[0], topScore, closestSourceId);
  }
  return {
    grounded: true,
    answer: parsed.answer,
    sourceIds: parsed.sourceIds,
    closestSourceId,
    topScore,
  };
}
