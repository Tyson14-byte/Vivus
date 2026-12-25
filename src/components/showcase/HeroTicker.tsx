import { Mic } from "lucide-react";
import { BlurSwap } from "./BlurSwap";
import type { Lang } from "@/lib/i18n";

const PHRASES: Record<Lang, string[]> = {
  hi: [
    "“पेंशन तीन महीने से नहीं आई।”",
    "“रिकॉर्ड में ‘मृत’ लिखा हुआ है।”",
    "“कार्यालय कहता है — काग़ज़ अधूरे हैं।”",
    "“अब क्या करूँ, कहाँ जाऊँ?”",
  ],
  en: [
    "“The pension hasn’t come for three months.”",
    "“The record says ‘deceased’.”",
    "“The office says the papers are incomplete.”",
    "“What do I do now? Where do I go?”",
  ],
};

/**
 * Rotating line in the hero: the kind of thing families often say when a
 * pension stops. These are illustrative phrases, not testimonials.
 */
export function HeroTicker({ lang = "hi" }: { lang?: Lang }) {
  return (
    <div className="mt-5 max-w-[36rem]" data-hero-ticker lang={lang}>
      <p className="flex items-center gap-2 text-[0.86rem] font-bold tracking-wide text-teal-deep">
        <span
          className="grid size-7 shrink-0 place-items-center rounded-full bg-marigold-soft text-marigold-deep"
          aria-hidden="true"
        >
          <Mic size={15} strokeWidth={2.4} />
        </span>
        {lang === "en"
          ? "Things we often hear"
          : "अक्सर यही बातें सुनने को मिलती हैं"}
      </p>
      <p className="mt-1.5 font-hindi text-[1.16rem] leading-[1.5] text-ink-2 sm:text-[1.28rem]">
        <BlurSwap phrases={PHRASES[lang]} />
      </p>
    </div>
  );
}
