import Link from "next/link";
import {
  ArrowRight,
  CalendarCheck2,
  Check,
  FileCheck2,
  FileText,
  HeartHandshake,
  ListChecks,
  LockKeyhole,
  Mic,
  Printer,
  Scale,
  ScanLine,
  ShieldCheck,
  Smartphone,
  UserCheck,
} from "lucide-react";
import { HeroArt } from "@/components/home/HeroArt";
import { TestimonialsSection } from "@/components/home/TestimonialsSection";
import { FaqList } from "@/components/site/FaqList";
import { JsonLd } from "@/components/site/JsonLd";
import { HeroTicker } from "@/components/showcase/HeroTicker";
import { HeroTiles } from "@/components/showcase/HeroTiles";
import { BlurReveal } from "@/components/showcase/Reveal";
import { ScrollHighlight } from "@/components/showcase/ScrollHighlight";
import { ShowcaseMarquee } from "@/components/showcase/ShowcaseMarquee";
import { ShowcaseSection } from "@/components/showcase/ShowcaseSection";
import { FAQ_ITEMS, FAQ_ITEMS_EN } from "@/lib/faq";
import { localePath, type Lang } from "@/lib/i18n";
import {
  LAST_REVIEWED_ISO,
  SITE_DESCRIPTION,
  SITE_TAGLINE,
  SITE_URL,
} from "@/lib/site";

const STEPS = [
  {
    no: "01",
    icon: Mic,
    hi: {
      title: "बोलकर बताइए",
      body: "क्या हुआ, कब से पेंशन नहीं आई और काग़ज़ में क्या लिखा दिखा — आराम से अपनी बात में। लिखकर बताना हो तो वह भी चलेगा।",
      foot: "आपकी आवाज़, आपकी बात",
    },
    en: {
      title: "Tell us by speaking",
      body: "What happened, when the pension stopped and what the paper says — in your own words, at your own pace. If you prefer writing, that works too.",
      foot: "Your voice, your words",
    },
  },
  {
    no: "02",
    icon: ScanLine,
    hi: {
      title: "काग़ज़ से मिलान कीजिए",
      body: "नमूना काग़ज़ पर देखिए कि कौन-सी जानकारी कहाँ से आई। नाम, PPP नंबर, गाँव — हर बात आप ख़ुद बदल सकते हैं।",
      foot: "हर जानकारी पर स्रोत का निशान",
    },
    en: {
      title: "Match it against the papers",
      body: "On a sample paper, see where each detail came from. Name, PPP number, village — you can change every single thing yourself.",
      foot: "Every detail shows its source",
    },
  },
  {
    no: "03",
    icon: Printer,
    hi: {
      title: "पत्र पढ़िए, प्रिंट कीजिए",
      body: "कार्यालय के लिए एक साफ़ आवेदन, साथ में पावती पर्ची और जेब का कार्ड। पहले पढ़िए या सुनिए — फिर प्रिंट या PDF सेव कीजिए।",
      foot: "आपकी मंज़ूरी के बाद ही",
    },
    en: {
      title: "Read the letter, then print it",
      body: "A clear application for the office, with a receipt slip and a pocket card. Read it or listen to it first — then print or save it as a PDF.",
      foot: "Only after your approval",
    },
  },
  {
    no: "04",
    icon: CalendarCheck2,
    hi: {
      title: "पेंशन आने तक ट्रैक कीजिए",
      body: "जमा करने की तारीख़, संदर्भ नंबर और हर फ़ोन की बात दर्ज कीजिए। कैलेंडर रिमाइंडर पाइए। केस तभी बंद जब पैसा खाते में आए।",
      foot: "सिर्फ़ आपकी पुष्टि पर बंद",
    },
    en: {
      title: "Track it until the pension arrives",
      body: "Record the submission date, the reference number and every phone call. Get calendar reminders. The case closes only when the money reaches your account.",
      foot: "Closes only when you confirm",
    },
  },
] as const;

