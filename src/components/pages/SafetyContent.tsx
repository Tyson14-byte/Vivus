import Link from "next/link";
import {
  ArrowRight,
  Bot,
  Check,
  CloudOff,
  Database,
  EyeOff,
  FileLock2,
  KeyRound,
  LockKeyhole,
  Mail,
  MessageSquareWarning,
  ScanLine,
  Server,
  ShieldAlert,
  ShieldCheck,
  Smartphone,
  Trash2,
} from "lucide-react";
import { PageHero } from "@/components/site/PageHero";
import { JsonLd } from "@/components/site/JsonLd";
import { localePath, type Lang } from "@/lib/i18n";
import { SITE_URL } from "@/lib/site";

const DATA_CARDS = [
  {
    icon: Smartphone,
    tone: "teal",
    hi: {
      title: "आपका केस — इसी फ़ोन में",
      body: [
        "नाम, पता, PPP नंबर, काग़ज़ की फ़ोटो, पत्र की पुष्टि, जमा करने की तारीख़ और बातचीत का हिसाब — सब कुछ आपके ब्राउज़र की अपनी स्टोरेज में रहता है।",
        "यह जानकारी Vivus के सर्वर पर नहीं भेजी जाती और न ही हमारे पास उसका कोई खाता बनता है। इसलिए दूसरे फ़ोन या दूसरे ब्राउज़र में केस अपने आप नहीं दिखता।",
      ],
      foot: "केस मिटाने के लिए केस पेज पर “यह केस हटाइए” बटन है — या ब्राउज़र का डेटा साफ़ कीजिए।",
    },
    en: {
      title: "Your case — on this phone only",
      body: [
        "Your name, address, PPP number, photos of papers, confirmation of the letter, submission date and conversation notes — everything stays in your own browser storage.",
        "This information is not sent to Vivus’s server, and no account is created for it with us. That is why the case does not appear automatically on another phone or browser.",
      ],
      foot: "To erase the case, use the “Remove this case” button on the case page — or clear your browser data.",
    },
  },
  {
    icon: Mail,
    tone: "marigold",
    hi: {
      title: "संपर्क फ़ॉर्म — हमारे सर्वर पर",
      body: [
        "जब आप मदद पेज का फ़ॉर्म भरते हैं, तभी आपका नाम, ईमेल या मोबाइल नंबर, विषय और संदेश हमारे सर्वर के डेटाबेस में सुरक्षित होता है।",
        "हम सिर्फ़ उसी का जवाब देने और साइट की गड़बड़ियाँ सुधारने में इस्तेमाल करते हैं। आपका संदेश किसी तीसरे पक्ष को नहीं बेचा जाता।",
      ],
      foot: "अपना संदेश हटवाना हो तो संदर्भ नंबर के साथ फ़ॉर्म से फिर लिखिए — हम उसे हटा देंगे।",
    },
    en: {
      title: "The contact form — on our server",
      body: [
        "Only when you fill in the form on the Help page, your name, email or mobile number, topic and message are saved in our server’s database.",
        "We use it only to reply to you and to fix problems with the site. Your message is never sold to any third party.",
      ],
      foot: "If you want your message removed, write to us again through the form with the reference number — we will delete it.",
    },
  },
  {
    icon: EyeOff,
    tone: "ink",
    hi: {
      title: "काग़ज़ की फ़ोटो — सिर्फ़ आपकी स्क्रीन पर",
      body: [
        "फ़ोटो चुनने पर वह आपके ही ब्राउज़र में जाँची जाती है (असली JPG, PNG या WebP है या नहीं) और फिर कैनवास पर दोबारा बनाई जाती है।",
        "इस दौरान फ़ोटो का EXIF/GPS जैसा छिपा डेटा हट जाता है और फ़ाइल हल्की हो जाती है। फ़ोटो अपने आप किसी सर्वर पर अपलोड नहीं होती — केस पेज पर “AI से पढ़वाइए” दबाने पर ही वह Sarvam को जाती है।",
      ],
      foot: "इसलिए फ़ोटो में दिखने वाली जानकारी को कार्यालय जाने से पहले अपने फ़ोन पर ही मिलाकर देखिए।",
    },
    en: {
      title: "Photos of papers — on your screen only",
      body: [
        "When you pick a photo, it is checked inside your own browser (whether it is a real JPG, PNG or WebP) and then redrawn on a canvas.",
        "In the process, hidden data such as EXIF/GPS is removed and the file becomes lighter. The photo is never uploaded by itself — it goes to Sarvam only when you press “Read with AI” on the case page.",
      ],
      foot: "So check the details visible in the photo on your own phone before going to the office.",
    },
  },
] as const;

