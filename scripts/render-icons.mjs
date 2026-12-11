// Renders the PNG app icons from the SVG artwork using the pre-installed Chromium.
// Usage: node scripts/render-icons.mjs
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../public/favicon.svg', import.meta.url), 'utf8');
// Full-bleed variants (iOS and maskable icons get no rounded corners; the OS masks them).
const square = svg.replace('rx="112"', 'rx="0"');
const maskable = square.replace('<g ', '<g transform="translate(51.2 51.2) scale(0.8)" ');

const targets = [
  { file: 'apple-touch-icon.png', size: 180, svg: square },
  { file: 'icon-192.png', size: 192, svg: square },
  { file: 'icon-512.png', size: 512, svg: square },
  { file: 'icon-512-maskable.png', size: 512, svg: maskable },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<html><body style="margin:0;background:#f2ebde">${t.svg.replace('<svg ', `<svg width="${t.size}" height="${t.size}" `)}</body></html>`,
  );
  await page.screenshot({ path: new URL(`../public/${t.file}`, import.meta.url).pathname, omitBackground: false });
}
await browser.close();
console.log('icons rendered');
