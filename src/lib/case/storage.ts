import { EMPTY_FIELDS } from "./types";
import {
  FIELD_KEYS,
  type CaseFields,
  type CaseStage,
  type CaseState,
  type CaseStep,
  type DocInfo,
  type FieldKey,
  type FieldSource,
  type LogEntry,
  type LogMode,
  type LogOutcome,
  type MismatchChoice,
  type Submission,
} from "./types";

export const CASE_STORAGE_KEY = "vivus.case.v1";

const STEPS: CaseStep[] = ["start", "document", "facts", "application", "submit", "track"];
const STAGES: CaseStage[] = ["draft", "submitted", "record_fixed", "closed"];
const MODES: LogMode[] = ["phone", "office", "online", "other"];
const OUTCOMES: LogOutcome[] = ["pending", "record_fixed", "pension_credited"];

function makeCaseNumber(): string {
  const year = new Date().getFullYear();
  let digits = "";
  const bytes = new Uint8Array(4);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (const b of bytes) digits += String(b % 10);
  } else {
    digits = String(Date.now()).slice(-4);
  }
  return `VV-${year}-${digits}`;
}

export function freshSources(): Record<FieldKey, FieldSource> {
  const out = {} as Record<FieldKey, FieldSource>;
  for (const key of FIELD_KEYS) out[key] = "none";
  return out;
}

export function createCase(partial: Partial<CaseState> = {}): CaseState {
  const now = Date.now();
  return {
    version: 1,
    step: "start",
    caseNumber: makeCaseNumber(),
    createdAt: now,
    updatedAt: now,
    transcript: "",
    structuredByAI: false,
    fields: { ...EMPTY_FIELDS },
    sources: freshSources(),
    editedFields: [],
    mismatchDetected: false,
    mismatchChoice: null,
    doc: { kind: "none" },
    applicationRead: false,
    applicationConfirmed: false,
    printed: false,
    stage: "draft",
    submission: null,
    followUpDate: "",
    logs: [],
    closedAt: null,
    isSample: false,
    ...partial,
  };
}

function asString(value: unknown, max = 2000): string {
  return typeof value === "string" ? value.slice(0, max) : "";
}

function sanitizeDoc(raw: unknown): DocInfo {
  if (!raw || typeof raw !== "object") return { kind: "none" };
  const doc = raw as { kind?: unknown; imageDataUrl?: unknown };
  if (doc.kind === "sample") return { kind: "sample" };
  if (
    doc.kind === "upload" &&
    typeof doc.imageDataUrl === "string" &&
    doc.imageDataUrl.startsWith("data:image/jpeg;base64,") &&
    doc.imageDataUrl.length < 1_500_000
  ) {
    return { kind: "upload", imageDataUrl: doc.imageDataUrl };
  }
  return { kind: "none" };
}

function sanitizeSubmission(raw: unknown): Submission | null {
  if (!raw || typeof raw !== "object") return null;
  const s = raw as Record<string, unknown>;
  return {
    date: asString(s.date, 10),
    office: asString(s.office, 120),
    refNumber: asString(s.refNumber, 60),
    hasRef: Boolean(s.hasRef),
  };
}

function sanitizeLogs(raw: unknown): LogEntry[] {
  if (!Array.isArray(raw)) return [];
  const out: LogEntry[] = [];
  for (const item of raw.slice(0, 200)) {
    if (!item || typeof item !== "object") continue;
    const l = item as Record<string, unknown>;
    const mode = MODES.includes(l.mode as LogMode) ? (l.mode as LogMode) : "other";
    const outcome = OUTCOMES.includes(l.outcome as LogOutcome)
      ? (l.outcome as LogOutcome)
      : "pending";
    out.push({
      id: asString(l.id, 60) || `log_${out.length}`,
      date: asString(l.date, 10),
      mode,
      note: asString(l.note, 500),
      outcome,
      nextFollowUp: asString(l.nextFollowUp, 10),
      createdAt: typeof l.createdAt === "number" ? l.createdAt : Date.now(),
    });
  }
  return out;
}

