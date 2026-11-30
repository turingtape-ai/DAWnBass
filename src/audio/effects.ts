// Shared send effects: an algorithmic-ish reverb (synthesized impulse
// response fed to a ConvolverNode) and a feedback delay.

import type { FxSettings } from '../types';

export function makeImpulse(ctx: BaseAudioContext, size: number, tone: number): AudioBuffer {
  const seconds = 0.4 + size * 3.2;
  const len = Math.ceil(seconds * ctx.sampleRate);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  let s = 12345;
  for (let c = 0; c < 2; c++) {
    const d = buf.getChannelData(c);
    // one-pole lowpass state, brighter with higher tone
    let lp = 0;
    const k = 0.05 + tone * 0.9;
    for (let i = 0; i < len; i++) {
      s = (s * 1664525 + 1013904223) >>> 0;
      const white = (s / 0xffffffff) * 2 - 1;
      lp += k * (white - lp);
      const t = i / len;
      // Fast early decay, slow tail
      const envelope = Math.pow(1 - t, 2.2 + (1 - size) * 2);
      d[i] = lp * envelope * (i < 200 ? i / 200 : 1);
    }
  }
  return buf;
}

export class SendFx {
  readonly reverbIn: GainNode;
  readonly delayIn: GainNode;
  private convolver: ConvolverNode;
  private delay: DelayNode;
  private feedback: GainNode;
  private delayFilter: BiquadFilterNode;
  private lastReverbKey = '';

  constructor(
    private ctx: BaseAudioContext,
    out: AudioNode,
  ) {
    this.reverbIn = ctx.createGain();
    this.convolver = ctx.createConvolver();
    const revHp = ctx.createBiquadFilter();
    revHp.type = 'highpass';
    revHp.frequency.value = 250; // keep reverb out of the sub
    const revOut = ctx.createGain();
    revOut.gain.value = 0.8;
    this.reverbIn.connect(this.convolver).connect(revHp).connect(revOut).connect(out);

    this.delayIn = ctx.createGain();
    this.delay = ctx.createDelay(2.0);
    this.feedback = ctx.createGain();
    this.delayFilter = ctx.createBiquadFilter();
    this.delayFilter.type = 'bandpass';
    this.delayFilter.frequency.value = 1800;
    this.delayFilter.Q.value = 0.5;
    this.delayIn.connect(this.delay);
    this.delay.connect(this.delayFilter).connect(this.feedback).connect(this.delay);
    this.delayFilter.connect(out);
  }

  update(fx: FxSettings, bpm: number): void {
    const key = `${fx.reverbSize.toFixed(2)}:${fx.reverbTone.toFixed(2)}`;
    if (key !== this.lastReverbKey) {
      this.convolver.buffer = makeImpulse(this.ctx, fx.reverbSize, fx.reverbTone);
      this.lastReverbKey = key;
    }
    const dotted8th = (60 / bpm) * 0.75;
    const t = fx.delayTime > 0 ? fx.delayTime : dotted8th;
    this.delay.delayTime.setTargetAtTime(Math.min(1.9, t), this.ctx.currentTime, 0.02);
    this.feedback.gain.setTargetAtTime(Math.min(0.9, fx.delayFeedback), this.ctx.currentTime, 0.02);
  }
}
