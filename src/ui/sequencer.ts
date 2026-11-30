import type { App } from '../app';
import type { DrumSoundId, Pattern, Step, Track } from '../types';
import { STEPS_PER_BAR } from '../types';
import { DRUM_SOUNDS } from '../audio/drumSynth';
import { noteName } from '../audio/bass';
import { bassTrack, breakTrack, drumTrack, fxTrack, sampleTrack, TRACK_COLORS } from '../model/project';
import { FX_SOUNDS } from '../audio/fx';
import { clearLane, duplicatePattern, emptyPattern, resizePattern, shiftLane } from '../model/patterns';
import { button, el, icons, select, slider, toggle } from './dom';

const VEL_CYCLE = [1, 0.65, 0.35];

export function renderPatternBar(app: App): HTMLElement {
  const p = app.project;
  const cur = app.currentPattern();
  return el(
    'div',
    { class: 'pattern-bar' },
    el(
      'div',
      { class: 'chips', role: 'tablist', 'aria-label': 'Patterns' },
      p.patterns.map((pat) =>
        button(pat.name, () => app.store.commit((proj) => ({ ...proj, currentPatternId: pat.id })), {
          class: `chip${pat.id === cur.id ? ' active' : ''}`,
          role: 'tab',
          'aria-selected': pat.id === cur.id ? 'true' : 'false',
          onDblclick: () => renamePattern(app, pat),
        }),
      ),
      button(icons.plus, () => addPattern(app), { class: 'chip ghost', 'aria-label': 'New pattern', title: 'New pattern (copy of current)' }),
    ),
    el(
      'div',
      { class: 'pattern-tools' },
      select(
        String(cur.bars),
        [
          { value: '1', label: '1 bar' },
          { value: '2', label: '2 bars' },
          { value: '4', label: '4 bars' },
        ],
        (v) => app.updatePattern(cur.id, (pat) => resizePattern(pat, Number(v) as 1 | 2 | 4)),
        { 'aria-label': 'Pattern length' },
      ),
      button('Rename', () => renamePattern(app, cur), { class: 'small' }),
      button(icons.trash, () => deletePattern(app, cur), { class: 'small danger', 'aria-label': 'Delete pattern', disabled: p.patterns.length <= 1 }),
    ),
  );
}

function addPattern(app: App) {
  const cur = app.currentPattern();
  const name = nextName(app.project.patterns.map((x) => x.name));
  const copy = duplicatePattern(cur, app.newId('pat'), name);
  app.store.commit((p) => ({ ...p, patterns: [...p.patterns, copy], currentPatternId: copy.id }));
}

function nextName(existing: string[]): string {
  for (let i = 0; i < 26; i++) {
    const n = String.fromCharCode(65 + i);
    if (!existing.includes(n)) return n;
  }
  return `P${existing.length + 1}`;
}

function renamePattern(app: App, pat: Pattern) {
  const name = prompt('Pattern name', pat.name);
  if (name) app.updatePattern(pat.id, (p) => ({ ...p, name: name.slice(0, 12) }));
}

function deletePattern(app: App, pat: Pattern) {
  if (app.project.patterns.length <= 1) return;
  if (!confirm(`Delete pattern "${pat.name}"?`)) return;
  app.store.commit((p) => {
    const patterns = p.patterns.filter((x) => x.id !== pat.id);
    return {
      ...p,
      patterns,
      song: p.song.filter((id) => id !== pat.id),
      currentPatternId: p.currentPatternId === pat.id ? patterns[0].id : p.currentPatternId,
    };
  });
}

/** Label shown inside a step cell for non-drum tracks. */
function cellLabel(track: Track, s: Step): string {
  if (!s.on) return s.tie ? '–' : '';
  if (track.kind === 'bass') return s.note !== undefined ? noteName(s.note) : '';
  const roll = s.roll && s.roll > 1 ? `×${s.roll}` : '';
  const pitch = s.pitch ? (s.pitch > 0 ? `+${s.pitch}` : String(s.pitch)) : '';
  if (track.kind === 'break') return `${(s.slice ?? 0) + 1}${s.rev ? 'r' : ''}${pitch}${roll}`;
  if (track.kind === 'fx') return FX_SOUNDS.find((f) => f.id === track.source)?.name.slice(0, 3) ?? '';
  return roll || pitch;
}

