// A bank of two-bar breakbeats rendered from the synthesized kit, in the
// spirit of the classic funk breaks that jungle was built on. These are
// original recreations, not recordings: the famous breaks belong to their
// original artists.

import { getDrumBuffer, normalize, satCurve } from './drumSynth';
import type { DrumSoundId } from '../types';

interface Hit {
  sound: DrumSoundId;
  step: number; // 16th steps, 0..31 across two bars
  vel: number;
}

export interface BreakDef {
  id: string; // sample id, e.g. "builtin:amen"
  name: string;
  blurb: string;
  hits: Hit[];
  /** vinyl-ish lowpass on the whole break */
  tone: number;
  /** glue saturation amount */
  drive: number;
}

const every = (sound: DrumSoundId, interval: number, vel: number, accentEvery = 0, accentVel = vel, offset = 0): Hit[] =>
  Array.from({ length: 32 / interval }, (_, i) => ({
    sound,
    step: offset + i * interval,
    vel: accentEvery && i % accentEvery === 0 ? accentVel : vel,
  })).filter((h) => h.step < 32);

const hits = (sound: DrumSoundId, steps: number[], vel = 1): Hit[] => steps.map((step) => ({ sound, step, vel }));

export const BREAKS: BreakDef[] = [
  {
    id: 'builtin:amen',
    name: 'Amen Homage',
    blurb: 'Busy ride, syncopated kicks, the displaced snares in bar two. The jungle staple.',
    tone: 9000,
    drive: 1.6,
    hits: [
      ...every('ride', 2, 0.7, 2, 0.9),
      ...hits('kick', [0, 10, 16, 28]),
      ...hits('kick', [7, 23], 0.85),
      ...hits('snare', [4, 12, 20, 27, 30]),
      ...hits('snare', [9, 15, 25, 31], 0.35),
    ],
  },
  {
    id: 'builtin:think',
    name: 'Think Homage',
    blurb: 'Tight and dry: crisp snare, eighth hats, a lot of air between hits. Chops cleanly.',
    tone: 11000,
    drive: 1.3,
    hits: [
      ...every('hatClosed', 2, 0.6, 2, 0.8),
      ...hits('kick', [0, 10, 16, 26]),
      ...hits('snareTight', [4, 12, 20, 28]),
      ...hits('snareTight', [7, 23], 0.4),
      ...hits('hatOpen', [14, 30], 0.6),
    ],
  },
  {
    id: 'builtin:apache',
    name: 'Apache Homage',
    blurb: 'Tribal toms answering the kick and snare, with a bell on the off-beats.',
    tone: 8500,
    drive: 1.5,
    hits: [
      ...every('hatClosed', 2, 0.45),
      ...hits('kick', [0, 10, 16, 26]),
      ...hits('snare', [4, 12, 20, 28]),
      ...hits('tomHigh', [2, 6, 14, 18, 22, 30], 0.8),
      ...hits('tomLow', [9, 25, 27], 0.85),
      ...hits('cowbell', [6, 22], 0.5),
    ],
  },
  {
    id: 'builtin:funky',
    name: 'Funky Drummer Homage',
    blurb: 'Sixteenth hats, ghost snares everywhere, an open hat lifting the end of each bar.',
    tone: 9500,
    drive: 1.4,
    hits: [
      ...every('hatClosed', 1, 0.4, 2, 0.75),
      ...hits('kick', [0, 6, 10, 16, 22, 26]),
      ...hits('snare', [4, 12, 20, 28]),
      ...hits('snare', [7, 9, 15, 23, 25, 31], 0.3),
      ...hits('hatOpen', [14, 30], 0.7),
    ],
  },
  {
    id: 'builtin:cowbell',
    name: 'Cowbell Jam',
    blurb: 'Ding ding ding ding: a cowbell on every beat over a funk kick and snare.',
    tone: 10000,
    drive: 1.5,
    hits: [
      ...every('cowbell', 4, 0.95),
      ...every('hatClosed', 2, 0.4),
      ...hits('kick', [0, 7, 10, 16, 23, 26]),
      ...hits('snare', [4, 12, 20, 28]),
      ...hits('snare', [15, 31], 0.35),
      ...hits('shaker', [2, 6, 10, 14, 18, 22, 26, 30], 0.5),
    ],
  },
  {
    id: 'builtin:hotpants',
    name: 'Hot Pants Homage',
    blurb: 'Loose, swinging kick pattern with a snare that leans back. Great pitched down.',
    tone: 7500,
    drive: 1.8,
    hits: [
      ...every('hatClosed', 1, 0.35, 2, 0.6),
      ...hits('kick', [0, 7, 10, 16, 23, 26]),
      ...hits('kick', [3, 19], 0.6),
      ...hits('snare', [4, 12, 20, 28]),
      ...hits('snare', [9, 25], 0.3),
      ...hits('hatOpen', [30], 0.7),
    ],
  },
  {
    id: 'builtin:shaker',
    name: 'Shaker Strut',
    blurb: 'Four-on-the-floor kick with a shaker and ride on top: a disco-funk break for rollers.',
    tone: 12000,
    drive: 1.2,
    hits: [
      ...every('shaker', 1, 0.45, 2, 0.8),
      ...every('ride', 2, 0.5),
      ...hits('kick', [0, 4, 8, 12, 16, 20, 24, 28]),
      ...hits('kick', [11, 27], 0.7),
      ...hits('snare', [4, 12, 20, 28], 0.95),
      ...hits('crash', [0], 0.6),
    ],
  },
  {
    id: 'builtin:twostep',
    name: 'Clean Two-Step',
    blurb: 'A modern programmed DnB break: kick, snare, ride and hats, no funk dust. Layer it under a chop.',
    tone: 16000,
    drive: 1.1,
    hits: [
      ...every('hatClosed', 1, 0.3, 2, 0.55),
      ...every('ride', 2, 0.5, 2, 0.7),
      ...hits('kick', [0, 10, 16, 26]),
      ...hits('snare', [4, 12, 20, 28]),
      ...hits('hatOpen', [14], 0.6),
      ...hits('crash', [0], 0.5),
    ],
  },
];

