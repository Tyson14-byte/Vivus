"use client";

import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  Check,
  FileText,
  ListChecks,
  Mic,
  Printer,
  ScanLine,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Lang } from "@/lib/i18n";

const CARDS = [
  {
    icon: Mic,
    tone: "teal",
    hi: {
      title: "बोलकर बताइए",
      body: "पेंशन कब से रुकी, रिकॉर्ड में क्या लिखा — अपनी बात में बताइए। लिखकर बताना हो तो वह भी चलेगा।",
      tag: "आवाज़ या टाइप — दोनों चलेंगे",
    },
    en: {
      title: "Tell us by speaking",
      body: "When the pension stopped, what the record says — say it in your own words. If you prefer typing, that works too.",
      tag: "Voice or typing — both work",
    },
  },
  {
    icon: ScanLine,
    tone: "marigold",
    hi: {
      title: "स्रोत के साथ मिलान",
      body: "नाम, PPP नंबर, गाँव — हर जानकारी के आगे लिखा रहता है कि वह कहाँ से आई। जो ग़लत हो, वहीं बदल दीजिए।",
      tag: "हर जानकारी पर स्रोत का निशान",
    },
    en: {
      title: "Matched against the papers",
      body: "Name, PPP number, village — every detail says where it came from. If something is wrong, change it right there.",
      tag: "Every detail shows its source",
    },
  },
  {
    icon: FileText,
    tone: "teal",
    hi: {
      title: "आवेदन पत्र, आसान हिंदी में",
      body: "कार्यालय के लिए एक पन्ने का साफ़ अनुरोध पत्र। पहले पढ़िए या सुनिए — फिर आगे बढ़िए।",
      tag: "आपकी मंज़ूरी के बाद ही",
    },
    en: {
      title: "An application letter, in plain words",
      body: "A one-page request letter for the office. Read it or listen to it first — then move ahead.",
      tag: "Only after you approve it",
    },
  },
  {
    icon: Printer,
    tone: "ink",
    hi: {
      title: "प्रिंट, PDF और जेब का कार्ड",
      body: "A4 पर सीधा प्रिंट या एक क्लिक में PDF। साथ में पावती पर्ची और अगली तारीख़ वाला कार्ड।",
      tag: "काले-सफ़ेद प्रिंटर पर भी साफ़",
    },
    en: {
      title: "Print, PDF and a pocket card",
      body: "Print straight on A4 or save a PDF in one click. Along with it, a receipt slip and a card with your next date.",
      tag: "Clear even on a black-and-white printer",
    },
  },
  {
    icon: CalendarCheck2,
    tone: "marigold",
    hi: {
      title: "रिमाइंडर, जो कैलेंडर में आए",
      body: "अगली तारीख़ का कैलेंडर रिमाइंडर डाउनलोड कीजिए — ठीक सुबह 10:00 बजे, एक घंटे पहले की घंटी के साथ।",
      tag: "कोई ऐप डाउनलोड नहीं",
    },
    en: {
      title: "Reminders that land in your calendar",
      body: "Download a calendar reminder for your next date — for 10:00 in the morning, with an alert an hour before.",
      tag: "No app to download",
    },
  },
  {
    icon: ListChecks,
    tone: "teal",
    hi: {
      title: "पूरा हिसाब, एक जगह",
      body: "जमा करने की तारीख़, संदर्भ नंबर, हर फ़ोन की बात और अगली तारीख़ — सब कुछ इसी फ़ोन में, आसान हिंदी में।",
      tag: "पेंशन आने तक साथ",
    },
    en: {
      title: "The whole record, in one place",
      body: "Submission date, reference number, every phone call and the next date — all on this phone, in simple words.",
      tag: "With you until the pension arrives",
    },
  },
] as const;

const COPY: Record<
  Lang,
  {
    of: (first: number, last: number, total: number) => string;
    swipeHint: string;
    prev: string;
    next: string;
    roledescription: string;
    label: string;
    card: string;
    dot: (n: number, total: number) => string;
  }
