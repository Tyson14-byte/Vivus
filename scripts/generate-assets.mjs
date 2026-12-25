/**
 * Generates the static brand assets (OG image, app icons, favicon) locally with
 * the project's Chromium via Playwright. Run once after changing brand art:
 *   node scripts/generate-assets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { chromium } from "@playwright/test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const publicDir = path.join(root, "public");
fs.mkdirSync(publicDir, { recursive: true });

function fontData(rel) {
  const file = path.join(root, "node_modules", "@fontsource", rel);
  return `data:font/woff2;base64,${fs.readFileSync(file).toString("base64")}`;
}

const fonts = `
@font-face { font-family: "Tiro"; font-weight: 400; src: url(${fontData("tiro-devanagari-hindi/files/tiro-devanagari-hindi-devanagari-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Tiro"; font-weight: 400; src: url(${fontData("tiro-devanagari-hindi/files/tiro-devanagari-hindi-latin-400-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF; }
@font-face { font-family: "Mukta"; font-weight: 400; src: url(${fontData("mukta/files/mukta-devanagari-400-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Mukta"; font-weight: 600; src: url(${fontData("mukta/files/mukta-devanagari-600-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Mukta"; font-weight: 700; src: url(${fontData("mukta/files/mukta-devanagari-700-normal.woff2")}) format("woff2"); }
@font-face { font-family: "Mukta"; font-weight: 700; src: url(${fontData("mukta/files/mukta-latin-700-normal.woff2")}) format("woff2"); unicode-range: U+0000-00FF; }
`;

const brandMark = (size, ink = "#14213D", paper = "#FBF6EC", pulse = "#F4A261") => `
<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">
  <rect width="40" height="40" rx="11" fill="${ink}"/>
  <path d="M8.5 13.2c0-1.2 1-2.2 2.2-2.2h6.1c.7 0 1.3.3 1.8.9l1.5 1.8h9.2c1.2 0 2.2 1 2.2 2.2v11.3c0 1.2-1 2.2-2.2 2.2H10.7c-1.2 0-2.2-1-2.2-2.2V13.2Z" fill="${paper}"/>
  <path d="M8.5 18.6h23" stroke="${ink}" stroke-opacity=".16" stroke-width="1.4"/>
  <path d="M11.6 24.5h4.6l2.4-4.4 3.1 8 2.5-5.1 1.4 1.5h3.2" fill="none" stroke="${pulse}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

const ogHtml = `<!doctype html>
<html lang="hi"><head><meta charset="utf-8"><style>
${fonts}
* { margin: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; overflow: hidden; }
body {
  font-family: "Mukta", sans-serif;
  color: #14213D;
  background:
    radial-gradient(620px 420px at 96% -8%, rgba(244,162,97,.42), transparent 66%),
    radial-gradient(520px 380px at 0% 108%, rgba(42,157,143,.16), transparent 65%),
    #FBF6EC;
  position: relative;
}
.frame { position: absolute; inset: 26px; border: 1.5px dashed #C9BBA4; border-radius: 26px; }
.wrap { position: absolute; inset: 0; display: grid; grid-template-columns: 1fr 428px; gap: 34px; padding: 52px 64px 66px; align-items: center; }
.brand { display: flex; align-items: center; gap: 14px; margin-bottom: 20px; }
.brand-word { font-family: "Mukta"; font-weight: 700; font-size: 40px; line-height: 1; color: #14213D; letter-spacing: .01em; }
.pill { display: inline-flex; align-items: center; gap: 8px; background: #DDF1EC; color: #0F6B61; font-weight: 700; font-size: 22px; padding: 6px 18px; border-radius: 999px; margin-bottom: 16px; }
h1 { font-family: "Tiro", serif; font-weight: 400; font-size: 54px; line-height: 1.24; color: #14213D; margin-bottom: 16px; }
h1 .accent { display: inline-block; position: relative; color: #9A4A12; }
h1 .accent::after { content: ""; position: absolute; left: 0; right: 0; bottom: 2px; height: 10px; background: #F4A261; border-radius: 6px; z-index: -1; }
.lead { font-size: 23px; line-height: 1.55; color: #3D4660; max-width: 600px; margin-bottom: 22px; }
.chips { display: flex; gap: 10px; flex-wrap: wrap; }
.chip { display: inline-flex; align-items: center; gap: 8px; background: #fff; border: 1.5px solid #DED4C3; border-radius: 999px; padding: 8px 18px; font-weight: 700; font-size: 21px; color: #14213D; }
.chip i { width: 10px; height: 10px; border-radius: 50%; background: #F4A261; display: inline-block; }
.chip:nth-child(2) i { background: #2A9D8F; }
.chip:nth-child(3) i { background: #14213D; }
.side { position: relative; height: 100%; display: flex; align-items: center; justify-content: center; }
.file {
  width: 372px; background: #fff; border: 2px solid #14213D; border-radius: 18px; padding: 24px 24px 20px;
  box-shadow: 0 26px 60px rgba(20,33,61,.24), 0 6px 14px rgba(20,33,61,.12);
  transform: rotate(-3deg); position: relative;
}
.file::before { content: ""; position: absolute; top: -15px; left: 34px; width: 128px; height: 30px; background: #F4A261; border-radius: 8px 8px 0 0; border: 2px solid #14213D; border-bottom: 0; }
.file-top { display: flex; align-items: center; justify-content: space-between; padding-bottom: 12px; border-bottom: 2px solid #14213D; margin-bottom: 12px; }
.file-top strong { font-size: 21px; font-weight: 700; }
.file-tag { font-size: 14px; font-weight: 700; color: #9A4A12; background: #FCE3CC; border: 1.5px dashed #9A4A12; border-radius: 6px; padding: 2px 9px; }
.row { display: flex; justify-content: space-between; align-items: baseline; padding: 9px 2px; border-bottom: 1px dashed #DED4C3; }
.row span { font-size: 18px; color: #5B6475; font-weight: 600; }
.row strong { font-size: 21px; font-weight: 700; color: #14213D; }
.row.dead strong { color: #B42318; text-decoration: line-through; text-decoration-thickness: 3px; }
.fix { margin-top: 14px; display: flex; align-items: center; justify-content: space-between; gap: 10px; background: #DDF1EC; border: 2px solid #0F6B61; border-radius: 12px; padding: 10px 14px; }
.fix span { font-size: 18px; font-weight: 700; color: #0F6B61; }
.fix strong { font-size: 21px; color: #0F6B61; }
.file-cta { margin-top: 14px; display: flex; align-items: center; justify-content: center; gap: 8px; background: #F4A261; border: 2px solid #14213D; border-radius: 999px; padding: 10px 16px; font-size: 21px; font-weight: 700; color: #14213D; }
.stamp { position: absolute; right: -26px; bottom: -22px; transform: rotate(6deg); background: #fff; border: 2.5px solid #0F6B61; color: #0F6B61; border-radius: 12px; padding: 8px 16px; font-weight: 700; font-size: 20px; box-shadow: 0 8px 18px rgba(20,33,61,.14); }
.footnote { position: absolute; left: 64px; bottom: 32px; font-size: 16px; font-weight: 600; color: #5B6475; }
</style></head><body>
<div class="frame"></div>
<div class="wrap">
  <div>
    <div class="brand">${brandMark(56)}<span class="brand-word">Vivus</span></div>
    <div class="pill">हरियाणा · हिंदी · पेंशन रिकॉर्ड सुधार साथी</div>
    <h1>रीकॉर्ड गलत हो सकता है।<br><span class="accent">आप नहीं।</span></h1>
    <p class="lead">पेंशन रुक गई? रिकॉर्ड में गलत “मृत” दर्ज है? अपनी बात बोलकर बताइए — आवेदन पत्र, काग़ज़ों की सूची और पेंशन बहाल होने तक का हिसाब आसान हिंदी में।</p>
    <div class="chips">
      <span class="chip"><i></i>बोलकर बताइए</span>
      <span class="chip"><i></i>आवेदन तैयार</span>
      <span class="chip"><i></i>पेंशन तक ट्रैक</span>
    </div>
  </div>
  <div class="side">
    <div class="file">
      <div class="file-top"><strong>परिवार पहचान पत्र (PPP)</strong><span class="file-tag">नमूना — डेमो</span></div>
      <div class="row"><span>सदस्य का नाम</span><strong>राम कुमार</strong></div>
      <div class="row dead"><span>सदस्य की स्थिति</span><strong>मृत</strong></div>
      <div class="row"><span>पेंशन</span><strong>वृद्धावस्था</strong></div>
      <div class="fix"><span>सुधार आवेदन</span><strong>तैयार है</strong></div>
      <div class="file-cta">मैं जीवित हूँ — रिकॉर्ड सुधारिए</div>
      <div class="stamp">आपकी मंज़ूरी से</div>
    </div>
  </div>
</div>
<div class="footnote">आपका केस आपके फ़ोन में · Vivus कोई सरकारी वेबसाइट नहीं है</div>
</body></html>`;

const iconHtml = (size) => `<!doctype html>
<html><head><meta charset="utf-8"><style>
* { margin: 0; box-sizing: border-box; }
html, body { width: ${size}px; height: ${size}px; overflow: hidden; background: #14213D; }
.wrap { width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; }
svg { width: 82%; height: 82%; border-radius: 24%; }
</style></head><body><div class="wrap">
<svg viewBox="0 0 40 40" width="${size * 0.82}" height="${size * 0.82}" aria-hidden="true">
  <rect width="40" height="40" rx="10" fill="#14213D"/>
  <path d="M8.5 13.2c0-1.2 1-2.2 2.2-2.2h6.1c.7 0 1.3.3 1.8.9l1.5 1.8h9.2c1.2 0 2.2 1 2.2 2.2v11.3c0 1.2-1 2.2-2.2 2.2H10.7c-1.2 0-2.2-1-2.2-2.2V13.2Z" fill="#FBF6EC"/>
  <path d="M8.5 18.6h23" stroke="#14213D" stroke-opacity=".16" stroke-width="1.4"/>
  <path d="M11.6 24.5h4.6l2.4-4.4 3.1 8 2.5-5.1 1.4 1.5h3.2" fill="none" stroke="#F4A261" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>
</div></body></html>`;

const browser = await chromium.launch({ channel: "chrome" });

async function shoot(html, width, height, outFile, { transparent = false } = {}) {
  const ctx = await browser.newContext({
    viewport: { width, height },
    deviceScaleFactor: 1,
  });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({
    path: outFile,
    omitBackground: transparent,
    clip: { x: 0, y: 0, width, height },
  });
  await ctx.close();
  console.log("wrote", path.relative(root, outFile));
}

// Open Graph / social preview image
await shoot(ogHtml, 1200, 630, path.join(publicDir, "og-image.png"));

// App icons
await shoot(iconHtml(180), 180, 180, path.join(publicDir, "apple-icon.png"));
await shoot(iconHtml(192), 192, 192, path.join(publicDir, "icon-192.png"));
await shoot(iconHtml(512), 512, 512, path.join(publicDir, "icon-512.png"));

// 32x32 PNG source for the .ico container
const tmp32 = path.join(publicDir, ".favicon-32.png");
await shoot(iconHtml(32), 32, 32, tmp32);

// Wrap the 32px PNG into a single-image ICO file (PNG-in-ICO, supported by all modern browsers)
const png = fs.readFileSync(tmp32);
const header = Buffer.alloc(6);
header.writeUInt16LE(0, 0); // reserved
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
const entry = Buffer.alloc(16);
entry.writeUInt8(32, 0); // width
entry.writeUInt8(32, 1); // height
entry.writeUInt8(0, 2); // palette
entry.writeUInt8(0, 3); // reserved
entry.writeUInt16LE(1, 4); // planes
entry.writeUInt16LE(32, 6); // bits per pixel
entry.writeUInt32LE(png.length, 8);
entry.writeUInt32LE(6 + 16, 12); // offset
const ico = Buffer.concat([header, entry, png]);
fs.writeFileSync(path.join(publicDir, "favicon.ico"), ico);
fs.unlinkSync(tmp32);
console.log("wrote public/favicon.ico");

await browser.close();
