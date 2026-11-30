import type { Pattern, Step, Track } from '../types';
import { STEPS_PER_BAR } from '../types';

export const OFF: Step = { on: false, vel: 1 };

export function emptyLane(steps: number): Step[] {
  return Array.from({ length: steps }, () => ({ on: false, vel: 1 }));
}

export function emptyPattern(id: string, name: string, tracks: Track[], bars: 1 | 2 | 4 = 1): Pattern {
  const steps: Record<string, Step[]> = {};
  for (const t of tracks) steps[t.id] = emptyLane(bars * STEPS_PER_BAR);
  return { id, name, bars, steps };
}

/** Make sure a pattern has a lane of the right length for every track. */
export function conformPattern(p: Pattern, tracks: Track[]): Pattern {
  const len = p.bars * STEPS_PER_BAR;
  const steps: Record<string, Step[]> = {};
  for (const t of tracks) {
    const lane = p.steps[t.id] ?? [];
    steps[t.id] = Array.from({ length: len }, (_, i) => lane[i] ?? { on: false, vel: 1 });
  }
  return { ...p, steps };
}

/** Resize a pattern. Growing repeats the existing bars; shrinking truncates. */
export function resizePattern(p: Pattern, bars: 1 | 2 | 4): Pattern {
  const oldLen = p.bars * STEPS_PER_BAR;
  const len = bars * STEPS_PER_BAR;
  const steps: Record<string, Step[]> = {};
  for (const [id, lane] of Object.entries(p.steps)) {
    steps[id] = Array.from({ length: len }, (_, i) => ({ ...(lane[i % oldLen] ?? { on: false, vel: 1 }) }));
  }
  return { ...p, bars, steps };
}

export interface ParseOptions {
  note?: number;
  notes?: number[];
  ghostVel?: number;
}

/**
 * Parse a lane string. One char per 16th step, spaces and pipes ignored.
 *   x = hit, g = ghost, . = off, 0-9/a-f = slice index, r = slice 0 reversed,
 *   t = tie (extends the previous bass note)
 */
export function parseLane(src: string, opts: ParseOptions = {}): Step[] {
  const chars = src.replace(/[\s|]/g, '').split('');
  const out: Step[] = [];
  let hitIndex = 0;
  for (const ch of chars) {
    const step: Step = { on: false, vel: 1 };
    const lower = ch.toLowerCase();
    if (lower === 'x' || lower === 'g') {
      step.on = true;
      step.vel = lower === 'g' ? opts.ghostVel ?? 0.35 : 1;
    } else if (lower === 'r') {
      step.on = true;
      step.slice = 0;
      step.rev = true;
    } else if (lower === 't') {
      step.tie = true;
    } else if (/^[0-9a-f]$/.test(lower)) {
      step.on = true;
      step.slice = parseInt(lower, 16);
    }
    if (step.on) {
      const n = opts.notes ? opts.notes[hitIndex % opts.notes.length] : opts.note;
      if (n !== undefined) step.note = n;
      hitIndex++;
    }
    out.push(step);
  }
  return out;
}

/** Write a lane into a pattern, padding/repeating to the pattern length. */
export function applyLane(p: Pattern, trackId: string, lane: Step[], merge = false): Pattern {
  const len = p.bars * STEPS_PER_BAR;
  const existing = p.steps[trackId] ?? emptyLane(len);
  const next = Array.from({ length: len }, (_, i) => {
    const s = lane.length ? lane[i % lane.length] : { on: false, vel: 1 };
    if (merge && !s.on && !s.tie) return existing[i];
    return { ...s };
  });
  return { ...p, steps: { ...p.steps, [trackId]: next } };
}

export function laneToString(lane: Step[]): string {
  return lane
    .map((s) => {
      if (s.tie && !s.on) return 't';
      if (!s.on) return '.';
      if (s.rev) return 'r';
      if (s.slice !== undefined) return s.slice.toString(16);
      return s.vel < 0.6 ? 'g' : 'x';
    })
    .join('');
}

export function clearLane(p: Pattern, trackId: string): Pattern {
  return { ...p, steps: { ...p.steps, [trackId]: emptyLane(p.bars * STEPS_PER_BAR) } };
}

export function shiftLane(p: Pattern, trackId: string, by: number): Pattern {
  const lane = p.steps[trackId];
  if (!lane) return p;
  const n = lane.length;
  const next = lane.map((_, i) => lane[(((i - by) % n) + n) % n]);
  return { ...p, steps: { ...p.steps, [trackId]: next } };
}

export function duplicatePattern(p: Pattern, id: string, name: string): Pattern {
  const steps: Record<string, Step[]> = {};
  for (const [k, lane] of Object.entries(p.steps)) steps[k] = lane.map((s) => ({ ...s }));
  return { id, name, bars: p.bars, steps };
}

/** Rough drum-density score, used by the UI to label patterns. */
export function density(p: Pattern): number {
  let on = 0;
  let total = 0;
  for (const lane of Object.values(p.steps)) {
    total += lane.length;
    on += lane.filter((s) => s.on).length;
  }
  return total ? on / total : 0;
}
