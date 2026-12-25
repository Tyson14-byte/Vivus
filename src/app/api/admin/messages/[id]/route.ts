import { z } from "zod";
import { requireAdminCsrf } from "@/lib/admin";
import { deleteContactMessage, updateContactStatus } from "@/lib/contact";
import { ApiError } from "@/lib/security/errors";
import {
  assertSameOrigin,
  errorResponse,
  jsonOk,
  parseWith,
} from "@/lib/security/http";

const idSchema = /^msg_[a-zA-Z0-9-]{8,80}$/;
const patchSchema = z.object({
  status: z.enum(["new", "read", "resolved"]),
});

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, ctx: Ctx) {
  try {
    assertSameOrigin(req);
    requireAdminCsrf(req);
    const { id } = await ctx.params;
    if (!idSchema.test(id)) throw new ApiError(404, "NOT_FOUND", "संदेश नहीं मिला।");
    const { status } = await parseWith(req, patchSchema, 4 * 1024);
    if (!updateContactStatus(id, status)) {
      throw new ApiError(404, "NOT_FOUND", "संदेश नहीं मिला।");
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
    if (!idSchema.test(id)) throw new ApiError(404, "NOT_FOUND", "संदेश नहीं मिला।");
    if (!deleteContactMessage(id)) {
      throw new ApiError(404, "NOT_FOUND", "संदेश नहीं मिला।");
    }
    return jsonOk({ id, deleted: true });
  } catch (error) {
    return errorResponse(error);
  }
}
