// Share a project as a URL: JSON -> deflate -> base64url in the hash.

import type { Project } from '../types';
import { sanitizeProject } from './persistence';

const PARAM = 'p';

function toBase64Url(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((s.length + 3) % 4);
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

async function pipe(bytes: Uint8Array, stream: GenericTransformStream): Promise<Uint8Array> {
  const src = new Blob([bytes as BlobPart]).stream().pipeThrough(stream);
  return new Uint8Array(await new Response(src).arrayBuffer());
}

/** Strip anything that is not needed to reproduce the music. */
function compact(p: Project): unknown {
  const patterns = p.patterns.map((pat) => ({
    ...pat,
    steps: Object.fromEntries(
      Object.entries(pat.steps).map(([k, lane]) => [
        k,
        lane.map((s) => {
          if (!s.on && !s.tie) return 0;
          const o: Record<string, unknown> = { ...s };
          if (o.vel === 1) delete o.vel;
          return o;
        }),
      ]),
    ),
  }));
  // user samples cannot travel in a link; tracks that used them fall back on load
  return { ...p, patterns, samples: p.samples.filter((s) => s.builtin) };
}

function expand(raw: unknown): unknown {
  const p = raw as { patterns?: { steps: Record<string, unknown[]> }[] };
  p.patterns?.forEach((pat) => {
    for (const k of Object.keys(pat.steps)) {
      pat.steps[k] = pat.steps[k].map((s) => (s === 0 ? { on: false, vel: 1 } : { vel: 1, ...(s as object) }));
    }
  });
  return p;
}

export async function encodeShare(p: Project): Promise<string> {
  const json = new TextEncoder().encode(JSON.stringify(compact(p)));
  let payload: string;
  if (typeof CompressionStream !== 'undefined') {
    payload = 'z' + toBase64Url(await pipe(json, new CompressionStream('deflate-raw')));
  } else {
    payload = 'j' + toBase64Url(json);
  }
  return payload;
}

export async function decodeShare(payload: string): Promise<Project> {
  const kind = payload[0];
  const bytes = fromBase64Url(payload.slice(1));
  let json: Uint8Array;
  if (kind === 'z') {
    if (typeof DecompressionStream === 'undefined') throw new Error('This browser cannot open compressed links');
    json = await pipe(bytes, new DecompressionStream('deflate-raw'));
  } else json = bytes;
  const raw = JSON.parse(new TextDecoder().decode(json));
  return sanitizeProject(expand(raw));
}

export function shareUrl(payload: string, base = location.href.split('#')[0]): string {
  return `${base}#${PARAM}=${payload}`;
}

export function readShareFromHash(hash = location.hash): string | null {
  const m = hash.match(new RegExp(`[#&]${PARAM}=([^&]+)`));
  return m ? m[1] : null;
}
