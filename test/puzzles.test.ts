/**
 * Solvability tests for the sixteen designed puzzles (PUZZLE_DESIGN.md).
 *
 * Every test drives the Sim with the same input frames the scene produces.
 * A positive test replays one intended solution. A negative test shows the
 * puzzle cannot be solved by the obvious shortcut: no recording, one body in
 * two places, or the wrong order.
 */

import { describe, expect, it } from 'vitest';
import { createProfile } from '../src/core/profile';
import { Sim } from '../src/core/sim';
import { FERRY_DOCK } from '../src/data/levels/ferry-dock';
import { LEVEL_01 } from '../src/data/levels/level-01';
import { LEVEL_02 } from '../src/data/levels/level-02';
import { LEVEL_03 } from '../src/data/levels/level-03';
import { RELAY_RIDGE } from '../src/data/levels/relay-ridge';
import { doorById, playerCenter, stepWith, walkTo } from './helpers';

/** Press E once (edge), then let go. */
function tap(sim: Sim): void {
  stepWith(sim, { interactDown: true, interactHeld: true });
  stepWith(sim, {});
}

/** Hold a device for `ticks` while recording. The release is never recorded. */
function recordHold(sim: Sim, ticks: number): void {
  sim.startRecording();
  stepWith(sim, { interactDown: true, interactHeld: true });
  for (let i = 0; i < ticks; i++) stepWith(sim, { interactHeld: true });
  sim.stopRecording();
  stepWith(sim, {});
}

/** Record standing still for `ticks`, then deploy the copy. */
function recordStandAndDeploy(sim: Sim, ticks = 40): void {
  sim.startRecording();
  for (let i = 0; i < ticks; i++) stepWith(sim);
  sim.stopRecording();
  expect(sim.deployHologram()).toBe(true);
  for (let i = 0; i < 3; i++) stepWith(sim);
}

function idle(sim: Sim, ticks: number): void {
  for (let i = 0; i < ticks; i++) stepWith(sim);
}