const TRUST_CARDS = [
  {
    icon: Smartphone,
    hi: {
      title: "आपका केस, आपके फ़ोन में",
      body: "नाम, PPP नंबर, फ़ोटो और बातचीत का हिसाब आपके ब्राउज़र में ही रहता है। हम उसे अपने सर्वर पर नहीं रखते।",
    },
    en: {
      title: "Your case, on your phone",
      body: "Your name, PPP number, photos and conversation notes stay in your own browser. We do not keep them on our server.",
    },
  },
  {
    icon: Scale,
    hi: {
      title: "नियम तय करते हैं, AI नहीं",
      body: "AI सिर्फ़ सुनता, पढ़ता और समझता है। अगला कदम क्या है और पत्र में क्या लिखा जाएगा — यह तय नियम और टेम्पलेट तय करते हैं।",
    },
    en: {
      title: "Rules decide, not AI",
      body: "AI only listens, reads and understands. What the next step is and what the letter will say is decided by fixed rules and templates.",
    },
  },
  {
    icon: UserCheck,
    hi: {
      title: "हर कदम आपकी मंज़ूरी से",
      body: "जानकारी ग़लत हो तो बदलिए। पत्र पढ़कर या सुनकर ही आगे बढ़िए। कोई पोर्टल आपकी ओर से अपने आप सबमिट नहीं होता।",
    },
    en: {
      title: "Every step needs your approval",
      body: "If a detail is wrong, change it. Move ahead only after reading or listening to the letter. Nothing is ever submitted to any portal on your behalf.",
    },
  },
  {
    icon: HeartHandshake,
    hi: {
      title: "कोई झूठा वादा नहीं",
      body: "हम नतीजे की गारंटी नहीं देते और सरकारी फ़ॉर्म नहीं बनाते। जहाँ पक्की जानकारी नहीं, वहाँ साफ़ लिखा है — कार्यालय में पुष्टि करें।",
    },
    en: {
      title: "No false promises",
      body: "We do not guarantee any outcome and do not create any official form. Where something is not confirmed, it is marked plainly — verify it at the office.",
    },
  },
] as const;

