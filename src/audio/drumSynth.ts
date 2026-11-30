// Procedurally synthesized drum kit. Each sound is rendered once with an
// OfflineAudioContext into an AudioBuffer, after which it behaves exactly
// like a sample: it can be pitched, chopped, reversed and mixed.
//
// No recordings are shipped with the app; these are original synthesis
// recipes that evoke the classic breakbeat kit sound.

import type { DrumSoundId } from '../types';

export const DRUM_SOUNDS: { id: DrumSoundId; name: string; short: string }[] = [
  { id: 'kick', name: 'Kick', short: 'KK' },
  { id: 'kick808', name: '808 Kick', short: '808' },
  { id: 'snare', name: 'Snare', short: 'SN' },
  { id: 'snareTight', name: 'Tight Snare', short: 'SNt' },
  { id: 'rim', name: 'Rimshot', short: 'RIM' },
  { id: 'clap', name: 'Clap', short: 'CLP' },
  { id: 'hatClosed', name: 'Closed Hat', short: 'HH' },
  { id: 'hatOpen', name: 'Open Hat', short: 'OH' },
  { id: 'ride', name: 'Ride', short: 'RD' },
  { id: 'crash', name: 'Crash', short: 'CR' },
  { id: 'tomLow', name: 'Low Tom', short: 'TL' },
  { id: 'tomHigh', name: 'High Tom', short: 'TH' },
  { id: 'shaker', name: 'Shaker', short: 'SHK' },
  { id: 'cowbell', name: 'Cowbell', short: 'CB' },
];

const SR = 44100;
const cache = new Map<DrumSoundId, Promise<AudioBuffer>>();

export function getDrumBuffer(id: DrumSoundId): Promise<AudioBuffer> {
  let p = cache.get(id);
  if (!p) {
    p = render(id);
    cache.set(id, p);
  }
  return p;
}

export async function preloadDrums(): Promise<Map<DrumSoundId, AudioBuffer>> {
  const out = new Map<DrumSoundId, AudioBuffer>();
  await Promise.all(
    DRUM_SOUNDS.map(async (d) => {
      out.set(d.id, await getDrumBuffer(d.id));
    }),
  );
  return out;
}

// ---------------------------------------------------------------------------

