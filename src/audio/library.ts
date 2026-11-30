// The sample library: every AudioBuffer the engine can play, keyed by source
// id. Drum sounds are "drum:<id>", the built-in break is "builtin:amen",
// user imports use their own ids.

import { DRUM_SOUNDS, getDrumBuffer } from './drumSynth';
import { BREAKS, renderBreak } from './breakRender';
import type { SampleRef } from '../types';

export const BUILTIN_BREAK_ID = 'builtin:amen';
export const BUILTIN_BREAK_BPM = 170;

export const BUILTIN_SAMPLES: SampleRef[] = BREAKS.map((b) => ({
  id: b.id,
  name: b.name,
  durationSec: (60 / BUILTIN_BREAK_BPM) * 8,
  builtin: true,
  bpm: BUILTIN_BREAK_BPM,
}));

class Library {
  private buffers = new Map<string, AudioBuffer>();
  private reversed = new Map<string, AudioBuffer>();
  private ready: Promise<void> | null = null;
  private listeners = new Set<() => void>();

  load(): Promise<void> {
    if (!this.ready) {
      this.ready = (async () => {
        await Promise.all(
          DRUM_SOUNDS.map(async (d) => {
            this.buffers.set(`drum:${d.id}`, await getDrumBuffer(d.id));
          }),
        );
        await Promise.all(
          BREAKS.map(async (b) => {
            this.buffers.set(b.id, await renderBreak(b, BUILTIN_BREAK_BPM));
          }),
        );
        this.emit();
      })();
    }
    return this.ready;
  }

  has(id: string): boolean {
    return this.buffers.has(id);
  }

  get(id: string): AudioBuffer | undefined {
    return this.buffers.get(id);
  }

  getReversed(id: string): AudioBuffer | undefined {
    const r = this.reversed.get(id);
    if (r) return r;
    const b = this.buffers.get(id);
    if (!b) return undefined;
    const out = new AudioBuffer({
      numberOfChannels: b.numberOfChannels,
      length: b.length,
      sampleRate: b.sampleRate,
    });
    for (let c = 0; c < b.numberOfChannels; c++) {
      const src = b.getChannelData(c);
      const dst = out.getChannelData(c);
      for (let i = 0, n = src.length; i < n; i++) dst[i] = src[n - 1 - i];
    }
    this.reversed.set(id, out);
    return out;
  }

  set(id: string, buf: AudioBuffer): void {
    this.buffers.set(id, buf);
    this.reversed.delete(id);
    this.emit();
  }

  remove(id: string): void {
    this.buffers.delete(id);
    this.reversed.delete(id);
    this.emit();
  }

  ids(): string[] {
    return [...this.buffers.keys()];
  }

  onChange(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit() {
    this.listeners.forEach((l) => l());
  }
}

export const library = new Library();