export interface LaneOptions {
  onTap: (index: number, step: Step) => void;
  label?: (s: Step) => string;
  selected?: (s: Step) => boolean;
}

/** A row of step cells. Cells carry data-step so the playhead can light them. */
export function renderLane(track: Track, lane: Step[], bars: number, opts: LaneOptions): HTMLElement {
  const row = el('div', { class: 'lane', style: { '--n': String(bars * STEPS_PER_BAR), '--c': track.color } });
  lane.forEach((s, i) => {
    const beat = i % 4 === 0;
    const bar = i % STEPS_PER_BAR === 0;
    const cell = button(opts.label ? opts.label(s) : cellLabel(track, s), () => opts.onTap(i, s), {
      class: `cell${s.on ? ' on' : ''}${s.tie && !s.on ? ' tie' : ''}${beat ? ' beat' : ''}${bar ? ' bar' : ''}${opts.selected?.(s) ? ' sel' : ''}`,
      dataset: { step: String(i) },
      style: s.on ? { '--v': String(0.35 + 0.65 * s.vel) } : undefined,
      'aria-label': `Step ${i + 1}${s.on ? ', on' : ''}`,
    });
    row.appendChild(cell);
  });
  return row;
}

export function renderBeatView(app: App): HTMLElement {
  const s = app.store.state;
  const p = s.project;
  const pat = app.currentPattern();
  const selected = p.tracks.find((t) => t.id === s.selectedTrackId) ?? null;

  const rows = p.tracks.map((track) => {
    const lane = pat.steps[track.id] ?? [];
    const head = el(
      'div',
      { class: `track-head${track.id === selected?.id ? ' selected' : ''}`, style: { '--c': track.color } },
      button(track.name, () => app.store.set({ selectedTrackId: track.id === s.selectedTrackId ? null : track.id }), {
        class: 'track-name',
        title: 'Track settings',
      }),
      toggle('M', track.mute, () => app.updateTrack(track.id, { mute: !track.mute }), 'mute'),
      toggle('S', track.solo, () => app.updateTrack(track.id, { solo: !track.solo }), 'solo'),
    );
    const laneEl = renderLane(track, lane, pat.bars, {
      onTap: (i, step) => tapStep(app, pat, track, i, step),
    });
    return el('div', { class: 'track-row' }, head, laneEl);
  });

  const addMenu = el(
    'div',
    { class: 'add-track' },
    el('span', { class: 'muted' }, 'Add track:'),
    button('Drum', () => addDrum(app), { class: 'small' }),
    button('Break', () => app.addTrack(breakTrack(`Break ${p.tracks.filter((t) => t.kind === 'break').length + 1}`)), { class: 'small' }),
    button('Bass', () => app.addTrack(bassTrack(`Bass ${p.tracks.filter((t) => t.kind === 'bass').length + 1}`, 'reese', TRACK_COLORS.reese)), { class: 'small' }),
    button('Sample', () => addSample(app), { class: 'small' }),
    button('FX', () => app.addTrack(fxTrack(`FX ${p.tracks.filter((t) => t.kind === 'fx').length + 1}`)), { class: 'small', title: 'Risers, impacts, sub drops' }),
  );

  return el(
    'section',
    { class: 'view beat' },
    renderPatternBar(app),
    el(
      'div',
      { class: 'edit-mode' },
      el('span', { class: 'muted' }, 'Tap:'),
      toggle('Toggle step', s.editMode === 'step', () => app.store.set({ editMode: 'step' }), 'small'),
      toggle('Cycle velocity', s.editMode === 'vel', () => app.store.set({ editMode: 'vel' }), 'small'),
      toggle('Roll ×2 ×3 ×4', s.editMode === 'roll', () => app.store.set({ editMode: 'roll' }), 'small'),
      el('span', { class: 'hint muted' }, s.editMode === 'roll' ? 'Tap a step to make it fire 2, 3 or 4 times (snare rolls, hat ratchets).' : 'Tap a track name for its settings. Dim cells are softer (ghost) hits.'),
      el(
        'div',
        { class: 'mobile-only swing-inline' },
        slider({
          label: 'Swing',
          min: 0,
          max: 1,
          value: p.swing,
          compact: true,
          format: (v) => `${Math.round(v * 100)}%`,
          onInput: (v) => app.quietPatch((proj) => ({ ...proj, swing: v })),
          onChange: (v) => app.store.commit((proj) => ({ ...proj, swing: v })),
        }),
      ),
    ),
    el('div', { class: 'grid-wrap' }, el('div', { class: 'grid' }, rows)),
    addMenu,
    selected ? renderTrackPanel(app, selected, pat) : null,
  );
}

