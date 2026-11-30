import type { Project } from '../types';
import { BUILTIN_SAMPLES } from '../audio/library';
import { conformPattern } from './patterns';

const KEY = 'dawnbass:project:v1';

export function saveProjectLocal(p: Project): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(p));
  } catch {
    /* quota or private mode */
  }
}

export function loadProjectLocal(): Project | null {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    return sanitizeProject(JSON.parse(raw));
  } catch {
    return null;
  }
}

export function clearProjectLocal(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* ignore */
  }
}

/** Validate/repair a project loaded from storage or a file. Throws if hopeless. */
export function sanitizeProject(raw: unknown): Project {
  if (!raw || typeof raw !== 'object') throw new Error('Not a project file');
  const p = raw as Partial<Project>;
  if (!Array.isArray(p.tracks) || !Array.isArray(p.patterns) || p.patterns.length === 0) {
    throw new Error('Project is missing tracks or patterns');
  }
  const tracks = p.tracks;
  const patterns = p.patterns.map((pat) => conformPattern({ ...pat, bars: ([1, 2, 4].includes(pat.bars) ? pat.bars : 1) as 1 | 2 | 4 }, tracks));
  const ids = new Set(patterns.map((x) => x.id));
  const song = (p.song ?? []).filter((id) => ids.has(id));
  const samples = [...BUILTIN_SAMPLES, ...(p.samples ?? []).filter((s) => !s.builtin)];
  return {
    version: 1,
    name: p.name ?? 'Untitled',
    bpm: clamp(p.bpm ?? 174, 60, 220),
    swing: clamp(p.swing ?? 0, 0, 1),
    tracks,
    patterns,
    song,
    samples,
    fx: {
      reverbSize: 0.45,
      reverbTone: 0.5,
      delayTime: 0,
      delayFeedback: 0.35,
      masterGain: 0.9,
      limiter: true,
      ...(p.fx ?? {}),
    },
    currentPatternId: ids.has(p.currentPatternId ?? '') ? p.currentPatternId! : patterns[0].id,
    patternMode: p.patternMode ?? true,
  };
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Number.isFinite(v) ? v : lo));
}

export function projectToJson(p: Project): string {
  return JSON.stringify(p, null, 2);
}
