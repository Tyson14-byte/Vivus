export interface FaqItem {
  q: string;
  a: string;
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    q: "क्या Vivus कोई सरकारी पोर्टल है?",
    a: "नहीं। Vivus एक स्वतंत्र सहायता टूल है। यह हरियाणा सरकार, समाज कल्याण विभाग या किसी सरकारी पोर्टल से जुड़ा नहीं है और सरकारी फ़ॉर्म की नकल नहीं बनाता। हम आपकी बात से कार्यालय के लिए एक साफ़ आवेदन पत्र और आगे के कदमों की याद तैयार करते हैं।",
  },
  {
    q: "क्या Vivus मेरी ओर से आवेदन जमा करता है?",
    a: "नहीं। कोई भी पोर्टल अपने आप सबमिट नहीं होता। आप पत्र को पढ़ते या सुनते हैं, प्रिंट या PDF सेव करते हैं, फिर कार्यालय में ख़ुद जमा करते हैं। जमा करने के बाद आप तारीख़, संदर्भ नंबर और आगे की बातचीत यहाँ दर्ज करते हैं।",
  },
  {
    q: "मेरी जानकारी कहाँ रहती है?",
    a: "आपका केस — नाम, पता, PPP नंबर, फ़ोटो, बातचीत का हिसाब और काग़ज़ से निकाला गया मसौदा — आपके ब्राउज़र की अपनी स्टोरेज में इसी फ़ोन या कंप्यूटर पर रहता है। हम उसे अपने सर्वर पर नहीं रखते और काग़ज़ की फ़ोटो सेव नहीं करते। जब आप ख़ुद “AI से पढ़वाइए” दबाते हैं, तभी फ़ोटो Sarvam AI (Document AI) को भेजी जाती है; वह भी Vivus के पास सेव नहीं होती। सर्वर पर सिर्फ़ संपर्क फ़ॉर्म का संदेश जाता है। विस्तार से प्राइवेसी नीति में पढ़िए।",
  },
  {
    q: "AI कौन-सा काम करता है और कौन-सा नहीं?",
    a: "AI वैकल्पिक है और सिर्फ़ मदद करता है: आवाज़ को साफ़ लिखना (Dictate/Saaras), कहानी से सिर्फ़ बताई हुई जानकारी निकालना (Sarvam 105B), काग़ज़ की फ़ोटो से जानकारी का मसौदा (Document AI), काग़ज़ या पत्र का अनुवाद (Mayura), पढ़कर सुनाना (Bulbul), और सहायक के जवाब जो सिर्फ़ Vivus के पन्नों से बनते हैं। AI की राय सिर्फ़ संकेत होती है। कौन-सा कदम अगला है, कौन-सा काग़ज़ चाहिए और पत्र में क्या लिखा जाएगा — यह नियम और तय टेम्पलेट तय करते हैं, और हर जानकारी आपकी मंज़ूरी के बाद ही आगे बढ़ती है।",
  },
  {
    q: "क्या पेंशन पक्का बहाल हो जाएगी?",
    a: "इसका वादा कोई नहीं कर सकता। रिकॉर्ड सुधारने और पेंशन बहाल करने का फ़ैसला संबंधित कार्यालय करता है। Vivus आपका आवेदन साफ़-सुथरा बनाता है, काग़ज़ों की याद दिलाता है और हर बातचीत का हिसाब रखता है ताकि आपको बार-बार शुरू से न बताना पड़े।",
  },
  {
    q: "कौन-से काग़ज़ चाहिए? क्या सूची पक्की है?",
    a: "नहीं। हमारी सूची सिर्फ़ सुझाव है — PPP की प्रति, पासबुक की प्रति, पहचान पत्र, तस्वीर और यह आवेदन पत्र। ज़रूरी काग़ज़, उनकी प्रतियाँ और शुल्क (अगर कोई हो) की पुष्टि आपको संबंधित कार्यालय या आधिकारिक हेल्पलाइन से ही करनी चाहिए। Vivus कोई सरकारी शुल्क या समय-सीमा नहीं बताता।",
  },
  {
    q: "क्या केस दूसरे फ़ोन पर खुलेगा?",
    a: "अभी नहीं। केस इसी ब्राउज़र में सुरक्षित रहता है, इसलिए दूसरे फ़ोन या इंकॉग्निटो विंडो में वह अपने आप नहीं दिखेगा। ब्राउज़र का डेटा साफ़ करने पर भी केस हट सकता है — इसलिए ज़रूरी काग़ज़ प्रिंट या PDF में सेव कीजिए। केस को पूरा हटाने के लिए 'यह केस हटाइए' बटन है।",
  },
  {
    q: "अगर कार्यालय ने कोई और काग़ज़ या शुल्क माँगा तो?",
    a: "वही माँग आधिकारिक है। Vivus की सूची या पत्र कार्यालय की माँग को नहीं बदलता। कार्यालय में जो कहा जाए, उसे 'बातचीत दर्ज कीजिए' में लिखिए और अगली तारीख़ डालिए। कोई शुल्क या रिश्वत माँगी जाए तो रसीद माँगिए और शिकायत दर्ज कीजिए।",
  },
];

