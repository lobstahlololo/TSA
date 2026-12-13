/**
 * qa-levels.mjs — loads each level in real Chrome and screenshots it.
 *
 * Purpose: levels 2 and 3 have no full playthrough script yet, but they must at
 * least load, run, and render without errors. This is a QA tool, not a build
 * step.
 *
 * Run: npm run dev, then node scripts/qa-levels.mjs
 */

import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
];
const URL = 'http://localhost:5173/?play=1';
const OUT = 'qa';

const chromePath = CHROME_CANDIDATES.find((p) => existsSync(p));
if (!chromePath) {
  console.error('Chrome was not found. Add its path to CHROME_CANDIDATES.');
  process.exit(2);
}

const consoleErrors = [];
const pageErrors = [];
let failures = 0;

function check(label, condition, detail = '') {
  if (condition) console.log(`  PASS  ${label}${detail ? ` — ${detail}` : ''}`);
  else {
    failures++;
    console.error(`  FAIL  ${label}${detail ? ` — ${detail}` : ''}`);
  }
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const browser = await puppeteer.launch({
  executablePath: chromePath,
  headless: 'new',
  args: ['--window-size=1300,820', '--force-device-scale-factor=1'],
  defaultViewport: { width: 1280, height: 800 },
});

const EXPECTED = [
  { id: 'level-01', number: 1, cap: 1, file: 'level-01' },
  { id: 'level-02', number: 2, cap: 2, file: 'level-02' },
  { id: 'level-03', number: 3, cap: 2, file: 'level-03' },
];

try {
  await mkdir(OUT, { recursive: true });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => window.__HOLO__?.ready === true, { timeout: 20000 });
  await sleep(600);

  for (const level of EXPECTED) {
    console.log(`\n${level.id.toUpperCase()}`);
    await page.evaluate((id) => window.__HOLO__.scene.scene.restart({ levelId: id }), level.id);
    await sleep(900);

    const state = await page.evaluate(() => {
      const s = window.__HOLO__.sim.state;
      const scene = window.__HOLO__.scene;
      return {
        id: s.level.id,
        number: s.level.number ?? null,
        cap: s.hologramCap,
        tick: s.tick,
        rooms: s.level.rooms.length,
        player: { x: s.player.x, y: s.player.y },
        camera: {
          scrollX: scene.cameras.main.scrollX,
          scrollY: scene.cameras.main.scrollY,
          width: scene.cameras.main.width,
        },
      };
    });

    check(`${level.id} is loaded`, state.id === level.id, state.id);
    check('the level number is set', state.number === level.number, String(state.number));
    check('the camera slot count matches the design', state.cap === level.cap, `cap ${state.cap}`);
    check('the sim is running', state.tick > 5, `tick ${state.tick}`);
    check('the player spawned inside the level', state.player.x > 0 && state.player.x < 200);
    check('the camera is inside the world', state.camera.scrollX >= 0 && state.camera.width === 1280);

    await page.screenshot({ path: `${OUT}/level-${level.number}.png` });
  }

  console.log('\nCONSOLE');
  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
} finally {
  await browser.close();
}

process.exit(failures === 0 ? 0 : 1);
