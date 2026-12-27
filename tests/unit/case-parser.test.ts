import { describe, expect, it } from "vitest";
import {
  applyAiStoryFields,
  buildFieldsFromStory,
  extractStoryFields,
  mergeFields,
  normalizeDigits,
  verifyAiIdentifier,
} from "@/lib/case/parser";
import {
  SAMPLE_FIELDS,
  SAMPLE_FIELDS_EN,
  SAMPLE_TRANSCRIPT,
  SAMPLE_TRANSCRIPT_EN,
} from "@/lib/case/sample";
import {
  EMPTY_FIELDS,
  FIELD_KEYS,
  type CaseFields,
  type FieldKey,
  type FieldSource,
} from "@/lib/case/types";

function sourcesFor(fields: CaseFields): Record<FieldKey, FieldSource> {
  const out = {} as Record<FieldKey, FieldSource>;
  for (const key of FIELD_KEYS) out[key] = fields[key] ? "voice" : "none";
  return out;
}

const EMPTY_AI_STORY = {
  fullName: null,
  guardianName: null,
  age: null,
  village: null,
  district: null,
  pppId: null,
  pensionType: null,
  phone: null,
};

describe("normalizeDigits", () => {
  it("converts Devanagari digits to Western digits", () => {
    expect(normalizeDigits("१२३४५६७८९०")).toBe("1234567890");
  });

  it("leaves other text untouched", () => {
    expect(normalizeDigits("राम कुमार 68")).toBe("राम कुमार 68");
  });
});

describe("extractStoryFields", () => {
  it("extracts the sample story exactly", () => {
    expect({ ...extractStoryFields(SAMPLE_TRANSCRIPT), phone: "" }).toEqual(SAMPLE_FIELDS);
    // The sample story has no phone number, so the parser leaves it unset.
    expect(extractStoryFields(SAMPLE_TRANSCRIPT).phone).toBeUndefined();
  });

  it("never invents fields that were not spoken", () => {
    const fields = extractStoryFields("मेरी पेंशन रुक गई है।");
    expect(fields).toEqual({});
    expect(fields.fullName).toBeUndefined();
    expect(fields.pppId).toBeUndefined();
    expect(fields.phone).toBeUndefined();
  });

  it("handles Devanagari digits and a +91 phone number", () => {
    const fields = extractStoryFields(
      "मेरा नाम सुनीता देवी है। उम्र ७२ साल है। विधवा पेंशन रुकी है। मोबाइल +91 98123 45678 है।",
    );
    expect(fields.fullName).toBe("सुनीता देवी");
    expect(fields.age).toBe("72");
    expect(fields.pensionType).toBe("विधवा पेंशन");
    expect(fields.phone).toBe("9812345678");
  });

  it("strips honorifics from names", () => {
    const fields = extractStoryFields("मेरा नाम श्रीमती कमला देवी है।");
    expect(fields.fullName).toBe("कमला देवी");
  });

  it("handles empty input safely", () => {
    expect(extractStoryFields("")).toEqual({});
    expect(buildFieldsFromStory("")).toEqual(EMPTY_FIELDS);
  });

  it("rejects implausible ages and malformed PPP numbers", () => {
    expect(extractStoryFields("उम्र 999 साल है।").age).toBeUndefined();
    expect(extractStoryFields("परिवार पहचान पत्र नंबर 12 है।").pppId).toBeUndefined();
  });

  it("reads a 12-digit Family ID stated with the Hindi word “नंबर”", () => {
    // Found live: “परिवार आईडी नंबर 123456789012 है” was skipped when “नंबर” was not an allowed suffix.
    const fields = extractStoryFields(
      "मेरी विधवा पेंशन बंद हो गई है। परिवार आईडी नंबर 123456789012 है और मोबाइल नंबर 9812345678 है।",
    );
    expect(fields.pppId).toBe("123456789012");
    expect(fields.phone).toBe("9812345678");
    expect(extractStoryFields("परिवार पहचान पत्र नंबर 123456789 है।").pppId).toBe("123456789");
  });
});

describe("mergeFields", () => {
  it("only overwrites fields with non-empty values", () => {
    const merged = mergeFields(SAMPLE_FIELDS, { fullName: "", village: "नई गाँव" });
    expect(merged.fullName).toBe(SAMPLE_FIELDS.fullName);
    expect(merged.village).toBe("नई गाँव");
  });
});

