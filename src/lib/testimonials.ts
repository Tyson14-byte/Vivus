import { getDb, type TestimonialRow, type TestimonialStatus } from "@/lib/db";
import { randomId } from "./security/crypto";

export interface PublicTestimonial {
  id: string;
  name: string;
  role: string;
  quote: string;
  publishedAt: number;
}

/**
 * Only testimonial entries explicitly entered by an admin with BOTH consent
 * and verification attestations are ever returned publicly. No seeded or
 * fabricated reviews exist in the database.
 */
export function listPublicTestimonials(): PublicTestimonial[] {
  const rows = getDb()
    .prepare(
      `SELECT id, name, role, quote, published_at FROM testimonials
       WHERE status = 'approved' AND consent_confirmed = 1 AND verified = 1
       ORDER BY published_at DESC LIMIT 12`,
    )
    .all() as unknown as Array<{
    id: string;
    name: string;
    role: string;
    quote: string;
    published_at: number;
  }>;
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    role: r.role,
    quote: r.quote,
    publishedAt: r.published_at,
  }));
}

export function listAllTestimonials(): TestimonialRow[] {
  return getDb()
    .prepare("SELECT * FROM testimonials ORDER BY created_at DESC LIMIT 200")
    .all() as unknown as TestimonialRow[];
}

export function createTestimonial(input: {
  name: string;
  role: string;
  quote: string;
  consentConfirmed: boolean;
  verified: boolean;
  status: TestimonialStatus;
}): { id: string } {
  const id = randomId("tst_");
  const now = Date.now();
  getDb()
    .prepare(
      `INSERT INTO testimonials
        (id, name, role, quote, consent_confirmed, verified, status, created_at, published_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      id,
      input.name,
      input.role,
      input.quote,
      input.consentConfirmed ? 1 : 0,
      input.verified ? 1 : 0,
      input.consentConfirmed && input.verified ? input.status : "draft",
      now,
      input.status === "approved" && input.consentConfirmed && input.verified ? now : null,
    );
  return { id };
}

export function updateTestimonialStatus(
  id: string,
  status: TestimonialStatus,
): boolean {
  const db = getDb();
  const row = db
    .prepare("SELECT consent_confirmed, verified, published_at FROM testimonials WHERE id = ?")
    .get(id) as
    | { consent_confirmed: number; verified: number; published_at: number | null }
    | undefined;
  if (!row) return false;
  if (status === "approved" && (row.consent_confirmed !== 1 || row.verified !== 1)) {
    return false;
  }
  const result = db
    .prepare("UPDATE testimonials SET status = ?, published_at = ? WHERE id = ?")
    .run(status, status === "approved" ? row.published_at ?? Date.now() : null, id);
  return Number(result.changes) > 0;
}

export function deleteTestimonial(id: string): boolean {
  const result = getDb().prepare("DELETE FROM testimonials WHERE id = ?").run(id);
  return Number(result.changes) > 0;
}