const SECURITY_POINTS = [
  {
    icon: LockKeyhole,
    hi: {
      title: "पासवर्ड और एडमिन",
      body: "एडमिन खाता सिर्फ़ सर्वर के कमांड से बनता है — कोई डिफ़ॉल्ट पासवर्ड नहीं। पासवर्ड scrypt से हैश होता है और लॉगिन के लिए 6 अंकों का TOTP कोड भी ज़रूरी है।",
    },
    en: {
      title: "Passwords and admin access",
      body: "The admin account is created only from a server command — there is no default password. Passwords are hashed with scrypt, and a 6-digit TOTP code is also required to log in.",
    },
  },
  {
    icon: KeyRound,
    hi: {
      title: "सत्र और CSRF सुरक्षा",
      body: "एडमिन का सत्र टोकन HttpOnly, Secure और SameSite=Strict कुकी में रहता है — ब्राउज़र के localStorage में कभी नहीं। हर बदलाव के अनुरोध के साथ अलग CSRF टोकन जाँचा जाता है।",
    },
    en: {
      title: "Session and CSRF protection",
      body: "The admin session token lives in an HttpOnly, Secure, SameSite=Strict cookie — never in the browser’s localStorage. Every change request is checked against a separate CSRF token.",
    },
  },
  {
    icon: Database,
    hi: {
      title: "SQL इंजेक्शन से सुरक्षा",
      body: "हर क्वेरी तैयार स्टेटमेंट (prepared statement) से चलती है और डेटा हमेशा अलग पैरामीटर की तरह जाता है। किसी इनपुट को कभी सीधे SQL में नहीं जोड़ा जाता।",
    },
    en: {
      title: "Protection from SQL injection",
      body: "Every query runs through a prepared statement, and data always travels as a separate parameter. No input is ever joined directly into SQL.",
    },
  },
  {
    icon: ShieldAlert,
    hi: {
      title: "XSS और सामग्री सुरक्षा",
      body: "संदेश और प्रतिक्रिया React के ज़रिए सुरक्षित रूप से दिखते हैं — कच्चा HTML कभी नहीं चलाया जाता। साइट पर कड़ी Content-Security-Policy, HSTS और frame-ancestors 'none' लागू है।",
    },
    en: {
      title: "XSS and content security",
      body: "Messages and feedback are shown safely through React — raw HTML is never executed. The site enforces a strict Content-Security-Policy, HSTS and frame-ancestors 'none'.",
    },
  },
  {
    icon: FileLock2,
    hi: {
      title: "फ़ाइल और अपलोड की जाँच",
      body: "आवाज़ की फ़ाइल सिर्फ़ तब स्वीकार होती है जब उसका असली फ़ाइल-सिग्नेचर मेल खाए, आकार सीमा में हो और माइक्रोफ़ोन अनुमति मिली हो। फ़ाइल का नाम कभी भरोसे के लायक नहीं माना जाता।",
    },
    en: {
      title: "File and upload checks",
      body: "An audio file is accepted only when its real file signature matches, its size is within limits and microphone permission is granted. A file’s name is never trusted.",
    },
  },
  {
    icon: Server,
    hi: {
      title: "सर्वर की गोपनीय कुंजियाँ",
      body: "Sarvam AI, Turnstile और अन्य कुंजियाँ सिर्फ़ सर्वर पर रहती हैं और ब्राउज़र तक कभी नहीं भेजी जातीं। साइट पर बाहरी डोमेन के लिए खुला CORS नहीं है और प्रोडक्शन में सोर्स मैप बंद रहते हैं।",
    },
    en: {
      title: "Server-side secrets",
      body: "Sarvam AI, Turnstile and other keys live only on the server and are never sent to the browser. The site has no open CORS for external domains, and source maps stay off in production.",
    },
  },
  {
    icon: CloudOff,
    hi: {
      title: "स्पैम और दुरुपयोग रोकथाम",
      body: "संपर्क फ़ॉर्म में समय-आधारित हस्ताक्षरित टोकन, छिपा हुआ जाल (honeypot) और दर-सीमा (rate limit) है। Cloudflare Turnstile वैकल्पिक है — कुंजियाँ डालने पर सर्वर-साइड सत्यापन भी चालू हो जाता है।",
    },
    en: {
      title: "Spam and abuse prevention",
      body: "The contact form uses a time-based signed token, a hidden honeypot trap and a rate limit. Cloudflare Turnstile is optional — once keys are added, server-side verification switches on as well.",
    },
  },
  {
    icon: Trash2,
    hi: {
      title: "न्यूनतम लॉग",
      body: "त्रुटि लॉग में सिर्फ़ गड़बड़ी का नाम आता है — आपका संदेश, फ़ोन नंबर, टोकन या कुंजी नहीं। दर-सीमा के लिए IP का हैश रखा जाता है, कच्चा IP नहीं।",
    },
    en: {
      title: "Minimal logs",
      body: "Error logs contain only the name of the fault — not your message, phone number, token or key. Rate limiting stores a hash of the IP, not the raw IP.",
    },
  },
] as const;

