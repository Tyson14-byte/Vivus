import type { Lang } from "@/lib/i18n";
import { parseDateInput, toDateInput } from "./format";
import { statusSummary } from "./rules";
import type { CaseState } from "./types";

/** Escapes text for iCalendar (RFC 5545). */
export function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,");
}

/** Folds a content line at 74 UTF-8 bytes for the first line, 73 for continuations. */
export function foldIcsLine(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let bytes = 0;
  let limit = 74;
  for (const char of line) {
    const size = encoder.encode(char).length;
    if (bytes + size > limit && current.length > 0) {
      parts.push(current);
      current = "";
      bytes = 0;
      limit = 73; // continuation lines start with a single space
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function utcStamp(ms: number): string {
  const d = new Date(ms);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  const h = String(d.getUTCHours()).padStart(2, "0");
  const min = String(d.getUTCMinutes()).padStart(2, "0");
  const s = String(d.getUTCSeconds()).padStart(2, "0");
  return `${y}${m}${day}T${h}${min}${s}Z`;
}

/**
 * Builds a calendar reminder for the follow-up date at 10:00 AM IST, with an
 * alert one hour before. Returns null when the case is closed (or has no date).
 */
export function buildReminderIcs(
  state: CaseState,
  now = new Date(),
  lang: Lang = "hi",
): string | null {
  if (state.stage === "closed") return null;
  const date = parseDateInput(state.followUpDate);
  if (!date || !state.followUpDate) return null;

  // 10:00 IST = 04:30 UTC. Use UTC parts so the event is timezone-stable.
  const start = new Date(
    Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 4, 30, 0),
  );
  const end = new Date(start.getTime() + 30 * 60 * 1000);

  const en = lang === "en";
  const office = state.submission?.office?.trim() || (en ? "the concerned office" : "संबंधित कार्यालय");
  const summary = statusSummary(state, now, lang);
  const hasRefNumber = !state.submission?.hasRef && state.submission?.refNumber;
  const descLines = en
    ? [
        `Office: ${office}`,
        hasRefNumber
          ? `Reference number: ${state.submission?.refNumber}`
          : "Reference number: see the receipt",
        `Next step: ${summary.nextStep}`,
        "Carry: a copy of the application, the receipt slip and an identity document.",
        `Case number: ${state.caseNumber}`,
      ]
    : [
        `कार्यालय: ${office}`,
        // `hasRef` means "receipt/reference number was NOT received".
        hasRefNumber
          ? `संदर्भ नंबर: ${state.submission?.refNumber}`
          : "संदर्भ नंबर: रसीद में देखिए",
        `अगला कदम: ${summary.nextStep}`,
        "साथ ले जाइए: आवेदन की प्रति, पावती पर्ची और पहचान पत्र।",
        `केस नंबर: ${state.caseNumber}`,
      ];

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//Vivus//Pension Case Reminder//${en ? "EN" : "HI"}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${state.caseNumber}-${state.followUpDate}@vivus`,
    `DTSTAMP:${utcStamp(now.getTime())}`,
    `DTSTART:${utcStamp(start.getTime())}`,
    `DTEND:${utcStamp(end.getTime())}`,
    `SUMMARY:${escapeIcsText(
      en
        ? `Vivus: pension case ${state.caseNumber} — follow up at the office`
        : `Vivus: पेंशन केस ${state.caseNumber} — कार्यालय में पूछताछ`,
    )}`,
    `DESCRIPTION:${escapeIcsText(descLines.join("\n"))}`,
    `LOCATION:${escapeIcsText(office)}`,
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeIcsText(
      en ? "Today is the day to follow up at the office." : "आज कार्यालय में पूछताछ का दिन है।",
    )}`,
    "TRIGGER:-PT60M",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

/** Browser-only helper: downloads the .ics file for the current case. */
export function downloadReminderIcs(state: CaseState, lang: Lang = "hi"): string | null {
  if (typeof window === "undefined") return null;
  const ics = buildReminderIcs(state, new Date(), lang);
  if (!ics) return null;
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  const safeNumber = state.caseNumber.replace(/[^A-Za-z0-9-]/g, "");
  const fileName = `vivus-reminder-${safeNumber}-${state.followUpDate || toDateInput()}.ics`;
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
  return fileName;
}