function noiseBuffer(ctx: BaseAudioContext, seconds: number, seed = 1): AudioBuffer {
  const len = Math.ceil(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const data = buf.getChannelData(0);
  // Deterministic LCG so builds are reproducible.
  let s = seed >>> 0 || 1;
  for (let i = 0; i < len; i++) {
    s = (s * 1664525 + 1013904223) >>> 0;
    data[i] = (s / 0xffffffff) * 2 - 1;
  }
  return buf;
}

function env(param: AudioParam, t0: number, peak: number, attack: number, decay: number, floor = 0.0001) {
  param.setValueAtTime(floor, t0);
  param.linearRampToValueAtTime(peak, t0 + attack);
  param.exponentialRampToValueAtTime(floor, t0 + attack + decay);
}

type Recipe = (ctx: OfflineAudioContext, out: AudioNode) => void;

const recipes: Record<DrumSoundId, { seconds: number; build: Recipe }> = {
  kick: {
    seconds: 0.5,
    build(ctx, out) {
      const t = 0;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(190, t);
      osc.frequency.exponentialRampToValueAtTime(52, t + 0.07);
      osc.frequency.exponentialRampToValueAtTime(44, t + 0.4);
      const g = ctx.createGain();
      env(g.gain, t, 1.0, 0.002, 0.42);
      // Click transient
      const click = ctx.createBufferSource();
      click.buffer = noiseBuffer(ctx, 0.02, 7);
      const cf = ctx.createBiquadFilter();
      cf.type = 'bandpass';
      cf.frequency.value = 2500;
      const cg = ctx.createGain();
      env(cg.gain, t, 0.5, 0.0005, 0.012);
      // Soft saturation for punch
      const shaper = ctx.createWaveShaper();
      shaper.curve = satCurve(1.8);
      osc.connect(g).connect(shaper).connect(out);
      click.connect(cf).connect(cg).connect(out);
      osc.start(t);
      osc.stop(t + 0.5);
      click.start(t);
    },
  },
  kick808: {
    seconds: 1.2,
    build(ctx, out) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(120, 0);
      osc.frequency.exponentialRampToValueAtTime(48, 0.05);
      osc.frequency.exponentialRampToValueAtTime(40, 1.0);
      const g = ctx.createGain();
      env(g.gain, 0, 1.0, 0.003, 1.1);
      const shaper = ctx.createWaveShaper();
      shaper.curve = satCurve(1.4);
      osc.connect(g).connect(shaper).connect(out);
      osc.start(0);
      osc.stop(1.2);
    },
  },
  snare: {
    seconds: 0.35,
    build(ctx, out) {
      // Body: two detuned triangles with a quick pitch drop
      for (const [f, amp] of [
        [196, 0.7],
        [330, 0.35],
      ] as const) {
        const o = ctx.createOscillator();
        o.type = 'triangle';
        o.frequency.setValueAtTime(f * 1.5, 0);
        o.frequency.exponentialRampToValueAtTime(f, 0.03);
        const g = ctx.createGain();
        env(g.gain, 0, amp, 0.001, 0.12);
        o.connect(g).connect(out);
        o.start(0);
        o.stop(0.3);
      }
      // Snares (wires): band-passed noise
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(ctx, 0.35, 3);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 1200;
      const bp = ctx.createBiquadFilter();
      bp.type = 'peaking';
      bp.frequency.value = 3800;
      bp.gain.value = 6;
      bp.Q.value = 1;
      const g = ctx.createGain();
      env(g.gain, 0, 0.9, 0.001, 0.22);
      const shaper = ctx.createWaveShaper();
      shaper.curve = satCurve(2.2);
      n.connect(hp).connect(bp).connect(g).connect(shaper).connect(out);
      n.start(0);
    },
  },
  snareTight: {
    seconds: 0.18,
    build(ctx, out) {
      const o = ctx.createOscillator();
      o.type = 'triangle';
      o.frequency.setValueAtTime(400, 0);
      o.frequency.exponentialRampToValueAtTime(230, 0.02);
      const og = ctx.createGain();
      env(og.gain, 0, 0.6, 0.001, 0.06);
      o.connect(og).connect(out);
      o.start(0);
      o.stop(0.15);
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(ctx, 0.18, 5);
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.value = 2000;
      const g = ctx.createGain();
      env(g.gain, 0, 0.8, 0.001, 0.1);
      n.connect(hp).connect(g).connect(out);
      n.start(0);
    },
  },
  rim: {
    seconds: 0.12,
    build(ctx, out) {
      for (const f of [1700, 2300, 880]) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = f;
        const g = ctx.createGain();
        env(g.gain, 0, 0.25, 0.0005, 0.03);
        const bp = ctx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.value = f;
        bp.Q.value = 6;
        o.connect(bp).connect(g).connect(out);
        o.start(0);
        o.stop(0.1);
      }
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(ctx, 0.05, 11);
      const g = ctx.createGain();
      env(g.gain, 0, 0.5, 0.0005, 0.02);
      n.connect(g).connect(out);
      n.start(0);
    },
  },
  clap: {
    seconds: 0.4,
    build(ctx, out) {
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 0.9;
      bp.connect(out);
      // Three quick bursts then a tail: the classic "many hands" shape.
      const times = [0, 0.011, 0.023, 0.035];
      times.forEach((t, i) => {
        const n = ctx.createBufferSource();
        n.buffer = noiseBuffer(ctx, 0.4, 20 + i);
        const g = ctx.createGain();
        const last = i === times.length - 1;
        env(g.gain, t, last ? 0.8 : 0.6, 0.001, last ? 0.25 : 0.012);
        n.connect(g).connect(bp);
        n.start(t);
      });
    },
  },
  hatClosed: {
    seconds: 0.08,
    build(ctx, out) {
      metallic(ctx, out, 0.05, 7000, 0.9);
    },
  },
  hatOpen: {
    seconds: 0.4,
    build(ctx, out) {
      metallic(ctx, out, 0.32, 6500, 0.7);
    },
  },
  ride: {
    seconds: 0.9,
    build(ctx, out) {
      metallic(ctx, out, 0.75, 4200, 0.5, [1, 1.47, 2.11, 2.93, 3.6]);
      // Bell ping
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = 3140;
      const g = ctx.createGain();
      env(g.gain, 0, 0.18, 0.001, 0.3);
      o.connect(g).connect(out);
      o.start(0);
      o.stop(0.8);
    },
  },
  crash: {
    seconds: 1.8,
    build(ctx, out) {
      metallic(ctx, out, 1.6, 3600, 0.6, [1, 1.31, 1.73, 2.27, 2.9, 3.71]);
    },
  },
  tomLow: {
    seconds: 0.5,
    build(ctx, out) {
      tom(ctx, out, 160, 95, 0.4);
    },
  },
  tomHigh: {
    seconds: 0.4,
    build(ctx, out) {
      tom(ctx, out, 260, 170, 0.3);
    },
  },
  cowbell: {
    seconds: 0.45,
    build(ctx, out) {
      // Classic drum-machine cowbell: two square waves a minor-sixth-ish apart,
      // band-passed, with a sharp hit that settles into a shorter ring.
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1100;
      bp.Q.value = 1.4;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, 0);
      g.gain.linearRampToValueAtTime(1, 0.001);
      g.gain.exponentialRampToValueAtTime(0.35, 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, 0.42);
      const shaper = ctx.createWaveShaper();
      shaper.curve = satCurve(1.5);
      bp.connect(g).connect(shaper).connect(out);
      for (const [f, amp] of [
        [587, 0.6],
        [845, 0.5],
      ] as const) {
        const o = ctx.createOscillator();
        o.type = 'square';
        o.frequency.value = f;
        const og = ctx.createGain();
        og.gain.value = amp;
        o.connect(og).connect(bp);
        o.start(0);
        o.stop(0.45);
      }
    },
  },
  shaker: {
    seconds: 0.12,
    build(ctx, out) {
      const n = ctx.createBufferSource();
      n.buffer = noiseBuffer(ctx, 0.12, 31);
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 6000;
      bp.Q.value = 1.5;
      const g = ctx.createGain();
      env(g.gain, 0, 0.5, 0.01, 0.08);
      n.connect(bp).connect(g).connect(out);
      n.start(0);
    },
  },
};

