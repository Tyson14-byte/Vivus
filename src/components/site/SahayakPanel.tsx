"use client";

import { useEffect, useId, useRef, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Info,
  Loader2,
  MessageSquareText,
  Phone,
  Send,
  Sparkles,
} from "lucide-react";
import { FAQ_ITEMS, FAQ_ITEMS_EN } from "@/lib/faq";
import { knowledgeSourceLink } from "@/lib/ai/knowledge";
import type { Lang } from "@/lib/i18n";
import type { SahayakResult } from "@/lib/ai/types";

/**
 * Sahayak — optional grounded Q&A on the Help page (Token Factory embeddings +
 * Sarvam 105B). It answers only from Vivus's own published FAQ and safety
 * pages, always shows its sources, and says so plainly when no published
 * answer matches. When no Sarvam key is configured the panel shows a static
 * card with links to the FAQ and helplines instead.
 */

const MAX_QUESTION = 400;

const COPY = {
  hi: {
    eyebrow: "Vivus सहायक (AI)",
    title: "सवाल पूछिए — जवाब सिर्फ़ Vivus के अपने पन्नों से",
    lead: "यह सहायक आपके सवाल का जवाब Vivus के प्रकाशित सवाल-जवाब और सुरक्षा पन्नों में ढूँढ़ता है और स्रोत का लिंक भी दिखाता है। जो जवाब इन पन्नों में नहीं है, उसका अंदाज़ा नहीं लगाता।",
    label: "अपना सवाल लिखिए",
    placeholder: "जैसे: मेरी जानकारी कहाँ रहती है?",
    ask: "जवाब पूछिए",
    asking: "जवाब ढूँढ़ा जा रहा है…",
    chipsLabel: "जल्दी पूछने के लिए:",
    empty: "पहले अपना सवाल लिखिए।",
    tooShort: "थोड़ा और लिखिए ताकि सवाल समझ आए।",
    answerTitle: "सहायक का जवाब",
    sourcesTitle: "स्रोत:",
    disclaimer:
      "यह जवाब AI से तैयार है और सिर्फ़ ऊपर दिए Vivus के पन्नों पर आधारित है। यह सरकारी आदेश नहीं है — काग़ज़, शुल्क और समय-सीमा की पुष्टि कार्यालय या हेल्पलाइन से कीजिए।",
    ungroundedTitle: "इसका जवाब Vivus के प्रकाशित पन्नों में नहीं मिला",
    ungroundedBody:
      "सहायक सिर्फ़ उन्हीं सवालों का जवाब देता है जो Vivus के पन्नों पर लिखे हैं, इसलिए उसने अंदाज़ा नहीं लगाया। नीचे आम सवाल पढ़िए या सरकारी हेल्पलाइन पर बात कीजिए।",
    closest: "सबसे नज़दीकी आम सवाल:",
    seeFaq: "आम सवाल पढ़िए",
    callHelp: "हेल्पलाइन के नंबर देखिए",
    rateLimited: "बहुत ज़्यादा सवाल भेजे गए। थोड़ी देर रुककर फिर पूछिए।",
    noCredits: "AI सहायक के क्रेडिट अभी ख़त्म हैं। नीचे आम सवालों के जवाब पढ़िए या हेल्पलाइन पर कॉल कीजिए।",
    failed: "सहायक से जवाब नहीं मिला। थोड़ी देर बाद फिर पूछिए, या नीचे आम सवाल पढ़िए।",
    fallbackTitle: "AI सहायक अभी उपलब्ध नहीं है",
    fallbackBody:
      "इस समय सवाल-जवाब वाला AI सहायक चालू नहीं है। नीचे आम सवालों के जवाब पढ़िए, या सरकारी हेल्पलाइन पर कॉल कीजिए — विवरण ऊपर दिया है।",
  },
  en: {
    eyebrow: "Vivus Sahayak (AI)",
    title: "Ask a question — answered only from Vivus's own pages",
    lead: "This helper looks for your answer in Vivus's published questions and safety pages, and shows a link to the source. If the answer is not on these pages, it does not guess.",
    label: "Write your question",
    placeholder: "For example: Where does my information live?",
    ask: "Ask",
    asking: "Looking for an answer…",
    chipsLabel: "Ask quickly:",
    empty: "First write your question.",
    tooShort: "Please write a little more so the question is clear.",
    answerTitle: "Sahayak's answer",
    sourcesTitle: "Sources:",
    disclaimer:
      "This answer is AI-generated and based only on the Vivus pages shown above. It is not an official order — confirm papers, fees and deadlines with the office or the helpline.",
    ungroundedTitle: "No answer to this was found on Vivus's published pages",
    ungroundedBody:
      "The helper answers only from what is written on Vivus's own pages, so it did not guess. Read the common questions below or speak to the government helpline.",
    closest: "Closest common question:",
    seeFaq: "Read common questions",
    callHelp: "See helpline numbers",
    rateLimited: "Too many questions were sent. Wait a little and ask again.",
    noCredits: "The AI helper has no credits right now. Read the common questions below or call the helpline.",
    failed: "No answer came from the helper. Try again in a little while, or read the common questions below.",
    fallbackTitle: "The AI helper is not available right now",
    fallbackBody:
      "The AI question-and-answer helper is switched off at the moment. Read the common questions below or call the government helpline — details are above.",
  },
} as const;

