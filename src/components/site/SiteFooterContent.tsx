"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Mail, Phone } from "lucide-react";
import { Brand } from "./Brand";
import { CookiePreferencesButton } from "./CookiePreferencesButton";
import {
  EMERGENCY_NUMBER,
  HELPLINES,
  LAST_REVIEWED,
  LAST_REVIEWED_EN,
  SUPPORT_EMAIL,
} from "@/lib/site";
import { langFromPathname, localePath } from "@/lib/i18n";

const SITE_LINKS = [
  { href: "/", hi: "होम", en: "Home" },
  { href: "/kaise-kam-karta-hai", hi: "कैसे काम करता है", en: "How it works" },
  { href: "/suraksha", hi: "सुरक्षा और भरोसा", en: "Safety & trust" },
  { href: "/case", hi: "केस शुरू कीजिए", en: "Start your case" },
  { href: "/madad", hi: "मदद और संपर्क", en: "Help & contact" },
];

const TRUST_LINKS = [
  { href: "/privacy", hi: "प्राइवेसी नीति", en: "Privacy policy" },
  { href: "/privacy#cookies", hi: "कुकी सूचना", en: "Cookie notice" },
  { href: "/privacy#rights", hi: "आपके डेटा के अधिकार", en: "Your data rights" },
  { href: "/madad#contact", hi: "शिकायत या सुझाव भेजिए", en: "Send a complaint or suggestion" },
];

const HELPLINES_EN = [
  {
    ...HELPLINES[0],
    label: "Haryana Social Welfare Helpline",
    note: "From a public government source. Please confirm timings and service on the call.",
  },
  {
    ...HELPLINES[1],
    label: "Toll-free Helpline",
    note: "From a public government source. Confirm before visiting an office.",
  },
];

const COPY = {
  hi: {
    homeAria: "होम",
    tagline: "रीकॉर्ड गलत हो सकता है। आप नहीं।",
    blurb:
      "पेंशन रिकॉर्ड सुधारने की तैयारी, काग़ज़ों की याद और पेंशन बहाल होने तक का हिसाब — आसान हिंदी में, आपके अपने फ़ोन पर।",
    siteAria: "फ़ुटर साइट लिंक",
    siteHeading: "साइट",
    trustAria: "भरोसा और अधिकार लिंक",
    trustHeading: "भरोसा और अधिकार",
    numbersHeading: "ज़रूरी नंबर",
    emergencyLabel: EMERGENCY_NUMBER.label,
    emergencyNote: EMERGENCY_NUMBER.note,
    note: "सरकारी हेल्पलाइन के नंबर सार्वजनिक स्रोत से हैं। समय और सेवा की पुष्टि फ़ोन पर कर लें।",
    important: "ज़रूरी बात:",
    disclaimer:
      " Vivus एक स्वतंत्र सहायता टूल है। यह हरियाणा सरकार, समाज कल्याण विभाग या किसी सरकारी पोर्टल से जुड़ा नहीं है और कोई सरकारी फ़ॉर्म नहीं बनाता। पेंशन या रिकॉर्ड पर फ़ैसला संबंधित कार्यालय का होता है। काग़ज़, शुल्क, अधिकारी या समय-सीमा की पुष्टि कार्यालय या आधिकारिक हेल्पलाइन से ही करें। Vivus किसी नतीजे की गारंटी नहीं देता और कानूनी सलाह नहीं है।",
    rights: "सभी अधिकार सुरक्षित।",
    reviewed: "सामग्री की आख़िरी समीक्षा:",
  },
  en: {
    homeAria: "Home",
    tagline: "The record can be wrong. You are not.",
    blurb:
      "Prepare to correct your pension record, keep track of papers and follow up until the pension restarts — in simple English, on your own phone.",
    siteAria: "Footer site links",
    siteHeading: "Site",
    trustAria: "Trust and rights links",
    trustHeading: "Trust & rights",
    numbersHeading: "Key numbers",
    emergencyLabel: "Emergency help",
    emergencyNote: "Only for immediate danger or emergencies.",
    note: "Government helpline numbers are from public sources. Please confirm timings and service on the call.",
    important: "Important:",
    disclaimer:
      " Vivus is an independent help tool. It is not affiliated with the Government of Haryana, the Social Welfare Department or any government portal, and it does not create any official form. Decisions about your pension or record rest with the concerned office. Confirm papers, fees, officers and deadlines only with the office or an official helpline. Vivus does not guarantee any outcome and is not legal advice.",
    rights: "All rights reserved.",
    reviewed: "Content last reviewed:",
  },
} as const;

export function SiteFooterContent({ year }: { year: number }) {
  const pathname = usePathname() || "/";
  const lang = langFromPathname(pathname);
  const copy = COPY[lang];
  const helplines = lang === "en" ? HELPLINES_EN : HELPLINES;

  return (
    <footer className="site-footer" lang={lang}>
      <div className="container">
        <div className="footer-top">
          <div className="footer-brand">
            <Brand href={localePath(lang, "/")} />
            <p className="footer-tagline">{copy.tagline}</p>
            <p className="footer-blurb">{copy.blurb}</p>
            {SUPPORT_EMAIL ? (
              <a className="footer-email" href={`mailto:${SUPPORT_EMAIL}`}>
                <Mail size={19} aria-hidden="true" />
                {SUPPORT_EMAIL}
              </a>
            ) : null}
          </div>

          <nav className="footer-col" aria-label={copy.siteAria}>
            <h2 className="footer-heading">{copy.siteHeading}</h2>
            <ul>
              {SITE_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={localePath(lang, link.href)}>{link[lang]}</Link>
                </li>
              ))}
            </ul>
          </nav>

          <nav className="footer-col" aria-label={copy.trustAria}>
            <h2 className="footer-heading">{copy.trustHeading}</h2>
            <ul>
              {TRUST_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={localePath(lang, link.href)}>{link[lang]}</Link>
                </li>
              ))}
              <li>
                <CookiePreferencesButton />
              </li>
            </ul>
          </nav>

          <div className="footer-col footer-help">
            <h2 className="footer-heading">{copy.numbersHeading}</h2>
            <ul className="footer-helplines">
              {helplines.map((h) => (
                <li key={h.tel}>
                  <span className="footer-helpline-label">{h.label}</span>
                  <a href={`tel:${h.tel}`} className="footer-phone">
                    <Phone size={18} aria-hidden="true" />
                    {h.number}
                  </a>
                </li>
              ))}
              <li>
                <span className="footer-helpline-label">{copy.emergencyLabel}</span>
                <a href={`tel:${EMERGENCY_NUMBER.tel}`} className="footer-phone">
                  <Phone size={18} aria-hidden="true" />
                  {EMERGENCY_NUMBER.number}
                </a>
              </li>
            </ul>
            <p className="footer-note">{copy.note}</p>
          </div>
        </div>

        <div className="footer-disclaimer">
          <p>
            <strong>{copy.important}</strong>
            {copy.disclaimer}
          </p>
        </div>

        <div className="footer-bottom">
          <p>
            © {year} Vivus. {copy.rights}
          </p>
          <p>
            {copy.reviewed} {lang === "en" ? LAST_REVIEWED_EN : LAST_REVIEWED}
          </p>
        </div>
      </div>
    </footer>
  );
}
