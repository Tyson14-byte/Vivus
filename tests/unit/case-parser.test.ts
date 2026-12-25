import { describe, expect, it } from "vitest";
import {
  buildFieldsFromStory,
  extractStoryFields,
  mergeFields,
  normalizeDigits,
} from "@/lib/case/parser";
import {
  SAMPLE_FIELDS,
  SAMPLE_FIELDS_EN,
  SAMPLE_TRANSCRIPT,
  SAMPLE_TRANSCRIPT_EN,
} from "@/lib/case/sample";
import { EMPTY_FIELDS } from "@/lib/case/types";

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
