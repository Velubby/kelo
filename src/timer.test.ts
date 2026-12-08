import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { TimerEngine, type FocusEnd } from "./timer";
import { DEFAULT_SETTINGS, type Settings } from "./types";

function makeEngine(settings: Partial<Settings> = {}) {
  const events = {
    onTick: vi.fn(),
    onFocusEnd: vi.fn<(e: FocusEnd) => void>(),
    onPhaseComplete: vi.fn(),
    onPersist: vi.fn(),
  };
  const engine = new TimerEngine({ ...DEFAULT_SETTINGS, ...settings }, events);
  return { engine, events };
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 8, 9, 0, 0));
});

afterEach(() => {
  vi.useRealTimers();
});

describe("TimerEngine", () => {
  it("counts down and completes a focus phase", () => {
    const { engine, events } = makeEngine();
    engine.start();
    vi.advanceTimersByTime(25 * 60_000);

    expect(events.onFocusEnd).toHaveBeenCalledWith(
      expect.objectContaining({ completed: true, elapsedSec: 1500 }),
    );
    expect(events.onPhaseComplete).toHaveBeenCalledWith("focus", "shortBreak");
    expect(engine.snapshot().phase).toBe("shortBreak");
    expect(engine.snapshot().status).toBe("idle");
  });

  it("pauses and resumes without losing time", () => {
    const { engine } = makeEngine();
    engine.start();
    vi.advanceTimersByTime(5 * 60_000);
    engine.pause();

    const paused = engine.snapshot().remainingMs;
    expect(paused).toBe(20 * 60_000);

    // Wall clock keeps moving while paused; the timer does not.
    vi.advanceTimersByTime(10 * 60_000);
    expect(engine.snapshot().remainingMs).toBe(paused);

    engine.start();
    vi.advanceTimersByTime(20 * 60_000);
    expect(engine.snapshot().phase).toBe("shortBreak");
  });

  it("offers a long break after the configured number of focus sessions", () => {
    const { engine } = makeEngine({ focusMin: 1, shortBreakMin: 1, longBreakEvery: 2 });

    engine.start();
    vi.advanceTimersByTime(60_000); // focus #1 done -> short break
    engine.start();
    vi.advanceTimersByTime(60_000); // short break done -> focus
    engine.start();
    vi.advanceTimersByTime(60_000); // focus #2 done -> long break (every 2)

    expect(engine.snapshot().phase).toBe("longBreak");
  });

  it("does not credit a reset focus session", () => {
    const { engine, events } = makeEngine();
    engine.start();
    vi.advanceTimersByTime(60_000);
    engine.reset();

    expect(events.onFocusEnd).toHaveBeenCalledWith(expect.objectContaining({ completed: false }));
    expect(engine.snapshot().phase).toBe("focus");
    expect(engine.snapshot().status).toBe("idle");
  });

  it("does not credit skipped phases", () => {
    const { engine, events } = makeEngine();
    engine.skip();

    expect(events.onFocusEnd).not.toHaveBeenCalled();
    expect(engine.snapshot().phase).toBe("shortBreak");
  });

  it("discards a running session without recording it", () => {
    const { engine, events } = makeEngine();
    engine.start();
    vi.advanceTimersByTime(60_000);
    engine.discard();

    expect(events.onFocusEnd).not.toHaveBeenCalled();
    expect(engine.snapshot()).toEqual({
      phase: "focus",
      status: "idle",
      remainingMs: 25 * 60_000,
      totalMs: 25 * 60_000,
      completedInSet: 0,
    });
  });

  it("restores a running timer from its absolute end time", () => {
    const { engine } = makeEngine();
    engine.restore({
      phase: "focus",
      status: "running",
      remainingMs: 0,
      endAt: Date.now() + 10 * 60_000,
      totalMs: 25 * 60_000,
      completedInSet: 1,
    });

    expect(engine.snapshot().status).toBe("running");
    vi.advanceTimersByTime(10 * 60_000);
    expect(engine.snapshot().phase).toBe("shortBreak");
  });

  it("completes a phase that elapsed while the app was closed", () => {
    const { engine, events } = makeEngine();
    engine.restore({
      phase: "focus",
      status: "running",
      remainingMs: 0,
      endAt: Date.now() - 60_000,
      totalMs: 25 * 60_000,
      completedInSet: 0,
    });

    expect(events.onFocusEnd).toHaveBeenCalledWith(expect.objectContaining({ completed: true }));
    expect(engine.snapshot().phase).toBe("shortBreak");
  });

  it("auto-starts the next phase when configured", () => {
    const { engine } = makeEngine({ focusMin: 1, autoStartNext: true });
    engine.start();
    vi.advanceTimersByTime(60_000);

    expect(engine.snapshot().phase).toBe("shortBreak");
    expect(engine.snapshot().status).toBe("running");
  });

  it("does not retime a running phase when settings change", () => {
    const { engine } = makeEngine();
    engine.start();
    vi.advanceTimersByTime(60_000);
    engine.applySettings({ ...DEFAULT_SETTINGS, focusMin: 50 });

    expect(engine.snapshot().remainingMs).toBe(24 * 60_000);
  });
});
