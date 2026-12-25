"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";

type BlurRevealProps = {
  children: ReactNode;
  className?: string;
  /** Seconds to wait before the reveal starts. */
  delay?: number;
  /** Pixels to rise while coming into focus. */
  y?: number;
  /** Fraction of the element that must be visible before revealing. */
  amount?: number;
  /** For purely decorative illustrations. */
  ariaHidden?: boolean;
};

/**
 * Blur-and-fade reveal on first view (Motion).
 * Server HTML starts blurred (with a <noscript> fallback in the root layout),
 * then clears as the element scrolls into view. Visitors who prefer reduced
 * motion get a plain wrapper with no filter or transform at all.
 */
export function BlurReveal({
  children,
  className,
  delay = 0,
  y = 18,
  amount = 0.2,
  ariaHidden,
}: BlurRevealProps) {
  const reduce = usePrefersReducedMotion();

  if (reduce) {
    return (
      <div
        className={className}
        aria-hidden={ariaHidden || undefined}
        data-reveal="static"
      >
        {children}
      </div>
    );
  }

  return (
    <motion.div
      className={className}
      aria-hidden={ariaHidden || undefined}
      data-reveal="motion"
      initial={{ opacity: 0, filter: "blur(14px)", y }}
      whileInView={{ opacity: 1, filter: "blur(0px)", y: 0 }}
      viewport={{ once: true, amount }}
      transition={{ duration: 0.75, delay, ease: [0.2, 0.7, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}
