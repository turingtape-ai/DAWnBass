// Offline render of the song (or looped pattern) to a 16-bit WAV file.

import type { Project } from '../types';
import { Engine } from './engine';
import { patternLength, scheduleStep, stepDuration, swingOffset } from './scheduler';

export interface ExportOptions {
  /** 'song' renders the arrangement; 'pattern' loops the current pattern. */
  mode: 'song' | 'pattern';
  loops?: number; // pattern mode
  tailSeconds?: number;
  sampleRate?: number;
}

export async function renderProject(project: Project, opts: ExportOptions): Promise<AudioBuffer> {
  const sr = opts.sampleRate ?? 44100;
  const stepDur = stepDuration(project.bpm);
  const sequence: string[] =
    opts.mode === 'song' && project.song.length
      ? project.song
      : Array.from({ length: opts.loops ?? 4 }, () => project.currentPatternId);
  const patterns = sequence
    .map((id) => project.patterns.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => !!p);
  const totalSteps = patterns.reduce((n, p) => n + patternLength(p), 0);
  const tail = opts.tailSeconds ?? 2;
  const seconds = totalSteps * stepDur + tail;
  const ctx = new OfflineAudioContext(2, Math.ceil(seconds * sr), sr);
  const engine = new Engine(ctx);
  engine.setProject(project);
  let t = 0.05;
  for (const p of patterns) {
    const len = patternLength(p);
    for (let i = 0; i < len; i++) {
      scheduleStep(engine, project, p, i, t + swingOffset(i, project.swing, stepDur));
      t += stepDur;
    }
  }
  return ctx.startRendering();
}

export function encodeWav(buffer: AudioBuffer): Blob {
  const channels = buffer.numberOfChannels;
  const frames = buffer.length;
  const bytesPerSample = 2;
  const blockAlign = channels * bytesPerSample;
  const dataSize = frames * blockAlign;
  const ab = new ArrayBuffer(44 + dataSize);
  const view = new DataView(ab);
  const writeStr = (o: number, s: string) => {
    for (let i = 0; i < s.length; i++) view.setUint8(o + i, s.charCodeAt(i));
  };
  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);
  const chans = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  let o = 44;
  for (let i = 0; i < frames; i++) {
    for (let c = 0; c < channels; c++) {
      const s = Math.max(-1, Math.min(1, chans[c][i]));
      view.setInt16(o, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      o += 2;
    }
  }
  return new Blob([ab], { type: 'audio/wav' });
}

export function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
