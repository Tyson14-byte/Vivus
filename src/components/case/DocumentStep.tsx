"use client";

import { useRef, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Camera,
  Check,
  FileSearch,
  FileText,
  ImageUp,
  Info,
  Loader2,
  ShieldCheck,
  Trash2,
  Upload,
} from "lucide-react";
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
  type CaseState,
  type FieldKey,
  type FieldSource,
} from "@/lib/case/types";
import type { Lang } from "@/lib/i18n";

export function DocumentStep({
  state,
  onReplace,
  onContinue,
  onBack,
  lang = "hi",
}: {
  state: CaseState;
  onReplace: (next: CaseState) => void;
  onContinue: () => void;
  onBack: () => void;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].document;
  const sampleRows = lang === "en" ? SAMPLE_DOC_ROWS_EN : SAMPLE_DOC_ROWS;
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [imageInfo, setImageInfo] = useState("");

  const doc = state.doc;

  function chooseSample() {
    setUploadError("");
    onReplace(applySampleDocument(state, lang === "en" ? SAMPLE_FIELDS_EN : SAMPLE_FIELDS));
  }

  function removeDoc() {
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
                {copy.photoPrivate}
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
                {copy.previewCap}
              </figcaption>
            </figure>
            <div className="doc-explain">
              <div className="doc-explain-card">
                <h3>
                  <Camera size={20} aria-hidden="true" />
                  {copy.uploadExplainTitle}
                </h3>
                <p>{copy.uploadExplain1}</p>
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
    </div>
  );
}
