// The App ties store, engine and scheduler together and exposes the actions
// that views call. Views never touch the audio graph directly.

import type { LessonBlock, Project, SampleRef, Step, TemplateId, Track, ViewId } from './types';
import { Store } from './state';
import { Engine } from './audio/engine';
import { Scheduler, type StepEvent } from './audio/scheduler';
import { getAudioContext, unlockAudio } from './audio/context';
import { library } from './audio/library';
import { importSampleFile, loadStoredSamples, deleteStoredSample, updateStoredSampleMeta } from './audio/sampleStore';
import { renderProject, encodeWav, downloadBlob } from './audio/exportWav';
import { createProject, uid } from './model/project';
import { applyLane, parseLane } from './model/patterns';
import { sanitizeProject, projectToJson } from './model/persistence';
import { decodeShare, encodeShare, readShareFromHash, shareUrl } from './model/share';

export class App {
  readonly store: Store;
  readonly engine: Engine;
  readonly scheduler: Scheduler;
  /** Exposed for the chopper waveform and for debugging. */
  readonly library = library;
  private playheadListeners = new Set<(e: StepEvent) => void>();

  constructor(project: Project) {
    this.store = new Store(project);
    const ctx = getAudioContext();
    this.engine = new Engine(ctx);
    this.engine.setProject(project);
    this.scheduler = new Scheduler(this.engine, () => this.store.state.project);
    this.scheduler.onStep = (e) => this.playheadListeners.forEach((l) => l(e));
    this.scheduler.onStop = () => this.store.set({ playing: false });
    // Keep the graph in sync with project changes.
    let lastProject = project;
    this.store.subscribe((s) => {
      if (s.project !== lastProject) {
        lastProject = s.project;
        this.engine.setProject(s.project);
      }
    });
  }

  get project(): Project {
    return this.store.state.project;
  }

  async init(): Promise<void> {
    await library.load();
    const ctx = getAudioContext();
    const stored = await loadStoredSamples(ctx);
    if (stored.length) {
      this.store.commit(
        (p) => {
          const known = new Set(p.samples.map((s) => s.id));
          const extra = stored.filter((s) => !known.has(s.id));
          // Refs saved in the project but no longer in storage are dropped.
          const samples = p.samples.filter((s) => s.builtin || library.has(s.id)).concat(extra);
          return { ...p, samples };
        },
        { undoable: false },
      );
    }
    // A shared link opens the project it carries.
    const shared = readShareFromHash();
    if (shared) {
      try {
        const p = await decodeShare(shared);
        this.store.replaceProject(p);
        history.replaceState(null, '', location.pathname + location.search);
        this.store.toast(`Opened shared project "${p.name}"`, 4000);
      } catch (e) {
        this.store.toast(`Could not open shared link: ${(e as Error).message}`, 5000);
      }
    }
    this.store.set({ loading: false });
  }

  /** Build a share URL for the current project. */
  async shareLink(): Promise<string> {
    return shareUrl(await encodeShare(this.project));
  }

  onPlayhead(fn: (e: StepEvent) => void): () => void {
    this.playheadListeners.add(fn);
    return () => this.playheadListeners.delete(fn);
  }

  // ----- transport -----------------------------------------------------------

  async togglePlay(): Promise<void> {
    await unlockAudio();
    if (this.scheduler.playing) {
      this.scheduler.stop();
    } else {
      this.scheduler.play();
      this.store.set({ playing: true });
    }
  }

  stop(): void {
    this.scheduler.stop();
  }

  setBpm(bpm: number): void {
    const v = Math.round(Math.min(220, Math.max(60, bpm)));
    this.store.commit((p) => (p.bpm === v ? p : { ...p, bpm: v }));
  }

  /** Live, non-undoable project tweak while a control is being dragged. */
  quietPatch(fn: (p: Project) => Project): void {
    const next = fn(this.store.state.project);
    this.store.state = { ...this.store.state, project: next };
    this.engine.setProject(next);
  }

  setView(view: ViewId): void {
    this.store.set({ view });
  }

  // ----- patterns -------------------------------------------------------------

  updatePattern(id: string, fn: (p: Project['patterns'][number]) => Project['patterns'][number]): void {
    this.store.commit((proj) => ({
      ...proj,
      patterns: proj.patterns.map((pat) => (pat.id === id ? fn(pat) : pat)),
    }));
  }

  currentPattern(): Project['patterns'][number] {
    const p = this.project;
    return p.patterns.find((x) => x.id === p.currentPatternId) ?? p.patterns[0];
  }

  setStep(patternId: string, trackId: string, index: number, patch: Partial<Step> | ((s: Step) => Step)): void {
    this.updatePattern(patternId, (pat) => {
      const lane = pat.steps[trackId];
      if (!lane) return pat;
      const next = lane.slice();
      next[index] = typeof patch === 'function' ? patch(lane[index]) : { ...lane[index], ...patch };
      return { ...pat, steps: { ...pat.steps, [trackId]: next } };
    });
  }

  // ----- tracks ---------------------------------------------------------------

