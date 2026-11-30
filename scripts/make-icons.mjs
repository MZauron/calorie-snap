// Draws the PNG icons (T21) from public/icons/icon.svg. Run `node scripts/make-icons.mjs` after changing the SVG, and commit the
// result. Uses the smoke tests' WebKit (`npx playwright install webkit` once).
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { webkit } from "@playwright/test";

const dir = fileURLToPath(new URL("../public/icons/", import.meta.url));
const rounded = readFileSync(`${dir}icon.svg`, "utf8");
// iPhone and Android cut the corners themselves: those icons fill the whole square. The ring stays inside the maskable safe
// zone (a circle of 40% of the width).
const full = rounded.replace('rx="112"', 'rx="0"');
if (full === rounded) throw new Error("icon.svg changed: update the corner replacement");

const browser = await webkit.launch();
for (const [name, size, svg] of [
  ["icon-192.png", 192, rounded],
  ["icon-512.png", 512, rounded],
  ["icon-maskable-512.png", 512, full],
  ["apple-touch-icon.png", 180, full],
]) {
  const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:${size}px;height:${size}px}</style>${svg}`);
  await page.screenshot({ path: `${dir}${name}`, omitBackground: true });
  await page.close();
}
await browser.close();
