import './styles.css';
import { App } from './app';
import { installUnlockHandlers } from './audio/context';
import { createProject } from './model/project';
import { loadProjectLocal } from './model/persistence';
import { el, clear } from './ui/dom';
import { renderNav, renderTransport } from './ui/transport';
import { renderBeatView } from './ui/sequencer';
import { renderChopView } from './ui/chopper';
import { renderBassView } from './ui/bassEditor';
import { renderMixView } from './ui/mixer';
import { renderSongView } from './ui/song';
import { renderSamplesView } from './ui/samples';
import { renderLearnView } from './ui/learn';
import type { ViewId } from './types';

const root = document.getElementById('app')!;
const project = loadProjectLocal() ?? createProject('twoStep');
const app = new App(project);
installUnlockHandlers();

const VIEW_RENDERERS: Record<ViewId, (a: App) => HTMLElement> = {
  beat: renderBeatView,
  chop: renderChopView,
  bass: renderBassView,
  mix: renderMixView,
  song: renderSongView,
  samples: renderSamplesView,
  learn: renderLearnView,
};

const header = el('div', { class: 'header-slot' });
const main = el('main', { class: 'main' });
const nav = el('div', { class: 'nav-slot' });
const toast = el('div', { class: 'toast', role: 'status', 'aria-live': 'polite', hidden: true });
const backToLesson = el('button', { type: 'button', class: 'back-to-lesson', hidden: true }, '↩ Back to lesson');
backToLesson.addEventListener('click', () => app.setView('learn'));
clear(root);
root.append(header, main, nav, toast, backToLesson);

let lastView: ViewId | null = null;
let scrollMemory: Partial<Record<ViewId, number>> = {};

function render() {
  const s = app.store.state;
  clear(header);
  header.appendChild(renderTransport(app));
  clear(nav);
  nav.appendChild(renderNav(app));
  if (lastView && lastView !== s.view) scrollMemory[lastView] = main.scrollTop;
  clear(main);
  main.appendChild(s.loading ? el('div', { class: 'boot' }, 'Rendering the kit…') : VIEW_RENDERERS[s.view](app));
  root.dataset.view = s.view;
  if (lastView !== s.view) main.scrollTop = scrollMemory[s.view] ?? 0;
  lastView = s.view;
  toast.hidden = !s.toast;
  toast.textContent = s.toast ?? '';
  backToLesson.hidden = !(s.openLessonId && s.view !== 'learn');
  // keep the playhead visible after a rebuild
  if (lastPlayhead) paintPlayhead(lastPlayhead.step, lastPlayhead.patternId, lastPlayhead.songIndex);
}

let lastPlayhead: { step: number; patternId: string; songIndex: number } | null = null;
function paintPlayhead(step: number, patternId: string, songIndex: number) {
  const current = app.project.patternMode || app.project.song.length === 0 ? app.project.currentPatternId : patternId;
  const show = patternId === current;
  main.querySelectorAll('.now').forEach((n) => n.classList.remove('now'));
  if (show) main.querySelectorAll(`[data-step="${step}"]`).forEach((n) => n.classList.add('now'));
  main.querySelectorAll(`[data-song-index="${songIndex}"]`).forEach((n) => n.classList.add('now'));
}

app.onPlayhead((e) => {
  lastPlayhead = e;
  paintPlayhead(e.step, e.patternId, e.songIndex);
});
app.scheduler.onStop = () => {
  lastPlayhead = null;
  main.querySelectorAll('.now').forEach((n) => n.classList.remove('now'));
  app.store.set({ playing: false });
};

app.store.subscribe(render);
render();
void app.init();

// Keyboard shortcuts --------------------------------------------------------
window.addEventListener('keydown', (e) => {
  const t = e.target as HTMLElement;
  const typing = t && (t.tagName === 'INPUT' || t.tagName === 'SELECT' || t.tagName === 'TEXTAREA');
  if (e.key === ' ' && !typing) {
    e.preventDefault();
    void app.togglePlay();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z' && !typing) {
    e.preventDefault();
    e.shiftKey ? app.store.redo() : app.store.undo();
  } else if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y' && !typing) {
    e.preventDefault();
    app.store.redo();
  } else if (!typing && /^[1-7]$/.test(e.key) && !e.ctrlKey && !e.metaKey) {
    const views: ViewId[] = ['beat', 'chop', 'bass', 'mix', 'song', 'samples', 'learn'];
    app.setView(views[Number(e.key) - 1]);
  }
});

// Expose for debugging / tests in the browser console.
(window as unknown as { dawnbass: App }).dawnbass = app;
