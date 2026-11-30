import type { App } from '../app';
import type { FxSettings } from '../types';
import { button, el, slider, toggle } from './dom';
import { hz, panFmt, pct } from './sequencer';

export function renderMixView(app: App): HTMLElement {
  const p = app.project;
  const strips = p.tracks.map((t) => {
    const q = (patch: Partial<typeof t>) => app.updateTrack(t.id, patch, { quiet: true });
    const c = (patch: Partial<typeof t>) => app.updateTrack(t.id, patch);
    return el(
      'div',
      { class: `strip${t.mute ? ' muted' : ''}`, style: { '--c': t.color } },
      el('div', { class: 'strip-name' }, t.name),
      slider({ label: 'Pan', min: -1, max: 1, value: t.pan, compact: true, format: panFmt, onInput: (v) => q({ pan: v }), onChange: (v) => c({ pan: v }) }),
      slider({ label: 'LPF', min: 60, max: 20000, log: true, value: t.cutoff, compact: true, format: hz, onInput: (v) => q({ cutoff: v }), onChange: (v) => c({ cutoff: v }) }),
      slider({ label: 'Rev', min: 0, max: 1, value: t.reverbSend, compact: true, format: pct, onInput: (v) => q({ reverbSend: v }), onChange: (v) => c({ reverbSend: v }) }),
      slider({ label: 'Dly', min: 0, max: 1, value: t.delaySend, compact: true, format: pct, onInput: (v) => q({ delaySend: v }), onChange: (v) => c({ delaySend: v }) }),
      slider({ label: 'Vol', min: 0, max: 1.5, value: t.gain, vertical: true, format: pct, onInput: (v) => q({ gain: v }), onChange: (v) => c({ gain: v }) }),
      el(
        'div',
        { class: 'ms' },
        toggle('M', t.mute, () => c({ mute: !t.mute }), 'mute'),
        toggle('S', t.solo, () => c({ solo: !t.solo }), 'solo'),
      ),
    );
  });

  const fx = p.fx;
  const setFx = (patch: Partial<FxSettings>, quiet = false) => {
    if (quiet) {
      app.quietPatch((proj) => ({ ...proj, fx: { ...proj.fx, ...patch } }));
      return;
    }
    app.store.commit((proj) => ({ ...proj, fx: { ...proj.fx, ...patch } }));
  };

  const meter = el('canvas', { class: 'meter', width: 24, height: 160, 'aria-label': 'Master level' }) as HTMLCanvasElement;
  startMeter(app, meter);

  const master = el(
    'div',
    { class: 'strip master' },
    el('div', { class: 'strip-name' }, 'Master'),
    slider({ label: 'Reverb size', min: 0, max: 1, value: fx.reverbSize, compact: true, format: pct, onInput: (v) => setFx({ reverbSize: v }, true), onChange: (v) => setFx({ reverbSize: v }) }),
    slider({ label: 'Reverb tone', min: 0, max: 1, value: fx.reverbTone, compact: true, format: pct, onInput: (v) => setFx({ reverbTone: v }, true), onChange: (v) => setFx({ reverbTone: v }) }),
    slider({
      label: 'Delay time',
      min: 0,
      max: 1,
      value: fx.delayTime,
      compact: true,
      format: (v) => (v < 0.02 ? 'sync ⅜' : `${Math.round(v * 1000)} ms`),
      onInput: (v) => setFx({ delayTime: v < 0.02 ? 0 : v }, true),
      onChange: (v) => setFx({ delayTime: v < 0.02 ? 0 : v }),
    }),
    slider({ label: 'Delay fdbk', min: 0, max: 0.9, value: fx.delayFeedback, compact: true, format: pct, onInput: (v) => setFx({ delayFeedback: v }, true), onChange: (v) => setFx({ delayFeedback: v }) }),
    el(
      'div',
      { class: 'master-fader' },
      slider({ label: 'Out', min: 0, max: 1.2, value: fx.masterGain, vertical: true, format: pct, onInput: (v) => setFx({ masterGain: v }, true), onChange: (v) => setFx({ masterGain: v }) }),
      meter,
    ),
    toggle('Limiter', fx.limiter, () => setFx({ limiter: !fx.limiter }), 'small'),
  );

  return el(
    'section',
    { class: 'view mix' },
    el('p', { class: 'muted hint' }, 'Faders are per track. Reverb and delay are shared sends: turn a track up into them here or in its settings. The limiter is a safety net, not a loudness tool.'),
    el('div', { class: 'strips' }, strips, master),
    el(
      'div',
      { class: 'row' },
      button('Reset all faders', () => app.store.commit((proj) => ({ ...proj, tracks: proj.tracks.map((t) => ({ ...t, gain: 0.8, mute: false, solo: false })) })), { class: 'small' }),
    ),
  );
}

let meterRaf = 0;
function startMeter(app: App, canvas: HTMLCanvasElement) {
  cancelAnimationFrame(meterRaf);
  const data = new Float32Array(app.engine.analyser.fftSize);
  let hold = 0;
  const draw = () => {
    if (!canvas.isConnected) return;
    app.engine.analyser.getFloatTimeDomainData(data);
    let peak = 0;
    for (let i = 0; i < data.length; i++) peak = Math.max(peak, Math.abs(data[i]));
    hold = Math.max(peak, hold * 0.92);
    const g = canvas.getContext('2d')!;
    const H = canvas.height;
    g.clearRect(0, 0, canvas.width, H);
    g.fillStyle = 'rgba(255,255,255,0.06)';
    g.fillRect(0, 0, canvas.width, H);
    const db = 20 * Math.log10(Math.max(1e-5, hold));
    const frac = Math.max(0, Math.min(1, (db + 48) / 48));
    const grad = g.createLinearGradient(0, H, 0, 0);
    grad.addColorStop(0, '#5df2c2');
    grad.addColorStop(0.75, '#ffe15d');
    grad.addColorStop(1, '#ff5d5d');
    g.fillStyle = grad;
    g.fillRect(0, H - frac * H, canvas.width, frac * H);
    meterRaf = requestAnimationFrame(draw);
  };
  draw();
}