> = {
  hi: {
    of: (first, last, total) =>
      first === last ? `कार्ड ${first} / ${total}` : `कार्ड ${first}–${last} / ${total}`,
    swipeHint: " · खिसकाकर या तीरों से देखिए",
    prev: "पिछला कार्ड देखिए",
    next: "अगला कार्ड देखिए",
    roledescription: "कैरोसेल",
    label: "Vivus की ख़ूबियाँ",
    card: "कार्ड",
    dot: (n, total) => `कार्डों का हिस्सा ${n} / ${total} देखिए`,
  },
  en: {
    of: (first, last, total) =>
      first === last ? `Card ${first} / ${total}` : `Cards ${first}–${last} / ${total}`,
    swipeHint: " · swipe or use the arrows",
    prev: "See the previous card",
    next: "See the next card",
    roledescription: "carousel",
    label: "Vivus features",
    card: "card",
    dot: (n, total) => `See card group ${n} / ${total}`,
  },
};

const TONES = {
  teal: { tile: "bg-teal-soft text-teal-deep", number: "text-teal-deep/85" },
  marigold: {
    tile: "bg-marigold-soft text-marigold-deep",
    number: "text-marigold-deep/85",
  },
  ink: { tile: "bg-ink text-paper", number: "text-ink/30" },
} as const;

/** Slivers narrower than this are considered “peeking”, not visible cards. */
const VISIBLE_MARGIN = 48;

type CarouselState = {
  page: number;
  pages: number;
  canPrev: boolean;
  canNext: boolean;
  firstVisible: number;
  lastVisible: number;
};

const INITIAL: CarouselState = {
  page: 0,
  pages: 1,
  canPrev: false,
  canNext: true,
  firstVisible: 0,
  lastVisible: 0,
};

function rangeLabel(
  { firstVisible, lastVisible }: CarouselState,
  lang: Lang,
): string {
  return COPY[lang].of(firstVisible + 1, lastVisible + 1, CARDS.length);
}

/**
 * Feature cards that slide sideways (CSS scroll-snap + arrow controls).
 * Swipe, trackpad, keyboard scrolling and the arrows all work. The arrows,
 * dots and live status adapt to how many cards fit on screen: one “page” is
 * one carousel width, so a desktop shows two pages of three cards while a
 * phone steps through cards one by one.
 */
