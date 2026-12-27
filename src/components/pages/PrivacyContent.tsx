import Link from "next/link";
import { PageHero } from "@/components/site/PageHero";
import type { Lang } from "@/lib/i18n";
import { LAST_REVIEWED, LAST_REVIEWED_EN, SUPPORT_EMAIL } from "@/lib/site";

const TOC = [
  { href: "#kaun", hi: "हम कौन हैं", en: "Who we are" },
  { href: "#kya-jama", hi: "कौन-सी जानकारी जमा होती है", en: "What information is collected" },
  { href: "#case-data", hi: "आपका केस (आपके फ़ोन में)", en: "Your case (on your phone)" },
  { href: "#contact-data", hi: "संपर्क फ़ॉर्म", en: "Contact form" },
  { href: "#ai-data", hi: "AI और आवाज़", en: "AI and voice" },
  { href: "#cookies", hi: "कुकी सूचना", en: "Cookie notice" },
  { href: "#rakhne-ki-avadhi", hi: "कितने समय तक रखते हैं", en: "How long we keep it" },
  { href: "#rights", hi: "आपके अधिकार", en: "Your rights" },
  { href: "#bachche", hi: "बच्चे और संवेदनशील मामले", en: "Children and sensitive cases" },
  { href: "#badlav", hi: "बदलाव और संपर्क", en: "Changes and contact" },
] as const;

const COPY = {
  hi: {
    path: "/privacy",
    heroEyebrow: "प्राइवेसी और कुकी",
    heroTitle: "हम आपकी जानकारी का क्या करते हैं — बिना घुमाए हुए।",
    heroLead:
      "यह नीति आसान हिंदी में लिखी गई है ताकि हर पाठक ख़ुद पढ़कर समझ सके कि कौन-सी जानकारी कहाँ जाती है और आपका उस पर क्या नियंत्रण है।",
    crumb: "प्राइवेसी नीति",
    updated: `आख़िरी अपडेट: ${LAST_REVIEWED}`,
    tocAria: "इस पेज के भाग",
    tocTitle: "इस पेज पर",
  },
  en: {
    path: "/en/privacy",
    heroEyebrow: "Privacy & cookies",
    heroTitle: "What we do with your information — without the runaround.",
    heroLead:
      "This policy is written in plain language so that every reader can see for themselves which information goes where and what control you have over it.",
    crumb: "Privacy policy",
    updated: `Last updated: ${LAST_REVIEWED_EN}`,
    tocAria: "Sections of this page",
    tocTitle: "On this page",
  },
} as const;

