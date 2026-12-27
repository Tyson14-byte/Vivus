import { FAQ_ITEMS, FAQ_ITEMS_EN } from "@/lib/faq";
import type { Lang } from "@/lib/i18n";

/**
 * Curated knowledge corpus for Sahayak (grounded Q&A). Every entry is Vivus's
 * own reviewed content — FAQ answers plus three safety/data-flow facts — so the
 * assistant can only repeat what is already published, with a source link.
 * No government procedure, fee, form, officer or deadline is added here.
 */
export interface KnowledgeDoc {
  id: string;
  lang: Lang;
  title: string;
  text: string;
  kind: "faq" | "safety";
  /** 1-based question number for FAQ docs. */
  faqNumber?: number;
}

const SAFETY_DOCS: Record<Lang, Array<{ title: string; text: string }>> = {
  hi: [
    {
      title: "काग़ज़ की फ़ोटो कहाँ जाती है?",
      text: "फ़ोटो आपके ब्राउज़र में ही छोटी बनती है और उसका छिपा डेटा (EXIF/GPS) हट जाता है। जब तक आप ख़ुद “AI से पढ़वाइए” नहीं दबाते, फ़ोटो किसी सर्वर पर नहीं जाती। बटन दबाने पर फ़ोटो Sarvam AI (Document AI) को भेजी जाती है ताकि जानकारी का मसौदा मिल सके; Vivus उसे अपने सर्वर पर सेव नहीं करता। AI से मिली जानकारी आपकी स्क्रीन पर दिखती है और आपकी मंज़ूरी के बाद ही फ़ॉर्म में भरती है।",
    },
    {
      title: "मेरी आवाज़ और बातचीत कहाँ जाती है?",
      text: "माइक दबाने पर आपकी आवाज़ का क्लिप (30 सेकंड तक) Sarvam AI (Dictate या Saaras) को भेजा जाता है ताकि उसे लिखा जा सके। आपकी कहानी का पाठ Sarvam 105B को भेजा जा सकता है ताकि सिर्फ़ बताई हुई जानकारी निकले। “सुनिए” दबाने पर पाठ Sarvam TTS (Bulbul) को भेजा जाता है। ये सब वैकल्पिक हैं; Sarvam कुंजी सेट न होने पर ये सुविधाएँ बंद रहती हैं और आपका डेटा Sarvam तक नहीं जाता।",
    },
    {
      title: "क्या Vivus मेरी ओर से कुछ जमा करता है या शुल्क बताता है?",
      text: "नहीं। Vivus कोई सरकारी पोर्टल नहीं है, कुछ भी अपने आप जमा नहीं करता, और सरकारी शुल्क, समय-सीमा, अधिकारी या फ़ॉर्म की पक्की जानकारी नहीं बताता। कौन-सा कदम अगला है, कौन-से काग़ज़ चाहिए और पत्र में क्या लिखा जाएगा — यह नियम और तय टेम्पलेट तय करते हैं। शुल्क, काग़ज़ और समय-सीमा की पुष्टि कार्यालय या सरकारी हेल्पलाइन (0172-2715090) से कीजिए।",
    },
    {
      title: "AI अनुवाद और AI सहायक की हद क्या है?",
      text: "काग़ज़ या पत्र का अनुवाद Mayura (Sarvam Translate) से होता है और सहायक के जवाब सिर्फ़ Vivus के अपने पन्नों की जानकारी से बनते हैं। दोनों AI से तैयार होते हैं — अनुवाद कार्यालय में मूल काग़ज़ से मिलाकर देखिए, और किसी भी जवाब को सरकारी आदेश न मानिए। जहाँ भरोसेमंद जवाब न मिले, वहाँ सहायक साफ़ बता देता है।",
    },
  ],
  en: [
    {
      title: "Where does a paper photo go?",
      text: "The photo is resized in your browser and its hidden data (EXIF/GPS) is removed. It never leaves your device unless you yourself press “Read with AI”. That button sends the photo to Sarvam AI (Document AI) to draft the details; Vivus does not store it on its server. What AI extracts appears on your screen and is filled into the form only after you approve it.",
    },
    {
      title: "Where do my voice and story go?",
      text: "When you press the mic, your voice clip (up to 30 seconds) is sent to Sarvam AI (Dictate or Saaras) to be written down. Your story text may be sent to Sarvam 105B to pull out only the facts you stated. When you press “Listen”, the text is sent to Sarvam TTS (Bulbul). All of this is optional: if no Sarvam key is set, these features stay off and your data does not reach Sarvam.",
    },
    {
      title: "Does Vivus submit anything for me or state any fee?",
      text: "No. Vivus is not a government portal, submits nothing automatically, and gives no confirmed government fee, deadline, officer or form. Which step comes next, which papers are suggested and what the letter says are decided by rules and fixed templates. Confirm fees, papers and deadlines with the office or the government helpline (0172-2715090).",
    },
    {
      title: "What are the limits of AI translation and the AI helper?",
      text: "A paper or letter is translated with Mayura (Sarvam Translate), and the helper’s answers are built only from Vivus’s own pages. Both are AI-generated — check a translation against the original paper at the office, and never treat an answer as an official order. Where no reliable answer is found, the helper says so clearly.",
    },
  ],
};

function buildDocs(): KnowledgeDoc[] {
  const docs: KnowledgeDoc[] = [];
  for (const lang of ["hi", "en"] as const) {
    const faqs = lang === "hi" ? FAQ_ITEMS : FAQ_ITEMS_EN;
    faqs.forEach((item, index) => {
      docs.push({
        id: `${lang}-faq-${index + 1}`,
        lang,
        title: item.q,
        text: item.a,
        kind: "faq",
        faqNumber: index + 1,
      });
    });
    SAFETY_DOCS[lang].forEach((item, index) => {
      docs.push({
        id: `${lang}-safety-${index + 1}`,
        lang,
        title: item.title,
        text: item.text,
        kind: "safety",
      });
    });
  }
  return docs;
}

export const KNOWLEDGE_DOCS: KnowledgeDoc[] = buildDocs();

const DOC_INDEX = new Map(KNOWLEDGE_DOCS.map((doc) => [doc.id, doc]));

export function knowledgeDocById(id: string): KnowledgeDoc | undefined {
  return DOC_INDEX.get(id);
}

/** Public path + label for citing a knowledge source on the page. */
export function knowledgeSourceLink(
  id: string,
  lang: Lang = "hi",
): { href: string; label: string } | null {
  const doc = DOC_INDEX.get(id);
  if (!doc) return null;
  if (doc.kind === "faq") {
    return {
      href: `${lang === "en" ? "/en/madad" : "/madad"}#faq`,
      label: lang === "en" ? `Common question ${doc.faqNumber}` : `आम सवाल ${doc.faqNumber}`,
    };
  }
  return {
    href: `${lang === "en" ? "/en/suraksha" : "/suraksha"}#data-flow`,
    label: lang === "en" ? "Safety & data flow" : "सुरक्षा और डेटा",
  };
}