export function FeatureCarousel({ lang = "hi" }: { lang?: Lang }) {
  const copy = COPY[lang];
  const scrollerRef = useRef<HTMLDivElement>(null);
  const frameRef = useRef(0);
  const [state, setState] = useState<CarouselState>(INITIAL);

  const measure = useCallback(() => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const cards = Array.from(
      scroller.querySelectorAll<HTMLElement>("[data-carousel-card]"),
    );
    if (cards.length === 0) return;

    const width = scroller.clientWidth;
    const max = Math.max(0, scroller.scrollWidth - width);
    const pages = Math.max(1, Math.round(max / Math.max(1, width)) + 1);
    const viewStart = scroller.scrollLeft;
    const viewEnd = viewStart + width;

    // Cards that are more than a peeking sliver inside the viewport.
    const visible = cards
      .map((card, index) => {
        const start = card.offsetLeft - cards[0].offsetLeft;
        const end = start + card.offsetWidth;
        return end > viewStart + VISIBLE_MARGIN && start < viewEnd - VISIBLE_MARGIN
          ? index
          : -1;
      })
      .filter((index) => index >= 0);
    const first = visible.length > 0 ? visible[0] : 0;
    const last = visible.length > 0 ? visible[visible.length - 1] : 0;

    const page = Math.max(
      0,
      Math.min(pages - 1, Math.round(viewStart / Math.max(1, width))),
    );

    setState({
      page,
      pages,
      canPrev: viewStart > 4,
      canNext: viewStart < max - 4,
      firstVisible: first,
      lastVisible: last,
    });
  }, []);

  const onScroll = useCallback(() => {
    if (frameRef.current) return;
    frameRef.current = window.requestAnimationFrame(() => {
      frameRef.current = 0;
      measure();
    });
  }, [measure]);

  useEffect(() => {
    measure();
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const observer = new ResizeObserver(() => measure());
    observer.observe(scroller);
    return () => {
      observer.disconnect();
      if (frameRef.current) window.cancelAnimationFrame(frameRef.current);
    };
  }, [measure]);

  const preferredBehavior = (): ScrollBehavior =>
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
      ? "auto"
      : "smooth";

  const move = (direction: 1 | -1) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    scroller.scrollBy({
      left: direction * scroller.clientWidth,
      behavior: preferredBehavior(),
    });
  };

  const goToPage = (page: number) => {
    const scroller = scrollerRef.current;
    if (!scroller) return;
    const width = scroller.clientWidth;
    const max = Math.max(0, scroller.scrollWidth - width);
    scroller.scrollTo({
      left: Math.min(max, page * width),
      behavior: preferredBehavior(),
    });
  };

  return (
    <div
      data-carousel
      data-carousel-active={state.page}
      data-carousel-pages={state.pages}
      data-carousel-first={state.firstVisible + 1}
      data-carousel-last={state.lastVisible + 1}
    >
      <div className="mb-5 flex items-center justify-between gap-4">
        <p
          className="text-[0.95rem] font-semibold text-muted"
          aria-live="polite"
          data-carousel-status
        >
          <span className="font-bold text-ink">{rangeLabel(state, lang)}</span>
          <span className="hidden sm:inline">{copy.swipeHint}</span>
        </p>
        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={() => move(-1)}
            disabled={!state.canPrev}
            aria-label={copy.prev}
            data-carousel-prev
            className="grid size-11 place-items-center rounded-full border-2 border-ink/15 bg-white text-ink transition duration-200 hover:border-ink/40 hover:bg-marigold-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink/15 disabled:hover:bg-white"
          >
            <ArrowLeft size={20} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            disabled={!state.canNext}
            aria-label={copy.next}
            data-carousel-next
            className="grid size-11 place-items-center rounded-full border-2 border-ink/15 bg-white text-ink transition duration-200 hover:border-ink/40 hover:bg-marigold-soft active:scale-95 disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:border-ink/15 disabled:hover:bg-white"
          >
            <ArrowRight size={20} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div
        ref={scrollerRef}
        onScroll={onScroll}
        tabIndex={0}
        role="group"
        aria-roledescription={copy.roledescription}
        aria-label={copy.label}
        lang={lang}
        data-carousel-track
        className="-mx-1 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-smooth px-1 pt-1 pb-4 outline-none [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {CARDS.map((card, index) => {
          const Icon = card.icon;
          const tone = TONES[card.tone];
          return (
            <article
              key={card.hi.title}
              data-carousel-card
              aria-roledescription={copy.card}
              aria-label={`${index + 1} / ${CARDS.length}: ${card[lang].title}`}
              className="group flex w-[86%] shrink-0 snap-start flex-col rounded-[1.4rem] border border-line bg-white p-6 shadow-[0_10px_30px_rgba(20,33,61,0.06)] transition duration-300 hover:-translate-y-1.5 hover:shadow-[0_18px_40px_rgba(20,33,61,0.13)] sm:w-[47%] sm:p-7 lg:w-[31.7%]"
            >
              <div className="flex items-start justify-between gap-4">
                <span
                  className={`grid size-12 place-items-center rounded-2xl transition duration-300 group-hover:-rotate-6 ${tone.tile}`}
                  aria-hidden="true"
                >
                  <Icon size={24} strokeWidth={2.2} />
                </span>
                <span
                  className={`font-hindi text-[1.1rem] ${tone.number}`}
                  aria-hidden="true"
                >
                  0{index + 1}
                </span>
              </div>
              <h3 className="mt-5 font-hindi text-[1.32rem] leading-[1.35] text-ink">
                {card[lang].title}
              </h3>
              <p className="mt-2.5 text-[1.02rem] leading-[1.62] text-ink-2">
                {card[lang].body}
              </p>
              <p className="mt-5 flex items-center gap-1.5 border-t border-dashed border-line pt-3.5 text-[0.9rem] font-bold text-teal-deep">
                <Check size={15} strokeWidth={2.8} aria-hidden="true" />
                {card[lang].tag}
              </p>
            </article>
          );
        })}
      </div>

      <div className="mt-3 flex justify-center gap-2">
        {Array.from({ length: state.pages }, (_, index) => (
          <button
            key={index}
            type="button"
            onClick={() => goToPage(index)}
            aria-label={copy.dot(index + 1, state.pages)}
            aria-current={index === state.page ? "true" : undefined}
            data-carousel-dot={index}
            className={`h-2.5 rounded-full transition-all duration-300 ${
              index === state.page
                ? "w-7 bg-ink"
                : "w-2.5 bg-ink/20 hover:bg-ink/40"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
