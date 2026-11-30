// Transition effects synthesized live at trigger time, so their length can
// follow the tempo: risers and downlifters span whole bars, impacts and sub
// drops are fixed-length hits.

import type { FxSoundId } from '../types';
import { satCurve } from './drumSynth';
import { library } from './library';

export const FX_SOUNDS: { id: FxSoundId; name: string; blurb: string; usesBars: boolean }[] = [
  { id: 'riser', name: 'Riser', blurb: 'Noise sweep that builds over N bars into the drop.', usesBars: true },
  { id: 'downlifter', name: 'Downlifter', blurb: 'The riser in reverse: falls away after a drop.', usesBars: true },
  { id: 'impact', name: 'Impact', blurb: 'Big low boom for the first beat of the drop.', usesBars: false },
  { id: 'subDrop', name: 'Sub drop', blurb: 'A sine falling below hearing. Rattles the room.', usesBars: false },
  { id: 'reverseCrash', name: 'Reverse crash', blurb: 'Swells into the next bar. Place it one bar early.', usesBars: false },
];

let noiseCache: WeakMap<BaseAudioContext, AudioBuffer> = new WeakMap();
function noise(ctx: BaseAudioContext): AudioBuffer {
  let b = noiseCache.get(ctx);
  if (b) return b;
  const len = ctx.sampleRate * 2;
  b = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = b.getChannelData(0);
  let s = 99;
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    d[i] = (s / 0xffffffff) * 2 - 1;
  }
  noiseCache.set(ctx, b);
  return b;
}

export interface FxOptions {
  sound: FxSoundId;
  time: number;
  bars: number;
  bpm: number;
  vel: number;
  pitch: number; // semitones, shifts the tonal parts
}

export function playFx(ctx: BaseAudioContext, out: AudioNode, o: FxOptions): void {
  const t0 = o.time;
  const barSec = (60 / o.bpm) * 4;
  const dur = Math.max(0.5, o.bars * barSec);
  const tune = Math.pow(2, o.pitch / 12);
  const master = ctx.createGain();
  master.gain.value = o.vel;
  master.connect(out);

  switch (o.sound) {
    case 'riser': {
      const n = ctx.createBufferSource();
      n.buffer = noise(ctx);
      n.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(180 * tune, t0);
      bp.frequency.exponentialRampToValueAtTime(7000 * tune, t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.03, t0);
      g.gain.exponentialRampToValueAtTime(0.9, t0 + dur);
      g.gain.linearRampToValueAtTime(0, t0 + dur + 0.04);
      n.connect(bp).connect(g).connect(master);
      n.start(t0);
      n.stop(t0 + dur + 0.1);
      // A rising tone underneath, two octaves over the build
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(110 * tune, t0);
      osc.frequency.exponentialRampToValueAtTime(440 * tune, t0 + dur);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(300, t0);
      lp.frequency.exponentialRampToValueAtTime(5000, t0 + dur);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0.0001, t0);
      og.gain.exponentialRampToValueAtTime(0.25, t0 + dur);
      og.gain.linearRampToValueAtTime(0, t0 + dur + 0.04);
      osc.connect(lp).connect(og).connect(master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.1);
      break;
    }
    case 'downlifter': {
      const n = ctx.createBufferSource();
      n.buffer = noise(ctx);
      n.loop = true;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.Q.value = 1.2;
      bp.frequency.setValueAtTime(7000 * tune, t0);
      bp.frequency.exponentialRampToValueAtTime(120 * tune, t0 + dur);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.9, t0);
      g.gain.exponentialRampToValueAtTime(0.01, t0 + dur);
      g.gain.linearRampToValueAtTime(0, t0 + dur + 0.04);
      n.connect(bp).connect(g).connect(master);
      n.start(t0);
      n.stop(t0 + dur + 0.1);
      break;
    }
    case 'impact': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(110 * tune, t0);
      osc.frequency.exponentialRampToValueAtTime(34 * tune, t0 + 0.5);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(1, t0 + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.8);
      const sh = ctx.createWaveShaper();
      sh.curve = satCurve(2.5);
      osc.connect(g).connect(sh).connect(master);
      osc.start(t0);
      osc.stop(t0 + 1.9);
      const n = ctx.createBufferSource();
      n.buffer = noise(ctx);
      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(4000, t0);
      lp.frequency.exponentialRampToValueAtTime(200, t0 + 0.5);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.7, t0);
      ng.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.6);
      n.connect(lp).connect(ng).connect(master);
      n.start(t0);
      n.stop(t0 + 0.7);
      break;
    }
    case 'subDrop': {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(75 * tune, t0);
      osc.frequency.exponentialRampToValueAtTime(16, t0 + 2.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(1, t0 + 0.01);
      g.gain.setValueAtTime(1, t0 + 1.2);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.8);
      osc.connect(g).connect(master);
      osc.start(t0);
      osc.stop(t0 + 2.9);
      break;
    }
    case 'reverseCrash': {
      const buf = library.getReversed('drum:crash');
      if (!buf) return;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      src.playbackRate.value = 0.6 * tune;
      const g = ctx.createGain();
      g.gain.value = 0.9;
      src.connect(g).connect(master);
      src.start(t0);
      break;
    }
  }
}
