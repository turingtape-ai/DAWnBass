import type { App } from '../app';
import type { TemplateId, ViewId } from '../types';
import { TEMPLATES } from '../model/project';
import { clearProjectLocal } from '../model/persistence';
import { button, el, icons, slider, toggle } from './dom';

export const VIEWS: { id: ViewId; label: string; icon: string }[] = [
  { id: 'beat', label: 'Beat', icon: '▦' },
  { id: 'chop', label: 'Chop', icon: '✂' },
  { id: 'bass', label: 'Bass', icon: '∿' },
  { id: 'mix', label: 'Mix', icon: '≡' },
  { id: 'song', label: 'Song', icon: '⋯' },
  { id: 'samples', label: 'Samples', icon: '◍' },
  { id: 'learn', label: 'Learn', icon: '✎' },
];

export function renderTransport(app: App): HTMLElement {
  const s = app.store.state;
  const p = s.project;

  const bpmInput = el('input', {
    type: 'number',
    class: 'bpm-input',
    min: 60,
    max: 220,
    value: p.bpm,
    'aria-label': 'Tempo in BPM',
    inputmode: 'numeric',
  }) as HTMLInputElement;
  bpmInput.addEventListener('change', () => app.setBpm(Number(bpmInput.value)));
  bpmInput.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') bpmInput.blur();
  });

  const nameInput = el('input', { type: 'text', class: 'project-name', value: p.name, 'aria-label': 'Project name' }) as HTMLInputElement;
  nameInput.addEventListener('change', () => app.store.commit((proj) => ({ ...proj, name: nameInput.value || 'Untitled' })));

  const menu = el('div', { class: 'menu', hidden: true });
  const menuBtn = button('☰', () => {
    menu.hidden = !menu.hidden;
  }, { class: 'icon-btn', 'aria-label': 'Project menu', 'aria-haspopup': 'true' });
  const item = (label: string, fn: () => void) =>
    button(label, () => {
      menu.hidden = true;
      fn();
    }, { class: 'menu-item' });
  menu.append(
    item('New from template…', () => openTemplateDialog(app)),
    item('Save project (.json)', () => app.saveProjectFile()),
    item('Load project…', () => pickFile('.json,application/json', (f) => app.loadProjectFile(f).catch((e) => app.store.toast(`Could not load: ${e.message}`)))),
    item('Share link…', () => void openShareDialog(app)),
    item('Export WAV: song', () => void app.exportWav('song')),
    item('Export WAV: pattern ×4', () => void app.exportWav('pattern')),
    item('Reset everything', () => {
      if (confirm('Clear the saved project and start fresh? Imported samples are kept.')) {
        clearProjectLocal();
        app.loadTemplate('twoStep');
      }
    }),
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!menu.hidden && !menu.contains(e.target as Node) && e.target !== menuBtn) menu.hidden = true;
    },
    { capture: true },
  );

  return el(
    'header',
    { class: 'transport' },
    el('div', { class: 'brand' }, el('span', { class: 'logo' }, 'DAWn', el('b', {}, 'Bass')), nameInput),
    el(
      'div',
      { class: 'transport-main' },
      button(s.playing ? icons.stop : icons.play, () => void app.togglePlay(), {
        class: `play${s.playing ? ' playing' : ''}`,
        'aria-label': s.playing ? 'Stop' : 'Play',
        title: 'Space',
      }),
      el(
        'div',
        { class: 'bpm' },
        button(icons.minus, () => app.setBpm(p.bpm - 1), { class: 'icon-btn', 'aria-label': 'Slower' }),
        bpmInput,
        el('span', { class: 'unit' }, 'BPM'),
        button(icons.plus, () => app.setBpm(p.bpm + 1), { class: 'icon-btn', 'aria-label': 'Faster' }),
      ),
      el(
        'div',
        { class: 'swing' },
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
      el(
        'div',
        { class: 'mode' },
        toggle('Pattern', p.patternMode, () => app.store.commit((proj) => ({ ...proj, patternMode: true })), 'small'),
        toggle('Song', !p.patternMode, () => app.store.commit((proj) => ({ ...proj, patternMode: false })), 'small'),
      ),
    ),
    el(
      'div',
      { class: 'transport-tools' },
      button(icons.undo, () => app.store.undo(), { class: 'icon-btn', disabled: !app.store.canUndo(), 'aria-label': 'Undo', title: 'Ctrl+Z' }),
      button(icons.redo, () => app.store.redo(), { class: 'icon-btn', disabled: !app.store.canRedo(), 'aria-label': 'Redo', title: 'Ctrl+Y' }),
      el('div', { class: 'menu-wrap' }, menuBtn, menu),
    ),
  );
}

