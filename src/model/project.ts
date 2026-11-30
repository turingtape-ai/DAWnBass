import type { BassSynthType, DrumSoundId, FxSoundId, FxSettings, Pattern, Project, TemplateId, Track } from '../types';
import { DEFAULT_BASS } from '../audio/bass';
import { BUILTIN_BREAK_ID, BUILTIN_SAMPLES } from '../audio/library';
import { applyLane, emptyPattern, parseLane } from './patterns';

let counter = 0;
export function uid(prefix = 'id'): string {
  counter = (counter + 1) % 1e6;
  return `${prefix}_${Date.now().toString(36)}${counter.toString(36)}`;
}

export const TRACK_COLORS = {
  kick: '#ff5d5d',
  snare: '#ffb347',
  hats: '#ffe15d',
  openHat: '#c7f464',
  ride: '#5df2c2',
  crash: '#5dc9ff',
  cowbell: '#ffa15d',
  break: '#ff7ad9',
  sub: '#9d7bff',
  reese: '#6d8cff',
  sample: '#b0b8c4',
  fx: '#e0e6ff',
};

export const DEFAULT_FX: FxSettings = {
  reverbSize: 0.45,
  reverbTone: 0.5,
  delayTime: 0,
  delayFeedback: 0.35,
  masterGain: 0.9,
  limiter: true,
};

function baseTrack(partial: Partial<Track> & Pick<Track, 'name' | 'kind' | 'source' | 'color'>): Track {
  return {
    id: uid('trk'),
    gain: 0.8,
    pan: 0,
    mute: false,
    solo: false,
    pitch: 0,
    decay: 1,
    cutoff: 20000,
    reverbSend: 0,
    delaySend: 0,
    ...partial,
  };
}

export function drumTrack(name: string, sound: DrumSoundId, color: string, extra: Partial<Track> = {}): Track {
  return baseTrack({ name, kind: 'drum', source: sound, color, ...extra });
}

export function breakTrack(name: string, source = BUILTIN_BREAK_ID, extra: Partial<Track> = {}): Track {
  return baseTrack({ name, kind: 'break', source, color: TRACK_COLORS.break, slices: 16, gain: 0.85, ...extra });
}

export function bassTrack(name: string, type: BassSynthType, color: string, extra: Partial<Track> = {}): Track {
  return baseTrack({ name, kind: 'bass', source: type, color, synth: { ...DEFAULT_BASS[type] }, ...extra });
}

export function fxTrack(name: string, sound: FxSoundId = 'riser', extra: Partial<Track> = {}): Track {
  return baseTrack({ name, kind: 'fx', source: sound, color: TRACK_COLORS.fx, fxBars: 4, gain: 0.7, reverbSend: 0.25, ...extra });
}

export function sampleTrack(name: string, source: string, extra: Partial<Track> = {}): Track {
  return baseTrack({ name, kind: 'sample', source, color: TRACK_COLORS.sample, ...extra });
}

/** The standard kit every template starts from. Track names are stable: tutorials refer to them. */
export function standardTracks(): Track[] {
  const kick = drumTrack('Kick', 'kick', TRACK_COLORS.kick, { gain: 0.9 });
  return [
    kick,
    drumTrack('Snare', 'snare', TRACK_COLORS.snare, { gain: 0.85, reverbSend: 0.12 }),
    drumTrack('Hats', 'hatClosed', TRACK_COLORS.hats, { gain: 0.5, pan: 0.2 }),
    drumTrack('Open Hat', 'hatOpen', TRACK_COLORS.openHat, { gain: 0.45, pan: 0.25 }),
    drumTrack('Ride', 'ride', TRACK_COLORS.ride, { gain: 0.35, pan: -0.3 }),
    drumTrack('Crash', 'crash', TRACK_COLORS.crash, { gain: 0.5, reverbSend: 0.2 }),
    drumTrack('Cowbell', 'cowbell', TRACK_COLORS.cowbell, { gain: 0.5, pan: -0.2 }),
    breakTrack('Break'),
    bassTrack('Sub', 'sub', TRACK_COLORS.sub, { gain: 0.9, duck: { source: kick.id, amount: 0.45, release: 0.15 } }),
    bassTrack('Reese', 'reese', TRACK_COLORS.reese, { gain: 0.55, cutoff: 6000, duck: { source: kick.id, amount: 0.3, release: 0.12 } }),
    fxTrack('FX'),
  ];
}

