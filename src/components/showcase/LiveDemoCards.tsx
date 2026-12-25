"use client";

import { AnimatePresence, motion, useInView } from "motion/react";
import {
  Check,
  FileText,
  LockKeyhole,
  Mic,
  Printer,
  SquarePen,
  UserPen,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { usePrefersReducedMotion } from "./usePrefersReducedMotion";
import { VoiceLottie } from "./VoiceLottie";
import type { Lang } from "@/lib/i18n";

const EASE: [number, number, number, number] = [0.2, 0.7, 0.2, 1];

const COPY = {
  hi: {
    badge: "नमूना",
    voiceKicker: "आवाज़ से",
    voiceTitle: "बोलिए — लिखा बनता है",
    voiceDesc:
      "अपनी बात आराम से बोलिए। Vivus उसे सुनकर आगे के लिए तैयार करता है।",
    voiceLines: [
      "पेंशन अप्रैल से नहीं आई है।",
      "रिकॉर्ड में मेरी स्थिति ‘मृत’ दिखती है।",
      "मैं जीवित हूँ — हिसार का रहने वाला हूँ।",
    ],
    listening: "सुन रहे हैं…",
    understood: "समझ लिया — तीन बातें",
    factKicker: "जाँच और सुधार",
    factTitle: "जो ग़लत हो, वहीं सुधारिए",
    factDesc:
      "हर जानकारी के आगे उसका स्रोत लिखा रहता है। आप ख़ुद बदलिए — बदलाव का निशान भी दिखता है।",
    factRows: [
      { label: "नाम", value: "राम कुमार" },
      { label: "गाँव", value: "हिसार" },
    ],
    statusLabel: "सदस्य की स्थिति",
    editedBadge: "आपने बदला",
    paperBadge: "काग़ज़ से",
    alive: "जीवित",
    dead: "मृत",
    paperValue: "काग़ज़ में दर्ज",
    saved: "सहेजा गया — इसी फ़ोन में",
    approveKicker: "मंज़ूरी",
    approveTitle: "आपकी मंज़ूरी, फिर छपाई",
    approveDesc:
      "जब तक आप पढ़कर या सुनकर पुष्टि न करें, आवेदन प्रिंट नहीं होता।",
    checkLabel: "मैंने पत्र पढ़ लिया / सुन लिया",
    printBtn: "आवेदन प्रिंट कीजिए",
    hint0: "पहले पढ़िए या सुनिए…",
    hint1: "बस पुष्टि बाक़ी है…",
    hint2: "अब प्रिंट का बटन खुल गया…",
    hint3: "सिर्फ़ आपकी मंज़ूरी पर छपा",
    sheet: "आवेदन पत्र",
  },
  en: {
    badge: "Sample",
    voiceKicker: "By voice",
    voiceTitle: "Speak — and it becomes text",
    voiceDesc:
      "Say it comfortably, in your own words. Vivus listens and gets it ready for the next step.",
    voiceLines: [
      "The pension has not come since April.",
      "The record shows my status as ‘deceased’.",
      "I am alive — I live in Hisar.",
    ],
    listening: "Listening…",
    understood: "Understood — three points",
    factKicker: "Check and correct",
    factTitle: "Fix what is wrong, right there",
    factDesc:
      "Every detail carries its source. Change it yourself — the edit is marked too.",
    factRows: [
      { label: "Name", value: "Ram Kumar" },
      { label: "Village", value: "Hisar" },
    ],
    statusLabel: "Member status",
    editedBadge: "You changed it",
    paperBadge: "From the paper",
    alive: "Alive",
    dead: "Deceased",
    paperValue: "As recorded in the paper",
    saved: "Saved — on this phone",
    approveKicker: "Approval",
    approveTitle: "Your approval, then the print",
    approveDesc:
      "The application will not print until you have read or listened to it and confirmed.",
    checkLabel: "I have read / listened to the letter",
    printBtn: "Print the application",
    hint0: "Read or listen first…",
    hint1: "Just the confirmation left…",
    hint2: "The print button is unlocked now…",
    hint3: "Printed only with your approval",
    sheet: "Application letter",
  },
} as const;

/**
 * Loops through demo states while the card is in view. With reduced motion
 * the card jumps to (and stays on) its final, complete state.
 */
function useLoop(maxStep: number, stepMs = 1600, holdMs = 2700) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, { amount: 0.35 });
  const reduce = usePrefersReducedMotion();
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (reduce) setStep(maxStep);
  }, [reduce, maxStep]);

  useEffect(() => {
    if (reduce || !inView) return;
    const delay = step >= maxStep ? holdMs : stepMs;
    const id = window.setTimeout(() => {
      setStep((current) => (current >= maxStep ? 0 : current + 1));
    }, delay);
    return () => window.clearTimeout(id);
  }, [inView, reduce, step, maxStep, stepMs, holdMs]);

  return { ref, step };
}

