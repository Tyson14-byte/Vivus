/**
 * OPERATOR-ONLY: dub one approved Vivus short video/audio file into other
 * Indian languages with Sarvam Dubbing. This is NOT part of the web app and is
 * never imported by it. It spends real money (Dubbing is billed per minute per
 * target language — check current pricing in your Sarvam dashboard before use).
 *
 * Usage:
 *   npm run dub:shorts -- --file promo.mp4 --src hi-IN --targets en-IN --exports video,srt --confirm-cost
 *
 * Notes:
 *  - SARVAM_API_KEY is read from the environment only and never printed.
 *  - The upload is a short-lived signed URL; its value is never logged.
 *  - Voice cloning is OFF and the watermark is left at the service default:
 *    only dub videos where every speaker has agreed to synthetic dubbing.
 *  - Make sure the content itself is reviewed (see sarvam/content-studio/README.md)
 *    before spending credits on it, and review the dubbed output before posting.
 */
import { readFile, stat } from "node:fs/promises";
import { extname, basename } from "node:path";
import { SarvamAIClient, SarvamAIError } from "sarvamai";
import type { SarvamAI } from "sarvamai";

const TARGET_LANGS = [
  "en-IN",
  "hi-IN",
  "bn-IN",
  "gu-IN",
  "kn-IN",
  "ml-IN",
  "mr-IN",
  "or-IN",
  "pa-IN",
  "ta-IN",
  "te-IN",
  "as-IN",
] as const;

const EXPORT_OPTIONS = ["video", "audio", "srt"] as const;

const MIME_BY_EXT: Record<string, string> = {
  ".mp4": "video/mp4",
  ".mov": "video/quicktime",
  ".webm": "video/webm",
  ".mkv": "video/x-matroska",
  ".mp3": "audio/mpeg",
  ".wav": "audio/wav",
  ".m4a": "audio/mp4",
};

const MAX_FILE_BYTES = 2 * 1024 * 1024 * 1024;

interface Args {
  file: string;
  src: string;
  targets: string[];
  exports: string[];
  jobName: string;
  confirmCost: boolean;
  pollSeconds: number;
  timeoutMinutes: number;
}

function fail(message: string): never {
  console.error(`\n✗ ${message}\n`);
  process.exit(1);
}

function usage(): string {
  return [
    "Usage:",
    "  npm run dub:shorts -- --file <video-or-audio> --src <bcp47|auto> --targets <bcp47,...> [options] --confirm-cost",
    "",
    "Options:",
    `  --targets   comma-separated target languages from: ${TARGET_LANGS.join(", ")}`,
    `  --exports   comma-separated formats from: ${EXPORT_OPTIONS.join(", ")} (default: video,srt)`,
    "  --name      job label (default: file name)",
    "  --poll-seconds  status poll interval (default: 10)",
    "  --timeout-min   give up after this many minutes (default: 45)",
    "  --confirm-cost  required: confirms you accept Dubbing charges per minute per target language",
  ].join("\n");
}

