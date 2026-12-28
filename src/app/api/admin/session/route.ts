import { connection } from "next/server";
import { getAdminSession } from "@/lib/admin";
import { errorResponse, jsonOk } from "@/lib/security/http";

export async function GET(req: Request) {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    // A session probe is a normal state check, not an error: answer 200 with
    // `authenticated: false` so simply opening /admin does not log a failed
    // network request (401) in the browser console. Protected admin endpoints
    // (/api/admin/messages, /api/admin/testimonials, …) still answer 401.
    const session = getAdminSession(req);
    if (!session) {
      return jsonOk({ authenticated: false });
    }
    return jsonOk({
      authenticated: true,
      user: { email: session.email },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