function DemoCard({
  id,
  step,
  cardRef,
  kicker,
  icon: Icon,
  title,
  desc,
  badge,
  children,
}: {
  id: string;
  step: number;
  cardRef: RefObject<HTMLElement | null>;
  kicker: string;
  icon: LucideIcon;
  title: string;
  desc: string;
  badge: string;
  children: ReactNode;
}) {
  return (
    <article
      ref={cardRef}
      data-demo={id}
      data-step={step}
      className="flex flex-col rounded-[1.5rem] border border-line bg-white p-5 shadow-[0_12px_32px_rgba(20,33,61,0.07)] sm:p-6"
    >
      <div className="flex items-center justify-between gap-3">
        <span className="inline-flex items-center gap-2 text-[0.84rem] font-bold tracking-wide text-teal-deep">
          <Icon size={16} strokeWidth={2.4} aria-hidden="true" />
          {kicker}
        </span>
        <span className="rounded-full border border-marigold/50 bg-marigold-soft/70 px-2.5 py-0.5 text-[0.72rem] font-bold text-marigold-deep">
          {badge}
        </span>
      </div>
      <h3 className="mt-3 font-hindi text-[1.36rem] leading-[1.34] text-ink">
        {title}
      </h3>
      <p className="mt-1.5 text-[0.98rem] leading-[1.6] text-ink-2">{desc}</p>
      <div className="mt-5 flex flex-1 flex-col justify-center rounded-2xl border border-line bg-paper p-4 sm:p-5">
        {children}
      </div>
    </article>
  );
}