describe('level 1 — The Crash Site', () => {
  it('p111 Wave Deck: the lever latches the hatch and you walk out', () => {
    const sim = new Sim(LEVEL_01);
    expect(walkTo(sim, 936, 436)).toBe(true);
    expect(doorById(sim, 'door111').open).toBe(false);
    tap(sim);
    expect(doorById(sim, 'door111').open).toBe(true);

    expect(walkTo(sim, 1340, 380, 600)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(1284);
  });

  it('p111: the hatch stays shut until the lever is pressed', () => {
    const sim = new Sim(LEVEL_01);
    walkTo(sim, 1340, 380, 400);
    expect(playerCenter(sim).x).toBeLessThan(1240);
    expect(doorById(sim, 'door111').open).toBe(false);
  });

  it('p112 Camera Bay: a copy holds the plate, the door stays open', () => {
    const sim = new Sim(LEVEL_01, 'room-112');
    expect(walkTo(sim, 1970, 535)).toBe(true);
    expect(doorById(sim, 'door112').open).toBe(true); // a body on the plate opens it
    recordStandAndDeploy(sim);
    expect(doorById(sim, 'door112').open).toBe(true);

    expect(walkTo(sim, 2620, 380, 900)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(2564);
  });

  it('p112: you cannot be on the plate and through the door at once', () => {
    const sim = new Sim(LEVEL_01, 'room-112');
    walkTo(sim, 2620, 380, 500);
    expect(doorById(sim, 'door112').open).toBe(false);
    expect(playerCenter(sim).x).toBeLessThan(2530);
  });

  it('p113 Signature Hall needs a hologram, not a body', () => {
    const sim = new Sim(LEVEL_01, 'room-113');
    expect(walkTo(sim, 2770, 535)).toBe(true);
    idle(sim, 10);
    expect(doorById(sim, 'door113').open).toBe(false);

    recordStandAndDeploy(sim, 60);
    expect(doorById(sim, 'door113').open).toBe(true);

    expect(walkTo(sim, 3900, 380, 900)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(3844);
  });

  it('p113: the copy keeps the door open after you walk away', () => {
    const sim = new Sim(LEVEL_01, 'room-113');
    expect(walkTo(sim, 2770, 535, 600)).toBe(true);
    recordStandAndDeploy(sim, 60);
    expect(walkTo(sim, 2680, 380, 600)).toBe(true);
    idle(sim, 10);
    expect(doorById(sim, 'door113').open).toBe(true);
  });

  it('p114 Twin Lock: copy on the scanner, body on the plate, then the exit', () => {
    const sim = new Sim(LEVEL_01, 'room-114');
    expect(walkTo(sim, 4560, 530, 900)).toBe(true);
    recordStandAndDeploy(sim, 60);

    // Only the scanner is pressed, so the twin gate is still shut.
    expect(doorById(sim, 'door114').open).toBe(false);

    expect(walkTo(sim, 4010, 530, 900)).toBe(true);
    idle(sim, 10);
    expect(doorById(sim, 'door114').open).toBe(true);

    expect(walkTo(sim, 4990, 360, 600)).toBe(true);
    expect(sim.state.completed).toBe(true);
  });

  it('p114: the scanner alone is not enough', () => {
    const sim = new Sim(LEVEL_01, 'room-114');
    expect(walkTo(sim, 4560, 530, 900)).toBe(true);
    recordStandAndDeploy(sim, 60);
    idle(sim, 20);
    expect(doorById(sim, 'door114').open).toBe(false);
  });
});

describe('deck 2 — The Relay Ridge', () => {
  it('p211 Aerial Deck: a recorded hold lifts the ridge hatch', () => {
    const sim = new Sim(RELAY_RIDGE);
    expect(walkTo(sim, 400, 436)).toBe(true);
    recordHold(sim, 60);
    expect(sim.deployHologram()).toBe(true);
    idle(sim, 5);
    expect(doorById(sim, 'doorrr1').open).toBe(true);

    expect(walkTo(sim, 1340, 380, 900)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(1284);
  });

  it('p211: a tap on the winch does not keep the hatch open', () => {
    const sim = new Sim(RELAY_RIDGE);
    expect(walkTo(sim, 400, 436)).toBe(true);
    stepWith(sim, { interactDown: true, interactHeld: true });
    stepWith(sim, {});
    expect(doorById(sim, 'doorrr1').open).toBe(false);
  });

  it('p212 Mast Deck: the ghost strikes the relay while you hold the feed mast', () => {
    const sim = new Sim(RELAY_RIDGE, 'room-rr2');
    expect(walkTo(sim, 2176, 436, 900)).toBe(true);
    sim.startRecording();
    tap(sim);
    idle(sim, 80);
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 1460, 436, 1200)).toBe(true);
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 90; i++) stepWith(sim, { interactHeld: true });
    expect(doorById(sim, 'doorrr2').open).toBe(true);
  });

  it('p212: the striker and the mast do not overlap when you do both yourself', () => {
    const sim = new Sim(RELAY_RIDGE, 'room-rr2');
    expect(walkTo(sim, 2176, 436, 900)).toBe(true);
    tap(sim);
    expect(walkTo(sim, 1460, 436, 900)).toBe(true);
    stepWith(sim, { interactDown: true, interactHeld: true });
    for (let i = 0; i < 30; i++) stepWith(sim, { interactHeld: true });
    expect(doorById(sim, 'doorrr2').open).toBe(false);
  });

  it('p213 Relay Room: key A, a recorded body on the pad, then key B', () => {
    const sim = new Sim(RELAY_RIDGE, 'room-rr3');
    expect(walkTo(sim, 2716, 436, 900)).toBe(true);
    sim.startRecording();
    tap(sim);
    expect(walkTo(sim, 2970, 540, 600)).toBe(true);
    idle(sim, 90);
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 3296, 436, 1200)).toBe(true);
    let pressed = false;
    for (let i = 0; i < 400 && !pressed; i++) {
      if (sim.state.signals.pad_rd3 === true) {
        tap(sim);
        pressed = true;
        break;
      }
      stepWith(sim);
    }
    expect(pressed).toBe(true);
    expect(doorById(sim, 'doorrr3').open).toBe(true);

    expect(walkTo(sim, 3680, 360, 900)).toBe(true);
    expect(sim.state.completed).toBe(true);
  });

  it('p213: key B after key A, with no body on the pad, opens nothing', () => {
    const sim = new Sim(RELAY_RIDGE, 'room-rr3');
    expect(walkTo(sim, 2716, 436, 900)).toBe(true);
    tap(sim);
    expect(walkTo(sim, 3296, 436, 900)).toBe(true);
    tap(sim);
    // Walk to the pad afterwards: the pulse has expired by the time you stand on it.
    expect(walkTo(sim, 2970, 540, 900)).toBe(true);
    idle(sim, 20);
    expect(doorById(sim, 'doorrr3').open).toBe(false);
  });
});