function tapStep(app: App, pat: Pattern, track: Track, i: number, step: Step) {
  const mode = app.store.state.editMode;
  if (mode === 'roll' && track.kind !== 'bass' && track.kind !== 'fx') {
    if (!step.on) {
      app.setStep(pat.id, track.id, i, { on: true, vel: 1, tie: false, roll: 2, ...defaultsFor(track, pat, i) });
      app.preview(track, { on: true, vel: 1, roll: 2, ...defaultsFor(track, pat, i) });
      return;
    }
    const next = (step.roll ?? 1) >= 4 ? 1 : (step.roll ?? 1) + 1;
    app.setStep(pat.id, track.id, i, { roll: next });
    app.preview(track, { ...step, roll: next });
    return;
  }
  if (mode === 'vel') {
    if (!step.on) {
      app.setStep(pat.id, track.id, i, { on: true, vel: 1, tie: false, ...defaultsFor(track, pat, i) });
      app.preview(track, { on: true, vel: 1, ...defaultsFor(track, pat, i) });
      return;
    }
    const idx = VEL_CYCLE.findIndex((v) => Math.abs(v - step.vel) < 0.01);
    const next = idx === -1 ? 0 : idx + 1;
    if (next >= VEL_CYCLE.length) app.setStep(pat.id, track.id, i, { on: false });
    else {
      app.setStep(pat.id, track.id, i, { vel: VEL_CYCLE[next] });
      app.preview(track, { ...step, vel: VEL_CYCLE[next] });
    }
    return;
  }
  if (step.on) {
    app.setStep(pat.id, track.id, i, { on: false });
  } else {
    const patch: Partial<Step> = { on: true, vel: 1, tie: false, ...defaultsFor(track, pat, i) };
    app.setStep(pat.id, track.id, i, patch);
    app.preview(track, { on: true, vel: 1, ...patch });
  }
}

/** Sensible note/slice for a step that was just switched on. */
export function defaultsFor(track: Track, pat: Pattern, i: number): Partial<Step> {
  if (track.kind === 'bass') {
    const lane = pat.steps[track.id] ?? [];
    const last = [...lane.slice(0, i)].reverse().find((s) => s.on && s.note !== undefined) ?? lane.find((s) => s.on && s.note !== undefined);
    return { note: last?.note ?? (track.source === 'sub' ? 29 : 41) };
  }
  if (track.kind === 'break') {
    const slices = track.slices ?? 16;
    // Default to the slice that would play at this position in a straight replay.
    const stepsPerSlice = Math.max(1, Math.round((pat.bars * STEPS_PER_BAR * 2) / slices / pat.bars));
    return { slice: Math.floor(i / stepsPerSlice) % slices };
  }
  return {};
}