describe("extractStoryFields — English", () => {
  it("extracts the English sample story exactly", () => {
    expect({ ...extractStoryFields(SAMPLE_TRANSCRIPT_EN), phone: "" }).toEqual(SAMPLE_FIELDS_EN);
  });

  it("extracts a real English widow-pension story and stores the canonical scheme key", () => {
    const fields = extractStoryFields(
      "My name is Sunita Devi. My husband's name is Rameshwar Singh. I am 65 years old. I live in Narnaund village, Hisar district. My Family ID number is 987654321. My widow pension has stopped and the papers show me as deceased.",
    );
    expect(fields.fullName).toBe("Sunita Devi");
    expect(fields.guardianName).toBe("Rameshwar Singh");
    expect(fields.age).toBe("65");
    expect(fields.village).toBe("Narnaund");
    expect(fields.district).toBe("Hisar");
    expect(fields.pppId).toBe("987654321");
    expect(fields.pensionType).toBe("विधवा पेंशन");
  });

  it("does not invent fields from a short English sentence and strips honorifics", () => {
    expect(extractStoryFields("My pension has stopped.")).toEqual({});
    expect(extractStoryFields("My name is Mr. Kamal Dev.").fullName).toBe("Kamal Dev");
  });

  it("does not pick up an English PPP number without enough digits", () => {
    expect(extractStoryFields("My Family ID number is 12.").pppId).toBeUndefined();
  });
});

describe("verifyAiIdentifier", () => {
  it("accepts a phone only when its ten digits appear in the transcript", () => {
    expect(verifyAiIdentifier("phone", "98123 45678", "मेरा नंबर 98123 45678 है")).toBe("9812345678");
    expect(verifyAiIdentifier("phone", "+91 98123-45678", "call +91 98123 45678")).toBe("9812345678");
    // Devanagari digits in the transcript count.
    expect(verifyAiIdentifier("phone", "9812345678", "नंबर ९८१२३४५६७८ है")).toBe("9812345678");
  });

  it("rejects a phone the model misread by even one digit", () => {
    // Live sarvam-105b once turned 9812345678 into 9812345698.
    expect(verifyAiIdentifier("phone", "9812345698", "मोबाइल नंबर 9812345678 है")).toBe("");
    expect(verifyAiIdentifier("phone", "12345", "मोबाइल 12345")).toBe("");
    expect(verifyAiIdentifier("phone", "5812345678", "मोबाइल 5812345678")).toBe("");
  });

  it("accepts a Family ID only when it appears in the transcript and passes the format", () => {
    expect(verifyAiIdentifier("pppId", "123456789012", "परिवार आईडी 123456789012 है")).toBe(
      "123456789012",
    );
    expect(verifyAiIdentifier("pppId", "HAR-123/45", "family id har-123/45")).toBe("HAR-123/45");
    expect(verifyAiIdentifier("pppId", "123456789099", "परिवार आईडी 123456789012 है")).toBe("");
    expect(verifyAiIdentifier("pppId", "12", "12")).toBe("");
  });
});

