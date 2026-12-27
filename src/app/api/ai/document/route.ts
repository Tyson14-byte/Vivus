import { extractDocument, getDocumentJob, sarvamEnabled } from "@/lib/ai/sarvam";
import { ApiError } from "@/lib/security/errors";
import { MAX_IMAGE_BYTES, validateImageBuffer } from "@/lib/security/files";
import {
  assertSameOrigin,
  errorResponse,
  getClientIp,
  jsonOk,
} from "@/lib/security/http";
import { cleanupExpiredRateLimits, rateLimit } from "@/lib/security/rate-limit";

const JOB_ID_RE = /^[A-Za-z0-9][A-Za-z0-9_-]{5,79}$/;

/**
 * Document AI (Sarvam Vision): reads one paper photo into DRAFT fields.
 *  - POST multipart `file` (JPEG/PNG up to 8 MB) + optional `lang` creates an extract job.
 *  - GET  ?jobId=... polls the job and returns draft fields + confidence when done.
 * The schema, mode and instructions are fixed on the server. Vivus never stores
 * the photo; it is forwarded to Sarvam for this one job.
 */
export async function POST(req: Request) {
  try {
    assertSameOrigin(req);
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "काग़ज़ पढ़ने वाली AI सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:document", getClientIp(req), 8, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा फ़ोटो भेजी गईं। थोड़ी देर रुकिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const declared = Number(req.headers.get("content-length") ?? "0");
    if (Number.isFinite(declared) && declared > MAX_IMAGE_BYTES + 64 * 1024) {
      throw new ApiError(413, "PAYLOAD_TOO_LARGE", "फ़ोटो की फ़ाइल बहुत बड़ी है।");
    }

    const contentType = req.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().startsWith("multipart/form-data")) {
      throw new ApiError(415, "UNSUPPORTED_MEDIA_TYPE", "केवल फ़ोटो फ़ाइल स्वीकार है।");
    }

    let form: FormData;
    try {
      form = await req.formData();
    } catch {
      throw new ApiError(400, "BAD_UPLOAD", "फ़ोटो की फ़ाइल नहीं पढ़ी जा सकी।");
    }

    const file = form.get("file");
    if (!(file instanceof File)) {
      throw new ApiError(400, "FILE_MISSING", "काग़ज़ की फ़ोटो नहीं मिली।");
    }
    if (file.size > MAX_IMAGE_BYTES) {
      throw new ApiError(413, "FILE_TOO_LARGE", "फ़ोटो 8 MB से छोटी रखिए।");
    }

    const bytes = new Uint8Array(await file.arrayBuffer());
    let kind: "jpg" | "png";
    try {
      const detected = validateImageBuffer(bytes, file.type);
      if (detected === "webp") throw new Error("IMAGE_TYPE");
      kind = detected;
    } catch {
      throw new ApiError(415, "FILE_TYPE", "केवल JPG या PNG फ़ोटो स्वीकार है।");
    }

    const lang = form.get("lang") === "en" ? "en" : "hi";
    const job = await extractDocument(bytes, kind, lang);
    return jsonOk({ jobId: job.jobId, status: job.status });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function GET(req: Request) {
  try {
    cleanupExpiredRateLimits();

    if (!sarvamEnabled()) {
      throw new ApiError(503, "AI_NOT_CONFIGURED", "काग़ज़ पढ़ने वाली AI सुविधा अभी चालू नहीं है।");
    }

    const limit = rateLimit("ai:document-poll", getClientIp(req), 150, 10 * 60 * 1000);
    if (!limit.ok) {
      throw new ApiError(429, "RATE_LIMITED", "बहुत ज़्यादा बार जाँचा गया। थोड़ी देर रुकिए।", {
        retryAfterSec: limit.retryAfterSec,
      });
    }

    const jobId = new URL(req.url).searchParams.get("jobId") ?? "";
    if (!JOB_ID_RE.test(jobId)) {
      throw new ApiError(400, "VALIDATION_ERROR", "जाँच का नंबर सही नहीं है।");
    }

    const job = await getDocumentJob(jobId);
    return jsonOk({ job });
  } catch (error) {
    return errorResponse(error);
  }
}
