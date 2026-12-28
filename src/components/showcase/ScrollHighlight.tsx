"use client";

import { Sparkles } from "lucide-react";
import { useEffect, useRef } from "react";

type ScrollHighlightProps = {
  eyebrow: string;
  sentences: string[];
  footnote?: string;
  paperLang?: "hi" | "en";
};

/**
 * Scroll-linked word highlight (GSAP ScrollTrigger).
 * The statement is fully legible in HTML (no JS, reduced motion). On desktop
 * and mobile browsers with motion enabled, GSAP dims the words and brings
 * them back to full ink one by one as the section scrolls through the view.
 */
export function ScrollHighlight({
  eyebrow,
  sentences,
  footnote,
  paperLang = "hi",
}: ScrollHighlightProps) {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let cancelled = false;
    let context: { revert: () => void } | undefined;

    void Promise.all([import("gsap"), import("gsap/ScrollTrigger")])
      .then(([gsapModule, triggerModule]) => {
        if (cancelled) return;
        const gsap = gsapModule.gsap;
        const ScrollTrigger = triggerModule.ScrollTrigger;
        gsap.registerPlugin(ScrollTrigger);

        context = gsap.context(() => {
          const words = gsap.utils.toArray<HTMLElement>("[data-sh-word]");
          if (words.length === 0) return;
          // Dim every word up front so nothing flashes dark before its turn,
          // then bring each word to full ink in order as the section scrolls.
          // The resting dim state stays at 65 % ink (≈4.9:1 on paper) so the
          // text keeps passing WCAG contrast checks even before it lights up.
          // `gsap.context` reverts the set() call on cleanup.
          gsap.set(words, { color: "rgba(20, 33, 61, 0.65)", filter: "blur(1.5px)" });
          gsap.to(words, {
            color: "rgba(20, 33, 61, 1)",
            filter: "blur(0px)",
            ease: "none",
            duration: 0.5,
            stagger: 0.085,
            scrollTrigger: {
              trigger: root,
              start: "top 78%",
              end: "bottom 72%",
              scrub: 0.6,
              invalidateOnRefresh: true,
            },
          });
        }, root);

        root.dataset.scrollHighlight = "ready";

        // Fonts settling can shift the trigger positions by a few pixels.
        document.fonts?.ready.then(() => {
          if (!cancelled) ScrollTrigger.refresh();
        });
      })
      .catch(() => {
        /* Keep the statement at full contrast if the animation chunk fails. */
      });

    return () => {
      cancelled = true;
      context?.revert();
      delete root.dataset.scrollHighlight;
    };
  }, []);

  return (
    <section
      ref={rootRef}
      aria-labelledby="scroll-highlight-eyebrow"
      className="relative overflow-hidden border-y border-line bg-paper py-[clamp(4.25rem,3rem+6vw,7.25rem)]"
      data-scroll-highlight-section
      lang={paperLang}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-20 -right-24 size-[26rem] rounded-full bg-marigold/15 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-20 size-[22rem] rounded-full bg-teal/10 blur-3xl"
      />

      <div className="relative mx-auto w-full max-w-[1240px] px-5 md:px-8">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
          <span
            id="scroll-highlight-eyebrow"
            className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3.5 py-1 text-[0.92rem] font-bold text-teal-deep"
          >
            <Sparkles size={15} aria-hidden="true" />
            {eyebrow}
          </span>
          <span className="text-[0.92rem] font-semibold text-muted">
            {paperLang === "en"
              ? "Scroll — the statement opens up word by word"
              : "स्क्रॉल कीजिए — बात एक-एक शब्द करके खुलती है"}
          </span>
        </div>

        <p className="mt-8 max-w-[60rem] font-hindi text-[clamp(1.5rem,1.02rem+2.45vw,2.8rem)] leading-[1.46] tracking-[-0.005em] text-ink">
          {sentences.map((sentence) => (
            <span key={sentence} className="flex flex-wrap gap-x-[0.27em]">
              {sentence.split(" ").map((word, index) => (
                <span
                  key={`${word}-${index}`}
                  data-sh-word
                  className="inline-block"
                >
                  {word}
                </span>
              ))}
            </span>
          ))}
        </p>

        {footnote ? (
          <p className="mt-8 flex items-start gap-2.5 text-[1rem] leading-[1.6] font-semibold text-ink-2">
            <span
              aria-hidden="true"
              className="mt-2 inline-block size-2 shrink-0 rounded-full bg-marigold"
            />
            {footnote}
          </p>
        ) : null}
      </div>
    </section>
  );
}
