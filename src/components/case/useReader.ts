"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";

const READER_ERRORS = {
  hi: {
    audioPlay: "आवाज़ नहीं चल पाई। पढ़कर पुष्टि कीजिए।",
    unsupported: "इस ब्राउज़र में सुनाने की सुविधा नहीं है। कृपया पत्र पढ़कर पुष्टि कीजिए।",
    speakFailed: "आवाज़ नहीं चल पाई। कृपया पत्र पढ़कर पुष्टि कीजिए।",
  },
  en: {
    audioPlay: "The voice could not play. Please read the letter and confirm.",
    unsupported: "This browser cannot read aloud. Please read the letter and confirm.",
    speakFailed: "The voice could not play. Please read the letter and confirm.",
  },
} as const;

export interface ReaderState {
  reading: boolean;
  mode: "server" | "browser" | null;
  error: string;
}

/**
 * Reads text aloud. Uses the server TTS route when Sarvam is configured,
 * otherwise falls back to the browser's built-in voice in the page language.
 * No audio is ever stored; playback is local to this tab.
 */
export function useReader(serverTts: boolean, lang: Lang = "hi") {
  const e = READER_ERRORS[lang];
  const [state, setState] = useState<ReaderState>({
    reading: false,
    mode: null,
    error: "",
  });
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const urlRef = useRef<string | null>(null);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const runRef = useRef(0);

  const stop = useCallback(() => {
    runRef.current += 1;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current = null;
    }
    if (urlRef.current) {
      URL.revokeObjectURL(urlRef.current);
      urlRef.current = null;
    }
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    utteranceRef.current = null;
    setState((prev) => (prev.reading ? { reading: false, mode: null, error: "" } : prev));
  }, []);

  useEffect(() => {
    return () => {
      runRef.current += 1;
      audioRef.current?.pause();
      if (urlRef.current) URL.revokeObjectURL(urlRef.current);
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const speak = useCallback(
    async (text: string) => {
      const clean = text.trim();
      if (!clean) return;
      stop();
      const run = ++runRef.current;

      if (serverTts && clean.length <= 2500) {
        try {
          const res = await fetch("/api/ai/speak", {
            method: "POST",
            headers: { "Content-Type": "application/json", Accept: "audio/wav" },
            body: JSON.stringify({ text: clean, lang }),
          });
          if (run !== runRef.current) return;
          if (res.ok) {
            const blob = await res.blob();
            if (run !== runRef.current) return;
            const url = URL.createObjectURL(blob);
            urlRef.current = url;
            const audio = new Audio(url);
            audioRef.current = audio;
            audio.onended = () => {
              if (run !== runRef.current) return;
              if (urlRef.current === url) {
                URL.revokeObjectURL(url);
                urlRef.current = null;
              }
              audioRef.current = null;
              setState({ reading: false, mode: null, error: "" });
            };
            audio.onerror = () => {
              if (run !== runRef.current) return;
              setState({ reading: false, mode: null, error: e.audioPlay });
            };
            setState({ reading: true, mode: "server", error: "" });
            await audio.play();
            return;
          }
        } catch {
          // Fall through to the browser voice below.
        }
        if (run !== runRef.current) return;
      }

      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setState({
          reading: false,
          mode: null,
          error: e.unsupported,
        });
        return;
      }

      try {
        const utterance = new SpeechSynthesisUtterance(clean);
        const speechLang = lang === "en" ? "en-IN" : "hi-IN";
        utterance.lang = speechLang;
        utterance.rate = 0.92;
        const voices = window.speechSynthesis.getVoices();
        const prefix = lang === "en" ? "en" : "hi";
        const preferredVoice = voices.find((v) => v.lang?.toLowerCase().startsWith(prefix));
        if (preferredVoice) utterance.voice = preferredVoice;
        utterance.onend = () => {
          if (run !== runRef.current) return;
          utteranceRef.current = null;
          setState({ reading: false, mode: null, error: "" });
        };
        utterance.onerror = () => {
          if (run !== runRef.current) return;
          utteranceRef.current = null;
          setState({ reading: false, mode: null, error: "" });
        };
        utteranceRef.current = utterance;
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(utterance);
        setState({ reading: true, mode: "browser", error: "" });
      } catch {
        setState({
          reading: false,
          mode: null,
          error: e.speakFailed,
        });
      }
    },
    [serverTts, stop, e, lang],
  );

  return { ...state, speak, stop };
}