export function renderNav(app: App): HTMLElement {
  const view = app.store.state.view;
  return el(
    'nav',
    { class: 'nav', 'aria-label': 'Views' },
    VIEWS.map((v) =>
      button([el('span', { class: 'nav-icon', 'aria-hidden': 'true' }, v.icon), el('span', { class: 'nav-label' }, v.label)], () => app.setView(v.id), {
        class: `nav-btn${view === v.id ? ' active' : ''}`,
        'aria-current': view === v.id ? 'page' : undefined,
      }),
    ),
  );
}

export function pickFile(accept: string, onFile: (f: File) => void, multiple = false): void {
  const input = el('input', { type: 'file', accept, multiple, style: { display: 'none' } }) as HTMLInputElement;
  input.addEventListener('change', () => {
    if (input.files) Array.from(input.files).forEach(onFile);
    input.remove();
  });
  document.body.appendChild(input);
  input.click();
}

export function openTemplateDialog(app: App): void {
  const dlg = el('dialog', { class: 'dialog' }) as HTMLDialogElement;
  const close = () => {
    dlg.close();
    dlg.remove();
  };
  dlg.append(
    el(
      'div',
      { class: 'dialog-head' },
      el('h2', {}, 'Start from a template'),
      button(icons.close, close, { class: 'icon-btn', 'aria-label': 'Close' }),
    ),
    el('p', { class: 'muted' }, 'Replaces the current project (undo is available). Your imported samples stay in the library.'),
    el(
      'div',
      { class: 'template-grid' },
      TEMPLATES.map((t) =>
        button(
          [el('b', {}, t.name), el('span', { class: 'muted' }, `${t.bpm} BPM`), el('small', {}, t.blurb)],
          () => {
            app.loadTemplate(t.id as TemplateId);
            app.setView('beat');
            close();
          },
          { class: 'template-card' },
        ),
      ),
    ),
  );
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });
  document.body.appendChild(dlg);
  dlg.showModal();
}

export async function openShareDialog(app: App): Promise<void> {
  const url = await app.shareLink();
  const dlg = el('dialog', { class: 'dialog' }) as HTMLDialogElement;
  const close = () => {
    dlg.close();
    dlg.remove();
  };
  const field = el('input', { type: 'text', value: url, readonly: true, class: 'share-url', 'aria-label': 'Share link' }) as HTMLInputElement;
  const status = el('p', { class: 'muted' }, `${(url.length / 1024).toFixed(1)} kB link. Patterns, tracks and settings travel with it; imported samples do not.`);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url);
      status.textContent = 'Copied to clipboard.';
    } catch {
      field.select();
      status.textContent = 'Select the link and copy it.';
    }
  };
  const canShare = typeof navigator.share === 'function';
  dlg.append(
    el('div', { class: 'dialog-head' }, el('h2', {}, 'Share this project'), button(icons.close, close, { class: 'icon-btn', 'aria-label': 'Close' })),
    field,
    el(
      'div',
      { class: 'row' },
      canShare
        ? button('Share…', () => void navigator.share({ title: `${app.project.name} · DAWnBass`, url }).catch(() => {}), { class: 'primary' })
        : null,
      button('Copy link', () => void copy(), { class: canShare ? '' : 'primary' }),
    ),
    status,
  );
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) close();
  });
  document.body.appendChild(dlg);
  dlg.showModal();
}