describe('level 2 — The Alien Town', () => {
  it('p121 Lamplighter Lane: the ghost presses, you cross the timed gate', () => {
    const sim = new Sim(LEVEL_02);
    expect(walkTo(sim, 416, 436)).toBe(true);
    sim.startRecording();
    tap(sim);
    idle(sim, 200); // long enough that the light is off part of each loop
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 1340, 380, 600)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(1284);
  });

  it('p121: pressing it yourself cannot reach the gate in time', () => {
    const sim = new Sim(LEVEL_02);
    expect(walkTo(sim, 416, 436)).toBe(true);
    tap(sim);
    walkTo(sim, 1340, 380, 400);
    expect(playerCenter(sim).x).toBeLessThan(1240);
    expect(doorById(sim, 'door121').open).toBe(false);
  });

  it('p122 Glass Hall: two copies, two glass plates', () => {
    const sim = new Sim(LEVEL_02, 'room-122');
    expect(walkTo(sim, 1465, 535)).toBe(true);
    recordStandAndDeploy(sim, 40);
    expect(doorById(sim, 'door122').open).toBe(false); // one signature is not two

    expect(walkTo(sim, 2265, 535, 600)).toBe(true);
    recordStandAndDeploy(sim, 40);
    idle(sim, 5);
    expect(doorById(sim, 'door122').open).toBe(true);

    expect(walkTo(sim, 2620, 380, 600)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(2564);
  });

  it('p122: your own body does not count as a signature', () => {
    const sim = new Sim(LEVEL_02, 'room-122');
    walkTo(sim, 1465, 535);
    walkTo(sim, 2265, 535);
    idle(sim, 10);
    expect(doorById(sim, 'door122').open).toBe(false);
  });

  it('p123 Archive: A then B then C opens it, and C early does not', () => {
    const sim = new Sim(LEVEL_02, 'room-123');

    // Wrong order first: C before anything else.
    expect(walkTo(sim, 3336, 436, 600)).toBe(true);
    tap(sim);

    // Record B, so the copy presses it on every loop.
    expect(walkTo(sim, 3036, 436, 600)).toBe(true);
    recordHold(sim, 30);
    expect(sim.deployHologram()).toBe(true);

    // A now, which arms the chain.
    expect(walkTo(sim, 2736, 436, 600)).toBe(true);
    tap(sim);
    idle(sim, 20);
    expect(doorById(sim, 'door123').open).toBe(false);

    // Pressing C again, after B, finishes it.
    expect(walkTo(sim, 3336, 436, 600)).toBe(true);
    tap(sim);
    idle(sim, 10);
    expect(doorById(sim, 'door123').open).toBe(true);

    expect(walkTo(sim, 3680, 360, 900)).toBe(true);
    expect(sim.state.completed).toBe(true);
  });
});