const AI_LAYERS = [
  {
    hi: {
      when: "माइक दबाने पर (ब्राउज़र की आवाज़ पहचान)",
      where:
        "आपके ब्राउज़र की बोल-कर-लिखने की सुविधा। ध्यान दें: Chrome जैसे कुछ ब्राउज़र इसमें ऑडियो अपने क्लाउड सर्वर (Google) पर भेज सकते हैं।",
      what: "आपकी आवाज़ का टेक्स्ट। विवस का सर्वर कुछ नहीं देखता।",
      control: "माइक दबाने से पहले अनुमति माँगी जाती है। न चाहें तो लिखकर बताइए।",
    },
    en: {
      when: "When you press the mic (browser voice recognition)",
      where:
        "Your browser’s speech-to-text feature. Note: some browsers such as Chrome may send audio to their own cloud servers (Google) for this.",
      what: "The text of what you said. The Vivus server sees nothing.",
      control: "Permission is asked before the mic is used. If you prefer not to, type it instead.",
    },
  },
  {
    hi: {
      when: "सर्वर की आवाज़ सेवा चालू हो और आप माइक दबाएँ",
      where:
        "Sarvam AI (api.sarvam.ai) — केवल आपके 30 सेकंड तक के ऑडियो क्लिप के साथ (Dictate, या उसके बाद Saaras)।",
      what: "आपका ऑडियो और उससे बना टेक्स्ट, जिससे सिर्फ़ जानकारी के मसौदे निकलते हैं।",
      control:
        "Sarvam कुंजी सेट न होने पर यह रास्ता बंद रहता है और ब्राउज़र की आवाज़ पहचान चलती है। जो जानकारी निकलती है, वह आपकी स्क्रीन पर दिखती है और आपकी मंज़ूरी के बिना आगे नहीं बढ़ती।",
    },
    en: {
      when: "When the server voice service is on and you press the mic",
      where:
        "Sarvam AI (api.sarvam.ai) — with only your audio clip of up to 30 seconds (Dictate, or Saaras after it).",
      what: "Your audio and the text made from it, from which only draft details are extracted.",
      control:
        "If the Sarvam key is not set, this route stays switched off and browser voice recognition is used. Whatever is extracted appears on your screen and does not move ahead without your approval.",
    },
  },
  {
    hi: {
      when: "काग़ज़ की फ़ोटो पर “AI से पढ़वाइए” दबाने पर",
      where: "Sarvam AI (api.sarvam.ai) — Document AI को फ़ोटो (JPG/PNG, 8 MB तक) और भाषा; फिर काग़ज़ के प्रकार व स्थिति का छोटा सारांश Sarvam Prism को एक AI संकेत के लिए।",
      what: "फ़ोटो और उससे निकला जानकारी का मसौदा (नाम, उम्र, गाँव, PPP नंबर, योजना, स्थिति), भरोसे के अंक और AI की राय।",
      control:
        "बटन दबाने से पहले फ़ोटो कहीं नहीं जाती और Vivus उसे सेव नहीं करता। मसौदा सिर्फ़ स्क्रीन पर दिखता है और आपके “भरिए” दबाने पर ही फ़ॉर्म में भरता है; AI की राय सिर्फ़ संकेत है।",
    },
    en: {
      when: "When you press “Read with AI” on a photo of a paper",
      where: "Sarvam AI (api.sarvam.ai) — Document AI gets the photo (JPG/PNG, up to 8 MB) and the language; then a short summary of the paper’s kind and status goes to Sarvam Prism for an AI hint.",
      what: "The photo and the draft details read from it (name, age, village, PPP number, scheme, status), confidence scores and the AI hint.",
      control:
        "The photo goes nowhere until you press the button, and Vivus does not save it. The draft only appears on screen and fills the form only when you press “Fill these details”; the AI hint is only a hint.",
    },
  },
  {
    hi: {
      when: "काग़ज़ या पत्र का अनुवाद माँगने पर",
      where: "Sarvam AI (api.sarvam.ai) — Mayura / Sarvam Translate, सिर्फ़ आपके चिपकाए पाठ के साथ।",
      what: "अनुवाद के लिए चिपकाया गया पाठ और उसका अनुवाद।",
      control:
        "अनुवाद वैकल्पिक है, केस में सेव नहीं होता और फ़ॉर्म में अपने आप नहीं भरता। कार्यालय में मूल काग़ज़ ही मान्य है।",
    },
    en: {
      when: "When you ask for a translation of a paper or letter",
      where: "Sarvam AI (api.sarvam.ai) — Mayura / Sarvam Translate, with only the text you pasted.",
      what: "The pasted text and its translation.",
      control:
        "Translation is optional, is not saved in the case and is never filled into the form automatically. At the office, the original paper is what counts.",
    },
  },
  {
    hi: {
      when: "Vivus सहायक से सवाल पूछने पर",
      where: "Sarvam AI (api.sarvam.ai) — आपका सवाल embeddings के लिए और ढूँढ़े गए Vivus के पन्नों के अंश Sarvam 105B को।",
      what: "आपका सवाल और जवाब; ढूँढ़ने के लिए इस्तेमाल हुए Vivus के अपने सवाल-जवाब और सुरक्षा पन्ने।",
      control:
        "सहायक सिर्फ़ Vivus के प्रकाशित पन्नों से जवाब देता है, स्रोत दिखाता है और न मिलने पर साफ़ कह देता है। सवाल केस में सेव नहीं होता।",
    },
    en: {
      when: "When you ask the Vivus Sahayak helper a question",
      where: "Sarvam AI (api.sarvam.ai) — your question for embeddings, and the matching excerpts from Vivus’s own pages for Sarvam 105B.",
      what: "Your question and the answer; Vivus’s own FAQ and safety pages used for retrieval.",
      control:
        "The helper answers only from Vivus’s published pages, shows its sources and says so plainly when nothing matches. Your question is not saved in the case.",
    },
  },
  {
    hi: {
      when: "“सुनिए” दबाने पर",
      where: "पहले आपके फ़ोन की आवाज़ (बिना इंटरनेट)। सर्वर सेवा चालू हो तो पाठ Sarvam TTS को भेजा जाता है।",
      what: "सिर्फ़ पढ़ने के लिए भेजा गया पाठ — आपका नाम, पता या PPP नंबर भी उसमें हो सकता है।",
      control: "सुनना ज़रूरी नहीं — पढ़कर भी पुष्टि कर सकते हैं।",
    },
    en: {
      when: "When you press “Listen”",
      where: "First your phone’s own voice (offline). If the server service is on, the text is sent to Sarvam TTS.",
      what: "Only the text sent to be read aloud — it may include your name, address or PPP number.",
      control: "Listening is not compulsory — you can confirm by reading as well.",
    },
  },
  {
    hi: {
      when: "संपर्क फ़ॉर्म भेजने पर",
      where: "Vivus का अपना सर्वर (डेटाबेस)। Turnstile चालू हो तो Cloudflare पर एक सुरक्षा टोकन।",
      what: "आपका नाम, ईमेल/फ़ोन, विषय और संदेश।",
      control: "फ़ॉर्म में सहमति बॉक्स के बिना संदेश नहीं जाता।",
    },
    en: {
      when: "When you send the contact form",
      where: "Vivus’s own server (database). If Turnstile is on, a security token goes to Cloudflare.",
      what: "Your name, email/phone, topic and message.",
      control: "The message does not go without the consent box in the form.",
    },
  },
] as const;