function parseArgs(argv: string[]): Args {
  const get = (flag: string): string | undefined => {
    const index = argv.indexOf(flag);
    return index >= 0 ? argv[index + 1] : undefined;
  };
  const file = get("--file");
  const src = get("--src");
  const targetsRaw = get("--targets");
  if (!file || !src || !targetsRaw) fail(usage());

  const srcOk = src === "auto" || TARGET_LANGS.includes(src as (typeof TARGET_LANGS)[number]);
  if (!srcOk) fail(`--src must be "auto" or one of: ${TARGET_LANGS.join(", ")}`);

  const targets = targetsRaw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  if (targets.length === 0) fail("--targets needs at least one language.");
  for (const target of targets) {
    if (!TARGET_LANGS.includes(target as (typeof TARGET_LANGS)[number])) {
      fail(`Unsupported target "${target}". Allowed: ${TARGET_LANGS.join(", ")}`);
    }
    if (target === src) fail(`Target "${target}" is the same as the source language.`);
  }

  const exportsRaw = get("--exports") ?? "video,srt";
  const exports = exportsRaw
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  for (const format of exports) {
    if (!EXPORT_OPTIONS.includes(format as (typeof EXPORT_OPTIONS)[number])) {
      fail(`Unsupported export "${format}". Allowed: ${EXPORT_OPTIONS.join(", ")}`);
    }
  }

  const pollSeconds = Number(get("--poll-seconds") ?? "10");
  const timeoutMinutes = Number(get("--timeout-min") ?? "45");
  if (!Number.isFinite(pollSeconds) || pollSeconds < 5) fail("--poll-seconds must be at least 5.");
  if (!Number.isFinite(timeoutMinutes) || timeoutMinutes < 1) fail("--timeout-min must be at least 1.");

  return {
    file,
    src,
    targets,
    exports,
    jobName: get("--name") ?? basename(file),
    confirmCost: argv.includes("--confirm-cost"),
    pollSeconds,
    timeoutMinutes,
  };
}

