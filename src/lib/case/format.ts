import type { Lang } from "@/lib/i18n";

const HI_DATE = new Intl.DateTimeFormat("hi-IN-u-nu-latn", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const HI_DATE_TIME = new Intl.DateTimeFormat("hi-IN-u-nu-latn", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

const EN_DATE = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "long",
  year: "numeric",
});

const EN_DATE_TIME = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  hour12: true,
});

/** Local calendar date as YYYY-MM-DD (never UTC-shifted). */
export function toDateInput(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function parseDateInput(value: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const date = new Date(y, mo - 1, d);
  if (
    date.getFullYear() !== y ||
    date.getMonth() !== mo - 1 ||
    date.getDate() !== d
  ) {
    return null;
  }
  return date;
}

export function addDays(dateStr: string, days: number): string {
  const date = parseDateInput(dateStr);
  if (!date) return toDateInput();
  date.setDate(date.getDate() + days);
  return toDateInput(date);
}

export function formatHindiDate(value: string | number | null | undefined): string {
  if (value === null || value === undefined || value === "") return "—";
  const date = typeof value === "number" ? new Date(value) : parseDateInput(value);
  if (!date || Number.isNaN(date.getTime())) return "—";
  return HI_DATE.format(date);
}

export function formatHindiDateTime(ms: number | null | undefined): string {
  if (!ms) return "—";
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "—";
  return HI_DATE_TIME.format(date);
}

/** Locale-aware date for the case app ("24 दिसंबर 2026" / "24 December 2026"). */
export function formatCaseDate(
  value: string | number | null | undefined,
  lang: Lang = "hi",
): string {
  if (value === null || value === undefined || value === "") return "—";
  const date = typeof value === "number" ? new Date(value) : parseDateInput(value);
  if (!date || Number.isNaN(date.getTime())) return "—";
  return lang === "en" ? EN_DATE.format(date) : HI_DATE.format(date);
}

export function formatCaseDateTime(ms: number | null | undefined, lang: Lang = "hi"): string {
  if (!ms) return "—";
  const date = new Date(ms);
  if (Number.isNaN(date.getTime())) return "—";
  return lang === "en" ? EN_DATE_TIME.format(date) : HI_DATE_TIME.format(date);
}

/** Whole days from today (local) to the given date. Negative = in the past. */
export function daysUntil(dateStr: string, now = new Date()): number {
  const target = parseDateInput(dateStr);
  if (!target) return 0;
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diff = target.getTime() - today.getTime();
  return Math.round(diff / (24 * 60 * 60 * 1000));
}

export function pad2(n: number): string {
  return String(n).padStart(2, "0");
}
