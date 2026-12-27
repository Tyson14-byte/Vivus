import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Clock3,
  FileSearch,
  HeartHandshake,
  MessageSquareText,
  Phone,
  PhoneCall,
  ShieldCheck,
  Sparkle,
  Trash2,
} from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { FaqList } from "@/components/site/FaqList";
import { JsonLd } from "@/components/site/JsonLd";
import { ContactForm } from "@/components/contact/ContactForm";
import { SahayakPanel } from "@/components/site/SahayakPanel";
import { FAQ_ITEMS, FAQ_ITEMS_EN } from "@/lib/faq";
import { localePath, type Lang } from "@/lib/i18n";
import {
  EMERGENCY_NUMBER,
  HELPLINES,
  LAST_REVIEWED,
  LAST_REVIEWED_EN,
  SUPPORT_EMAIL,
  SITE_URL,
} from "@/lib/site";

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
    langAttr: "hi-IN",
    jsonContactName: "मदद और संपर्क",
    path: "/madad",
    heroEyebrow: "मदद और संपर्क",
    heroTitle: "अटक जाएँ तो यहाँ से रास्ता मिलेगा।",
    heroLead:
      "पहले सरकारी हेल्पलाइन के नंबर देखिए, फिर Vivus सहायक से सवाल पूछिए, आम सवालों के जवाब पढ़िए, और नीचे Vivus टीम को संदेश भेजने का फ़ॉर्म। हर संदेश का अपना संदर्भ नंबर मिलता है।",
    crumb: "मदद",
    helpEyebrow: "पहले फ़ोन कीजिए",
    helpTitle: "सरकारी हेल्पलाइन के नंबर",
    helpLead:
      "कार्यालय जाने से पहले फ़ोन पर पूछ लेना बहुत काम आता है — कौन-से काग़ज़ चाहिए, किस दिन बैठक है और अभी क्या स्थिति है। नीचे दिए नंबर सार्वजनिक सरकारी स्रोतों से लिए गए हैं।",
    call: "कॉल कीजिए",
    emergencyLabel: EMERGENCY_NUMBER.label,
    emergencyNote: "सिर्फ़ तुरंत ख़तरे या आपात स्थिति में।",
    emergencyExtra: " पेंशन के सवालों के लिए इस नंबर पर न कॉल कीजिए।",
    prepTitle: "फ़ोन पर पूछने के लिए तैयार रखिए",
    prep: [
      "परिवार पहचान पत्र (PPP) नंबर और लाभार्थी का पूरा नाम",
      "पेंशन का प्रकार — वृद्धावस्था, विधवा या दिव्यांग",
      "आपका ज़िला और जिस कार्यालय में आवेदन देना है उसका नाम",
      "जो कहा जाए, उसे लिख लीजिए — तारीख़, कार्यालय, काग़ज़ और अगला कदम",
    ],
    faqEyebrow: "सवाल-जवाब",
    faqTitle: "जो सबसे ज़्यादा पूछा जाता है",
    faqLead:
      "ये जवाब Vivus के तरीक़े के बारे में हैं। सरकारी प्रक्रिया, शुल्क या समय-सीमा की पक्की जानकारी के लिए संबंधित कार्यालय या ऊपर दी गई हेल्पलाइन से बात कीजिए।",
    faqCta: "अपना सवाल लिखिए",
    faqReviewed: "जवाबों की आख़िरी समीक्षा:",
    contactEyebrow: "Vivus टीम को लिखिए",
    contactTitle: "सवाल, सुझाव या शिकायत — संदेश भेजिए",
    contactLead:
      "फ़ॉर्म भरने में एक मिनट लगेगा। संदेश सुरक्षित रूप से हमारे पास पहुँचेगा और आपको तुरंत एक संदर्भ नंबर मिलेगा।",
    sideAria: "संपर्क के बारे में जानकारी",
    stepsTitle: "संदेश भेजने पर क्या होता है?",
    steps: [
      "फ़ॉर्म की सुरक्षा जाँच होती है और संदेश हमारे सुरक्षित डेटाबेस में दर्ज होता है।",
      "स्क्रीन पर तुरंत संदर्भ नंबर दिखता है — जैसे VVS-7K2M9Q। उसे अपने पास लिख लीजिए।",
      "हम आपके दिए ईमेल या मोबाइल नंबर पर जवाब देने की कोशिश करते हैं। इस समय यह पायलट है, इसलिए जवाब में कुछ समय लग सकता है।",
    ],
    quickTitle: "जल्दी मदद चाहिए?",
    quickBody:
      "तुरंत जवाब के लिए सरकारी हेल्पलाइन पर कॉल करना बेहतर है। फ़ॉर्म का जवाब तुरंत नहीं आता और आपातकाल के लिए यह फ़ॉर्म नहीं है।",
    quickCall: (n: string) => `${n} पर कॉल कीजिए`,
    safeTitle: "क्या फ़ॉर्म में नहीं लिखना चाहिए?",
    safeBody:
      "OTP, ATM पिन, बैंक पासवर्ड, आधार OTP या किसी दूसरे व्यक्ति की निजी जानकारी फ़ॉर्म में न लिखिए। Vivus कभी OTP या पैसे नहीं माँगता।",
    emailTitle: "सीधे ईमेल कीजिए",
    emailPre: "चाहें तो ",
    emailPost: " पर भी लिख सकते हैं।",
    eraseTitle: "संदेश हटवाना है?",
    erasePre:
      "संदर्भ नंबर और “डेटा अनुरोध या शिकायत” विषय चुनकर फिर लिखिए — हम आपका पुराना संदेश हटा देंगे। अपने केस का डेटा हटाने के लिए ",
    eraseLink: "प्राइवेसी नीति",
    erasePost: " में बताया तरीक़ा देखिए।",
  },
  en: {
    langAttr: "en-IN",
    jsonContactName: "Help and contact",
    path: "/en/madad",
    heroEyebrow: "Help & contact",
    heroTitle: "If you are stuck, you will find a way forward here.",
    heroLead:
      "First see the government helpline numbers, then ask the Vivus Sahayak helper, read answers to common questions, and below, a form to message the Vivus team. Every message gets its own reference number.",
    crumb: "Help",
    helpEyebrow: "Call first",
    helpTitle: "Government helpline numbers",
    helpLead:
      "A phone call before going to the office helps a lot — which papers are needed, which day the office sits, and what the status is right now. The numbers below are taken from public government sources.",
    call: "Call now",
    emergencyLabel: "Emergency help",
    emergencyNote: "Only for immediate danger or emergencies.",
    emergencyExtra: " Please do not call this number for pension questions.",
    prepTitle: "Keep these ready for the phone call",
    prep: [
      "Family ID (PPP) number and the beneficiary’s full name",
      "Type of pension — old age, widow or disability",
      "Your district and the name of the office where you will apply",
      "Write down what you are told — date, office, papers and the next step",
    ],
    faqEyebrow: "Questions & answers",
    faqTitle: "The questions people ask most",
    faqLead:
      "These answers are about how Vivus works. For confirmed information on government procedure, fees or deadlines, speak to the concerned office or the helpline given above.",
    faqCta: "Write your question",
    faqReviewed: "Answers last reviewed:",
    contactEyebrow: "Write to the Vivus team",
    contactTitle: "A question, suggestion or complaint — send a message",
    contactLead:
      "Filling the form takes a minute. Your message reaches us securely and you get a reference number straight away.",
    sideAria: "Information about contacting us",
    stepsTitle: "What happens when you send a message?",
    steps: [
      "The form goes through a security check and the message is stored in our secure database.",
      "A reference number appears on screen immediately — for example VVS-7K2M9Q. Note it down.",
      "We try to reply to the email address or mobile number you gave. This is a pilot right now, so a reply may take some time.",
    ],
    quickTitle: "Need help quickly?",
    quickBody:
      "For an immediate answer, calling the government helpline is better. The form does not reply instantly, and it is not meant for emergencies.",
    quickCall: (n: string) => `Call ${n}`,
    safeTitle: "What should you not write in the form?",
    safeBody:
      "Do not write an OTP, ATM PIN, bank password, Aadhaar OTP or anyone else’s private information in the form. Vivus never asks for an OTP or money.",
    emailTitle: "Email us directly",
    emailPre: "If you prefer, you can also write to ",
    emailPost: ".",
    eraseTitle: "Want a message removed?",
    erasePre:
      "Write to us again with the reference number and choose the topic “Data request or complaint” — we will delete your earlier message. To erase your case data, see the method described in the ",
    eraseLink: "privacy policy",
    erasePost: ".",
  },
} as const;

