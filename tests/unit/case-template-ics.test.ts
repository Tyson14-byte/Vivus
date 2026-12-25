import { describe, expect, it } from "vitest";
import {
  buildApplication,
  checklistNote,
  ENCLOSURE_SUGGESTIONS,
  ENCLOSURE_SUGGESTIONS_EN,
  enclosureSuggestions,
} from "@/lib/case/template";
import {
  buildReminderIcs,
  escapeIcsText,
  foldIcsLine,
} from "@/lib/case/ics";
import {
  addDays,
  daysUntil,
  formatCaseDate,
  formatHindiDate,
  parseDateInput,
  toDateInput,
} from "@/lib/case/format";
import { applySampleDocument, createCase } from "@/lib/case/storage";
import { SAMPLE_FIELDS, SAMPLE_FIELDS_EN } from "@/lib/case/sample";
import type { CaseState } from "@/lib/case/types";

function makeState(partial: Partial<CaseState> = {}): CaseState {
  let state = createCase();
  state = applySampleDocument(state, SAMPLE_FIELDS);
  state.mismatchChoice = "alive";
  return { ...state, ...partial };
}

describe("format helpers", () => {
  it("round-trips local dates without UTC drift", () => {
    expect(parseDateInput("2026-12-24")?.getDate()).toBe(24);
    expect(parseDateInput("2026-02-31")).toBeNull();
    expect(toDateInput(new Date(2026, 11, 24))).toBe("2026-12-24");
  });

  it("adds days across month boundaries", () => {
    expect(addDays("2026-12-28", 7)).toBe("2027-01-04");
  });

  it("formats Hindi dates with Western digits", () => {
    const label = formatHindiDate("2026-12-24");
    expect(label).toContain("2026");
    expect(label).toMatch(/24/);
    expect(label).not.toMatch(/[०-९]/);
  });

  it("formats English dates without Devanagari and keeps Hindi as the default", () => {
    const enLabel = formatCaseDate("2026-12-24", "en");
    expect(enLabel).toContain("24");
    expect(enLabel).toContain("2026");
    expect(enLabel).not.toMatch(/[\u0900-\u097F]/);
    expect(formatCaseDate("2026-12-24")).toBe(formatHindiDate("2026-12-24"));
  });

  it("computes whole days until a date", () => {
    const now = new Date(2026, 11, 24, 15, 0);
    expect(daysUntil("2026-12-24", now)).toBe(0);
    expect(daysUntil("2026-12-31", now)).toBe(7);
    expect(daysUntil("2026-12-20", now)).toBe(-4);
  });
});

describe("buildApplication", () => {
  const today = new Date(2026, 11, 24);

  it("fills the letter only from the user's confirmed fields", () => {
    const letter = buildApplication(makeState(), today);
    const all = [
      ...letter.addressee,
      ...letter.paragraphs,
      letter.requestLine,
      letter.speechText,
    ].join("\n");
    expect(all).toContain("राम कुमार");
    expect(all).toContain("हरि सिंह");
    expect(all).toContain("बरवाला");
    expect(all).toContain("हिसार");
    expect(all).toContain("123456789");
    expect(all).toContain("वृद्धावस्था पेंशन");
    expect(letter.addressee[1]).toContain("जिला हिसार, हरियाणा");
    expect(letter.dateLabel).toContain("2026");
    expect(letter.footnote).toContain("सरकारी फ़ॉर्म नहीं");
    expect(letter.enclosures).toEqual(ENCLOSURE_SUGGESTIONS);
  });

  it("uses confirm-first wording when the user chose to verify the record first", () => {
    const normal = buildApplication(makeState(), today);
    const confirmFirst = buildApplication(
      makeState({ mismatchChoice: "confirm_first" }),
      today,
    );
    expect(confirmFirst.subject).toContain("पुष्टि");
    expect(confirmFirst.subject).not.toBe(normal.subject);
    expect(confirmFirst.requestLine).toContain("प्रक्रिया बताएँ");
    expect(confirmFirst.speechText).toContain("प्रक्रिया बताएँ");
  });

  it("does not invent fees, deadlines or officer names", () => {
    const letter = buildApplication(makeState(), today);
    const text = JSON.stringify(letter);
    expect(text).not.toMatch(/शुल्क|फ़ीस|₹|रुपये\s*\d/);
    expect(text).not.toMatch(/\d+\s*दिन\s*में\s*अनिवार्य/);
  });
});

