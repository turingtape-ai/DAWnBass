import type { App } from '../app';
import type { Lesson, LessonBlock } from '../types';
import { LESSONS } from '../tutorials/lessons';
import { button, el, icons, md } from './dom';

const KEY = 'dawnbass:lessons:done';

function loadDone(): Set<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? '[]'));
  } catch {
    return new Set();
  }
}
function saveDone(done: Set<string>) {
  try {
    localStorage.setItem(KEY, JSON.stringify([...done]));
  } catch {
    /* ignore */
  }
}

export function renderLearnView(app: App): HTMLElement {
  const open = app.store.state.openLessonId;
  const lesson = LESSONS.find((l) => l.id === open);
  if (lesson) return renderLesson(app, lesson);
  const done = loadDone();
  const levels: Lesson['level'][] = ['beginner', 'intermediate', 'advanced'];
  return el(
    'section',
    { class: 'view learn' },
    el('h2', {}, 'Learn drum & bass'),
    el('p', { class: 'muted' }, `${done.size} of ${LESSONS.length} lessons done. Every lesson can load examples straight into the sequencer: press the highlighted buttons as you read, then hit play.`),
    levels.map((lvl) =>
      el(
        'div',
        { class: 'level-group' },
        el('h3', {}, lvl[0].toUpperCase() + lvl.slice(1)),
        el(
          'div',
          { class: 'lesson-grid' },
          LESSONS.filter((l) => l.level === lvl).map((l, i) =>
            button(
              [
                el('span', { class: 'lesson-num' }, done.has(l.id) ? '✓' : String(LESSONS.indexOf(l) + 1)),
                el('b', {}, l.title),
                el('small', {}, l.summary),
                el('span', { class: 'muted tiny' }, `${l.minutes} min`),
              ],
              () => app.store.set({ openLessonId: l.id }),
              { class: `lesson-card${done.has(l.id) ? ' done' : ''}`, style: { '--i': String(i) } },
            ),
          ),
        ),
      ),
    ),
  );
}

function renderLesson(app: App, lesson: Lesson): HTMLElement {
  const idx = LESSONS.indexOf(lesson);
  const next = LESSONS[idx + 1];
  const done = loadDone();
  const body = el('div', { class: 'lesson-body' }, lesson.blocks.map((b) => renderBlock(app, b)));
  return el(
    'section',
    { class: 'view learn lesson' },
    el(
      'div',
      { class: 'lesson-head' },
      button(`${icons.left} All lessons`, () => app.store.set({ openLessonId: null }), { class: 'small' }),
      el('span', { class: `badge ${lesson.level}` }, lesson.level),
      el('span', { class: 'muted' }, `${lesson.minutes} min`),
    ),
    el('h2', {}, lesson.title),
    el('p', { class: 'lead' }, lesson.summary),
    body,
    el(
      'div',
      { class: 'lesson-foot' },
      button(done.has(lesson.id) ? '✓ Completed' : 'Mark as done', () => {
        done.add(lesson.id);
        saveDone(done);
        app.store.set({});
      }, { class: `small${done.has(lesson.id) ? ' on' : ''}` }),
      next ? button(`Next: ${next.title} ${icons.right}`, () => {
        done.add(lesson.id);
        saveDone(done);
        app.store.set({ openLessonId: next.id });
        document.querySelector('.view')?.scrollTo?.(0, 0);
        window.scrollTo(0, 0);
      }, { class: 'primary' }) : null,
    ),
  );
}

function renderBlock(app: App, b: LessonBlock): HTMLElement {
  switch (b.type) {
    case 'text':
      return md(b.md);
    case 'tip':
      return el('aside', { class: 'tip' }, el('b', {}, 'Tip '), md(b.md));
    case 'theory':
      return el('aside', { class: 'theory' }, el('h4', {}, b.title), md(b.md));
    case 'loadTemplate':
    case 'setSteps':
    case 'setBpm':
    case 'goto': {
      const detail =
        b.type === 'setSteps'
          ? el('code', { class: 'pattern-code' }, `${b.trackName}: ${b.pattern.replace(/[\s|]/g, '')}`)
          : b.type === 'setBpm'
            ? el('code', { class: 'pattern-code' }, `${b.bpm} BPM`)
            : null;
      return el(
        'div',
        { class: 'action' },
        button(`▸ ${b.label}`, () => {
          app.runLessonAction(b);
          if (b.type === 'setSteps' && !app.store.state.playing) void app.togglePlay();
        }, { class: 'action-btn' }),
        detail,
      );
    }
    case 'quiz':
      return renderQuiz(b);
  }
}

function renderQuiz(b: Extract<LessonBlock, { type: 'quiz' }>): HTMLElement {
  const result = el('p', { class: 'quiz-result' });
  const box = el(
    'div',
    { class: 'quiz' },
    el('h4', {}, 'Quick check'),
    el('p', {}, b.question),
    el(
      'div',
      { class: 'choices' },
      b.choices.map((c, i) =>
        button(c, (e) => {
          const ok = i === b.answer;
          (e.currentTarget as HTMLElement).classList.add(ok ? 'right' : 'wrong');
          result.textContent = ok ? `Correct. ${b.explain}` : 'Not quite, try again.';
          result.className = `quiz-result ${ok ? 'ok' : 'nope'}`;
        }, { class: 'choice' }),
      ),
    ),
    result,
  );
  return box;
}
