/**
 * Client-only document photo handling. The image never leaves the device:
 * we verify magic bytes, re-draw it on a canvas (which strips EXIF/GPS and
 * other metadata), cap the long edge at 1200px and re-encode as JPEG.
 */

import type { Lang } from "@/lib/i18n";

export const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_EDGE = 1200;

export class ImageValidationError extends Error {}

function matchesMagic(bytes: Uint8Array, mime: string): boolean {
  if (mime === "image/jpeg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  if (mime === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a
    );
  }
  if (mime === "image/webp") {
    return (
      String.fromCharCode(...Array.from(bytes.subarray(0, 4))) === "RIFF" &&
      String.fromCharCode(...Array.from(bytes.subarray(8, 12))) === "WEBP"
    );
  }
  return false;
}

interface LoadedImage {
  source: CanvasImageSource;
  width: number;
  height: number;
  cleanup: () => void;
}

const IMAGE_ERRORS = {
  hi: {
    decode: "फ़ोटो नहीं खुल पाई। दूसरी फ़ोटो चुनिए या आगे बढ़िए।",
    type: "सिर्फ़ JPG, PNG या WebP फ़ोटो चुनिए।",
    empty: "फ़ाइल खाली है। दूसरी फ़ोटो चुनिए।",
    tooBig: "फ़ोटो 8 MB से छोटी चुनिए।",
    notImage: "यह फ़ाइल असली फ़ोटो नहीं लग रही। दूसरी फ़ोटो चुनिए।",
    decodeShort: "फ़ोटो नहीं खुल पाई। दूसरी फ़ोटो चुनिए।",
    canvas: "इस ब्राउज़र में फ़ोटो तैयार नहीं हो सकी।",
    stillBig: "फ़ोटो बहुत बड़ी है। छोटी फ़ोटो चुनिए या बिना फ़ोटो आगे बढ़िए।",
  },
  en: {
    decode: "The photo could not be opened. Choose another photo or continue.",
    type: "Choose a JPG, PNG or WebP photo only.",
    empty: "The file is empty. Choose another photo.",
    tooBig: "Choose a photo smaller than 8 MB.",
    notImage: "This file does not look like a real photo. Choose another photo.",
    decodeShort: "The photo could not be opened. Choose another photo.",
    canvas: "The photo could not be prepared in this browser.",
    stillBig: "The photo is too large. Choose a smaller photo or continue without it.",
  },
} as const;

async function loadImage(file: Blob, lang: Lang = "hi"): Promise<LoadedImage> {
  if (typeof createImageBitmap === "function") {
    try {
      const bitmap = await createImageBitmap(file);
      return {
        source: bitmap,
        width: bitmap.width,
        height: bitmap.height,
        cleanup: () => bitmap.close(),
      };
    } catch {
      // fall through to <img> loader
    }
  }
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error("decode"));
      el.src = url;
    });
    return {
      source: img,
      width: img.naturalWidth,
      height: img.naturalHeight,
      cleanup: () => URL.revokeObjectURL(url),
    };
  } catch {
    URL.revokeObjectURL(url);
    throw new ImageValidationError(IMAGE_ERRORS[lang].decode);
  }
}

export async function prepareDocumentImage(
  file: File,
  lang: Lang = "hi",
): Promise<{ dataUrl: string; width: number; height: number; originalKb: number; savedKb: number }> {
  const e = IMAGE_ERRORS[lang];
  const mime = (file.type || "").split(";")[0].trim().toLowerCase();
  if (!ALLOWED.has(mime)) {
    throw new ImageValidationError(e.type);
  }
  if (file.size <= 0) {
    throw new ImageValidationError(e.empty);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new ImageValidationError(e.tooBig);
  }

  const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!matchesMagic(head, mime)) {
    throw new ImageValidationError(e.notImage);
  }

  const loaded = await loadImage(file, lang);
  try {
    if (!loaded.width || !loaded.height) {
      throw new ImageValidationError(e.decodeShort);
    }
    const scale = Math.min(1, MAX_EDGE / Math.max(loaded.width, loaded.height));
    const width = Math.max(1, Math.round(loaded.width * scale));
    const height = Math.max(1, Math.round(loaded.height * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new ImageValidationError(e.canvas);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(loaded.source, 0, 0, width, height);

    let quality = 0.82;
    let dataUrl = canvas.toDataURL("image/jpeg", quality);
    // Aim for < ~500 KB so localStorage stays healthy on phones.
    while (dataUrl.length > 700_000 && quality > 0.45) {
      quality -= 0.1;
      dataUrl = canvas.toDataURL("image/jpeg", quality);
    }
    if (dataUrl.length > 1_200_000) {
      throw new ImageValidationError(e.stillBig);
    }
    return {
      dataUrl,
      width,
      height,
      originalKb: Math.round(file.size / 1024),
      savedKb: Math.round((dataUrl.length * 0.75) / 1024),
    };
  } finally {
    loaded.cleanup();
  }
}
