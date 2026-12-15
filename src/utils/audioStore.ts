import type { AttachedAudioEntry } from '../types/music';

const DB_NAME = 'lobbyflow_audio_db';
const DB_VERSION = 1;
const STORE_NAME = 'tracks';

interface StoredAudioRecord {
  code: string;
  fileName: string;
  mimeType: string;
  size: number;
  durationSec?: number;
  blob: Blob;
}

function openAudioDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof window === 'undefined' || !('indexedDB' in window)) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = window.indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'code' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open error'));
  });
}

export async function saveAudioBlobToDb(entry: AttachedAudioEntry): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const record: StoredAudioRecord = {
        code: entry.code,
        fileName: entry.fileName,
        mimeType: entry.mimeType,
        size: entry.size,
        durationSec: entry.durationSec,
        blob: entry.blob,
      };
      store.put(record);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB write error'));
    });
    db.close();
  } catch {
    // Gracefully fall back to in-memory audio map when IndexedDB is unavailable
  }
}

export async function loadAllAudioBlobsFromDb(): Promise<Record<string, AttachedAudioEntry>> {
  try {
    const db = await openAudioDb();
    const records = await new Promise<StoredAudioRecord[]>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => resolve((req.result as StoredAudioRecord[]) ?? []);
      req.onerror = () => reject(req.error ?? new Error('IndexedDB read error'));
    });
    db.close();

    const map: Record<string, AttachedAudioEntry> = {};
    for (const rec of records) {
      if (rec && rec.code && rec.blob) {
        map[rec.code] = {
          code: rec.code,
          fileName: rec.fileName,
          mimeType: rec.mimeType,
          size: rec.size,
          durationSec: rec.durationSec,
          blob: rec.blob,
          objectUrl: URL.createObjectURL(rec.blob),
        };
      }
    }
    return map;
  } catch {
    return {};
  }
}

export async function deleteAudioBlobFromDb(code: string): Promise<void> {
  try {
    const db = await openAudioDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(code);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error ?? new Error('IndexedDB delete error'));
    });
    db.close();
  } catch {
    // Ignore
  }
}
