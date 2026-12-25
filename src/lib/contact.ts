import { z } from "zod";
import { getDb, type ContactMessageRow, type ContactStatus } from "@/lib/db";
import { CONTACT_LIMITS, CONTACT_TOPICS, topicLabel } from "@/lib/contact-shared";
import { randomId, signToken, verifySignedToken } from "./security/crypto";
import { ApiError } from "./security/errors";

const TOPIC_VALUES = CONTACT_TOPICS.map((t) => t.value) as [string, ...string[]];

function cleanText(value: string): string {
  return value
    .normalize("NFKC")
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "")
    .trim();
}

function normalizePhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
  if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
  return digits;
}

export const contactSchema = z
  .object({
    name: z
      .string()
      .transform(cleanText)
      .pipe(z.string().min(CONTACT_LIMITS.nameMin, "कृपया अपना नाम लिखिए।").max(CONTACT_LIMITS.nameMax, "नाम बहुत लंबा है।")),
    email: z
      .string()
      .transform((v) => cleanText(v).toLowerCase())
      .pipe(z.union([z.literal(""), z.string().email("ईमेल पता सही नहीं लग रहा।").max(254)]))
      .default(""),
    phone: z
      .string()
      .transform((v) => normalizePhone(cleanText(v)))
      .pipe(z.union([z.literal(""), z.string().regex(/^[6-9]\d{9}$/, "10 अंकों का मोबाइल नंबर लिखिए।")]))
      .default(""),
    topic: z.enum(TOPIC_VALUES),
    message: z
      .string()
      .transform(cleanText)
      .pipe(z.string().min(CONTACT_LIMITS.messageMin, "कृपया थोड़ा विस्तार से लिखिए।").max(CONTACT_LIMITS.messageMax, "संदेश बहुत लंबा है (2,000 अक्षर तक)।")),
    consent: z.boolean().refine((v) => v === true, "आगे बढ़ने के लिए सहमति ज़रूरी है।"),
    website: z.string().max(0, "अनुरोध स्वीकार नहीं हुआ।").default(""),
    token: z.string().min(10).max(2048),
    turnstileToken: z.string().max(4096).optional().default(""),
  })
  .superRefine((data, ctx) => {
    if (!data.email && !data.phone) {
      ctx.addIssue({
        code: "custom",
        path: ["email"],
        message: "जवाब के लिए ईमेल या मोबाइल नंबर — कम से कम एक दीजिए।",
      });
    }
  });

export type ContactInput = z.input<typeof contactSchema>;

export function createContactToken(): string {
  return signToken({ v: 1, ts: Date.now(), n: randomId("c_") });
}

/** Token must be at least 1.5s old (human-scale) and at most 2h old. */
export function verifyContactToken(token: string): boolean {
  const payload = verifySignedToken<{ v?: number; n?: string }>(token, 2 * 60 * 60 * 1000);
  if (!payload || payload.v !== 1 || typeof payload.n !== "string") return false;
  const age = Date.now() - payload.ts;
  return age >= 1500 && age <= 2 * 60 * 60 * 1000;
}

function makeReference(): string {
  const alphabet = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
  const bytes = crypto.getRandomValues(new Uint8Array(6));
  let code = "";
  for (const b of bytes) code += alphabet[b % alphabet.length];
  return `VVS-${code}`;
}

export interface NewContactMessage {
  name: string;
  email: string;
  phone: string;
  topic: string;
  message: string;
}

export function createContactMessage(input: NewContactMessage): { id: string; reference: string } {
  const db = getDb();
  const now = Date.now();
  const id = randomId("msg_");
  const label = topicLabel(input.topic);

  for (let attempt = 0; attempt < 5; attempt++) {
    const reference = makeReference();
    const exists = db
      .prepare("SELECT 1 AS x FROM contact_messages WHERE reference = ?")
      .get(reference);
    if (exists) continue;
    db.prepare(
      `INSERT INTO contact_messages
        (id, reference, name, email, phone, topic, message, status, consent_at, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, 'new', ?, ?, ?)`,
    ).run(id, reference, input.name, input.email, input.phone, label, input.message, now, now, now);
    return { id, reference };
  }
  throw new ApiError(500, "REFERENCE_FAILED", "संदेश दर्ज नहीं हो सका। फिर कोशिश कीजिए।");
}

export function listContactMessages(status?: ContactStatus): ContactMessageRow[] {
  const db = getDb();
  if (status) {
    return db
      .prepare("SELECT * FROM contact_messages WHERE status = ? ORDER BY created_at DESC LIMIT 200")
      .all(status) as unknown as ContactMessageRow[];
  }
  return db
    .prepare("SELECT * FROM contact_messages ORDER BY created_at DESC LIMIT 200")
    .all() as unknown as ContactMessageRow[];
}

export function updateContactStatus(id: string, status: ContactStatus): boolean {
  const result = getDb()
    .prepare("UPDATE contact_messages SET status = ?, updated_at = ? WHERE id = ?")
    .run(status, Date.now(), id);
  return Number(result.changes) > 0;
}

export function deleteContactMessage(id: string): boolean {
  const result = getDb().prepare("DELETE FROM contact_messages WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}

export const contactStatuses: ContactStatus[] = ["new", "read", "resolved"];
