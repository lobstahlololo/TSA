/**
 * qa-story.mjs — checks the narrative layer and both endings in real Chrome.
 *
 * Covers what unit tests cannot: that the title screen draws and starts a run,
 * that the ending screen draws, that the HUD shows a story line, that the clue
 * list appears on the sheet, that the restart from an ending returns to level 1
 * with a fresh character, and that pause can quit back to the title.
 *
 * Run: npm run dev, then node scripts/qa-story.mjs
 */

import { mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer-core';

const CHROME_CANDIDATES = [
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
];
const URL = 'http://localhost:5173/';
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

  // --- The front door ------------------------------------------------------
  console.log('TITLE SCREEN');
  await page.goto(URL, { waitUntil: 'domcontentloaded' });
  await page.waitForFunction(
    () => window.__HOLO_TITLE__?.scene?.scene?.isActive('TitleScene') === true,
    { timeout: 20000 },
  );
  await sleep(700);

  const titleText = await page.evaluate(() =>
    window.__HOLO_TITLE__.scene.children.list
      .filter((child) => typeof child.text === 'string' && child.text.length > 0)
      .map((child) => child.text),
  );
  check('the title screen loads before the game', titleText.some((t) => t.includes('HOLO DECK')));
  check('the title states the game\'s rule', titleText.some((t) => t.includes('A recording repeats')));
  check('the title lists the controls', titleText.some((t) => t.includes('record')));
  check('the title shows the controls for starting', titleText.some((t) => t.includes('begin')));
  await page.screenshot({ path: `${OUT}/title.png` });

  await page.keyboard.press('Enter');
  await page.waitForFunction(() => window.__HOLO__?.ready === true, { timeout: 20000 });
  await sleep(700);
  const startedFromTitle = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    title: window.__HOLO_TITLE__ === undefined,
  }));
  check('ENTER starts level 1', startedFromTitle.level === 'level-01', startedFromTitle.level);
  check('the title handle is cleared on start', startedFromTitle.title === true);

  const teleport = (x, y) =>
    page.evaluate(
      (px, py) => {
        const s = window.__HOLO__.sim.state;
        s.player.x = px;
        s.player.y = py;
      },
      x,
      y,
    );

  const giveFullKit = () =>
    page.evaluate(() => {
      const p = window.__HOLO__.sim.player;
      p.tools = ['resonance-spanner', 'lantern-core'];
      p.flags['reboot-code'] = true;
      p.flags['code-fragment-1'] = true;
      p.flags['code-fragment-2'] = true;
      p.flags['code-fragment-3'] = true;
    });

  const recordHere = async () => {
    await page.keyboard.press('KeyR');
    await sleep(900);
    await page.keyboard.press('KeyR');
    await sleep(120);
    await page.keyboard.press('KeyQ');
    await sleep(150);
  };

  // --- True ending ---------------------------------------------------------
  console.log('\nTRUE ENDING');
  await page.evaluate(() => window.__HOLO__.scene.scene.restart({ levelId: 'level-03' }));
  await sleep(900);
  await giveFullKit();

  await teleport(2740, 500);
  await sleep(150);
  await recordHere();
  await teleport(3160, 500);
  await sleep(150);
  await recordHere();

  await teleport(2960, 500);
  await sleep(600);
  const vault = await page.evaluate(() =>
    window.__HOLO__.sim.state.doors.find((d) => d.def.id === 'door133')?.open,
  );
  check('two copies and a body open the vault', vault === true);

  await teleport(3406, 308);
  await sleep(300);
  const atConsole = await page.evaluate(() => ({
    prompt: window.__HOLO__.sim.state.prompt,
    cap: window.__HOLO__.sim.state.recordingCapTicks,
  }));
  check('the reboot console is in reach', atConsole.prompt?.id === 'reb133', String(atConsole.prompt?.id));
  check('the reboot is not blocked with the full kit', atConsole.prompt?.blocked === undefined);

  await page.keyboard.press('KeyE');
  await sleep(500);
  const started = await page.evaluate(() => window.__HOLO__.sim.state.rebooted);
  check('E starts the reboot', started === true);
  await sleep(4400);

  const preserved = await page.evaluate(() => ({
    ending: window.__HOLO__.sim.state.ending,
    sceneActive: window.__HOLO__.scene.scene.isActive('EndingScene'),
    levelPaused: window.__HOLO__.scene.scene.isPaused('LevelScene'),
    carried: window.__HOLO__.sim.player.flags['crew-carried'] === true,
  }));
  check('the true ending fires', preserved.ending === 'preserve', String(preserved.ending));
  check('the ending screen is on top', preserved.sceneActive === true);
  check('the level is paused under it', preserved.levelPaused === true);
  check('the crew is carried out', preserved.carried === true);
  await page.screenshot({ path: `${OUT}/ending-preserve.png` });

  const endingText = await page.evaluate(() => {
    const scene = window.__HOLO__.scene.scene.get('EndingScene');
    return scene.children.list
      .filter((child) => typeof child.text === 'string' && child.text.length > 0)
      .map((child) => child.text);
  });
  check(
    'the ending screen shows its title',
    endingText.some((t) => t.includes('THE LANTERN')),
    endingText[1] ?? '',
  );

  // --- Restart from an ending ---------------------------------------------
  console.log('\nRESTART');
  await page.keyboard.press('KeyR');
  await sleep(1200);
  const fresh = await page.evaluate(() => ({
    level: window.__HOLO__.sim.state.level.id,
    xp: window.__HOLO__.sim.player.xp,
    tools: window.__HOLO__.sim.player.tools.length,
    ending: window.__HOLO__.sim.state.ending,
  }));
  check('R starts a new run at level 1', fresh.level === 'level-01', fresh.level);
  check('the new run starts with nothing', fresh.xp === 0 && fresh.tools === 0);
  check('the ending is cleared', fresh.ending === null);

  // --- Bad ending ----------------------------------------------------------
  console.log('\nBAD ENDING');
  await page.evaluate(() => window.__HOLO__.scene.scene.restart({ levelId: 'level-03' }));
  await sleep(900);
  await teleport(3700, 308);
  await sleep(300);

  const meter = await page.evaluate(() => window.__HOLO__.sim.state.prompt?.id);
  check('the energy redirect is in reach', meter === 'reb134', String(meter));

  await page.keyboard.press('KeyE');
  await sleep(300);
  const armed = await page.evaluate(() => ({
    ending: window.__HOLO__.sim.state.ending,
    armed: window.__HOLO__.sim.state.machines.find((m) => m.def.id === 'reb134')?.armed,
    label: window.__HOLO__.sim.state.prompt?.label,
  }));
  check('one press only arms it', armed.ending === null && armed.armed === true);
  check('the prompt asks for a second press', String(armed.label).includes('second press'), String(armed.label));

  await page.keyboard.press('KeyE');
  await sleep(600);
  const escaped = await page.evaluate(() => ({
    ending: window.__HOLO__.sim.state.ending,
    sceneActive: window.__HOLO__.scene.scene.isActive('EndingScene'),
    dark: window.__HOLO__.sim.player.flags['lattice-deactivated'] === true,
    crew: window.__HOLO__.sim.player.flags['crew-carried'],
  }));
  check('the second press ends the story', escaped.ending === 'escape', String(escaped.ending));
  check('the ending screen is on top', escaped.sceneActive === true);
  check('the store is deactivated', escaped.dark === true);
  check('the crew is not carried out', escaped.crew === undefined);
  await page.screenshot({ path: `${OUT}/ending-escape.png` });

  // --- Story in level 1 ----------------------------------------------------
  console.log('\nSTORY IN THE CRASH SITE');
  await page.keyboard.press('KeyR');
  await sleep(1200);

  await teleport(2680, 240);
  await sleep(250);
  await page.keyboard.press('KeyE');
  await sleep(450);
  const talk = await page.evaluate(() => ({
    name: window.__HOLO__.sim.state.dialogue?.name,
    options: window.__HOLO__.sim.state.dialogue?.options.length ?? 0,
  }));
  check('the crew recording can be spoken to', talk.name === 'Sol', String(talk.name));
  check('the recording has choices', talk.options >= 2, String(talk.options));

  await page.keyboard.press('Digit1');
  await sleep(250);
  const clue = await page.evaluate(() => window.__HOLO__.sim.player.flags['clue:sol-loop'] === true);
  check('listening records a clue', clue === true);
  await page.keyboard.press('Escape');
  await sleep(350);

  await page.keyboard.press('KeyC');
  await sleep(450);
  const sheet = await page.evaluate(() => {
    const scene = window.__HOLO__.scene.scene.get('CharacterScene');
    const texts = scene.children.list
      .filter((child) => typeof child.text === 'string' && child.text.length > 0)
      .map((child) => child.text);
    return {
      active: window.__HOLO__.scene.scene.isActive('CharacterScene'),
      clueLine: texts.find((t) => t.startsWith('CLUES')) ?? '',
      codeLine: texts.find((t) => t.startsWith('TOOLS')) ?? '',
    };
  });
  check('the sheet opens', sheet.active === true);
  check('the clue is listed', sheet.clueLine.includes("Sol's loop"), sheet.clueLine.replace(/\n/g, ' | '));
  check('the code count is shown', sheet.codeLine.includes('CODE'), sheet.codeLine.replace(/\n/g, ' | '));
  await page.screenshot({ path: `${OUT}/story-clues.png` });
  await page.keyboard.press('KeyC');
  await sleep(350);

  // --- Story beat in the HUD ----------------------------------------------
  await teleport(2770, 530);
  await sleep(250);
  await page.keyboard.press('KeyR');
  await sleep(800);
  await page.keyboard.press('KeyR');
  await sleep(150);
  await page.keyboard.press('KeyQ');
  await sleep(700);

  const beat = await page.evaluate(() => ({
    speaker: window.__HOLO__.sim.state.subtitle?.speaker,
    text: window.__HOLO__.sim.state.subtitle?.text ?? '',
    shown: window.__HOLO__.sim.state.beatsShown,
  }));
  check('crossing the signature plate plays a story beat', beat.speaker === 'SOL', String(beat.speaker));
  check('the beat has a line', beat.text.length > 10, beat.text.slice(0, 40));
  check('the beat is recorded as played', beat.shown.includes('b113'));
  await page.screenshot({ path: `${OUT}/story-subtitle.png` });

  // --- Back out to the front door ------------------------------------------
  console.log('\nQUIT TO TITLE');
  await page.keyboard.press('Escape');
  await sleep(350);
  await page.keyboard.press('KeyQ');
  await sleep(1100);
  const quit = await page.evaluate(() => ({
    title: window.__HOLO_TITLE__?.scene?.scene?.isActive('TitleScene') === true,
    level: window.__HOLO__.scene.scene.isActive('LevelScene'),
  }));
  check('pause can quit to the title screen', quit.title === true);
  check('the level stops behind the title', quit.level === false);

  console.log('\nCONSOLE');
  check('no uncaught page errors', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('no console errors', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

  console.log(`\n${failures === 0 ? 'ALL CHECKS PASSED' : `${failures} CHECK(S) FAILED`}`);
} finally {
  await browser.close();
}

process.exit(failures === 0 ? 0 : 1);