const COPY = {
  hi: {
    langAttr: "hi-IN",
    heroEyebrow: "हरियाणा · हिंदी · पहला पायलट",
    h1a: "रीकॉर्ड गलत हो सकता है।",
    h1b: "आप नहीं।",
    heroLead:
      "पेंशन रुक गई? पहले देखिए रिकॉर्ड में क्या लिखा है। Vivus आपकी बात सुनकर कार्यालय के लिए साफ़ आवेदन पत्र, काग़ज़ों की सूची और अगले कदम तैयार करता है — और पेंशन खाते में आने तक साथ चलता है।",
    heroCta: "अपना केस शुरू कीजिए",
    heroCta2: "कैसे काम करता है",
    trustAria: "भरोसे की बातें",
    trust: ["आपका डेटा इसी फ़ोन में", "कोई सरकारी पोर्टल नहीं", "हर पत्र आपकी मंज़ूरी से"],
    stripAria: "Vivus में क्या-क्या मिलता है",
    strip: ["आवाज़ से शिकायत", "काग़ज़ से मिलान", "प्रिंट या PDF पत्र", "पेंशन आने तक ट्रैक"],
    stepsEyebrow: "साफ़ रास्ता",
    stepsTitle: "चार कदम, एक ही जगह",
    stepsLead:
      "काग़ज़ों के चक्कर और “कल फिर आना” के बीच भी आपका अपना हिसाब रहे — यही Vivus का काम है।",
    stepsMore: "पूरा तरीक़ा और सुरक्षा के नियम समझिए",
    scrollEyebrow: "पूरा सफ़र, एक नज़र में",
    scrollSentences: [
      "आप बोलते हैं।",
      "हम सुनते हैं, समझते हैं और काग़ज़ की हर बात आपके सामने रखते हैं।",
      "आप ख़ुद जाँचते हैं, बदलते हैं और पढ़कर मंज़ूरी देते हैं।",
      "उसके बाद ही आवेदन छपता है।",
      "और पेंशन आने तक हर तारीख़, हर फ़ोन, हर रसीद आपके साथ दर्ज रहती है।",
    ],
    scrollFootnote: "हर कदम पर फ़ैसला आपका — तकनीक सिर्फ़ मदद करती है।",
    mismatchEyebrow: "पहचान",
    mismatchTitle: "काग़ज़ कुछ कहता है। आपकी बात कुछ और।",
    mismatchLead:
      "असली दिक्कत अक्सर यहीं छिपी होती है — रिकॉर्ड में आपको “मृत” दिखाया गया है, जबकि आप सामने बैठे हैं। Vivus इसी फ़र्क़ को साफ़-साफ़ सामने रखता है।",
    mismatchChecks: [
      "हर जानकारी पर स्रोत का निशान — “काग़ज़ से” या “आपने बताया”",
      "जो बात मेल नहीं खाती, वह अलग कार्ड में साफ़ दिखती है",
      "फ़र्क़ पर फ़ैसला आपका — पहले सुधारें या पहले कार्यालय में पूछें",
    ],
    mismatchCta: "नमूना केस भरकर देखिए",
    ledgerTitle: "मिलान पत्रक",
    sample: "नमूना",
    ledgerYouLabel: "आपने बताया",
    ledgerYouValue: "“मैं जीवित हूँ।”",
    ledgerYouBadge: "आपकी बात",
    ledgerAnd: "और",
    ledgerPaperLabel: "काग़ज़ में लिखा है",
    ledgerPaperValue: "“सदस्य की स्थिति: ",
    ledgerPaperEm: "मृत",
    ledgerPaperBadge: "काग़ज़ से",
    ledgerResultTitle: "यही ग़लती सुधारनी है",
    ledgerResultBody: "अब आगे का रास्ता साफ़ है — रिकॉर्ड सुधारने का अनुरोध।",
    ledgerStamp: "ध्यान दें",
    printEyebrow: "छपाई के लिए तैयार",
    printTitle: "एक पन्ना कार्यालय के लिए, एक परिवार के लिए।",
    printLead:
      "आवेदन पत्र साफ़ हिंदी में, सिर्फ़ ज़रूरी बातों के साथ। उसके साथ एक पावती पर्ची और जेब में रखने लायक कार्ड — जिस पर अगली तारीख़ और हेल्पलाइन बड़े अक्षरों में लिखी हो।",
    printChecks: [
      "A4 पर सीधा प्रिंट, या एक क्लिक में PDF सेव",
      "पढ़ने-सुनने की पुष्टि के बाद ही प्रिंट के बटन खुलते हैं",
      "काले-सफ़ेद प्रिंटर पर भी साफ़, बिना भारी रंगों के",
    ],
    printCta: "अपना आवेदन तैयार कीजिए",
    ppTo: "सेवा में",
    ppOfficer: "जिला समाज कल्याण अधिकारी",
    ppSubject: "विषय: परिवार पहचान पत्र में गलत “मृत” प्रविष्टि सुधारने हेतु आवेदन",
    ppSign: "हस्ताक्षर",
    slipHead: "पावती पर्ची",
    slipFor: "परिवार के लिए",
    slipCase: "केस नंबर",
    slipNext: "अगली तारीख़",
    slipDate: "31 दिसंबर 2026",
    slipTear: "यहाँ से फाड़िए",
    trustSectionEyebrow: "भरोसा",
    trustSectionTitle: "भरोसा दावों से नहीं, तरीक़े से बनता है।",
    trustSectionLead:
      "जब रिकॉर्ड में आपकी ज़िंदगी दर्ज हो, तो हर वादा नाप-तोलकर करना चाहिए। ये चार बातें Vivus के तरीक़े की नींव हैं।",
    trustSectionCta: "सुरक्षा और भरोसा पूरा पढ़िए",
    faqEyebrow: "अक्सर पूछे सवाल",
    faqTitle: "जो मन में आ रहा है, पहले वही पूछिए।",
    faqLead:
      "सरकारी पोर्टल, डेटा, AI और गारंटी — इन चारों पर हमारी बात साफ़ है। बाक़ी सवालों के जवाब मदद पेज पर हैं।",
    faqMore: "सारे सवाल और जवाब देखिए",
    ctaEyebrow: "शुरुआत कीजिए",
    ctaTitle: "रिकॉर्ड सुधारने की पहली क़दम आज उठाइए।",
    ctaLead:
      "बोलकर बताइए या नमूना केस भरकर देखिए। आपकी जानकारी इसी फ़ोन में रहेगी और हर कदम पर आपकी मंज़ूरी लगेगी।",
    ctaBtn1: "केस शुरू कीजिए",
    ctaBtn2: "नमूना केस देखिए",
    folderTab: "पेंशन केस",
    folderStamp: "जीवित",
    reviewedLabel: "सामग्री की आख़िरी समीक्षा:",
    reviewedDate: "24 दिसंबर 2026",
    disclaimer: "Vivus स्वतंत्र टूल है, सरकारी पोर्टल नहीं।",
  },
  en: {
    langAttr: "en-IN",
    heroEyebrow: "Haryana · English · first pilot",
    h1a: "The record can be wrong.",
    h1b: "You are not.",
    heroLead:
      "Pension stopped? First, see what the record says. Vivus listens to your story and prepares a clear application letter for the office, a list of papers and the next steps — and stays with you until the pension reaches your account.",
    heroCta: "Start your case",
    heroCta2: "How it works",
    trustAria: "Why you can trust this",
    trust: ["Your data stays on this phone", "Not a government portal", "Every letter needs your approval"],
    stripAria: "What you get with Vivus",
    strip: ["Speak your complaint", "Match against the papers", "Print or PDF letter", "Track until the pension arrives"],
    stepsEyebrow: "A clear path",
    stepsTitle: "Four steps, all in one place",
    stepsLead:
      "Even between the paper runs and the “come back tomorrow”, your own record stays with you — that is what Vivus is for.",
    stepsMore: "Understand the full process and our safety rules",
    scrollEyebrow: "The whole journey at a glance",
    scrollSentences: [
      "You speak.",
      "We listen, understand and place every detail from your papers in front of you.",
      "You check it yourself, change what is wrong and approve it after reading.",
      "Only then is the application printed.",
      "And until the pension arrives, every date, every call and every receipt stays recorded with you.",
    ],
    scrollFootnote: "At every step the decision is yours — the technology only helps.",
    mismatchEyebrow: "Identity",
    mismatchTitle: "The paper says one thing. You say another.",
    mismatchLead:
      "The real problem is often hidden right here — the record shows you as “deceased” while you are sitting right there in front of it. Vivus brings this mismatch out clearly.",
    mismatchChecks: [
      "Every detail shows its source — “from the paper” or “you told us”",
      "Anything that does not match stands out on its own card",
      "The mismatch is yours to judge — correct it first, or ask at the office first",
    ],
    mismatchCta: "Try it with a sample case",
    ledgerTitle: "Matching sheet",
    sample: "Sample",
    ledgerYouLabel: "You told us",
    ledgerYouValue: "“I am alive.”",
    ledgerYouBadge: "Your statement",
    ledgerAnd: "and",
    ledgerPaperLabel: "The paper says",
    ledgerPaperValue: "“Member status: ",
    ledgerPaperEm: "deceased",
    ledgerPaperBadge: "From the paper",
    ledgerResultTitle: "This is the error to correct",
    ledgerResultBody: "The way ahead is clear now — a request to correct the record.",
    ledgerStamp: "Important",
    printEyebrow: "Ready to print",
    printTitle: "One page for the office, one for the family.",
    printLead:
      "An application in plain words, carrying only what is necessary. With it, a receipt slip and a pocket card — with your next date and the helpline printed in large type.",
    printChecks: [
      "Print straight on A4, or save as a PDF in one click",
      "Print buttons unlock only after you confirm you have read or listened",
      "Clear even on a black-and-white printer, without heavy colour",
    ],
    printCta: "Prepare your application",
    ppTo: "To",
    ppOfficer: "The District Social Welfare Officer",
    ppSubject: "Subject: Request to correct a wrongly recorded “deceased” entry in the Family ID card",
    ppSign: "Signature",
    slipHead: "Receipt slip",
    slipFor: "For the family",
    slipCase: "Case number",
    slipNext: "Next date",
    slipDate: "31 December 2026",
    slipTear: "Tear here",
    trustSectionEyebrow: "Trust",
    trustSectionTitle: "Trust is built by method, not by claims.",
    trustSectionLead:
      "When your life is what is written in a record, every promise should be weighed carefully. These four things are the foundation of how Vivus works.",
    trustSectionCta: "Read the full safety and trust page",
    faqEyebrow: "Frequently asked questions",
    faqTitle: "Whatever is on your mind, ask that first.",
    faqLead:
      "On government portals, data, AI and guarantees — we are plain about all four. The remaining questions are answered on the Help page.",
    faqMore: "See all questions and answers",
    ctaEyebrow: "Get started",
    ctaTitle: "Take the first step towards correcting the record today.",
    ctaLead:
      "Speak your story or try a sample case. Your details stay on this phone, and every step waits for your approval.",
    ctaBtn1: "Start your case",
    ctaBtn2: "See a sample case",
    folderTab: "Pension case",
    folderStamp: "Alive",
    reviewedLabel: "Content last reviewed:",
    reviewedDate: "24 December 2026",
    disclaimer: "Vivus is an independent tool, not a government portal.",
  },
} as const;