function HindiBody() {
  return (
    <>
      <section id="kaun" className="legal-section">
        <h2>1. हम कौन हैं</h2>
        <p>
          Vivus एक स्वतंत्र हिंदी सहायता टूल है जो परिवारों को परिवार पहचान
          पत्र (PPP) के रिकॉर्ड में गलत तरीक़े से दर्ज “मृत” स्थिति सुधारने
          की तैयारी में मदद करता है। Vivus हरियाणा सरकार, समाज कल्याण
          विभाग या किसी सरकारी पोर्टल से जुड़ा नहीं है और सरकारी फ़ॉर्म
          जारी नहीं करता।
        </p>
        <p>
          इस समय यह सेवा एक पायलट के रूप में चल रही है। डेटा से जुड़े किसी
          भी सवाल या अनुरोध के लिए <Link href="/madad#contact">संपर्क फ़ॉर्म</Link>{" "}
          इस्तेमाल कीजिए
          {SUPPORT_EMAIL ? (
            <>
              {" "}
              या <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a> पर लिखिए
            </>
          ) : (
            " (सार्वजनिक ईमेल पता जुड़ते ही यहाँ दिखने लगेगा)"
          )}
          । विषय में “डेटा अनुरोध या शिकायत” चुनिए।
        </p>
      </section>

      <section id="kya-jama" className="legal-section">
        <h2>2. कौन-सी जानकारी जमा होती है</h2>
        <p>Vivus में जानकारी तीन तरह से आती है:</p>
        <ul>
          <li>
            <strong>आपके केस की जानकारी — आपके ब्राउज़र में:</strong> नाम,
            पिता/पति का नाम, उम्र, गाँव, ज़िला, PPP नंबर, पेंशन का प्रकार,
            मोबाइल नंबर (यदि आप दें), आवाज़ से बना पाठ, काग़ज़ की फ़ोटो,
            आवेदन की पुष्टि, जमा करने का ब्योरा और बातचीत के नोट। यह
            जानकारी Vivus के सर्वर पर नहीं भेजी जाती।
          </li>
          <li>
            <strong>संपर्क फ़ॉर्म का संदेश — हमारे सर्वर पर:</strong> नाम,
            ईमेल पता या मोबाइल नंबर (कम से कम एक), विषय, संदेश, सहमति का
            समय और संदर्भ नंबर।
          </li>
          <li>
            <strong>सुरक्षा से जुड़ी तकनीकी जानकारी:</strong> दर-सीमा (rate
            limit) के लिए IP पते का हैश और गिनती। कच्चा IP हमारे डेटाबेस
            में नहीं रखा जाता। सर्वर के सामान्य त्रुटि लॉग में गड़बड़ी का
            प्रकार भर आता है।
          </li>
        </ul>
        <p>
          हम विज्ञापन नेटवर्क, डेटा ब्रोकर या ट्रैकिंग पिक्सल इस्तेमाल नहीं
          करते और आपका डेटा किसी को बेचते नहीं।
        </p>
      </section>

      <section id="case-data" className="legal-section">
        <h2>3. आपका केस — इसी फ़ोन में</h2>
        <p>
          केस पेज पर भरी गई सारी जानकारी आपके ब्राउज़र की लोकल स्टोरेज
          (<code>vivus.case.v1</code>) में रहती है। इसका मतलब है:
        </p>
        <ul>
          <li>यह जानकारी Vivus के सर्वर तक नहीं पहुँचती और हम उसे देख नहीं सकते।</li>
          <li>दूसरे फ़ोन, दूसरे ब्राउज़र या इनकॉग्निटो विंडो में केस अपने आप नहीं खुलता।</li>
          <li>
            ब्राउज़र का डेटा साफ़ करने, “साइट डेटा हटाने” या डिवाइस बदलने पर
            केस हट सकता है। ज़रूरी आवेदन और पावती प्रिंट या PDF में सेव कीजिए।
          </li>
          <li>
            केस हटाने के लिए केस पेज के “यह केस हटाइए” बटन का इस्तेमाल
            कीजिए। इससे वही ब्राउज़र-स्टोरेज हटती है जिसमें केस है।
          </li>
        </ul>
        <p>
          काग़ज़ की फ़ोटो आपके ब्राउज़र में ही जाँची और दोबारा बनाई जाती है।
          इसमें EXIF/GPS जैसा छिपा डेटा हट जाता है और फ़ोटो अपने आप किसी सर्वर
          पर अपलोड नहीं होती — केस पेज पर “AI से पढ़वाइए” दबाने पर ही वह Sarvam
          को जाती है।
        </p>
      </section>

      <section id="contact-data" className="legal-section">
        <h2>4. संपर्क फ़ॉर्म का संदेश</h2>
        <p>
          जब आप फ़ॉर्म भेजते हैं, तो आपकी दी गई जानकारी हमारे सर्वर के
          डेटाबेस में सुरक्षित होती है। इसका उपयोग सिर्फ़ इन कामों के लिए
          होता है:
        </p>
        <ul>
          <li>आपके सवाल या शिकायत का जवाब देना;</li>
          <li>साइट या केस में बताई गई गड़बड़ी ठीक करना;</li>
          <li>आपने सहमति दी हो तो आपकी प्रतिक्रिया को बिना नाम या पूरे नाम के प्रकाशित करना।</li>
        </ul>
        <p>
          फ़ॉर्म में आपका संदेश और संपर्क विवरण ज़रूरी है; इसके बिना हम जवाब
          नहीं दे सकते। फ़ॉर्म में दिया गया मोबाइल नंबर या ईमेल कार्यालय को
          अपने आप नहीं भेजा जाता — कार्यालय तक कुछ भेजना हमेशा आपका अपना
          काम है।
        </p>
        <p>
          डेटाबेस तक पहुँच सिर्फ़ अधिकृत एडमिन की है, जो मज़बूत पासवर्ड और
          6 अंकों के TOTP कोड से लॉगिन करता है। संदेशों को हटाने का विकल्प
          एडमिन डैशबोर्ड में है।
        </p>
      </section>

      <section id="ai-data" className="legal-section">
        <h2>5. AI, आवाज़ और दूसरे सेवा-प्रदाता</h2>
        <p>Vivus में AI की भूमिका सीमित और वैकल्पिक है:</p>
        <ul>
          <li>
            <strong>ब्राउज़र की आवाज़ पहचान:</strong> माइक दबाने पर ब्राउज़र
            की बोल-कर-लिखने की सुविधा इस्तेमाल होती है। ध्यान दें कि Chrome
            जैसे कुछ ब्राउज़र इसके लिए ऑडियो अपने क्लाउड सर्वर (जैसे Google)
            पर भेज सकते हैं। यह Vivus के नियंत्रण से बाहर है। आप हमेशा
            लिखकर बताने का विकल्प चुन सकते हैं।
          </li>
          <li>
            <strong>Sarvam AI (वैकल्पिक):</strong> अगर सर्वर पर Sarvam की
            कुंजी सेट है, तो ये काम Sarvam AI (api.sarvam.ai) को भेजे जा सकते
            हैं — माइक से रिकॉर्ड किया आपका ऑडियो (30 सेकंड तक, ताकि Dictate
            या Saaras उसे लिख सकें); आपकी कहानी का पाठ (सिर्फ़ बताई हुई
            जानकारी निकालने के लिए); “सुनिए” पर पढ़ने का पाठ (Bulbul); काग़ज़
            की फ़ोटो, सिर्फ़ तब जब आप ख़ुद “AI से पढ़वाइए” दबाएँ (Document AI,
            साथ में काग़ज़ के प्रकार और स्थिति का छोटा सारांश एक AI संकेत के
            लिए); अनुवाद के लिए चिपकाया गया पाठ (Mayura); और सहायक से पूछा
            गया आपका सवाल (embeddings और Sarvam 105B)। Vivus आपके ऑडियो,
            फ़ोटो या इन अनुरोधों के पाठ को अपने सर्वर पर सेव नहीं करता।
            कुंजी सेट न होने पर ये सुविधाएँ बंद रहती हैं और आपका डेटा Sarvam
            तक नहीं जाता।
          </li>
          <li>
            <strong>Cloudflare Turnstile (वैकल्पिक):</strong> फ़ॉर्म स्पैम
            रोकने के लिए Turnstile चालू हो तो Cloudflare को एक सुरक्षा टोकन
            भेजा जाता है। यह साइट की सुरक्षा जाँच के लिए है।
          </li>
          <li>
            <strong>Google Analytics 4 (वैकल्पिक, सहमति से):</strong> साइट
            का GA ID सेट हो और आप कुकी सूचना में “एनालिटिक्स की अनुमति” चुनें,
            तभी Google Analytics लोड होता है। बिना अनुमति न gtag स्क्रिप्ट
            लोड होती है, न कोई कुकी बनती है।
          </li>
        </ul>
        <p>
          इन सेवा-प्रदाताओं पर उनकी अपनी प्राइवेसी नीतियाँ लागू होती हैं।
          हम आपकी जानकारी उन्हें बेचने या विज्ञापन के लिए देने के मक़सद से
          नहीं भेजते।
        </p>
      </section>

      <section id="cookies" className="legal-section">
        <h2>6. कुकी सूचना</h2>
        <p>
          <strong>ज़रूरी स्टोरेज:</strong> Vivus आपके केस को ब्राउज़र की
          लोकल स्टोरेज में रखता है (<code>vivus.case.v1</code>) और आपकी
          पसंद याद रखता है (<code>vivus.textSize</code>,{" "}
          <code>vivus.cookieConsent.v1</code>)। ये साइट के सही चलने के लिए
          ज़रूरी हैं और इन्हें बंद नहीं किया जा सकता।
        </p>
        <p>
          <strong>एनालिटिक्स कुकी:</strong> Google Analytics 4 सिर्फ़ तब
          लोड होती है जब साइट पर GA ID सेट हो और आप “एनालिटिक्स की अनुमति”
          चुनें। तब Google <code>_ga</code> जैसी कुकी बना सकता है और यह
          जान सकता है कि आपने कौन-से पेज कितनी देर देखे। हमने IP
          एनोनिमाइज़ेशन चालू रखा है।
        </p>
        <p>
          <strong>विज्ञापन कुकी:</strong> कोई नहीं। हम विज्ञापन नहीं दिखाते
          और विज्ञापन नेटवर्क की कुकी इस्तेमाल नहीं करते।
        </p>
        <p>
          बाद में मन बदले तो ब्राउज़र की साइट डेटा साफ़ करके “सिर्फ़ ज़रूरी”
          चुनिए — एनालिटिक्स दोबारा लोड नहीं होगा। (बदलाव साफ़ करने का
          विकल्प कुकी सूचना में भी है।)
        </p>
      </section>

      <section id="rakhne-ki-avadhi" className="legal-section">
        <h2>7. कितने समय तक रखते हैं</h2>
        <ul>
          <li>
            <strong>आपका केस:</strong> जब तक आप उसे हटाते नहीं या ब्राउज़र का
            डेटा साफ़ नहीं करते — पूरी ज़िम्मेदारी और नियंत्रण आपके पास।
          </li>
          <li>
            <strong>संपर्क संदेश:</strong> जवाब देने और शिकायत निपटाने के लिए
            ज़रूरी समय तक, फिर आम तौर पर 12 महीनों के भीतर हटा दिए जाते हैं।
            आप चाहें तो पहले ही हटवा सकते हैं।
          </li>
          <li>
            <strong>दर-सीमा के हैश:</strong> अधिकतम 24 घंटे (साफ़-सफ़ाई के
            बाद)।
          </li>
          <li>
            <strong>एडमिन सत्र:</strong> 8 घंटे में अपने आप ख़त्म और लॉगआउट
            पर तुरंत हटा दिया जाता है।
          </li>
        </ul>
      </section>

      <section id="rights" className="legal-section">
        <h2>8. आपके अधिकार</h2>
        <p>डेटा से जुड़े आपके मुख्य अधिकार और उन्हें लागू करने का तरीक़ा:</p>
        <ul>
          <li>
            <strong>देखना और सुधारना:</strong> आपका केस पेज पर हर जानकारी
            “बदलिए” से सुधारी जा सकती है। संपर्क संदेश की जानकारी जानने
            के लिए संदर्भ नंबर के साथ लिखिए।
          </li>
          <li>
            <strong>मिटाना:</strong> केस “यह केस हटाइए” से तुरंत हटता है।
            संपर्क संदेश हटवाने के लिए संदर्भ नंबर (जैसे VVS-XXXXXX) के साथ
            फ़ॉर्म से लिखिए।
          </li>
          <li>
            <strong>प्रतिक्रिया वापस लेना:</strong> प्रकाशित प्रतिक्रिया हटवाने
            के लिए उसी तरह अनुरोध कीजिए।
          </li>
          <li>
            <strong>शिकायत:</strong> हमारे जवाब से संतुष्ट न हों तो फ़ॉर्म में
            “डेटा अनुरोध या शिकायत” चुनकर फिर लिखिए। लागू कानून के तहत
            आपकी शिकायत किसी नियामक के पास ले जाने की स्वतंत्रता बनी रहती है।
          </li>
        </ul>
        <p>
          अनुरोध पूरा करने में आम तौर पर 30 दिन तक लग सकते हैं। पहचान की
          पुष्टि के लिए हम आपसे सिर्फ़ उतनी ही जानकारी माँगेंगे जितनी
          अनुरोध से जोड़ने के लिए ज़रूरी हो।
        </p>
      </section>

      <section id="bachche" className="legal-section">
        <h2>9. बच्चे और संवेदनशील मामले</h2>
        <p>
          Vivus बुज़ुर्ग लाभार्थियों और परिवारों के लिए बना है। 18 साल से कम
          उम्र के व्यक्ति संपर्क फ़ॉर्म का इस्तेमाल अभिभावक की सहमति से करें।
          आपात स्थिति में तुरंत <a href="tel:112">112</a> पर कॉल कीजिए —
          Vivus का फ़ॉर्म आपातकालीन सेवा नहीं है।
        </p>
        <p>
          हम आपको कभी OTP, ATM पिन, बैंक पासवर्ड या आधार OTP नहीं माँगते। कोई
          व्यक्ति ख़ुद को Vivus या सरकारी अधिकारी बताकर पैसे माँगे, तो उसे न
          दें और <Link href="/madad#contact">हमें सूचित कीजिए</Link>।
        </p>
      </section>

      <section id="badlav" className="legal-section">
        <h2>10. बदलाव और संपर्क</h2>
        <p>
          नीति में बदलाव होने पर हम इस पेज पर उसकी नई तारीख़ डालेंगे। बड़े
          बदलाव की सूरत में साइट पर साफ़ सूचना दी जाएगी। इस नीति की आख़िरी
          समीक्षा {LAST_REVIEWED} को हुई थी।
        </p>
        <p>
          सवाल, अनुरोध या शिकायत हो तो <Link href="/madad#contact">मदद और संपर्क पेज</Link>{" "}
          से लिखिए।
        </p>
      </section>
    </>
  );
}

