// The Engine owns the audio graph for a project: one channel strip per track
// (filter -> gain -> pan -> master, plus reverb/delay sends), the send
// effects and the master chain. It is built on a BaseAudioContext so the same
// code drives live playback and offline WAV export.

import type { BassSynthParams, FxSettings, Project, Step, Track } from '../types';
import { library } from './library';
import { playBassNote } from './bass';
import { SendFx } from './effects';
import { DEFAULT_BASS } from './bass';
import { playFx } from './fx';

interface Channel {
  input: GainNode;
  duck: GainNode;
  filter: BiquadFilterNode;
  gain: GainNode;
  pan: StereoPannerNode;
  reverbSend: GainNode;
  delaySend: GainNode;
}

export class Engine {
  readonly master: GainNode;
  readonly analyser: AnalyserNode;
  private limiter: DynamicsCompressorNode;
  private channels = new Map<string, Channel>();
  private fx: SendFx;
  private lastBassHz = new Map<string, number>();
  private duckState = new Map<string, { time: number; attack: number; release: number; depth: number }>();
  private project: Project | null = null;
  private previewGain: GainNode;

  constructor(readonly ctx: BaseAudioContext) {
    this.master = ctx.createGain();
    this.limiter = ctx.createDynamicsCompressor();
    this.limiter.threshold.value = -3;
    this.limiter.knee.value = 2;
    this.limiter.ratio.value = 20;
    this.limiter.attack.value = 0.002;
    this.limiter.release.value = 0.08;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.master.connect(this.limiter).connect(this.analyser).connect(ctx.destination);
    this.fx = new SendFx(ctx, this.master);
    this.previewGain = ctx.createGain();
    this.previewGain.gain.value = 0.8;
    this.previewGain.connect(this.master);
  }

  /** (Re)build channel strips to match the project's tracks. */
  setProject(project: Project): void {
    this.project = project;
    const seen = new Set<string>();
    for (const t of project.tracks) {
      seen.add(t.id);
      if (!this.channels.has(t.id)) this.channels.set(t.id, this.makeChannel());
      this.applyTrack(t);
    }
    for (const [id, ch] of this.channels) {
      if (!seen.has(id)) {
        ch.input.disconnect();
        ch.pan.disconnect();
        ch.reverbSend.disconnect();
        ch.delaySend.disconnect();
        this.channels.delete(id);
      }
    }
    this.applyFx(project.fx, project.bpm);
  }

  private makeChannel(): Channel {
    const ctx = this.ctx;
    const input = ctx.createGain();
    const duck = ctx.createGain();
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 20000;
    const gain = ctx.createGain();
    const pan = ctx.createStereoPanner();
    const reverbSend = ctx.createGain();
    const delaySend = ctx.createGain();
    input.connect(duck).connect(filter).connect(gain).connect(pan).connect(this.master);
    gain.connect(reverbSend).connect(this.fx.reverbIn);
    gain.connect(delaySend).connect(this.fx.delayIn);
    return { input, duck, filter, gain, pan, reverbSend, delaySend };
  }

  /** Push gain/pan/mute/solo/filter from the track into the graph. */
  applyTrack(t: Track): void {
    const ch = this.channels.get(t.id);
    if (!ch || !this.project) return;
    const anySolo = this.project.tracks.some((x) => x.solo);
    const audible = !t.mute && (!anySolo || t.solo);
    const now = this.ctx.currentTime;
    ch.gain.gain.setTargetAtTime(audible ? t.gain : 0, now, 0.01);
    ch.pan.pan.setTargetAtTime(t.pan, now, 0.01);
    ch.filter.frequency.setTargetAtTime(Math.min(20000, Math.max(40, t.cutoff)), now, 0.01);
    ch.reverbSend.gain.setTargetAtTime(t.reverbSend, now, 0.01);
    ch.delaySend.gain.setTargetAtTime(t.delaySend, now, 0.01);
  }

  applyAllTracks(): void {
    this.project?.tracks.forEach((t) => this.applyTrack(t));
  }

  applyFx(fx: FxSettings, bpm: number): void {
    this.master.gain.setTargetAtTime(fx.masterGain, this.ctx.currentTime, 0.01);
    this.limiter.threshold.value = fx.limiter ? -3 : 0;
    this.limiter.ratio.value = fx.limiter ? 20 : 1;
    this.fx.update(fx, bpm);
  }

  /** Reset per-track performance state (glide memory). */
  resetVoices(): void {
    this.lastBassHz.clear();
    this.duckState.clear();
  }

  /**
   * Trigger one step of a track at an absolute context time.
   * `stepDur` is the 16th-note length; `holdSteps` is how many steps a bass
   * note sustains (1 + following tied steps).
   */
  trigger(track: Track, step: Step, time: number, stepDur: number, holdSteps = 1, bpm = 174): void {
    const ch = this.channels.get(track.id);
    if (!ch) return;
    if (step.prob !== undefined && step.prob < 1 && Math.random() > step.prob) return;
    const vel = Math.max(0, Math.min(1, step.vel));
    // Ratchets: repeat the hit within the step, slightly softer each time.
    const roll = track.kind === 'bass' || track.kind === 'fx' ? 1 : Math.max(1, Math.min(4, Math.round(step.roll ?? 1)));
    for (let r = 0; r < roll; r++) {
      const t = time + (r * stepDur) / roll;
      const v = r === 0 ? vel : vel * (1 - 0.12 * r);
      this.fireOnce(track, step, t, stepDur, holdSteps, bpm, v, ch);
    }
    this.applyDucking(track.id, time);
  }