describe('deck 4 — The Ferry Dock', () => {
  it('p411 Crossing Gate: two recorded memories and one hand on the release', () => {
    const sim = new Sim(FERRY_DOCK);
    expect(walkTo(sim, 325, 540, 900)).toBe(true);
    recordStandAndDeploy(sim, 40);
    expect(walkTo(sim, 925, 540, 1200)).toBe(true);
    recordStandAndDeploy(sim, 40);
    idle(sim, 5);
    expect(doorById(sim, 'doorfd1').open).toBe(false); // two memories are not three signals

    expect(walkTo(sim, 576, 436, 1200)).toBe(true);
    tap(sim);
    expect(doorById(sim, 'doorfd1').open).toBe(true);

    expect(walkTo(sim, 1340, 380, 900)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(1284);
  });

  it('p411: the release alone and a body on a plate both open nothing', () => {
    const sim = new Sim(FERRY_DOCK);
    expect(walkTo(sim, 325, 540, 900)).toBe(true);
    expect(walkTo(sim, 576, 436, 900)).toBe(true);
    tap(sim);
    idle(sim, 20);
    expect(doorById(sim, 'doorfd1').open).toBe(false);
  });

  it('p412 Tether Deck: the ghost rings the bell, you press the pin inside the window', () => {
    const sim = new Sim(FERRY_DOCK, 'room-fd2');
    expect(walkTo(sim, 1396, 436, 900)).toBe(true);
    sim.startRecording();
    tap(sim);
    idle(sim, 150);
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 2316, 436, 1200)).toBe(true);
    let pressed = false;
    for (let i = 0; i < 300 && !pressed; i++) {
      if (sim.state.signals.window_fd2 === true) {
        tap(sim);
        pressed = true;
        break;
      }
      stepWith(sim);
    }
    expect(pressed).toBe(true);
    expect(doorById(sim, 'doorfd2').open).toBe(true);
  });

  it('p412: ringing the bell yourself cannot reach the pin in time', () => {
    const sim = new Sim(FERRY_DOCK, 'room-fd2');
    expect(walkTo(sim, 1396, 436, 900)).toBe(true);
    tap(sim);
    expect(walkTo(sim, 2316, 436, 400)).toBe(true);
    tap(sim);
    idle(sim, 10);
    expect(doorById(sim, 'doorfd2').open).toBe(false);
  });

  it('p413 Gangway: the arm ghost, the plate ghost, and your hand on the release', () => {
    const sim = new Sim(FERRY_DOCK, 'room-fd3');
    expect(walkTo(sim, 2716, 436, 900)).toBe(true);
    sim.startRecording();
    tap(sim);
    idle(sim, 60);
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 2985, 540, 1200)).toBe(true);
    recordStandAndDeploy(sim, 40);
    idle(sim, 5);
    expect(doorById(sim, 'doorfd3').open).toBe(false); // arm and plate, no hand

    expect(walkTo(sim, 3336, 436, 1200)).toBe(true);
    tap(sim);
    expect(doorById(sim, 'doorfd3').open).toBe(true);

    expect(walkTo(sim, 3680, 360, 900)).toBe(true);
    expect(sim.state.completed).toBe(true);
  });

  it('p413: the arm and the release without a memory on the plate open nothing', () => {
    const sim = new Sim(FERRY_DOCK, 'room-fd3');
    expect(walkTo(sim, 2716, 436, 900)).toBe(true);
    tap(sim);
    expect(walkTo(sim, 3336, 436, 900)).toBe(true);
    tap(sim);
    expect(walkTo(sim, 2985, 540, 900)).toBe(true);
    idle(sim, 20);
    expect(doorById(sim, 'doorfd3').open).toBe(false);
  });
});

