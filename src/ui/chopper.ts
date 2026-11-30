import type { App } from '../app';
import type { Step, Track } from '../types';
import { STEPS_PER_BAR } from '../types';
import { library } from '../audio/library';
import { stepDuration } from '../audio/scheduler';
import { breakTrack } from '../model/project';
import { clearLane } from '../model/patterns';
import { button, el, select, toggle } from './dom';
import { renderLane, renderPatternBar } from './sequencer';

// Chopper UI state lives outside the store: it is not part of the project.
const ui = { selectedSlice: 0, reverse: false, pitch: 0, trackId: null as string | null };
const PITCHES = [-12, -7, -5, -3, 0, 3, 5, 7, 12];

export function renderChopView(app: App): HTMLElement {
  const p = app.project;
  const pat = app.currentPattern();
  const breaks = p.tracks.filter((t) => t.kind === 'break');
  const track = breaks.find((t) => t.id === ui.trackId) ?? breaks[0];
  if (!track) {
    return el(
      'section',
      { class: 'view chop' },
      el('h2', {}, 'Break chopper'),
      el('p', { class: 'muted' }, 'No break track in this project yet.'),
      button('Add a break track', () => app.addTrack(breakTrack('Break')), {}),
    );
  }
  ui.trackId = track.id;
  const slices = track.slices ?? 16;
  if (ui.selectedSlice >= slices) ui.selectedSlice = 0;
  const lane = pat.steps[track.id] ?? [];
  const ref = p.samples.find((s) => s.id === track.source);
  const buf = library.get(track.source);

  const header = el(
    'div',
    { class: 'chop-head' },
    breaks.length > 1
      ? select(
          track.id,
          breaks.map((b) => ({ value: b.id, label: b.name })),
          (v) => {
            ui.trackId = v;
            app.store.set({});
          },
          { 'aria-label': 'Break track' },
        )
      : el('h2', {}, track.name),
    select(
      track.source,
      p.samples.map((s) => ({ value: s.id, label: s.name + (s.bpm ? ` · ${s.bpm} BPM` : '') })),
      (v) => app.updateTrack(track.id, { source: v }),
      { 'aria-label': 'Break source' },
    ),
    select(
      String(slices),
      [8, 16, 32].map((n) => ({ value: String(n), label: `${n} slices` })),
      (v) => app.updateTrack(track.id, { slices: Number(v) }),
      { 'aria-label': 'Slice count' },
    ),
    button('▶ whole break', () => app.previewSample(track.source), { class: 'small' }),
  );

  // Waveform ------------------------------------------------------------------
  const canvas = el('canvas', { class: 'wave', width: 1200, height: 160, 'aria-label': 'Break waveform' }) as HTMLCanvasElement;
  requestAnimationFrame(() => drawWave(canvas, buf, slices, ui.selectedSlice, track.color));
  canvas.addEventListener('pointerdown', (e) => {
    const r = canvas.getBoundingClientRect();
    const idx = Math.min(slices - 1, Math.floor(((e.clientX - r.left) / r.width) * slices));
    selectSlice(app, track, idx);
  });

  // Slice pads ----------------------------------------------------------------
  const pads = el(
    'div',
    { class: 'pads', style: { '--n': String(slices > 16 ? 8 : slices > 8 ? 8 : 4) } },
    Array.from({ length: slices }, (_, i) =>
      button(String(i + 1), () => selectSlice(app, track, i), {
        class: `pad${i === ui.selectedSlice ? ' sel' : ''}`,
        style: { '--c': track.color },
        'aria-label': `Slice ${i + 1}`,
      }),
    ),
  );

  const tools = el(
    'div',
    { class: 'chop-tools' },
    toggle('Reverse', ui.reverse, () => {
      ui.reverse = !ui.reverse;
      app.store.set({});
    }, 'small'),
    button('Straight', () => straight(app, track), { class: 'small', title: 'Lay the slices out in their original order' }),
    button('Shuffle', () => shuffle(app, track), { class: 'small', title: 'Random chop' }),
    button('Every 8th', () => everyN(app, track, 2), { class: 'small', title: 'Selected slice on every 8th note' }),
    button('Clear', () => app.updatePattern(pat.id, (x) => clearLane(x, track.id)), { class: 'small' }),
  );
  const pitchRow = el(
    'div',
    { class: 'chop-tools' },
    el('span', { class: 'muted' }, 'Slice pitch:'),
    PITCHES.map((n) =>
      toggle(n === 0 ? '0' : n > 0 ? `+${n}` : String(n), ui.pitch === n, () => {
        ui.pitch = n;
        app.preview(track, { on: true, vel: 1, slice: ui.selectedSlice, rev: ui.reverse, pitch: n });
        app.store.set({});
      }, 'small'),
    ),
  );

  const sliceSteps = stepsPerSlice(app, track);
  const info = el(
    'p',
    { class: 'muted hint' },
    ref?.bpm
      ? `Source is ${ref.bpm} BPM, so it is re-pitched to follow your ${p.bpm} BPM. Each slice is about ${sliceSteps.toFixed(1)} steps long.`
      : 'This sample has no BPM set, so slices play at their natural speed. Set its BPM in the Samples view to lock it to the grid.',
  );

  const laneEl = renderLane(track, lane, pat.bars, {
    onTap: (i, step) => paintStep(app, track, i, step),
    selected: (s) => s.on && s.slice === ui.selectedSlice && !!s.rev === ui.reverse && (s.pitch ?? 0) === ui.pitch,
  });

  return el(
    'section',
    { class: 'view chop' },
    header,
    el('div', { class: 'wave-wrap' }, canvas),
    pads,
    tools,
    pitchRow,
    el('p', { class: 'muted hint' }, 'Pick a slice (it plays when you tap it), then tap steps in the lane below to place it. Tap a placed slice again to remove it.'),
    renderPatternBar(app),
    el('div', { class: 'grid-wrap' }, el('div', { class: 'grid' }, el('div', { class: 'track-row' }, el('div', { class: 'track-head', style: { '--c': track.color } }, el('span', { class: 'track-name' }, track.name)), laneEl))),
    info,
  );
}