function addDrum(app: App) {
  const dlg = el('dialog', { class: 'dialog' }) as HTMLDialogElement;
  const close = () => {
    dlg.close();
    dlg.remove();
  };
  const colors = Object.values(TRACK_COLORS);
  dlg.append(
    el('div', { class: 'dialog-head' }, el('h2', {}, 'Add a drum track'), button(icons.close, close, { class: 'icon-btn', 'aria-label': 'Close' })),
    el('p', { class: 'muted' }, 'Tap a sound to hear it; tap "Add" to give it a lane.'),
    el(
      'div',
      { class: 'sound-grid' },
      DRUM_SOUNDS.map((d, i) => {
        const t = drumTrack(d.name, d.id as DrumSoundId, colors[i % colors.length]);
        return el(
          'div',
          { class: 'sound-item', style: { '--c': t.color } },
          button(d.name, () => app.engine.previewBuffer(`drum:${d.id}`), { class: 'sound-name' }),
          button('Add', () => {
            app.addTrack(t);
            close();
          }, { class: 'small' }),
        );
      }),
    ),
  );
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });
  document.body.appendChild(dlg);
  dlg.showModal();
}

function addSample(app: App) {
  const user = app.project.samples.filter((s) => !s.builtin);
  if (!user.length) {
    app.store.toast('Import a sample first (Samples view)');
    app.setView('samples');
    return;
  }
  const ref = user[user.length - 1];
  app.addTrack(sampleTrack(ref.name.slice(0, 14), ref.id));
}

