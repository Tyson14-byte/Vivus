import { connection } from "next/server";
import { z } from "zod";
import { requireAdmin, requireAdminCsrf } from "@/lib/admin";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  jsonOk,
  parseWith,
} from "@/lib/security/http";
import { createTestimonial, listAllTestimonials } from "@/lib/testimonials";

const createSchema = z.object({
  name: z.string().trim().min(2).max(80),
  role: z.string().trim().max(100).default(""),
  quote: z.string().trim().min(10).max(600),
  consentConfirmed: z.boolean(),
  verified: z.boolean(),
  status: z.enum(["draft", "approved"]).default("draft"),
});

export async function GET(req: Request) {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    requireAdmin(req);
    const rows = listAllTestimonials();
    return jsonOk({
      testimonials: rows.map((r) => ({
        id: r.id,
        name: r.name,
        role: r.role,
        quote: r.quote,
        consentConfirmed: r.consent_confirmed === 1,
        verified: r.verified === 1,
        status: r.status,
        createdAt: r.created_at,
        publishedAt: r.published_at,
      })),
    });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    requireAdminCsrf(req);
    const input = await parseWith(req, createSchema, 8 * 1024);
    if (!input.consentConfirmed || !input.verified) {
      throw new ApiError(
        400,
        "ATTESTATION_REQUIRED",
        "प्रकाशित करने से पहले सहमति और सत्यता — दोनों की पुष्टि ज़रूरी है।",
      );
    }
    const { id } = createTestimonial(input);
    return jsonOk({ id }, 201);
  } catch (error) {
    return errorResponse(error);
  }
}