interface LaneSpec {
  track: string;
  lane: string;
  note?: number;
  notes?: number[];
}

function buildPattern(name: string, tracks: Track[], lanes: LaneSpec[], bars: 1 | 2 | 4 = 1): Pattern {
  let p = emptyPattern(uid('pat'), name, tracks, bars);
  for (const spec of lanes) {
    const t = tracks.find((x) => x.name === spec.track);
    if (!t) continue;
    p = applyLane(p, t.id, parseLane(spec.lane, { note: spec.note, notes: spec.notes }));
  }
  return p;
}

export interface TemplateInfo {
  id: TemplateId;
  name: string;
  bpm: number;
  blurb: string;
}

export const TEMPLATES: TemplateInfo[] = [
  { id: 'blank', name: 'Blank kit', bpm: 174, blurb: 'The standard kit, nothing programmed. Start from zero.' },
  { id: 'twoStep', name: 'Two-step', bpm: 174, blurb: 'The backbone of modern drum & bass: kick on 1, snares on 2 and 4.' },
  { id: 'amenJungle', name: 'Amen jungle', bpm: 165, blurb: 'Chopped break, rolling ride, sub underneath. 1994 energy.' },
  { id: 'liquid', name: 'Liquid', bpm: 172, blurb: 'Soft 16th hats, ghost notes, melodic root-fifth sub.' },
  { id: 'neuro', name: 'Neurofunk', bpm: 174, blurb: 'Dark, driven Reese, tight drums, off-beat kicks.' },
  { id: 'halftime', name: 'Half-time', bpm: 170, blurb: 'Snare on 3, wobble bass, 85 BPM feel at 170.' },
  { id: 'jumpUp', name: 'Jump-up', bpm: 175, blurb: 'Hooky mid-range bass riff over a simple two-step.' },
  { id: 'rollers', name: 'Rollers', bpm: 174, blurb: 'Hypnotic, steady, long sub notes, ride on the off-beats.' },
];

