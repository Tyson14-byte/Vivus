"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";

export const MAX_RECORD_SECONDS = 30;

type VoiceState = "idle" | "recording" | "processing" | "error";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
  length: number;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

function getBrowserRecognition(): SpeechRecognitionCtor | null {
  if (typeof window === "undefined") return null;
  const w = window as typeof window & {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function pickRecorderMime(): string {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
  ];
  return candidates.find((m) => MediaRecorder.isTypeSupported(m)) ?? "";
}

/**
 * Voice error messages in both languages. The server AI routes answer in
 * Hindi, so the client never shows their raw `error` text — it picks the
 * message in the language of the current page.
 */
const VOICE_ERRORS = {
  hi: {
    micDenied: "माइक की अनुमति नहीं मिली। ब्राउज़र की अनुमति जाँचिए, या नीचे लिखकर बताइए।",
    noSpeech: "आवाज़ नहीं पकड़ी गई। माइक के पास बोलकर फिर कोशिश कीजिए, या लिखकर बताइए।",
    micMissing: "माइक नहीं मिला। जाँचिए कि फ़ोन या कंप्यूटर में माइक लगा है, या लिखकर बताइए।",
    micMissingShort: "माइक नहीं मिला। जाँचिए कि माइक लगा है, या लिखकर बताइए।",
    network: "आवाज़ पहचानने वाली सेवा से संपर्क नहीं हुआ। इंटरनेट जाँचिए या लिखकर बताइए।",
    langUnsupported: "इस ब्राउज़र में हिंदी आवाज़ पहचान उपलब्ध नहीं है। कृपया लिखकर बताइए।",
    notUnderstood: "आवाज़ नहीं समझ आई। फिर बोलकर देखिए या लिखकर बताइए।",
    browserNoRecord: "इस ब्राउज़र में आवाज़ रिकॉर्ड नहीं हो सकती। कृपया लिखकर बताइए।",
    micStartFailed: "माइक शुरू नहीं हो सका। फिर कोशिश कीजिए या लिखकर बताइए।",
    recorderStartFailed: "आवाज़ रिकॉर्डर शुरू नहीं हो सका। कृपया लिखकर बताइए।",
    recordingFailed: "रिकॉर्डिंग में दिक्कत आई। फिर कोशिश कीजिए या लिखकर बताइए।",
    recordingTooShort: "रिकॉर्डिंग बहुत छोटी रही। माइक दबाकर साफ़ बोलिए, या लिखकर बताइए।",
    uploadFailed: "आवाज़ भेजने में दिक्कत आई। इंटरनेट जाँचिए या लिखकर बताइए।",
    stopFailed: "रिकॉर्डिंग रोकने में दिक्कत आई। फिर कोशिश कीजिए।",
    recordingStartFailed: "रिकॉर्डिंग शुरू नहीं हो सकी। फिर कोशिश कीजिए या लिखकर बताइए।",
    recognitionUnsupported: "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। कृपया नीचे लिखकर बताइए।",
    recognitionStartFailed: "आवाज़ पहचान शुरू नहीं हो सकी। कृपया लिखकर बताइए।",
    recognitionBusy:
      "आवाज़ पहचान पहले से चालू है या शुरू नहीं हो सकी। एक पल रुककर फिर कोशिश कीजिए।",
  },
  en: {
    micDenied: "Microphone permission was not given. Check your browser permission, or type below.",
    noSpeech: "No speech was picked up. Speak closer to the mic and try again, or type below.",
    micMissing: "No microphone was found. Check that a mic is connected to your phone or computer, or type below.",
    micMissingShort: "No microphone was found. Check that a mic is connected, or type below.",
    network: "Could not reach the voice recognition service. Check your internet or type below.",
    langUnsupported: "English voice recognition is not available in this browser. Please type below.",
    notUnderstood: "We could not understand the audio. Try speaking again, or type below.",
    browserNoRecord: "This browser cannot record audio. Please type below.",
    micStartFailed: "The microphone could not start. Try again or type below.",
    recorderStartFailed: "The voice recorder could not start. Please type below.",
    recordingFailed: "Something went wrong while recording. Try again or type below.",
    recordingTooShort: "The recording was too short. Tap the mic and speak clearly, or type below.",
    uploadFailed: "Could not send the audio. Check your internet or type below.",
    stopFailed: "Could not stop the recording. Please try again.",
    recordingStartFailed: "Recording could not start. Try again or type below.",
    recognitionUnsupported: "Voice recognition is not available in this browser. Please type below.",
    recognitionStartFailed: "Voice recognition could not start. Please type below.",
    recognitionBusy: "Voice recognition is already running or could not start. Wait a moment and try again.",
  },
} as const;

function browserErrorMessage(code: string, lang: Lang): string {
  const e = VOICE_ERRORS[lang];
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return e.micDenied;
    case "no-speech":
      return e.noSpeech;
    case "audio-capture":
      return e.micMissing;
    case "network":
      return e.network;
    case "language-not-supported":
      return e.langUnsupported;
    default:
      return e.notUnderstood;
  }
}