describe('level 3 — The Abandoned Ship', () => {
  it('p131 Power Routing: two held feeds and one body on the plate', () => {
    const sim = new Sim(LEVEL_03);

    expect(walkTo(sim, 240, 430)).toBe(true);
    recordHold(sim, 60);
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 940, 430, 600)).toBe(true);
    recordHold(sim, 60);
    expect(sim.deployHologram()).toBe(true);
    idle(sim, 5);
    expect(doorById(sim, 'door131').open).toBe(false); // plate still empty

    expect(walkTo(sim, 630, 535, 600)).toBe(true);
    idle(sim, 20);
    expect(doorById(sim, 'door131').open).toBe(true);

    expect(walkTo(sim, 1340, 380, 600)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(1284);
  });

  it('p131: two held feeds without a body on the plate are not enough', () => {
    const sim = new Sim(LEVEL_03);
    expect(walkTo(sim, 240, 430)).toBe(true);
    recordHold(sim, 60);
    sim.deployHologram();
    expect(walkTo(sim, 940, 430, 600)).toBe(true);
    recordHold(sim, 60);
    sim.deployHologram();
    idle(sim, 40);
    expect(doorById(sim, 'door131').open).toBe(false);
  });

  it('p132 Containment: the ghost turns the cycle, you walk through', () => {
    const sim = new Sim(LEVEL_03, 'room-132');
    expect(walkTo(sim, 1536, 436)).toBe(true);
    sim.startRecording();
    tap(sim);
    idle(sim, 100);
    sim.stopRecording();
    expect(sim.deployHologram()).toBe(true);

    expect(walkTo(sim, 2300, 380, 1200)).toBe(true);
    expect(playerCenter(sim).x).toBeGreaterThan(2244);
    expect(doorById(sim, 'door132a').open || doorById(sim, 'door132b').open).toBe(true);
  });

  it('p132: the recording cap is real on this deck', () => {
    const sim = new Sim(LEVEL_03);
    expect(sim.recordingCapSeconds).toBe(5);
  });

  it('p133 Vault: two memories and a body opens the last door', () => {
    // The ship is reached from the town, so the tool, the lantern, the phrase,
    // and all three code fragments are carried in.
    const profile = createProfile({
      tools: ['resonance-spanner', 'lantern-core'],
      flags: {
        'reboot-code': true,
        'code-fragment-1': true,
        'code-fragment-2': true,
        'code-fragment-3': true,
      },
    });
    const sim = new Sim(LEVEL_03, 'room-133', profile);
    expect(walkTo(sim, 2760, 530, 600)).toBe(true);
    recordStandAndDeploy(sim, 40);
    expect(walkTo(sim, 3210, 530, 900)).toBe(true);
    recordStandAndDeploy(sim, 40);
    idle(sim, 5);
    expect(doorById(sim, 'door133').open).toBe(false);

    expect(walkTo(sim, 2985, 530, 900)).toBe(true);
    idle(sim, 20);
    expect(doorById(sim, 'door133').open).toBe(true);

    // The exit is a promise, not a doorway: the reboot console comes first.
    expect(walkTo(sim, 3580, 360, 900)).toBe(true);
    expect(sim.state.completed).toBe(false);

    expect(walkTo(sim, 3410, 332, 900)).toBe(true);
    expect(sim.state.prompt?.id).toBe('reb133');
    // The two memories recorded for the door now hold the reboot open.
    tap(sim);
    expect(sim.state.rebooted).toBe(true);
    idle(sim, 250);
    expect(sim.state.ending).toBe('preserve');
    expect(sim.state.completed).toBe(true);
    expect(sim.state.level.nextLevelId).toBeUndefined();
  });

  it('p133: the reboot needs the tool, the lantern, the phrase and every fragment', () => {
    const atConsole = (profile?: ReturnType<typeof createProfile>): Sim => {
      const sim = new Sim(LEVEL_03, 'room-133', profile);
      sim.state.player.x = 3406;
      sim.state.player.y = 308;
      stepWith(sim);
      return sim;
    };
    const fragments = {
      'code-fragment-1': true as const,
      'code-fragment-2': true as const,
      'code-fragment-3': true as const,
    };

    // The code comes first: a player with one piece learns that pieces are the point.
    const empty = atConsole();
    expect(empty.state.prompt?.id).toBe('reb133');
    expect(empty.state.prompt?.blocked).toContain('0/3');
    tap(empty);
    expect(empty.state.rebooted).toBe(false);

    // The code and the phrase, but no tool and no lantern.
    const noTool = atConsole(createProfile({ flags: { ...fragments, 'reboot-code': true } }));
    expect(noTool.state.prompt?.blocked).toContain('lantern');

    // Everything except the spanner.
    const noSpanner = atConsole(
      createProfile({ tools: ['lantern-core'], flags: { ...fragments, 'reboot-code': true } }),
    );
    expect(noSpanner.state.prompt?.blocked).toContain('spanner');

    // Everything except the phrase.
    const noPhrase = atConsole(
      createProfile({ tools: ['resonance-spanner', 'lantern-core'], flags: { ...fragments } }),
    );
    expect(noPhrase.state.prompt?.blocked).toContain('do not know');
    tap(noPhrase);
    expect(noPhrase.state.rebooted).toBe(false);
  });
});