function selectSlice(app: App, track: Track, idx: number) {
  ui.selectedSlice = idx;
  app.preview(track, { on: true, vel: 1, slice: idx, rev: ui.reverse, pitch: ui.pitch });
  app.store.set({});
}

function paintStep(app: App, track: Track, i: number, step: Step) {
  const pat = app.currentPattern();
  const same = step.on && step.slice === ui.selectedSlice && !!step.rev === ui.reverse && (step.pitch ?? 0) === ui.pitch;
  if (same) {
    app.setStep(pat.id, track.id, i, { on: false });
  } else {
    const s: Partial<Step> = { on: true, vel: 1, slice: ui.selectedSlice, rev: ui.reverse, pitch: ui.pitch || undefined, roll: step.roll };
    app.setStep(pat.id, track.id, i, s);
    app.preview(track, { on: true, vel: 1, slice: ui.selectedSlice, rev: ui.reverse, pitch: ui.pitch });
  }
}

/** How many 16th steps one slice lasts at the project tempo. */
export function stepsPerSlice(app: App, track: Track): number {
  const p = app.project;
  const ref = p.samples.find((s) => s.id === track.source);
  const buf = library.get(track.source);
  const slices = track.slices ?? 16;
  if (!buf) return 2;
  let rate = Math.pow(2, track.pitch / 12);
  if (ref?.bpm) rate *= p.bpm / ref.bpm;
  const sliceSec = buf.duration / slices / rate;
  return sliceSec / stepDuration(p.bpm);
}

function straight(app: App, track: Track) {
  const pat = app.currentPattern();
  const slices = track.slices ?? 16;
  const per = Math.max(1, Math.round(stepsPerSlice(app, track)));
  const len = pat.bars * STEPS_PER_BAR;
  const lane: Step[] = Array.from({ length: len }, () => ({ on: false, vel: 1 }));
  for (let i = 0, s = 0; i < len; i += per, s++) lane[i] = { on: true, vel: 1, slice: s % slices };
  app.updatePattern(pat.id, (x) => ({ ...x, steps: { ...x.steps, [track.id]: lane } }));
}

function shuffle(app: App, track: Track) {
  const pat = app.currentPattern();
  const slices = track.slices ?? 16;
  const per = Math.max(1, Math.round(stepsPerSlice(app, track)));
  const len = pat.bars * STEPS_PER_BAR;
  const lane: Step[] = Array.from({ length: len }, () => ({ on: false, vel: 1 }));
  for (let i = 0; i < len; i += per) {
    // Keep the downbeat; everything else is fair game, with occasional stutters.
    const stutter = Math.random() < 0.18 && i > 0;
    const slice = i === 0 ? 0 : Math.floor(Math.random() * slices);
    lane[i] = { on: true, vel: 1, slice, rev: Math.random() < 0.08, pitch: Math.random() < 0.1 ? (Math.random() < 0.5 ? -12 : 7) : undefined };
    if (stutter && per >= 2) lane[i + 1] = { on: true, vel: 0.8, slice };
  }
  app.updatePattern(pat.id, (x) => ({ ...x, steps: { ...x.steps, [track.id]: lane } }));
}

function everyN(app: App, track: Track, n: number) {
  const pat = app.currentPattern();
  const len = pat.bars * STEPS_PER_BAR;
  const lane: Step[] = Array.from({ length: len }, (_, i) => (i % n === 0 ? { on: true, vel: 1, slice: ui.selectedSlice, rev: ui.reverse } : { on: false, vel: 1 }));
  app.updatePattern(pat.id, (x) => ({ ...x, steps: { ...x.steps, [track.id]: lane } }));
}

export function drawWave(canvas: HTMLCanvasElement, buf: AudioBuffer | undefined, slices: number, selected: number, color: string): void {
  const g = canvas.getContext('2d');
  if (!g) return;
  const W = canvas.width;
  const H = canvas.height;
  g.clearRect(0, 0, W, H);
  g.fillStyle = 'rgba(255,255,255,0.03)';
  g.fillRect(0, 0, W, H);
  if (!buf) {
    g.fillStyle = '#888';
    g.font = '24px system-ui';
    g.fillText('Sample not loaded', 20, H / 2);
    return;
  }
  const sliceW = W / slices;
  g.fillStyle = color + '33';
  g.fillRect(selected * sliceW, 0, sliceW, H);
  const data = buf.getChannelData(0);
  const per = Math.max(1, Math.floor(data.length / W));
  g.fillStyle = color;
  for (let x = 0; x < W; x++) {
    let peak = 0;
    const start = x * per;
    for (let i = start; i < start + per && i < data.length; i += 4) peak = Math.max(peak, Math.abs(data[i]));
    const h = Math.max(1, peak * (H * 0.92));
    g.fillRect(x, (H - h) / 2, 1, h);
  }
  g.strokeStyle = 'rgba(255,255,255,0.35)';
  g.lineWidth = 1;
  g.font = '18px system-ui';
  g.fillStyle = 'rgba(255,255,255,0.6)';
  for (let i = 0; i < slices; i++) {
    const x = Math.round(i * sliceW) + 0.5;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, H);
    g.stroke();
    if (slices <= 16 || i % 2 === 0) g.fillText(String(i + 1), x + 4, 20);
  }
}
