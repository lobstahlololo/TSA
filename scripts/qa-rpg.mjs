/**
 * qa-rpg.mjs — checks the progression layer in real Chrome.
 *
 * Covers what unit tests cannot: that the dialogue panel and the character
 * sheet open, draw, take a key press, and hand control back to the level.
 * Also screenshots the town so the NPCs can be seen.
 *
 * Run: npm run dev, then node scripts/qa-rpg.mjs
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

  // --- The town ------------------------------------------------------------
  console.log('\nTHE TOWN');
  await page.evaluate(() => window.__HOLO__.scene.scene.restart({ levelId: 'level-02' }));
  await sleep(900);

  const town = await page.evaluate(() => {
    const s = window.__HOLO__.sim.state;
    return {
      npcs: (s.level.npcs ?? []).map((n) => n.name),
      objectives: (s.level.objectives ?? []).length,
      credits: s.profile.credits,
      xp: s.profile.xp,
    };
  });
  check('four townspeople exist', town.npcs.length === 4, town.npcs.join(', '));
  check('the town has objectives', town.objectives >= 3, String(town.objectives));
  check('the profile starts empty', town.credits === 0 && town.xp === 0);

  await page.screenshot({ path: `${OUT}/rpg-town.png` });

  // --- Dialogue ------------------------------------------------------------
  console.log('\nDIALOGUE');
  await page.evaluate(() => {
    const sim = window.__HOLO__.sim;
    sim.state.player.x = 700;
    sim.state.player.y = 470;
  });
  await sleep(120);
  await page.keyboard.press('KeyE');
  await sleep(400);

  const talk = await page.evaluate(() => ({
    open: window.__HOLO__.sim.state.dialogue !== null,
    name: window.__HOLO__.sim.state.dialogue?.name ?? null,
    options: window.__HOLO__.sim.state.dialogue?.options.length ?? 0,
    sceneActive: window.__HOLO__.scene.scene.isActive('DialogueScene'),
    levelPaused: window.__HOLO__.scene.scene.isPaused('LevelScene'),
  }));
  check('E opens a conversation', talk.open === true);
  check('the speaker is Mora', talk.name === 'Mora', String(talk.name));
  check('the conversation has choices', talk.options >= 2, String(talk.options));
  check('the dialogue scene is on screen', talk.sceneActive === true);
  check('the level is paused underneath', talk.levelPaused === true);
  await page.screenshot({ path: `${OUT}/rpg-dialogue.png` });

  await page.keyboard.press('Digit1');
  await sleep(250);
  const replied = await page.evaluate(() => window.__HOLO__.sim.state.dialogue?.text ?? '');
  check('choosing 1 shows a reply', replied.length > 10, replied.slice(0, 48));
  await page.screenshot({ path: `${OUT}/rpg-dialogue-reply.png` });

  await page.keyboard.press('Escape');
  await sleep(350);
  const closed = await page.evaluate(() => ({
    open: window.__HOLO__.sim.state.dialogue !== null,
    sceneActive: window.__HOLO__.scene.scene.isActive('DialogueScene'),
    levelPaused: window.__HOLO__.scene.scene.isPaused('LevelScene'),
  }));
  check('ESC closes the conversation', closed.open === false);
  check('the dialogue scene stops', closed.sceneActive === false);
  check('the level resumes', closed.levelPaused === false);

  // --- Character sheet -----------------------------------------------------
  console.log('\nCHARACTER SHEET');
  await page.evaluate(() => {
    window.__HOLO__.sim.player.xp = 300;
  });
  await page.keyboard.press('KeyC');
  await sleep(400);

  const sheet = await page.evaluate(() => ({
    active: window.__HOLO__.scene.scene.isActive('CharacterScene'),
    paused: window.__HOLO__.scene.scene.isPaused('LevelScene'),
  }));
  check('C opens the character sheet', sheet.active === true);
  check('the level pauses behind it', sheet.paused === true);
  await page.screenshot({ path: `${OUT}/rpg-character.png` });

  await page.keyboard.press('Digit1');
  await sleep(250);
  const upgraded = await page.evaluate(() => {
    const p = window.__HOLO__.sim.player;
    return { holo: p.ranks.holography, eng: p.ranks.engineering };
  });
  check('key 1 raises Holography to 2', upgraded.holo === 2, JSON.stringify(upgraded));
  check('other attributes stay at 1', upgraded.eng === 1);
  await page.screenshot({ path: `${OUT}/rpg-character-upgraded.png` });

  await page.keyboard.press('KeyC');
  await sleep(350);
  const afterSheet = await page.evaluate(() => ({
    active: window.__HOLO__.scene.scene.isActive('CharacterScene'),
    paused: window.__HOLO__.scene.scene.isPaused('LevelScene'),
    cap: window.__HOLO__.sim.recordingCapSeconds,
  }));
  check('C closes the sheet', afterSheet.active === false);
  check('the level resumes again', afterSheet.paused === false);
  check('Holography 2 changed the recording cap', afterSheet.cap === 15, `${afterSheet.cap}s`);
  await page.screenshot({ path: `${OUT}/rpg-hud.png` });

  console.log('\nCONSOLE');
  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
} finally {
  await browser.close();
}

process.exit(failures === 0 ? 0 : 1);
