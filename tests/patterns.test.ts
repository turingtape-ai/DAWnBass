import { describe, expect, it } from 'vitest';
import { applyLane, emptyPattern, laneToString, parseLane, resizePattern, shiftLane } from '../src/model/patterns';
import { holdLength, stepDuration, swingOffset } from '../src/audio/scheduler';
import type { Track } from '../src/types';

const track = { id: 't1', name: 'Kick', kind: 'drum', source: 'kick', color: '#fff', gain: 1, pan: 0, mute: false, solo: false, pitch: 0, decay: 1, cutoff: 20000, reverbSend: 0, delaySend: 0 } as Track;

describe('parseLane', () => {
  it('parses hits, ghosts and rests', () => {
    const lane = parseLane('x...g...x...g...');
    expect(lane).toHaveLength(16);
    expect(lane[0]).toMatchObject({ on: true, vel: 1 });
    expect(lane[4]).toMatchObject({ on: true, vel: 0.35 });
    expect(lane[1].on).toBe(false);
  });
  it('ignores spaces and pipes', () => {
    expect(parseLane('x... | x... | x... | x...')).toHaveLength(16);
  });
  it('parses slices, reverse and ties', () => {
    const lane = parseLane('0.a.r.t.');
    expect(lane[0]).toMatchObject({ on: true, slice: 0 });
    expect(lane[2]).toMatchObject({ on: true, slice: 10 });
    expect(lane[4]).toMatchObject({ on: true, slice: 0, rev: true });
    expect(lane[6]).toMatchObject({ on: false, tie: true });
  });
  it('assigns notes per hit in order', () => {
    const lane = parseLane('x.x.x.', { notes: [29, 36] });
    expect(lane[0].note).toBe(29);
    expect(lane[2].note).toBe(36);
    expect(lane[4].note).toBe(29);
  });
  it('round-trips through laneToString', () => {
    const src = 'x.g.0.r.t.......';
    expect(laneToString(parseLane(src))).toBe(src);
  });
});

describe('patterns', () => {
  it('applyLane repeats a short lane across a longer pattern', () => {
    const p = resizePattern(emptyPattern('p', 'A', [track]), 2);
    const next = applyLane(p, 't1', parseLane('x.......'));
    expect(next.steps.t1).toHaveLength(32);
    expect(next.steps.t1.filter((s) => s.on)).toHaveLength(4);
  });
  it('resizePattern grows by repeating and shrinks by truncating', () => {
    let p = applyLane(emptyPattern('p', 'A', [track]), 't1', parseLane('x...............'));
    p = resizePattern(p, 4);
    expect(p.steps.t1).toHaveLength(64);
    expect(p.steps.t1[48].on).toBe(true);
    p = resizePattern(p, 1);
    expect(p.steps.t1).toHaveLength(16);
  });
  it('shiftLane wraps around', () => {
    const p = applyLane(emptyPattern('p', 'A', [track]), 't1', parseLane('x...............'));
    expect(laneToString(shiftLane(p, 't1', -1).steps.t1)).toBe('...............x');
    expect(laneToString(shiftLane(p, 't1', 2).steps.t1)).toBe('..x.............');
  });
  it('merge keeps existing hits', () => {
    const p = applyLane(emptyPattern('p', 'A', [track]), 't1', parseLane('x...............'));
    const merged = applyLane(p, 't1', parseLane('....x...........'), true);
    expect(laneToString(merged.steps.t1)).toBe('x...x...........');
  });
});

describe('scheduler maths', () => {
  it('16th at 174 BPM is ~86 ms', () => {
    expect(stepDuration(174)).toBeCloseTo(0.0862, 3);
  });
  it('swing delays only odd steps', () => {
    const d = stepDuration(174);
    expect(swingOffset(0, 1, d)).toBe(0);
    expect(swingOffset(1, 1, d)).toBeGreaterThan(0);
    expect(swingOffset(1, 0, d)).toBe(0);
  });
  it('holdLength counts following ties', () => {
    const lane = parseLane('x.t.t.t.x.......');
    expect(holdLength(lane, 0)).toBe(1); // step 1 is a rest, which ends the note
    const lane2 = parseLane('xtttx...');
    expect(holdLength(lane2, 0)).toBe(4);
    expect(holdLength(lane2, 4)).toBe(1);
  });
});
