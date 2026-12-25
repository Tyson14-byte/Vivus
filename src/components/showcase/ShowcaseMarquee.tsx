import {
  CalendarCheck2,
  FileText,
  MessageSquareText,
  Mic,
  Printer,
  ReceiptText,
  ScanLine,
  ShieldCheck,
} from "lucide-react";
import type { Lang } from "@/lib/i18n";

const ITEMS: Record<Lang, ReadonlyArray<{ icon: typeof Mic; label: string }>> = {
  hi: [
    { icon: Mic, label: "आपकी बात, आपके शब्दों में" },
    { icon: ScanLine, label: "काग़ज़ से मिलान" },
    { icon: FileText, label: "कार्यालय के लिए आवेदन" },
    { icon: Printer, label: "प्रिंट या PDF" },
    { icon: CalendarCheck2, label: "कैलेंडर रिमाइंडर" },
    { icon: ReceiptText, label: "रसीद और संदर्भ नंबर" },
    { icon: MessageSquareText, label: "हर फ़ोन की बात दर्ज" },
    { icon: ShieldCheck, label: "डेटा इसी फ़ोन में" },
  ],
  en: [
    { icon: Mic, label: "Your story, in your words" },
    { icon: ScanLine, label: "Matched against the papers" },
    { icon: FileText, label: "Application for the office" },
    { icon: Printer, label: "Print or PDF" },
    { icon: CalendarCheck2, label: "Calendar reminders" },
    { icon: ReceiptText, label: "Receipts and reference numbers" },
    { icon: MessageSquareText, label: "Every phone call recorded" },
    { icon: ShieldCheck, label: "Data stays on your phone" },
  ],
};

const ITEMS_ARIA: Record<Lang, string> = {
  hi: "Vivus में क्या-क्या मिलता है",
  en: "What you get with Vivus",
};

/**
 * Marquee strip built from what Vivus actually does — not partner logos we
 * do not have. Each half repeats the items twice so the loop stays seamless
 * on wide screens. The duplicate half is hidden from assistive tech and the
 * whole strip pauses on hover.
 */
function MarqueeHalf({
  hidden = false,
  lang,
}: {
  hidden?: boolean;
  lang: Lang;
}) {
  return (
    <ul
      className="flex w-max shrink-0 items-center"
      aria-hidden={hidden || undefined}
      aria-label={hidden ? undefined : ITEMS_ARIA[lang]}
      data-marquee-half
    >
      {[0, 1].map((copy) =>
        ITEMS[lang].map((item) => {
          const Icon = item.icon;
          return (
            <li
              key={`${copy}-${item.label}`}
              className="flex items-center gap-2.5 px-5 text-[0.97rem] font-semibold whitespace-nowrap text-paper sm:px-7 sm:text-[1.05rem]"
            >
              <Icon
                size={19}
                strokeWidth={2.2}
                className="shrink-0 text-marigold"
                aria-hidden="true"
              />
              {item.label}
              <span
                className="ml-3 inline-block size-1.5 shrink-0 rotate-45 rounded-[2px] bg-teal sm:ml-5"
                aria-hidden="true"
              />
            </li>
          );
        }),
      )}
    </ul>
  );
}

export function ShowcaseMarquee({ lang = "hi" }: { lang?: Lang }) {
  return (
    <div
      className="group relative flex w-full overflow-hidden border-y border-ink/10 bg-ink py-3.5 select-none"
      data-marquee
      lang={lang}
    >
      <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused]">
        <MarqueeHalf lang={lang} />
        <MarqueeHalf lang={lang} hidden />
      </div>
    </div>
  );
}
