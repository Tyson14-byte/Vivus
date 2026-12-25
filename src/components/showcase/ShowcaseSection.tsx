import { Sparkles } from "lucide-react";
import { FeatureCarousel } from "./FeatureCarousel";
import { LiveDemoCards } from "./LiveDemoCards";
import type { Lang } from "@/lib/i18n";

const COPY: Record<
  Lang,
  {
    eyebrow: string;
    title: string;
    lead: string;
    demosTitle: string;
    demosLead: string;
    badge: string;
  }
> = {
  hi: {
    eyebrow: "अंदर की झलक",
    title: "देखिए, Vivus अंदर से कैसा है।",
    lead: "छोटी-छोटी चीज़ें जो पूरा फ़र्क़ डालती हैं। कार्डों को दाईं-बाईं खिसकाइए, और नीचे चलते हुए नमूने देखिए कि हर कदम पर नियंत्रण आपके पास कैसे रहता है।",
    demosTitle: "चलता हुआ देखिए — तीन छोटे नमूने",
    demosLead:
      "नीचे दिए कार्ड अपने आप घूमते रहते हैं। ये सिर्फ़ नमूना डेटा हैं — असली केस में हर जानकारी आपकी होती है।",
    badge: "सिर्फ़ नमूना डेटा · कोई असली केस नहीं",
  },
  en: {
    eyebrow: "A look inside",
    title: "See what Vivus looks like from the inside.",
    lead: "Small things that make the whole difference. Slide the cards left and right, and watch the short demos below to see how you stay in control at every step.",
    demosTitle: "Watch them run — three short demos",
    demosLead:
      "The cards below loop on their own. They use sample data only — in a real case, every detail is yours.",
    badge: "Sample data only · no real case",
  },
};

/**
 * “Under the hood” section: sideways-sliding feature cards followed by three
 * small looping UI demos. Styled with Tailwind utilities (see globals.css).
 */
export function ShowcaseSection({ lang = "hi" }: { lang?: Lang }) {
  const copy = COPY[lang];
  return (
    <section
      id="jhalak"
      aria-labelledby="showcase-title"
      className="relative overflow-hidden bg-paper py-[clamp(3.5rem,2.5rem+4vw,6rem)]"
      lang={lang}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-24 -left-32 size-[22rem] rounded-full bg-teal-soft/60 blur-3xl"
      />
      <div className="relative mx-auto w-full max-w-[1240px] px-5 md:px-8">
        <div className="max-w-[46rem]">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-teal-soft px-3.5 py-1 text-[0.92rem] font-bold text-teal-deep">
            <Sparkles size={15} aria-hidden="true" />
            {copy.eyebrow}
          </span>
          <h2
            id="showcase-title"
            className="mt-4 font-hindi text-[clamp(1.85rem,1.4rem+1.9vw,2.5rem)] leading-[1.22] text-ink"
          >
            {copy.title}
          </h2>
          <p className="mt-4 max-w-[40rem] text-[1.14rem] leading-[1.65] text-ink-2">
            {copy.lead}
          </p>
        </div>

        <div className="mt-9">
          <FeatureCarousel lang={lang} />
        </div>

        <div className="mt-12 border-t border-line pt-10">
          <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
            <div className="max-w-[44rem]">
              <h3 className="font-hindi text-[clamp(1.5rem,1.2rem+1.1vw,1.95rem)] leading-[1.3] text-ink">
                {copy.demosTitle}
              </h3>
              <p className="mt-2 text-[1.04rem] leading-[1.6] text-ink-2">
                {copy.demosLead}
              </p>
            </div>
            <span className="rounded-full border border-line bg-white px-3 py-1 text-[0.82rem] font-bold text-muted">
              {copy.badge}
            </span>
          </div>
          <div className="mt-7">
            <LiveDemoCards lang={lang} />
          </div>
        </div>
      </div>
    </section>
  );
}