export async function renderBreak(def: BreakDef, bpm: number): Promise<AudioBuffer> {
  const sr = 44100;
  const stepDur = 60 / bpm / 4;
  const total = stepDur * 32;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * sr), sr);

  // Glue: a little saturation + compression + roll-off so it reads as one recording.
  const bus = ctx.createGain();
  bus.gain.value = 0.8;
  const shaper = ctx.createWaveShaper();
  shaper.curve = satCurve(def.drive);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.12;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = def.tone;
  bus.connect(shaper).connect(comp).connect(lp).connect(ctx.destination);

  const buffers = new Map<DrumSoundId, AudioBuffer>();
  for (const h of def.hits) {
    if (!buffers.has(h.sound)) buffers.set(h.sound, await getDrumBuffer(h.sound));
  }
  for (const h of def.hits) {
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(h.sound)!;
    const g = ctx.createGain();
    g.gain.value = h.vel * LEVEL[h.sound];
    const pan = ctx.createStereoPanner();
    pan.pan.value = PAN[h.sound];
    src.connect(g).connect(pan).connect(bus);
    src.start(h.step * stepDur);
  }
  const out = await ctx.startRendering();
  normalize(out, 0.95);
  return out;
}

const LEVEL: Record<DrumSoundId, number> = {
  kick: 1,
  kick808: 1,
  snare: 1,
  snareTight: 0.9,
  rim: 0.7,
  clap: 0.8,
  hatClosed: 0.5,
  hatOpen: 0.5,
  ride: 0.45,
  crash: 0.6,
  tomLow: 0.8,
  tomHigh: 0.7,
  shaker: 0.45,
  cowbell: 0.55,
};

const PAN: Record<DrumSoundId, number> = {
  kick: 0,
  kick808: 0,
  snare: -0.1,
  snareTight: -0.1,
  rim: -0.15,
  clap: 0.1,
  hatClosed: 0.25,
  hatOpen: 0.25,
  ride: 0.3,
  crash: -0.2,
  tomLow: -0.3,
  tomHigh: 0.3,
  shaker: 0.35,
  cowbell: -0.25,
};
