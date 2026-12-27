"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Info,
  Mic,
  PencilLine,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { NO_AI_CAPABILITIES, type AiCapabilities } from "@/lib/ai/capabilities";
import type { DecideAnswer, DecideResult } from "@/lib/ai/types";
import { CASE_COPY } from "@/lib/case/copy";
import {
  hasErrors,
  normalizeFields,
  validateFields,
  type FieldErrors,
} from "@/lib/case/rules";
import {
  FIELD_KEYS,
  PENSION_TYPES,
  fieldMeta,
  pensionTypeLabel,
  type CaseState,
  type FieldKey,
} from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";

const CHOOSE_PENSION = { hi: "पेंशन चुनिए", en: "Choose pension" } as const;

export function FactsStep({
  state,
  onApply,
  onNext,
  onBack,
  caps = NO_AI_CAPABILITIES,
  lang = "hi",
}: {
  state: CaseState;
  onApply: (next: CaseState) => void;
  onNext: (next: CaseState) => void;
  onBack: () => void;
  caps?: AiCapabilities;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].facts;
  const [editing, setEditing] = useState<FieldKey | null>(null);
  const [draft, setDraft] = useState("");
  const [rowError, setRowError] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [mismatchError, setMismatchError] = useState("");
  const [globalError, setGlobalError] = useState("");
  const [mismatchAdvisory, setMismatchAdvisory] = useState<DecideAnswer | null>(null);
  const advisoryRunRef = useRef(0);

  // Optional Sarvam Prism hint about the story (advisory only, never a decision).
  useEffect(() => {
    if (!caps.decide || !state.mismatchDetected) return;
    const text = state.transcript.trim().slice(0, 2500);
    if (!text) return;
    const run = ++advisoryRunRef.current;
    setMismatchAdvisory(null);
    fetch("/api/ai/decide", {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ kind: "mismatch", text }),
    })
      .then(async (res) =>
        res.ok ? ((await res.json()) as { ok?: boolean; result?: DecideResult }) : null,
      )
      .then((data) => {
        if (run !== advisoryRunRef.current) return;
        const answer = data?.result?.answers.find((a) => a.question === "mismatch");
        if (answer) setMismatchAdvisory(answer);
      })
      .catch(() => {
        // Optional hint — the two routes above work without it.
      });
    return () => {
      advisoryRunRef.current += 1;
    };
  }, [caps.decide, state.mismatchDetected, state.transcript]);

  const sourceCopy = {
    paper: copy.sourcePaper,
    voice: copy.sourceVoice,
    none: copy.sourceNone,
  } as const;

  function scrollToFirstError() {
    requestAnimationFrame(() => {
      const el =
        document.querySelector<HTMLElement>(".fact-row[data-error='true']") ||
        document.querySelector<HTMLElement>(".mismatch-card[data-error='true']");
      el?.scrollIntoView({ behavior: "smooth", block: "center" });
    });
  }

  function startEdit(key: FieldKey) {
    setEditing(key);
    setDraft(state.fields[key]);
    setRowError("");
    setGlobalError("");
  }

  function cancelEdit() {
    setEditing(null);
    setDraft("");
    setRowError("");
  }

  function saveEdit(key: FieldKey) {
    const nextFields = normalizeFields({ ...state.fields, [key]: draft });
    const fieldErrors = validateFields(nextFields, lang);
    if (fieldErrors[key]) {
      setRowError(fieldErrors[key] ?? "");
      return;
    }
    const editedFields = state.editedFields.includes(key)
      ? state.editedFields
      : [...state.editedFields, key];
    const sources = { ...state.sources };
    if (nextFields[key].trim() && sources[key] === "none") {
      sources[key] = "voice";
    }
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setEditing(null);
    setDraft("");
    setRowError("");
    onApply({
      ...state,
      fields: nextFields,
      sources,
      editedFields,
      applicationRead: false,
      applicationConfirmed: false,
      printed: false,
    });
  }

  function chooseMismatch(value: "alive" | "confirm_first") {
    setMismatchError("");
    onApply({
      ...state,
      mismatchChoice: value,
      applicationRead: false,
      applicationConfirmed: false,
      printed: false,
    });
  }

  function handleNext() {
    setGlobalError("");
    if (editing) {
      setGlobalError(copy.globalEditing);
      return;
    }
    const normalized = normalizeFields(state.fields);
    const fieldErrors = validateFields(normalized, lang);
    setErrors(fieldErrors);
    const needsChoice = state.mismatchDetected && !state.mismatchChoice;
    setMismatchError(needsChoice ? copy.mismatchError : "");
    if (hasErrors(fieldErrors) || needsChoice) {
      scrollToFirstError();
      return;
    }
    onNext({
      ...state,
      fields: normalized,
      applicationRead: false,
      applicationConfirmed: false,
      printed: false,
    });
  }

  const filledCount = FIELD_KEYS.filter(
    (key) => key !== "phone" && state.fields[key].trim(),
  ).length;
  const missingCount = FIELD_KEYS.filter(
    (key) => key !== "phone" && !state.fields[key].trim(),
  ).length;

  return (
    <div className="case-step case-step--facts">
      <div className="case-step-head">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.h2}</h2>
        <p className="lead-sm">
          {copy.leadBefore}
          <strong>{copy.leadFromPaper}</strong>
          {copy.leadOr}
          <strong>{copy.leadToldByYou}</strong>
          {copy.leadAfter}
          {missingCount > 0 ? copy.missing(missingCount) : copy.allDone}
        </p>
      </div>

      {state.isSample ? (
        <p className="sample-banner" role="note">
          <Sparkles size={18} aria-hidden="true" />
          <span>
            <strong>{copy.sampleBannerStrong}</strong>
            {copy.sampleBanner}
          </span>
        </p>
      ) : null}

      {state.structuredByAI ? (
        <p className="ai-note" role="note">
          <Sparkles size={17} aria-hidden="true" />
          {copy.aiNote}
        </p>
      ) : null}

      <div className="facts-layout">
        <section className="facts-card" aria-label={copy.cardAria}>
          <div className="facts-card-head">
            <h3>
              <PencilLine size={20} aria-hidden="true" />
              {copy.cardTitle}
            </h3>
            <span className="facts-count">{copy.count(filledCount)}</span>
          </div>

          <ul className="fact-list">
            {FIELD_KEYS.map((key) => {
              const meta = fieldMeta(key, lang);
              const value = state.fields[key];
              const source = state.sources[key];
              const isEditing = editing === key;
              const error = isEditing ? rowError : errors[key];
              const wasEdited = state.editedFields.includes(key);
              const isOptional = key === "phone";
              const displayValue = key === "pensionType" ? pensionTypeLabel(value, lang) : value;

              return (
                <li
                  key={key}
                  className={`fact-row${isEditing ? " is-editing" : ""}${
                    error ? " has-error" : ""
                  }`}
                  data-field={key}
                  data-error={error ? "true" : undefined}
                >
                  <div className="fact-row-main">
                    <div className="fact-row-top">
                      <span className="fact-label" id={`fact-label-${key}`}>
                        {meta.label}
                        {isOptional ? <small>{copy.optional}</small> : null}
                      </span>
                      <span className={`source-badge source-badge--${source === "paper" ? "paper" : "voice"}${source === "none" ? " source-badge--none" : ""}`}>
                        {source === "paper" ? (
                          <FileText size={14} aria-hidden="true" />
                        ) : (
                          <Mic size={14} aria-hidden="true" />
                        )}
                        {sourceCopy[source]}
                      </span>
                    </div>

                    {isEditing ? (
                      <form
                        className="fact-edit"
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveEdit(key);
                        }}
                      >
                        <div className="fact-edit-field">
                          {key === "pensionType" ? (
                            <select
                              aria-label={meta.label}
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              autoFocus
                            >
                              <option value="">{CHOOSE_PENSION[lang]}</option>
                              {PENSION_TYPES.map((p) => (
                                <option key={p} value={p}>
                                  {pensionTypeLabel(p, lang)}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              aria-label={meta.label}
                              inputMode={meta.inputMode ?? "text"}
                              value={draft}
                              onChange={(e) => setDraft(e.target.value)}
                              placeholder={meta.placeholder}
                              maxLength={120}
                              autoFocus
                              autoComplete="off"
                            />
                          )}
                        </div>
                        <div className="fact-edit-actions">
                          <button type="submit" className="btn btn-primary btn-sm">
                            <Check size={18} aria-hidden="true" />
                            {copy.save}
                          </button>
                          <button
                            type="button"
                            className="btn btn-quiet btn-sm"
                            onClick={cancelEdit}
                          >
                            <X size={18} aria-hidden="true" />
                            {copy.cancel}
                          </button>
                        </div>
                        {meta.helper ? <p className="field-hint">{meta.helper}</p> : null}
                      </form>
                    ) : (
                      <div className="fact-value-row">
                        <span
                          className={`fact-value${value ? "" : " is-empty"}${
                            key === "pppId" || key === "age" || key === "phone"
                              ? " tabular"
                              : ""
                          }`}
                        >
                          {displayValue || copy.emptyValue}
                        </span>
                        {wasEdited ? (
                          <span className="edited-chip">
                            <Check size={13} aria-hidden="true" />
                            {copy.edited}
                          </span>
                        ) : null}
                        <button
                          type="button"
                          className="fact-edit-btn"
                          onClick={() => startEdit(key)}
                          aria-describedby={`fact-label-${key}`}
                        >
                          <PencilLine size={16} aria-hidden="true" />
                          {value ? copy.change : copy.fill}
                        </button>
                      </div>
                    )}

                    {error ? (
                      <p className="field-error" role="alert">
                        {error}
                      </p>
                    ) : null}
                  </div>
                </li>
              );
            })}
          </ul>

          <details className="transcript-details">
            <summary>
              <Info size={18} aria-hidden="true" />
              {copy.transcriptSummary}
            </summary>
            <p className="transcript-text">{state.transcript || "—"}</p>
          </details>
        </section>

        <div className="facts-side">
          {state.mismatchDetected ? (
            <section
              className={`mismatch-card${mismatchError ? " has-error" : ""}`}
              data-error={mismatchError ? "true" : undefined}
              aria-labelledby="mismatch-title"
            >
              <div className="mismatch-head">
                <span className="mismatch-icon" aria-hidden="true">
                  <ShieldAlert size={24} />
                </span>
                <div>
                  <span className="mismatch-kicker">{copy.mismatchKicker}</span>
                  <h3 id="mismatch-title">{copy.mismatchTitle}</h3>
                </div>
              </div>

              <div className="mismatch-compare">
                <div className="mismatch-side mismatch-side--voice">
                  <span className="mismatch-side-label">
                    <Mic size={15} aria-hidden="true" />
                    {copy.toldByYou}
                  </span>
                  <strong>{copy.alive}</strong>
                  <small>{copy.aliveQuote}</small>
                </div>
                <span className="mismatch-vs" aria-hidden="true">
                  {copy.versus}
                </span>
                <div className="mismatch-side mismatch-side--paper">
                  <span className="mismatch-side-label">
                    <FileText size={15} aria-hidden="true" />
                    {copy.onPaper}
                  </span>
                  <strong>{copy.deceased}</strong>
                  <small>{copy.deceasedNote}</small>
                </div>
              </div>

              <p className="mismatch-help">{copy.mismatchHelp}</p>

              {caps.decide && mismatchAdvisory ? (
                <p
                  className="mismatch-advisory"
                  role="note"
                  data-confident={mismatchAdvisory.confident ? "true" : "false"}
                >
                  <Sparkles size={17} aria-hidden="true" />
                  <span>
                    <strong>{copy.aiAdvisoryLabel}:</strong>{" "}
                    {mismatchAdvisory.confident
                      ? copy.aiAdvisoryMismatch(Math.round(mismatchAdvisory.probability * 100))
                      : copy.aiAdvisoryUnclear}
                  </span>
                </p>
              ) : null}

              <fieldset className="mismatch-options">
                <legend className="sr-only">{copy.mismatchLegend}</legend>

                <label
                  className={`mismatch-option${
                    state.mismatchChoice === "alive" ? " is-selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="mismatch-choice"
                    value="alive"
                    checked={state.mismatchChoice === "alive"}
                    onChange={() => chooseMismatch("alive")}
                  />
                  <span className="mismatch-option-body">
                    <strong>{copy.optAliveTitle}</strong>
                    <span>{copy.optAliveBody}</span>
                  </span>
                </label>

                <label
                  className={`mismatch-option${
                    state.mismatchChoice === "confirm_first" ? " is-selected" : ""
                  }`}
                >
                  <input
                    type="radio"
                    name="mismatch-choice"
                    value="confirm_first"
                    checked={state.mismatchChoice === "confirm_first"}
                    onChange={() => chooseMismatch("confirm_first")}
                  />
                  <span className="mismatch-option-body">
                    <strong>{copy.optConfirmTitle}</strong>
                    <span>{copy.optConfirmBody}</span>
                  </span>
                </label>
              </fieldset>

              {mismatchError ? (
                <p className="field-error" role="alert">
                  <AlertTriangle size={17} aria-hidden="true" /> {mismatchError}
                </p>
              ) : null}
            </section>
          ) : (
            <section className="fact-tip">
              <span className="fact-tip-icon" aria-hidden="true">
                <Info size={22} />
              </span>
              <div>
                <h3>{copy.tipTitle}</h3>
                <p>{copy.tipBody}</p>
              </div>
            </section>
          )}

          <div className="facts-note">
            <strong>{copy.noteStrong}</strong>
            {copy.noteBody}
          </div>
        </div>
      </div>

      {globalError ? (
        <p className="form-error-banner" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <span>{globalError}</span>
        </p>
      ) : null}

      <div className="case-actions case-actions--split">
        <button type="button" className="btn btn-quiet" onClick={onBack}>
          <ArrowLeft size={19} aria-hidden="true" />
          {copy.back}
        </button>
        <button type="button" className="btn btn-primary btn-lg" onClick={handleNext}>
          {copy.next}
          <ArrowRight size={21} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
