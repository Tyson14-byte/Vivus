"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

type BlurSwapProps = {
  phrases: string[];
  /** Time each phrase stays on screen before blurring into the next one. */
  intervalMs?: number;
  className?: string;
};

/**
 * Text swap with blur (Motion). All phrases share one grid cell so the
 * surrounding layout never jumps. The first phrase is exposed to assistive
 * tech; the rotating copy is decorative. With reduced motion the first phrase
 * simply stays put.
 */
export function BlurSwap({
  phrases,
  intervalMs = 3200,
  className = "",
}: BlurSwapProps) {
  const reduce = usePrefersReducedMotion();
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (reduce || phrases.length < 2) return;
    const id = window.setInterval(() => {
      setIndex((current) => (current + 1) % phrases.length);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs, phrases.length, reduce]);

  const active = reduce ? 0 : index % phrases.length;

  return (
    <span className={className} data-blur-swap data-index={active}>
      <span className="sr-only">{phrases[0]}</span>
      <span className="grid" aria-hidden="true">
        <AnimatePresence initial={false}>
          <motion.span
            key={active}
            className="col-start-1 row-start-1 block"
            initial={
              reduce ? false : { opacity: 0, filter: "blur(10px)", y: 10 }
            }
            animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
            exit={
              reduce
                ? undefined
                : { opacity: 0, filter: "blur(10px)", y: -10 }
            }
            transition={{ duration: 0.5, ease: [0.2, 0.7, 0.2, 1] }}
          >
            {phrases[active]}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}
