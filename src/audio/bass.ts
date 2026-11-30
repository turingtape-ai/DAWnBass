// Bass synth voices: Sub (sine), Reese (detuned saws + filter), Wobble
// (Reese with an LFO on the filter) and Hoover (pitch-swept saw stack).

import type { BassSynthParams, BassSynthType } from '../types';
import { satCurve } from './drumSynth';

export const DEFAULT_BASS: Record<BassSynthType, BassSynthParams> = {
  sub: {
    type: 'sub',
    cutoff: 400,
    resonance: 0.5,
    detune: 0,
    drive: 0.1,
    glide: 0.03,
    release: 0.08,
    lfoRate: 0,
    lfoDepth: 0,
    subMix: 1,
  },
  reese: {
    type: 'reese',
    cutoff: 900,
    resonance: 2,
    detune: 18,
    drive: 0.45,
    glide: 0.04,
    release: 0.12,
    lfoRate: 0,
    lfoDepth: 0,
    subMix: 0.4,
  },
  wobble: {
    type: 'wobble',
    cutoff: 700,
    resonance: 6,
    detune: 14,
    drive: 0.5,
    glide: 0.02,
    release: 0.1,
    lfoRate: 2.9,
    lfoDepth: 0.8,
    subMix: 0.5,
  },
  hoover: {
    type: 'hoover',
    cutoff: 2400,
    resonance: 1,
    detune: 30,
    drive: 0.35,
    glide: 0.1,
    release: 0.3,
    lfoRate: 0,
    lfoDepth: 0,
    subMix: 0.3,
  },
};

export function midiToHz(note: number): number {
  return 440 * Math.pow(2, (note - 69) / 12);
}

export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function noteName(note: number): string {
  return `${NOTE_NAMES[((note % 12) + 12) % 12]}${Math.floor(note / 12) - 1}`;
}

export interface BassVoiceOptions {
  time: number;
  duration: number; // seconds the note is held
  note: number;
  vel: number;
  params: BassSynthParams;
  pitch: number; // semitone offset from track
  prevHz?: number; // for glide
}

/** Schedules one bass note into `out`. Returns the frequency it landed on. */
export function playBassNote(ctx: BaseAudioContext, out: AudioNode, o: BassVoiceOptions): number {
  const p = o.params;
  const hz = midiToHz(o.note + o.pitch);
  const t0 = o.time;
  const tEnd = t0 + Math.max(0.02, o.duration);
  const tOff = tEnd + p.release;

  const amp = ctx.createGain();
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(o.vel, t0 + 0.004);
  amp.gain.setValueAtTime(o.vel, tEnd);
  amp.gain.linearRampToValueAtTime(0, tOff);
  amp.connect(out);

  const drive = ctx.createWaveShaper();
  drive.curve = satCurve(1 + p.drive * 6);
  drive.connect(amp);

  const filter = ctx.createBiquadFilter();
  filter.type = 'lowpass';
  filter.Q.value = p.resonance;
  filter.frequency.setValueAtTime(p.cutoff, t0);
  filter.connect(drive);

  if (p.type === 'wobble' && p.lfoRate > 0) {
    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.value = p.lfoRate;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = p.cutoff * p.lfoDepth * 0.9;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start(t0);
    lfo.stop(tOff + 0.01);
  }

  const setPitch = (osc: OscillatorNode, target: number) => {
    if (o.prevHz && p.glide > 0) {
      osc.frequency.setValueAtTime(o.prevHz * (target / hz), t0);
      osc.frequency.exponentialRampToValueAtTime(target, t0 + p.glide);
    } else {
      osc.frequency.setValueAtTime(target, t0);
    }
  };

  const oscs: OscillatorNode[] = [];
  const addOsc = (type: OscillatorType, freq: number, detuneCents: number, gain: number, dest: AudioNode) => {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.detune.value = detuneCents;
    setPitch(osc, freq);
    const g = ctx.createGain();
    g.gain.value = gain;
    osc.connect(g).connect(dest);
    osc.start(t0);
    osc.stop(tOff + 0.02);
    oscs.push(osc);
    return osc;
  };

  // Sub layer (sine) goes straight to the drive stage: filtering it is pointless.
  if (p.subMix > 0) {
    addOsc('sine', p.type === 'sub' ? hz : hz, 0, p.subMix * 0.9, drive);
  }

  switch (p.type) {
    case 'sub':
      // Add a whisper of second harmonic so it reads on small speakers.
      addOsc('sine', hz * 2, 0, 0.12, filter);
      break;
    case 'reese':
    case 'wobble': {
      const d = p.detune;
      addOsc('sawtooth', hz, -d, 0.33, filter);
      addOsc('sawtooth', hz, d, 0.33, filter);
      addOsc('sawtooth', hz, 0, 0.2, filter);
      break;
    }
    case 'hoover': {
      const d = p.detune;
      // Classic hoover: saws sweep up into pitch
      for (const [det, g] of [
        [-d, 0.25],
        [d, 0.25],
        [-d * 2.5, 0.15],
        [d * 2.5, 0.15],
      ] as const) {
        const osc = addOsc('sawtooth', hz, det, g, filter);
        osc.frequency.setValueAtTime(hz * 0.5, t0);
        osc.frequency.exponentialRampToValueAtTime(hz, t0 + 0.12);
      }
      addOsc('square', hz * 2, 0, 0.1, filter);
      break;
    }
  }
  return hz;
}