/** Demo 1 — voice input: Lottie waveform + transcript lines appearing one by one. */
function DemoVoice({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const { ref, step } = useLoop(3);
  const listening = step < 3;

  return (
    <DemoCard
      id="voice"
      step={step}
      cardRef={ref}
      kicker={t.voiceKicker}
      icon={Mic}
      title={t.voiceTitle}
      desc={t.voiceDesc}
      badge={t.badge}
    >
      <div className="flex items-center gap-3">
        <div className="grid h-[3.6rem] w-[5.75rem] shrink-0 place-items-center rounded-xl bg-marigold-soft/70">
          <VoiceLottie className="h-11 w-[4.75rem]" />
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.span
            key={listening ? "listening" : "understood"}
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.25, ease: EASE }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[0.86rem] font-bold ${
              listening
                ? "border border-line bg-white text-ink-2"
                : "bg-teal-soft text-teal-deep"
            }`}
          >
            {listening ? (
              <>
                <span className="relative flex size-2" aria-hidden="true">
                  <span className="absolute inline-flex size-full animate-ping rounded-full bg-marigold opacity-70" />
                  <span className="relative inline-flex size-2 rounded-full bg-marigold-deep" />
                </span>
                {t.listening}
              </>
            ) : (
              <>
                <Check size={15} strokeWidth={3} aria-hidden="true" />
                {t.understood}
              </>
            )}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="mt-3.5 flex min-h-[7.25rem] flex-col justify-center gap-2">
        {t.voiceLines.slice(0, step).map((line, index) => (
          <motion.p
            key={line}
            initial={{ opacity: 0, y: 8, filter: "blur(4px)" }}
            animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            transition={{ duration: 0.35, ease: EASE }}
            className="flex items-start gap-2 rounded-xl border border-line/80 bg-white px-3 py-2 text-[0.95rem] leading-[1.5] text-ink shadow-[0_2px_8px_rgba(20,33,61,0.04)]"
          >
            <span
              className="mt-1.5 inline-block size-1.5 shrink-0 rounded-full bg-marigold"
              aria-hidden="true"
            />
            <span>{line}</span>
            {index === t.voiceLines.length - 1 ? (
              <Check
                size={15}
                strokeWidth={3}
                className="mt-1 ml-auto shrink-0 text-teal-deep"
                aria-hidden="true"
              />
            ) : null}
          </motion.p>
        ))}
      </div>
    </DemoCard>
  );
}

/** Demo 2 — correcting a fact: value blurs from “deceased” to “alive”, then saves. */
function DemoFact({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const { ref, step } = useLoop(2, 1700, 2800);
  const alive = step >= 1;
  const saved = step >= 2;

  return (
    <DemoCard
      id="fact"
      step={step}
      cardRef={ref}
      kicker={t.factKicker}
      icon={SquarePen}
      title={t.factTitle}
      desc={t.factDesc}
      badge={t.badge}
    >
      <div className="space-y-2">
        {t.factRows.map((row) => (
          <div
            key={row.label}
            className="flex items-center justify-between gap-3 rounded-lg bg-white/70 px-3 py-1.5 text-[0.9rem]"
          >
            <span className="font-semibold text-muted">{row.label}</span>
            <span className="font-bold text-ink">{row.value}</span>
          </div>
        ))}
      </div>

      <div className="mt-2.5 rounded-xl border border-line bg-white p-3 shadow-[0_4px_14px_rgba(20,33,61,0.06)]">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[0.8rem] font-bold tracking-wide text-muted">
            {t.statusLabel}
          </span>
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={alive ? "edited" : "paper"}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.22 }}
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[0.76rem] font-bold ${
                alive
                  ? "bg-marigold-soft text-marigold-deep"
                  : "bg-paper-2 text-ink-2"
              }`}
            >
              {alive ? (
                <UserPen size={13} aria-hidden="true" />
              ) : (
                <FileText size={13} aria-hidden="true" />
              )}
              {alive ? t.editedBadge : t.paperBadge}
            </motion.span>
          </AnimatePresence>
        </div>
        <div className="mt-1.5 flex min-h-[2.4rem] items-center justify-between gap-3">
          <AnimatePresence mode="wait" initial={false}>
            <motion.strong
              key={alive ? "alive" : "dead"}
              data-fact-value={alive ? "alive" : "dead"}
              initial={{ opacity: 0, filter: "blur(7px)", y: 8 }}
              animate={{ opacity: 1, filter: "blur(0px)", y: 0 }}
              exit={{ opacity: 0, filter: "blur(7px)", y: -8 }}
              transition={{ duration: 0.3, ease: EASE }}
              className={`font-hindi text-[1.55rem] leading-[1.25] ${
                alive ? "text-teal-deep" : "text-ink"
              }`}
            >
              {alive ? t.alive : t.dead}
            </motion.strong>
          </AnimatePresence>
          <AnimatePresence initial={false}>
            {!alive ? (
              <motion.span
                key="paper-value"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="rounded-lg border border-line px-2.5 py-1 text-[0.8rem] font-semibold text-ink-2"
              >
                {t.paperValue}
              </motion.span>
            ) : null}
          </AnimatePresence>
        </div>
      </div>

      <div className="mt-2.5 h-9">
        <AnimatePresence initial={false}>
          {saved ? (
            <motion.div
              key="saved"
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 6 }}
              transition={{ duration: 0.3, ease: EASE }}
              className="flex h-9 items-center justify-center gap-1.5 rounded-lg bg-teal-deep text-[0.86rem] font-bold text-white"
            >
              <Check size={15} strokeWidth={3} aria-hidden="true" />
              {t.saved}
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </DemoCard>
  );
}

