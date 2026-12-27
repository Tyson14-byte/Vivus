import type { Lang } from "@/lib/i18n";

export const FIELD_KEYS = [
  "fullName",
  "guardianName",
  "age",
  "village",
  "district",
  "pppId",
  "pensionType",
  "phone",
] as const;

export type FieldKey = (typeof FIELD_KEYS)[number];

/** Fields a paper or letter can fill — everything except the optional phone number. */
export function fieldKeysForDoc(): FieldKey[] {
  return FIELD_KEYS.filter((key) => key !== "phone");
}

export type FieldSource = "paper" | "voice" | "none";

export interface CaseFields {
  fullName: string;
  guardianName: string;
  age: string;
  village: string;
  district: string;
  pppId: string;
  pensionType: string;
  phone: string;
}

export const EMPTY_FIELDS: CaseFields = {
  fullName: "",
  guardianName: "",
  age: "",
  village: "",
  district: "",
  pppId: "",
  pensionType: "",
  phone: "",
};

export const FIELD_META: Record<
  FieldKey,
  { label: string; helper?: string; placeholder: string; inputMode?: "text" | "numeric" | "tel" }
> = {
  fullName: {
    label: "आपका पूरा नाम",
    placeholder: "जैसे: राम कुमार",
  },
  guardianName: {
    label: "पिता या पति का नाम",
    placeholder: "जैसे: हरि सिंह",
  },
  age: {
    label: "उम्र (साल में)",
    placeholder: "जैसे: 68",
    inputMode: "numeric",
  },
  village: {
    label: "गाँव या मोहल्ला",
    placeholder: "जैसे: बरवाला",
  },
  district: {
    label: "ज़िला",
    placeholder: "जैसे: हिसार",
  },
  pppId: {
    label: "परिवार पहचान पत्र (PPP) नंबर",
    helper: "नमूना केस में 123456789 है। अपना नंबर काग़ज़ से मिलाकर भरिए।",
    placeholder: "जैसे: 123456789",
  },
  pensionType: {
    label: "कौन-सी पेंशन रुकी है?",
    placeholder: "पेंशन चुनिए",
  },
  phone: {
    label: "मोबाइल नंबर (चाहें तो)",
    helper: "सिर्फ़ इसी फ़ोन में रहेगा। कार्यालय को अपने आप नहीं भेजा जाता।",
    placeholder: "10 अंकों का नंबर",
    inputMode: "tel",
  },
};

/**
 * English labels for the same fields. Stored values (pension scheme keys)
 * stay canonical Hindi strings so one saved case opens in either language.
 */
export const FIELD_META_EN: Record<
  FieldKey,
  { label: string; helper?: string; placeholder: string; inputMode?: "text" | "numeric" | "tel" }
> = {
  fullName: {
    label: "Your full name",
    placeholder: "For example: Ram Kumar",
  },
  guardianName: {
    label: "Father's or husband's name",
    placeholder: "For example: Hari Singh",
  },
  age: {
    label: "Age (in years)",
    placeholder: "For example: 68",
    inputMode: "numeric",
  },
  village: {
    label: "Village or locality",
    placeholder: "For example: Barwala",
  },
  district: {
    label: "District",
    placeholder: "For example: Hisar",
  },
  pppId: {
    label: "Family ID (PPP) number",
    helper: "In the sample case it is 123456789. Copy your number from your paper.",
    placeholder: "For example: 123456789",
  },
  pensionType: {
    label: "Which pension has stopped?",
    placeholder: "Choose pension",
  },
  phone: {
    label: "Mobile number (optional)",
    helper: "Stays only on this phone. Never sent to the office automatically.",
    placeholder: "10-digit number",
    inputMode: "tel",
  },
};

export function fieldMeta(key: FieldKey, lang: Lang = "hi") {
  return lang === "en" ? FIELD_META_EN[key] : FIELD_META[key];
}

export const PENSION_TYPES = [
  "वृद्धावस्था पेंशन",
  "विधवा पेंशन",
  "दिव्यांग पेंशन",
  "अन्य पेंशन",
] as const;

export const PENSION_TYPE_LABELS_EN: Record<(typeof PENSION_TYPES)[number], string> = {
  "वृद्धावस्था पेंशन": "Old-age pension",
  "विधवा पेंशन": "Widow pension",
  "दिव्यांग पेंशन": "Disability pension",
  "अन्य पेंशन": "Other pension",
};

/** Display label for a stored pension scheme key ("वृद्धावस्था पेंशन" → "Old-age pension" in English). */
export function pensionTypeLabel(value: string, lang: Lang = "hi"): string {
  if (lang === "hi") return value;
  const label = PENSION_TYPE_LABELS_EN[value as (typeof PENSION_TYPES)[number]];
  return label ?? value;
}

export type CaseStep = "start" | "document" | "facts" | "application" | "submit" | "track";

export const STEP_ORDER: CaseStep[] = [
  "start",
  "facts",
  "application",
  "track",
];

export type MismatchChoice = "alive" | "confirm_first" | null;

export type DocKind = "none" | "sample" | "upload";

export interface DocInfo {
  kind: DocKind;
  imageDataUrl?: string;
}

export type CaseStage = "draft" | "submitted" | "record_fixed" | "closed";

export interface Submission {
  date: string;
  office: string;
  refNumber: string;
  hasRef: boolean;
}

export const LOG_MODES = ["phone", "office", "online", "other"] as const;

export type LogMode = (typeof LOG_MODES)[number];
export type LogOutcome = "pending" | "record_fixed" | "pension_credited";

export interface LogEntry {
  id: string;
  date: string;
  mode: LogMode;
  note: string;
  outcome: LogOutcome;
  nextFollowUp: string;
  createdAt: number;
}

export interface CaseState {
  version: 1;
  step: CaseStep;
  caseNumber: string;
  createdAt: number;
  updatedAt: number;
  transcript: string;
  structuredByAI: boolean;
  fields: CaseFields;
  sources: Record<FieldKey, FieldSource>;
  editedFields: FieldKey[];
  mismatchDetected: boolean;
  mismatchChoice: MismatchChoice;
  doc: DocInfo;
  applicationRead: boolean;
  applicationConfirmed: boolean;
  printed: boolean;
  stage: CaseStage;
  submission: Submission | null;
  followUpDate: string;
  logs: LogEntry[];
  closedAt: number | null;
  isSample: boolean;
}

export const LOG_MODE_LABELS: Record<LogMode, string> = {
  phone: "फ़ोन",
  office: "कार्यालय जाकर",
  online: "ऑनलाइन",
  other: "और कुछ",
};

export const LOG_OUTCOME_LABELS: Record<LogOutcome, string> = {
  pending: "अभी जाँच में है",
  record_fixed: "रिकॉर्ड सुधर गया",
  pension_credited: "पेंशन खाते में आ गई",
};

export const LOG_MODE_LABELS_EN: Record<LogMode, string> = {
  phone: "Phone",
  office: "Visited office",
  online: "Online",
  other: "Other",
};

export const LOG_OUTCOME_LABELS_EN: Record<LogOutcome, string> = {
  pending: "Still under review",
  record_fixed: "Record corrected",
  pension_credited: "Pension credited",
};

export function logModeLabel(mode: LogMode, lang: Lang = "hi"): string {
  return lang === "en" ? LOG_MODE_LABELS_EN[mode] : LOG_MODE_LABELS[mode];
}

export function logOutcomeLabel(outcome: LogOutcome, lang: Lang = "hi"): string {
  return lang === "en" ? LOG_OUTCOME_LABELS_EN[outcome] : LOG_OUTCOME_LABELS[outcome];
}