/** English translations of FAQ_ITEMS, in the same order. */
export const FAQ_ITEMS_EN: FaqItem[] = [
  {
    q: "Is Vivus a government portal?",
    a: "No. Vivus is an independent help tool. It is not connected to the Government of Haryana, the Social Welfare Department or any government portal, and it does not imitate any official form. We turn your story into a clear application letter for the office and a reminder of the next steps.",
  },
  {
    q: "Does Vivus submit my application for me?",
    a: "No. Nothing is submitted to any portal automatically. You read or listen to the letter, print it or save it as a PDF, and then submit it at the office yourself. After submitting, you record the date, reference number and further conversations here.",
  },
  {
    q: "Where does my information live?",
    a: "Your case — name, address, PPP number, photo, conversation notes and any draft read from a paper — stays in your own browser storage on this phone or computer. We do not keep it on our server and never store your paper photo. Only when you yourself press “Read with AI” does the photo go to Sarvam AI (Document AI); Vivus does not save it there either. Only a message sent through the contact form reaches our server. Read the privacy policy for details.",
  },
  {
    q: "What does AI do, and what does it not do?",
    a: "AI is optional and only helps: writing down your voice cleanly (Dictate/Saaras), extracting only the facts you stated from your story (Sarvam 105B), drafting details from a photo of a paper (Document AI), translating a paper or letter (Mayura), reading text aloud (Bulbul), and answering questions using only Vivus's own pages. AI's opinion is only a hint. Which step comes next, which papers are needed and what the letter says are decided by rules and fixed templates, and every detail moves forward only after your approval.",
  },
  {
    q: "Will my pension definitely restart?",
    a: "No one can promise that. The decision to correct the record and restart the pension rests with the concerned office. Vivus helps you prepare a clean application, remember your papers and keep a record of every conversation so you do not have to start from scratch each time.",
  },
  {
    q: "Which papers do I need? Is the list final?",
    a: "No. Our list is only a suggestion — a copy of the PPP, a copy of the passbook, an identity document, a photograph and this application letter. Please confirm the required papers, their copies and any fees with the concerned office or an official helpline. Vivus does not state any official fee or deadline.",
  },
  {
    q: "Will my case open on another phone?",
    a: "Not right now. The case is saved only in this browser, so it will not appear automatically on another phone or in an incognito window. Clearing browser data can also remove it — so save important papers as a printout or PDF. Use the “Remove this case” button to delete the case completely.",
  },
  {
    q: "What if the office asks for another paper or a fee?",
    a: "Whatever the office asks for is what counts. Vivus’s list or letter does not override the office’s requirements. Write down what you are told under “Record the conversation” and add the next date. If anyone asks for a fee or a bribe, ask for a receipt and file a complaint.",
  },
];
