"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FileSearch,
  FileText,
  ImageUp,
  Info,
  Loader2,
  ScanText,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { NO_AI_CAPABILITIES, type AiCapabilities } from "@/lib/ai/capabilities";
import type { DecideAnswer, DecideResult, DocumentExtraction } from "@/lib/ai/types";
import { applySampleDocument } from "@/lib/case/storage";
import { CASE_COPY } from "@/lib/case/copy";
import {
  SAMPLE_DOC_ROWS,
  SAMPLE_DOC_ROWS_EN,
  SAMPLE_FIELDS,
  SAMPLE_FIELDS_EN,
} from "@/lib/case/sample";
import { ImageValidationError, prepareDocumentImage } from "@/lib/case/image";
import { buildFieldsFromStory, detectsMismatch } from "@/lib/case/parser";
import {
  EMPTY_FIELDS,
  FIELD_KEYS,
  PENSION_TYPES,
  fieldKeysForDoc,
  fieldMeta,
  pensionTypeLabel,
  type CaseState,
  type FieldKey,
  type FieldSource,
} from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";
import { DocumentTranslate } from "./DocumentTranslate";

type DocCopy = (typeof CASE_COPY)[Lang]["document"];

const AI_FIELD_KEYS = fieldKeysForDoc();

/** Rebuilds a File from the on-device JPEG data URL when the user asks AI to read it. */
function dataUrlToFile(dataUrl: string): File {
  const comma = dataUrl.indexOf(",");
  const meta = comma >= 0 ? dataUrl.slice(0, comma) : "";
  const b64 = comma >= 0 ? dataUrl.slice(comma + 1) : dataUrl;
  const mime = /^data:(image\/[a-z+.-]+);base64$/i.exec(meta)?.[1] ?? "image/jpeg";
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  const ext = mime === "image/png" ? "png" : "jpg";
  return new File([bytes], `paper.${ext}`, { type: mime });
}

/** Localized error text for an AI document route status (never shows server text). */
function docAiError(copy: DocCopy, status: number): string {
  if (status === 429) return copy.aiRateLimited;
  if (status === 402) return copy.aiNoCredits;
  if (status === 504) return copy.aiTimeout;
  return copy.aiFailed;
}

/** Plain text of the draft that Prism may classify (fields + printed status only). */
function buildDocSignalText(result: DocumentExtraction, lang: Lang): string {
  const parts: string[] = [];
  for (const key of AI_FIELD_KEYS) {
    const value = result.fields[key].trim();
    if (!value) continue;
    const label = fieldMeta(key, lang).label;
    parts.push(`${label}: ${key === "pensionType" ? pensionTypeLabel(value, lang) : value}`);
  }
  if (result.statusText) parts.push(`Status: ${result.statusText}`);
  return parts.join("\n").slice(0, 1500);
}

function advisoryLine(copy: DocCopy, answer: DecideAnswer): string {
  const percent = Math.round(answer.probability * 100);
  if (!answer.confident) return copy.aiAdvisoryUnclear;
  if (answer.code === "doc_family_id") return copy.aiAdvisoryDocFamily(percent);
  if (answer.code === "doc_pension_record") return copy.aiAdvisoryDocPension(percent);
  if (answer.code === "doc_letter") return copy.aiAdvisoryDocLetter(percent);
  return copy.aiAdvisoryUnclear;
}