const COPY = {
  hi: {
    langAttr: "hi-IN",
    jsonName: "सुरक्षा और भरोसा",
    jsonDesc:
      "Vivus आपके केस का डेटा आपके फ़ोन में रखता है और सुरक्षित सर्वर अभ्यास अपनाता है। जानिए जानकारी कब और कहाँ जाती है।",
    path: "/suraksha",
    heroEyebrow: "सुरक्षा और भरोसा",
    heroTitle: "आपकी कहानी आपकी रहे। हमारा काम सिर्फ़ रास्ता आसान करना है।",
    heroLead:
      "जब बात पेंशन, पहचान पत्र और परिवार की हो, तो हर चीज़ साफ़ होनी चाहिए — कौन-सी जानकारी कहाँ जाती है, AI क्या नहीं कर सकता, और आप अपना डेटा कैसे हटा सकते हैं।",
    crumb: "सुरक्षा और भरोसा",
    dataEyebrow: "जानकारी कहाँ रहती है",
    dataTitle: "तीन जगहें, तीन साफ़ नियम",
    dataLead:
      "Vivus में आपकी जानकारी तीन में से किसी एक जगह होती है। हर जगह का नियम अलग और साफ़ है।",
    aiEyebrow: "AI की हदें",
    aiTitle: "AI सिर्फ़ सुनता, पढ़ता और समझता है। फ़ैसला नहीं करता।",
    aiLead:
      "यह सिर्फ़ भरोसे की बात नहीं — तकनीकी डिज़ाइन का हिस्सा है। कौन-सा कदम दिखेगा, पत्र में क्या लिखा जाएगा और केस कब बंद होगा, यह नियम, टेम्पलेट और आपकी मंज़ूरी तय करते हैं।",
    aiChecks: [
      "AI से निकली हर जानकारी स्क्रीन पर दिखती है और आपकी मंज़ूरी के बाद ही आगे बढ़ती है",
      "पत्र की भाषा पहले से जाँचे हुए हिंदी टेम्पलेट से आती है, किसी AI मॉडल से नहीं",
      "कोई भी सरकारी पोर्टल, आधार सत्यापन, ई-साइन या भुगतान Vivus से नहीं जुड़ता",
      "शुल्क, अधिकारी, फ़ॉर्म नंबर या समय-सीमा के दावे हम नहीं करते — पुष्टि कार्यालय या आधिकारिक हेल्पलाइन से करें",
    ],
    boundsAria: "AI की चार सीमाएँ",
    bounds: [
      { title: "ना कोई सरकारी कदम गढ़ना", body: "काग़ज़ों की सूची सुझाव है, सरकारी आदेश नहीं।" },
      { title: "ना कोई शुल्क या फ़ॉर्म नंबर", body: "जो पता नहीं, उसे हम “पुष्टि करें” कहते हैं।" },
      { title: "ना कोई कानूनी सलाह", body: "पत्र एक अनुरोध है, वकील की राय नहीं।" },
      { title: "ना कोई अपने आप सबमिशन", body: "पोर्टल पर जमा करना हमेशा आपका ही काम है।" },
    ],
    flowEyebrow: "पारदर्शी हिसाब",
    flowTitle: "कौन-सी जानकारी कब बाहर जा सकती है?",
    flowLead:
      "ऊपर बताई गई हर बात को एक जगह पर पढ़िए। अगर कोई सुविधा चालू नहीं है, तो उसका रास्ता ही नहीं खुलता।",
    tableRegion: "डेटा प्रवाह की तालिका",
    tableCaption: "किस काम पर कौन-सी जानकारी कहाँ जाती है",
    thWhen: "कब",
    thWhere: "कहाँ जाती है",
    thWhat: "क्या जाता है",
    thControl: "आपका नियंत्रण",
    secEyebrow: "तकनीकी सुरक्षा",
    secTitle: "साइट के पीछे कौन-से कड़े नियम लागू हैं",
    secLead:
      "ये बातें सिर्फ़ दावे नहीं हैं — कोड में लागू हैं और जाँची जा सकती हैं। पूरा ब्योरा हमारी सुरक्षा दस्तावेज़ में है।",
    warnTitle: "कुछ बातें जो हर हाल में याद रखिए",
    warns: [
      {
        strong: "फ़ोन साझा है तो ध्यान दीजिए:",
        body: " केस उसी ब्राउज़र में खुलता है। साझा फ़ोन पर केस बनाने के बाद “यह केस हटाइए” से उसे हटा सकते हैं।",
      },
      {
        strong: "OTP, पासवर्ड या बैंक की जानकारी किसी को न दें:",
        body: " Vivus कभी OTP, ATM पिन या बैंक पासवर्ड नहीं माँगता। कोई फ़ोन करके ख़ुद को Vivus या सरकारी अधिकारी बताए और पैसे माँगे, तो न दें।",
      },
      {
        strong: "रिश्वत या “जल्दी कराने” के लिए पैसे न दें:",
        body: " रसीद माँगिए और आधिकारिक शिकायत दर्ज कीजिए। Vivus की ओर से कोई भी व्यक्ति आपसे पैसे नहीं माँगता।",
      },
      {
        strong: "ज़रूरी काग़ज़ प्रिंट या PDF में रखिए:",
        body: " ब्राउज़र का डेटा साफ़ होने पर फ़ोन से केस हट सकता है।",
      },
    ],
    warnFootPre: "कोई सुरक्षा समस्या दिखे या संदेह हो? ",
    warnFootLink: "मदद पेज से हमें लिखिए",
    warnFootPost: " — विषय “डेटा अनुरोध या शिकायत” चुनिए।",
    privacyCta: "प्राइवेसी नीति और कुकी सूचना पढ़िए",
  },
  en: {
    langAttr: "en-IN",
    jsonName: "Safety and trust",
    jsonDesc:
      "Vivus keeps your case data on your phone and follows secure server practices. See when and where information is sent.",
    path: "/en/suraksha",
    heroEyebrow: "Safety & trust",
    heroTitle: "Your story stays yours. Our only job is to make the path easier.",
    heroLead:
      "When it is about your pension, your identity card and your family, everything should be clear — which information goes where, what AI cannot do, and how you can remove your data.",
    crumb: "Safety & trust",
    dataEyebrow: "Where your information lives",
    dataTitle: "Three places, three clear rules",
    dataLead:
      "In Vivus, your information lives in one of three places. Each place has its own clear rule.",
    aiEyebrow: "The limits of AI",
    aiTitle: "AI only listens, reads and understands. It does not decide.",
    aiLead:
      "This is not just a promise — it is part of the technical design. Which step appears, what the letter says and when the case closes are decided by rules, templates and your approval.",
    aiChecks: [
      "Everything AI extracts appears on screen and moves ahead only after your approval",
      "The letter’s wording comes from pre-checked templates, not from an AI model",
      "No government portal, Aadhaar verification, e-sign or payment is connected to Vivus",
      "We make no claims about fees, officers, form numbers or deadlines — confirm with the office or an official helpline",
    ],
    boundsAria: "The four limits of AI",
    bounds: [
      { title: "Never invent a government step", body: "The list of papers is a suggestion, not an official order." },
      { title: "Never a fee or form number", body: "What we do not know, we mark as “verify”." },
      { title: "Never legal advice", body: "The letter is a request, not a lawyer’s opinion." },
      { title: "Never automatic submission", body: "Submitting at a portal is always your own task." },
    ],
    flowEyebrow: "A transparent account",
    flowTitle: "Which information can leave, and when?",
    flowLead:
      "Read everything described above in one place. If a feature is not switched on, its route never opens at all.",
    tableRegion: "Data flow table",
    tableCaption: "Which information goes where, and for what",
    thWhen: "When",
    thWhere: "Where it goes",
    thWhat: "What is sent",
    thControl: "Your control",
    secEyebrow: "Technical security",
    secTitle: "Which strict rules run behind the site",
    secLead:
      "These are not just claims — they are enforced in code and can be checked. The full detail is in our security document.",
    warnTitle: "A few things to remember at all times",
    warns: [
      {
        strong: "If the phone is shared, take care:",
        body: " the case opens in the same browser. After creating a case on a shared phone, you can remove it with “Remove this case”.",
      },
      {
        strong: "Never give an OTP, password or bank details to anyone:",
        body: " Vivus never asks for an OTP, ATM PIN or bank password. If someone calls claiming to be from Vivus or a government officer and asks for money, do not give it.",
      },
      {
        strong: "Do not pay a bribe or “speed-up” money:",
        body: " ask for a receipt and file an official complaint. Nobody from Vivus ever asks you for money.",
      },
      {
        strong: "Keep important papers as a printout or PDF:",
        body: " clearing browser data can remove the case from your phone.",
      },
    ],
    warnFootPre: "Seen a security problem or have a doubt? ",
    warnFootLink: "Write to us from the Help page",
    warnFootPost: " — choose the topic “Data request or complaint”.",
    privacyCta: "Read the privacy policy and cookie notice",
  },
} as const;

