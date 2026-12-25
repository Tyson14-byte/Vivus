import { z } from "zod";
import { requireAdminCsrf } from "@/lib/admin";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  jsonOk,
  parseWith,
} from "@/lib/security/http";
import {
  deleteTestimonial,
  updateTestimonialStatus,
} from "@/lib/testimonials";

const idSchema = /^tst_[a-zA-Z0-9-]{8,80}$/;
const patchSchema = z.object({ status: z.enum(["draft", "approved"]) });

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    assertSameOrigin(req);
    requireAdminCsrf(req);
    const { id } = await ctx.params;
    if (!idSchema.test(id)) throw new ApiError(404, "NOT_FOUND", "प्रतिक्रिया नहीं मिली।");
    const { status } = await parseWith(req, patchSchema, 4 * 1024);
    if (!updateTestimonialStatus(id, status)) {
      throw new ApiError(
        409,
        "NOT_ELIGIBLE",
        "प्रतिक्रिया नहीं मिली या सहमति/सत्यापन दर्ज नहीं है।",
      );
    }
    return jsonOk({ id, status });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function DELETE(req: Request, ctx: Ctx) {
  try {
    assertSameOrigin(req);
    requireAdminCsrf(req);
    const { id } = await ctx.params;
    if (!idSchema.test(id)) throw new ApiError(404, "NOT_FOUND", "प्रतिक्रिया नहीं मिली।");
    if (!deleteTestimonial(id)) {
      throw new ApiError(404, "NOT_FOUND", "प्रतिक्रिया नहीं मिली।");
    }
    return jsonOk({ id, deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
