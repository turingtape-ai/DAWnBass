// Renders a two-bar breakbeat in the spirit of the classic funk breaks that
// jungle was built on, using the synthesized kit. This is an original
// recreation, not a recording: the famous Amen break belongs to The Winstons.

import { getDrumBuffer, normalize, satCurve } from './drumSynth';
import type { DrumSoundId } from '../types';

interface Hit {
  sound: DrumSoundId;
  step: number; // 16th steps, 0..31 across two bars
  vel: number;
}

// A loose two-bar homage: busy ride, syncopated kicks, displaced snares in
// bar two, ghost notes between. Bars are 16 steps each.
const HITS: Hit[] = [
  // Ride on every eighth
  ...Array.from({ length: 16 }, (_, i) => ({ sound: 'ride' as DrumSoundId, step: i * 2, vel: i % 2 === 0 ? 0.9 : 0.7 })),
  // Bar 1
  { sound: 'kick', step: 0, vel: 1 },
  { sound: 'snare', step: 4, vel: 1 },
  { sound: 'kick', step: 7, vel: 0.85 },
  { sound: 'snare', step: 9, vel: 0.35 },
  { sound: 'kick', step: 10, vel: 1 },
  { sound: 'snare', step: 12, vel: 1 },
  { sound: 'snare', step: 15, vel: 0.3 },
  // Bar 2: the famous displaced snare pair at the end
  { sound: 'kick', step: 16, vel: 1 },
  { sound: 'snare', step: 20, vel: 1 },
  { sound: 'kick', step: 23, vel: 0.85 },
  { sound: 'snare', step: 25, vel: 0.35 },
  { sound: 'snare', step: 27, vel: 1 },
  { sound: 'kick', step: 28, vel: 0.9 },
  { sound: 'snare', step: 30, vel: 1 },
  { sound: 'snare', step: 31, vel: 0.4 },
];

export async function renderAmenHomage(bpm: number): Promise<AudioBuffer> {
  const sr = 44100;
  const stepDur = 60 / bpm / 4;
  const total = stepDur * 32;
  const ctx = new OfflineAudioContext(2, Math.ceil(total * sr), sr);

  // Glue: a little saturation + room so it reads as "one recording".
  const bus = ctx.createGain();
  bus.gain.value = 0.8;
  const shaper = ctx.createWaveShaper();
  shaper.curve = satCurve(1.6);
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -14;
  comp.ratio.value = 4;
  comp.attack.value = 0.003;
  comp.release.value = 0.12;
  const lp = ctx.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 9000; // vinyl-ish roll-off
  bus.connect(shaper).connect(comp).connect(lp).connect(ctx.destination);

  const buffers = new Map<DrumSoundId, AudioBuffer>();
  for (const h of HITS) {
    if (!buffers.has(h.sound)) buffers.set(h.sound, await getDrumBuffer(h.sound));
  }
  for (const h of HITS) {
    const src = ctx.createBufferSource();
    src.buffer = buffers.get(h.sound)!;
    const g = ctx.createGain();
    g.gain.value = h.vel * (h.sound === 'ride' ? 0.45 : 1);
    const pan = ctx.createStereoPanner();
    pan.pan.value = h.sound === 'ride' ? 0.3 : h.sound === 'kick' ? 0 : -0.1;
    src.connect(g).connect(pan).connect(bus);
    src.start(h.step * stepDur);
  }
  const out = await ctx.startRendering();
  normalize(out, 0.95);
  return out;
}
