import type { AppData } from "./types";
import { sanitizeAppData } from "./validate";

export interface KeloBackup {
  app: "kelo";
  kind: "backup";
  schemaVersion: 1;
  exportedAt: string;
  data: AppData;
}

export interface ParsedBackup {
  data: AppData;
  exportedAt: string | null;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function serializeBackup(data: AppData, exportedAt = new Date()): string {
  const backup: KeloBackup = {
    app: "kelo",
    kind: "backup",
    schemaVersion: 1,
    exportedAt: exportedAt.toISOString(),
    data: sanitizeAppData(data, exportedAt.getTime()),
  };
  return JSON.stringify(backup, null, 2);
}

export function backupFileName(date = new Date()): string {
  const pad = (value: number): string => String(value).padStart(2, "0");
  const day = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `kelo-backup-${day}.json`;
}

/**
 * Parse either a current Kelo backup wrapper or a raw exported AppData object.
 * Throws user-facing errors for malformed or unrelated JSON.
 */
export function parseBackup(text: string, now = Date.now()): ParsedBackup {
  let raw: unknown;
  try {
    raw = JSON.parse(text) as unknown;
  } catch {
    throw new Error("That file is not valid JSON.");
  }

  if (!isRecord(raw)) throw new Error("That file is not a Kelo backup.");

  const hasWrapperData = isRecord(raw.data);
  const maybeApp = typeof raw.app === "string" ? raw.app : null;
  if (maybeApp !== null && maybeApp !== "kelo") {
    throw new Error("That file is not a Kelo backup.");
  }

  const payload = hasWrapperData ? raw.data : raw;
  if (!isRecord(payload)) throw new Error("That file is not a Kelo backup.");

  const looksLikeAppData =
    "tasks" in payload ||
    "sessions" in payload ||
    "settings" in payload ||
    "schemaVersion" in payload;
  if (!looksLikeAppData) throw new Error("That file is not a Kelo backup.");

  const exportedAt =
    typeof raw.exportedAt === "string" && raw.exportedAt.trim() ? raw.exportedAt.trim() : null;

  return {
    data: sanitizeAppData(payload, now),
    exportedAt,
  };
}
