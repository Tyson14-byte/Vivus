export interface DetectedAudio {
  ext: "webm" | "ogg" | "m4a" | "wav" | "mp3";
  mime: string;
}

const ALLOWED_AUDIO_MIME = new Set([
  "audio/webm",
  "audio/ogg",
  "audio/mp4",
  "audio/m4a",
  "audio/x-m4a",
  "audio/mpeg",
  "audio/mp3",
  "audio/wav",
  "audio/x-wav",
  "audio/wave",
  "video/webm",
]);

export const MAX_AUDIO_BYTES = 2 * 1024 * 1024; // 2 MB ≈ well over 25s of speech

/**
 * Upload validation for voice clips: allowlisted MIME + real magic bytes.
 * The client filename is never used or returned.
 */
export function validateAudioFile(file: File): DetectedAudio {
  if (!file || typeof file.arrayBuffer !== "function") {
    throw new Error("AUDIO_MISSING");
  }
  if (file.size <= 0) throw new Error("AUDIO_EMPTY");
  if (file.size > MAX_AUDIO_BYTES) throw new Error("AUDIO_TOO_LARGE");

  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIME.has(mime)) throw new Error("AUDIO_TYPE");

  // Magic bytes are checked synchronously by the caller after reading a prefix.
  return { ext: "webm", mime };
}

export function validateAudioBuffer(bytes: Uint8Array, declaredMime: string): DetectedAudio {
  const mime = (declaredMime || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_AUDIO_MIME.has(mime)) throw new Error("AUDIO_TYPE");
  if (bytes.length < 12) throw new Error("AUDIO_EMPTY");

  const b = bytes;
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...Array.from(b.subarray(start, end)));

  // WebM / Matroska EBML header
  if (b[0] === 0x1a && b[1] === 0x45 && b[2] === 0xdf && b[3] === 0xa3) {
    return { ext: "webm", mime: "audio/webm" };
  }
  // Ogg
  if (ascii(0, 4) === "OggS") {
    return { ext: "ogg", mime: "audio/ogg" };
  }
  // WAV
  if (ascii(0, 4) === "RIFF" && ascii(8, 12) === "WAVE") {
    return { ext: "wav", mime: "audio/wav" };
  }
  // MP4 / M4A
  if (ascii(4, 8) === "ftyp") {
    return { ext: "m4a", mime: "audio/mp4" };
  }
  // MP3: ID3 tag or frame sync
  if (ascii(0, 3) === "ID3" || (b[0] === 0xff && (b[1] & 0xe0) === 0xe0)) {
    return { ext: "mp3", mime: "audio/mpeg" };
  }

  throw new Error("AUDIO_MAGIC");
}

const ALLOWED_IMAGE_MIME = new Set(["image/jpeg", "image/png", "image/webp"]);
export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;

/** Used only if a future server-side document endpoint is enabled; client uploads stay local. */
export function validateImageBuffer(bytes: Uint8Array, declaredMime: string): "jpg" | "png" | "webp" {
  const mime = (declaredMime || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED_IMAGE_MIME.has(mime)) throw new Error("IMAGE_TYPE");
  if (bytes.length < 12 || bytes.length > MAX_IMAGE_BYTES) throw new Error("IMAGE_SIZE");
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return "png";
  }
  if (
    String.fromCharCode(...Array.from(bytes.subarray(0, 4))) === "RIFF" &&
    String.fromCharCode(...Array.from(bytes.subarray(8, 12))) === "WEBP"
  ) {
    return "webp";
  }
  throw new Error("IMAGE_MAGIC");
}