  private fireOnce(track: Track, step: Step, time: number, stepDur: number, holdSteps: number, bpm: number, vel: number, ch: Channel): void {
    const pitch = track.pitch + (step.pitch ?? 0);
    switch (track.kind) {
      case 'drum':
        this.playBuffer(`drum:${track.source}`, ch.input, time, vel, track, pitch, 0, 1, false, undefined);
        break;
      case 'sample':
        this.playBuffer(track.source, ch.input, time, vel, track, pitch, 0, 1, !!step.rev, bpm);
        break;
      case 'break': {
        const slices = Math.max(1, track.slices ?? 16);
        const idx = ((step.slice ?? 0) % slices + slices) % slices;
        this.playBuffer(track.source, ch.input, time, vel, track, pitch, idx, slices, !!step.rev, bpm);
        break;
      }
      case 'bass': {
        const params = track.synth ?? DEFAULT_BASS.reese;
        const hz = playBassNote(this.ctx, ch.input, {
          time,
          duration: stepDur * holdSteps * 0.98,
          note: step.note ?? 36,
          vel,
          params,
          pitch: track.pitch,
          prevHz: this.lastBassHz.get(track.id),
        });
        this.lastBassHz.set(track.id, hz);
        break;
      }
      case 'fx':
        playFx(this.ctx, ch.input, {
          sound: track.source as import('../types').FxSoundId,
          time,
          bars: track.fxBars ?? 4,
          bpm,
          vel,
          pitch,
        });
        break;
    }
  }

  /** Dip every track that is sidechained to `sourceId`. */
  private applyDucking(sourceId: string, time: number): void {
    if (!this.project) return;
    for (const t of this.project.tracks) {
      const d = t.duck;
      if (!d || d.source !== sourceId || d.amount <= 0) continue;
      const ch = this.channels.get(t.id);
      if (!ch) continue;
      const g = ch.duck.gain;
      const attack = 0.006;
      const release = Math.max(0.02, d.release);
      const depth = 1 - Math.min(0.98, d.amount);
      // Ramps start from the previous automation event, so anchor the curve
      // at `time` with the value the last duck would have reached by then.
      const prev = this.duckState.get(t.id);
      let startValue = 1;
      if (prev) {
        const dt = time - prev.time;
        if (dt < prev.attack) startValue = 1 - (1 - prev.depth) * (dt / prev.attack);
        else if (dt < prev.attack + prev.release) startValue = prev.depth + (1 - prev.depth) * ((dt - prev.attack) / prev.release);
      }
      g.cancelScheduledValues(time);
      g.setValueAtTime(startValue, time);
      g.linearRampToValueAtTime(depth, time + attack);
      g.linearRampToValueAtTime(1, time + attack + release);
      this.duckState.set(t.id, { time, attack, release, depth });
    }
  }

  /** Audition a sound outside of the sequencer (UI pad press). */
  preview(track: Track, step: Step, bpm: number): void {
    const t = this.ctx.currentTime + 0.01;
    const stepDur = 60 / bpm / 4;
    const ch = this.channels.get(track.id);
    if (ch) this.trigger(track, step, t, stepDur, 2, bpm);
  }

  previewBuffer(id: string, bpm?: number, projectBpm?: number): void {
    const buf = library.get(id);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    if (bpm && projectBpm) src.playbackRate.value = projectBpm / bpm;
    src.connect(this.previewGain);
    src.start();
  }

  previewBass(params: BassSynthParams, note: number): void {
    playBassNote(this.ctx, this.previewGain, {
      time: this.ctx.currentTime + 0.01,
      duration: 0.35,
      note,
      vel: 0.8,
      params,
      pitch: 0,
    });
  }

  private playBuffer(
    id: string,
    dest: AudioNode,
    time: number,
    vel: number,
    track: Track,
    pitch: number,
    sliceIndex: number,
    sliceCount: number,
    reverse: boolean,
    projectBpm: number | undefined,
  ): void {
    const buf = reverse ? library.getReversed(id) : library.get(id);
    if (!buf) return;
    const src = this.ctx.createBufferSource();
    src.buffer = buf;
    let rate = Math.pow(2, pitch / 12);
    // Loops with a known tempo follow the project tempo (pitch-shift style,
    // the way a sampler or turntable would).
    const ref = this.project?.samples.find((s) => s.id === id);
    if (ref?.bpm && projectBpm) rate *= projectBpm / ref.bpm;
    src.playbackRate.value = rate;

    const sliceLen = buf.duration / sliceCount;
    let offset = sliceIndex * sliceLen;
    if (reverse) offset = buf.duration - (sliceIndex + 1) * sliceLen;
    const playLen = sliceCount > 1 ? sliceLen : buf.duration;
    // decay 1 = play the natural slice length; lower values shorten it.
    const dur = Math.max(0.01, playLen * (0.08 + 0.92 * track.decay)) / rate;

    const g = this.ctx.createGain();
    const v = vel * vel * 1.1; // perceptual velocity curve
    g.gain.setValueAtTime(v, time);
    g.gain.setValueAtTime(v, time + Math.max(0.001, dur - 0.008));
    g.gain.linearRampToValueAtTime(0, time + dur);
    src.connect(g).connect(dest);
    src.start(time, Math.max(0, Math.min(buf.duration - 0.001, offset)), dur + 0.01);
  }
}
