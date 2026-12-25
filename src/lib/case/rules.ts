import type { Lang } from "@/lib/i18n";
import { CASE_COPY } from "./copy";
import {
  daysUntil,
  formatCaseDate,
  parseDateInput,
  toDateInput,
} from "./format";
import {
  FIELD_KEYS,
  PENSION_TYPES,
  type CaseFields,
  type CaseState,
  type FieldKey,
  type LogMode,
  type LogOutcome,
} from "./types";

/**
 * Rules decide steps; AI never does. These pure functions are unit-tested and
 * contain no invented fees, officers, forms or deadlines. The seven-day
 * follow-up is a user-editable reminder suggestion, not a legal deadline.
 */

export type FieldErrors = Partial<Record<FieldKey, string>>;

export function validateFields(fields: CaseFields, lang: Lang = "hi"): FieldErrors {
  const errors: FieldErrors = {};
  const c = CASE_COPY[lang].rules.fields;

  if (fields.fullName.trim().length < 2) {
    errors.fullName = c.fullNameRequired;
  } else if (fields.fullName.trim().length > 100) {
    errors.fullName = c.nameTooLong;
  }

  if (fields.guardianName.trim().length < 2) {
    errors.guardianName = c.guardianRequired;
  } else if (fields.guardianName.trim().length > 100) {
    errors.guardianName = c.nameTooLong;
  }

  if (!/^\d{1,3}$/.test(fields.age.trim())) {
    errors.age = c.ageDigits;
  } else {
    const age = Number(fields.age);
    if (age < 1 || age > 120) errors.age = c.ageRange;
  }

  if (fields.village.trim().length < 2) {
    errors.village = c.villageRequired;
  } else if (fields.village.trim().length > 100) {
    errors.village = c.nameTooLongGeneric;
  }

  if (fields.district.trim().length < 2) {
    errors.district = c.districtRequired;
  } else if (fields.district.trim().length > 100) {
    errors.district = c.nameTooLongGeneric;
  }

  if (!/^[A-Za-z0-9/-]{6,20}$/.test(fields.pppId.trim())) {
    errors.pppId = c.pppInvalid;
  }

  if (!PENSION_TYPES.includes(fields.pensionType as (typeof PENSION_TYPES)[number])) {
    errors.pensionType = c.pensionRequired;
  }

  const phone = fields.phone.replace(/\D/g, "");
  if (phone && !/^(?:91)?[6-9]\d{9}$/.test(phone)) {
    errors.phone = c.phoneInvalid;
  }

  return errors;
}

export function normalizeFields(fields: CaseFields): CaseFields {
  const out = { ...fields };
  for (const key of FIELD_KEYS) out[key] = out[key].normalize("NFKC").trim();
  let phone = out.phone.replace(/\D/g, "");
  if (phone.length === 12 && phone.startsWith("91")) phone = phone.slice(2);
  if (phone.length === 11 && phone.startsWith("0")) phone = phone.slice(1);
  out.phone = phone;
  return out;
}

export function hasErrors(errors: object): boolean {
  return Object.values(errors).some(Boolean);
}

export interface SubmissionErrors {
  date?: string;
  office?: string;
  refNumber?: string;
}

export function validateSubmission(
  input: {
    date: string;
    office: string;
    refNumber: string;
    hasRef: boolean;
  },
  lang: Lang = "hi",
): SubmissionErrors {
  const errors: SubmissionErrors = {};
  const c = CASE_COPY[lang].rules.submission;
  const date = parseDateInput(input.date);
  if (!date) {
    errors.date = c.dateRequired;
  } else {
    const today = parseDateInput(toDateInput());
    if (today) {
      const diffDays = Math.round((today.getTime() - date.getTime()) / 86400000);
      if (diffDays < 0) errors.date = c.dateFuture;
      else if (diffDays > 730) errors.date = c.dateOld;
    }
  }
  if (input.office.trim().length < 2) {
    errors.office = c.officeRequired;
  } else if (input.office.trim().length > 120) {
    errors.office = c.officeLong;
  }
  if (!input.hasRef) {
    const ref = input.refNumber.trim();
    if (ref.length < 2) {
      errors.refNumber = c.refRequired;
    } else if (ref.length > 60) {
      errors.refNumber = c.refLong;
    }
  }
  return errors;
}

export interface LogErrors {
  date?: string;
  note?: string;
  nextFollowUp?: string;
}

export function validateLog(
  input: {
    date: string;
    mode: LogMode;
    note: string;
    outcome: LogOutcome;
    nextFollowUp: string;
  },
  lang: Lang = "hi",
): LogErrors {
  const errors: LogErrors = {};
  const c = CASE_COPY[lang].rules.log;
  const date = parseDateInput(input.date);
  if (!date) {
    errors.date = c.dateRequired;
  } else {
    const today = parseDateInput(toDateInput());
    if (today && date.getTime() > today.getTime()) {
      errors.date = c.dateFuture;
    }
  }
  if (input.note.length > 500) {
    errors.note = c.noteLong;
  }
  if (input.outcome !== "pension_credited") {
    if (!parseDateInput(input.nextFollowUp)) {
      errors.nextFollowUp = c.nextRequired;
    } else if (date) {
      const next = parseDateInput(input.nextFollowUp);
      if (next && next.getTime() < date.getTime()) {
        errors.nextFollowUp = c.nextBefore;
      }
    }
  }
  return errors;
}