export function HelpContent({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const helplines = lang === "en" ? HELPLINES_EN : HELPLINES;
  const faqs = lang === "en" ? FAQ_ITEMS_EN : FAQ_ITEMS;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "FAQPage",
        mainEntity: faqs.map((item) => ({
          "@type": "Question",
          name: item.q,
          acceptedAnswer: { "@type": "Answer", text: item.a },
        })),
      },
      {
        "@type": "ContactPage",
        name: t.jsonContactName,
        url: `${SITE_URL}${t.path}`,
        inLanguage: t.langAttr,
      },
    ],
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
      />

      <section className="section section-white" id="helplines">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <PhoneCall size={17} aria-hidden="true" />
              {t.helpEyebrow}
            </span>
            <h2>{t.helpTitle}</h2>
            <p className="section-lead">{t.helpLead}</p>
          </div>

          <div className="help-stack">
            {helplines.map((h) => (
              <a key={h.tel} href={`tel:${h.tel}`} className="help-card">
                <span className="help-card-icon" aria-hidden="true">
                  <Phone size={24} />
                </span>
                <span className="help-card-body">
                  <span className="help-card-label">{h.label}</span>
                  <strong className="help-card-number">{h.number}</strong>
                  <span className="help-card-note">{h.note}</span>
                </span>
                <span className="help-card-action" aria-hidden="true">
                  {t.call}
                  <ArrowRight size={18} />
                </span>
              </a>
            ))}

            <div className="help-card help-card--emergency">
              <span className="help-card-icon help-card-icon--emergency" aria-hidden="true">
                <AlertTriangle size={24} />
              </span>
              <span className="help-card-body">
                <span className="help-card-label">{t.emergencyLabel}</span>
                <strong className="help-card-number">{EMERGENCY_NUMBER.number}</strong>
                <span className="help-card-note">
                  {t.emergencyNote}
                  {t.emergencyExtra}
                </span>
              </span>
              <a
                href={`tel:${EMERGENCY_NUMBER.tel}`}
                className="btn btn-outline-danger btn-sm help-card-emergency-btn"
              >
                <Phone size={18} aria-hidden="true" />
                {t.call}
              </a>
            </div>
          </div>

          <div className="callout callout--info">
            <span className="callout-icon" aria-hidden="true">
              <FileSearch size={24} />
            </span>
            <div>
              <h3>{t.prepTitle}</h3>
              <ul>
                {t.prep.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="section section-white" id="sahayak">
        <div className="container">
          <SahayakPanel lang={lang} />
        </div>
      </section>

      <section className="section section-warm" id="faq">
        <div className="container split-grid split-grid--faq">
          <div className="split-copy split-copy--sticky">
            <span className="eyebrow">
              <MessageSquareText size={17} aria-hidden="true" />
              {t.faqEyebrow}
            </span>
            <h2>{t.faqTitle}</h2>
            <p className="lead-sm">{t.faqLead}</p>
            <div className="split-actions">
              <a href="#contact" className="btn btn-primary">
                {t.faqCta}
                <ArrowRight size={19} aria-hidden="true" />
              </a>
            </div>
            <p className="faq-reviewed">
              {t.faqReviewed} {lang === "en" ? LAST_REVIEWED_EN : LAST_REVIEWED}
            </p>
          </div>
          <FaqList items={faqs} />
        </div>
      </section>

      <section className="section section-white" id="contact">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <HeartHandshake size={17} aria-hidden="true" />
              {t.contactEyebrow}
            </span>
            <h2>{t.contactTitle}</h2>
            <p className="section-lead">{t.contactLead}</p>
          </div>

          <div className="contact-grid">
            <div className="contact-form-card">
              <ContactForm lang={lang} />
            </div>

            <aside className="contact-side" aria-label={t.sideAria}>
              <div className="contact-side-card">
                <h3>{t.stepsTitle}</h3>
                <ol className="contact-steps">
                  {t.steps.map((step, i) => (
                    <li key={i}>
                      <span>{i + 1}</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="contact-side-card contact-side-card--muted">
                <h3>
                  <Clock3 size={20} aria-hidden="true" />
                  {t.quickTitle}
                </h3>
                <p>{t.quickBody}</p>
                <a href={`tel:${HELPLINES[0].tel}`} className="text-link">
                  <Phone size={18} aria-hidden="true" />
                  {t.quickCall(HELPLINES[0].number)}
                </a>
              </div>

              <div className="contact-side-card contact-side-card--muted">
                <h3>
                  <ShieldCheck size={20} aria-hidden="true" />
                  {t.safeTitle}
                </h3>
                <p>{t.safeBody}</p>
              </div>

              {SUPPORT_EMAIL ? (
                <div className="contact-side-card contact-side-card--muted">
                  <h3>
                    <Sparkle size={20} aria-hidden="true" />
                    {t.emailTitle}
                  </h3>
                  <p>
                    {t.emailPre}
                    <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
                    {t.emailPost}
                  </p>
                </div>
              ) : null}

              <div className="contact-side-card contact-side-card--muted">
                <h3>
                  <Trash2 size={20} aria-hidden="true" />
                  {t.eraseTitle}
                </h3>
                <p>
                  {t.erasePre}
                  <Link href={localePath(lang, "/privacy") + "#case-data"}>{t.eraseLink}</Link>
                  {t.erasePost}
                </p>
              </div>
            </aside>
          </div>
        </div>
      </section>
    </div>
  );
}
