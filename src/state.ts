// A tiny store: the whole UI re-renders from this state on every change.
// Project edits go through `commit` so they are undoable and autosaved.

import type { Project, ViewId } from './types';
import { saveProjectLocal } from './model/persistence';

export interface UIState {
  project: Project;
  view: ViewId;
  selectedTrackId: string | null;
  playing: boolean;
  /** Last played step of the current pattern (for the playhead). */
  playhead: { patternId: string; step: number; songIndex: number } | null;
  /** 'step' toggles steps, 'vel' cycles velocity, 'roll' cycles ratchets. */
  editMode: 'step' | 'vel' | 'roll';
  openLessonId: string | null;
  toast: string | null;
  loading: boolean;
}

type Listener = (s: UIState) => void;

const MAX_HISTORY = 60;

export class Store {
  private listeners = new Set<Listener>();
  private undoStack: Project[] = [];
  private redoStack: Project[] = [];
  private saveTimer: number | null = null;
  state: UIState;

  constructor(project: Project) {
    this.state = {
      project,
      view: 'beat',
      selectedTrackId: project.tracks[0]?.id ?? null,
      playing: false,
      playhead: null,
      editMode: 'step',
      openLessonId: null,
      toast: null,
      loading: true,
    };
  }

  subscribe(fn: Listener): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  /** UI-only change (no undo entry, no save). */
  set(patch: Partial<UIState>): void {
    this.state = { ...this.state, ...patch };
    this.emit();
  }

  /** Undoable project change. */
  commit(fn: (p: Project) => Project, opts: { undoable?: boolean } = {}): void {
    const prev = this.state.project;
    const next = fn(prev);
    if (next === prev) return;
    if (opts.undoable !== false) {
      this.undoStack.push(prev);
      if (this.undoStack.length > MAX_HISTORY) this.undoStack.shift();
      this.redoStack = [];
    }
    this.state = { ...this.state, project: next };
    this.scheduleSave();
    this.emit();
  }

  /** Replace the project wholesale (load template/file). */
  replaceProject(p: Project): void {
    this.undoStack.push(this.state.project);
    this.redoStack = [];
    this.state = {
      ...this.state,
      project: p,
      selectedTrackId: p.tracks[0]?.id ?? null,
      playhead: null,
    };
    this.scheduleSave();
    this.emit();
  }

  undo(): void {
    const prev = this.undoStack.pop();
    if (!prev) return;
    this.redoStack.push(this.state.project);
    this.state = { ...this.state, project: prev };
    this.scheduleSave();
    this.emit();
  }

  redo(): void {
    const next = this.redoStack.pop();
    if (!next) return;
    this.undoStack.push(this.state.project);
    this.state = { ...this.state, project: next };
    this.scheduleSave();
    this.emit();
  }

  canUndo(): boolean {
    return this.undoStack.length > 0;
  }
  canRedo(): boolean {
    return this.redoStack.length > 0;
  }

  toast(msg: string, ms = 2200): void {
    this.set({ toast: msg });
    window.setTimeout(() => {
      if (this.state.toast === msg) this.set({ toast: null });
    }, ms);
  }

  private scheduleSave() {
    if (this.saveTimer !== null) clearTimeout(this.saveTimer);
    this.saveTimer = window.setTimeout(() => saveProjectLocal(this.state.project), 400);
  }

  private emit() {
    for (const l of this.listeners) l(this.state);
  }
}
