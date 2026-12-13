/**
 * qa-styleframes.mjs — screenshots the three art review frames.
 * Needs the dev server on :5173. Output: qa/style-<frame>.png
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
  defaultViewport: { width: 1280, height: 720 },
});

for (const frame of ['planet', 'town', 'ship']) {
  const page = await browser.newPage();
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(`${frame}: ${m.text()}`);
  });
  page.on('pageerror', (e) => errors.push(`${frame}: ${String(e)}`));
  await page.goto(`http://localhost:5173/styleframes.html?frame=${frame}`, {
    waitUntil: 'networkidle2',
  });
  await new Promise((r) => setTimeout(r, 900));
  await page.screenshot({ path: `qa/style-${frame}.png` });
  console.log(`captured qa/style-${frame}.png`);
  await page.close();
}

await browser.close();
console.log(errors.length === 0 ? 'STYLE FRAMES OK, no console errors' : errors.join('\n'));
process.exit(errors.length === 0 ? 0 : 1);
