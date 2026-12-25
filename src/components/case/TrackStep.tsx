"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  BellRing,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock3,
  FileText,
  History,
  Landmark,
  MessageSquarePlus,
  Phone,
  PhoneCall,
  Printer,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import { addDays, formatCaseDate, parseDateInput, toDateInput } from "@/lib/case/format";
import { downloadReminderIcs } from "@/lib/case/ics";
import {
  buildTimeline,
  hasErrors,
  statusSummary,
  validateLog,
  type LogErrors,
} from "@/lib/case/rules";
import {
  LOG_MODES,
  logModeLabel,
  logOutcomeLabel,
  type CaseState,
  type LogEntry,
  type LogMode,
  type LogOutcome,
} from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";

type NewLog = Omit<LogEntry, "id" | "createdAt">;

export function TrackStep({
  state,
  onUpdate,
  onAddLog,
  onClose,
  onDelete,
  onPrintFamily,
  onGoApplication,
  lang = "hi",
}: {
  state: CaseState;
  onUpdate: (next: CaseState) => void;
  onAddLog: (log: NewLog) => void;
  onClose: () => void;
  onDelete: () => void;
  onPrintFamily: () => void;
  onGoApplication: () => void;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].track;
  const logRules = CASE_COPY[lang].rules.log;
  const summary = statusSummary(state, new Date(), lang);
  const timeline = buildTimeline(state, lang);
  const closed = state.stage === "closed";

  const [closeOpen, setCloseOpen] = useState(false);
  const [closeChecked, setCloseChecked] = useState(false);
  const [closeHint, setCloseHint] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);

  const [followDraft, setFollowDraft] = useState(state.followUpDate);
  const [followError, setFollowError] = useState("");
  const [followNote, setFollowNote] = useState("");
  const [icsNote, setIcsNote] = useState("");

  const [logDate, setLogDate] = useState(toDateInput());
  const [logMode, setLogMode] = useState<LogMode>("phone");
  const [logOutcome, setLogOutcome] = useState<LogOutcome>("pending");
  const [logNote, setLogNote] = useState("");
  const [logNext, setLogNext] = useState(addDays(toDateInput(), 7));
  const [logErrors, setLogErrors] = useState<LogErrors>({});
  const [logSuccess, setLogSuccess] = useState("");

  const headingRef = useRef<HTMLHeadingElement>(null);
  const prevStage = useRef(state.stage);

  useEffect(() => {
    setFollowDraft(state.followUpDate);
  }, [state.followUpDate]);

  useEffect(() => {
    if (prevStage.current !== state.stage) {
      prevStage.current = state.stage;
      headingRef.current?.focus({ preventScroll: true });
    }
  }, [state.stage]);

  useEffect(() => {
    if (state.stage === "submitted" || state.stage === "record_fixed" || state.stage === "closed") {
      setCloseOpen(false);
      setCloseChecked(false);
      setDeleteOpen(false);
    }
  }, [state.stage]);

  function saveFollowUpDate(silent = false): string | null {
    const value = followDraft;
    if (!parseDateInput(value)) {
      setFollowError(copy.followError);
      setFollowNote("");
      return null;
    }
    setFollowError("");
    if (value === state.followUpDate) {
      if (!silent) setFollowNote(copy.followSame);
      return value;
    }
    onUpdate({ ...state, followUpDate: value });
    setFollowNote(copy.followSaved);
    return value;
  }

  function handleIcs() {
    const saved = saveFollowUpDate(true);
    if (!saved) return;
    const fileName = downloadReminderIcs({ ...state, followUpDate: saved }, lang);
    setIcsNote(fileName ? copy.icsDone(fileName) : copy.icsFailed);
  }

  function handleLogSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLogSuccess("");
    const input = {
      date: logDate,
      mode: logMode,
      note: logNote.trim(),
      outcome: logOutcome,
      nextFollowUp: logOutcome === "pension_credited" ? "" : logNext,
    };
    const errors = validateLog(input, lang);
    // The log form only records pending / record_fixed; closing is a separate explicit step.
    const effective = { ...errors };
    delete effective.nextFollowUp;
    if (logOutcome !== "pension_credited" && !parseDateInput(logNext)) {
      effective.nextFollowUp = logRules.nextRequired;
    } else if (
      !effective.date &&
      parseDateInput(logNext) &&
      parseDateInput(logNext)!.getTime() < parseDateInput(logDate)!.getTime()
    ) {
      effective.nextFollowUp = logRules.nextBefore;
    }
    setLogErrors(effective);
    if (hasErrors(effective)) return;

    onAddLog({
      date: logDate,
      mode: logMode,
      note: input.note,
      outcome: logOutcome === "record_fixed" ? "record_fixed" : "pending",
      nextFollowUp: logNext,
    });
    setLogNote("");
    setLogSuccess(
      logOutcome === "record_fixed" ? copy.logSuccessFixed : copy.logSuccessPending,
    );
  }

  function confirmClose() {
    if (!closeChecked) {
      setCloseHint(true);
      return;
    }
    setCloseHint(false);
    onClose();
  }

  return (
    <div className="case-step case-step--track">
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

      <section
        className={`track-status track-status--${closed ? "closed" : state.stage}`}
        aria-labelledby="track-status-title"
      >
        <div className="track-status-top">
          <div>
            <p className="track-eyebrow">{summary.eyebrow}</p>
            <h3 id="track-status-title" ref={headingRef} tabIndex={-1}>
              {summary.heading}
            </h3>
          </div>
          <span className={`status-stamp status-stamp--${state.stage}`}>
            {copy.stamp[state.stage]}
          </span>
        </div>

        <p className="track-status-body">{summary.body}</p>

        <div className={`track-next${summary.followUpTone !== "none" ? ` is-${summary.followUpTone}` : ""}`}>
          <span className="track-next-icon" aria-hidden="true">
            {closed ? <ShieldCheck size={22} /> : summary.followUpTone === "overdue" ? <AlertTriangle size={22} /> : <BellRing size={22} />}
          </span>
          <div>
            <strong>{closed ? copy.nothingLeft : copy.nextStep}</strong>
            <p>{summary.nextStep}</p>
          </div>
        </div>

        <dl className="track-meta">
          <div>
            <dt>{copy.metaCaseNo}</dt>
            <dd>{state.caseNumber}</dd>
          </div>
          <div>
            <dt>{copy.metaCreated}</dt>
            <dd>{formatCaseDate(state.createdAt, lang)}</dd>
          </div>
          {state.submission ? (
            <div>
              <dt>{copy.metaOffice}</dt>
              <dd>{state.submission.office}</dd>
            </div>
          ) : null}
          {state.submission ? (
            <div>
              <dt>{copy.metaRef}</dt>
              <dd>
                {state.submission.hasRef || !state.submission.refNumber
                  ? copy.seeReceipt
                  : state.submission.refNumber}
              </dd>
            </div>
          ) : null}
          {!closed ? (
            <div>
              <dt>{copy.metaNext}</dt>
              <dd>{formatCaseDate(state.followUpDate, lang)}</dd>
            </div>
          ) : null}
        </dl>

        <div className="track-status-actions">
          {!closed ? (
            <button type="button" className="btn btn-primary btn-sm" onClick={handleIcs}>
              <CalendarPlus size={18} aria-hidden="true" />
              {copy.btnIcs}
            </button>
          ) : null}
          <button type="button" className="btn btn-secondary btn-sm" onClick={onPrintFamily}>
            <Wallet size={18} aria-hidden="true" />
            {copy.btnFamilyPrint}
          </button>
          <button type="button" className="btn btn-quiet btn-sm" onClick={onGoApplication}>
            <FileText size={18} aria-hidden="true" />
            {copy.btnViewApp}
          </button>
        </div>
        {icsNote ? (
          <p className="track-ics-note" role="status">
            <CheckCircle2 size={17} aria-hidden="true" />
            {icsNote}
          </p>
        ) : null}
      </section>

      <section className="timeline-card" aria-labelledby="timeline-title">
        <h3 id="timeline-title" className="track-card-title">
          <Clock3 size={20} aria-hidden="true" />
          {copy.timelineTitle}
        </h3>
        <ol className="case-timeline">
          {timeline.map((node) => (
            <li key={node.key} className={`timeline-node is-${node.state}`}>
              <span className="timeline-marker" aria-hidden="true">
                {node.state === "done" ? <Check size={15} strokeWidth={3} /> : null}
              </span>
              <span className="timeline-body">
                <strong>{node.label}</strong>
                <small>{node.hint}</small>
                {node.state === "current" ? (
                  <span className="sr-only">{copy.timelineNow}</span>
                ) : null}
              </span>
            </li>
          ))}
        </ol>
      </section>

      {closed ? (
        <section className="closed-card" aria-labelledby="closed-title">
          <span className="closed-icon" aria-hidden="true">
            <CheckCircle2 size={34} />
          </span>
          <div>
            <h3 id="closed-title">{copy.closedTitle}</h3>
            <p>{copy.closedBody}</p>
            <div className="closed-actions">
              <button type="button" className="btn btn-primary" onClick={onPrintFamily}>
                <Printer size={19} aria-hidden="true" />
                {copy.closedPrint}
              </button>
              <button
                type="button"
                className="btn btn-secondary"
                onClick={() => setDeleteOpen(true)}
              >
                <RotateCcw size={19} aria-hidden="true" />
                {copy.startNew}
              </button>
            </div>
          </div>
        </section>
      ) : (
        <>
          <section className="close-card" aria-labelledby="close-title">
            <div className="close-card-copy">
              <span className="close-icon" aria-hidden="true">
                <CheckCircle2 size={24} />
              </span>
              <div>
                <h3 id="close-title">{copy.closeTitle}</h3>
                <p>{copy.closeBody}</p>
              </div>
            </div>
            {!closeOpen ? (
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => setCloseOpen(true)}
              >
                <CheckCircle2 size={19} aria-hidden="true" />
                {copy.closeBtn}
              </button>
            ) : (
              <div className="close-confirm" role="group" aria-label={copy.closeConfirmAria}>
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={closeChecked}
                    onChange={(e) => {
                      setCloseChecked(e.target.checked);
                      setCloseHint(false);
                    }}
                  />
                  <span>{copy.closeAgree}</span>
                </label>
                {closeHint && !closeChecked ? (
                  <p className="field-error" role="alert">
                    {copy.closeHint}
                  </p>
                ) : null}
                <div className="close-confirm-actions">
                  <button type="button" className="btn btn-primary" onClick={confirmClose}>
                    {copy.closeYes}
                  </button>
                  <button
                    type="button"
                    className="btn btn-quiet"
                    onClick={() => {
                      setCloseOpen(false);
                      setCloseChecked(false);
                      setCloseHint(false);
                    }}
                  >
                    {copy.closeNo}
                  </button>
                </div>
              </div>
            )}
          </section>

          <div className="track-grid">
            <section className="track-card followup-card" aria-labelledby="followup-title">
              <h3 id="followup-title" className="track-card-title">
                <CalendarDays size={20} aria-hidden="true" />
                {copy.followTitle}
              </h3>
              <p className="track-card-lead">{copy.followLead}</p>
              <div className="followup-form">
                <div className="field">
                  <label htmlFor="followup-date">{copy.followLabel}</label>
                  <input
                    id="followup-date"
                    type="date"
                    value={followDraft}
                    onChange={(e) => {
                      setFollowDraft(e.target.value);
                      setFollowError("");
                      setFollowNote("");
                    }}
                    aria-invalid={followError ? true : undefined}
                    aria-describedby={followError ? "followup-error" : undefined}
                  />
                  {followError ? (
                    <p className="field-error" id="followup-error" role="alert">
                      {followError}
                    </p>
                  ) : null}
                </div>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => saveFollowUpDate(false)}
                >
                  {copy.followSave}
                </button>
              </div>
              {followNote ? (
                <p className="inline-success" role="status">
                  <Check size={17} aria-hidden="true" />
                  {followNote}
                </p>
              ) : null}
              <div className="followup-ics">
                <button type="button" className="btn btn-primary" onClick={handleIcs}>
                  <CalendarPlus size={19} aria-hidden="true" />
                  {copy.icsBtn}
                </button>
                <p className="field-hint">{copy.icsHint}</p>
              </div>
            </section>

            <section className="track-card log-form-card" aria-labelledby="log-title">
              <h3 id="log-title" className="track-card-title">
                <MessageSquarePlus size={20} aria-hidden="true" />
                {copy.logTitle}
              </h3>
              <form className="log-form" onSubmit={handleLogSubmit} noValidate>
                <div className="form-row">
                  <div className={`field${logErrors.date ? " has-error" : ""}`}>
                    <label htmlFor="log-date">{copy.logDate}</label>
                    <input
                      id="log-date"
                      type="date"
                      value={logDate}
                      max={toDateInput()}
                      onChange={(e) => {
                        const value = e.target.value;
                        setLogDate(value);
                        setLogErrors((prev) => ({ ...prev, date: undefined }));
                        if (parseDateInput(value)) {
                          setLogNext(addDays(value, logOutcome === "record_fixed" ? 3 : 7));
                        }
                      }}
                      aria-invalid={logErrors.date ? true : undefined}
                      aria-describedby={logErrors.date ? "log-date-error" : undefined}
                    />
                    {logErrors.date ? (
                      <p className="field-error" id="log-date-error" role="alert">
                        {logErrors.date}
                      </p>
                    ) : null}
                  </div>

                  <div className="field">
                    <label htmlFor="log-mode">{copy.logMode}</label>
                    <select
                      id="log-mode"
                      value={logMode}
                      onChange={(e) => setLogMode(e.target.value as LogMode)}
                    >
                      {LOG_MODES.map((m) => (
                        <option key={m} value={m}>
                          {logModeLabel(m, lang)}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="field">
                  <label htmlFor="log-outcome">{copy.logOutcome}</label>
                  <select
                    id="log-outcome"
                    value={logOutcome}
                    onChange={(e) => {
                      const value = e.target.value as LogOutcome;
                      setLogOutcome(value);
                      if (parseDateInput(logDate)) {
                        setLogNext(addDays(logDate, value === "record_fixed" ? 3 : 7));
                      }
                    }}
                  >
                    <option value="pending">{logOutcomeLabel("pending", lang)}</option>
                    <option value="record_fixed">{logOutcomeLabel("record_fixed", lang)}</option>
                  </select>
                </div>

                <div className={`field${logErrors.note ? " has-error" : ""}`}>
                  <label htmlFor="log-note">{copy.logNote}</label>
                  <textarea
                    id="log-note"
                    rows={3}
                    maxLength={500}
                    value={logNote}
                    onChange={(e) => {
                      setLogNote(e.target.value);
                      setLogErrors((prev) => ({ ...prev, note: undefined }));
                    }}
                    placeholder={copy.logNotePlaceholder}
                    aria-invalid={logErrors.note ? true : undefined}
                    aria-describedby={logErrors.note ? "log-note-error" : undefined}
                  />
                  {logErrors.note ? (
                    <p className="field-error" id="log-note-error" role="alert">
                      {logErrors.note}
                    </p>
                  ) : null}
                </div>

                <div className={`field${logErrors.nextFollowUp ? " has-error" : ""}`}>
                  <label htmlFor="log-next">
                    {logOutcome === "record_fixed" ? copy.logNextFixed : copy.logNextPending}
                  </label>
                  <input
                    id="log-next"
                    type="date"
                    value={logNext}
                    min={logDate || undefined}
                    onChange={(e) => {
                      setLogNext(e.target.value);
                      setLogErrors((prev) => ({ ...prev, nextFollowUp: undefined }));
                    }}
                    aria-invalid={logErrors.nextFollowUp ? true : undefined}
                    aria-describedby={logErrors.nextFollowUp ? "log-next-error" : "log-next-hint"}
                  />
                  {logErrors.nextFollowUp ? (
                    <p className="field-error" id="log-next-error" role="alert">
                      {logErrors.nextFollowUp}
                    </p>
                  ) : (
                    <p className="field-hint" id="log-next-hint">
                      {copy.logNextHint}
                    </p>
                  )}
                </div>

                <button type="submit" className="btn btn-primary btn-block">
                  <MessageSquarePlus size={19} aria-hidden="true" />
                  {copy.logSave}
                </button>
                {logSuccess ? (
                  <p className="inline-success" role="status">
                    <CheckCircle2 size={17} aria-hidden="true" />
                    {logSuccess}
                  </p>
                ) : null}
              </form>
            </section>
          </div>
        </>
      )}

      <section className="logs-card" aria-labelledby="logs-title">
        <h3 id="logs-title" className="track-card-title">
          <History size={20} aria-hidden="true" />
          {copy.logsTitle(state.logs.length)}
        </h3>
        {state.logs.length === 0 ? (
          <p className="logs-empty">{copy.logsEmpty}</p>
        ) : (
          <ol className="logs-list">
            {state.logs.map((log) => (
              <li className={`log-item log-item--${log.outcome}`} key={log.id}>
                <div className="log-item-top">
                  <span className="log-date">
                    <CalendarDays size={16} aria-hidden="true" />
                    {formatCaseDate(log.date, lang)}
                  </span>
                  <span className="log-mode">
                    {log.mode === "phone" ? (
                      <Phone size={15} aria-hidden="true" />
                    ) : log.mode === "office" ? (
                      <Landmark size={15} aria-hidden="true" />
                    ) : (
                      <PhoneCall size={15} aria-hidden="true" />
                    )}
                    {logModeLabel(log.mode, lang)}
                  </span>
                  <span className={`log-outcome log-outcome--${log.outcome}`}>
                    {logOutcomeLabel(log.outcome, lang)}
                  </span>
                </div>
                {log.note ? <p className="log-note">{log.note}</p> : null}
                {log.nextFollowUp ? (
                  <p className="log-next">
                    <BellRing size={15} aria-hidden="true" />
                    {copy.logNext} {formatCaseDate(log.nextFollowUp, lang)}
                  </p>
                ) : null}
              </li>
            ))}
          </ol>
        )}
      </section>

      <section className={`danger-zone${deleteOpen ? " is-open" : ""}`} aria-labelledby="danger-title">
        <div>
          <h3 id="danger-title">
            <Trash2 size={19} aria-hidden="true" />
            {copy.dangerTitle}
          </h3>
          <p>{copy.dangerBody}</p>
        </div>
        {!deleteOpen ? (
          <button
            type="button"
            className="btn btn-outline-danger btn-sm"
            onClick={() => setDeleteOpen(true)}
          >
            <Trash2 size={17} aria-hidden="true" />
            {copy.dangerBtn}
          </button>
        ) : (
          <div className="danger-confirm">
            <p>
              <strong>{copy.dangerConfirmStrong}</strong>
              {copy.dangerConfirmBody}
            </p>
            <div className="danger-confirm-actions">
              <button type="button" className="btn btn-danger btn-sm" onClick={onDelete}>
                <Trash2 size={17} aria-hidden="true" />
                {copy.dangerYes}
              </button>
              <button
                type="button"
                className="btn btn-quiet btn-sm"
                onClick={() => setDeleteOpen(false)}
              >
                {copy.dangerNo}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
