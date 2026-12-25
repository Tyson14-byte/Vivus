"use client";

import { useEffect, useRef } from "react";
import animationData from "./voice-pulse.json";

/**
 * Voice waveform animation (Lottie, bundled locally — no CDN request).
 * The light player is imported on the client after mount and only loops while
 * the card is on screen. With reduced motion it renders a still mid-frame.
 */
export function VoiceLottie({ className = "" }: { className?: string }) {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    let cancelled = false;
    let anim: import("lottie-web").AnimationItem | undefined;
    let visible = true;
    let reduceMotion = false;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        if (!entry) return;
        visible = entry.isIntersecting;
        if (!anim || reduceMotion) return;
        if (visible) anim.play();
        else anim.pause();
      },
      { threshold: 0.05 },
    );
    observer.observe(host);

    void import("lottie-web/build/player/lottie_light")
      .then(({ default: lottie }) => {
        if (cancelled) return;
        reduceMotion = window.matchMedia(
          "(prefers-reduced-motion: reduce)",
        ).matches;
        anim = lottie.loadAnimation({
          container: host,
          renderer: "svg",
          loop: true,
          autoplay: false,
          animationData,
          rendererSettings: { preserveAspectRatio: "xMidYMid meet" },
        });
        if (reduceMotion) {
          anim.goToAndStop(anim.totalFrames / 2, true);
        } else if (visible) {
          anim.play();
        }
      })
      .catch(() => {
        /* Decorative only — the demo card works without it. */
      });

    return () => {
      cancelled = true;
      observer.disconnect();
      anim?.destroy();
    };
  }, []);

  return (
    <div
      ref={hostRef}
      className={className}
      data-voice-lottie
      aria-hidden="true"
    />
  );
}
