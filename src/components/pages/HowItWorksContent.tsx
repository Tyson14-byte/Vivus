import Link from "next/link";
import {
  ArrowRight,
  Bot,
  CalendarCheck2,
  Check,
  ClipboardList,
  FileCheck2,
  FileText,
  HeartHandshake,
  ListChecks,
  Mic,
  Printer,
  Scale,
  ScanLine,
  ShieldAlert,
  UserCheck,
  X,
} from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { JsonLd } from "@/components/site/JsonLd";
import { localePath, type Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

const FLOW = [
  {
    no: "1",
    icon: Mic,
    hi: {
      title: "अपनी बात बोलकर या लिखकर बताइए",
      time: "लगभग 2–3 मिनट",
      body: [
        "माइक दबाकर अपनी भाषा में बताइए — क्या हुआ, कब से पेंशन नहीं आई, और काग़ज़ में क्या लिखा दिखा। ज़्यादा से ज़्यादा 30 सेकंड की आवाज़ काफ़ी है।",
        "माइक इस्तेमाल नहीं करना चाहते? नीचे लिखकर बताने का विकल्प हमेशा मौजूद है। नमूना केस भी एक क्लिक में खुल जाता है।",
        "हम सिर्फ़ वही जानकारी आगे बढ़ाते हैं जो आपने साफ़ बताई हो। कोई चीज़ अनुमान से नहीं भरी जाती।",
      ],
    },
    en: {
      title: "Tell your story by speaking or writing",
      time: "About 2–3 minutes",
      body: [
        "Press the mic and say what happened, since when the pension has not come, and what you saw written in the papers — in your own language. A voice note of up to 30 seconds is enough.",
        "Prefer not to use the mic? The option to type it below is always there. A sample case also opens in one click.",
        "We carry forward only what you have clearly stated. Nothing is filled in by guesswork.",
      ],
    },
  },
  {
    no: "2",
    icon: ScanLine,
    hi: {
      title: "काग़ज़ से मिलाइए — फ़र्क़ साफ़-साफ़ देखिए",
      time: "लगभग 2 मिनट",
      body: [
        "स्क्रीन पर हर जानकारी के आगे लिखा होता है कि वह कहाँ से आई — “काग़ज़ से” या “आपने बताया”। ग़लत हो तो उसी जगह बदल दीजिए।",
        "अगर काग़ज़ में आपकी स्थिति “मृत” दिखी और आपने कहा कि आप जीवित हैं, तो Vivus एक अलग मिलान कार्ड में यह फ़र्क़ दिखाता है।",
        "फ़र्क़ पर फ़ैसला आपका: “रिकॉर्ड सुधारने का आवेदन बनाइए” या “पहले कार्यालय से पुष्टि करनी है” — दोनों के लिए पत्र का अलग, साफ़ भाषा वाला रूप तैयार है।",
      ],
    },
    en: {
      title: "Match it against the papers — see the mismatch clearly",
      time: "About 2 minutes",
      body: [
        "On screen, every detail says where it came from — “from the paper” or “you told us”. If something is wrong, change it right there.",
        "If the paper showed your status as “deceased” and you said you are alive, Vivus shows that mismatch on a separate matching card.",
        "The mismatch is yours to judge: “prepare an application to correct the record” or “first confirm at the office” — both have their own clear, plain-language version of the letter.",
      ],
    },
  },
  {
    no: "3",
    icon: Printer,
    hi: {
      title: "पत्र पढ़िए या सुनिए, फिर प्रिंट या PDF कीजिए",
      time: "लगभग 3 मिनट",
      body: [
        "कार्यालय के लिए A4 आवेदन पत्र तैयार होता है — सिर्फ़ आपकी जानकारी और तय टेम्पलेट की भाषा के साथ। कोई सरकारी फ़ॉर्म या मुहर नहीं।",
        "पत्र को पढ़कर या “सुनिए” से सुनकर पुष्टि कीजिए। जब तक आप पुष्टि नहीं करते, प्रिंट के बटन खुलते ही नहीं।",
        "एक ही प्रिंट में दो चीज़ें: कार्यालय के लिए आवेदन, और परिवार के लिए पावती पर्ची व जेब का कार्ड जिस पर अगली तारीख़ और हेल्पलाइन लिखी हो।",
      ],
    },
    en: {
      title: "Read or listen to the letter, then print it or save a PDF",
      time: "About 3 minutes",
      body: [
        "An A4 application letter is prepared for the office — using only your details and the wording of a fixed template. No official form and no official seal.",
        "Confirm the letter after reading it, or by listening to it with “Listen”. Until you confirm, the print buttons do not unlock at all.",
        "One print gives you two things: the application for the office, and a receipt slip and pocket card for the family, with the next date and the helpline written on it.",
      ],
    },
  },
  {
    no: "4",
    icon: CalendarCheck2,
    hi: {
      title: "जमा कीजिए और पेंशन आने तक हिसाब रखिए",
      time: "पूरे केस के दौरान",
      body: [
        "पत्र आप ख़ुद कार्यालय में जमा करते हैं। Vivus आपकी ओर से कोई पोर्टल अपने आप सबमिट नहीं करता और किसी अधिकारी से संपर्क नहीं करता।",
        "जमा करने की तारीख़, कार्यालय का नाम और संदर्भ नंबर दर्ज कीजिए। रसीद या नंबर न मिले तो “नहीं मिला” चुनिए — फिर भी आपका हिसाब चलता रहेगा।",
        "हर फ़ोन, कार्यालय-मुलाक़ात या ऑनलाइन बातचीत लिखिए और अगली तारीख़ तय कीजिए। कैलेंडर रिमाइंडर डाउनलोड कीजिए। केस तभी बंद होगा जब आप कहेंगे कि पेंशन खाते में आ गई है।",
      ],
    },
    en: {
      title: "Submit it, and keep track until the pension arrives",
      time: "Through the whole case",
      body: [
        "You submit the letter at the office yourself. Vivus never submits anything to any portal on your behalf and never contacts any officer.",
        "Record the submission date, the office name and the reference number. If you did not get a receipt or number, choose “not received” — your record still keeps moving.",
        "Write down every phone call, office visit or online conversation and set the next date. Download a calendar reminder. The case closes only when you say the pension has reached your account.",
      ],
    },
  },
] as const;

const ROLES = [
  {
    icon: Bot,
    tone: "ai",
    hi: {
      title: "AI सिर्फ़ सुनता और समझता है",
      does: [
        "आपकी आवाज़ को लिखता है (जब सर्वर की AI सेवा चालू हो)",
        "कहानी से सिर्फ़ वही तथ्य निकालता है जो आपने साफ़ बताए हों",
        "जो भेजा जाए, उसे पढ़कर सुनाता है",
      ],
      never: ["अगला कदम तय करना", "काग़ज़, शुल्क, अधिकारी या समय-सीमा बताना", "पत्र की कानूनी भाषा लिखना"],
    },
    en: {
      title: "AI only listens and understands",
      does: [
        "Writes down your voice (when the server’s AI service is on)",
        "Extracts only the facts you clearly stated from your story",
        "Reads aloud what is sent to it",
      ],
      never: ["Deciding the next step", "Stating papers, fees, officers or deadlines", "Writing the legal wording of the letter"],
    },
  },
  {
    icon: Scale,
    tone: "rules",
    hi: {
      title: "नियम और टेम्पलेट तय करते हैं",
      does: [
        "किस स्थिति में कौन-सा कदम दिखेगा",
        "पत्र में कौन-सी पंक्तियाँ जाएँगी — पहले से जाँचा हुआ हिंदी टेम्पलेट",
        "अगली याद दिलाने की तारीख़ का सुझाव (आप बदल सकते हैं)",
      ],
      never: ["कोई नया फ़ॉर्म, शुल्क, अधिकारी या क़ानूनी समय-सीमा गढ़ना", "सरकारी फ़ैसला या गारंटी देना"],
    },
    en: {
      title: "Rules and templates decide",
      does: [
        "Which step appears in which situation",
        "Which lines go into the letter — from a pre-checked template",
        "A suggested date for the next reminder (you can change it)",
      ],
      never: ["Inventing any new form, fee, officer or legal deadline", "Giving a government decision or a guarantee"],
    },
  },
  {
    icon: UserCheck,
    tone: "user",
    hi: {
      title: "फ़ैसला और मंज़ूरी आपकी",
      does: [
        "हर जानकारी मिलाकर, बदलकर आगे बढ़ाना",
        "पत्र पढ़कर या सुनकर मंज़ूरी देना",
        "कार्यालय में जमा करना और हर बातचीत दर्ज करना",
        "केस बंद करना — सिर्फ़ पेंशन आने की पुष्टि पर",
      ],
      never: ["बिना आपकी मंज़ूरी कुछ आगे बढ़ाना"],
    },
    en: {
      title: "The decision and approval are yours",
      does: [
        "Moving ahead after matching and changing every detail",
        "Approving the letter after reading or listening to it",
        "Submitting at the office and recording every conversation",
        "Closing the case — only on confirming the pension has arrived",
      ],
      never: ["Moving anything forward without your approval"],
    },
  },
] as const;

const NOT_DOES = [
  "कोई सरकारी पोर्टल या विभाग नहीं — हम आपकी ओर से ऑनलाइन आवेदन जमा नहीं करते।",
  "आधार सत्यापन, ई-साइन या पेमेंट नहीं — कोई शुल्क नहीं लिया जाता और किसी सरकारी शुल्क की जानकारी नहीं दी जाती।",
  "कानूनी सलाह नहीं — हम सिर्फ़ आपकी बात को साफ़ हिंदी में पत्र और सूची में बदलते हैं।",
  "नतीजे की गारंटी नहीं — रिकॉर्ड सुधारने या पेंशन बहाल करने का फ़ैसला संबंधित कार्यालय करता है।",
  "कोई बनावटी समीक्षा, बनावटी आँकड़े या बनावटी पुरस्कार नहीं।",
];

const NOT_DOES_EN = [
  "Not a government portal or department — we do not submit any online application on your behalf.",
  "No Aadhaar verification, e-sign or payments — we charge nothing and do not state any official fee.",
  "Not legal advice — we only turn your story into a letter and a list in clear language.",
  "No guarantee of outcome — the decision to correct the record or restart the pension rests with the concerned office.",
  "No made-up reviews, made-up statistics or made-up awards.",
];

const COPY = {
  hi: {
    langAttr: "hi-IN",
    jsonName: "Vivus से पेंशन रिकॉर्ड सुधार की तैयारी कैसे करें",
    jsonDesc:
      "आवाज़ या लिखकर शिकायत दर्ज कीजिए, काग़ज़ से मिलान कीजिए, आवेदन पत्र पढ़कर प्रिंट कीजिए और पेंशन बहाल होने तक हिसाब रखिए।",
    path: "/kaise-kam-karta-hai",
    heroEyebrow: "कैसे काम करता है",
    heroTitle: "चार कदम, और हर कदम पर आपका नियंत्रण।",
    heroLead:
      "Vivus कोई जादू नहीं करता। वह आपकी बात को ध्यान से सुनता है, काग़ज़ से मिलाता है, कार्यालय के लिए साफ़ पत्र तैयार करता है और पेंशन आने तक आपका अपना हिसाब रखता है।",
    crumb: "कैसे काम करता है",
    ctaStart: "केस शुरू कीजिए",
    ctaDemo: "नमूना केस देखिए",
    flowEyebrow: "पूरा रास्ता",
    flowTitle: "शुरुआत से पेंशन बहाल होने तक",
    flowLead:
      "हर कदम पर आपको पता रहेगा कि अभी क्या हो रहा है, आगे क्या करना है और आपकी जानकारी कहाँ है।",
    flowEndStrong: "आख़िरी कदम सिर्फ़ आपके पास है:",
    flowEndBody:
      "जब पासबुक में पेंशन दिखे, तभी आप केस बंद करते हैं। जब तक ऐसा नहीं होता, केस खुला और अगली तारीख़ की याद बनी रहती है।",
    rolesEyebrow: "साफ़ बँटवारा",
    rolesTitle: "AI, नियम और आप — कौन क्या तय करता है?",
    rolesLead:
      "यही Vivus की रीढ़ है। AI को कभी भी सरकारी कदम, फ़ॉर्म, शुल्क या समय-सीमा तय करने की छूट नहीं है।",
    does: "यह करता है",
    never: "यह कभी नहीं",
    honestEyebrow: "ईमानदारी से",
    notTitle: "Vivus क्या नहीं करता",
    notLead:
      "भरोसा उसी बात से बनता है जो साफ़-साफ़ बताई जाए — ख़ासकर तब, जब बात आपकी पेंशन और आपके काग़ज़ों की हो।",
    safetyLink: "सुरक्षा और भरोसे के नियम पढ़िए",
    stack: [
      { title: "काग़ज़ों की सूची", sub: "सुझाव — पक्की सूची कार्यालय से" },
      { title: "आवेदन पत्र", sub: "तय टेम्पलेट, आपकी जानकारी" },
      { title: "पावती पर्ची और जेब का कार्ड", sub: "अगली तारीख़ और हेल्पलाइन" },
      { title: "याद दिलाने का कैलेंडर", sub: "आपके फ़ोन के कैलेंडर में" },
    ],
    bottomTitle: "तैयार हैं? पहला कदम आसान है।",
    bottomLead:
      "अपनी बात बोलकर बताइए या नमूना केस से शुरू कीजिए। कुछ भी अपने आप सर्वर पर नहीं जाता — केस आपके इसी ब्राउज़र में बनता है।",
    bottomAsk: "पहले सवाल पूछिए",
  },
  en: {
    langAttr: "en-IN",
    jsonName: "How to prepare a pension record correction with Vivus",
    jsonDesc:
      "Record your complaint by voice or writing, match it against the papers, read and print the application letter, and keep track until the pension restarts.",
    path: "/en/kaise-kam-karta-hai",
    heroEyebrow: "How it works",
    heroTitle: "Four steps, and you are in control at every one.",
    heroLead:
      "Vivus does not do magic. It listens carefully to your story, matches it against the papers, prepares a clear letter for the office and keeps your own record until the pension arrives.",
    crumb: "How it works",
    ctaStart: "Start your case",
    ctaDemo: "See a sample case",
    flowEyebrow: "The whole path",
    flowTitle: "From the first step to the pension restarting",
    flowLead:
      "At every step you will know what is happening now, what to do next and where your information lives.",
    flowEndStrong: "The last step belongs only to you:",
    flowEndBody:
      "You close the case only when you see the pension in your passbook. Until then, the case stays open and keeps reminding you of the next date.",
    rolesEyebrow: "A clear division",
    rolesTitle: "AI, rules and you — who decides what?",
    rolesLead:
      "This is the backbone of Vivus. AI is never allowed to decide a government step, form, fee or deadline.",
    does: "It does this",
    never: "It never does this",
    honestEyebrow: "In all honesty",
    notTitle: "What Vivus does not do",
    notLead:
      "Trust is built by what is stated plainly — especially when it concerns your pension and your papers.",
    safetyLink: "Read the safety and trust rules",
    stack: [
      { title: "List of papers", sub: "A suggestion — the final list comes from the office" },
      { title: "Application letter", sub: "Fixed template, your details" },
      { title: "Receipt slip and pocket card", sub: "Next date and helpline" },
      { title: "Reminder calendar", sub: "In your phone’s calendar" },
    ],
    bottomTitle: "Ready? The first step is easy.",
    bottomLead:
      "Tell your story by voice or start with a sample case. Nothing goes to a server on its own — the case is created in this very browser.",
    bottomAsk: "Ask a question first",
  },
} as const;

const STACK_ICONS = [ListChecks, FileText, FileCheck2, CalendarCheck2];

export function HowItWorksContent({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const flowIcons = FLOW.map((f) => f.icon);
  const roleIcons = ROLES.map((r) => r.icon);
  const notDoes = lang === "en" ? NOT_DOES_EN : NOT_DOES;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "HowTo",
    name: t.jsonName,
    inLanguage: t.langAttr,
    description: t.jsonDesc,
    url: `${SITE_URL}${t.path}`,
    step: FLOW.map((f) => ({
      "@type": "HowToStep",
      position: Number(f.no),
      name: f[lang].title,
      text: f[lang].body[0],
    })),
  };

  return (
    <div lang={lang}>
      <JsonLd data={jsonLd} />
      <PageHero
        lang={lang}
        eyebrow={t.heroEyebrow}
        title={t.heroTitle}
        lead={t.heroLead}
        breadcrumb={[{ href: t.path, label: t.crumb }]}
      >
        <div className="page-hero-actions">
          <Link href={localePath(lang, "/case")} className="btn btn-primary btn-lg">
            {t.ctaStart}
            <ArrowRight size={21} aria-hidden="true" />
          </Link>
          <Link href={localePath(lang, "/case") + "?demo=1"} className="btn btn-secondary btn-lg">
            {t.ctaDemo}
          </Link>
        </div>
      </PageHero>

      <section className="section section-white">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <ClipboardList size={17} aria-hidden="true" />
              {t.flowEyebrow}
            </span>
            <h2>{t.flowTitle}</h2>
            <p className="section-lead">{t.flowLead}</p>
          </div>

          <ol className="flow-list">
            {FLOW.map((step, i) => {
              const Icon = flowIcons[i];
              const copy = step[lang];
              return (
                <li className="flow-step" key={step.no}>
                  <div className="flow-rail" aria-hidden="true">
                    <span className="flow-num">{step.no}</span>
                  </div>
                  <div className="flow-card">
                    <div className="flow-card-head">
                      <span className="flow-icon" aria-hidden="true">
                        <Icon size={26} />
                      </span>
                      <div>
                        <h3>{copy.title}</h3>
                        <span className="flow-time">{copy.time}</span>
                      </div>
                    </div>
                    {copy.body.map((p) => (
                      <p key={p}>{p}</p>
                    ))}
                  </div>
                </li>
              );
            })}
          </ol>

          <div className="flow-end">
            <span className="flow-end-mark" aria-hidden="true">
              <HeartHandshake size={24} />
            </span>
            <p>
              <strong>{t.flowEndStrong}</strong> {t.flowEndBody}
            </p>
          </div>
        </div>
      </section>

      <section className="section section-warm" id="kaun-kya">
        <div className="container">
          <div className="section-heading center">
            <span className="eyebrow">{t.rolesEyebrow}</span>
            <h2>{t.rolesTitle}</h2>
            <p className="section-lead">{t.rolesLead}</p>
          </div>

          <div className="role-grid">
            {ROLES.map((role, i) => {
              const Icon = roleIcons[i];
              const copy = role[lang];
              return (
                <article className={`role-card role-card--${role.tone}`} key={copy.title}>
                  <span className="role-icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3>{copy.title}</h3>
                  <p className="role-sub">{t.does}</p>
                  <ul className="role-list role-list--do">
                    {copy.does.map((item) => (
                      <li key={item}>
                        <Check size={18} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                  <p className="role-sub">{t.never}</p>
                  <ul className="role-list role-list--never">
                    {copy.never.map((item) => (
                      <li key={item}>
                        <X size={18} aria-hidden="true" />
                        {item}
                      </li>
                    ))}
                  </ul>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-white">
        <div className="container split-grid split-grid--center">
          <div className="split-copy">
            <span className="eyebrow">
              <ShieldAlert size={17} aria-hidden="true" />
              {t.honestEyebrow}
            </span>
            <h2>{t.notTitle}</h2>
            <p className="lead-sm">{t.notLead}</p>
            <ul className="feature-checks feature-checks--x">
              {notDoes.map((item) => (
                <li key={item}>
                  <X size={20} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
            <div className="split-actions">
              <Link href={localePath(lang, "/suraksha")} className="text-link">
                {t.safetyLink}
                <ArrowRight size={19} aria-hidden="true" />
              </Link>
            </div>
          </div>

          <div className="paper-stack" aria-hidden="true">
            {t.stack.map((item, i) => {
              const Icon = STACK_ICONS[i];
              return (
                <div className={`paper-stack-item paper-stack-item--${i + 1}`} key={item.title}>
                  <Icon size={24} />
                  <div>
                    <strong>{item.title}</strong>
                    <span>{item.sub}</span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-warm">
        <div className="container">
          <div className="cta-panel cta-panel--plain">
            <div className="cta-copy">
              <h2>{t.bottomTitle}</h2>
              <p>{t.bottomLead}</p>
              <div className="hero-actions">
                <Link href={localePath(lang, "/case")} className="btn btn-primary btn-lg">
                  {t.ctaStart}
                  <ArrowRight size={21} aria-hidden="true" />
                </Link>
                <Link href={localePath(lang, "/madad")} className="btn btn-secondary btn-lg">
                  {t.bottomAsk}
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
