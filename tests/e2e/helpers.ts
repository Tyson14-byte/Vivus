import crypto from "node:crypto";
import { expect, type Page } from "@playwright/test";

/** Independent RFC 6238 TOTP generator (SHA-1, 6 digits, 30s) for login tests. */
export function totp(secretBase32: string, stepOffset = 0): string {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const clean = secretBase32.toUpperCase().replace(/=+$/, "").replace(/\s+/g, "");
  let bits = "";
  for (const ch of clean) {
    const idx = alphabet.indexOf(ch);
    if (idx === -1) throw new Error("Invalid base32 secret");
    bits += idx.toString(2).padStart(5, "0");
  }
  const key = Buffer.alloc(Math.floor(bits.length / 8));
  for (let i = 0; i < key.length; i++) {
    key[i] = parseInt(bits.slice(i * 8, i * 8 + 8), 2);
  }
  const step = Math.floor(Date.now() / 1000 / 30) + stepOffset;
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const digest = crypto.createHmac("sha1", key).update(counter).digest();
  const offset = digest[digest.length - 1] & 0x0f;
  const binary =
    ((digest[offset] & 0x7f) << 24) |
    ((digest[offset + 1] & 0xff) << 16) |
    ((digest[offset + 2] & 0xff) << 8) |
    (digest[offset + 3] & 0xff);
  return String(binary % 1_000_000).padStart(6, "0");
}

/** Local YYYY-MM-DD for an offset in days from today. */
export function localDate(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Asserts that the page does not scroll sideways at the current viewport. */
export async function expectNoHorizontalOverflow(page: Page, label: string) {
  const metrics = await page.evaluate(() => {
    const doc = document.documentElement;
    const body = document.body;
    const offenders: string[] = [];
    const viewport = window.innerWidth;
    for (const el of Array.from(document.querySelectorAll<HTMLElement>("body *"))) {
      const style = getComputedStyle(el);
      if (style.display === "none" || style.visibility === "hidden") continue;
      if (style.position === "fixed") continue;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) continue;
      // Ignore elements inside an intentionally scrollable container.
      let parent: HTMLElement | null = el.parentElement;
      let inScroller = false;
      while (parent) {
        const ps = getComputedStyle(parent);
        if (
          (ps.overflowX === "auto" || ps.overflowX === "scroll" || ps.overflowX === "hidden") &&
          parent.scrollWidth > parent.clientWidth
        ) {
          inScroller = true;
          break;
        }
        parent = parent.parentElement;
      }
      if (inScroller) continue;
      // Off-screen honeypot fields sit far to the left (left: -10000px); they
      // never widen the scroll area, so only right-edge overflow is flagged.
      if (rect.right > viewport + 1) {
        offenders.push(
          `${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} [${Math.round(rect.left)}..${Math.round(rect.right)}]`,
        );
      }
    }
    return {
      docScrollWidth: doc.scrollWidth,
      bodyScrollWidth: body.scrollWidth,
      viewport,
      offenders: offenders.slice(0, 8),
    };
  });
  expect(
    metrics.docScrollWidth <= metrics.viewport + 1 && metrics.bodyScrollWidth <= metrics.viewport + 1,
    `${label}: horizontal overflow (doc=${metrics.docScrollWidth}, body=${metrics.bodyScrollWidth}, viewport=${metrics.viewport}) offenders=${metrics.offenders.join(", ")}`,
  ).toBe(true);
}
