import type { CaseFields } from "./types";

export const SAMPLE_TRANSCRIPT =
  "मेरा नाम राम कुमार है। मेरे पिता का नाम श्री हरि सिंह है। मेरी उम्र 68 साल है। मैं गाँव बरवाला, जिला हिसार में रहता हूँ। मेरा परिवार पहचान पत्र नंबर 123456789 है। मेरी वृद्धावस्था पेंशन रुक गई है। कार्यालय के काग़ज़ में मुझे मृत दिखाया गया है, जबकि मैं जीवित हूँ।";

export const SAMPLE_FIELDS: CaseFields = {
  fullName: "राम कुमार",
  guardianName: "हरि सिंह",
  age: "68",
  village: "बरवाला",
  district: "हिसार",
  pppId: "123456789",
  pensionType: "वृद्धावस्था पेंशन",
  phone: "",
};

export const SAMPLE_DOC_ROWS: Array<{ key: keyof CaseFields | "status"; label: string; value: string }> = [
  { key: "fullName", label: "सदस्य का नाम", value: "राम कुमार" },
  { key: "guardianName", label: "पिता / पति का नाम", value: "हरि सिंह" },
  { key: "age", label: "आयु", value: "68 वर्ष" },
  { key: "village", label: "ग्राम / नगर", value: "बरवाला" },
  { key: "district", label: "ज़िला", value: "हिसार" },
  { key: "pppId", label: "परिवार आईडी (PPP)", value: "123456789" },
  { key: "pensionType", label: "पेंशन श्रेणी", value: "वृद्धावस्था पेंशन" },
  { key: "status", label: "सदस्य की स्थिति", value: "मृत" },
];

export const SAMPLE_SUGGESTIONS = [
  "पेंशन नहीं आई",
  "नाम गलत है",
  "रिकॉर्ड में मौत दर्ज है",
];

/* ---- English sample (same fictional person; stored fields stay compatible) ---- */

export const SAMPLE_TRANSCRIPT_EN =
  "My name is Ram Kumar. My father's name is Hari Singh. I am 68 years old. I live in Barwala village, Hisar district. My Family ID number is 123456789. My old-age pension has stopped. The office papers show me as deceased, while I am alive.";

export const SAMPLE_FIELDS_EN: CaseFields = {
  fullName: "Ram Kumar",
  guardianName: "Hari Singh",
  age: "68",
  village: "Barwala",
  district: "Hisar",
  pppId: "123456789",
  // Canonical scheme key (same value as the Hindi sample) — displayed in English.
  pensionType: "वृद्धावस्था पेंशन",
  phone: "",
};

export const SAMPLE_DOC_ROWS_EN: Array<{ key: keyof CaseFields | "status"; label: string; value: string }> = [
  { key: "fullName", label: "Member's name", value: "Ram Kumar" },
  { key: "guardianName", label: "Father / husband's name", value: "Hari Singh" },
  { key: "age", label: "Age", value: "68 years" },
  { key: "village", label: "Village / town", value: "Barwala" },
  { key: "district", label: "District", value: "Hisar" },
  { key: "pppId", label: "Family ID (PPP)", value: "123456789" },
  { key: "pensionType", label: "Pension category", value: "Old-age pension" },
  { key: "status", label: "Member's status", value: "Deceased" },
];

export const SAMPLE_SUGGESTIONS_EN = [
  "Pension not received",
  "Name is wrong",
  "Record shows deceased",
];
