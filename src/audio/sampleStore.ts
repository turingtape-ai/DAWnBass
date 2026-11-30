// User-imported samples persist in IndexedDB as their original file bytes and
// are decoded into the library on startup.

import type { SampleRef } from '../types';
import { library } from './library';

const DB = 'dawnbass';
const STORE = 'samples';

interface StoredSample {
  id: string;
  name: string;
  bpm?: number;
  bytes: ArrayBuffer;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const t = db.transaction(STORE, mode);
        const req = fn(t.objectStore(STORE));
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      }),
  );
}

export async function importSampleFile(ctx: BaseAudioContext, file: File, bpm?: number): Promise<SampleRef> {
  const bytes = await file.arrayBuffer();
  const buffer = await ctx.decodeAudioData(bytes.slice(0));
  const id = `user:${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  const name = file.name.replace(/\.[^.]+$/, '');
  try {
    await tx('readwrite', (s) => s.put({ id, name, bpm, bytes } satisfies StoredSample));
  } catch {
    /* storage unavailable (private mode); sample lives for this session only */
  }
  library.set(id, buffer);
  return { id, name, durationSec: buffer.duration, builtin: false, bpm };
}

export async function loadStoredSamples(ctx: BaseAudioContext): Promise<SampleRef[]> {
  let all: StoredSample[] = [];
  try {
    all = await tx<StoredSample[]>('readonly', (s) => s.getAll());
  } catch {
    return [];
  }
  const refs: SampleRef[] = [];
  for (const s of all) {
    try {
      const buffer = await ctx.decodeAudioData(s.bytes.slice(0));
      library.set(s.id, buffer);
      refs.push({ id: s.id, name: s.name, durationSec: buffer.duration, builtin: false, bpm: s.bpm });
    } catch {
      /* skip undecodable */
    }
  }
  return refs;
}

export async function deleteStoredSample(id: string): Promise<void> {
  try {
    await tx('readwrite', (s) => s.delete(id));
  } catch {
    /* ignore */
  }
  library.remove(id);
}

export async function updateStoredSampleMeta(id: string, patch: { name?: string; bpm?: number }): Promise<void> {
  try {
    const existing = await tx<StoredSample | undefined>('readonly', (s) => s.get(id));
    if (!existing) return;
    await tx('readwrite', (s) => s.put({ ...existing, ...patch }));
  } catch {
    /* ignore */
  }
}