describe("buildApplication — English", () => {
  const today = new Date(2026, 11, 24);

  function makeStateEn(partial: Partial<CaseState> = {}): CaseState {
    let state = createCase();
    state = applySampleDocument(state, SAMPLE_FIELDS_EN);
    state.mismatchChoice = "alive";
    return { ...state, ...partial };
  }

  it("fills the English letter only from the user's confirmed fields", () => {
    const letter = buildApplication(makeStateEn(), today, "en");
    const all = [
      ...letter.addressee,
      ...letter.paragraphs,
      letter.requestLine,
      letter.speechText,
    ].join("\n");
    expect(all).toContain("Ram Kumar");
    expect(all).toContain("Hari Singh");
    expect(all).toContain("Barwala");
    expect(all).toContain("Hisar");
    expect(all).toContain("123456789");
    expect(all).toContain("Old-age pension");
    expect(all).not.toMatch(/[\u0900-\u097F]/);
    expect(letter.addressee[1]).toContain("District Hisar, Haryana");
    expect(letter.dateLabel).toContain("2026");
    expect(letter.footnote).toContain("not an official form");
    expect(letter.enclosures).toEqual(ENCLOSURE_SUGGESTIONS_EN);
    expect(enclosureSuggestions("en")).toEqual(ENCLOSURE_SUGGESTIONS_EN);
    expect(enclosureSuggestions("hi")).toEqual(ENCLOSURE_SUGGESTIONS);
    expect(checklistNote("en")).not.toMatch(/[\u0900-\u097F]/);
  });

  it("uses confirm-first wording in English when the user chose to verify first", () => {
    const normal = buildApplication(makeStateEn(), today, "en");
    const confirmFirst = buildApplication(
      makeStateEn({ mismatchChoice: "confirm_first" }),
      today,
      "en",
    );
    expect(confirmFirst.subject).toContain("confirm the status");
    expect(confirmFirst.subject).not.toBe(normal.subject);
    expect(confirmFirst.requestLine).toContain("tell me the procedure");
    expect(confirmFirst.speechText).toContain("tell me the procedure");
  });

  it("does not invent fees, deadlines or officer names in the English letter", () => {
    const text = JSON.stringify(buildApplication(makeStateEn(), today, "en"));
    expect(text).not.toMatch(/₹|INR\s*\d|fee of|mandatory within \d+ days/i);
  });
});

describe("ICS reminder", () => {
  const state = makeState({
    step: "track",
    stage: "submitted",
    followUpDate: "2026-12-31",
    submission: {
      date: "2026-12-24",
      office: "जिला समाज कल्याण कार्यालय, हिसार",
      refNumber: "REF/1,2;3",
      hasRef: false,
    },
  });

  it("creates a 10:00 IST reminder with a 60-minute alert", () => {
    const ics = buildReminderIcs(state, new Date(Date.UTC(2026, 11, 24, 6, 0, 0)))!;
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("DTSTART:20261231T043000Z");
    expect(ics).toContain("DTEND:20261231T050000Z");
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(ics).toContain("REF/1\\,2\\;3");
    expect(ics.endsWith("\r\n")).toBe(true);
  });

  it("builds an English reminder with the same fixed schedule", () => {
    const englishState: CaseState = {
      ...state,
      submission: { ...state.submission!, office: "District Social Welfare Office, Hisar" },
    };
    const ics = buildReminderIcs(englishState, new Date(Date.UTC(2026, 11, 24, 6, 0, 0)), "en")!;
    const unfolded = ics.replace(/\r\n /g, "");
    expect(ics).toContain("PRODID:-//Vivus//Pension Case Reminder//EN");
    expect(ics).toContain("DTSTART:20261231T043000Z");
    expect(ics).toContain("TRIGGER:-PT60M");
    expect(unfolded).toContain("Vivus: pension case");
    expect(unfolded).toContain("Next step:");
    expect(ics).not.toMatch(/[\u0900-\u097F]/);
  });

  it("returns null for closed cases and missing dates", () => {
    expect(buildReminderIcs({ ...state, stage: "closed" })).toBeNull();
    expect(buildReminderIcs({ ...state, followUpDate: "" })).toBeNull();
  });

  it("escapes and folds lines to 75 octets including continuation space", () => {
    expect(escapeIcsText("a,b;c\\d\ne")).toBe("a\\,b\\;c\\\\d\\ne");
    const folded = foldIcsLine("SUMMARY:" + "क".repeat(80));
    const parts = folded.split("\r\n ");
    expect(parts.length).toBeGreaterThan(1);
    const encoder = new TextEncoder();
    expect(encoder.encode(parts[0]).length).toBeLessThanOrEqual(74);
    for (const part of parts.slice(1)) {
      expect(encoder.encode(" " + part).length).toBeLessThanOrEqual(75);
    }
    expect(folded.replace(/\r\n /g, "")).toBe("SUMMARY:" + "क".repeat(80));
  });
});
