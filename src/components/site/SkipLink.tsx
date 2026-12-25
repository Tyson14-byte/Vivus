"use client";

import { usePathname } from "next/navigation";
import { langFromPathname } from "@/lib/i18n";

/** First focusable element on every page: jumps straight to the main content. */
export function SkipLink() {
  const pathname = usePathname() || "/";
  const lang = langFromPathname(pathname);
  return (
    <a href="#main-content" className="skip-link">
      {lang === "en" ? "Skip to main content" : "सीधे मुख्य जानकारी पर जाइए"}
    </a>
  );
}
