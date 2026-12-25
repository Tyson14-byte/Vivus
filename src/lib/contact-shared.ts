export const CONTACT_TOPICS = [
  { value: "general", label: "सामान्य सवाल" },
  { value: "bug", label: "साइट या केस में दिक्कत" },
  { value: "pilot", label: "पायलट या साझेदारी" },
  { value: "data", label: "डेटा अनुरोध या शिकायत" },
  { value: "feedback", label: "सुझाव या प्रतिक्रिया" },
] as const;

export type ContactTopic = (typeof CONTACT_TOPICS)[number]["value"];

/** English labels for the same topic values, in the same order. */
export const CONTACT_TOPICS_EN: ReadonlyArray<{ value: ContactTopic; label: string }> = [
  { value: "general", label: "General question" },
  { value: "bug", label: "Problem with the site or a case" },
  { value: "pilot", label: "Pilot or partnership" },
  { value: "data", label: "Data request or complaint" },
  { value: "feedback", label: "Suggestion or feedback" },
];

export function topicLabel(value: string): string {
  return CONTACT_TOPICS.find((t) => t.value === value)?.label ?? "अन्य";
}

export const CONTACT_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  messageMin: 10,
  messageMax: 2000,
} as const;