export function createProject(template: TemplateId = 'twoStep'): Project {
  const info = TEMPLATES.find((t) => t.id === template) ?? TEMPLATES[1];
  const tracks = standardTracks();
  const patterns: Pattern[] = [];
  const P = (name: string, lanes: LaneSpec[]) => patterns.push(buildPattern(name, tracks, lanes));
  const reese = tracks.find((t) => t.name === 'Reese')!;

  switch (template) {
    case 'blank':
      P('A', []);
      break;
    case 'twoStep':
      P('A', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.x.' },
        { track: 'Crash', lane: 'x...............' },
        { track: 'Sub', lane: 'x.t.t.t.t.x.t.t.', note: 29 },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.........x..x..' },
        { track: 'Snare', lane: '....x..g....x..g' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.xx' },
        { track: 'Open Hat', lane: '......x.........' },
        { track: 'Sub', lane: 'x.t.t.t.t.x.t.x.', notes: [29, 29, 31] },
      ]);
      break;
    case 'amenJungle':
      P('A', [
        { track: 'Break', lane: '0.1.2.3.4.5.6.7.' },
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
      ]);
      P('B', [
        { track: 'Break', lane: '0.1.4.1.2.5.r.7.' },
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....g.......g...' },
        { track: 'Sub', lane: 'x.t.t.t.t.x.t.t.', notes: [29, 32] },
      ]);
      P('Fill', [
        { track: 'Break', lane: '0.1.2.3.4.5.7777' },
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '............xxxx' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
        { track: 'FX', lane: 'x...............' },
      ]);
      // The fill's riser is one bar long and lands on the impact that opens B.
      tracks.find((t) => t.name === 'FX')!.fxBars = 1;
      {
        const impact = fxTrack('Impact', 'impact', { gain: 0.8 });
        tracks.push(impact);
        for (const pat of patterns) pat.steps[impact.id] = parseLane('................');
        patterns[1].steps[impact.id] = parseLane('x...............');
      }
      break;
    case 'liquid':
      P('A', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: 'xgxgxgxgxgxgxgxg' },
        { track: 'Ride', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.x.t.x.t.', notes: [33, 36, 31] },
        { track: 'Reese', lane: '....x.......x...', notes: [45, 43] },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.........x....x' },
        { track: 'Snare', lane: '....x..g....x...' },
        { track: 'Hats', lane: 'xgxgxgxgxgxgxgxg' },
        { track: 'Ride', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.x.t.x.t.', notes: [33, 36, 40] },
        { track: 'Reese', lane: '....x.......x...', notes: [48, 43] },
      ]);
      reese.gain = 0.4;
      reese.synth = { ...reese.synth!, cutoff: 1400, drive: 0.25, detune: 10 };
      reese.reverbSend = 0.2;
      break;
    case 'neuro':
      P('A', [
        { track: 'Kick', lane: 'x.........x..x..' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.x.' },
        { track: 'Sub', lane: 'x.t.t.t.t.x.t.t.', note: 29 },
        { track: 'Reese', lane: 'x..x..x...x.x...', notes: [41, 41, 44, 41, 39] },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.........x..x..' },
        { track: 'Snare', lane: '....x.......x.g.' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.xx' },
        { track: 'Sub', lane: 'x.t.t.t.t.x.t.t.', notes: [29, 32] },
        { track: 'Reese', lane: 'x..x..x.x.x.x.x.', notes: [41, 41, 44, 46, 41, 39, 41] },
      ]);
      reese.gain = 0.6;
      reese.synth = { ...reese.synth!, cutoff: 650, drive: 0.7, detune: 22, resonance: 3 };
      break;
    case 'halftime':
      P('A', [
        { track: 'Kick', lane: 'x...............' },
        { track: 'Snare', lane: '........x.......' },
        { track: 'Hats', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
        { track: 'Reese', lane: 'x.t.t.t.t.t.t.t.', note: 41 },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.....x.........' },
        { track: 'Snare', lane: '........x.....g.' },
        { track: 'Hats', lane: '..x...x...x...xx' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.x.t.', notes: [29, 27] },
        { track: 'Reese', lane: 'x.t.t.t.t.t.x.t.', notes: [41, 39] },
      ]);
      reese.source = 'wobble';
      reese.synth = { ...DEFAULT_BASS.wobble };
      reese.gain = 0.55;
      break;
    case 'jumpUp':
      P('A', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
        { track: 'Reese', lane: 'x.x...x.x...x...', notes: [41, 41, 44, 41, 46] },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: '..x...x...x...x.' },
        { track: 'Open Hat', lane: '..............x.' },
        { track: 'Cowbell', lane: 'x...x...x...x...' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
        { track: 'Reese', lane: 'x.x...x.x...x.x.', notes: [41, 41, 44, 41, 46, 48] },
      ]);
      reese.gain = 0.65;
      reese.synth = { ...reese.synth!, cutoff: 2200, drive: 0.6, detune: 8, resonance: 4, release: 0.05, subMix: 0.2 };
      break;
    case 'rollers':
    default:
      P('A', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x...' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.x.' },
        { track: 'Ride', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 29 },
        { track: 'Reese', lane: 'x.t.t.t.t.t.t.t.', note: 41 },
      ]);
      P('B', [
        { track: 'Kick', lane: 'x.........x.....' },
        { track: 'Snare', lane: '....x.......x..g' },
        { track: 'Hats', lane: 'x.x.x.x.x.x.x.x.' },
        { track: 'Ride', lane: '..x...x...x...x.' },
        { track: 'Sub', lane: 'x.t.t.t.t.t.t.t.', note: 27 },
        { track: 'Reese', lane: 'x.t.t.t.t.t.t.t.', note: 39 },
      ]);
      reese.gain = 0.45;
      break;
  }

  const song = patterns.length >= 2 ? [patterns[0].id, patterns[0].id, patterns[0].id, patterns[1].id] : [patterns[0].id];
  if (patterns.length >= 3) song.splice(3, 1, patterns[2].id, patterns[1].id);

  return {
    version: 1,
    name: info.name,
    bpm: info.bpm,
    swing: 0,
    tracks,
    patterns,
    song,
    samples: [...BUILTIN_SAMPLES],
    fx: { ...DEFAULT_FX },
    currentPatternId: patterns[0].id,
    patternMode: true,
  };
}
