"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ArrowRight, Compass, Home, LifeBuoy, Phone } from "lucide-react";
import { HELPLINES } from "@/lib/site";
import { langFromPathname, localePath } from "@/lib/i18n";
import { usePagePathname } from "./PagePathname";

const COPY = {
  hi: {
    eyebrow: "रास्ता भटक गया",
    title: "यह पेज यहाँ नहीं है।",
    body: "हो सकता है लिंक पुराना हो या पता लिखने में कोई अक्षर छूट गया हो। चिंता नहीं — आपका केस इससे नहीं बिगड़ता। नीचे से सही जगह चुन लीजिए।",
    home: "होम पेज पर जाइए",
    start: "केस शुरू कीजिए",
    how: "कैसे काम करता है",
    safety: "सुरक्षा और भरोसा",
    help: "मदद और संपर्क",
    helpline: "हेल्पलाइन:",
  },
  en: {
    eyebrow: "You have lost your way",
    title: "This page is not here.",
    body: "The link may be old, or a letter may be missing from the address. Do not worry — your case is not affected. Pick the right place below.",
    home: "Go to the home page",
    start: "Start your case",
    how: "How it works",
    safety: "Safety & trust",
    help: "Help & contact",
    helpline: "Helpline:",
  },
} as const;

/** Body of the 404 page. Header and footer come from the server shell. */
export function NotFoundContent() {
  const lang = langFromPathname(usePagePathname());
  const t = COPY[lang];

  // The global 404 metadata is Hindi-only (the server does not know the
  // requested URL). Once the path resolves to /en/..., keep the tab title in
  // step with the English body. Deferred to the next frame so it lands after
  // React commits the server title.
  useEffect(() => {
    if (lang !== "en") return;
    const id = window.requestAnimationFrame(() => {
      document.title = "Page not found (404) | Vivus";
    });
    return () => window.cancelAnimationFrame(id);
  }, [lang]);

  return (
    <section className="notfound" lang={lang}>
      <div className="container notfound-inner">
        <p className="notfound-code" aria-hidden="true">
          404
        </p>
        <span className="eyebrow">
          <Compass size={17} aria-hidden="true" />
          {t.eyebrow}
        </span>
        <h1>{t.title}</h1>
        <p>{t.body}</p>
        <div className="notfound-actions">
          <Link href={localePath(lang, "/")} className="btn btn-primary btn-lg">
            <Home size={20} aria-hidden="true" />
            {t.home}
          </Link>
          <Link href={localePath(lang, "/case")} className="btn btn-secondary btn-lg">
            {t.start}
            <ArrowRight size={20} aria-hidden="true" />
          </Link>
        </div>
        <div className="notfound-links">
          <Link href={localePath(lang, "/kaise-kam-karta-hai")}>{t.how}</Link>
          <Link href={localePath(lang, "/suraksha")}>{t.safety}</Link>
          <Link href={localePath(lang, "/madad")}>
            <LifeBuoy
              size={17}
              aria-hidden="true"
              style={{ display: "inline", verticalAlign: "-3px", marginRight: 4 }}
            />
            {t.help}
          </Link>
          <a href={`tel:${HELPLINES[0].tel}`}>
            <Phone
              size={17}
              aria-hidden="true"
              style={{ display: "inline", verticalAlign: "-3px", marginRight: 4 }}
            />
            {t.helpline} {HELPLINES[0].number}
          </a>
        </div>
      </div>
    </section>
  );
}
