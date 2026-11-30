// Look-ahead scheduler (Chris Wilson's "A Tale of Two Clocks" approach):
// a JS timer wakes up every 25 ms and schedules every step that falls in the
// next 120 ms using the sample-accurate audio clock.

import type { Pattern, Project } from '../types';
import { STEPS_PER_BAR } from '../types';
import type { Engine } from './engine';

export interface StepEvent {
  patternId: string;
  step: number;
  time: number;
  songIndex: number;
}

export function stepDuration(bpm: number): number {
  return 60 / bpm / 4;
}

/** Swing pushes every second 16th late; 1.0 approaches a triplet feel. */
export function swingOffset(step: number, swing: number, stepDur: number): number {
  return step % 2 === 1 ? swing * stepDur * 0.33 : 0;
}

/** How many steps a bass note at `index` is held (itself + following ties). */
export function holdLength(steps: { on: boolean; tie?: boolean }[], index: number): number {
  let n = 1;
  for (let j = index + 1; j < steps.length; j++) {
    const s = steps[j];
    if (s.tie && !s.on) n++;
    else break;
  }
  return n;
}

/** Schedule every active track's step `index` of `pattern` at `time`. */
export function scheduleStep(engine: Engine, project: Project, pattern: Pattern, index: number, time: number): void {
  const stepDur = stepDuration(project.bpm);
  for (const track of project.tracks) {
    const lane = pattern.steps[track.id];
    if (!lane) continue;
    const step = lane[index];
    if (!step || !step.on) continue;
    const hold = track.kind === 'bass' ? holdLength(lane, index) : 1;
    engine.trigger(track, step, time, stepDur, hold, project.bpm);
  }
}

export function patternLength(p: Pattern): number {
  return p.bars * STEPS_PER_BAR;
}

export class Scheduler {
  private timer: number | null = null;
  private nextTime = 0;
  private step = 0;
  private songIndex = 0;
  private queue: StepEvent[] = [];
  private raf = 0;
  playing = false;
  onStep: ((e: StepEvent) => void) | null = null;
  onStop: (() => void) | null = null;

  constructor(
    private engine: Engine,
    private getProject: () => Project,
  ) {}

  private get ctx(): BaseAudioContext {
    return this.engine.ctx;
  }

  play(): void {
    if (this.playing) return;
    const project = this.getProject();
    this.playing = true;
    this.step = 0;
    this.songIndex = 0;
    this.queue = [];
    this.engine.resetVoices();
    this.nextTime = this.ctx.currentTime + 0.06;
    if (!project.patternMode && project.song.length === 0) {
      // nothing to play in song mode; fall back to the pattern
      this.songIndex = 0;
    }
    this.tick();
    this.drawLoop();
  }

  stop(): void {
    if (!this.playing) return;
    this.playing = false;
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
    cancelAnimationFrame(this.raf);
    this.queue = [];
    this.onStop?.();
  }

  toggle(): void {
    this.playing ? this.stop() : this.play();
  }

  /** The pattern currently being scheduled. */
  currentPattern(project: Project): Pattern | undefined {
    if (project.patternMode || project.song.length === 0) {
      return project.patterns.find((p) => p.id === project.currentPatternId) ?? project.patterns[0];
    }
    const id = project.song[this.songIndex % project.song.length];
    return project.patterns.find((p) => p.id === id) ?? project.patterns[0];
  }

  private tick = (): void => {
    if (!this.playing) return;
    const project = this.getProject();
    const stepDur = stepDuration(project.bpm);
    while (this.nextTime < this.ctx.currentTime + 0.12) {
      const pattern = this.currentPattern(project);
      if (!pattern) break;
      const len = patternLength(pattern);
      if (this.step >= len) this.step = 0;
      const t = this.nextTime + swingOffset(this.step, project.swing, stepDur);
      scheduleStep(this.engine, project, pattern, this.step, t);
      this.queue.push({ patternId: pattern.id, step: this.step, time: t, songIndex: this.songIndex });
      this.nextTime += stepDur;
      this.step++;
      if (this.step >= len) {
        this.step = 0;
        if (!project.patternMode && project.song.length > 0) {
          this.songIndex = (this.songIndex + 1) % project.song.length;
        }
      }
    }
    this.timer = window.setTimeout(this.tick, 25);
  };

  private drawLoop = (): void => {
    if (!this.playing) return;
    const now = this.ctx.currentTime;
    let last: StepEvent | null = null;
    while (this.queue.length && this.queue[0].time <= now) last = this.queue.shift()!;
    if (last) this.onStep?.(last);
    this.raf = requestAnimationFrame(this.drawLoop);
  };
}