export function renderTrackPanel(app: App, track: Track, pat: Pattern): HTMLElement {
  const q = (patch: Partial<Track>) => app.updateTrack(track.id, patch, { quiet: true });
  const c = (patch: Partial<Track>) => app.updateTrack(track.id, patch);
  const nameInput = el('input', { type: 'text', value: track.name, class: 'track-rename', 'aria-label': 'Track name' }) as HTMLInputElement;
  nameInput.addEventListener('change', () => c({ name: nameInput.value.slice(0, 16) || track.name }));

  const sourceRow =
    track.kind === 'drum'
      ? select(
          track.source,
          DRUM_SOUNDS.map((d) => ({ value: d.id, label: d.name })),
          (v) => {
            c({ source: v });
            app.preview({ ...track, source: v });
          },
          { 'aria-label': 'Drum sound' },
        )
      : track.kind === 'break' || track.kind === 'sample'
        ? select(
            track.source,
            app.project.samples.map((smp) => ({ value: smp.id, label: smp.name })),
            (v) => c({ source: v }),
            { 'aria-label': 'Sample source' },
          )
        : track.kind === 'fx'
          ? el(
              'span',
              { class: 'fx-controls' },
              select(
                track.source,
                FX_SOUNDS.map((f) => ({ value: f.id, label: f.name })),
                (v) => {
                  c({ source: v });
                  app.preview({ ...track, source: v });
                },
                { 'aria-label': 'Effect sound' },
              ),
              FX_SOUNDS.find((f) => f.id === track.source)?.usesBars
                ? select(
                    String(track.fxBars ?? 4),
                    [1, 2, 4, 8].map((n) => ({ value: String(n), label: `${n} bar${n > 1 ? 's' : ''}` })),
                    (v) => c({ fxBars: Number(v) as 1 | 2 | 4 | 8 }),
                    { 'aria-label': 'Effect length' },
                  )
                : null,
            )
          : el('span', { class: 'muted' }, 'Edit the synth in the Bass view');
  const others = app.project.tracks.filter((t) => t.id !== track.id && t.kind !== 'fx');
  const duck = track.duck;
  const sidechain =
    track.kind === 'fx'
      ? null
      : el(
          'div',
          { class: 'sidechain' },
          el('span', { class: 'muted' }, 'Sidechain: duck when'),
          select(
            duck?.source ?? '',
            [{ value: '', label: 'nothing' }, ...others.map((t) => ({ value: t.id, label: `${t.name} hits` }))],
            (v) => c({ duck: v ? { source: v, amount: duck?.amount ?? 0.45, release: duck?.release ?? 0.15 } : undefined }),
            { 'aria-label': 'Sidechain source' },
          ),
          duck
            ? slider({ label: 'Amount', min: 0, max: 1, value: duck.amount, compact: true, format: pct, onInput: (v) => q({ duck: { ...duck, amount: v } }), onChange: (v) => c({ duck: { ...duck, amount: v } }) })
            : null,
          duck
            ? slider({ label: 'Release', min: 0.02, max: 0.6, value: duck.release, compact: true, format: (v) => `${Math.round(v * 1000)} ms`, onInput: (v) => q({ duck: { ...duck, release: v } }), onChange: (v) => c({ duck: { ...duck, release: v } }) })
            : null,
        );

  return el(
    'div',
    { class: 'track-panel', style: { '--c': track.color } },
    el(
      'div',
      { class: 'panel-head' },
      nameInput,
      sourceRow,
      button('Preview', () => app.preview(track, { on: true, vel: 1, ...defaultsFor(track, pat, 0) }), { class: 'small' }),
      el('span', { class: 'spacer' }),
      button('Clear lane', () => app.updatePattern(pat.id, (p) => clearLane(p, track.id)), { class: 'small' }),
      button(icons.left, () => app.updatePattern(pat.id, (p) => shiftLane(p, track.id, -1)), { class: 'small', 'aria-label': 'Shift lane left' }),
      button(icons.right, () => app.updatePattern(pat.id, (p) => shiftLane(p, track.id, 1)), { class: 'small', 'aria-label': 'Shift lane right' }),
      button('Remove track', () => confirm(`Remove "${track.name}"?`) && app.removeTrack(track.id), { class: 'small danger' }),
    ),
    el(
      'div',
      { class: 'sliders' },
      slider({ label: 'Volume', min: 0, max: 1.5, value: track.gain, format: pct, onInput: (v) => q({ gain: v }), onChange: (v) => c({ gain: v }) }),
      slider({ label: 'Pan', min: -1, max: 1, value: track.pan, format: panFmt, onInput: (v) => q({ pan: v }), onChange: (v) => c({ pan: v }) }),
      slider({ label: 'Pitch', min: -24, max: 24, step: 1, value: track.pitch, format: (v) => `${v > 0 ? '+' : ''}${v} st`, onInput: (v) => q({ pitch: v }), onChange: (v) => c({ pitch: v }) }),
      track.kind !== 'bass' && track.kind !== 'fx'
        ? slider({ label: 'Decay', min: 0, max: 1, value: track.decay, format: pct, onInput: (v) => q({ decay: v }), onChange: (v) => c({ decay: v }) })
        : null,
      slider({ label: 'Low-pass', min: 60, max: 20000, log: true, value: track.cutoff, format: hz, onInput: (v) => q({ cutoff: v }), onChange: (v) => c({ cutoff: v }) }),
      slider({ label: 'Reverb', min: 0, max: 1, value: track.reverbSend, format: pct, onInput: (v) => q({ reverbSend: v }), onChange: (v) => c({ reverbSend: v }) }),
      slider({ label: 'Delay', min: 0, max: 1, value: track.delaySend, format: pct, onInput: (v) => q({ delaySend: v }), onChange: (v) => c({ delaySend: v }) }),
    ),
    sidechain,
  );
}

export const pct = (v: number) => `${Math.round(v * 100)}%`;
export const panFmt = (v: number) => (Math.abs(v) < 0.02 ? 'C' : v < 0 ? `L${Math.round(-v * 100)}` : `R${Math.round(v * 100)}`);
export const hz = (v: number) => (v >= 19500 ? 'off' : v >= 1000 ? `${(v / 1000).toFixed(1)} kHz` : `${Math.round(v)} Hz`);

export function newEmptyPattern(app: App): Pattern {
  return emptyPattern(app.newId('pat'), nextName(app.project.patterns.map((x) => x.name)), app.project.tracks);
}