function explainError(error: unknown): string {
  if (error instanceof SarvamAIError) {
    if (error.statusCode === 401 || error.statusCode === 403) {
      return "Sarvam rejected the API key (check SARVAM_API_KEY and that Dubbing is enabled for your plan).";
    }
    if (error.statusCode === 402) return "Sarvam credits are empty — top up in the dashboard before dubbing.";
    if (error.statusCode === 429) return "Rate limited by Sarvam — wait a moment and retry.";
    return `Sarvam request failed with status ${error.statusCode ?? "unknown"}.`;
  }
  if (error instanceof Error) return `Request failed (${error.name}).`;
  return "Request failed.";
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const key = (process.env.SARVAM_API_KEY ?? "").trim();
  if (!key) fail("SARVAM_API_KEY is not set in the environment.");

  if (!args.confirmCost) {
    fail(
      "Dubbing is a paid service (billed per minute of media, per target language — check current pricing). " +
        "Re-run with --confirm-cost once you accept the charge.",
    );
  }

  const ext = extname(args.file).toLowerCase();
  const mime = MIME_BY_EXT[ext];
  if (!mime) fail(`Unsupported file type "${ext || "none"}". Allowed: ${Object.keys(MIME_BY_EXT).join(", ")}`);

  let size: number;
  try {
    size = (await stat(args.file)).size;
  } catch {
    fail(`Cannot read file: ${args.file}`);
  }
  if (size === 0) fail("File is empty.");
  if (size > MAX_FILE_BYTES) fail("File is larger than 2 GB; split it first.");

  const baseUrl = (process.env.SARVAM_API_BASE ?? "https://api.sarvam.ai").trim().replace(/\/+$/, "");
  const client = new SarvamAIClient({
    apiSubscriptionKey: key,
    baseUrl,
    timeoutInSeconds: 60,
    maxRetries: 1,
    logging: { level: "error" },
  });

  console.log(`→ Creating dubbing job: ${args.src} → ${args.targets.join(", ")} (exports: ${args.exports.join(", ")})`);
  console.log("  Reminder: only approved, fact-checked content; no government logos or emblems.");

  let jobId: string;
  let uploadUrl: string;
  try {
    const created = await client.dubbing.create({
      src_lang: args.src as SarvamAI.DubbingSourceLanguage,
      target_langs: args.targets as SarvamAI.DubbingLanguage[],
      export_options: args.exports as SarvamAI.DubbingExportOption[],
      // Voice cloning stays off: only dub voices whose speaker has consented.
      voice_cloning: false,
      job_name: args.jobName,
    });
    jobId = created.data.job_id;
    if (!jobId) throw new Error("missing job id");
    if (!created.data.processing_started) {
      if (!created.data.upload_url) throw new Error("missing upload url");
      uploadUrl = created.data.upload_url;
    } else {
      uploadUrl = "";
    }
  } catch (error) {
    fail(explainError(error));
  }

  if (uploadUrl) {
    console.log("→ Uploading media to the signed upload URL (not logged)…");
    try {
      const bytes = await readFile(args.file);
      const put = await fetch(uploadUrl, {
        method: "PUT",
        headers: {
          "Content-Type": mime,
          "x-ms-blob-type": "BlockBlob",
        },
        body: bytes as unknown as BodyInit,
      });
      // Never forward the upstream body; a status code is enough.
      if (!put.ok) fail(`Upload failed with status ${put.status}.`);
    } catch (error) {
      if (error instanceof Error && error.message.startsWith("Upload failed")) throw error;
      fail(explainError(error));
    }

    console.log("→ Starting the dubbing pipeline…");
    try {
      await client.dubbing.start(jobId);
    } catch (error) {
      fail(explainError(error));
    }
  }

  const deadline = Date.now() + args.timeoutMinutes * 60 * 1000;
  let pipelineDone = false;
  let lastProgress = -1;

  while (Date.now() < deadline) {
    await sleep(args.pollSeconds * 1000);
    let live: SarvamAI.DubbingLiveStatusResponse;
    try {
      live = await client.dubbing.getLiveStatus(jobId);
    } catch (error) {
      if (error instanceof SarvamAIError && error.statusCode === 429) continue;
      fail(explainError(error));
    }
    const status = live.data.status;
    if (live.data.progress !== lastProgress) {
      lastProgress = live.data.progress;
      console.log(`  … ${status} ${live.data.progress}%${live.data.current_step_label ? ` — ${live.data.current_step_label}` : ""}`);
    }
    if (status === "completed" || status === "partial_failure") {
      pipelineDone = true;
      break;
    }
    if (status === "failed" || status === "deleted") {
      fail(`Dubbing job failed${live.data.error_message ? `: ${live.data.error_message}` : "."}`);
    }
  }

  if (!pipelineDone) fail(`Timed out after ${args.timeoutMinutes} minutes. Check the job in the Sarvam dashboard.`);

  const pending = new Set<string>();
  for (const target of args.targets) {
    for (const format of args.exports) pending.add(`${target}|${format}`);
  }

  const collected = new Map<string, string>();
  while (Date.now() < deadline && pending.size > 0) {
    let exportsList: SarvamAI.DubbingExportItem[] = [];
    try {
      const statusRes = await client.dubbing.getExportStatus(jobId, { limit: 100 });
      exportsList = statusRes.data.exports;
    } catch (error) {
      if (error instanceof SarvamAIError && error.statusCode === 429) {
        await sleep(args.pollSeconds * 1000);
        continue;
      }
      fail(explainError(error));
    }
    for (const item of exportsList) {
      const key = `${item.target_language}|${item.export_type}`;
      if (!pending.has(key)) continue;
      if (item.status === "completed" && item.download_url) {
        collected.set(key, item.download_url);
        pending.delete(key);
      } else if (item.status === "failed") {
        pending.delete(key);
        console.warn(`  ! ${item.target_language} ${item.export_type} failed.`);
      }
    }
    if (pending.size > 0) await sleep(args.pollSeconds * 1000);
  }

  if (collected.size === 0) fail("No export finished before the timeout. Check the job in the dashboard.");

  console.log(`\n✓ Job ${jobId} exports (download links are signed and time-limited — save the files now):`);
  for (const target of args.targets) {
    for (const format of args.exports) {
      const url = collected.get(`${target}|${format}`);
      if (url) console.log(`  ${target} ${format}: ${url}`);
    }
  }
  if (pending.size > 0) {
    console.warn(`\nStill pending when the script stopped: ${[...pending].join(", ")}`);
  }
  console.log("\nReview every dubbed file before publishing: numbers, names, pronunciation and the AI-voice note.");
}

main().catch((error) => {
  console.error(`\n✗ ${explainError(error)}\n`);
  process.exit(1);
});