type CapsResponse = { capabilities?: { qa?: boolean } } | null;
type AskResponse = (Partial<SahayakResult> & { ok?: boolean }) | null;

export function SahayakPanel({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const titleId = useId();
  const [enabled, setEnabled] = useState(false);
  const [question, setQuestion] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<SahayakResult | null>(null);
  const runRef = useRef(0);

  useEffect(() => {
    let alive = true;
    fetch("/api/ai/status", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? (res.json() as Promise<CapsResponse>) : null))
      .then((data) => {
        if (alive) setEnabled(Boolean(data?.capabilities?.qa));
      })
      .catch(() => {
        // Stays on the static card.
      });
    return () => {
      alive = false;
      runRef.current += 1;
    };
  }, []);

  async function ask(questionText: string) {
    const clean = questionText.trim();
    if (clean.length === 0) {
      setError(t.empty);
      return;
    }
    if (clean.length < 3) {
      setError(t.tooShort);
      return;
    }
    const run = ++runRef.current;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const res = await fetch("/api/ai/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ question: clean.slice(0, MAX_QUESTION), lang }),
      });
      const data = (await res.json().catch(() => null)) as AskResponse;
      if (run !== runRef.current) return;
      if (res.ok && data?.ok) {
        setResult({
          grounded: Boolean(data.grounded),
          answer: typeof data.answer === "string" ? data.answer : "",
          sourceIds: Array.isArray(data.sourceIds)
            ? data.sourceIds.filter((id): id is string => typeof id === "string")
            : [],
          closestSourceId: typeof data.closestSourceId === "string" ? data.closestSourceId : null,
          topScore: typeof data.topScore === "number" ? data.topScore : 0,
        });
      } else if (res.status === 429) {
        setError(t.rateLimited);
      } else if (res.status === 402) {
        setError(t.noCredits);
      } else if (res.status === 503) {
        setEnabled(false);
      } else {
        setError(t.failed);
      }
    } catch {
      if (run === runRef.current) setError(t.failed);
    } finally {
      if (run === runRef.current) setBusy(false);
    }
  }

  const faqs = lang === "en" ? FAQ_ITEMS_EN : FAQ_ITEMS;
  const chips = [faqs[2], faqs[3], faqs[5]].filter(Boolean).map((item) => item.q);

  if (!enabled) {
    return (
      <div className="sahayak-card sahayak-card--static" data-sahayak="off">
        <div className="sahayak-static-head">
          <span className="sahayak-icon" aria-hidden="true">
            <MessageSquareText size={24} />
          </span>
          <div>
            <h3>{t.fallbackTitle}</h3>
            <p>{t.fallbackBody}</p>
          </div>
        </div>
        <div className="sahayak-links">
          <a href="#faq" className="btn btn-secondary btn-sm">
            {t.seeFaq}
            <ArrowRight size={17} aria-hidden="true" />
          </a>
          <a href="#helplines" className="btn btn-quiet btn-sm">
            <Phone size={17} aria-hidden="true" />
            {t.callHelp}
          </a>
        </div>
      </div>
    );
  }

  const closestLink = result && !result.grounded && result.closestSourceId
    ? knowledgeSourceLink(result.closestSourceId, lang)
    : null;

  return (
    <section className="sahayak-card" aria-labelledby={titleId} data-sahayak="on">
      <div className="sahayak-head">
        <span className="sahayak-icon" aria-hidden="true">
          <Sparkles size={24} />
        </span>
        <div>
          <span className="eyebrow">{t.eyebrow}</span>
          <h3 id={titleId}>{t.title}</h3>
          <p>{t.lead}</p>
        </div>
      </div>

      <form
        className="sahayak-form"
        onSubmit={(e) => {
          e.preventDefault();
          void ask(question);
        }}
      >
        <label htmlFor="sahayak-question" className="sahayak-label">
          {t.label}
        </label>
        <textarea
          id="sahayak-question"
          className="sahayak-input"
          rows={2}
          maxLength={MAX_QUESTION}
          value={question}
          onChange={(e) => {
            setQuestion(e.target.value);
            setError("");
          }}
          placeholder={t.placeholder}
        />
        <div className="sahayak-actions">
          <button type="submit" className="btn btn-primary" disabled={busy} aria-busy={busy}>
            {busy ? (
              <>
                <Loader2 size={18} className="spin" aria-hidden="true" />
                {t.asking}
              </>
            ) : (
              <>
                <Send size={18} aria-hidden="true" />
                {t.ask}
              </>
            )}
          </button>
        </div>
      </form>

      <div className="sahayak-chips" aria-label={t.chipsLabel}>
        <span className="sahayak-chips-label">{t.chipsLabel}</span>
        {chips.map((chip) => (
          <button
            key={chip}
            type="button"
            className="chip-btn"
            disabled={busy}
            onClick={() => {
              setQuestion(chip);
              setError("");
              void ask(chip);
            }}
          >
            {chip}
          </button>
        ))}
      </div>

      {error ? (
        <p className="field-error" role="alert">
          <AlertCircle size={18} aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {result ? (
        result.grounded && result.answer ? (
          <div className="sahayak-answer" role="status">
            <span className="sahayak-answer-label">{t.answerTitle}</span>
            <p className="sahayak-answer-text">{result.answer}</p>
            <div className="sahayak-sources">
              <span>{t.sourcesTitle}</span>
              {result.sourceIds.map((id) => {
                const link = knowledgeSourceLink(id, lang);
                return link ? (
                  <a key={id} href={link.href} className="sahayak-source-link">
                    {link.label}
                  </a>
                ) : null;
              })}
            </div>
            <p className="sahayak-disclaimer">
              <Info size={16} aria-hidden="true" />
              {t.disclaimer}
            </p>
          </div>
        ) : (
          <div className="sahayak-answer sahayak-answer--none" role="status">
            <strong>{t.ungroundedTitle}</strong>
            <p>{t.ungroundedBody}</p>
            {closestLink ? (
              <p className="sahayak-closest">
                {t.closest}{" "}
                <a href={closestLink.href} className="text-link">
                  {closestLink.label}
                </a>
              </p>
            ) : null}
            <p className="sahayak-disclaimer">
              <Info size={16} aria-hidden="true" />
              {t.disclaimer}
            </p>
          </div>
        )
      ) : null}
    </section>
  );
}
