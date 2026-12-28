"use client";

import { COOKIE_OPEN_EVENT } from "./CookieNotice";
import { langFromPathname } from "@/lib/i18n";
import { usePagePathname } from "./PagePathname";

/** Footer control to re-open the cookie notice and change the analytics choice. */
export function CookiePreferencesButton() {
  const lang = langFromPathname(usePagePathname());
  return (
    <button
      type="button"
      className="footer-link-btn"
      onClick={() => window.dispatchEvent(new Event(COOKIE_OPEN_EVENT))}
    >
      {lang === "en" ? "Cookie preferences" : "कुकी पसंद बदलिए"}
    </button>
  );
}