export function DocumentStep({
  state,
  onReplace,
  onContinue,
  onBack,
  caps = NO_AI_CAPABILITIES,
  lang = "hi",
}: {
  state: CaseState;
  onReplace: (next: CaseState) => void;
  onContinue: () => void;
  onBack: () => void;
  caps?: AiCapabilities;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].document;
  const sampleRows = lang === "en" ? SAMPLE_DOC_ROWS_EN : SAMPLE_DOC_ROWS;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [imageInfo, setImageInfo] = useState("");

  // AI paper reading (optional; only reachable when caps.document is true).
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState("");
  const [aiResult, setAiResult] = useState<DocumentExtraction | null>(null);
  const [aiApplied, setAiApplied] = useState(false);
  const [advisory, setAdvisory] = useState<DecideAnswer | null>(null);
  const aiRunRef = useRef(0);

  useEffect(() => {
    return () => {
      aiRunRef.current += 1;
    };
  }, []);

  const doc = state.doc;

  function resetAi() {
    aiRunRef.current += 1;
    setAiBusy(false);
    setAiError("");
    setAiResult(null);
    setAiApplied(false);
    setAdvisory(null);
  }

  function chooseSample() {
    resetAi();
    setUploadError("");
    onReplace(applySampleDocument(state, lang === "en" ? SAMPLE_FIELDS_EN : SAMPLE_FIELDS));
  }

  function removeDoc() {
    resetAi();
    setUploadError("");
    setImageInfo("");
    if (fileInputRef.current) fileInputRef.current.value = "";

    if (doc.kind === "sample") {
      // The paper values came from the sample; roll back to what the story itself gave us.
      const parsed = buildFieldsFromStory(state.transcript);
      const fields = { ...EMPTY_FIELDS, ...parsed };
      const sources = {} as Record<FieldKey, FieldSource>;
      for (const key of FIELD_KEYS) sources[key] = fields[key].trim() ? "voice" : "none";
      onReplace({
        ...state,
        doc: { kind: "none" },
        fields,
        sources,
        editedFields: [],
        mismatchDetected: detectsMismatch(state.transcript),
        mismatchChoice: null,
      });
      return;
    }
    onReplace({ ...state, doc: { kind: "none" } });
  }

  async function handleFile(file: File | undefined) {
    if (!file) return;
    resetAi();
    setUploadError("");
    setImageInfo("");
    setUploading(true);
    try {
      const result = await prepareDocumentImage(file, lang);
      onReplace({ ...state, doc: { kind: "upload", imageDataUrl: result.dataUrl } });
      setImageInfo(
        copy.imageInfo(result.width, result.height, result.savedKb, result.originalKb),
      );
    } catch (err) {
      if (err instanceof ImageValidationError) setUploadError(err.message);
      else setUploadError(copy.uploadErrorGeneric);
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  }

  // ---- Optional Prism hint about the kind of paper (advisory only) ----
  async function runAdvisory(result: DocumentExtraction, run: number) {
    if (!caps.decide) return;
    const text = buildDocSignalText(result, lang);
    if (!text.trim()) return;
    try {
      const res = await fetch("/api/ai/decide", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({ kind: "document", text }),
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; result?: DecideResult }
        | null;
      if (run !== aiRunRef.current || !res.ok || !data?.result) return;
      const answer = data.result.answers.find((a) => a.question === "document_kind");
      if (answer) setAdvisory(answer);
    } catch {
      // The hint is optional; the draft and the person's own check stand on their own.
    }
  }

  // ---- Document AI: upload the photo only after the user presses the button ----
  async function readWithAI() {
    if (!doc.imageDataUrl || aiBusy) return;
    const run = ++aiRunRef.current;
    setAiBusy(true);
    setAiError("");
    setAiResult(null);
    setAiApplied(false);
    setAdvisory(null);
    try {
      const form = new FormData();
      form.append("file", dataUrlToFile(doc.imageDataUrl));
      form.append("lang", lang);
      const res = await fetch("/api/ai/document", {
        method: "POST",
        body: form,
        headers: { Accept: "application/json" },
      });
      const data = (await res.json().catch(() => null)) as
        | { ok?: boolean; jobId?: string }
        | null;
      if (run !== aiRunRef.current) return;
      if (!res.ok || typeof data?.jobId !== "string" || !data.jobId) {
        setAiError(docAiError(copy, res.status));
        return;
      }

      const jobId = data.jobId;
      const deadline = Date.now() + 75_000;
      for (;;) {
        if (Date.now() > deadline) {
          if (run === aiRunRef.current) setAiError(copy.aiTimeout);
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 3000));
        if (run !== aiRunRef.current) return;
        const poll = await fetch(`/api/ai/document?jobId=${encodeURIComponent(jobId)}`, {
          headers: { Accept: "application/json" },
          cache: "no-store",
        });
        const pollData = (await poll.json().catch(() => null)) as
          | { ok?: boolean; job?: DocumentExtraction }
          | null;
        if (run !== aiRunRef.current) return;
        if (!poll.ok || !pollData?.job) {
          setAiError(docAiError(copy, poll.status));
          return;
        }
        const job = pollData.job;
        if (job.status === "completed" || job.status === "partially_completed") {
          setAiResult(job);
          void runAdvisory(job, run);
          return;
        }
        if (job.status === "failed" || job.status === "rejected") {
          setAiError(copy.aiFailed);
          return;
        }
      }
    } catch {
      if (run === aiRunRef.current) setAiError(copy.aiFailed);
    } finally {
      if (run === aiRunRef.current) setAiBusy(false);
    }
  }

  function cancelAi() {
    aiRunRef.current += 1;
    setAiBusy(false);
  }

  function discardAi() {
    aiRunRef.current += 1;
    setAiResult(null);
    setAiApplied(false);
    setAdvisory(null);
    setAiError("");
  }

  // ---- Apply the AI draft to the form, only on the user's explicit press ----
  function applyAiDraft() {
    if (!aiResult) return;
    const nextFields = { ...state.fields };
    const nextSources = { ...state.sources };
    const aiFilled: FieldKey[] = [];
    for (const key of AI_FIELD_KEYS) {
      const value = aiResult.fields[key].trim();
      if (!value) continue;
      if (key === "pensionType" && !PENSION_TYPES.includes(value as (typeof PENSION_TYPES)[number])) {
        continue;
      }
      nextFields[key] = value;
      nextSources[key] = "paper";
      aiFilled.push(key);
    }
    // A manually edited value that AI has just overwritten is no longer a manual edit.
    const editedFields = state.editedFields.filter(
      (key) =>
        !aiFilled.includes(key) || nextFields[key].trim() === state.fields[key].trim(),
    );
    const mismatchDetected = state.mismatchDetected || aiResult.deceasedMention;
    onReplace({
      ...state,
      fields: nextFields,
      sources: nextSources,
      editedFields,
      mismatchDetected,
      mismatchChoice: mismatchDetected === state.mismatchDetected ? state.mismatchChoice : null,
      applicationRead: false,
      applicationConfirmed: false,
      printed: false,
    });
    setAiApplied(true);
  }

  const aiFilledCount = aiResult
    ? AI_FIELD_KEYS.filter((key) => aiResult.fields[key].trim()).length
    : 0;

  return (
    <div className="case-step case-step--document">
      <div className="case-step-head">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.h2}</h2>
        <p className="lead-sm">{copy.lead}</p>
      </div>

      {doc.kind === "none" ? (
        <>
          <div className="doc-choices">
            <article className="doc-choice">
              <span className="doc-choice-icon doc-choice-icon--sample" aria-hidden="true">
                <FileText size={28} />
              </span>
              <h3>{copy.sampleTitle}</h3>
              <p>{copy.sampleBody}</p>
              <button type="button" className="btn btn-primary" onClick={chooseSample}>
                <FileSearch size={19} aria-hidden="true" />
                {copy.sampleBtn}
              </button>
            </article>

            <article className="doc-choice">
              <span className="doc-choice-icon doc-choice-icon--upload" aria-hidden="true">
                <ImageUp size={28} />
              </span>
              <h3>{copy.uploadTitle}</h3>
              <p>{copy.uploadBody}</p>
              <input
                ref={fileInputRef}
                id="doc-file"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                className="sr-only"
                onChange={(e) => void handleFile(e.target.files?.[0])}
              />
              <label
                htmlFor="doc-file"
                className={`btn btn-secondary${uploading ? " is-disabled" : ""}`}
                aria-disabled={uploading}
              >
                {uploading ? (
                  <>
                    <Loader2 size={19} className="spin" aria-hidden="true" />
                    {copy.uploading}
                  </>
                ) : (
                  <>
                    <Upload size={19} aria-hidden="true" />
                    {copy.uploadBtn}
                  </>
                )}
              </label>
              {uploadError ? (
                <p className="field-error" role="alert">
                  <AlertCircle size={17} aria-hidden="true" /> {uploadError}
                </p>
              ) : null}
              <p className="doc-privacy">
                <ShieldCheck size={17} aria-hidden="true" />
                {caps.document ? copy.photoPrivate : copy.photoPrivateLocal}
              </p>
            </article>
          </div>

          <div className="case-actions case-actions--split">
            <button type="button" className="btn btn-quiet" onClick={onBack}>
              <ArrowLeft size={19} aria-hidden="true" />
              {copy.back}
            </button>
            <button type="button" className="btn btn-secondary" onClick={onContinue}>
              {copy.skip}
              <ArrowRight size={19} aria-hidden="true" />
            </button>
          </div>
        </>
      ) : null}

      {doc.kind === "sample" ? (
        <div className="doc-stage-wrap">
          <div className="doc-sample-layout">
            <div className="doc-paper" aria-label={copy.samplePaperAria}>
              <span className="doc-watermark" aria-hidden="true">
                {copy.watermark}
              </span>
              <div className="doc-paper-head">
                <div className="doc-emblem" aria-hidden="true">
                  <FileText size={22} />
                </div>
                <div>
                  <strong>{copy.cardTitle}</strong>
                  <span>{copy.cardSub}</span>
                </div>
                <span className="tag-sample">{copy.watermark}</span>
              </div>
              <dl className="doc-rows">
                {sampleRows.map((row) => (
                  <div
                    key={row.label}
                    className={`doc-row${
                      row.key === "status"
                        ? " doc-row--status"
                        : row.key === "fullName" || row.key === "pppId"
                          ? " doc-row--highlight"
                          : ""
                    }`}
                  >
                    <dt>{row.label}</dt>
                    <dd>{row.value}</dd>
                    {row.key === "status" ? (
                      <span className="doc-flag doc-flag--status">{copy.flagDead}</span>
                    ) : row.key === "fullName" || row.key === "pppId" ? (
                      <span className="doc-flag doc-flag--ok">{copy.flagOk}</span>
                    ) : null}
                  </div>
                ))}
              </dl>
              <p className="doc-paper-foot">{copy.cardFoot}</p>
            </div>

            <div className="doc-explain">
              <div className="doc-explain-card">
                <h3>
                  <Info size={20} aria-hidden="true" />
                  {copy.explainTitle}
                </h3>
                <ul className="doc-explain-list">
                  <li>
                    <span className="doc-explain-mark doc-explain-mark--ok" aria-hidden="true">
                      <Check size={15} strokeWidth={3} />
                    </span>
                    <span>
                      <strong>{copy.explain1Strong}</strong> {copy.explain1}
                    </span>
                  </li>
                  <li>
                    <span className="doc-explain-mark doc-explain-mark--warn" aria-hidden="true">
                      !
                    </span>
                    <span>
                      <strong>{copy.explain2Strong}</strong>
                      {copy.explain2}
                    </span>
                  </li>
                  <li>
                    <span className="doc-explain-mark doc-explain-mark--note" aria-hidden="true">
                      i
                    </span>
                    <span>{copy.explain3}</span>
                  </li>
                </ul>
              </div>

              <div className="doc-actions-row">
                <button type="button" className="btn btn-primary btn-lg" onClick={onContinue}>
                  {copy.sampleNext}
                  <ArrowRight size={21} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-quiet" onClick={removeDoc}>
                  <Trash2 size={18} aria-hidden="true" />
                  {copy.removeSample}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {doc.kind === "upload" && doc.imageDataUrl ? (
        <div className="doc-stage-wrap">
          <div className="doc-upload-layout">
            <figure className="doc-upload-preview">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={doc.imageDataUrl} alt={copy.previewAlt} />
              <figcaption>
                <ShieldCheck size={17} aria-hidden="true" />
                {caps.document ? copy.previewCap : copy.previewCapLocal}
              </figcaption>
            </figure>
            <div className="doc-explain">
              <div className="doc-explain-card">
                <h3>
                  <Camera size={20} aria-hidden="true" />
                  {copy.uploadExplainTitle}
                </h3>
                <p>{caps.document ? copy.uploadExplain1 : copy.uploadExplain1Local}</p>
                <p>
                  <strong>{copy.uploadExplain2Strong}</strong>
                  {copy.uploadExplain2}
                </p>
                {imageInfo ? (
                  <p className="doc-image-info" role="status">
                    <Check size={17} aria-hidden="true" />
                    {imageInfo}
                  </p>
                ) : null}
              </div>

              {caps.document ? (
                <div className="doc-ai-card">
                  <div className="doc-ai-card-head">
                    <Sparkles size={20} aria-hidden="true" />
                    <h3>{copy.aiTitle}</h3>
                  </div>

                  {!aiResult && !aiBusy ? <p className="doc-ai-lead">{copy.aiLead}</p> : null}

                  {!aiResult && !aiBusy ? (
                    <button
                      type="button"
                      className="btn btn-secondary"
                      onClick={() => void readWithAI()}
                    >
                      <ScanText size={19} aria-hidden="true" />
                      {copy.aiBtn}
                    </button>
                  ) : null}

                  {aiBusy ? (
                    <div className="doc-ai-working" role="status">
                      <span>
                        <Loader2 size={18} className="spin" aria-hidden="true" />
                        {copy.aiWorking}
                      </span>
                      <button type="button" className="btn btn-quiet btn-sm" onClick={cancelAi}>
                        {copy.aiCancel}
                      </button>
                    </div>
                  ) : null}

                  {aiError ? (
                    <p className="field-error" role="alert">
                      <AlertCircle size={17} aria-hidden="true" /> {aiError}
                    </p>
                  ) : null}

                  {aiResult ? (
                    <div className="doc-ai-review" role="region" aria-label={copy.aiReviewTitle}>
                      <h4>
                        <Sparkles size={17} aria-hidden="true" />
                        {copy.aiReviewTitle}
                      </h4>
                      <p className="doc-ai-note">{copy.aiReviewNote}</p>

                      <dl className="doc-ai-fields">
                        {AI_FIELD_KEYS.map((key) => {
                          const value = aiResult.fields[key];
                          const raw = aiResult.confidence[key];
                          const percent = typeof raw === "number" ? Math.round(raw * 100) : null;
                          const low = percent !== null && percent < 70;
                          return (
                            <div key={key} className="doc-ai-row">
                              <dt>{fieldMeta(key, lang).label}</dt>
                              <dd>
                                {value ? (
                                  <span className="doc-ai-value">
                                    {key === "pensionType" ? pensionTypeLabel(value, lang) : value}
                                  </span>
                                ) : (
                                  <span className="doc-ai-missing">{copy.aiNotFound}</span>
                                )}
                                {value && percent !== null ? (
                                  <span className={`doc-ai-conf${low ? " is-low" : ""}`}>
                                    {low ? copy.aiConfidenceLow(percent) : copy.aiConfidence(percent)}
                                  </span>
                                ) : null}
                              </dd>
                            </div>
                          );
                        })}
                      </dl>

                      {aiResult.statusText ? (
                        <p className="doc-ai-status">
                          {copy.aiStatusText(aiResult.statusText)}
                        </p>
                      ) : null}

                      {aiResult.deceasedMention ? (
                        <p className="doc-ai-warn" role="note">
                          <AlertTriangle size={17} aria-hidden="true" />
                          <span>{copy.aiDeceasedWarn}</span>
                        </p>
                      ) : null}

                      {advisory ? (
                        <p className="doc-ai-advisory" role="note">
                          <Sparkles size={16} aria-hidden="true" />
                          <span>
                            <strong>{copy.aiAdvisoryTitle}:</strong>{" "}
                            {advisoryLine(copy, advisory)}
                          </span>
                        </p>
                      ) : null}

                      {aiApplied ? (
                        <>
                          <p className="doc-ai-applied" role="status">
                            <Check size={17} aria-hidden="true" />
                            {copy.aiApplied}
                          </p>
                        </>
                      ) : (
                        <div className="doc-ai-actions">
                          <button
                            type="button"
                            className="btn btn-primary"
                            onClick={applyAiDraft}
                            disabled={aiFilledCount === 0}
                          >
                            <Check size={18} aria-hidden="true" />
                            {copy.aiApply}
                          </button>
                          <button type="button" className="btn btn-quiet" onClick={discardAi}>
                            <Trash2 size={17} aria-hidden="true" />
                            {copy.aiDiscard}
                          </button>
                        </div>
                      )}
                    </div>
                  ) : null}
                </div>
              ) : null}

              <div className="doc-actions-row">
                <button type="button" className="btn btn-primary btn-lg" onClick={onContinue}>
                  {copy.uploadNext}
                  <ArrowRight size={21} aria-hidden="true" />
                </button>
                <button type="button" className="btn btn-quiet" onClick={removeDoc}>
                  <Trash2 size={18} aria-hidden="true" />
                  {copy.removePhoto}
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : null}

      {caps.translate ? <DocumentTranslate lang={lang} serverTts={caps.tts} /> : null}
    </div>
  );
}
