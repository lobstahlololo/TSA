/**
 * qa-save.mjs — checks the save system in real Chrome with real storage.
 *
 * Covers what the unit tests cannot: that a save reaches `localStorage`, that a
 * page reload offers continue, that the profile and room come back, that a new
 * run clears the file, and that an ending clears it too.
 *
 * Run: npm run dev, then node scripts/qa-save.mjs
 */

import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
];
const URL = 'http://localhost:5173/';
const SAVE_KEY = 'holo-deck-save';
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

/** Waits for the title screen and returns its text. */
async function titleText(page) {
  await page.waitForFunction(
    () => window.__HOLO_TITLE__?.scene?.scene?.isActive('TitleScene') === true,
    { timeout: 20000 },
  );
  await sleep(600);
  return page.evaluate(() =>
    window.__HOLO_TITLE__.scene.children.list
      .filter((child) => typeof child.text === 'string' && child.text.length > 0)
      .map((child) => child.text),
  );
}

async function startFromTitle(page) {
  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__HOLO__?.ready === true, { timeout: 20000 });
  await sleep(700);
}

try {
  await mkdir(OUT, { recursive: true });
  const page = await browser.newPage();
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(String(err)));

  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.evaluate((key) => localStorage.removeItem(key), SAVE_KEY);
  await page.reload({ waitUntil: 'domcontentloaded' });

  console.log('\nA FIRST RUN');
  const first = await titleText(page);
  check('a first run offers no continue', !first.some((t) => t.startsWith('continue')), first.join(' | '));
  await startFromTitle(page);

  // Earn something the save must carry, then walk into another room.
  await page.evaluate(() => {
    const s = window.__HOLO__.sim.state;
    s.profile.xp = 300;
    s.profile.credits = 45;
    s.profile.tools = ['lantern-core'];
    s.profile.flags['clue:sol-loop'] = true;
    const rooms = s.level.rooms;
    const room = rooms[1] ?? rooms[0];
    s.player.x = room.rect.x + 120;
    s.player.y = room.rect.y + room.rect.h / 2;
  });
  await sleep(800);

  const stored = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  check('entering a room writes a save', stored !== null);
  let parsed = stored ? JSON.parse(stored) : null;
  check('the save names the deck and the room', parsed?.levelId === 'level-01' && Boolean(parsed?.roomId), `${parsed?.levelId} / ${parsed?.roomId}`);
  check('the save holds the character', parsed?.profile?.xp === 300 && parsed?.profile?.credits === 45);
  check('the save holds the tool and the clue', parsed?.profile?.tools?.includes('lantern-core') && parsed?.profile?.flags?.['clue:sol-loop'] === true);
  check('the save has a version and a time', parsed?.version === 1 && typeof parsed?.savedAt === 'string');
  await page.screenshot({ path: `${OUT}/save-hud.png` });

  console.log('\nRELOAD AND CONTINUE');
  await page.reload({ waitUntil: 'domcontentloaded' });
  const second = await titleText(page);
  check('the title offers continue after a reload', second.some((t) => t.startsWith('continue')), second.find((t) => t.startsWith('continue')) ?? '');
  check(
    'the title names the deck',
    second.some((t) => t.toLowerCase().includes('level 1')),
    second.find((t) => t.startsWith('continue')) ?? '',
  );
  check('the title offers a new run', second.some((t) => t.includes('[N]')), second.find((t) => t.includes('[N]')) ?? '');
  await page.screenshot({ path: `${OUT}/save-title.png` });

  await startFromTitle(page);
  const resumed = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    xp: window.__HOLO__.sim.player.xp,
    credits: window.__HOLO__.sim.player.credits,
    tools: window.__HOLO__.sim.player.tools,
    clue: window.__HOLO__.sim.player.flags['clue:sol-loop'] === true,
  }));
  check('continue loads the saved deck', resumed.level === 'level-01', resumed.level);
  check('continue restores the character', resumed.xp === 300 && resumed.credits === 45, `${resumed.xp} xp`);
  check('continue restores tools and clues', resumed.tools.includes('lantern-core') && resumed.clue === true);

  console.log('\nRESUME IN ANOTHER DECK');
  await page.evaluate(() => window.__HOLO__.scene.scene.restart({ levelId: 'level-02' }));
  await sleep(1100);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const third = await titleText(page);
  check(
    'the title names level 3',
    third.some((t) => t.toLowerCase().includes('level 3')),
    third.find((t) => t.startsWith('continue')) ?? '',
  );
  await startFromTitle(page);
  const town = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    slots: window.__HOLO__.sim.state.hologramCap,
    xp: window.__HOLO__.sim.player.xp,
  }));
  check('continue loads the town with its slot count', town.level === 'level-02' && town.slots === 2, `cap ${town.slots}`);
  check('the character crosses decks', town.xp === 300, `${town.xp} xp`);

  console.log('\nNEW RUN');
  // The real route: pause, quit to the title, keep the save, then start over.
  await page.keyboard.press('Escape');
  await sleep(400);
  await page.keyboard.press('KeyQ');
  const fourth = await titleText(page);
  check('quitting to the title keeps the save', fourth.some((t) => t.startsWith('continue')));
  await page.keyboard.press('KeyN');
  await page.waitForFunction(() => window.__HOLO__?.ready === true, { timeout: 20000 });
  await sleep(700);
  const fresh = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    xp: window.__HOLO__.sim.player.xp,
  }));
  check('a new run starts level 1 from nothing', fresh.level === 'level-01' && fresh.xp === 0, `${fresh.level} / ${fresh.xp} xp`);
  const afterNew = await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY);
  parsed = afterNew ? JSON.parse(afterNew) : null;
  check('a new run replaces the old save', parsed?.profile?.xp === 0, `${parsed?.profile?.xp}`);

  console.log('\nAN ENDING CLEARS THE SAVE');
  await page.evaluate(() => window.__HOLO__.scene.scene.restart({ levelId: 'level-03' }));
  await sleep(1000);
  await page.evaluate(() => {
    const s = window.__HOLO__.sim.state;
    s.player.x = 3700;
    s.player.y = 308;
  });
  await sleep(400);
  await page.keyboard.press('KeyE');
  await sleep(400);
  await page.keyboard.press('KeyE');
  await sleep(800);
  const ended = await page.evaluate(() => ({
    ending: window.__HOLO__.sim.state.ending,
    save: localStorage.getItem('holo-deck-save'),
    screen: window.__HOLO__.scene.scene.isActive('EndingScene'),
  }));
  check('the bad ending fires', ended.ending === 'escape', String(ended.ending));
  check('the ending screen is on top', ended.screen === true);
  check('an ending clears the save', ended.save === null);

  await page.reload({ waitUntil: 'domcontentloaded' });
  const fifth = await titleText(page);
  check('after an ending the title starts a first run', !fifth.some((t) => t.startsWith('continue')));

  console.log('\nDAMAGED SAVE');
  await page.evaluate((key) => localStorage.setItem(key, '{ broken'), SAVE_KEY);
  await page.reload({ waitUntil: 'domcontentloaded' });
  const sixth = await titleText(page);
  check('a damaged save is refused with a reason', sixth.some((t) => t.includes('damaged')), sixth.find((t) => t.includes('damaged')) ?? '');
  check('a damaged save is cleared', (await page.evaluate((key) => localStorage.getItem(key), SAVE_KEY)) === null);
  await startFromTitle(page);
  const afterDamage = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    xp: window.__HOLO__.sim.player.xp,
  }));
  check('the game still starts after a damaged save', afterDamage.level === 'level-01' && afterDamage.xp === 0);

  console.log('\nCONSOLE');
  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
} finally {
  await browser.close();
}

process.exit(failures === 0 ? 0 : 1);
