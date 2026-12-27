"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AlertCircle, Languages, Loader2, Square, Trash2, Volume2 } from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import type { Lang } from "@/lib/i18n";
import { useReader } from "./useReader";

/**
 * “Understand a paper or letter” panel (optional, only when Sarvam is configured).
 * Pasted text is translated with Mayura / Sarvam Translate and shown on screen;
 * the original is never stored. The translation is advisory — the office
 * reads the original paper, and nothing here is filled into the form.
 */
export function DocumentTranslate({ lang, serverTts }: { lang: Lang; serverTts: boolean }) {
  const copy = CASE_COPY[lang].document;
  const titleId = useId();
  const [text, setText] = useState("");
  const [result, setResult] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const runRef = useRef(0);

  // The page language decides the direction: Hindi page → English, English page → Hindi.
  const targetLang: Lang = lang === "hi" ? "en" : "hi";
  const targetCode = lang === "hi" ? "en-IN" : "hi-IN";
  const reader = useReader(serverTts, targetLang);
  const stopReader = reader.stop;

  useEffect(() => {
    return () => {
      runRef.current += 1;
    };
  }, []);

  async function translate() {
    const clean = text.trim();
    if (!clean) {
      setError(copy.trEmpty);
      return;
    }
    const run = ++runRef.current;
    setError("");
    setBusy(true);
    stopReader();
    try {
      const res = await fetch("/api/ai/translate", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          text: clean.slice(0, 4000),
          source: "auto",
          target: targetCode,
        }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; text?: string }
        | null;
      if (run !== runRef.current) return;
      if (res.ok && typeof data?.text === "string" && data.text.trim()) {
        setResult(data.text.trim());
      } else if (res.status === 429) {
        setError(copy.trRateLimited);
      } else if (res.status === 402) {
        setError(copy.aiNoCredits);
      } else {
        setError(copy.trFailed);
      }
    } catch {
      if (run === runRef.current) setError(copy.trFailed);
    } finally {
      if (run === runRef.current) setBusy(false);
    }
  }

  function clearAll() {
    runRef.current += 1;
    stopReader();
    setBusy(false);
    setText("");
    setResult("");
    setError("");
  }

  const resultLang = targetLang === "en" ? "en-IN" : "hi-IN";

  return (
    <section className="doc-translate" aria-labelledby={titleId}>
      <div className="doc-translate-head">
        <span className="doc-translate-icon" aria-hidden="true">
          <Languages size={22} />
        </span>
        <div>
          <h3 id={titleId}>{copy.trTitle}</h3>
          <p>{copy.trLead}</p>
        </div>
      </div>

      <div className="doc-translate-body">
        <label htmlFor="doc-translate-text" className="doc-translate-label">
          {copy.trLabel}
        </label>
        <textarea
          id="doc-translate-text"
          className="doc-translate-textarea"
          rows={4}
          maxLength={4000}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
          placeholder={copy.trPlaceholder}
        />
        <div className="doc-translate-actions">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={() => void translate()}
            disabled={busy}
            aria-busy={busy}
          >
            {busy ? (
              <>
                <Loader2 size={18} className="spin" aria-hidden="true" />
                {copy.trWorking}
              </>
            ) : (
              <>
                <Languages size={18} aria-hidden="true" />
                {copy.trBtn}
              </>
            )}
          </button>
          {text || result ? (
            <button type="button" className="btn btn-quiet" onClick={clearAll}>
              <Trash2 size={17} aria-hidden="true" />
              {copy.trClear}
            </button>
          ) : null}
        </div>

        {error ? (
          <p className="field-error" role="alert">
            <AlertCircle size={17} aria-hidden="true" /> {error}
          </p>
        ) : null}

        {result ? (
          <div className="doc-translate-result" lang={targetLang}>
            <div className="doc-translate-result-head">
              <h4>
                {copy.trResultTitle} <span className="doc-translate-code">({resultLang})</span>
              </h4>
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => (reader.reading ? reader.stop() : void reader.speak(result))}
              >
                {reader.reading ? (
                  <>
                    <Square size={15} fill="currentColor" aria-hidden="true" />
                    {copy.trStop}
                  </>
                ) : (
                  <>
                    <Volume2 size={17} aria-hidden="true" />
                    {copy.trListen}
                  </>
                )}
              </button>
            </div>
            <p className="doc-translate-result-text">{result}</p>
            {reader.error ? (
              <p className="field-error" role="alert">
                <AlertCircle size={17} aria-hidden="true" /> {reader.error}
              </p>
            ) : null}
            <p className="doc-ai-note">{copy.trDisclaimer}</p>
          </div>
        ) : null}
      </div>
    </section>
  );
}
