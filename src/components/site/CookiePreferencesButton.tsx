"use client";

import { usePathname } from "next/navigation";
import { COOKIE_OPEN_EVENT } from "./CookieNotice";
import { langFromPathname } from "@/lib/i18n";

/** Footer control to re-open the cookie notice and change the analytics choice. */
export function CookiePreferencesButton() {
  const pathname = usePathname() || "/";
  const lang = langFromPathname(pathname);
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