export function HomeContent({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const stepIcons = STEPS.map((s) => s.icon);
  const trustIcons = TRUST_CARDS.map((c) => c.icon);
  const faqItems = (lang === "en" ? FAQ_ITEMS_EN : FAQ_ITEMS).slice(0, 4);
  const hideHref = localePath(lang, "/kaise-kam-karta-hai");
  const helpFaqHref = localePath(lang, "/madad") + "#faq";
  const safetyHref = localePath(lang, "/suraksha");
  const heroTrustIcons = [LockKeyhole, ShieldCheck, FileCheck2];
  const stripIcons = [Mic, ListChecks, FileText, CalendarCheck2];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": `${SITE_URL}/#website`,
        url: SITE_URL,
        name: "Vivus",
        inLanguage: t.langAttr,
        description: lang === "en" ? SITE_DESCRIPTION_EN : SITE_DESCRIPTION,
      },
      {
        "@type": "WebApplication",
        name: "Vivus",
        url: `${SITE_URL}/case`,
        applicationCategory: "UtilitiesApplication",
        operatingSystem: lang === "en" ? "Modern web browser" : "आधुनिक वेब ब्राउज़र",
        inLanguage: t.langAttr,
        description:
          lang === "en"
            ? "Preparing a pension record correction, an application letter, a list of papers and tracking until the pension restarts — in simple language."
            : "हिंदी में पेंशन रिकॉर्ड सुधार की तैयारी, आवेदन पत्र, काग़ज़ों की सूची और पेंशन बहाल होने तक ट्रैकिंग।",
        isAccessibleForFree: true,
        offers: { "@type": "Offer", price: "0", priceCurrency: "INR" },
        publisher: { "@id": `${SITE_URL}/#website` },
      },
    ],
  };

  return (
    <div lang={lang}>
      <JsonLd data={jsonLd} />

      {/* Hero */}
      <section className="hero">
        <HeroTiles />
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="hero-eyebrow">
              <span className="pulse-dot" aria-hidden="true" />
              {t.heroEyebrow}
            </p>
            <h1>
              {t.h1a}
              <br />
              <span className="hero-underline">{t.h1b}</span>
            </h1>
            <HeroTicker lang={lang} />
            <p className="hero-lead">{t.heroLead}</p>
            <div className="hero-actions">
              <Link href={localePath(lang, "/case")} className="btn btn-primary btn-lg">
                {t.heroCta}
                <ArrowRight size={22} aria-hidden="true" />
              </Link>
              <Link href={hideHref} className="btn btn-secondary btn-lg">
                {t.heroCta2}
              </Link>
            </div>
            <ul className="hero-trust" aria-label={t.trustAria}>
              {t.trust.map((item, i) => {
                const Icon = heroTrustIcons[i];
                return (
                  <li key={item}>
                    <Icon size={20} aria-hidden="true" />
                    {item}
                  </li>
                );
              })}
            </ul>
          </div>
          <div className="hero-visual">
            <BlurReveal delay={0.15} y={22} amount={0.15}>
              <HeroArt lang={lang} />
            </BlurReveal>
          </div>
        </div>

        <div className="container">
          <ul className="hero-strip" aria-label={t.stripAria}>
            {t.strip.map((item, i) => {
              const Icon = stripIcons[i];
              return (
                <li key={item}>
                  <Icon size={21} aria-hidden="true" />
                  {item}
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      {/* Marquee strip — what Vivus helps with */}
      <ShowcaseMarquee lang={lang} />

      {/* Four steps */}
      <section className="section section-warm" id="char-kadam">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">{t.stepsEyebrow}</span>
            <h2>{t.stepsTitle}</h2>
            <p className="section-lead">{t.stepsLead}</p>
          </div>

          <ol className="steps-grid">
            {STEPS.map((step, i) => {
              const Icon = stepIcons[i];
              const copy = step[lang];
              return (
                <li className="step-card" key={step.no}>
                  <div className="step-card-top">
                    <span className="step-no">{step.no}</span>
                    <span className="step-icon" aria-hidden="true">
                      <Icon size={26} />
                    </span>
                  </div>
                  <h3>{copy.title}</h3>
                  <p>{copy.body}</p>
                  <p className="step-foot">
                    <Check size={17} aria-hidden="true" />
                    {copy.foot}
                  </p>
                </li>
              );
            })}
          </ol>

          <div className="center-cta">
            <Link href={hideHref} className="text-link">
              {t.stepsMore}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* Scroll-linked statement (GSAP ScrollTrigger) */}
      <ScrollHighlight
        key={lang}
        paperLang={lang}
        eyebrow={t.scrollEyebrow}
        sentences={[...t.scrollSentences]}
        footnote={t.scrollFootnote}
      />

      {/* Mismatch detective */}
      <section className="section section-white">
        <div className="container split-grid split-grid--center">
          <div className="split-copy">
            <span className="eyebrow">{t.mismatchEyebrow}</span>
            <h2>{t.mismatchTitle}</h2>
            <p className="lead-sm">{t.mismatchLead}</p>
            <ul className="feature-checks">
              {t.mismatchChecks.map((item) => (
                <li key={item}>
                  <Check size={20} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="split-actions">
              <Link href={localePath(lang, "/case") + "?demo=1"} className="btn btn-secondary">
                {t.mismatchCta}
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="ledger-wrap">
            <BlurReveal delay={0.05} y={20} amount={0.25}>
              <div className="ledger-card">
                <div className="ledger-head">
                  <span>
                    <FileCheck2 size={21} aria-hidden="true" />
                    {t.ledgerTitle}
                  </span>
                  <span className="tag-sample">{t.sample}</span>
                </div>

                <div className="ledger-row">
                  <span className="ledger-label">{t.ledgerYouLabel}</span>
                  <strong className="ledger-value">{t.ledgerYouValue}</strong>
                  <span className="source-badge source-badge--voice">
                    <Mic size={15} aria-hidden="true" />
                    {t.ledgerYouBadge}
                  </span>
                </div>

                <div className="ledger-divider">
                  <span>{t.ledgerAnd}</span>
                </div>

                <div className="ledger-row ledger-row--paper">
                  <span className="ledger-label">{t.ledgerPaperLabel}</span>
                  <strong className="ledger-value">
                    {t.ledgerPaperValue}
                    <em>{t.ledgerPaperEm}</em>”
                  </strong>
                  <span className="source-badge source-badge--paper">
                    <FileText size={15} aria-hidden="true" />
                    {t.ledgerPaperBadge}
                  </span>
                </div>

                <div className="ledger-result">
                  <span className="ledger-result-icon" aria-hidden="true">
                    <Check size={19} strokeWidth={3} />
                  </span>
                  <div>
                    <strong>{t.ledgerResultTitle}</strong>
                    <span>{t.ledgerResultBody}</span>
                  </div>
                </div>
              </div>
              <div className="ledger-stamp" aria-hidden="true">
                {t.ledgerStamp}
              </div>
            </BlurReveal>
          </div>
        </div>
      </section>

      {/* Print preview */}
      <section className="section section-warm">
        <div className="container split-grid split-grid--center split-grid--reverse">
          <BlurReveal className="print-preview" ariaHidden delay={0.1} y={24} amount={0.2}>
            <div className="pp-sheet pp-sheet--back" />
            <div className="pp-sheet">
              <div className="pp-head">
                <span className="pp-seal">V</span>
                <div>
                  <strong>{t.ppTo}</strong>
                  <span>{t.ppOfficer}</span>
                </div>
                <span className="pp-sample">{t.sample}</span>
              </div>
              <p className="pp-subject">{t.ppSubject}</p>
              <span className="pp-line" style={{ width: "94%" }} />
              <span className="pp-line" style={{ width: "100%" }} />
              <span className="pp-line" style={{ width: "88%" }} />
              <span className="pp-line" style={{ width: "97%" }} />
              <span className="pp-line" style={{ width: "72%" }} />
              <div className="pp-sign">
                <span>{t.ppSign}</span>
                <span className="pp-sign-line" />
              </div>
            </div>
            <div className="pp-slip">
              <div className="pp-slip-head">
                <span>{t.slipHead}</span>
                <span>{t.slipFor}</span>
              </div>
              <div className="pp-slip-row">
                <span>{t.slipCase}</span>
                <strong>VV-2026-014</strong>
              </div>
              <div className="pp-slip-row">
                <span>{t.slipNext}</span>
                <strong>{t.slipDate}</strong>
              </div>
              <div className="pp-dashes" />
              <span className="pp-tear">{t.slipTear}</span>
            </div>
          </BlurReveal>

          <div className="split-copy">
            <span className="eyebrow">{t.printEyebrow}</span>
            <h2>{t.printTitle}</h2>
            <p className="lead-sm">{t.printLead}</p>
            <ul className="feature-checks">
              {t.printChecks.map((item) => (
                <li key={item}>
                  <Check size={20} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="split-actions">
              <Link href={localePath(lang, "/case")} className="text-link">
                {t.printCta}
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Feature carousel + looping UI demos (Tailwind + Motion + Lottie) */}
      <ShowcaseSection lang={lang} />

      {/* Trust band */}
      <section className="section section-ink trust-band">
        <div className="container">
          <div className="section-heading center">
            <span className="eyebrow">{t.trustSectionEyebrow}</span>
            <h2>{t.trustSectionTitle}</h2>
            <p className="section-lead">{t.trustSectionLead}</p>
          </div>

          <div className="trust-grid">
            {TRUST_CARDS.map((card, i) => {
              const Icon = trustIcons[i];
              const copy = card[lang];
              return (
                <article className="trust-card" key={copy.title}>
                  <span className="trust-icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3>{copy.title}</h3>
                  <p>{copy.body}</p>
                </article>
              );
            })}
          </div>

          <div className="center-cta">
            <Link href={safetyHref} className="btn btn-light">
              {t.trustSectionCta}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      <TestimonialsSection lang={lang} />

      {/* FAQ preview */}
      <section className="section section-paper">
        <div className="container split-grid split-grid--faq">
          <div className="split-copy split-copy--sticky">
            <span className="eyebrow">{t.faqEyebrow}</span>
            <h2>{t.faqTitle}</h2>
            <p className="lead-sm">{t.faqLead}</p>
            <div className="split-actions">
              <Link href={helpFaqHref} className="text-link">
                {t.faqMore}
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>
          <FaqList items={faqItems} />
        </div>
      </section>

      {/* Final CTA */}
      <section className="section final-cta">
        <div className="container">
          <div className="cta-panel">
            <div className="cta-copy">
              <span className="eyebrow">{t.ctaEyebrow}</span>
              <h2>{t.ctaTitle}</h2>
              <p>{t.ctaLead}</p>
              <div className="hero-actions">
                <Link href={localePath(lang, "/case")} className="btn btn-primary btn-lg">
                  {t.ctaBtn1}
                  <ArrowRight size={22} aria-hidden="true" />
                </Link>
                <Link href={localePath(lang, "/case") + "?demo=1"} className="btn btn-secondary btn-lg">
                  {t.ctaBtn2}
                </Link>
              </div>
            </div>
            <div className="cta-art" aria-hidden="true">
              <div className="cta-folder">
                <span className="cta-folder-tab">{t.folderTab}</span>
                <span className="cta-folder-stamp">{t.folderStamp}</span>
                <span className="cta-folder-line" />
                <span className="cta-folder-line cta-folder-line--short" />
                <span className="cta-folder-pulse">
                  <svg viewBox="0 0 180 36" fill="none">
                    <path
                      d="M2 20H42L54 20L64 7L76 31L86 14L94 20H130L140 20L148 13L156 26L163 20H178"
                      stroke="currentColor"
                      strokeWidth="4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>
            </div>
          </div>
          <p className="cta-disclaimer">
            <ShieldCheck size={18} aria-hidden="true" />
            {t.reviewedLabel} {LAST_REVIEWED_ISO === "2026-12-24" ? t.reviewedDate : LAST_REVIEWED_ISO} ·{" "}
            {t.disclaimer} {lang === "en" ? SITE_TAGLINE_EN : SITE_TAGLINE}
          </p>
        </div>
      </section>
    </div>
  );
}

/** English site description + tagline, exported for metadata elsewhere. */
export const SITE_DESCRIPTION_EN =
  "Pension stopped? Record wrongly marked as ‘deceased’? Vivus listens to you and prepares an application for the office, a list of papers and a record until the pension restarts — in plain language.";
export const SITE_TAGLINE_EN = "The record can be wrong. You are not.";
