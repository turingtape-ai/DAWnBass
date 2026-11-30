// ---------------------------------------------------------------------------
// Core data model for DAWnBass. Everything that can be saved lives here.
// ---------------------------------------------------------------------------

export type TrackKind = 'drum' | 'break' | 'bass' | 'sample' | 'fx';

/** Built-in synthesized transition effects (FX tracks). */
export type FxSoundId = 'riser' | 'downlifter' | 'impact' | 'subDrop' | 'reverseCrash';

/** Built-in synthesized drum sounds. */
export type DrumSoundId =
  | 'kick'
  | 'kick808'
  | 'snare'
  | 'snareTight'
  | 'rim'
  | 'clap'
  | 'hatClosed'
  | 'hatOpen'
  | 'ride'
  | 'crash'
  | 'tomLow'
  | 'tomHigh'
  | 'shaker'
  | 'cowbell';

export type BassSynthType = 'reese' | 'sub' | 'wobble' | 'hoover';

export interface BassSynthParams {
  type: BassSynthType;
  cutoff: number; // Hz
  resonance: number; // Q
  detune: number; // cents between saw voices
  drive: number; // 0..1
  glide: number; // seconds
  release: number; // seconds
  lfoRate: number; // Hz, wobble only
  lfoDepth: number; // 0..1, wobble only
  subMix: number; // 0..1 blend of sine sub under the main voice
}

export interface Step {
  on: boolean;
  /** Velocity 0..1 */
  vel: number;
  /** MIDI note number, used by bass tracks */
  note?: number;
  /** Slice index into the track's source buffer, used by break tracks */
  slice?: number;
  /** Play the slice/sample backwards */
  rev?: boolean;
  /** Probability 0..1 of firing; undefined means always */
  prob?: number;
  /** Tie: hold the note into the next step (bass) */
  tie?: boolean;
  /** Ratchet: fire the step this many times within its length (2-4) */
  roll?: number;
  /** Per-step pitch offset in semitones (break/sample/drum tracks) */
  pitch?: number;
}

/** Sidechain-style ducking: this track dips whenever `source` fires. */
export interface Duck {
  source: string; // track id
  amount: number; // 0..1, how far the level dips
  release: number; // seconds to recover
}

export interface Track {
  id: string;
  name: string;
  kind: TrackKind;
  /**
   * What the track plays:
   *  drum   -> DrumSoundId (e.g. "snare")
   *  break  -> sample id ("builtin:amen" or a user sample id)
   *  sample -> sample id
   *  bass   -> unused (see synth)
   */
  source: string;
  color: string;
  gain: number; // 0..1.5
  pan: number; // -1..1
  mute: boolean;
  solo: boolean;
  pitch: number; // semitones
  decay: number; // 0..1 scales sample length (1 = full)
  cutoff: number; // Hz lowpass per track; 20000 = off
  reverbSend: number; // 0..1
  delaySend: number; // 0..1
  /** Break tracks: number of equal slices the source is divided into */
  slices?: number;
  synth?: BassSynthParams;
  /** FX tracks: how many bars a riser/downlifter lasts */
  fxBars?: 1 | 2 | 4 | 8;
  duck?: Duck;
}

export interface Pattern {
  id: string;
  name: string;
  bars: 1 | 2 | 4;
  /** trackId -> steps (length === bars * 16) */
  steps: Record<string, Step[]>;
}

export interface SampleRef {
  id: string;
  name: string;
  /** For user samples, stored in IndexedDB keyed by id. */
  durationSec: number;
  builtin: boolean;
  /** Optional known tempo of the loop, used to time-stretch-by-pitch */
  bpm?: number;
}

export interface FxSettings {
  reverbSize: number; // 0..1
  reverbTone: number; // 0..1  (brightness)
  delayTime: number; // seconds, or 0 for tempo-synced dotted eighth
  delayFeedback: number; // 0..0.9
  masterGain: number; // 0..1.2
  limiter: boolean;
}

export interface Project {
  version: 1;
  name: string;
  bpm: number;
  swing: number; // 0..1, pushes every second 16th late
  tracks: Track[];
  patterns: Pattern[];
  /** Arrangement: ordered list of pattern ids. */
  song: string[];
  samples: SampleRef[];
  fx: FxSettings;
  /** Which pattern is open in the editor. */
  currentPatternId: string;
  /** Loop the current pattern (false = play the song arrangement). */
  patternMode: boolean;
}

// ---------------------------------------------------------------------------
// Tutorials
// ---------------------------------------------------------------------------

export type LessonLevel = 'beginner' | 'intermediate' | 'advanced';

/**
 * A lesson is a sequence of blocks. Text blocks are markdown-ish (paragraphs,
 * **bold**, `code`, bullet lists with "- "). Action blocks let the lesson
 * change the DAW so the learner can hear what is being described.
 */
export type LessonBlock =
  | { type: 'text'; md: string }
  | { type: 'tip'; md: string }
  | { type: 'theory'; title: string; md: string }
  | {
      /** Load a template project into the DAW (replaces the current one). */
      type: 'loadTemplate';
      template: TemplateId;
      label: string;
      /** Optional: switch the UI to this view after loading */
      view?: ViewId;
    }
  | {
      /** Toggle specific steps on an existing track in the current pattern. */
      type: 'setSteps';
      label: string;
      trackName: string;
      /**
       * One character per 16th step, 16 per bar (spaces/pipes are ignored):
       *   'x' = hit, 'g' = ghost (soft hit), '.' = off
       *   break tracks: '0'-'9' and 'a'-'f' = play that slice index
       *   'r' = play slice 0 reversed (break tracks)
       */
      pattern: string;
      /** Bass tracks: MIDI note for every hit (single value) ... */
      note?: number;
      /** ...or one MIDI note per hit, in order (overrides `note`). */
      notes?: number[];
      /** Replace the lane entirely (default) or merge onto existing steps. */
      merge?: boolean;
    }
  | { type: 'setBpm'; bpm: number; label: string }
  | { type: 'goto'; view: ViewId; label: string }
  | {
      /** A small quiz; the learner picks one answer. */
      type: 'quiz';
      question: string;
      choices: string[];
      answer: number;
      explain: string;
    };

export interface Lesson {
  id: string;
  title: string;
  level: LessonLevel;
  minutes: number;
  summary: string;
  blocks: LessonBlock[];
}

export type TemplateId =
  | 'blank'
  | 'twoStep'
  | 'amenJungle'
  | 'liquid'
  | 'neuro'
  | 'halftime'
  | 'jumpUp'
  | 'rollers';

export type ViewId =
  | 'beat'
  | 'chop'
  | 'bass'
  | 'mix'
  | 'song'
  | 'samples'
  | 'learn';

export const STEPS_PER_BAR = 16;