/** Demo 3 — approval gate: tick the checkbox, the print button unlocks, a sheet slides out. */
function DemoApprove({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const { ref, step } = useLoop(3, 1500, 3000);
  const checked = step >= 1;
  const enabled = step >= 2;
  const printed = step >= 3;

  const hint = !checked ? t.hint0 : !enabled ? t.hint1 : !printed ? t.hint2 : t.hint3;

  return (
    <DemoCard
      id="approve"
      step={step}
      cardRef={ref}
      kicker={t.approveKicker}
      icon={Printer}
      title={t.approveTitle}
      desc={t.approveDesc}
      badge={t.badge}
    >
      <div className="flex items-start gap-3 rounded-xl border border-line bg-white px-3 py-2.5">
        <span
          className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md border-2 transition-colors duration-300 ${
            checked
              ? "border-teal-deep bg-teal-deep text-white"
              : "border-line-strong bg-white text-transparent"
          }`}
          aria-hidden="true"
        >
          <motion.span
            animate={{ scale: checked ? 1 : 0.4, opacity: checked ? 1 : 0 }}
            transition={{ duration: 0.25, ease: EASE }}
          >
            <Check size={15} strokeWidth={3.4} />
          </motion.span>
        </span>
        <span className="text-[0.95rem] leading-[1.45] font-semibold text-ink">
          {t.checkLabel}
        </span>
      </div>

      <div
        className={`mt-3 flex h-11 items-center justify-center gap-2 rounded-xl border text-[0.98rem] font-bold transition-all duration-300 ${
          enabled
            ? "border-marigold bg-marigold text-ink shadow-[0_8px_18px_rgba(244,162,97,0.35)]"
            : "border-line bg-paper-2 text-muted"
        }`}
        aria-hidden="true"
      >
        <Printer size={18} />
        {t.printBtn}
        {enabled ? null : <LockKeyhole size={15} className="opacity-60" />}
      </div>

      <p className="mt-2 text-center text-[0.82rem] font-semibold text-muted">
        {hint}
      </p>

      <div className="relative mt-3 h-[5.2rem]">
        <AnimatePresence initial={false}>
          {printed ? (
            <motion.div
              key="sheet"
              initial={{ opacity: 0, y: 26, rotate: 3 }}
              animate={{ opacity: 1, y: 0, rotate: -1.2 }}
              exit={{ opacity: 0, y: 10, rotate: 0 }}
              transition={{ duration: 0.4, ease: EASE }}
              className="absolute inset-x-3 top-0 rounded-lg border border-line bg-white px-3.5 py-2.5 shadow-[0_10px_22px_rgba(20,33,61,0.12)]"
            >
              <div className="flex items-center justify-between">
                <span className="text-[0.8rem] font-bold text-ink">{t.sheet}</span>
                <span className="-rotate-3 rounded border-2 border-marigold px-1.5 text-[0.68rem] font-bold tracking-wider text-marigold-deep">
                  {t.badge}
                </span>
              </div>
              <span className="mt-2 block h-1.5 w-full rounded-full bg-ink/10" />
              <span className="mt-1.5 block h-1.5 w-4/5 rounded-full bg-ink/10" />
              <span className="mt-1.5 block h-1.5 w-3/5 rounded-full bg-ink/10" />
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </DemoCard>
  );
}

export function LiveDemoCards({ lang = "hi" }: { lang?: Lang }) {
  return (
    <div className="grid gap-5 md:grid-cols-3" data-live-demos lang={lang}>
      <DemoVoice lang={lang} />
      <DemoFact lang={lang} />
      <DemoApprove lang={lang} />
    </div>
  );
}
