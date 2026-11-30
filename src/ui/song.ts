import type { App } from '../app';
import { button, el, icons, toggle } from './dom';
import { newEmptyPattern } from './sequencer';
import { duplicatePattern } from '../model/patterns';

export function renderSongView(app: App): HTMLElement {
  const p = app.project;
  const byId = new Map(p.patterns.map((x) => [x.id, x]));
  const totalBars = p.song.reduce((n, id) => n + (byId.get(id)?.bars ?? 0), 0);
  const seconds = (totalBars * 4 * 60) / p.bpm;

  const blocks = el(
    'div',
    { class: 'song-blocks' },
    p.song.map((id, i) => {
      const pat = byId.get(id);
      return el(
        'div',
        { class: 'song-block', dataset: { songIndex: String(i) }, style: { '--w': String(pat?.bars ?? 1) } },
        el('b', {}, pat?.name ?? '?'),
        el('small', { class: 'muted' }, `${pat?.bars ?? 0} bar${pat?.bars === 1 ? '' : 's'}`),
        el(
          'div',
          { class: 'block-tools' },
          button(icons.left, () => move(app, i, -1), { class: 'icon-btn tiny', 'aria-label': 'Move earlier', disabled: i === 0 }),
          button(icons.right, () => move(app, i, 1), { class: 'icon-btn tiny', 'aria-label': 'Move later', disabled: i === p.song.length - 1 }),
          button(icons.close, () => app.store.commit((proj) => ({ ...proj, song: proj.song.filter((_, j) => j !== i) })), { class: 'icon-btn tiny', 'aria-label': 'Remove' }),
        ),
      );
    }),
    p.song.length === 0 ? el('p', { class: 'muted' }, 'The arrangement is empty. Add patterns below.') : null,
  );

  const palette = el(
    'div',
    { class: 'pattern-palette' },
    p.patterns.map((pat) =>
      el(
        'div',
        { class: 'palette-item' },
        button(`+ ${pat.name}`, () => app.store.commit((proj) => ({ ...proj, song: [...proj.song, pat.id] })), { class: 'chip' }),
        button(icons.copy, () => {
          const copy = duplicatePattern(pat, app.newId('pat'), `${pat.name}2`.slice(0, 12));
          app.store.commit((proj) => ({ ...proj, patterns: [...proj.patterns, copy] }));
        }, { class: 'icon-btn tiny', 'aria-label': `Duplicate ${pat.name}` }),
        button('Edit', () => {
          app.store.commit((proj) => ({ ...proj, currentPatternId: pat.id }));
          app.setView('beat');
        }, { class: 'small' }),
      ),
    ),
    button('New empty pattern', () => {
      const np = newEmptyPattern(app);
      app.store.commit((proj) => ({ ...proj, patterns: [...proj.patterns, np], currentPatternId: np.id }));
    }, { class: 'small' }),
  );

  return el(
    'section',
    { class: 'view song' },
    el(
      'div',
      { class: 'row' },
      toggle('Loop pattern', p.patternMode, () => app.store.commit((proj) => ({ ...proj, patternMode: true })), 'small'),
      toggle('Play song', !p.patternMode, () => app.store.commit((proj) => ({ ...proj, patternMode: false })), 'small'),
      el('span', { class: 'muted' }, `${totalBars} bars · ${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')} at ${p.bpm} BPM`),
    ),
    el('h3', {}, 'Arrangement'),
    blocks,
    el(
      'div',
      { class: 'row' },
      button('×2 (repeat all)', () => app.store.commit((proj) => ({ ...proj, song: [...proj.song, ...proj.song] })), { class: 'small', disabled: !p.song.length }),
      button('Clear song', () => confirm('Clear the arrangement?') && app.store.commit((proj) => ({ ...proj, song: [] })), { class: 'small danger', disabled: !p.song.length }),
    ),
    el('h3', {}, 'Patterns'),
    palette,
    el('p', { class: 'muted hint' }, 'DnB is built in 8- and 16-bar phrases. A classic shape: 16 bars intro, 16 build, 32 drop, 16 breakdown, 32 second drop, 16 outro.'),
  );
}

function move(app: App, i: number, by: number) {
  app.store.commit((p) => {
    const song = p.song.slice();
    const j = i + by;
    if (j < 0 || j >= song.length) return p;
    [song[i], song[j]] = [song[j], song[i]];
    return { ...p, song };
  });
}
