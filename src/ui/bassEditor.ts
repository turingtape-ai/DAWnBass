import type { App } from '../app';
import type { BassSynthParams, BassSynthType, Pattern, Step, Track } from '../types';
import { STEPS_PER_BAR } from '../types';
import { DEFAULT_BASS, NOTE_NAMES, noteName } from '../audio/bass';
import { holdLength } from '../audio/scheduler';
import { bassTrack, TRACK_COLORS } from '../model/project';
import { clearLane } from '../model/patterns';
import { button, el, select, slider, toggle } from './dom';
import { hz, pct, renderPatternBar } from './sequencer';

const SCALES: Record<string, { name: string; steps: number[] }> = {
  minor: { name: 'Natural minor', steps: [0, 2, 3, 5, 7, 8, 10] },
  phrygian: { name: 'Phrygian', steps: [0, 1, 3, 5, 7, 8, 10] },
  minorPent: { name: 'Minor pentatonic', steps: [0, 3, 5, 7, 10] },
  harmMinor: { name: 'Harmonic minor', steps: [0, 2, 3, 5, 7, 8, 11] },
  major: { name: 'Major', steps: [0, 2, 4, 5, 7, 9, 11] },
  chromatic: { name: 'All notes', steps: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11] },
};

const ui = { trackId: null as string | null, tieMode: false, root: 5, scale: 'minor', low: 24, high: 50, paramsOpen: false };

