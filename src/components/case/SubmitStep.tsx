"use client";

import { useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  Info,
  Landmark,
  ReceiptText,
  Save,
} from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import { addDays, toDateInput } from "@/lib/case/format";
import {
  validateSubmission,
  type SubmissionErrors,
} from "@/lib/case/rules";
import type { CaseState, Submission } from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";

export function SubmitStep({
  state,
  onSubmit,
  onBack,
  lang = "hi",
}: {
  state: CaseState;
  onSubmit: (submission: Submission) => void;
  onBack: () => void;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].submit;
  const [date, setDate] = useState(toDateInput());
  const [office, setOffice] = useState(state.submission?.office ?? "");
  const [refNumber, setRefNumber] = useState(state.submission?.refNumber ?? "");
  const [hasRef, setHasRef] = useState(state.submission?.hasRef ?? false);
  const [errors, setErrors] = useState<SubmissionErrors>({});

  const suggestedFollowUp = date ? addDays(date, 7) : "";

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const input = {
      date,
      office: office.trim(),
      refNumber: refNumber.trim(),
      hasRef: hasRef || !refNumber.trim() ? hasRef : false,
    };
    const nextErrors = validateSubmission({ ...input, hasRef }, lang);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      requestAnimationFrame(() => {
        const el = document.querySelector<HTMLElement>(".submission-form .has-error");
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.querySelector<HTMLElement>("input, textarea, select")?.focus();
      });
      return;
    }
    onSubmit({
      date: input.date,
      office: input.office,
      refNumber: hasRef ? "" : input.refNumber,
      hasRef,
    });
  }

  return (
    <div className="case-step case-step--submit">
      <div className="case-step-head">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.h2}</h2>
        <p className="lead-sm">{copy.lead}</p>
      </div>

      <div className="submit-layout">
        <form className="submission-form" onSubmit={handleSubmit} noValidate>
          <div className={`field${errors.date ? " has-error" : ""}`}>
            <label htmlFor="submit-date">
              <CalendarDays size={18} aria-hidden="true" /> {copy.dateLabel}
            </label>
            <input
              id="submit-date"
              type="date"
              value={date}
              max={toDateInput()}
              onChange={(e) => {
                setDate(e.target.value);
                setErrors((prev) => ({ ...prev, date: undefined }));
              }}
              aria-invalid={errors.date ? true : undefined}
              aria-describedby={errors.date ? "submit-date-error" : undefined}
              required
            />
            {errors.date ? (
              <p className="field-error" id="submit-date-error" role="alert">
                {errors.date}
              </p>
            ) : null}
          </div>

          <div className={`field${errors.office ? " has-error" : ""}`}>
            <label htmlFor="submit-office">
              <Landmark size={18} aria-hidden="true" /> {copy.officeLabel}
            </label>
            <input
              id="submit-office"
              type="text"
              value={office}
              onChange={(e) => {
                setOffice(e.target.value);
                setErrors((prev) => ({ ...prev, office: undefined }));
              }}
              placeholder={copy.officePlaceholder}
              maxLength={120}
              autoComplete="off"
              aria-invalid={errors.office ? true : undefined}
              aria-describedby={errors.office ? "submit-office-error" : "submit-office-hint"}
              required
            />
            {errors.office ? (
              <p className="field-error" id="submit-office-error" role="alert">
                {errors.office}
              </p>
            ) : (
              <p className="field-hint" id="submit-office-hint">
                {copy.officeHint}
              </p>
            )}
          </div>

          <div className={`field${errors.refNumber ? " has-error" : ""}`}>
            <label htmlFor="submit-ref">
              <ReceiptText size={18} aria-hidden="true" /> {copy.refLabel}
            </label>
            <input
              id="submit-ref"
              type="text"
              value={refNumber}
              onChange={(e) => {
                setRefNumber(e.target.value);
                setErrors((prev) => ({ ...prev, refNumber: undefined }));
              }}
              placeholder={copy.refPlaceholder}
              maxLength={60}
              autoComplete="off"
              disabled={hasRef}
              aria-invalid={errors.refNumber ? true : undefined}
              aria-describedby={
                errors.refNumber ? "submit-ref-error" : "submit-ref-hint"
              }
            />
            <label className="check-label check-label--inline">
              <input
                type="checkbox"
                checked={hasRef}
                onChange={(e) => {
                  setHasRef(e.target.checked);
                  setErrors((prev) => ({ ...prev, refNumber: undefined }));
                }}
              />
              <span>{copy.noRef}</span>
            </label>
            {errors.refNumber ? (
              <p className="field-error" id="submit-ref-error" role="alert">
                {errors.refNumber}
              </p>
            ) : (
              <p className="field-hint" id="submit-ref-hint">
                {copy.refHint}
              </p>
            )}
          </div>

          <div className="submit-actions">
            <button type="submit" className="btn btn-primary btn-lg">
              <Save size={20} aria-hidden="true" />
              {copy.save}
            </button>
            <button type="button" className="btn btn-quiet" onClick={onBack}>
              <ArrowLeft size={19} aria-hidden="true" />
              {copy.back}
            </button>
          </div>
        </form>

        <aside className="submit-side">
          <div className="submit-info-card">
            <h3>
              <CheckCircle2 size={21} aria-hidden="true" />
              {copy.sideTitle}
            </h3>
            <ul>
              <li>{copy.tip1}</li>
              <li>{copy.tip2}</li>
              <li>{copy.tip3}</li>
              <li>{copy.tip4}</li>
            </ul>
          </div>

          <div className="submit-followup-card">
            <span className="submit-followup-icon" aria-hidden="true">
              <CalendarDays size={22} />
            </span>
            <div>
              <strong>{copy.followTitle}</strong>
              <p>
                {copy.followBody(
                  suggestedFollowUp ? `“${suggestedFollowUp}”` : copy.followFallback,
                )}
              </p>
            </div>
          </div>

          <p className="submit-disclaimer">
            <AlertCircle size={18} aria-hidden="true" />
            <span>
              <strong>{copy.disclaimerStrong}</strong>
              {copy.disclaimerBody}
            </span>
          </p>
          <p className="submit-case-no">
            <Info size={16} aria-hidden="true" /> {copy.caseNo}{" "}
            <strong>{state.caseNumber}</strong>
          </p>
        </aside>
      </div>
    </div>
  );
}
