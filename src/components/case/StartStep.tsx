"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  FilePlay,
  Info,
  Loader2,
  LockKeyhole,
  Mic,
  PenLine,
  RotateCcw,
  Square,
  Wand2,
} from "lucide-react";
import { CASE_COPY } from "@/lib/case/copy";
import { SAMPLE_SUGGESTIONS, SAMPLE_SUGGESTIONS_EN } from "@/lib/case/sample";
import { localePath, type Lang } from "@/lib/i18n";
import { useVoiceInput, MAX_RECORD_SECONDS } from "./useVoice";

const RING_RADIUS = 56;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;
const MIN_CHARS = 12;

export function StartStep({
  initialTranscript,
  serverStt,
  serverDictate = false,
  capabilitiesLoaded,
  busy,
  error,
  onContinue,
  onDemo,
  lang = "hi",
}: {
  initialTranscript: string;
  serverStt: boolean;
  serverDictate?: boolean;
  capabilitiesLoaded: boolean;
  busy: boolean;
  error: string;
  onContinue: (transcript: string) => void;
  onDemo: () => void;
  lang?: Lang;
}) {
  const copy = CASE_COPY[lang].start;
  const suggestions = lang === "en" ? SAMPLE_SUGGESTIONS_EN : SAMPLE_SUGGESTIONS;
  const disclosureHref = `${localePath(lang, "/suraksha")}#data-flow`;
  const [transcript, setTranscript] = useState(initialTranscript);
  const [showMinHint, setShowMinHint] = useState(false);

  useEffect(() => {
    setTranscript(initialTranscript);
    // Only sync when arriving with a saved draft transcript.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const voice = useVoiceInput({
    serverStt,
    serverDictate,
    lang,
    onTranscript: (text) => {
      setTranscript((prev) => {
        const base = prev.trim();
        return base ? `${base} ${text}` : text;
      });
      setShowMinHint(false);
    },
  });

  const trimmed = transcript.trim();
  const tooShort = trimmed.length < MIN_CHARS;

  function handleMic() {
    if (!capabilitiesLoaded) return;
    if (voice.state === "recording") voice.stop();
    else if (voice.state === "idle" || voice.state === "error") voice.start();
  }

  function appendSuggestion(text: string) {
    setTranscript((prev) => {
      const base = prev.trim();
      if (base.includes(text)) return prev;
      return base ? `${base} ${text}` : text;
    });
    setShowMinHint(false);
  }

  function handleContinue() {
    if (tooShort) {
      setShowMinHint(true);
      return;
    }
    if (voice.state === "recording") voice.stop();
    onContinue(trimmed);
  }

  const remaining = voice.remaining;
  const progress = voice.state === "recording" ? remaining / MAX_RECORD_SECONDS : 1;
  const micLabel =
    voice.state === "recording"
      ? copy.micRecording
      : voice.state === "processing"
        ? copy.micProcessing
        : voice.state === "error"
          ? copy.micError
          : copy.micIdle;

  return (
    <div className="case-step case-step--start">
      <div className="case-step-head">
        <span className="eyebrow">{copy.eyebrow}</span>
        <h2>{copy.h2}</h2>
        <p className="lead-sm">{copy.lead}</p>
      </div>

      <div className="start-grid">
        <div className="mic-card">
          <div className="mic-stage">
            <div
              className={`mic-halo${voice.state === "recording" ? " is-listening" : ""}`}
              aria-hidden="true"
            />
            <svg
              className="mic-ring"
              viewBox="0 0 128 128"
              aria-hidden="true"
            >
              <circle cx="64" cy="64" r={RING_RADIUS} className="mic-ring-track" />
              <circle
                cx="64"
                cy="64"
                r={RING_RADIUS}
                className="mic-ring-progress"
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
              />
            </svg>
            <button
              type="button"
              className={`mic-btn${voice.state === "recording" ? " is-recording" : ""}${
                voice.state === "processing" ? " is-processing" : ""
              }`}
              onClick={handleMic}
              disabled={
                !capabilitiesLoaded ||
                !voice.supported ||
                voice.state === "processing" ||
                busy
              }
              aria-pressed={voice.state === "recording"}
              aria-label={
                voice.state === "recording"
                  ? copy.micAriaStop
                  : voice.state === "processing"
                    ? copy.micAriaProcessing
                    : copy.micAriaStart
              }
            >
              {voice.state === "processing" ? (
                <Loader2 size={38} className="spin" aria-hidden="true" />
              ) : voice.state === "recording" ? (
                <Square size={30} fill="currentColor" aria-hidden="true" />
              ) : (
                <Mic size={38} aria-hidden="true" />
              )}
            </button>
          </div>

          <p className="mic-label" aria-live="polite">
            {!capabilitiesLoaded
              ? copy.micPreparing
              : !voice.supported
                ? copy.micUnsupported
                : micLabel}
          </p>

          {voice.state === "recording" ? (
            <div className="mic-status">
              <span className="mic-timer" aria-hidden="true">
                <span className="mic-timer-bar" style={{ width: `${(1 - progress) * 100}%` }} />
              </span>
              <span className="mic-remaining" role="timer" aria-live="off">
                {copy.remaining(remaining)}
              </span>
              {voice.liveText ? (
                <p className="mic-live" aria-live="polite">
                  “{voice.liveText}”
                </p>
              ) : null}
            </div>
          ) : null}

          {voice.state === "idle" && voice.supported && capabilitiesLoaded ? (
            <p className="mic-hint">{copy.micHintIdle}</p>
          ) : null}

          {voice.error ? (
            <p className="mic-error" role="alert">
              <AlertCircle size={19} aria-hidden="true" />
              <span>{voice.error}</span>
              <button type="button" className="mic-retry" onClick={voice.resetError}>
                <RotateCcw size={15} aria-hidden="true" />
                {copy.dismissError}
              </button>
            </p>
          ) : null}

          {!voice.supported && capabilitiesLoaded ? (
            <p className="mic-hint">{copy.typeHint}</p>
          ) : null}

          <p className="mic-disclosure">
            <Info size={16} aria-hidden="true" />
            {!capabilitiesLoaded ? (
              <>{copy.disclosureLoading}</>
            ) : serverStt ? (
              <>
                {copy.disclosureServer} <Link href={disclosureHref}>{copy.disclosureLink}</Link>
              </>
            ) : (
              <>
                {copy.disclosureBrowser} <Link href={disclosureHref}>{copy.disclosureLink}</Link>
              </>
            )}
          </p>
        </div>

        <div className="text-card">
          <div className="text-card-head">
            <PenLine size={20} aria-hidden="true" />
            <label htmlFor="story-text">{copy.textLabel}</label>
          </div>
          <textarea
            id="story-text"
            className="story-textarea"
            rows={7}
            value={transcript}
            onChange={(e) => {
              setTranscript(e.target.value);
              setShowMinHint(false);
            }}
            placeholder={copy.placeholder}
            aria-describedby="story-help"
            maxLength={2500}
          />
          <div className="text-card-meta">
            <p id="story-help" className="field-hint">
              {copy.storyHelp}
            </p>
            <span className="field-hint field-count" aria-hidden="true">
              {trimmed.length} / 2500
            </span>
          </div>

          <div className="suggestion-row" aria-label={copy.suggestionAria}>
            <span className="suggestion-label">{copy.suggestionLabel}</span>
            {suggestions.map((s) => (
              <button
                key={s}
                type="button"
                className="chip-btn"
                onClick={() => appendSuggestion(s)}
              >
                + {s}
              </button>
            ))}
          </div>

          {showMinHint && tooShort ? (
            <p className="field-error" role="alert">
              {copy.tooShort}
            </p>
          ) : null}
          {error ? (
            <p className="form-error-banner" role="alert">
              <AlertCircle size={20} aria-hidden="true" />
              <span>{error}</span>
            </p>
          ) : null}

          <div className="start-actions">
            <button
              type="button"
              className="btn btn-primary btn-lg"
              onClick={handleContinue}
              disabled={busy}
              aria-busy={busy}
            >
              {busy ? (
                <>
                  <Loader2 size={21} className="spin" aria-hidden="true" />
                  {copy.busy}
                </>
              ) : (
                <>
                  {copy.next}
                  <ArrowRight size={21} aria-hidden="true" />
                </>
              )}
            </button>
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onDemo}
              disabled={busy}
            >
              <FilePlay size={19} aria-hidden="true" />
              {copy.demo}
            </button>
          </div>
        </div>
      </div>

      <div className="start-trust">
        <div>
          <LockKeyhole size={20} aria-hidden="true" />
          <span>
            <strong>{copy.trust1Title}</strong> {copy.trust1Body}
          </span>
        </div>
        <div>
          <Wand2 size={20} aria-hidden="true" />
          <span>
            <strong>{copy.trust2Title}</strong> {copy.trust2Body}
          </span>
        </div>
      </div>
    </div>
  );
}