function EnglishBody() {
  const reviewed = LAST_REVIEWED_EN;
  return (
    <>
      <section id="kaun" className="legal-section">
        <h2>1. Who we are</h2>
        <p>
          Vivus is an independent Hindi-language help tool that helps families
          prepare to correct a wrongly recorded “deceased” status in their
          Family ID (PPP) record. Vivus is not connected to the Government of
          Haryana, the Social Welfare Department or any government portal, and
          it does not issue any official form.
        </p>
        <p>
          The service is currently running as a pilot. For any question or
          request about your data, use the{" "}
          <Link href="/en/madad#contact">contact form</Link>
          {SUPPORT_EMAIL ? (
            <>
              {" "}
              or write to <a href={`mailto:${SUPPORT_EMAIL}`}>{SUPPORT_EMAIL}</a>
            </>
          ) : (
            " (a public email address will appear here as soon as it is added)"
          )}
          . Choose the topic “Data request or complaint”.
        </p>
      </section>

      <section id="kya-jama" className="legal-section">
        <h2>2. What information is collected</h2>
        <p>Information reaches Vivus in three ways:</p>
        <ul>
          <li>
            <strong>Your case details — in your browser:</strong> name, father’s
            or husband’s name, age, village, district, PPP number, type of
            pension, mobile number (if you give it), text produced from your
            voice, photos of papers, confirmation of the application,
            submission details and conversation notes. This information is not
            sent to Vivus’s server.
          </li>
          <li>
            <strong>Contact-form message — on our server:</strong> name, email
            address or mobile number (at least one), topic, message, time of
            consent and reference number.
          </li>
          <li>
            <strong>Technical security information:</strong> a hash of the IP
            address and a count for rate limiting. The raw IP is not stored in
            our database. Normal server error logs contain only the type of
            fault.
          </li>
        </ul>
        <p>
          We do not use advertising networks, data brokers or tracking pixels,
          and we do not sell your data to anyone.
        </p>
      </section>

      <section id="case-data" className="legal-section">
        <h2>3. Your case — on this phone only</h2>
        <p>
          All information entered on the case page stays in your browser’s
          local storage (<code>vivus.case.v1</code>). That means:
        </p>
        <ul>
          <li>It never reaches Vivus’s servers, and we cannot see it.</li>
          <li>It does not open automatically on another phone, another browser or in a private window.</li>
          <li>
            Clearing browser data, “removing site data” or changing your device
            can erase the case. Save important applications and receipts as a
            printout or PDF.
          </li>
          <li>
            To erase the case, use the “Remove this case” button on the case
            page. It deletes the same browser storage that holds the case.
          </li>
        </ul>
        <p>
          Photos of papers are checked and redrawn inside your browser. Hidden
          data such as EXIF/GPS is removed, and the photo is not uploaded to
          any server by itself — it goes to Sarvam only if you press “Read with
          AI” on the case page.
        </p>
      </section>

      <section id="contact-data" className="legal-section">
        <h2>4. Contact-form message</h2>
        <p>
          When you send the form, the details you give are stored in our
          server’s database. They are used only for these purposes:
        </p>
        <ul>
          <li>replying to your question or complaint;</li>
          <li>fixing a problem you report with the site or the case tool;</li>
          <li>publishing your feedback without your name or with your full name, if you have consented.</li>
        </ul>
        <p>
          Your message and contact details are required in the form; without
          them we cannot reply. The mobile number or email given in the form is
          never sent to any government office automatically — sending anything
          to an office is always your own task.
        </p>
        <p>
          Only authorised admins can access the database, logging in with a
          strong password and a 6-digit TOTP code. The option to delete messages
          is in the admin dashboard.
        </p>
      </section>

      <section id="ai-data" className="legal-section">
        <h2>5. AI, voice and other service providers</h2>
        <p>AI’s role in Vivus is limited and optional:</p>
        <ul>
          <li>
            <strong>Browser voice recognition:</strong> pressing the mic uses
            your browser’s speech-to-text feature. Note that some browsers such
            as Chrome may send audio to their own cloud servers (such as
            Google) for this. That is outside Vivus’s control. You can always
            choose to type instead.
          </li>
          <li>
            <strong>Sarvam AI (optional):</strong> if a Sarvam key is set on
            the server, these jobs may be sent to Sarvam AI (api.sarvam.ai) —
            the audio recorded from the mic (up to 30 seconds, so Dictate or
            Saaras can write it down); the text of your story (only to extract
            the details you stated); the text to be read aloud when you press
            “Listen” (Bulbul); a photo of a paper, only when you yourself press
            “Read with AI” (Document AI, together with a short summary of the
            paper’s kind and status for an AI hint); text you paste to translate
            (Mayura); and a question you ask the helper (embeddings and Sarvam
            105B). Vivus does not save your audio, photo or the text of these
            requests on its own server. If the key is not set, these features
            stay off and your data does not reach Sarvam.
          </li>
          <li>
            <strong>Cloudflare Turnstile (optional):</strong> if Turnstile is
            switched on to stop form spam, a security token is sent to
            Cloudflare. It is used for the site’s security check.
          </li>
          <li>
            <strong>Google Analytics 4 (optional, with consent):</strong>{" "}
            Google Analytics loads only if a GA ID is set for the site and you
            choose “Allow analytics” in the cookie notice. Without permission,
            neither is the gtag script loaded nor any cookie created.
          </li>
        </ul>
        <p>
          These service providers are governed by their own privacy policies.
          We do not send your information to them for selling or for
          advertising.
        </p>
      </section>

      <section id="cookies" className="legal-section">
        <h2>6. Cookie notice</h2>
        <p>
          <strong>Essential storage:</strong> Vivus keeps your case in browser
          local storage (<code>vivus.case.v1</code>) and remembers your
          preferences (<code>vivus.textSize</code>,{" "}
          <code>vivus.cookieConsent.v1</code>). These are needed for the site
          to work properly and cannot be switched off.
        </p>
        <p>
          <strong>Analytics cookies:</strong> Google Analytics 4 loads only
          when a GA ID is set on the site and you choose “Allow analytics”.
          Google may then create a cookie such as <code>_ga</code> and learn
          which pages you viewed and for how long. IP anonymisation is kept on.
        </p>
        <p>
          <strong>Advertising cookies:</strong> none. We do not show ads and do
          not use advertising-network cookies.
        </p>
        <p>
          If you change your mind later, clear the site data in your browser and
          choose “Essential only” — analytics will not load again. (The cookie
          notice also has an option to clear your choice.)
        </p>
      </section>

      <section id="rakhne-ki-avadhi" className="legal-section">
        <h2>7. How long we keep it</h2>
        <ul>
          <li>
            <strong>Your case:</strong> until you delete it or clear your
            browser data — the responsibility and control remain entirely with
            you.
          </li>
          <li>
            <strong>Contact messages:</strong> for as long as needed to reply
            and resolve the complaint, and then they are usually deleted within
            12 months. You can ask for earlier deletion.
          </li>
          <li>
            <strong>Rate-limit hashes:</strong> at most 24 hours (after cleanup).
          </li>
          <li>
            <strong>Admin sessions:</strong> expire automatically after 8 hours
            and are deleted immediately on logout.
          </li>
        </ul>
      </section>

      <section id="rights" className="legal-section">
        <h2>8. Your rights</h2>
        <p>Your main data rights and how to exercise them:</p>
        <ul>
          <li>
            <strong>Access and correction:</strong> every detail in your case
            can be corrected with “Edit” on the case page. To know what a
            contact message contains, write to us with the reference number.
          </li>
          <li>
            <strong>Erasure:</strong> the case is removed instantly with
            “Remove this case”. To have a contact message deleted, write
            through the form with the reference number (such as VVS-XXXXXX).
          </li>
          <li>
            <strong>Withdrawing feedback:</strong> request removal of published
            feedback in the same way.
          </li>
          <li>
            <strong>Complaint:</strong> if you are not satisfied with our
            reply, write again through the form choosing “Data request or
            complaint”. Under applicable law you remain free to take your
            complaint to a regulator.
          </li>
        </ul>
        <p>
          Requests usually take up to 30 days to complete. To verify identity we
          will ask you only for the information needed to connect you with the
          request.
        </p>
      </section>

      <section id="bachche" className="legal-section">
        <h2>9. Children and sensitive cases</h2>
        <p>
          Vivus is built for older beneficiaries and their families. Anyone
          under 18 should use the contact form with a guardian’s consent. In an
          emergency, call <a href="tel:112">112</a> immediately — Vivus’s form
          is not an emergency service.
        </p>
        <p>
          We never ask you for an OTP, ATM PIN, bank password or Aadhaar OTP. If
          someone claims to be from Vivus or a government officer and asks for
          money, do not give it and{" "}
          <Link href="/en/madad#contact">let us know</Link>.
        </p>
      </section>

      <section id="badlav" className="legal-section">
        <h2>10. Changes and contact</h2>
        <p>
          If the policy changes, we will put the new date on this page. For
          major changes, a clear notice will be shown on the site. This policy
          was last reviewed on {reviewed}.
        </p>
        <p>
          For a question, request or complaint, write to us from the{" "}
          <Link href="/en/madad#contact">Help and contact page</Link>.
        </p>
      </section>
    </>
  );
}

export function PrivacyContent({ lang }: { lang: Lang }) {
  const t = COPY[lang];
  return (
    <div lang={lang}>
      <PageHero
        lang={lang}
        eyebrow={t.heroEyebrow}
        title={t.heroTitle}
        lead={t.heroLead}
        breadcrumb={[{ href: t.path, label: t.crumb }]}
      >
        <p className="page-hero-meta">{t.updated}</p>
      </PageHero>

      <section className="section section-white">
        <div className="container legal-layout">
          <aside className="legal-toc">
            <nav aria-label={t.tocAria}>
              <p className="legal-toc-title">{t.tocTitle}</p>
              <ul>
                {TOC.map((item) => (
                  <li key={item.href}>
                    <a href={item.href}>{item[lang]}</a>
                  </li>
                ))}
              </ul>
            </nav>
          </aside>

          <div className="legal-body">
            {lang === "en" ? <EnglishBody /> : <HindiBody />}
          </div>
        </div>
      </section>
    </div>
  );
}
