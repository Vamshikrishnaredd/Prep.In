// A reader's own copy of a workbook PDF. It stays in this browser: the file and its text index in IndexedDB,
// a small summary (name, chapters, last page) in localStorage. Nothing here is sent to a server.

import type { Chapter, WorkbookScan } from "./workbook-scan";

export type WorkbookInfo = {
  name: string;
  size: number;
  /** False when the browser refused to store the file, so it lasts only until the tab closes. */
  kept: boolean;
  pages?: number;
  fingerprint?: string;
  version?: string | null;
  chapters?: Chapter[];
  /** Last page read. */
  page?: number;
  /** The exact place: the page under the top bar and how far down it (0 to 1). */
  at?: [number, number];
  /** A zoom the reader chose, as page points to screen pixels. Absent means "fit". */
  zoom?: number;
};
export type Shelf = Record<string, WorkbookInfo>;

const KEY = "prepin.workbook.v1";
const EMPTY: Shelf = {};
/** What the server renders with: it cannot know what this device holds. */
export const UNKNOWN_SHELF: Shelf = {};

let raw: string | null = null;
let cache: Shelf = EMPTY;
const listeners = new Set<() => void>();

export function readShelf(): Shelf {
  let r: string | null = null;
  try {
    r = window.localStorage.getItem(KEY);
  } catch {
    return cache;
  }
  if (r !== raw) {
    raw = r;
    try {
      const parsed: unknown = r ? JSON.parse(r) : EMPTY;
      cache = parsed && typeof parsed === "object" ? (parsed as Shelf) : EMPTY;
    } catch {
      cache = EMPTY;
    }
  }
  return cache;
}

export function serverShelf(): Shelf {
  return UNKNOWN_SHELF;
}

export function subscribeShelf(cb: () => void): () => void {
  listeners.add(cb);
  window.addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    window.removeEventListener("storage", cb);
  };
}

function writeShelf(next: Shelf) {
  cache = next;
  raw = JSON.stringify(next);
  try {
    window.localStorage.setItem(KEY, raw);
  } catch {
    /* storage full or blocked: keep the in-memory copy */
  }
  listeners.forEach((l) => l());
}

/** Records a newly added file, replacing what was known about the slot. */
export function setWorkbook(slot: string, info: WorkbookInfo) {
  writeShelf({ ...readShelf(), [slot]: info });
}

/** Updates what is known about a saved file. Does nothing if the slot is empty. */
export function patchWorkbook(slot: string, patch: Partial<WorkbookInfo>) {
  const shelf = readShelf();
  const old = shelf[slot];
  if (!old) return;
  writeShelf({ ...shelf, [slot]: { ...old, ...patch } });
}

export function dropWorkbook(slot: string) {
  const shelf = readShelf();
  if (!(slot in shelf)) return;
  const next = { ...shelf };
  delete next[slot];
  writeShelf(next);
}

// The last page read changes on every scroll, so it is written at most twice a second.
let pending: { slot: string; page: number; at: [number, number] } | null = null;
let timer: ReturnType<typeof setTimeout> | null = null;

export function flushProgress() {
  if (timer) clearTimeout(timer);
  timer = null;
  if (!pending) return;
  const { slot, page, at } = pending;
  pending = null;
  patchWorkbook(slot, { page, at });
}

export function noteProgress(slot: string, page: number, at: [number, number]) {
  pending = { slot, page, at };
  timer ??= setTimeout(flushProgress, 500);
}

// ---------------------------------------------------------------------------------------------------------------
// IndexedDB: the file itself and the scan of its text.

export type StoredFile = { name: string; size: number; data: ArrayBuffer };

const DB = "prepin-workbook";
const STORE = "kv";
/** Used when IndexedDB is missing or refuses (some private windows): the file then lives until the tab closes. */
const memory = new Map<string, unknown>();
let opening: Promise<IDBDatabase> | null = null;

function database(): Promise<IDBDatabase> {
  opening ??= new Promise<IDBDatabase>((resolve, reject) => {
    if (typeof indexedDB === "undefined") {
      reject(new Error("no IndexedDB"));
      return;
    }
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB failed to open"));
    req.onblocked = () => reject(new Error("IndexedDB is blocked"));
  }).catch((e: unknown) => {
    opening = null;
    throw e;
  });
  return opening;
}

async function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await database();
  return new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode);
    const req = work(tx.objectStore(STORE));
    tx.oncomplete = () => resolve(req.result);
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB write failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB write was aborted"));
  });
}

async function put(key: string, value: unknown): Promise<boolean> {
  try {
    await run("readwrite", (s) => s.put(value, key));
    memory.delete(key);
    return true;
  } catch {
    memory.set(key, value);
    return false;
  }
}

async function get<T>(key: string): Promise<T | undefined> {
  if (memory.has(key)) return memory.get(key) as T;
  try {
    return (await run("readonly", (s) => s.get(key))) as T | undefined;
  } catch {
    return undefined;
  }
}

async function del(key: string): Promise<void> {
  memory.delete(key);
  try {
    await run("readwrite", (s) => s.delete(key));
  } catch {
    /* nothing was stored */
  }
}

/** Saves the file on this device. Resolves to false if the browser would not store it (it then lasts until the tab closes). */
export function saveFile(slot: string, file: StoredFile): Promise<boolean> {
  return put(`file:${slot}`, file);
}

export async function loadFile(slot: string): Promise<StoredFile | null> {
  const file = await get<StoredFile>(`file:${slot}`);
  return file && file.data instanceof ArrayBuffer ? file : null;
}

export function saveScan(fingerprint: string, scan: WorkbookScan): Promise<boolean> {
  return put(`scan:${fingerprint}`, scan);
}

export async function loadScan(fingerprint: string, pages: number): Promise<WorkbookScan | null> {
  const scan = await get<WorkbookScan>(`scan:${fingerprint}`);
  return scan && scan.v === 1 && scan.pages === pages && Array.isArray(scan.text) ? scan : null;
}

/** Removes the file and its text index from this device. */
export async function removeFile(slot: string, fingerprint?: string): Promise<void> {
  await del(`file:${slot}`);
  if (fingerprint) await del(`scan:${fingerprint}`);
}
