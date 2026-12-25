import type { Lang } from "@/lib/i18n";
import { formatCaseDate, toDateInput } from "./format";
import { pensionTypeLabel, type CaseState } from "./types";

/**
 * Legal wording comes from these reviewed, static templates — never from the
 * AI. Rules decide which variant applies; the person approves the result.
 * Hindi (`/case`) is the original template for Haryana offices; English
 * (`/en/case`) is its plain-English counterpart, with no new facts, fees,
 * forms or deadlines added.
 */

export const ENCLOSURE_SUGGESTIONS = [
  "परिवार पहचान पत्र (PPP) की प्रति",
  "पेंशन खाते की पासबुक की प्रति",
  "पहचान पत्र की प्रति",
  "पासपोर्ट आकार की तस्वीर (यदि माँगी जाए)",
  "यह आवेदन पत्र",
] as const;

export const ENCLOSURE_SUGGESTIONS_EN = [
  "Copy of the Family ID (PPP) card",
  "Copy of the pension account passbook",
  "Copy of an identity document",
  "Passport-size photograph (if asked for)",
  "This application letter",
] as const;

export const UNVERIFIED_CHECKLIST_NOTE =
  "यह सिर्फ़ सुझाव सूची है, सरकारी सूची नहीं। कार्यालय में पुष्टि करें कि कौन-से काग़ज़ और कितनी प्रतियाँ चाहिए।";

export const UNVERIFIED_CHECKLIST_NOTE_EN =
  "This is only a suggested list, not an official list. Confirm with the office which papers and how many copies are needed.";

export function enclosureSuggestions(lang: Lang = "hi"): readonly string[] {
  return lang === "en" ? ENCLOSURE_SUGGESTIONS_EN : ENCLOSURE_SUGGESTIONS;
}

export function checklistNote(lang: Lang = "hi"): string {
  return lang === "en" ? UNVERIFIED_CHECKLIST_NOTE_EN : UNVERIFIED_CHECKLIST_NOTE;
}

export interface ApplicationContent {
  subject: string;
  addressee: string[];
  salutation: string;
  paragraphs: string[];
  requestLine: string;
  closing: string;
  signatureName: string;
  signatureLine: string;
  place: string;
  dateLabel: string;
  enclosures: readonly string[];
  footnote: string;
  speechText: string;
}

function buildApplicationHi(state: CaseState, today: Date): ApplicationContent {
  const f = state.fields;
  const officeDistrict = f.district.trim() || "संबंधित";
  const subject =
    state.mismatchChoice === "confirm_first"
      ? 'परिवार पहचान पत्र (PPP) की स्थिति की पुष्टि और गलत "मृत" प्रविष्टि सुधारने हेतु आवेदन'
      : 'परिवार पहचान पत्र (PPP) में गलत रूप से दर्ज "मृत" प्रविष्टि सुधारने और रुकी हुई पेंशन बहाल करने हेतु आवेदन';

  const addressee = [
    "जिला समाज कल्याण अधिकारी / संबंधित राज्य सामाजिक सुरक्षा कार्यालय",
    `जिला ${officeDistrict}, हरियाणा`,
  ];

  const salutation = "महोदय / महोदया,";

  const paragraphs = [
    `मैं ${f.fullName}, पिता/पति श्री/श्रीमती ${f.guardianName}, आयु ${f.age} वर्ष, ग्राम/नगर ${f.village}, जिला ${f.district}, परिवार पहचान पत्र (PPP) संख्या ${f.pppId} का निवासी हूँ। मैं ${f.pensionType} का लाभार्थी हूँ।`,
    'मैं सूचित करना चाहता/चाहती हूँ कि मैं जीवित हूँ, परंतु मेरे परिवार पहचान पत्र / संबंधित रिकॉर्ड में मेरी स्थिति "मृत" दर्ज हो गई है। इस कारण मेरी पेंशन का भुगतान रुक गया है।',
  ];

  const requestLine =
    state.mismatchChoice === "confirm_first"
      ? 'अतः आपसे विनम्र निवेदन है कि मेरे रिकॉर्ड की स्थिति की पुष्टि करें और यदि "मृत" प्रविष्टि गलत है, तो उसे सुधारने की प्रक्रिया बताएँ तथा आवश्यक सत्यापन के लिए मुझे सूचित करें।'
      : 'अतः आपसे विनम्र निवेदन है कि मेरे रिकॉर्ड में दर्ज गलत "मृत" प्रविष्टि की जाँच कर उसे सुधारने तथा मेरी रुकी हुई पेंशन बहाल करने की कृपा करें। आवश्यक सत्यापन या दस्तावेज़ के लिए मैं कार्यालय में उपस्थित होने को तैयार हूँ।';

  const dateLabel = formatCaseDate(toDateInput(today), "hi");

  const footnote =
    "टिप्पणी: यह पत्र Vivus के टेम्पलेट और आपकी दी गई जानकारी से तैयार हुआ है। यह कोई सरकारी फ़ॉर्म नहीं है। कार्यालय में जमा करने से पहले तारीख़, जानकारी और ज़रूरी काग़ज़ की पुष्टि कर लें।";

  const speechParagraphs = [
    `${salutation} मैं ${f.fullName}, पिता या पति ${f.guardianName}, आयु ${f.age} वर्ष, ग्राम ${f.village}, जिला ${f.district}, परिवार पहचान पत्र संख्या ${f.pppId} का निवासी हूँ। मैं ${f.pensionType} का लाभार्थी हूँ।`,
    "मैं सूचित करना चाहता हूँ कि मैं जीवित हूँ, परंतु मेरे रिकॉर्ड में मेरी स्थिति मृत दर्ज हो गई है, जिससे मेरी पेंशन रुक गई है।",
    state.mismatchChoice === "confirm_first"
      ? "कृपया मेरे रिकॉर्ड की स्थिति की पुष्टि करें और यदि प्रविष्टि गलत है तो उसे सुधारने की प्रक्रिया बताएँ।"
      : "कृपया मेरे रिकॉर्ड में दर्ज गलत मृत प्रविष्टि की जाँच कर उसे सुधारें और मेरी रुकी हुई पेंशन बहाल करें। मैं आवश्यक सत्यापन के लिए कार्यालय आने को तैयार हूँ।",
    "धन्यवाद।",
  ];

  return {
    subject,
    addressee,
    salutation,
    paragraphs,
    requestLine,
    closing: "सधन्यवाद,",
    signatureName: f.fullName,
    signatureLine: "हस्ताक्षर: ______________________",
    place: `स्थान: ${f.village}, ${f.district}`,
    dateLabel: `दिनांक: ${dateLabel}`,
    enclosures: ENCLOSURE_SUGGESTIONS,
    footnote,
    speechText: speechParagraphs.join("\n\n"),
  };
}

