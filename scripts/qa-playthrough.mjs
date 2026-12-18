/**
 * qa-playthrough.mjs — automated playthrough in real Chrome.
 *
 * Purpose: prove the four Crash Site puzzles are solvable through actual
 * gameplay with real key events and real rendering, and that clearing the level
 * loads the next one. Captures screenshots for the team.
 * This is a QA tool. It is not part of the game build.
 *
 * Run: npm run dev, then node scripts/qa-playthrough.mjs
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
  await sleep(800);

  const read = () =>
    page.evaluate(() => {
      const s = window.__HOLO__.sim.state;
      const scene = window.__HOLO__.scene;
      return {
        levelId: s.level.id,
        levelNumber: s.level.number ?? null,
        room: scene.currentRoomId,
        player: { x: s.player.x, y: s.player.y, w: s.player.w, h: s.player.h },
        doors: Object.fromEntries(s.doors.map((d) => [d.def.id, d.open])),
        stages: Object.fromEntries(s.machines.map((m) => [m.def.id, m.stage])),
        plates: Object.fromEntries(s.plates.map((p) => [p.def.id, p.pressedBy])),
        recording: s.buffer !== null,
        holograms: s.holograms.length,
        hologramCap: s.hologramCap,
        recordingFrames: s.lastRecording ? s.lastRecording.frames.length : 0,
        completed: s.completed,
        tick: s.tick,
        scenes: scene.scene.manager.getScenes(true).map((x) => x.scene.key),
      };
    });

  const center = async () => {
    const s = await read();
    return { x: s.player.x + s.player.w / 2, y: s.player.y + s.player.h / 2 };
  };

  const held = new Set();
  const releaseAll = async () => {
    for (const key of held) await page.keyboard.up(key);
    held.clear();
  };
  const hold = async (key) => {
    if (!held.has(key)) {
      await page.keyboard.down(key);
      held.add(key);
    }
  };
  const unhold = async (key) => {
    if (held.has(key)) {
      await page.keyboard.up(key);
      held.delete(key);
    }
  };

  /** Steers with real key holds, like a player would. */
  async function walkTo(tx, ty, timeoutMs = 15000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const p = await center();
      const dx = tx - p.x;
      const dy = ty - p.y;
      if (Math.abs(dx) <= 7 && Math.abs(dy) <= 7) break;
      if (dx > 7) await hold('d');
      else await unhold('d');
      if (dx < -7) await hold('a');
      else await unhold('a');
      if (dy > 7) await hold('s');
      else await unhold('s');
      if (dy < -7) await hold('w');
      else await unhold('w');
      await sleep(35);
    }
    await releaseAll();
    return center();
  }

  /** Waits until the state matches. Returns the state, or null on timeout. */
  async function waitFor(predicate, timeoutMs = 12000) {
    const start = Date.now();
    while (Date.now() - start < timeoutMs) {
      const state = await read();
      if (predicate(state)) return state;
      await sleep(45);
    }
    return null;
  }

  async function pressAndExpect(key, label, predicate, timeoutMs = 4000) {
    await page.keyboard.press(key);
    const state = await waitFor(predicate, timeoutMs);
    check(label, state !== null);
    return state;
  }

  /** Records standing still, stops, and deploys the copy. */
  async function recordAndDeploy(label, ms = 700) {
    await pressAndExpect('r', `${label}: R starts a recording`, (s) => s.recording === true);
    await sleep(ms);
    await pressAndExpect('r', `${label}: R stops and stores the recording`, (s) => !s.recording);
    await pressAndExpect('q', `${label}: Q deploys the copy`, (s) => s.holograms >= 1);
  }


  // ---------------------------------------------------------------- boot
  console.log('\nBOOT');
  const boot = await read();
  check('game booted and the sim is running', boot.tick > 20, `tick ${boot.tick}`);
  check('level 1 is loaded', boot.levelId === 'level-01' && boot.levelNumber === 1, boot.levelId);
  check('player spawned in room 1', boot.player.x < 200, `x=${boot.player.x.toFixed(1)}`);
  check('one camera slot in level 1', boot.hologramCap === 1, `cap ${boot.hologramCap}`);
  check('the hatch starts shut', boot.doors.door111 === false);
  await page.screenshot({ path: `${OUT}/01-boot.png` });

  // ------------------------------------------- p111 lever and hatch
  console.log('\nPUZZLE 1.1 — Wake Deck');
  await walkTo(936, 436);
  await pressAndExpect('e', 'E pulls the hatch lever', (s) => s.doors.door111 === true);
  await page.screenshot({ path: `${OUT}/02-hatch-open.png` });
  await walkTo(1340, 380, 20000);
  const room2 = await read();
  check('player entered Camera Bay', room2.player.x > 1284, `x=${room2.player.x.toFixed(1)}`);

  // ------------------------------------------- p112 plate held by a copy
  console.log('\nPUZZLE 1.2 — Camera Bay');
  await walkTo(1970, 535);
  const onPlate = await read();
  check('the player is on the floor plate', onPlate.plates.plate112 !== null, String(onPlate.plates.plate112));
  check('the plate opens the bulkhead for the player', onPlate.doors.door112 === true);
  await recordAndDeploy('plate copy', 900);
  await walkTo(2620, 380, 20000);
  const hall = await read();
  check('the copy held the bulkhead and the player crossed', hall.player.x > 2564, `x=${hall.player.x.toFixed(1)}`);
  await page.screenshot({ path: `${OUT}/03-signature-hall.png` });

  // ------------------------------------------- p113 hologram-only plate
  console.log('\nPUZZLE 1.3 — Signature Hall');
  await walkTo(2770, 535);
  const bodyOnPlate = await read();
  check('the signature plate ignores the player body', bodyOnPlate.doors.door113 === false);
  await recordAndDeploy('signature copy', 900);
  const sigDoor = await waitFor((s) => s.doors.door113 === true, 6000);
  check('the copy opens the signature door', sigDoor !== null);
  if (sigDoor) await page.screenshot({ path: `${OUT}/04-signature-door.png` });
  await walkTo(3900, 380, 20000);
  const twin = await read();
  check('player entered Twin Lock', twin.player.x > 3844, `x=${twin.player.x.toFixed(1)}`);

  // ------------------------------------------- p114 twin lock
  console.log('\nPUZZLE 1.4 — Twin Lock');
  await walkTo(4560, 530, 15000);
  await recordAndDeploy('scanner copy', 900);
  const scanOnly = await read();
  check('the scanner alone leaves the twin lock shut', scanOnly.doors.door114 === false);
  await walkTo(4010, 530, 15000);
  const twinOpen = await waitFor((s) => s.doors.door114 === true, 6000);
  check('scanner copy and body on the plate open the twin lock', twinOpen !== null);
  if (twinOpen) await page.screenshot({ path: `${OUT}/05-twin-lock.png` });

  // ------------------------------------------- exit and level chaining
  console.log('\nEXIT AND LEVEL CHANGE');
  await walkTo(4990, 360, 20000);
  const cleared = await waitFor((s) => s.completed === true, 6000);
  check('the exit clears the crash site', cleared !== null);
  const next = await waitFor((s) => s.levelId === 'relay-ridge', 12000);
  check('the next level loads without input', next !== null, next ? next.levelId : 'still on level 1');
  if (next) {
    check('Relay Ridge keeps the one-slot camera', next.hologramCap === 1, `cap ${next.hologramCap}`);
    check('Relay Ridge starts with no copies', next.holograms === 0);
    await page.screenshot({ path: `${OUT}/06-relay-ridge.png` });
  }

  // ------------------------------------------------- pause and reset
  console.log('\nPAUSE AND RESET');
  await pressAndExpect('Escape', 'Escape opens the pause menu', (s) => s.scenes.includes('PauseScene'), 3000);
  await page.screenshot({ path: `${OUT}/07-paused.png` });
  const pausedTick = (await read()).tick;
  await sleep(700);
  check('the simulation stops while paused', (await read()).tick === pausedTick, `tick ${pausedTick}`);

  await pressAndExpect('Escape', 'Escape resumes the game', (s) => !s.scenes.includes('PauseScene'), 3000);
  const resumed = await waitFor((s) => s.tick > pausedTick, 3000);
  check('the simulation runs again after resume', resumed !== null);

  await walkTo(600, 500, 15000);
  await recordAndDeploy('reset test', 500);
  await pressAndExpect('t', 'T clears the floor', (s) => s.holograms === 0, 4000);
  const afterReset = await read();
  check('reset leaves the level name intact', afterReset.levelId === 'relay-ridge');
  check('reset keeps the stored recording', afterReset.recordingFrames > 0, `${afterReset.recordingFrames} frames`);
  await page.screenshot({ path: `${OUT}/08-after-reset.png` });

  // ---------------------------------------------------------------- console
  console.log('\nCONSOLE');
  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
} finally {
  await browser.close();
}

process.exit(failures === 0 ? 0 : 1);
