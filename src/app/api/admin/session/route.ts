import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { errorResponse, jsonOk } from "@/lib/security/http";

export async function GET(req: Request) {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    const session = requireAdmin(req);
    return jsonOk({
      user: { email: session.email },
      csrfToken: session.csrfToken,
      expiresAt: session.expiresAt,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