export function renderBassView(app: App): HTMLElement {
  const p = app.project;
  const pat = app.currentPattern();
  const basses = p.tracks.filter((t) => t.kind === 'bass');
  const track = basses.find((t) => t.id === ui.trackId) ?? basses[0];
  if (!track) {
    return el(
      'section',
      { class: 'view bass' },
      el('h2', {}, 'Bass'),
      el('p', { class: 'muted' }, 'No bass track in this project.'),
      button('Add a Reese', () => app.addTrack(bassTrack('Reese', 'reese', TRACK_COLORS.reese)), {}),
    );
  }
  ui.trackId = track.id;
  const synth = track.synth ?? DEFAULT_BASS.reese;
  const lane = pat.steps[track.id] ?? [];

  const setSynth = (patch: Partial<BassSynthParams>, quiet = false) => app.updateTrack(track.id, { synth: { ...synth, ...patch } }, { quiet });

  const head = el(
    'div',
    { class: 'bass-head' },
    el(
      'div',
      { class: 'chips' },
      basses.map((b) =>
        button(b.name, () => {
          ui.trackId = b.id;
          app.store.set({});
        }, { class: `chip${b.id === track.id ? ' active' : ''}`, style: { '--c': b.color } }),
      ),
      button('+', () => app.addTrack(bassTrack(`Bass ${basses.length + 1}`, 'reese', TRACK_COLORS.reese)), { class: 'chip ghost', 'aria-label': 'Add bass track' }),
    ),
    select(
      synth.type,
      (['sub', 'reese', 'wobble', 'hoover'] as BassSynthType[]).map((t) => ({ value: t, label: t[0].toUpperCase() + t.slice(1) })),
      (v) => app.updateTrack(track.id, { source: v, synth: { ...DEFAULT_BASS[v] } }),
      { 'aria-label': 'Synth type' },
    ),
  );

  const params = el(
    'div',
    { class: 'sliders' },
    slider({ label: 'Cutoff', min: 60, max: 12000, log: true, value: synth.cutoff, format: hz, onInput: (v) => setSynth({ cutoff: v }, true), onChange: (v) => setSynth({ cutoff: v }) }),
    slider({ label: 'Resonance', min: 0.2, max: 12, value: synth.resonance, format: (v) => v.toFixed(1), onInput: (v) => setSynth({ resonance: v }, true), onChange: (v) => setSynth({ resonance: v }) }),
    slider({ label: 'Detune', min: 0, max: 60, step: 1, value: synth.detune, format: (v) => `${v} ct`, onInput: (v) => setSynth({ detune: v }, true), onChange: (v) => setSynth({ detune: v }) }),
    slider({ label: 'Drive', min: 0, max: 1, value: synth.drive, format: pct, onInput: (v) => setSynth({ drive: v }, true), onChange: (v) => setSynth({ drive: v }) }),
    slider({ label: 'Sub layer', min: 0, max: 1, value: synth.subMix, format: pct, onInput: (v) => setSynth({ subMix: v }, true), onChange: (v) => setSynth({ subMix: v }) }),
    slider({ label: 'Glide', min: 0, max: 0.4, value: synth.glide, format: (v) => `${Math.round(v * 1000)} ms`, onInput: (v) => setSynth({ glide: v }, true), onChange: (v) => setSynth({ glide: v }) }),
    slider({ label: 'Release', min: 0.02, max: 1, value: synth.release, format: (v) => `${Math.round(v * 1000)} ms`, onInput: (v) => setSynth({ release: v }, true), onChange: (v) => setSynth({ release: v }) }),
    synth.type === 'wobble'
      ? slider({ label: 'Wobble rate', min: 0.25, max: 16, log: true, value: synth.lfoRate, format: (v) => `${v.toFixed(2)} Hz`, onInput: (v) => setSynth({ lfoRate: v }, true), onChange: (v) => setSynth({ lfoRate: v }) })
      : null,
    synth.type === 'wobble'
      ? slider({ label: 'Wobble depth', min: 0, max: 1, value: synth.lfoDepth, format: pct, onInput: (v) => setSynth({ lfoDepth: v }, true), onChange: (v) => setSynth({ lfoDepth: v }) })
      : null,
    slider({ label: 'Volume', min: 0, max: 1.5, value: track.gain, format: pct, onInput: (v) => app.updateTrack(track.id, { gain: v }, { quiet: true }), onChange: (v) => app.updateTrack(track.id, { gain: v }) }),
    slider({ label: 'Pitch', min: -24, max: 24, step: 1, value: track.pitch, format: (v) => `${v > 0 ? '+' : ''}${v} st`, onInput: (v) => app.updateTrack(track.id, { pitch: v }, { quiet: true }), onChange: (v) => app.updateTrack(track.id, { pitch: v }) }),
  );

  // Audition keys: one octave from the root
  const keys = el(
    'div',
    { class: 'keys' },
    Array.from({ length: 13 }, (_, i) => 24 + ui.root + i).map((n) =>
      button(noteName(n), () => app.engine.previewBass(synth, n + track.pitch), {
        class: `key${NOTE_NAMES[n % 12].includes('#') ? ' black' : ''}`,
      }),
    ),
  );

  const scaleRow = el(
    'div',
    { class: 'scale-row' },
    el('span', { class: 'muted' }, 'Key:'),
    select(
      String(ui.root),
      NOTE_NAMES.map((n, i) => ({ value: String(i), label: n })),
      (v) => {
        ui.root = Number(v);
        app.store.set({});
      },
      { 'aria-label': 'Root note' },
    ),
    select(
      ui.scale,
      Object.entries(SCALES).map(([k, s]) => ({ value: k, label: s.name })),
      (v) => {
        ui.scale = v;
        app.store.set({});
      },
      { 'aria-label': 'Scale' },
    ),
    toggle('Tie mode', ui.tieMode, () => {
      ui.tieMode = !ui.tieMode;
      app.store.set({});
    }, 'small'),
    button('Octave −', () => transpose(app, pat, track, -12), { class: 'small' }),
    button('Octave +', () => transpose(app, pat, track, 12), { class: 'small' }),
    button('Clear', () => app.updatePattern(pat.id, (x) => clearLane(x, track.id)), { class: 'small' }),
  );

  const rollWrap = el('div', { class: 'roll-wrap' }, renderRoll(app, pat, track, lane));
  // Scroll the roll so the notes (or the key's root octave) are in view.
  requestAnimationFrame(() => {
    const target = (rollWrap.querySelector('.rcell.on') as HTMLElement | null) ?? (rollWrap.querySelector('.roll-row.root') as HTMLElement | null);
    if (!target) return;
    const row = target.closest('.roll-row') as HTMLElement | null;
    if (row) rollWrap.scrollTop = Math.max(0, row.offsetTop - rollWrap.clientHeight / 2);
  });
  const paramsBox = el('details', { class: 'synth-params', open: window.innerWidth >= 900 || ui.paramsOpen }, el('summary', {}, `${synth.type[0].toUpperCase() + synth.type.slice(1)} synth settings`), params);
  paramsBox.addEventListener('toggle', () => {
    ui.paramsOpen = (paramsBox as HTMLDetailsElement).open;
  });

  return el(
    'section',
    { class: 'view bass', style: { '--c': track.color } },
    head,
    paramsBox,
    keys,
    renderPatternBar(app),
    scaleRow,
    el('p', { class: 'muted hint' }, ui.tieMode ? 'Tie mode: tap a column to extend the previous note through that step.' : 'Tap a cell to place a note; tap it again to remove it. Highlighted rows are in key.'),
    rollWrap,
  );
}