/**
 * Voice capture with two honest paths:
 *  - Server STT (Sarvam) when configured: records up to 30s with MediaRecorder
 *    and uploads one clip to /api/ai/transcribe, with the page language.
 *  - Otherwise: the browser's own speech recognition in the page language
 *    (Chrome may process audio in its cloud; this is disclosed on the
 *    safety/privacy pages).
 */
export function useVoiceInput(options: {
  serverStt: boolean;
  /** When true, the clip is first sent to Dictate (cleaned text); Saaras is the fallback. */
  serverDictate?: boolean;
  onTranscript: (text: string) => void;
  lang?: Lang;
}) {
  const { serverStt, serverDictate = false, onTranscript, lang = "hi" } = options;
  const e = VOICE_ERRORS[lang];
  const [state, setState] = useState<VoiceState>("idle");
  const [seconds, setSeconds] = useState(0);
  const [error, setError] = useState("");
  const [liveText, setLiveText] = useState("");

  const onTranscriptRef = useRef(onTranscript);
  useEffect(() => {
    onTranscriptRef.current = onTranscript;
  }, [onTranscript]);

  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const startedAtRef = useRef(0);
  const stopFnRef = useRef<(() => void) | null>(null);
  const mountedRef = useRef(true);
  const [supported, setSupported] = useState(true);

  useEffect(() => {
    mountedRef.current = true;
    const hasBrowser = Boolean(getBrowserRecognition());
    const hasRecorder =
      typeof navigator !== "undefined" &&
      Boolean(navigator.mediaDevices?.getUserMedia) &&
      typeof MediaRecorder !== "undefined";
    setSupported(serverStt ? hasRecorder : hasBrowser);
    return () => {
      mountedRef.current = false;
      if (timerRef.current) clearInterval(timerRef.current);
      stopFnRef.current?.();
    };
  }, [serverStt]);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const startTimer = useCallback(() => {
    clearTimer();
    startedAtRef.current = Date.now();
    setSeconds(0);
    timerRef.current = setInterval(() => {
      const elapsed = (Date.now() - startedAtRef.current) / 1000;
      setSeconds(Math.min(MAX_RECORD_SECONDS, Math.floor(elapsed)));
      if (elapsed >= MAX_RECORD_SECONDS) {
        clearTimer();
        stopFnRef.current?.();
      }
    }, 250);
  }, [clearTimer]);

  const fail = useCallback((message: string) => {
    if (!mountedRef.current) return;
    clearTimer();
    setLiveText("");
    setError(message);
    setState("error");
    stopFnRef.current = null;
  }, [clearTimer]);

  const startServerRecording = useCallback(async () => {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      fail(e.browserNoRecord);
      return;
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (err) {
      const name = err instanceof DOMException ? err.name : "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        fail(e.micDenied);
      } else if (name === "NotFoundError") {
        fail(e.micMissingShort);
      } else {
        fail(e.micStartFailed);
      }
      return;
    }
    if (!mountedRef.current) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }

    let recorder: MediaRecorder;
    try {
      const mime = pickRecorderMime();
      recorder = mime ? new MediaRecorder(stream, { mimeType: mime }) : new MediaRecorder(stream);
    } catch {
      stream.getTracks().forEach((t) => t.stop());
      fail(e.recorderStartFailed);
      return;
    }

    const chunks: Blob[] = [];
    let stopped = false;

    recorder.ondataavailable = (event) => {
      if (event.data && event.data.size > 0) chunks.push(event.data);
    };

    recorder.onerror = () => {
      stream.getTracks().forEach((t) => t.stop());
      fail(e.recordingFailed);
    };

    recorder.onstop = async () => {
      stream.getTracks().forEach((t) => t.stop());
      clearTimer();
      if (!mountedRef.current) return;
      const rawType = (recorder.mimeType || "audio/webm").split(";")[0].trim().toLowerCase();
      const allowed = ["audio/webm", "audio/ogg", "audio/mp4", "audio/mpeg", "audio/wav"];
      const type = allowed.includes(rawType) ? rawType : "audio/webm";
      const blob = new Blob(chunks, { type });
      if (blob.size < 100) {
        fail(e.recordingTooShort);
        return;
      }
      setState("processing");
      try {
        const ext = type === "audio/mp4" ? "m4a" : type === "audio/ogg" ? "ogg" : "webm";
        const buildForm = () => {
          const form = new FormData();
          form.append("file", new File([blob], `voice.${ext}`, { type }));
          form.append("lang", lang);
          return form;
        };
        type TranscriptBody = { ok?: boolean; transcript?: string; error?: string } | null;

        let text = "";
        let canFallback = true;
        let lastThrew = false;

        // 1) Dictate v1 (cleaned voice notes, Haryana pension vocabulary).
        if (serverDictate) {
          try {
            const res = await fetch("/api/ai/dictate", {
              method: "POST",
              body: buildForm(),
              headers: { Accept: "application/json" },
            });
            const data = (await res.json().catch(() => null)) as TranscriptBody;
            if (!mountedRef.current) return;
            if (res.ok && typeof data?.transcript === "string" && data.transcript.trim()) {
              text = data.transcript.trim();
            } else if (res.status === 429 || res.status === 413 || res.status === 415) {
              // Rate-limited or rejected clip: do not double-send it to Saaras.
              canFallback = false;
            }
          } catch {
            // Network problem or Dictate unavailable — Saaras below gets a turn.
            lastThrew = true;
          }
        }

        // 2) Saaras v4 fallback (also the only server path when Dictate is off).
        if (!text && canFallback) {
          lastThrew = false;
          try {
            const res = await fetch("/api/ai/transcribe", {
              method: "POST",
              body: buildForm(),
              headers: { Accept: "application/json" },
            });
            const data = (await res.json().catch(() => null)) as TranscriptBody;
            if (!mountedRef.current) return;
            if (res.ok && typeof data?.transcript === "string" && data.transcript.trim()) {
              text = data.transcript.trim();
            }
          } catch {
            lastThrew = true;
          }
        }

        if (!mountedRef.current) return;
        if (text) {
          setSeconds(0);
          setState("idle");
          setError("");
          onTranscriptRef.current(text);
        } else if (lastThrew) {
          fail(e.uploadFailed);
        } else {
          // The server answers in Hindi; show a message in the page language.
          fail(e.notUnderstood);
        }
      } catch {
        fail(e.uploadFailed);
      }
    };

    stopFnRef.current = () => {
      if (stopped) return;
      stopped = true;
      clearTimer();
      if (mountedRef.current) setState("processing");
      try {
        if (recorder.state !== "inactive") recorder.stop();
      } catch {
        fail(e.stopFailed);
      }
    };

    try {
      recorder.start();
      setError("");
      setLiveText("");
      setState("recording");
      startTimer();
    } catch {
      stopFnRef.current = null;
      stream.getTracks().forEach((t) => t.stop());
      fail(e.recordingStartFailed);
    }
  }, [clearTimer, fail, startTimer, e, lang, serverDictate]);

  const startBrowserRecognition = useCallback(() => {
    const Ctor = getBrowserRecognition();
    if (!Ctor) {
      fail(e.recognitionUnsupported);
      return;
    }
    let rec: SpeechRecognitionLike;
    try {
      rec = new Ctor();
    } catch {
      fail(e.recognitionStartFailed);
      return;
    }
    rec.lang = lang === "en" ? "en-IN" : "hi-IN";
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    let finalText = "";
    let interimText = "";
    let failed = false;
    let settled = false;

    rec.onresult = (event) => {
      interimText = "";
      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const text = result[0]?.transcript ?? "";
        if (result.isFinal) finalText += text;
        else interimText += text;
      }
      if (mountedRef.current) setLiveText(`${finalText}${interimText}`.trim());
    };

    rec.onerror = (event) => {
      if (event.error === "aborted" && settled) return;
      failed = true;
      fail(browserErrorMessage(event.error, lang));
    };

    rec.onend = () => {
      clearTimer();
      if (failed || !mountedRef.current) return;
      const text = `${finalText}${interimText}`.trim();
      setLiveText("");
      if (text) {
        setSeconds(0);
        setState("idle");
        setError("");
        onTranscriptRef.current(text);
      } else {
        fail(e.noSpeech);
      }
    };

    stopFnRef.current = () => {
      if (settled) return;
      settled = true;
      clearTimer();
      try {
        rec.stop();
      } catch {
        // Recognition already ended.
      }
    };

    try {
      rec.start();
      setError("");
      setLiveText("");
      setState("recording");
      startTimer();
    } catch {
      stopFnRef.current = null;
      fail(e.recognitionBusy);
    }
  }, [clearTimer, fail, startTimer, e, lang]);

  const start = useCallback(() => {
    if (state === "recording" || state === "processing") return;
    setError("");
    if (serverStt) void startServerRecording();
    else startBrowserRecognition();
  }, [serverStt, startBrowserRecognition, startServerRecording, state]);

  const stop = useCallback(() => {
    stopFnRef.current?.();
  }, []);

  const resetError = useCallback(() => {
    setError("");
    setState("idle");
  }, []);

  const remaining = Math.max(0, MAX_RECORD_SECONDS - seconds);

  return { state, seconds, remaining, error, liveText, supported, start, stop, resetError };
}
