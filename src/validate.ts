import {
  AMBIENT_MODES,
  CHIME_SOUNDS,
  DEFAULT_SETTINGS,
  type AmbientMode,
  type AppData,
  type ChimeSound,
  type Phase,
  type SessionRecord,
  type Settings,
  type Task,
  type ThemeMode,
  type TimerState,
} from "./types";

type UnknownRecord = Record<string, unknown>;

const PHASES: readonly Phase[] = ["focus", "shortBreak", "longBreak"];
const THEMES: readonly ThemeMode[] = ["light", "dark", "system"];

let generatedIdCounter = 0;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function makeId(now: number): string {
  generatedIdCounter += 1;
  const cryptoObject = globalThis.crypto as Crypto | undefined;
  if (cryptoObject?.randomUUID) return cryptoObject.randomUUID();
  return `kelo-${now}-${generatedIdCounter}`;
}

function finiteNumber(value: unknown, fallback: number): number {
  return typeof value === "number" && Number.isFinite(value) ? value : fallback;
}

function clampInteger(value: unknown, min: number, max: number, fallback: number): number {
  const number = finiteNumber(value, fallback);
  return Math.min(max, Math.max(min, Math.round(number)));
}

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  const number = finiteNumber(value, fallback);
  return Math.min(max, Math.max(min, number));
}

function booleanValue(value: unknown, fallback: boolean): boolean {
  return typeof value === "boolean" ? value : fallback;
}

function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

export function sanitizeSettings(raw: unknown): Settings {
  const settings = isRecord(raw) ? raw : {};
  return {
    focusMin: clampInteger(settings.focusMin, 5, 120, DEFAULT_SETTINGS.focusMin),
    shortBreakMin: clampInteger(settings.shortBreakMin, 1, 30, DEFAULT_SETTINGS.shortBreakMin),
    longBreakMin: clampInteger(settings.longBreakMin, 5, 60, DEFAULT_SETTINGS.longBreakMin),
    longBreakEvery: clampInteger(settings.longBreakEvery, 2, 8, DEFAULT_SETTINGS.longBreakEvery),
    autoStartNext: booleanValue(settings.autoStartNext, DEFAULT_SETTINGS.autoStartNext),
    soundEnabled: booleanValue(settings.soundEnabled, DEFAULT_SETTINGS.soundEnabled),
    notificationEnabled: booleanValue(
      settings.notificationEnabled,
      DEFAULT_SETTINGS.notificationEnabled,
    ),
    chimeSound: enumValue(
      settings.chimeSound,
      CHIME_SOUNDS,
      DEFAULT_SETTINGS.chimeSound,
    ) as ChimeSound,
    soundVolume: clampInteger(settings.soundVolume, 0, 100, DEFAULT_SETTINGS.soundVolume),
    ambientMode: enumValue(
      settings.ambientMode,
      AMBIENT_MODES,
      DEFAULT_SETTINGS.ambientMode,
    ) as AmbientMode,
    ambientVolume: clampInteger(settings.ambientVolume, 0, 100, DEFAULT_SETTINGS.ambientVolume),
    theme: enumValue(settings.theme, THEMES, DEFAULT_SETTINGS.theme),
  };
}

function sanitizeTasks(raw: unknown, now: number): { tasks: Task[]; idMap: Map<string, string> } {
  const tasks: Task[] = [];
  const idMap = new Map<string, string>();
  const seenIds = new Set<string>();

  if (!Array.isArray(raw)) return { tasks, idMap };

  for (const item of raw) {
    if (!isRecord(item)) continue;
    const title = typeof item.title === "string" ? item.title.trim().slice(0, 120) : "";
    if (!title) continue;

    const originalId = typeof item.id === "string" && item.id.trim() ? item.id.trim() : "";
    let id = originalId || makeId(now);
    if (seenIds.has(id)) id = makeId(now);
    seenIds.add(id);
    if (originalId && !idMap.has(originalId)) idMap.set(originalId, id);

    tasks.push({
      id,
      title,
      estimate: clampInteger(item.estimate, 1, 12, 1),
      completed: Math.max(0, clampInteger(item.completed, 0, 999, 0)),
      done: booleanValue(item.done, false),
      createdAt: Math.max(0, finiteNumber(item.createdAt, now)),
    });
  }

  return { tasks, idMap };
}

