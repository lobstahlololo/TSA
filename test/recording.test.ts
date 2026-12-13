import { describe, expect, it } from 'vitest';
import { TICK_MS } from '../src/core/constants';
import {
  eventTimeMs,
  recordingLengthMs,
  samplePose,
  type Recording,
} from '../src/core/recording';

function makeRecording(): Recording {
  return {
    frames: [
      { x: 0, y: 0, facing: 1, anim: 'idle' },
      { x: 60, y: 0, facing: 1, anim: 'walk' },
      { x: 120, y: 0, facing: -1, anim: 'walk' },
    ],
    events: [{ tick: 2, kind: 'down', targetId: 'sw' }],
    startPos: { x: 0, y: 0 },
  };
}

describe('recording sampling', () => {
  it('reads the first frame at time zero', () => {
    const pose = samplePose(makeRecording(), 0, true);
    expect(pose.x).toBe(0);
    expect(pose.frameIndex).toBe(0);
  });

  it('blends between samples for smooth playback', () => {
    const pose = samplePose(makeRecording(), TICK_MS / 2, true);
    expect(pose.x).toBeCloseTo(30, 5);
    expect(pose.blend).toBeCloseTo(0.5, 5);
  });

  it('is a pure function of time: same time, same pose, every call', () => {
    const rec = makeRecording();
    for (const t of [0, 5, 17, 33, 41, 99]) {
      const a = samplePose(rec, t, true);
      const b = samplePose(rec, t, true);
      expect(a).toEqual(b);
    }
  });

  it('loops: time zero and one full duration give the same pose', () => {
    const rec = makeRecording();
    const duration = recordingLengthMs(rec);
    expect(duration).toBeCloseTo(TICK_MS * 2, 6);
    const start = samplePose(rec, 0, true);
    const wrapped = samplePose(rec, duration, true);
    expect(wrapped.x).toBeCloseTo(start.x, 6);
  });

  it('clamps when looping is off', () => {
    const rec = makeRecording();
    const end = samplePose(rec, 10_000, false);
    expect(end.x).toBe(120);
    expect(end.facing).toBe(-1);
  });

  it('reports event times on the tick grid', () => {
    const rec = makeRecording();
    expect(eventTimeMs(rec.events[0])).toBeCloseTo(TICK_MS * 2, 6);
  });

  it('survives an empty recording without throwing', () => {
    const empty: Recording = { frames: [], events: [], startPos: { x: 7, y: 9 } };
    expect(samplePose(empty, 500, true).x).toBe(7);
  });
});
