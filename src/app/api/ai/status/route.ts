import { connection } from "next/server";
import { aiCapabilities } from "@/lib/ai/sarvam";
import { errorResponse, jsonOk } from "@/lib/security/http";

export async function GET() {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    return jsonOk({ capabilities: aiCapabilities() });
  } catch (error) {
    return errorResponse(error);
  }
}