function buildApplicationEn(state: CaseState, today: Date): ApplicationContent {
  const f = state.fields;
  const officeDistrict = f.district.trim();
  const scheme = pensionTypeLabel(f.pensionType, "en");
  const subject =
    state.mismatchChoice === "confirm_first"
      ? 'Application to confirm the status in the Family ID (PPP) record and correct the wrongly recorded "deceased" entry'
      : 'Application to correct the wrongly recorded "deceased" entry in the Family ID (PPP) record and restore the stopped pension';

  const addressee = [
    "District Social Welfare Officer / concerned State Social Security Office",
    officeDistrict ? `District ${officeDistrict}, Haryana` : "Haryana",
  ];

  const salutation = "Sir / Madam,";

  const paragraphs = [
    `I am ${f.fullName}, son/daughter/wife of ${f.guardianName}, aged ${f.age} years, resident of village/town ${f.village}, district ${f.district}, Family ID (PPP) number ${f.pppId}. I am a beneficiary of ${scheme}.`,
    'I wish to inform you that I am alive, but my status has been recorded as "deceased" in my Family ID / related records. Because of this, my pension payment has stopped.',
  ];

  const requestLine =
    state.mismatchChoice === "confirm_first"
      ? 'I therefore request you to confirm the status in my record and, if the "deceased" entry is wrong, tell me the procedure to correct it and inform me of the verification needed.'
      : 'I therefore request you to check the wrongly recorded "deceased" entry in my record, correct it and restore my stopped pension. I am ready to appear at the office for any verification or documents needed.';

  const dateLabel = formatCaseDate(toDateInput(today), "en");

  const footnote =
    "Note: This letter was prepared from Vivus's template and the information you provided. It is not an official form. Before submitting it at the office, confirm the date, details and required documents.";

  const speechParagraphs = [
    `${salutation} I am ${f.fullName}, son or daughter or wife of ${f.guardianName}, aged ${f.age} years, resident of village ${f.village}, district ${f.district}, Family ID number ${f.pppId}. I am a beneficiary of ${scheme}.`,
    "I wish to inform you that I am alive, but my status has been recorded as deceased in my record, because of which my pension has stopped.",
    state.mismatchChoice === "confirm_first"
      ? "Please confirm the status in my record and, if the entry is wrong, tell me the procedure to correct it."
      : "Please check the wrongly recorded deceased entry in my record, correct it and restore my stopped pension. I am ready to come to the office for any verification needed.",
    "Thank you.",
  ];

  return {
    subject,
    addressee,
    salutation,
    paragraphs,
    requestLine,
    closing: "Yours faithfully,",
    signatureName: f.fullName,
    signatureLine: "Signature: ______________________",
    place: `Place: ${f.village}, ${f.district}`,
    dateLabel: `Date: ${dateLabel}`,
    enclosures: ENCLOSURE_SUGGESTIONS_EN,
    footnote,
    speechText: speechParagraphs.join("\n\n"),
  };
}

export function buildApplication(
  state: CaseState,
  today = new Date(),
  lang: Lang = "hi",
): ApplicationContent {
  return lang === "en" ? buildApplicationEn(state, today) : buildApplicationHi(state, today);
}
