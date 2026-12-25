import { describe, expect, it } from "vitest";
import {
  buildTimeline,
  hasErrors,
  normalizeFields,
  progressIndex,
  stageAfterOutcome,
  statusSummary,
  validateFields,
  validateLog,
  validateSubmission,
} from "@/lib/case/rules";
import { addDays, toDateInput } from "@/lib/case/format";
import { applySampleDocument, createCase } from "@/lib/case/storage";
import { SAMPLE_FIELDS, SAMPLE_FIELDS_EN } from "@/lib/case/sample";
import { appProgressSteps } from "@/lib/case/rules";
import type { CaseState } from "@/lib/case/types";

const today = toDateInput();
const yesterday = addDays(today, -1);
const tomorrow = addDays(today, 1);

function sampleCase(partial: Partial<CaseState> = {}): CaseState {
  let state = createCase();
  state = applySampleDocument(state, SAMPLE_FIELDS);
  state.mismatchChoice = "alive";
  return { ...state, ...partial };
}

describe("validateFields", () => {
  it("accepts complete, plausible fields", () => {
    expect(hasErrors(validateFields(SAMPLE_FIELDS))).toBe(false);
  });

  it("flags missing or implausible values", () => {
    const errors = validateFields({
      fullName: "र",
      guardianName: "",
      age: "130",
      village: "",
      district: "ह",
      pppId: "12",
      pensionType: "कोई नहीं",
      phone: "12345",
    });
    expect(errors.fullName).toBeTruthy();
    expect(errors.guardianName).toBeTruthy();
    expect(errors.age).toBeTruthy();
    expect(errors.village).toBeTruthy();
    expect(errors.district).toBeTruthy();
    expect(errors.pppId).toBeTruthy();
    expect(errors.pensionType).toBeTruthy();
    expect(errors.phone).toBeTruthy();
  });

  it("treats phone as optional but validates it when present", () => {
    expect(validateFields({ ...SAMPLE_FIELDS, phone: "" }).phone).toBeUndefined();
    expect(validateFields({ ...SAMPLE_FIELDS, phone: "9812345678" }).phone).toBeUndefined();
    expect(validateFields({ ...SAMPLE_FIELDS, phone: "1234567890" }).phone).toBeTruthy();
  });
});

describe("normalizeFields", () => {
  it("trims, removes country code and normalises unicode", () => {
    const out = normalizeFields({
      ...SAMPLE_FIELDS,
      fullName: "  राम कुमार  ",
      phone: "+91 98123-45678",
    });
    expect(out.fullName).toBe("राम कुमार");
    expect(out.phone).toBe("9812345678");
  });
});

describe("validateSubmission", () => {
  const valid = {
    date: yesterday,
    office: "जिला समाज कल्याण कार्यालय, हिसार",
    refNumber: "REF-123",
    hasRef: false,
  };

  it("accepts a valid submission", () => {
    expect(hasErrors(validateSubmission(valid))).toBe(false);
  });

  it("rejects a future or missing date", () => {
    expect(validateSubmission({ ...valid, date: tomorrow }).date).toBeTruthy();
    expect(validateSubmission({ ...valid, date: "" }).date).toBeTruthy();
  });

  it("requires a reference unless the user says none was given", () => {
    expect(validateSubmission({ ...valid, refNumber: "" }).refNumber).toBeTruthy();
    expect(
      validateSubmission({ ...valid, refNumber: "", hasRef: true }).refNumber,
    ).toBeUndefined();
  });

  it("requires an office name", () => {
    expect(validateSubmission({ ...valid, office: " " }).office).toBeTruthy();
  });
});

describe("validateLog", () => {
  const valid = {
    date: today,
    mode: "phone" as const,
    note: "फ़ोन उठाया नहीं गया।",
    outcome: "pending" as const,
    nextFollowUp: tomorrow,
  };

  it("accepts a valid follow-up log", () => {
    expect(hasErrors(validateLog(valid))).toBe(false);
  });

  it("rejects future conversation dates and follow-ups before the conversation", () => {
    expect(validateLog({ ...valid, date: tomorrow }).date).toBeTruthy();
    expect(
      validateLog({ ...valid, date: today, nextFollowUp: yesterday }).nextFollowUp,
    ).toBeTruthy();
  });

  it("does not require a follow-up date when pension is credited", () => {
    expect(
      validateLog({
        ...valid,
        outcome: "pension_credited",
        nextFollowUp: "",
        date: today,
      }),
    ).toEqual({});
  });

  it("caps note length at 500 characters", () => {
    expect(validateLog({ ...valid, note: "क".repeat(501) }).note).toBeTruthy();
  });
});

