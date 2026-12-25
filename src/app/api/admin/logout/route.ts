import {
  clearSessionCookie,
  destroyAdminSession,
  requireAdminCsrf,
} from "@/lib/admin";
import {
  assertSameOrigin,
  errorResponse,
  jsonOk,
} from "@/lib/security/http";

export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    requireAdminCsrf(req);
    destroyAdminSession(req);
    const res = jsonOk({ loggedOut: true });
    clearSessionCookie(res);
    return res;
  } catch (error) {
    return errorResponse(error);
  }
}