function transpose(app: App, pat: Pattern, track: Track, by: number) {
  app.updatePattern(pat.id, (x) => ({
    ...x,
    steps: { ...x.steps, [track.id]: (x.steps[track.id] ?? []).map((s) => (s.on && s.note !== undefined ? { ...s, note: Math.min(96, Math.max(12, s.note + by)) } : s)) },
  }));
}

function renderRoll(app: App, pat: Pattern, track: Track, lane: Step[]): HTMLElement {
  const steps = pat.bars * STEPS_PER_BAR;
  const scale = SCALES[ui.scale] ?? SCALES.minor;
  const inKey = (n: number) => scale.steps.includes((((n - ui.root) % 12) + 12) % 12);
  const roll = el('div', { class: 'roll', style: { '--n': String(steps) } });
  // Rows top (high) to bottom (low)
  for (let n = ui.high; n >= ui.low; n--) {
    const isRoot = (((n - ui.root) % 12) + 12) % 12 === 0;
    const row = el('div', { class: `roll-row${inKey(n) ? ' inkey' : ''}${isRoot ? ' root' : ''}${NOTE_NAMES[n % 12].includes('#') ? ' black' : ''}` });
    row.appendChild(el('div', { class: 'roll-key' }, noteName(n)));
    for (let i = 0; i < steps; i++) {
      const s = lane[i];
      const on = s?.on && s.note === n;
      const held = on ? holdLength(lane, i) : 0;
      // Is this cell covered by a tie from an earlier note at this pitch?
      let covered = false;
      if (!on && s?.tie) {
        for (let j = i - 1; j >= 0; j--) {
          if (lane[j].on) {
            covered = lane[j].note === n;
            break;
          }
          if (!lane[j].tie) break;
        }
      }
      const cell = button('', () => tapRoll(app, pat, track, i, n), {
        class: `rcell${on ? ' on' : ''}${covered ? ' covered' : ''}${i % 4 === 0 ? ' beat' : ''}${i % STEPS_PER_BAR === 0 ? ' bar' : ''}`,
        dataset: { step: String(i) },
        style: on ? { '--hold': String(held) } : undefined,
        'aria-label': `${noteName(n)} step ${i + 1}${on ? ' on' : ''}`,
      });
      row.appendChild(cell);
    }
    roll.appendChild(row);
  }
  return roll;
}

function tapRoll(app: App, pat: Pattern, track: Track, i: number, n: number) {
  const lane = pat.steps[track.id] ?? [];
  const s = lane[i];
  if (ui.tieMode) {
    if (s.on) return; // can't tie a step that starts a note
    app.setStep(pat.id, track.id, i, { tie: !s.tie });
    return;
  }
  if (s.on && s.note === n) {
    app.setStep(pat.id, track.id, i, { on: false });
  } else {
    app.setStep(pat.id, track.id, i, { on: true, vel: s.on ? s.vel : 1, note: n, tie: false });
    app.engine.previewBass(track.synth ?? DEFAULT_BASS.reese, n + track.pitch);
  }
}
