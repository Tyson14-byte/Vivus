import type { CaseFields, FieldKey } from "@/lib/case/types";

/**
 * Client-safe wire types shared by the AI routes and the browser UI. These
 * describe JSON shapes only — no server code, SDK or secrets live here.
 */

export type DocAiStatus =
  | "processing"
  | "completed"
  | "partially_completed"
  | "failed"
  | "rejected";

export interface DocumentExtraction {
  jobId: string;
  status: DocAiStatus;
  /** Draft values, empty string when not found on the paper. `phone` is never extracted. */
  fields: CaseFields;
  /** Per-field confidence 0..1, or null when the service returned no annotation. */
  confidence: Record<FieldKey, number | null>;
  /** The raw status words printed about the member (for example “मृत”). */
  statusText: string;
  /** True when the paper's status text says the member is deceased. */
  deceasedMention: boolean;
  pages: number | null;
}

export type DecideKind = "document" | "mismatch";

export type DecideCode =
  | "mismatch_likely"
  | "mismatch_unclear"
  | "doc_family_id"
  | "doc_pension_record"
  | "doc_letter"
  | "doc_unclear";

export interface DecideAnswer {
  question: "document_kind" | "mismatch";
  code: DecideCode;
  probability: number;
  /** True only when the top probability is at least 0.9 (and not “other”). */
  confident: boolean;
}

export interface DecideResult {
  kind: DecideKind;
  answers: DecideAnswer[];
}

export interface SahayakResult {
  grounded: boolean;
  answer: string;
  sourceIds: string[];
  /** Closest source id even when not grounded (used for a “closest question” link). */
  closestSourceId: string | null;
  topScore: number;
}
