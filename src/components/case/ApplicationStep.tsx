"use client";

import { useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Circle,
  FileCheck2,
  FileText,
  Info,
  ListChecks,
  Loader2,
  Printer,
  ShieldCheck,
  Sparkles,
  Square,
  Volume2,
  Wallet,
} from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import {
  buildApplication,
  checklistNote,
  enclosureSuggestions,
} from "@/lib/case/template";
import type { CaseState } from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";
import { useReader } from "./useReader";

export function ApplicationStep({
  state,
  onApply,
  onBack,
  onNext,
  onPrint,
  serverTts,
  lang = "hi",
}: {
  state: CaseState;
  onApply: (next: CaseState) => void;
  onBack: () => void;
  onNext: () => void;
  onPrint: (mode: "application" | "family") => void;
  serverTts: boolean;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].application;
  const enclosures = enclosureSuggestions(lang);
  const app = buildApplication(state, new Date(), lang);
  const reader = useReader(serverTts, lang);
  const [agreed, setAgreed] = useState(false);
  const [confirmHint, setConfirmHint] = useState(false);
  const [checked, setChecked] = useState<Record<number, boolean>>({});
  const confirmRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);

  const confirmed = state.applicationConfirmed;

  const speech = `${copy.speechIntro}${app.subject}${lang === "en" ? ". " : "। "}${app.speechText}${copy.speechOutro}`;

  function toggleRead() {
    if (reader.reading) {
      reader.stop();
      return;
    }
    if (!state.applicationRead) {
      onApply({ ...state, applicationRead: true });
    }
    void reader.speak(speech);
  }

  function confirm() {
    if (!agreed) {
      setConfirmHint(true);
      return;
    }
    setConfirmHint(false);
    onApply({ ...state, applicationConfirmed: true });
    requestAnimationFrame(() => {
      toolbarRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  }

  function revoke() {
    reader.stop();
    setAgreed(false);
    onApply({ ...state, applicationConfirmed: false, printed: false });
  }

  function print(mode: "application" | "family") {
    if (!confirmed) {
      setConfirmHint(true);
      confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    onPrint(mode);
  }

  function handleNext() {
    if (!confirmed) {
      setConfirmHint(true);
      confirmRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    reader.stop();
    onNext();
  }

  return (
    <div className="case-step case-step--application">
      <div className="case-step-head">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.h2}</h2>
        <p className="lead-sm">{copy.lead}</p>
      </div>

      {state.isSample ? (
        <p className="sample-banner" role="note">
          <Sparkles size={18} aria-hidden="true" />
          <span>
            <strong>{copy.sampleBannerStrong}</strong> {copy.sampleBanner}
          </span>
        </p>
      ) : null}

      <div className="app-toolbar" ref={toolbarRef}>
        <div className="app-toolbar-group">
          <button
            type="button"
            className={`btn btn-secondary btn-sm${reader.reading ? " is-reading" : ""}`}
            onClick={toggleRead}
            aria-pressed={reader.reading}
          >
            {reader.reading ? (
              <>
                <Square size={17} fill="currentColor" aria-hidden="true" />
                {copy.stopListening}
              </>
            ) : (
              <>
                <Volume2 size={19} aria-hidden="true" />
                {copy.listen}
              </>
            )}
          </button>
          {state.applicationRead && !reader.reading ? (
            <span className="app-toolbar-note">
              <Check size={16} aria-hidden="true" />
              {copy.listened}
            </span>
          ) : null}
        </div>

        <div className="app-toolbar-group app-toolbar-group--print">
          <button
            type="button"
            className="btn btn-primary btn-sm"
            onClick={() => print("application")}
            disabled={!confirmed}
            aria-describedby={!confirmed ? "confirm-needed" : undefined}
          >
            <Printer size={19} aria-hidden="true" />
            {copy.printApp}
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={() => print("family")}
            disabled={!confirmed}
            aria-describedby={!confirmed ? "confirm-needed" : undefined}
          >
            <Wallet size={19} aria-hidden="true" />
            {copy.printFamily}
          </button>
        </div>
      </div>

      {reader.error ? (
        <p className="form-error-banner" role="alert">
          <AlertTriangle size={20} aria-hidden="true" />
          <span>{reader.error}</span>
        </p>
      ) : null}

      {reader.reading ? (
        <p className="reading-banner" role="status">
          <Volume2 size={19} aria-hidden="true" />
          {copy.readingNote}
        </p>
      ) : null}

      <div className="app-layout">
        <div className="a4-wrap">
          <div className="a4-scroll" tabIndex={0} role="region" aria-label={copy.previewAria}>
            <article className="a4-preview" aria-label={copy.letterAria}>
              <header className="a4-letter-head">
                <p className="a4-to">
                  <span>{copy.to}</span>
                  {app.addressee.map((line) => (
                    <span key={line}>{line}</span>
                  ))}
                </p>
                <p className="a4-subject">
                  <strong>{copy.subject}</strong> {app.subject}
                </p>
              </header>

              <p className="a4-salutation">{app.salutation}</p>

              {app.paragraphs.map((p) => (
                <p className="a4-para" key={p}>
                  {p}
                </p>
              ))}

              <p className="a4-para">{app.requestLine}</p>

              <div className="a4-sign">
                <div className="a4-sign-block">
                  <p>{app.closing}</p>
                  <p className="a4-sign-line">{app.signatureLine}</p>
                  <p className="a4-sign-name">{app.signatureName}</p>
                  <p>{app.place}</p>
                  <p>{app.dateLabel}</p>
                </div>
              </div>

              <div className="a4-enclosures">
                <p className="a4-enclosures-title">{copy.enclosures}</p>
                <ol>
                  {app.enclosures.map((e) => (
                    <li key={e}>{e}</li>
                  ))}
                </ol>
              </div>

              <p className="a4-footnote">{app.footnote}</p>
              <span className="a4-tag">{copy.letterTag}</span>
            </article>
          </div>
          <p className="a4-scroll-hint">
            <Info size={16} aria-hidden="true" />
            {copy.scrollHint}
          </p>
        </div>

        <aside className="app-side">
          <div
            className={`confirm-card${confirmed ? " is-confirmed" : ""}`}
            id="confirm-needed"
            ref={confirmRef}
          >
            {confirmed ? (
              <>
                <span className="confirm-icon confirm-icon--ok" aria-hidden="true">
                  <CheckCircle2 size={26} />
                </span>
                <h3>{copy.confirmedTitle}</h3>
                <p>
                  {copy.confirmedBodyBefore}
                  <strong>{copy.confirmedBodyPrint}</strong>
                  {copy.confirmedBodyOr}
                  <strong>{copy.confirmedBodyFamily}</strong>
                  {copy.confirmedBodyAfter}
                </p>
                <button type="button" className="btn btn-quiet btn-sm" onClick={revoke}>
                  {copy.revoke}
                </button>
              </>
            ) : (
              <>
                <span className="confirm-icon" aria-hidden="true">
                  <FileCheck2 size={26} />
                </span>
                <h3>{copy.confirmTitle}</h3>
                <p>{copy.confirmBody}</p>
                <form
                  className="confirm-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    confirm();
                  }}
                >
                  <label className="check-label">
                    <input
                      type="checkbox"
                      checked={agreed}
                      onChange={(e) => {
                        setAgreed(e.target.checked);
                        setConfirmHint(false);
                      }}
                    />
                    <span>{copy.agree}</span>
                  </label>
                  {confirmHint && !agreed ? (
                    <p className="field-error" role="alert">
                      {copy.confirmHint}
                    </p>
                  ) : null}
                  <button type="submit" className="btn btn-primary btn-block">
                    <Check size={20} aria-hidden="true" />
                    {copy.confirmBtn}
                  </button>
                </form>
              </>
            )}
          </div>

          <div className="checklist-card">
            <div className="checklist-head">
              <h3>
                <ListChecks size={21} aria-hidden="true" />
                {copy.checklistTitle}
              </h3>
              <span className="unverified-badge">{copy.unverifiedBadge}</span>
            </div>
            <p className="checklist-note">
              <AlertTriangle size={17} aria-hidden="true" />
              {checklistNote(lang)}
            </p>
            <ul className="checklist-items">
              {enclosures.map((item, index) => (
                <li key={item}>
                  <label className="checklist-item">
                    <input
                      type="checkbox"
                      checked={Boolean(checked[index])}
                      onChange={(e) =>
                        setChecked((prev) => ({ ...prev, [index]: e.target.checked }))
                      }
                    />
                    <span className="checklist-box" aria-hidden="true">
                      {checked[index] ? <Check size={15} strokeWidth={3} /> : <Circle size={15} />}
                    </span>
                    <span className="checklist-text">{item}</span>
                  </label>
                </li>
              ))}
            </ul>
            <p className="checklist-foot">
              <Info size={16} aria-hidden="true" />
              {copy.checklistFoot}
            </p>
          </div>

          <div className="app-keep-note">
            <span aria-hidden="true">
              <FileText size={21} />
            </span>
            <p>
              <strong>{copy.keepStrong}</strong>
              {copy.keepBody}
            </p>
          </div>
        </aside>
      </div>

      <div className="case-actions case-actions--split">
        <button
          type="button"
          className="btn btn-quiet"
          onClick={() => {
            reader.stop();
            onBack();
          }}
        >
          <ArrowLeft size={19} aria-hidden="true" />
          {copy.back}
        </button>
        <button
          type="button"
          className={`btn btn-lg${confirmed ? " btn-primary" : " btn-secondary"}`}
          onClick={handleNext}
          aria-describedby={!confirmed ? "confirm-needed" : undefined}
        >
          {confirmed ? (
            <>
              {copy.nextConfirmed}
              <ArrowRight size={21} aria-hidden="true" />
            </>
          ) : (
            <>
              {copy.nextLocked}
              <ShieldCheck size={20} aria-hidden="true" />
            </>
          )}
        </button>
      </div>

      {reader.reading ? (
        <p className="sr-only" role="status">
          <Loader2 size={16} aria-hidden="true" /> {copy.readingSr}
        </p>
      ) : null}
    </div>
  );
}
