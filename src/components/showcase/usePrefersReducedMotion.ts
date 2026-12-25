"use client";

import { useEffect, useState } from "react";

/**
 * Tracks `prefers-reduced-motion: reduce`.
 *
 * Always returns `false` on the server and during hydration so the first
 * client render matches the server HTML, then updates right after mount (and
 * on live preference changes). That lets components start from a reduced-
 * motion-safe default without React hydration mismatches, and makes animation
 * code deterministic under Playwright's `reducedMotion` emulation.
 */
export function usePrefersReducedMotion(): boolean {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setReduce(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);

  return reduce;
}
