import { describe, expect, it } from 'vitest';
import { createProject, TEMPLATES } from '../src/model/project';
import { sanitizeProject } from '../src/model/persistence';
import { LESSONS } from '../src/tutorials/lessons';
import { guessLoopBpm } from '../src/ui/samples';
import { BREAKS } from '../src/audio/breakRender';
import { FX_SOUNDS } from '../src/audio/fx';
import { decodeShare, encodeShare, readShareFromHash, shareUrl } from '../src/model/share';
import { DRUM_SOUNDS } from '../src/audio/drumSynth';
import type { TemplateId } from '../src/types';

describe('templates', () => {
  it.each(TEMPLATES.map((t) => t.id))('template %s builds a consistent project', (id) => {
    const p = createProject(id as TemplateId);
    expect(p.tracks.length).toBeGreaterThan(0);
    for (const pat of p.patterns) {
      for (const t of p.tracks) {
        expect(pat.steps[t.id], `${id}/${pat.name}/${t.name}`).toHaveLength(pat.bars * 16);
      }
    }
    for (const sid of p.song) expect(p.patterns.some((x) => x.id === sid)).toBe(true);
    expect(p.patterns.some((x) => x.id === p.currentPatternId)).toBe(true);
  });
  it('standard track names exist for tutorials', () => {
    const names = createProject('blank').tracks.map((t) => t.name);
    for (const n of ['Kick', 'Snare', 'Hats', 'Open Hat', 'Ride', 'Crash', 'Break', 'Sub', 'Reese']) expect(names).toContain(n);
  });
  it('bass notes in templates are in a sensible range', () => {
    for (const t of TEMPLATES) {
      const p = createProject(t.id);
      for (const track of p.tracks.filter((x) => x.kind === 'bass')) {
        for (const pat of p.patterns) {
          for (const s of pat.steps[track.id]) if (s.on) expect(s.note).toBeGreaterThanOrEqual(24);
        }
      }
    }
  });
});

describe('sanitizeProject', () => {
  it('round-trips a project through JSON', () => {
    const p = createProject('neuro');
    const back = sanitizeProject(JSON.parse(JSON.stringify(p)));
    expect(back.bpm).toBe(p.bpm);
    expect(back.patterns).toHaveLength(p.patterns.length);
  });
  it('rejects junk', () => {
    expect(() => sanitizeProject({ hello: 1 })).toThrow();
    expect(() => sanitizeProject(null)).toThrow();
  });
  it('repairs missing lanes and bad song references', () => {
    const p = createProject('twoStep');
    const raw = JSON.parse(JSON.stringify(p));
    delete raw.patterns[0].steps[p.tracks[0].id];
    raw.song.push('nope');
    raw.bpm = 9999;
    const fixed = sanitizeProject(raw);
    expect(fixed.patterns[0].steps[p.tracks[0].id]).toHaveLength(16);
    expect(fixed.song).not.toContain('nope');
    expect(fixed.bpm).toBe(220);
  });
});

describe('lessons', () => {
  it('reference only real tracks, templates and 16-step lanes', () => {
    const names = new Set(createProject('blank').tracks.map((t) => t.name));
    const templates = new Set(TEMPLATES.map((t) => t.id));
    for (const l of LESSONS) {
      expect(l.blocks.length).toBeGreaterThan(3);
      let loaded = l.id === 'welcome';
      for (const b of l.blocks) {
        if (b.type === 'loadTemplate') {
          expect(templates.has(b.template), `${l.id}: ${b.template}`).toBe(true);
          loaded = true;
        }
        if (b.type === 'setSteps') {
          expect(loaded, `${l.id} sets steps before loading a template`).toBe(true);
          expect(names.has(b.trackName), `${l.id}: ${b.trackName}`).toBe(true);
          expect(b.pattern.replace(/[\s|]/g, '').length, `${l.id}: ${b.pattern}`).toBe(16);
        }
        if (b.type === 'quiz') expect(b.answer).toBeLessThan(b.choices.length);
      }
    }
    const ids = LESSONS.map((l) => l.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe('guessLoopBpm', () => {
  it('finds the tempo of a 2-bar loop', () => {
    const twoBarsAt170 = (60 / 170) * 8;
    expect(guessLoopBpm(twoBarsAt170)).toBe(170);
  });
});

describe('break bank', () => {
  it('has eight distinct two-bar breaks', () => {
    expect(BREAKS).toHaveLength(8);
    expect(new Set(BREAKS.map((b) => b.id)).size).toBe(8);
    for (const b of BREAKS) for (const h of b.hits) expect(h.step).toBeLessThan(32);
  });
  it('includes a cowbell break with the bell on every beat', () => {
    const cb = BREAKS.find((b) => b.id === 'builtin:cowbell')!;
    const bellSteps = cb.hits.filter((h) => h.sound === 'cowbell').map((h) => h.step);
    for (const beat of [0, 4, 8, 12, 16, 20, 24, 28]) expect(bellSteps).toContain(beat);
  });
  it('has a cowbell in the kit and in the standard tracks', () => {
    expect(DRUM_SOUNDS.some((d) => d.id === 'cowbell')).toBe(true);
    expect(createProject('blank').tracks.some((t) => t.name === 'Cowbell')).toBe(true);
  });
});

describe('share links', () => {
  it('round-trips a project through a compressed URL', async () => {
    const p = createProject('neuro');
    const payload = await encodeShare(p);
    const url = shareUrl(payload, 'https://example.test/app/');
    expect(url.length).toBeLessThan(4000);
    const back = await decodeShare(readShareFromHash(new URL(url).hash)!);
    expect(back.bpm).toBe(p.bpm);
    expect(back.tracks.map((t) => t.name)).toEqual(p.tracks.map((t) => t.name));
    for (const pat of p.patterns) {
      const b = back.patterns.find((x) => x.id === pat.id)!;
      for (const [k, lane] of Object.entries(pat.steps)) {
        expect(b.steps[k].map((s) => [s.on, s.vel, s.note, s.slice, s.tie])).toEqual(lane.map((s) => [s.on, s.vel, s.note, s.slice, s.tie]));
      }
    }
    expect(back.tracks.find((t) => t.name === 'Sub')?.duck?.source).toBe(back.tracks.find((t) => t.name === 'Kick')?.id);
  });
  it('ignores hashes without a payload', () => {
    expect(readShareFromHash('#foo=bar')).toBeNull();
    expect(readShareFromHash('')).toBeNull();
  });
});

describe('fx and sidechain defaults', () => {
  it('has five transition sounds and an FX lane in the kit', () => {
    expect(FX_SOUNDS.map((f) => f.id)).toEqual(['riser', 'downlifter', 'impact', 'subDrop', 'reverseCrash']);
    const p = createProject('blank');
    expect(p.tracks.some((t) => t.kind === 'fx')).toBe(true);
    const sub = p.tracks.find((t) => t.name === 'Sub')!;
    expect(sub.duck?.source).toBe(p.tracks.find((t) => t.name === 'Kick')!.id);
  });
  it('amen jungle template uses a riser into an impact', () => {
    const p = createProject('amenJungle');
    const fx = p.tracks.find((t) => t.name === 'FX')!;
    const impact = p.tracks.find((t) => t.name === 'Impact')!;
    expect(fx.fxBars).toBe(1);
    expect(p.patterns[2].steps[fx.id][0].on).toBe(true);
    expect(p.patterns[1].steps[impact.id][0].on).toBe(true);
    for (const pat of p.patterns) expect(pat.steps[impact.id]).toHaveLength(16);
  });
});