function sanitizeSessions(raw: unknown, now: number, idMap: Map<string, string>): SessionRecord[] {
  const sessions: SessionRecord[] = [];
  const seenIds = new Set<string>();

  if (!Array.isArray(raw)) return sessions;

  for (const item of raw) {
    if (!isRecord(item)) continue;
    if (typeof item.kind !== "string" || !PHASES.includes(item.kind as Phase)) continue;
    const kind = item.kind as Phase;

    const startedAt = finiteNumber(item.startedAt, Number.NaN);
    let endedAt = finiteNumber(item.endedAt, Number.NaN);
    if (!Number.isFinite(startedAt) || !Number.isFinite(endedAt)) continue;
    if (endedAt < startedAt) endedAt = startedAt;

    const originalId = typeof item.id === "string" && item.id.trim() ? item.id.trim() : "";
    let id = originalId || makeId(now);
    if (seenIds.has(id)) id = makeId(now);
    seenIds.add(id);

    const rawTaskId =
      typeof item.taskId === "string" && item.taskId.trim() ? item.taskId.trim() : null;
    const taskId = rawTaskId ? (idMap.get(rawTaskId) ?? rawTaskId) : null;
    const durationSec = Math.max(
      0,
      clampInteger(item.durationSec, 0, 7 * 24 * 60 * 60, Math.round((endedAt - startedAt) / 1000)),
    );

    sessions.push({
      id,
      taskId,
      kind,
      startedAt,
      endedAt,
      durationSec,
      completed: booleanValue(item.completed, false),
    });
  }

  return sessions.sort((a, b) => a.startedAt - b.startedAt);
}

function sanitizeTimer(raw: unknown, settings: Settings): TimerState | null {
  if (!isRecord(raw)) return null;

  const phase = enumValue(raw.phase, PHASES, "focus" as Phase);
  const status = raw.status === "running" || raw.status === "paused" ? raw.status : "idle";
  const fallbackTotal =
    (phase === "focus"
      ? settings.focusMin
      : phase === "shortBreak"
        ? settings.shortBreakMin
        : settings.longBreakMin) * 60_000;
  const rawTotal = finiteNumber(raw.totalMs, Number.NaN);
  const totalMs =
    Number.isFinite(rawTotal) && rawTotal > 0
      ? clampNumber(rawTotal, 1, 24 * 60 * 60_000, fallbackTotal)
      : fallbackTotal;
  const remainingMs = clampNumber(raw.remainingMs, 0, totalMs, totalMs);
  const endAt = status === "running" ? Math.max(0, finiteNumber(raw.endAt, 0)) : 0;

  return {
    phase,
    status,
    remainingMs,
    endAt,
    totalMs,
    completedInSet: clampInteger(raw.completedInSet, 0, 8, 0),
  };
}

/**
 * Convert persisted or imported JSON into a safe AppData value.
 *
 * This is intentionally forgiving for app startup: invalid entries are dropped
 * or clamped instead of crashing the timer. Backup import uses the same rules,
 * then asks the user to confirm the replacement.
 */
export function sanitizeAppData(raw: unknown, now = Date.now()): AppData {
  const source = isRecord(raw) ? raw : {};
  const settings = sanitizeSettings(source.settings);
  const { tasks, idMap } = sanitizeTasks(source.tasks, now);
  const taskIds = new Set(tasks.map((task) => task.id));

  const rawActiveTaskId =
    typeof source.activeTaskId === "string" && source.activeTaskId.trim()
      ? source.activeTaskId.trim()
      : null;
  const mappedActiveTaskId = rawActiveTaskId
    ? (idMap.get(rawActiveTaskId) ?? rawActiveTaskId)
    : null;

  return {
    schemaVersion: 1,
    tasks,
    sessions: sanitizeSessions(source.sessions, now, idMap),
    settings,
    activeTaskId: mappedActiveTaskId && taskIds.has(mappedActiveTaskId) ? mappedActiveTaskId : null,
    timer: sanitizeTimer(source.timer, settings),
  };
}