export interface TimelineNode {
  key: string;
  label: string;
  hint: string;
  state: "done" | "current" | "upcoming";
}

export function buildTimeline(state: CaseState, lang: Lang = "hi"): TimelineNode[] {
  const c = CASE_COPY[lang].rules.timeline;
  const submitted = state.stage !== "draft";
  const reviewDone = state.stage === "record_fixed" || state.stage === "closed";
  const closed = state.stage === "closed";
  const applicationStarted = state.step === "application" || state.step === "submit";

  return [
    {
      key: "reported",
      label: c.reported,
      hint: formatCaseDate(state.createdAt, lang),
      state: "done",
    },
    {
      key: "prepared",
      label: c.prepared,
      hint: state.applicationConfirmed ? c.preparedDone : c.preparedPending,
      state: !submitted && !applicationStarted ? "current" : "done",
    },
    {
      key: "submitted",
      label: c.submitted,
      hint: state.submission ? formatCaseDate(state.submission.date, lang) : c.later,
      state: submitted ? "done" : "upcoming",
    },
    {
      key: "review",
      label: c.review,
      hint: reviewDone ? c.reviewDone : submitted ? c.reviewNow : c.reviewAfter,
      state: reviewDone ? "done" : submitted ? "current" : "upcoming",
    },
    {
      key: "restored",
      label: c.restored,
      hint: closed
        ? formatCaseDate(state.closedAt, lang)
        : state.stage === "record_fixed"
          ? c.waitingMoney
          : c.whenMoney,
      state: closed ? "done" : state.stage === "record_fixed" ? "current" : "upcoming",
    },
  ];
}

export interface StatusSummary {
  eyebrow: string;
  heading: string;
  body: string;
  nextStep: string;
  followUpTone: "normal" | "today" | "overdue" | "none";
}

export function statusSummary(
  state: CaseState,
  now = new Date(),
  lang: Lang = "hi",
): StatusSummary {
  const c = CASE_COPY[lang].rules.status;
  if (state.stage === "draft") {
    return {
      eyebrow: c.draftEyebrow,
      heading: c.draftHeading,
      body: c.draftBody,
      nextStep: c.draftNext,
      followUpTone: "none",
    };
  }

  if (state.stage === "closed") {
    return {
      eyebrow: c.closedEyebrow,
      heading: c.closedHeading,
      body: c.closedBody,
      nextStep: c.closedNext,
      followUpTone: "none",
    };
  }

  const office = state.submission?.office?.trim() || c.officeFallback;
  const dateLabel = formatCaseDate(state.followUpDate, lang);
  const diff = daysUntil(state.followUpDate, now);

  if (state.stage === "record_fixed") {
    let next = c.fixedNext(dateLabel);
    let tone: StatusSummary["followUpTone"] = "normal";
    if (diff < 0) {
      next = c.fixedNextOverdue(dateLabel);
      tone = "overdue";
    } else if (diff === 0) {
      next = c.fixedNextToday;
      tone = "today";
    }
    return {
      eyebrow: c.fixedEyebrow,
      heading: c.fixedHeading,
      body: c.fixedBody,
      nextStep: next,
      followUpTone: tone,
    };
  }

  // submitted / under review
  let next: string;
  let tone: StatusSummary["followUpTone"];
  if (diff > 0) {
    next = c.askLater(dateLabel, office, diff);
    tone = "normal";
  } else if (diff === 0) {
    next = c.askToday(office);
    tone = "today";
  } else {
    next = c.askOverdue(dateLabel, office);
    tone = "overdue";
  }

  return {
    eyebrow: c.submittedEyebrow,
    heading: c.submittedHeading,
    body: state.mismatchChoice === "confirm_first" ? c.submittedBodyConfirm : c.submittedBody,
    nextStep: next,
    followUpTone: tone,
  };
}

export function stageAfterOutcome(outcome: LogOutcome): CaseState["stage"] {
  if (outcome === "pension_credited") return "closed";
  if (outcome === "record_fixed") return "record_fixed";
  return "submitted";
}

export function progressIndex(step: CaseState["step"]): number {
  switch (step) {
    case "start":
    case "document":
      return 0;
    case "facts":
      return 1;
    case "application":
    case "submit":
      return 2;
    case "track":
      return 3;
  }
}

export const APP_PROGRESS_STEPS = CASE_COPY.hi.stepper.steps;

/** Localized labels for the four progress-step dots in the case app. */
export function appProgressSteps(lang: Lang = "hi") {
  return CASE_COPY[lang].stepper.steps;
}
