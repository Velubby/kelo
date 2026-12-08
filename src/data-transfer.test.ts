import { describe, expect, it } from "vitest";
import { backupFileName, parseBackup, serializeBackup } from "./data-transfer";
import { sanitizeAppData, sanitizeSettings } from "./validate";
import { CHIME_PATTERNS } from "./alerts";
import { defaultData } from "./store";

const NOW = new Date("2026-12-09T10:00:00Z").getTime();

describe("sanitizeSettings", () => {
  it("clamps numbers and rejects unknown enums", () => {
    const settings = sanitizeSettings({
      focusMin: 999,
      shortBreakMin: 0,
      longBreakMin: "15",
      longBreakEvery: 99,
      autoStartNext: "yes",
      soundEnabled: false,
      notificationEnabled: false,
      chimeSound: "air-horn",
      soundVolume: 140,
      ambientMode: "rain",
      ambientVolume: -10,
      theme: "sepia",
    });

    expect(settings).toMatchObject({
      focusMin: 120,
      shortBreakMin: 1,
      longBreakMin: 15,
      longBreakEvery: 8,
      autoStartNext: false,
      soundEnabled: false,
      notificationEnabled: false,
      chimeSound: "marimba",
      soundVolume: 100,
      ambientMode: "rain",
      ambientVolume: 0,
      theme: "system",
    });
  });
});

describe("sanitizeAppData", () => {
  it("returns defaults for non-object data", () => {
    expect(sanitizeAppData(null, NOW)).toEqual(defaultData());
  });

  it("sanitizes tasks, sessions, active task, and timer", () => {
    const data = sanitizeAppData(
      {
        schemaVersion: 99,
        settings: { focusMin: 30, theme: "dark" },
        tasks: [
          {
            id: "a",
            title: "  Write docs  ",
            estimate: 99,
            completed: -2,
            done: "no",
            createdAt: "now",
          },
          { id: "a", title: "Duplicate id", estimate: 2, completed: 1, done: true, createdAt: NOW },
          { id: "bad", title: "   ", estimate: 1 },
          null,
        ],
        sessions: [
          {
            id: "s1",
            taskId: "a",
            kind: "focus",
            startedAt: NOW - 1_500_000,
            endedAt: NOW - 500_000,
            durationSec: "1500",
            completed: true,
          },
          { id: "s2", taskId: "missing", kind: "bogus", startedAt: 1, endedAt: 2 },
          { id: "s1", taskId: null, kind: "shortBreak", startedAt: 10, endedAt: 5 },
        ],
        activeTaskId: "missing",
        timer: { phase: "bogus", status: "flying", remainingMs: 999_999_999, totalMs: -1 },
      },
      NOW,
    );

    expect(data.schemaVersion).toBe(1);
    expect(data.tasks).toHaveLength(2);
    expect(data.tasks[0]).toMatchObject({
      title: "Write docs",
      estimate: 12,
      completed: 0,
      done: false,
    });
    expect(data.tasks[0]?.id).toBe("a");
    expect(data.tasks[1]?.id).not.toBe("a");
    expect(data.sessions).toHaveLength(2);
    expect(data.sessions.find((session) => session.kind === "focus")).toMatchObject({
      taskId: "a",
      kind: "focus",
      durationSec: 1000,
    });
    expect(data.activeTaskId).toBeNull();
    expect(data.timer).toMatchObject({ phase: "focus", status: "idle", totalMs: 30 * 60_000 });
    expect(data.timer?.remainingMs).toBe(data.timer?.totalMs);
  });
});

describe("backup transfer", () => {
  it("round-trips a wrapped backup", () => {
    const original = sanitizeAppData(
      {
        tasks: [
          {
            id: "t1",
            title: "Ship it",
            estimate: 3,
            completed: 1,
            done: false,
            createdAt: NOW - 1000,
          },
        ],
        sessions: [],
        settings: { ambientMode: "ocean", ambientVolume: 44 },
        activeTaskId: "t1",
        timer: null,
      },
      NOW,
    );

    const parsed = parseBackup(serializeBackup(original, new Date(NOW)), NOW);
    expect(parsed.exportedAt).toBe("2026-12-09T10:00:00.000Z");
    expect(parsed.data.tasks[0]?.title).toBe("Ship it");
    expect(parsed.data.settings.ambientMode).toBe("ocean");
    expect(parsed.data.settings.ambientVolume).toBe(44);
  });

  it("accepts a raw AppData export", () => {
    const parsed = parseBackup(
      JSON.stringify({ tasks: [], sessions: [], settings: { theme: "light" } }),
      NOW,
    );
    expect(parsed.data.settings.theme).toBe("light");
    expect(parsed.exportedAt).toBeNull();
  });

  it("rejects malformed and unrelated JSON", () => {
    expect(() => parseBackup("{nope", NOW)).toThrow("not valid JSON");
    expect(() => parseBackup(JSON.stringify({ hello: "world" }), NOW)).toThrow("not a Kelo backup");
    expect(() => parseBackup(JSON.stringify({ app: "other", tasks: [] }), NOW)).toThrow(
      "not a Kelo backup",
    );
  });

  it("formats local backup filenames", () => {
    expect(backupFileName(new Date(2026, 0, 5, 12, 0, 0))).toBe("kelo-backup-2026-01-05.json");
  });
});

describe("chime patterns", () => {
  it("defines distinct patterns for every sound", () => {
    const patterns = Object.values(CHIME_PATTERNS);
    expect(patterns).toHaveLength(4);
    expect(
      new Set(patterns.map((pattern) => pattern.map((note) => note.freq).join(","))).size,
    ).toBe(4);
    for (const pattern of patterns) {
      expect(pattern.length).toBeGreaterThan(0);
      expect(pattern.every((note) => note.freq > 0 && note.duration > 0)).toBe(true);
    }
  });
});
