/**
 * qa-build.mjs — smoke test for the production build.
 * Loads dist/ through `vite preview`, confirms the game boots and draws,
 * and reports console errors. Screenshot: qa/11-build.png.
 *
 * Run: npm run build && npm run preview, then node scripts/qa-build.mjs
 */

import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const chromePath = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
].find((p) => existsSync(p));

const errors = [];
const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: 'new',
  defaultViewport: { width: 1280, height: 800 },
});

const page = await browser.newPage();
page.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text());
});
page.on('pageerror', (e) => errors.push(String(e)));

await page.goto('http://localhost:4173/', { waitUntil: 'networkidle2' });
await new Promise((r) => setTimeout(r, 2500));

const canvas = await page.evaluate(() => {
  const c = document.querySelector('canvas');
  if (!c) return null;
  const ctx = c.getContext('2d');
  return { w: c.width, h: c.height, has2d: Boolean(ctx) };
});
await page.screenshot({ path: 'qa/11-build.png' });

const ok = canvas !== null && errors.length === 0;
console.log(`canvas: ${JSON.stringify(canvas)}`);
console.log(`console errors: ${errors.length === 0 ? 'none' : errors.join(' | ')}`);
console.log(ok ? 'BUILD SMOKE TEST PASSED' : 'BUILD SMOKE TEST FAILED');

await browser.close();
process.exit(ok ? 0 : 1);
