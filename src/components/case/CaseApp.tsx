"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { AlertTriangle, Check, Info, Loader2, ShieldCheck } from "lucide-react";
import { NO_AI_CAPABILITIES, type AiCapabilities } from "@/lib/ai/capabilities";
import { CASE_COPY } from "@/lib/case/copy";
import { addDays, toDateInput } from "@/lib/case/format";
import { detectsMismatch, extractStoryFields } from "@/lib/case/parser";
import { stageAfterOutcome } from "@/lib/case/rules";
import {
  SAMPLE_FIELDS,
  SAMPLE_FIELDS_EN,
  SAMPLE_TRANSCRIPT,
  SAMPLE_TRANSCRIPT_EN,
} from "@/lib/case/sample";
import {
  applySampleDocument,
  clearCase,
  createCase,
  freshSources,
  loadCase,
  saveCase,
} from "@/lib/case/storage";
import {
  EMPTY_FIELDS,
  FIELD_KEYS,
  PENSION_TYPES,
  type CaseFields,
  type CaseStage,
  type CaseState,
  type FieldKey,
  type FieldSource,
  type LogEntry,
  type MismatchChoice,
  type Submission,
} from "@/lib/case/types";
import { localePath, type Lang } from "@/lib/i18n";
import { ApplicationStep } from "./ApplicationStep";
import { CaseStepper } from "./CaseStepper";
import { DocumentStep } from "./DocumentStep";
import { FactsStep } from "./FactsStep";
import { PrintSheet } from "./PrintSheet";
import { StartStep } from "./StartStep";
import { SubmitStep } from "./SubmitStep";
import { TrackStep } from "./TrackStep";

type PrintMode = "application" | "family";
type NewLog = Omit<LogEntry, "id" | "createdAt">;

const STAGE_RANK: Record<CaseStage, number> = {
  draft: 0,
  submitted: 1,
  record_fixed: 2,
  closed: 3,
};

const SAMPLE_TRANSCRIPTS: readonly string[] = [SAMPLE_TRANSCRIPT, SAMPLE_TRANSCRIPT_EN];

