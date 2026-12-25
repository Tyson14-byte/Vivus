import { connection } from "next/server";
import { errorResponse, jsonOk } from "@/lib/security/http";
import { listPublicTestimonials } from "@/lib/testimonials";

/** Public: approved + consent-confirmed + verified testimonials only. */
export async function GET() {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    return jsonOk({ testimonials: listPublicTestimonials() });
  } catch (error) {
    return errorResponse(error);
  }
}
