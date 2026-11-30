// Single shared AudioContext. Browsers (especially iOS) require a user
// gesture before audio can start, so we create it lazily and resume it on
// the first pointer/key event.

let ctx: AudioContext | null = null;
const listeners = new Set<(c: AudioContext) => void>();

export function getAudioContext(): AudioContext {
  if (!ctx) {
    ctx = new AudioContext({ latencyHint: 'interactive' });
    listeners.forEach((l) => l(ctx!));
  }
  return ctx;
}

export function onAudioContextReady(fn: (c: AudioContext) => void): void {
  if (ctx) fn(ctx);
  else listeners.add(fn);
}

/** Try to unlock audio. Safe to call repeatedly. */
export async function unlockAudio(): Promise<AudioContext> {
  const c = getAudioContext();
  if (c.state !== 'running') {
    try {
      await c.resume();
    } catch {
      /* ignore; next gesture will retry */
    }
  }
  return c;
}

export function installUnlockHandlers(): void {
  const handler = () => {
    void unlockAudio();
  };
  for (const ev of ['pointerdown', 'keydown', 'touchend'] as const) {
    window.addEventListener(ev, handler, { passive: true });
  }
}
