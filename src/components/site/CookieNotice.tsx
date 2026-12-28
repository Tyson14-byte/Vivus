"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Cookie } from "lucide-react";
import { GA_ID } from "@/lib/site";
import { langFromPathname, localePath } from "@/lib/i18n";
import { usePagePathname } from "./PagePathname";

const STORAGE_KEY = "vivus.cookieConsent.v1";

export const COOKIE_OPEN_EVENT = "vivus:cookie-open";

const COPY = {
  hi: {
    regionAria: "कुकी सूचना",
    title: "कुकी और आपकी पसंद",
    lead: "Vivus में आपका केस आपके फ़ोन में ही रहता है।",
    withGa: "Google Analytics सिर्फ़ आपकी अनुमति से चालू होगा; बिना अनुमति वह नहीं लोड होता।",
    noGa: "अभी हम केवल ज़रूरी स्टोरेज इस्तेमाल करते हैं — कोई विज्ञापन या ट्रैकिंग कुकी नहीं।",
    read: "कुकी सूचना पढ़िए",
    essential: "सिर्फ़ ज़रूरी",
    accept: "एनालिटिक्स की अनुमति",
    gotIt: "समझ गया",
  },
  en: {
    regionAria: "Cookie notice",
    title: "Cookies and your choice",
    lead: "In Vivus, your case stays on your phone.",
    withGa:
      "Google Analytics will load only if you allow it; without your permission it is not loaded at all.",
    noGa: "Right now we use only essential storage — no advertising or tracking cookies.",
    read: "Read the cookie notice",
    essential: "Essential only",
    accept: "Allow analytics",
    gotIt: "Got it",
  },
} as const;

export function CookieNotice() {
  const pathname = usePagePathname();
  const [visible, setVisible] = useState(false);
  const analyticsAvailable = Boolean(GA_ID);
  const isAdmin = pathname.startsWith("/admin");
  const lang = langFromPathname(pathname);
  const copy = COPY[lang];

  useEffect(() => {
    if (isAdmin) return;
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (saved !== "essential" && saved !== "accepted") setVisible(true);
    } catch {
      setVisible(true);
    }
  }, [isAdmin]);

  useEffect(() => {
    const open = () => setVisible(true);
    window.addEventListener(COOKIE_OPEN_EVENT, open);
    return () => window.removeEventListener(COOKIE_OPEN_EVENT, open);
  }, []);

  function choose(choice: "essential" | "accepted") {
    try {
      window.localStorage.setItem(STORAGE_KEY, choice);
    } catch {
      // The choice still applies to this page view.
    }
    window.dispatchEvent(
      new CustomEvent("vivus:consent", { detail: { analytics: choice === "accepted" } }),
    );
    setVisible(false);
  }

  if (isAdmin || !visible) return null;

  return (
    <aside className="cookie-notice" aria-label={copy.regionAria} role="region" lang={lang}>
      <div className="cookie-icon" aria-hidden="true">
        <Cookie size={22} />
      </div>
      <div className="cookie-copy">
        <p className="cookie-title">{copy.title}</p>
        <p>
          {copy.lead} {analyticsAvailable ? copy.withGa : copy.noGa}{" "}
          <Link href={localePath(lang, "/privacy") + "#cookies"}>{copy.read}</Link>
        </p>
      </div>
      <div className="cookie-actions">
        {analyticsAvailable ? (
          <>
            <button
              type="button"
              className="btn btn-quiet btn-xs"
              onClick={() => choose("essential")}
            >
              {copy.essential}
            </button>
            <button
              type="button"
              className="btn btn-primary btn-xs"
              onClick={() => choose("accepted")}
            >
              {copy.accept}
            </button>
          </>
        ) : (
          <button
            type="button"
            className="btn btn-primary btn-xs"
            onClick={() => choose("essential")}
          >
            {copy.gotIt}
          </button>
        )}
      </div>
    </aside>
  );
}