  updateTrack(id: string, patch: Partial<Track>, opts: { quiet?: boolean } = {}): void {
    if (opts.quiet) {
      // Live tweak while dragging a fader: mutate the engine, defer the render.
      const p = this.project;
      const tracks = p.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t));
      this.store.state = { ...this.store.state, project: { ...p, tracks } };
      const t = tracks.find((x) => x.id === id)!;
      this.engine.setProject(this.store.state.project);
      this.engine.applyTrack(t);
      return;
    }
    this.store.commit((p) => ({ ...p, tracks: p.tracks.map((t) => (t.id === id ? { ...t, ...patch } : t)) }));
  }

  addTrack(track: Track): void {
    this.store.commit((p) => ({
      ...p,
      tracks: [...p.tracks, track],
      patterns: p.patterns.map((pat) => ({
        ...pat,
        steps: { ...pat.steps, [track.id]: Array.from({ length: pat.bars * 16 }, () => ({ on: false, vel: 1 })) },
      })),
    }));
    this.store.set({ selectedTrackId: track.id });
  }

  removeTrack(id: string): void {
    this.store.commit((p) => {
      if (p.tracks.length <= 1) return p;
      const patterns = p.patterns.map((pat) => {
        const steps = { ...pat.steps };
        delete steps[id];
        return { ...pat, steps };
      });
      return { ...p, tracks: p.tracks.filter((t) => t.id !== id), patterns };
    });
    if (this.store.state.selectedTrackId === id) this.store.set({ selectedTrackId: this.project.tracks[0]?.id ?? null });
  }

  preview(track: Track, step: Step = { on: true, vel: 1 }): void {
    void unlockAudio();
    this.engine.preview(track, step, this.project.bpm);
  }

  // ----- project --------------------------------------------------------------

  loadTemplate(id: TemplateId): void {
    this.stop();
    const fresh = createProject(id);
    // keep the user's imported samples available
    const user = this.project.samples.filter((s) => !s.builtin);
    this.store.replaceProject({ ...fresh, samples: [...fresh.samples, ...user] });
  }

  loadProjectFile(file: File): Promise<void> {
    return file.text().then((txt) => {
      const p = sanitizeProject(JSON.parse(txt));
      this.stop();
      this.store.replaceProject(p);
      this.store.toast(`Loaded "${p.name}"`);
    });
  }

  saveProjectFile(): void {
    const p = this.project;
    const blob = new Blob([projectToJson(p)], { type: 'application/json' });
    downloadBlob(blob, `${slug(p.name)}.dawnbass.json`);
  }

  async exportWav(mode: 'song' | 'pattern'): Promise<void> {
    this.store.toast('Rendering…', 60000);
    try {
      const buf = await renderProject(this.project, { mode, loops: 4 });
      downloadBlob(encodeWav(buf), `${slug(this.project.name)}-${mode}.wav`);
      this.store.toast('WAV exported');
    } catch (e) {
      this.store.toast(`Export failed: ${(e as Error).message}`);
    }
  }

  // ----- samples --------------------------------------------------------------

  async importFiles(files: FileList | File[]): Promise<SampleRef[]> {
    const ctx = await unlockAudio();
    const refs: SampleRef[] = [];
    for (const f of Array.from(files)) {
      try {
        refs.push(await importSampleFile(ctx, f));
      } catch {
        this.store.toast(`Could not decode ${f.name}`);
      }
    }
    if (refs.length) {
      this.store.commit((p) => ({ ...p, samples: [...p.samples, ...refs] }));
      this.store.toast(`Imported ${refs.length} sample${refs.length > 1 ? 's' : ''}`);
    }
    return refs;
  }

  async deleteSample(id: string): Promise<void> {
    await deleteStoredSample(id);
    this.store.commit((p) => ({
      ...p,
      samples: p.samples.filter((s) => s.id !== id),
      // tracks pointing at it fall back to the built-in break
      tracks: p.tracks.map((t) => (t.source === id ? { ...t, source: 'builtin:amen' } : t)),
    }));
  }

  updateSample(id: string, patch: { name?: string; bpm?: number }): void {
    void updateStoredSampleMeta(id, patch);
    this.store.commit((p) => ({ ...p, samples: p.samples.map((s) => (s.id === id ? { ...s, ...patch } : s)) }));
  }

  previewSample(id: string): void {
    void unlockAudio();
    const ref = this.project.samples.find((s) => s.id === id);
    this.engine.previewBuffer(id, ref?.bpm, this.project.bpm);
  }

  // ----- lessons --------------------------------------------------------------

  runLessonAction(block: LessonBlock): void {
    switch (block.type) {
      case 'loadTemplate':
        this.loadTemplate(block.template);
        if (block.view) this.setView(block.view);
        this.store.toast(`Loaded the ${block.template} template`);
        break;
      case 'setSteps': {
        const track = this.project.tracks.find((t) => t.name === block.trackName);
        if (!track) {
          this.store.toast(`No track called "${block.trackName}" in this project`);
          return;
        }
        const lane = parseLane(block.pattern, { note: block.note, notes: block.notes });
        const pat = this.currentPattern();
        this.updatePattern(pat.id, (p) => applyLane(p, track.id, lane, block.merge));
        this.store.toast(`Updated ${track.name}`);
        break;
      }
      case 'setBpm':
        this.setBpm(block.bpm);
        this.store.toast(`Tempo: ${block.bpm} BPM`);
        break;
      case 'goto':
        this.setView(block.view);
        break;
      default:
        break;
    }
  }

  newId(prefix: string): string {
    return uid(prefix);
  }
}

function slug(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'dawnbass';
}
