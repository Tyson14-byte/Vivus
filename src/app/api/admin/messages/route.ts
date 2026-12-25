import { connection } from "next/server";
import { requireAdmin } from "@/lib/admin";
import { listContactMessages } from "@/lib/contact";
import { getDb } from "@/lib/db";
import { ApiError } from "@/lib/security/errors";
import { errorResponse, jsonOk } from "@/lib/security/http";

const STATUSES = new Set(["new", "read", "resolved"]);

export async function GET(req: Request) {
  // Opt out of prerendering: outside try so Next's prerender probe is not logged as an error.
  await connection();
  try {
    requireAdmin(req);

    const url = new URL(req.url);
    const statusParam = url.searchParams.get("status");
    if (statusParam && !STATUSES.has(statusParam)) {
      throw new ApiError(400, "VALIDATION_ERROR", "स्थिति सही नहीं है।");
    }
    const status = statusParam
      ? (statusParam as "new" | "read" | "resolved")
      : undefined;

    const rows = listContactMessages(status);
    const counts = getDb()
      .prepare("SELECT status, COUNT(*) AS n FROM contact_messages GROUP BY status")
      .all() as unknown as Array<{ status: string; n: number }>;
    const summary = { new: 0, read: 0, resolved: 0, total: 0 };
    for (const c of counts) {
      if (c.status === "new") summary.new = Number(c.n);
      if (c.status === "read") summary.read = Number(c.n);
      if (c.status === "resolved") summary.resolved = Number(c.n);
      summary.total += Number(c.n);
    }

    return jsonOk({
      messages: rows.map((r) => ({
        id: r.id,
        reference: r.reference,
        name: r.name,
        email: r.email,
        phone: r.phone,
        topic: r.topic,
        message: r.message,
        status: r.status,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      })),
      summary,
    });
  } catch (error) {
    return errorResponse(error);
  }
}