function metallic(
  ctx: OfflineAudioContext,
  out: AudioNode,
  decay: number,
  hpFreq: number,
  noiseAmt: number,
  ratios: number[] = [1, 1.34, 1.68, 2.05, 2.51, 3.02],
) {
  const base = 320;
  const hp = ctx.createBiquadFilter();
  hp.type = 'highpass';
  hp.frequency.value = hpFreq;
  const g = ctx.createGain();
  env(g.gain, 0, 0.6, 0.001, decay);
  hp.connect(g).connect(out);
  for (const r of ratios) {
    const o = ctx.createOscillator();
    o.type = 'square';
    o.frequency.value = base * r;
    const og = ctx.createGain();
    og.gain.value = 0.25;
    o.connect(og).connect(hp);
    o.start(0);
    o.stop(decay + 0.05);
  }
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(ctx, decay + 0.05, 13);
  const ng = ctx.createGain();
  ng.gain.value = noiseAmt;
  n.connect(ng).connect(hp);
  n.start(0);
}

function tom(ctx: OfflineAudioContext, out: AudioNode, f0: number, f1: number, decay: number) {
  const o = ctx.createOscillator();
  o.type = 'sine';
  o.frequency.setValueAtTime(f0, 0);
  o.frequency.exponentialRampToValueAtTime(f1, decay);
  const g = ctx.createGain();
  env(g.gain, 0, 0.9, 0.002, decay);
  o.connect(g).connect(out);
  o.start(0);
  o.stop(decay + 0.05);
  const n = ctx.createBufferSource();
  n.buffer = noiseBuffer(ctx, 0.03, 17);
  const ng = ctx.createGain();
  env(ng.gain, 0, 0.3, 0.001, 0.02);
  n.connect(ng).connect(out);
  n.start(0);
}

export function satCurve(amount: number, n = 1024): Float32Array<ArrayBuffer> {
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  return curve;
}

async function render(id: DrumSoundId): Promise<AudioBuffer> {
  const r = recipes[id];
  const ctx = new OfflineAudioContext(1, Math.ceil(r.seconds * SR), SR);
  const master = ctx.createGain();
  master.gain.value = 0.9;
  master.connect(ctx.destination);
  r.build(ctx, master);
  const buf = await ctx.startRendering();
  normalize(buf, 0.95);
  return buf;
}

export function normalize(buf: AudioBuffer, target = 0.95): void {
  let peak = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]));
  }
  if (peak < 1e-6) return;
  const k = target / peak;
  for (let c = 0; c < buf.numberOfChannels; c++) {
    const d = buf.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] *= k;
  }
}