const DATA_ICONS = DATA_CARDS.map((d) => d.icon);
const SEC_ICONS = SECURITY_POINTS.map((s) => s.icon);

export function SafetyContent({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: t.jsonName,
    url: `${SITE_URL}${t.path}`,
    inLanguage: t.langAttr,
    description: t.jsonDesc,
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

      <section className="section section-white">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <ShieldCheck size={17} aria-hidden="true" />
              {t.dataEyebrow}
            </span>
            <h2>{t.dataTitle}</h2>
            <p className="section-lead">{t.dataLead}</p>
          </div>

          <div className="data-grid">
            {DATA_CARDS.map((card, i) => {
              const Icon = DATA_ICONS[i];
              const copy = card[lang];
              return (
                <article className={`data-card data-card--${card.tone}`} key={copy.title}>
                  <span className="data-icon" aria-hidden="true">
                    <Icon size={26} />
                  </span>
                  <h3>{copy.title}</h3>
                  {copy.body.map((p) => (
                    <p key={p}>{p}</p>
                  ))}
                  <p className="data-foot">{copy.foot}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-warm">
        <div className="container split-grid split-grid--center">
          <div className="split-copy">
            <span className="eyebrow">
              <Bot size={17} aria-hidden="true" />
              {t.aiEyebrow}
            </span>
            <h2>{t.aiTitle}</h2>
            <p className="lead-sm">{t.aiLead}</p>
            <ul className="feature-checks">
              {t.aiChecks.map((item) => (
                <li key={item}>
                  <Check size={20} aria-hidden="true" />
                  {item}
                </li>
              ))}
            </ul>
          </div>

          <div className="ai-bounds" aria-label={t.boundsAria}>
            {t.bounds.map((bound, i) => (
              <div className="ai-bound" key={bound.title}>
                <span className="ai-bound-no">0{i + 1}</span>
                <div>
                  <strong>{bound.title}</strong>
                  <span>{bound.body}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-white" id="data-flow">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <ScanLine size={17} aria-hidden="true" />
              {t.flowEyebrow}
            </span>
            <h2>{t.flowTitle}</h2>
            <p className="section-lead">{t.flowLead}</p>
          </div>

          <div className="table-wrap" role="region" aria-label={t.tableRegion} tabIndex={0}>
            <table className="data-table">
              <caption className="sr-only">{t.tableCaption}</caption>
              <thead>
                <tr>
                  <th scope="col">{t.thWhen}</th>
                  <th scope="col">{t.thWhere}</th>
                  <th scope="col">{t.thWhat}</th>
                  <th scope="col">{t.thControl}</th>
                </tr>
              </thead>
              <tbody>
                {AI_LAYERS.map((layer, i) => {
                  const copy = layer[lang];
                  return (
                    <tr key={i}>
                      <th scope="row">{copy.when}</th>
                      <td>{copy.where}</td>
                      <td>{copy.what}</td>
                      <td>{copy.control}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="section section-warm">
        <div className="container">
          <div className="section-heading">
            <span className="eyebrow">
              <ShieldCheck size={17} aria-hidden="true" />
              {t.secEyebrow}
            </span>
            <h2>{t.secTitle}</h2>
            <p className="section-lead">{t.secLead}</p>
          </div>

          <div className="sec-grid">
            {SECURITY_POINTS.map((point, i) => {
              const Icon = SEC_ICONS[i];
              const copy = point[lang];
              return (
                <article className="sec-card" key={copy.title}>
                  <span className="sec-icon" aria-hidden="true">
                    <Icon size={24} />
                  </span>
                  <h3>{copy.title}</h3>
                  <p>{copy.body}</p>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section section-white">
        <div className="container">
          <div className="callout callout--warn">
            <span className="callout-icon" aria-hidden="true">
              <MessageSquareWarning size={26} />
            </span>
            <div>
              <h2>{t.warnTitle}</h2>
              <ul>
                {t.warns.map((item) => (
                  <li key={item.strong}>
                    <strong>{item.strong}</strong>
                    {item.body}
                  </li>
                ))}
              </ul>
              <p className="callout-foot">
                {t.warnFootPre}
                <Link href={localePath(lang, "/madad") + "#contact"}>{t.warnFootLink}</Link>
                {t.warnFootPost}
              </p>
            </div>
          </div>

          <div className="center-cta">
            <Link href={localePath(lang, "/privacy")} className="btn btn-secondary">
              {t.privacyCta}
              <ArrowRight size={19} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