describe("applyAiStoryFields", () => {
  const local = { ...EMPTY_FIELDS, fullName: "सुनीता", phone: "9812345678" };

  it("fills name, guardian, age (number), village, district and scheme from AI", () => {
    const merged = applyAiStoryFields(local, sourcesFor(local), {
      fullName: "सुनीता देवी",
      guardianName: "रामकुमार",
      age: 54,
      village: "खानपुर",
      district: "सोनीपत",
      pppId: null,
      pensionType: "वृद्धावस्था पेंशन",
      phone: null,
    }, "मेरा नाम सुनीता देवी है, उम्र चौवन साल, पति रामकुमार, गाँव खानपुर, जिला सोनीपत, वृद्धावस्था पेंशन");
    expect(merged.structuredByAI).toBe(true);
    expect(merged.fields).toMatchObject({
      fullName: "सुनीता देवी",
      guardianName: "रामकुमार",
      age: "54",
      village: "खानपुर",
      district: "सोनीपत",
      pensionType: "वृद्धावस्था पेंशन",
    });
    // Local phone survives an AI null.
    expect(merged.fields.phone).toBe("9812345678");
    for (const key of FIELD_KEYS) {
      if (merged.fields[key]) expect(merged.sources[key]).toBe("voice");
    }
  });

  it("leaves the local parse untouched when AI returns all nulls or junk", () => {
    const sources = sourcesFor(local);
    const allNull = applyAiStoryFields(local, sources, EMPTY_AI_STORY, SAMPLE_TRANSCRIPT);
    expect(allNull).toEqual({ fields: local, sources, structuredByAI: false });
    expect(applyAiStoryFields(local, sources, null, "").structuredByAI).toBe(false);
    expect(applyAiStoryFields(local, sources, "text", "").structuredByAI).toBe(false);
    expect(applyAiStoryFields(local, sources, [1, 2], "").structuredByAI).toBe(false);
  });

  it("ignores a non-canonical pension scheme and out-of-range or non-integer age", () => {
    const merged = applyAiStoryFields(local, sourcesFor(local), {
      ...EMPTY_AI_STORY,
      pensionType: "Old age pension",
      age: 200,
    }, SAMPLE_TRANSCRIPT);
    expect(merged.structuredByAI).toBe(false);
    expect(merged.fields.pensionType).toBe("");
    expect(merged.fields.age).toBe("");
    expect(
      applyAiStoryFields(local, sourcesFor(local), { ...EMPTY_AI_STORY, age: 54.5 }, "").fields.age,
    ).toBe("");
    expect(
      applyAiStoryFields(local, sourcesFor(local), { ...EMPTY_AI_STORY, age: "0" }, "").fields.age,
    ).toBe("");
    // A numeric string is tolerated for mocks or older responses.
    expect(
      applyAiStoryFields(local, sourcesFor(local), { ...EMPTY_AI_STORY, age: "68" }, "").fields.age,
    ).toBe("68");
  });

  it("never lets AI override a phone or Family ID the local parser already read", () => {
    // Even a different number that *is* in the transcript must not replace the
    // deterministic local reading.
    const transcript = "मेरा नंबर 9812345678 है, दूसरा नंबर 9876543210 है, परिवार आईडी 123456789012 है";
    const localWithPpp = { ...local, pppId: "123456789012" };
    const merged = applyAiStoryFields(localWithPpp, sourcesFor(localWithPpp), {
      ...EMPTY_AI_STORY,
      phone: "9876543210",
      pppId: "123456789012",
    }, transcript);
    expect(merged.fields.phone).toBe("9812345678");
    expect(merged.fields.pppId).toBe("123456789012");
    expect(merged.structuredByAI).toBe(false);
  });

  it("lets AI fill a blank identifier only when it appears in the transcript", () => {
    const blank = { ...EMPTY_FIELDS };
    const transcript = "मेरा नंबर 9812345678 है और परिवार आईडी 123456789012 है";
    const good = applyAiStoryFields(blank, sourcesFor(blank), {
      ...EMPTY_AI_STORY,
      phone: "9812345678",
      pppId: "123456789012",
    }, transcript);
    expect(good.fields.phone).toBe("9812345678");
    expect(good.fields.pppId).toBe("123456789012");
    expect(good.structuredByAI).toBe(true);

    const misread = applyAiStoryFields(blank, sourcesFor(blank), {
      ...EMPTY_AI_STORY,
      fullName: "सुनीता",
      phone: "9812345698",
      pppId: "123456789099",
    }, transcript);
    expect(misread.fields.phone).toBe("");
    expect(misread.fields.pppId).toBe("");
    // Other valid fields from the same response still apply.
    expect(misread.fields.fullName).toBe("सुनीता");
    expect(misread.structuredByAI).toBe(true);
  });

  it("caps long text values instead of rejecting the whole response", () => {
    const merged = applyAiStoryFields({ ...EMPTY_FIELDS }, sourcesFor(EMPTY_FIELDS), {
      ...EMPTY_AI_STORY,
      fullName: "स".repeat(300),
      village: "  खानपुर  ",
    }, "");
    expect(merged.fields.fullName).toHaveLength(120);
    expect(merged.fields.village).toBe("खानपुर");
    expect(merged.structuredByAI).toBe(true);
  });
});