function makeLogId(): string {
  return `log_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function buildSampleCase(lang: Lang): CaseState {
  const en = lang === "en";
  const base = createCase({
    transcript: en ? SAMPLE_TRANSCRIPT_EN : SAMPLE_TRANSCRIPT,
    isSample: true,
    step: "document",
  });
  return applySampleDocument(base, en ? SAMPLE_FIELDS_EN : SAMPLE_FIELDS);
}

export function CaseApp({ lang = "hi" }: { lang?: Lang }) {
  const copy = CASE_COPY[lang].app;
  const [state, setState] = useState<CaseState | null>(null);
  const [hydrated, setHydrated] = useState(false);
  const [caps, setCaps] = useState<AiCapabilities>(NO_AI_CAPABILITIES);
  const [capsLoaded, setCapsLoaded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [startError, setStartError] = useState("");
  const [notice, setNotice] = useState("");
  const [storageWarning, setStorageWarning] = useState("");
  const [printMode, setPrintMode] = useState<PrintMode | null>(null);
  const printPendingRef = useRef(false);

  // ---- Load saved case (once, on the client) and optional ?demo=1 ----
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const wantsDemo = params.get("demo") === "1";
    const saved = loadCase();
    let initial: CaseState;

    if (wantsDemo && !saved) {
      initial = buildSampleCase(lang);
    } else if (saved) {
      initial = saved;
      if (wantsDemo && !saved.isSample) {
        setNotice(CASE_COPY[lang].app.noticeDemoKept);
      }
    } else {
      initial = createCase();
    }

    setState(initial);
    setHydrated(true);

    if (wantsDemo) {
      try {
        window.history.replaceState(null, "", window.location.pathname);
      } catch {
        // URL cleanup is cosmetic only.
      }
    }
  }, [lang]);

  // ---- Optional AI capabilities ----
  useEffect(() => {
    let alive = true;
    fetch("/api/ai/status", { headers: { Accept: "application/json" } })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { capabilities?: Partial<AiCapabilities> } | null) => {
        if (!alive) return;
        const c = data?.capabilities;
        setCaps({
          stt: Boolean(c?.stt),
          tts: Boolean(c?.tts),
          structure: Boolean(c?.structure),
          dictate: Boolean(c?.dictate),
          translate: Boolean(c?.translate),
          document: Boolean(c?.document),
          decide: Boolean(c?.decide),
          embeddings: Boolean(c?.embeddings),
          qa: Boolean(c?.qa),
          voiceAgent: Boolean(c?.voiceAgent),
          provider: c?.provider === "sarvam" ? "sarvam" : "local",
        });
      })
      .catch(() => {
        // Local-only mode keeps working.
      })
      .finally(() => {
        if (alive) setCapsLoaded(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  // ---- Persist every change to this browser only ----
  useEffect(() => {
    if (!hydrated || !state) return;
    const ok = saveCase(state);
    setStorageWarning(ok ? "" : CASE_COPY[lang].app.storageWarning);
  }, [state, hydrated, lang]);

  // ---- Printing: show the hidden print panel, then open the print dialog ----
  useEffect(() => {
    const root = document.documentElement;
    if (!printMode) {
      delete root.dataset.print;
      return;
    }
    root.dataset.print = printMode;
    if (!printPendingRef.current) return;
    printPendingRef.current = false;
    const timer = window.setTimeout(() => {
      try {
        window.print();
      } catch {
        setPrintMode(null);
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [printMode]);

  useEffect(() => {
    const clear = () => setPrintMode(null);
    window.addEventListener("afterprint", clear);
    return () => window.removeEventListener("afterprint", clear);
  }, []);

  const triggerPrint = useCallback((mode: PrintMode) => {
    printPendingRef.current = true;
    setPrintMode(mode);
  }, []);

  // ---- Step handlers ----
  const deriveFromStory = useCallback(
    async (clean: string) => {
      const parsed = extractStoryFields(clean);
      const fields: CaseFields = { ...EMPTY_FIELDS, ...parsed };
      const sources = freshSources();
      for (const key of FIELD_KEYS) {
        if (fields[key].trim()) sources[key] = "voice";
      }
      let structuredByAI = false;

      if (caps.structure) {
        try {
          const res = await fetch("/api/ai/structure", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "application/json" },
            body: JSON.stringify({ transcript: clean, lang }),
          });
          if (res.ok) {
            const data = (await res.json()) as { fields?: Record<string, unknown> };
            const aiFields = data.fields;
            if (aiFields && typeof aiFields === "object") {
              for (const key of FIELD_KEYS) {
                const raw = aiFields[key];
                if (typeof raw !== "string") continue;
                const value = raw.normalize("NFKC").trim().slice(0, 120);
                if (!value) continue;
                if (
                  key === "pensionType" &&
                  !PENSION_TYPES.includes(value as (typeof PENSION_TYPES)[number])
                ) {
                  continue;
                }
                fields[key] = value;
                sources[key] = "voice";
                structuredByAI = true;
              }
            }
          }
        } catch {
          // Local extraction below stays valid.
        }
      }
      return { fields, sources, structuredByAI };
    },
    [caps.structure, lang],
  );

  const handleStartContinue = useCallback(
    async (transcript: string) => {
      if (!state) return;
      setStartError("");
      const clean = transcript.trim().slice(0, 2500);
      setBusy(true);
      try {
        const derived = await deriveFromStory(clean);

        // Typing a new story inside the demo turns it into a real case (never mix
        // the fictional sample paper with someone's real story).
        if (state.isSample && !SAMPLE_TRANSCRIPTS.includes(clean)) {
          setState({
            ...state,
            isSample: false,
            step: "document",
            transcript: clean,
            fields: derived.fields,
            sources: derived.sources,
            editedFields: [],
            mismatchDetected: detectsMismatch(clean),
            mismatchChoice: null,
            structuredByAI: derived.structuredByAI,
            doc: { kind: "none" },
            applicationRead: false,
            applicationConfirmed: false,
            printed: false,
          });
          return;
        }

        const fields: CaseFields = { ...derived.fields };
        const sources: Record<FieldKey, FieldSource> = { ...derived.sources };
        const keptEdits: FieldKey[] = [];

        // Manual corrections survive a re-recorded story.
        for (const key of state.editedFields) {
          if (state.fields[key].trim()) {
            fields[key] = state.fields[key];
            keptEdits.push(key);
            if (sources[key] === "none") sources[key] = "voice";
          }
        }

        let mismatchDetected = detectsMismatch(clean);
        const doc = state.doc.kind === "sample" ? state.doc : { kind: "none" as const };
        if (doc.kind === "sample") {
          const sampleFields = lang === "en" ? SAMPLE_FIELDS_EN : SAMPLE_FIELDS;
          for (const key of FIELD_KEYS) {
            if (key === "phone") continue;
            fields[key] = sampleFields[key];
            sources[key] = "paper";
          }
          mismatchDetected = true;
        }

        const mismatchChoice: MismatchChoice = null;
        setState({
          ...state,
          doc,
          step: "document",
          transcript: clean,
          fields,
          sources,
          editedFields: keptEdits,
          mismatchDetected,
          mismatchChoice,
          structuredByAI: derived.structuredByAI,
          applicationRead: false,
          applicationConfirmed: false,
          printed: false,
        });
      } catch {
        setStartError(CASE_COPY[lang].app.startError);
      } finally {
        setBusy(false);
      }
    },
    [state, deriveFromStory, lang],
  );

  const handleDemo = useCallback(() => {
    setStartError("");
    setNotice("");
    setState(buildSampleCase(lang));
  }, [lang]);

  const goStep = useCallback((step: CaseState["step"]) => {
    setState((prev) => (prev ? { ...prev, step } : prev));
  }, []);

  const handleSubmit = useCallback((submission: Submission) => {
    setState((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        submission,
        stage: prev.stage === "draft" ? "submitted" : prev.stage,
        followUpDate: addDays(submission.date, 7),
        step: "track",
      };
    });
  }, []);

  const handleAddLog = useCallback((log: NewLog) => {
    setState((prev) => {
      if (!prev) return prev;
      const entry: LogEntry = {
        ...log,
        note: log.note.slice(0, 500),
        id: makeLogId(),
        createdAt: Date.now(),
      };
      // Logging a conversation never closes the case; only the explicit
      // “pension credited” confirmation on the track screen does that.
      const target = stageAfterOutcome(entry.outcome);
      const stage: CaseStage =
        STAGE_RANK[target] > STAGE_RANK[prev.stage] ? target : prev.stage;
      return {
        ...prev,
        logs: [entry, ...prev.logs],
        stage,
        followUpDate: entry.nextFollowUp || prev.followUpDate,
      };
    });
  }, []);

  const handleClose = useCallback(() => {
    const now = Date.now();
    setState((prev) => {
      if (!prev) return prev;
      const entry: LogEntry = {
        id: makeLogId(),
        date: toDateInput(new Date(now)),
        mode: "other",
        note: CASE_COPY[lang].app.closeNote,
        outcome: "pension_credited",
        nextFollowUp: "",
        createdAt: now,
      };
      return {
        ...prev,
        stage: "closed",
        closedAt: now,
        logs: [entry, ...prev.logs],
        step: "track",
      };
    });
  }, [lang]);

  const handleDelete = useCallback(() => {
    clearCase();
    setNotice("");
    setStorageWarning("");
    setStartError("");
    setState(createCase());
  }, []);

  if (!hydrated || !state) {
    return (
      <div className="case-shell">
        <div className="container">
          <div className="case-loading" role="status">
            <Loader2 size={26} className="spin" aria-hidden="true" />
            <span>{copy.loading}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="case-shell">
      <div className="case-topbar">
        <div className="container case-topbar-inner">
          <div className="case-id">
            <span className="case-id-label">{copy.caseNumber}</span>
            <strong>{state.caseNumber}</strong>
            {state.isSample ? <span className="tag-sample">{copy.sampleTag}</span> : null}
          </div>
          <span className="case-saved">
            <Check size={16} strokeWidth={3} aria-hidden="true" />
            {copy.saved}
          </span>
        </div>
      </div>

      <div className="container">
        <CaseStepper step={state.step} lang={lang} />

        {notice ? (
          <p className="case-notice" role="status">
            <Info size={19} aria-hidden="true" />
            <span>{notice}</span>
            <button type="button" className="case-notice-close" onClick={() => setNotice("")}>
              {copy.ok}
            </button>
          </p>
        ) : null}

        {storageWarning ? (
          <p className="form-error-banner case-storage-warning" role="alert">
            <AlertTriangle size={20} aria-hidden="true" />
            <span>{storageWarning}</span>
          </p>
        ) : null}

        {state.step === "start" ? (
          <StartStep
            initialTranscript={state.transcript}
            serverStt={caps.stt}
            serverDictate={caps.dictate}
            capabilitiesLoaded={capsLoaded}
            busy={busy}
            error={startError}
            onContinue={(text) => void handleStartContinue(text)}
            onDemo={handleDemo}
            lang={lang}
          />
        ) : null}

        {state.step === "document" ? (
          <DocumentStep
            key={`doc-${state.caseNumber}-${state.isSample ? "sample" : "real"}`}
            state={state}
            onReplace={setState}
            onContinue={() => goStep("facts")}
            onBack={() => goStep("start")}
            caps={caps}
            lang={lang}
          />
        ) : null}

        {state.step === "facts" ? (
          <FactsStep
            state={state}
            caps={caps}
            onApply={setState}
            onNext={(next) => setState({ ...next, step: "application" })}
            onBack={() => goStep("document")}
            lang={lang}
          />
        ) : null}

        {state.step === "application" ? (
          <ApplicationStep
            state={state}
            serverTts={caps.tts}
            onApply={setState}
            onBack={() => goStep("facts")}
            onNext={() => goStep("submit")}
            onPrint={triggerPrint}
            lang={lang}
          />
        ) : null}

        {state.step === "submit" ? (
          <SubmitStep
            state={state}
            onSubmit={handleSubmit}
            onBack={() => goStep("application")}
            lang={lang}
          />
        ) : null}

        {state.step === "track" ? (
          <TrackStep
            state={state}
            onUpdate={setState}
            onAddLog={handleAddLog}
            onClose={handleClose}
            onDelete={handleDelete}
            onPrintFamily={() => triggerPrint("family")}
            onGoApplication={() => goStep("application")}
            lang={lang}
          />
        ) : null}

        <footer className="case-footnote">
          <ShieldCheck size={18} aria-hidden="true" />
          <p>
            {copy.footnote}{" "}
            <Link href={localePath(lang, "/suraksha")}>{copy.safety}</Link> ·{" "}
            <Link href={localePath(lang, "/madad")}>{copy.help}</Link>
          </p>
        </footer>
      </div>

      {printMode ? <PrintSheet state={state} lang={lang} /> : null}
    </div>
  );
}
