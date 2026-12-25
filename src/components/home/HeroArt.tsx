import { CalendarDays, Check, FolderOpen, PhoneCall } from "lucide-react";
import type { Lang } from "@/lib/i18n";

const COPY = {
  hi: {
    label:
      "एक पेंशन फ़ाइल का नमूना: काग़ज़ में स्थिति 'मृत' लिखी है, उस पर मारिगोल्ड मुहर 'जीवित' है, धड़कन की लकीर दौड़ रही है और अगले कदम का कार्ड कहता है — 7 दिन बाद फ़ोन कीजिए।",
    caseTab: "पेंशन केस",
    cardHead: "परिवार पहचान पत्र",
    sample: "नमूना",
    name: "राम कुमार",
    meta: "पिता: हरि सिंह · उम्र 68 · हिसार",
    status: "सदस्य की स्थिति",
    dead: "मृत",
    alive: "जीवित",
    stampSub: "सही रिकॉर्ड",
    diffTitle: "फ़र्क़ मिला",
    diffSub: "काग़ज़: मृत · आप: जीवित",
    nextSmall: "अगला कदम",
    nextStrong: "7 दिन बाद फ़ोन",
  },
  en: {
    label:
      "A sample pension file: the paper says the status is ‘deceased’, a marigold stamp on it reads ‘alive’, a heartbeat line runs across, and the next-step card says — call after 7 days.",
    caseTab: "Pension case",
    cardHead: "Family ID card",
    sample: "Sample",
    name: "Ram Kumar",
    meta: "Father: Hari Singh · Age 68 · Hisar",
    status: "Member status",
    dead: "Deceased",
    alive: "Alive",
    stampSub: "Correct record",
    diffTitle: "Mismatch found",
    diffSub: "Paper: deceased · You: alive",
    nextSmall: "Next step",
    nextStrong: "Call after 7 days",
  },
} as const;

/**
 * Hero illustration built from real HTML/SVG (no raster image): a paper case
 * file with an "alive" stamp, a pulse line and the next-step reminder card.
 * It is decorative-plus-storytelling, so it carries one descriptive label.
 */
export function HeroArt({ lang = "hi" }: { lang?: Lang }) {
  const t = COPY[lang];
  return (
    <div className="hero-art" role="img" aria-label={t.label} lang={lang}>
      <div className="hero-art-glow" aria-hidden="true" />
      <div className="hero-folder" aria-hidden="true">
        <div className="hero-folder-tab">
          <FolderOpen size={18} />
          <span>{t.caseTab}</span>
          <span className="hero-folder-id">VV-2026-014</span>
        </div>

        <div className="hero-paper">
          <div className="hero-paper-head">
            <span>{t.cardHead}</span>
            <span className="hero-paper-tag">{t.sample}</span>
          </div>
          <div className="hero-paper-name">{t.name}</div>
          <div className="hero-paper-meta">{t.meta}</div>
          <div className="hero-paper-status">
            <span>{t.status}</span>
            <strong>{t.dead}</strong>
            <span className="hero-paper-strike" />
          </div>
          <div className="hero-paper-lines">
            <span />
            <span />
            <span />
          </div>
        </div>

        <div className="hero-stamp">
          <span className="hero-stamp-main">{t.alive}</span>
          <span className="hero-stamp-sub">{t.stampSub}</span>
        </div>

        <svg className="hero-pulse" viewBox="0 0 520 80" fill="none" aria-hidden="true">
          <path
            className="hero-pulse-line"
            d="M8 46H132L162 46L184 16L214 68L240 34L258 46H356L376 46L394 30L412 58L428 42L442 46H512"
            stroke="var(--teal-deep)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>

        <div className="hero-note hero-float hero-float--a">
          <span className="hero-note-icon">
            <Check size={18} strokeWidth={3} />
          </span>
          <span>
            <strong>{t.diffTitle}</strong>
            <small>{t.diffSub}</small>
          </span>
        </div>

        <div className="hero-next hero-float hero-float--b">
          <span className="hero-next-icon">
            <CalendarDays size={22} />
          </span>
          <span>
            <small>{t.nextSmall}</small>
            <strong>{t.nextStrong}</strong>
          </span>
          <PhoneCall size={18} className="hero-next-phone" />
        </div>
      </div>
    </div>
  );
}
