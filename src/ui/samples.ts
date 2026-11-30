import type { App } from '../app';
import type { SampleRef } from '../types';
import { breakTrack, sampleTrack } from '../model/project';
import { button, el, icons } from './dom';
import { pickFile } from './transport';

export function renderSamplesView(app: App): HTMLElement {
  const p = app.project;
  const drop = el(
    'div',
    { class: 'dropzone' },
    el('p', {}, el('b', {}, 'Drop audio files here'), ' or'),
    button('Choose files…', () => pickFile('audio/*', (f) => void app.importFiles([f]), true), {}),
    el('p', { class: 'muted'}, 'WAV, MP3, OGG, AIFF, FLAC and anything else your browser can decode. Samples are stored in this browser only.'),
  );
  for (const ev of ['dragenter', 'dragover'] as const) {
    drop.addEventListener(ev, (e) => {
      e.preventDefault();
      drop.classList.add('over');
    });
  }
  drop.addEventListener('dragleave', () => drop.classList.remove('over'));
  drop.addEventListener('drop', (e) => {
    e.preventDefault();
    drop.classList.remove('over');
    if (e.dataTransfer?.files.length) void app.importFiles(e.dataTransfer.files);
  });

  const rows = p.samples.map((s) => sampleRow(app, s));

  return el(
    'section',
    { class: 'view samples' },
    drop,
    el('h3', {}, 'Library'),
    el('div', { class: 'sample-list' }, rows),
    el(
      'div',
      { class: 'note' },
      el('b', {}, 'About the Amen break. '),
      'The famous break is a 1969 recording by The Winstons and is not included here. The eight built-in breaks are synthesized from scratch in the spirit of the classics (including one with a cowbell on every beat). If you own a copy of a real break, import it and set its BPM so the chopper locks it to your grid.',
    ),
  );
}

function sampleRow(app: App, s: SampleRef): HTMLElement {
  const bpm = el('input', { type: 'number', min: 60, max: 220, value: s.bpm ?? '', placeholder: 'BPM', class: 'bpm-small', 'aria-label': 'Sample BPM', inputmode: 'numeric' }) as HTMLInputElement;
  bpm.addEventListener('change', () => app.updateSample(s.id, { bpm: bpm.value ? Number(bpm.value) : undefined }));
  const name = el('input', { type: 'text', value: s.name, class: 'sample-name', 'aria-label': 'Sample name', disabled: s.builtin }) as HTMLInputElement;
  name.addEventListener('change', () => app.updateSample(s.id, { name: name.value || s.name }));
  const used = app.project.tracks.filter((t) => t.source === s.id).map((t) => t.name);
  const breaks = app.project.tracks.filter((t) => t.kind === 'break');
  return el(
    'div',
    { class: 'sample-row' },
    button('▶', () => app.previewSample(s.id), { class: 'icon-btn', 'aria-label': `Preview ${s.name}` }),
    el('div', { class: 'sample-main' }, name, el('small', { class: 'muted' }, `${s.durationSec.toFixed(2)} s${used.length ? ` · used by ${used.join(', ')}` : ''}`)),
    s.builtin ? el('span', { class: 'muted bpm-small' }, `${s.bpm} BPM`) : bpm,
    el(
      'div',
      { class: 'sample-actions' },
      button('Guess BPM', () => guessBpm(app, s), { class: 'small', disabled: s.builtin, title: 'Assume the file is a whole number of bars' }),
      button(breaks.length ? `→ ${breaks[0].name}` : '→ new Break', () => {
        if (breaks.length) app.updateTrack(breaks[0].id, { source: s.id });
        else app.addTrack(breakTrack('Break', s.id));
        app.setView('chop');
      }, { class: 'small' }),
      button('+ track', () => app.addTrack(sampleTrack(s.name.slice(0, 14), s.id)), { class: 'small' }),
      s.builtin ? null : button(icons.trash, () => confirm(`Delete "${s.name}"?`) && void app.deleteSample(s.id), { class: 'small danger', 'aria-label': 'Delete sample' }),
    ),
  );
}

/** Pick the tempo (in a DnB-friendly range) at which the sample is closest to a whole number of bars. */
export function guessLoopBpm(durationSec: number, lo = 80, hi = 200, prefer = 172): number | undefined {
  if (durationSec <= 0) return undefined;
  const candidates: { bpm: number; err: number }[] = [];
  for (let bpm = lo; bpm <= hi; bpm++) {
    const bars = (durationSec * bpm) / 240;
    if (Math.round(bars) < 1) continue;
    candidates.push({ bpm, err: Math.abs(bars - Math.round(bars)) });
  }
  if (!candidates.length) return undefined;
  const best = Math.min(...candidates.map((c) => c.err));
  // Several tempos fit equally well (85 vs 170): pick the one nearest DnB tempo.
  const good = candidates.filter((c) => c.err <= best + 0.01);
  good.sort((a, b) => Math.abs(a.bpm - prefer) - Math.abs(b.bpm - prefer));
  return good[0].bpm;
}

function guessBpm(app: App, s: SampleRef) {
  const bpm = guessLoopBpm(s.durationSec);
  if (bpm) {
    app.updateSample(s.id, { bpm });
    app.store.toast(`Guessed ${bpm} BPM (whole bars). Adjust if it drifts.`);
  }
}