describe("stage machine and summaries", () => {
  it("moves only forward from log outcomes", () => {
    expect(stageAfterOutcome("pending")).toBe("submitted");
    expect(stageAfterOutcome("record_fixed")).toBe("record_fixed");
    expect(stageAfterOutcome("pension_credited")).toBe("closed");
  });

  it("maps steps to the four-step progress indicator", () => {
    expect(progressIndex("start")).toBe(0);
    expect(progressIndex("document")).toBe(0);
    expect(progressIndex("facts")).toBe(1);
    expect(progressIndex("application")).toBe(2);
    expect(progressIndex("submit")).toBe(2);
    expect(progressIndex("track")).toBe(3);
  });

  it("keeps the case open at record_fixed and waits for pension credit", () => {
    const state = sampleCase({
      step: "track",
      stage: "record_fixed",
      followUpDate: today,
      submission: { date: yesterday, office: "कार्यालय", refNumber: "", hasRef: true },
    });
    const summary = statusSummary(state, new Date());
    expect(summary.followUpTone).toBe("today");
    expect(summary.heading).not.toContain("खाते में आ गई");
    expect(state.stage).not.toBe("closed");
  });

  it("announces overdue follow-ups and closes only when explicitly closed", () => {
    const overdue = sampleCase({
      step: "track",
      stage: "submitted",
      followUpDate: yesterday,
      submission: { date: addDays(today, -5), office: "कार्यालय, हिसार", refNumber: "R-1", hasRef: false },
    });
    expect(statusSummary(overdue).followUpTone).toBe("overdue");
    expect(statusSummary(overdue).nextStep).toContain("कार्यालय");

    const closed = { ...overdue, stage: "closed" as const, closedAt: Date.now() };
    expect(statusSummary(closed).followUpTone).toBe("none");
    expect(statusSummary(closed).heading).toContain("पेंशन खाते में आ गई");
  });

  it("builds the five timeline nodes", () => {
    const timeline = buildTimeline(sampleCase({ step: "track", stage: "submitted" }));
    expect(timeline.map((n) => n.key)).toEqual([
      "reported",
      "prepared",
      "submitted",
      "review",
      "restored",
    ]);
    expect(timeline.find((n) => n.key === "submitted")?.state).toBe("done");
    expect(timeline.find((n) => n.key === "restored")?.state).toBe("upcoming");
  });
});

describe("English rules and summaries", () => {
  const DEVANAGARI = /[\u0900-\u097F]/;

  it("returns English validation messages but Hindi by default", () => {
    const bad = {
      fullName: "",
      guardianName: "",
      age: "130",
      village: "",
      district: "",
      pppId: "12",
      pensionType: "",
      phone: "12345",
    };
    const en = validateFields(bad, "en");
    for (const key of Object.keys(bad) as Array<keyof typeof bad>) {
      expect(en[key], key).toBeTruthy();
      expect(en[key], key).not.toMatch(DEVANAGARI);
    }
    expect(validateFields(bad).fullName).toMatch(DEVANAGARI);
    expect(hasErrors(validateFields(SAMPLE_FIELDS_EN, "en"))).toBe(false);

    const sub = validateSubmission(
      { date: tomorrow, office: " ", refNumber: "", hasRef: false },
      "en",
    );
    expect(sub.date).toContain("today or earlier");
    expect(sub.office).toContain("Enter the office name");
    expect(sub.refNumber).toContain("reference number");
    expect(sub.date).not.toMatch(DEVANAGARI);

    const log = validateLog(
      { date: today, mode: "phone", note: "x".repeat(501), outcome: "pending", nextFollowUp: yesterday },
      "en",
    );
    expect(log.note).toContain("500");
    expect(log.nextFollowUp).toContain("cannot be before");
    expect(log.nextFollowUp).not.toMatch(DEVANAGARI);
  });

  it("produces English timeline, status and progress labels", () => {
    const timeline = buildTimeline(sampleCase({ step: "track", stage: "submitted" }), "en");
    expect(timeline.map((n) => n.label)).toContain("Problem reported");
    for (const node of timeline) {
      expect(node.label).not.toMatch(DEVANAGARI);
      expect(node.hint).not.toMatch(DEVANAGARI);
    }

    const submitted = sampleCase({
      step: "track",
      stage: "submitted",
      followUpDate: yesterday,
      submission: { date: addDays(today, -5), office: "District Office", refNumber: "R-1", hasRef: false },
    });
    const s = statusSummary(submitted, new Date(), "en");
    expect(s.followUpTone).toBe("overdue");
    expect(s.heading).not.toMatch(DEVANAGARI);
    expect(s.body).not.toMatch(DEVANAGARI);
    expect(s.nextStep).toContain("District Office");
    expect(s.nextStep).not.toMatch(DEVANAGARI);

    const closed = statusSummary({ ...submitted, stage: "closed", closedAt: Date.now() }, new Date(), "en");
    expect(closed.heading).toContain("reached your account");
    expect(appProgressSteps("en").map((x) => x.label)).toEqual([
      "Tell us",
      "Check papers",
      "Application",
      "Track it",
    ]);
    expect(appProgressSteps("hi")[0].label).toMatch(DEVANAGARI);
  });
});
