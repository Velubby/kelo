import { load, type Store } from "@tauri-apps/plugin-store";
import type { AppData } from "./types";
import { sanitizeAppData } from "./validate";

const FILE = "kelo.json";
const KEY = "data";
const LS_KEY = "kelo-data";

let tauriStore: Store | null = null;
let data: AppData = defaultData();
const listeners = new Set<(d: AppData) => void>();
let saveTimer: number | undefined;
let loadFailed = false;

export function isTauri(): boolean {
  return "__TAURI_INTERNALS__" in window;
}

/** True when the persisted store could not be read; the app runs on defaults. */
export function storeLoadFailed(): boolean {
  return loadFailed;
}

export function defaultData(): AppData {
  return sanitizeAppData(null);
}

function migrate(raw: unknown): AppData {
  return sanitizeAppData(raw);
}

export async function initStore(): Promise<AppData> {
  if (isTauri()) {
    try {
      tauriStore = await load(FILE, { autoSave: false });
      const stored = await tauriStore.get<unknown>(KEY);
      if (stored) data = migrate(stored);
    } catch (err) {
      // Never overwrite a store we could not read: keep persistence off for this
      // run and let the UI tell the user we started fresh.
      loadFailed = true;
      tauriStore = null;
      console.error("Could not read saved data:", err);
    }
  } else {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      try {
        data = migrate(JSON.parse(raw) as unknown);
      } catch {
        data = defaultData();
      }
    }
  }
  return data;
}

export function getData(): AppData {
  return data;
}

export function update(mutator: (d: AppData) => void): void {
  mutator(data);
  listeners.forEach((fn) => fn(data));
  scheduleSave();
}

/** Replace all persisted data (used by backup import). The caller confirms first. */
export function replaceData(next: unknown): AppData {
  data = sanitizeAppData(next);
  listeners.forEach((fn) => fn(data));
  scheduleSave();
  return data;
}

export function subscribe(fn: (d: AppData) => void): () => void {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

function scheduleSave(): void {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => void save(), 250);
}

async function save(): Promise<void> {
  if (tauriStore) {
    await tauriStore.set(KEY, data);
    await tauriStore.save();
  } else if (!isTauri()) {
    // Only the browser dev fallback writes to localStorage. Inside Tauri a
    // missing store must not silently fork the data into a second location.
    localStorage.setItem(LS_KEY, JSON.stringify(data));
  }
}

/** Write immediately, skipping the debounce. Used when the window is closing. */
export async function flushSave(): Promise<void> {
  window.clearTimeout(saveTimer);
  saveTimer = undefined;
  await save();
}