/** Loads and sanitises a saved case. Returns null for anything unknown or corrupt. */
export function loadCase(): CaseState | null {
  if (typeof window === "undefined") return null;
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(CASE_STORAGE_KEY);
  } catch {
    return null;
  }
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Partial<CaseState> | null;
    if (!data || typeof data !== "object" || data.version !== 1) return null;

    const fields: CaseFields = { ...EMPTY_FIELDS };
    if (data.fields && typeof data.fields === "object") {
      for (const key of FIELD_KEYS) {
        fields[key] = asString((data.fields as unknown as Record<string, unknown>)[key], 120);
      }
    }
    const sources = freshSources();
    if (data.sources && typeof data.sources === "object") {
      for (const key of FIELD_KEYS) {
        const value = (data.sources as Record<string, unknown>)[key];
        if (value === "paper" || value === "voice" || value === "none") sources[key] = value;
      }
    }
    const editedFields = Array.isArray(data.editedFields)
      ? FIELD_KEYS.filter((k) => (data.editedFields as unknown[]).includes(k))
      : [];
    const step = STEPS.includes(data.step as CaseStep) ? (data.step as CaseStep) : "start";
    const stage = STAGES.includes(data.stage as CaseStage) ? (data.stage as CaseStage) : "draft";
    const mismatchChoice =
      data.mismatchChoice === "alive" || data.mismatchChoice === "confirm_first"
        ? (data.mismatchChoice as MismatchChoice)
        : null;

    return {
      version: 1,
      step,
      caseNumber: asString(data.caseNumber, 30) || makeCaseNumber(),
      createdAt: typeof data.createdAt === "number" ? data.createdAt : Date.now(),
      updatedAt: typeof data.updatedAt === "number" ? data.updatedAt : Date.now(),
      transcript: asString(data.transcript, 3000),
      structuredByAI: Boolean(data.structuredByAI),
      fields,
      sources,
      editedFields,
      mismatchDetected: Boolean(data.mismatchDetected),
      mismatchChoice,
      doc: sanitizeDoc(data.doc),
      applicationRead: Boolean(data.applicationRead),
      applicationConfirmed: Boolean(data.applicationConfirmed),
      printed: Boolean(data.printed),
      stage,
      submission: sanitizeSubmission(data.submission),
      followUpDate: asString(data.followUpDate, 10),
      logs: sanitizeLogs(data.logs),
      closedAt: typeof data.closedAt === "number" ? data.closedAt : null,
      isSample: Boolean(data.isSample),
    };
  } catch {
    return null;
  }
}

/** Returns false when storage is unavailable or full (e.g. private mode / quota). */
export function saveCase(state: CaseState): boolean {
  if (typeof window === "undefined") return false;
  try {
    window.localStorage.setItem(
      CASE_STORAGE_KEY,
      JSON.stringify({ ...state, updatedAt: Date.now() }),
    );
    return true;
  } catch {
    // If a large photo pushed us over quota, retry without the photo preview.
    if (state.doc.imageDataUrl) {
      try {
        window.localStorage.setItem(
          CASE_STORAGE_KEY,
          JSON.stringify({
            ...state,
            doc: { kind: "none" as const },
            updatedAt: Date.now(),
          }),
        );
        return false;
      } catch {
        return false;
      }
    }
    return false;
  }
}

export function clearCase(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(CASE_STORAGE_KEY);
  } catch {
    // Nothing else to do: storage is already unavailable.
  }
}

export function hasSavedCase(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(CASE_STORAGE_KEY) !== null;
  } catch {
    return false;
  }
}

/** Applies the realistic sample document to the current case. */
export function applySampleDocument(
  state: CaseState,
  sample: CaseFields,
): CaseState {
  const fields: CaseFields = { ...state.fields };
  const sources = { ...state.sources };
  for (const key of FIELD_KEYS) {
    if (key === "phone") continue;
    fields[key] = sample[key];
    sources[key] = "paper";
  }
  return {
    ...state,
    fields,
    sources,
    editedFields: [],
    mismatchDetected: true,
    mismatchChoice: null,
    doc: { kind: "sample" },
  };
}
