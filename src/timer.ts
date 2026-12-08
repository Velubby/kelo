import type { Phase, Settings, TimerState } from "./types";

export type TimerStatus = "idle" | "running" | "paused";

export interface TimerSnapshot {
  phase: Phase;
  status: TimerStatus;
  remainingMs: number;
  totalMs: number;
  completedInSet: number;
}

export interface FocusEnd {
  phase: Phase;
  completed: boolean;
  elapsedSec: number;
  endedAt: number;
}

export interface TimerEvents {
  onTick: (s: TimerSnapshot) => void;
  onFocusEnd: (e: FocusEnd) => void;
  onPhaseComplete: (finished: Phase, next: Phase) => void;
  onPersist?: (state: TimerState) => void;
}

const TICK_MS = 250;

export class TimerEngine {
  private settings: Settings;
  private events: TimerEvents;
  private phase: Phase = "focus";
  private status: TimerStatus = "idle";
  private totalMs: number;
  private remainingMs: number;
  private endAt = 0;
  private interval: ReturnType<typeof setInterval> | undefined;
  private completedInSet = 0;
  private listeners = new Set<(s: TimerSnapshot) => void>();
  private lastPersisted = "";

  constructor(settings: Settings, events: TimerEvents) {
    this.settings = { ...settings };
    this.events = events;
    this.totalMs = this.durationFor("focus");
    this.remainingMs = this.totalMs;
  }

  durationFor(phase: Phase): number {
    const s = this.settings;
    const min =
      phase === "focus" ? s.focusMin : phase === "shortBreak" ? s.shortBreakMin : s.longBreakMin;
    return min * 60_000;
  }

  snapshot(): TimerSnapshot {
    return {
      phase: this.phase,
      status: this.status,
      remainingMs: Math.max(0, this.remainingMs),
      totalMs: this.totalMs,
      completedInSet: this.completedInSet,
    };
  }

  subscribe(fn: (s: TimerSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    const snap = this.snapshot();
    this.listeners.forEach((fn) => fn(snap));
    this.events.onTick(snap);
    this.maybePersist();
  }

  private maybePersist(): void {
    const signature = [
      this.phase,
      this.status,
      this.completedInSet,
      this.totalMs,
      this.status === "running" ? this.endAt : Math.round(this.remainingMs / 1000),
    ].join("|");
    if (signature === this.lastPersisted) return;
    this.lastPersisted = signature;
    this.events.onPersist?.({
      phase: this.phase,
      status: this.status,
      remainingMs: Math.max(0, this.remainingMs),
      endAt: this.status === "running" ? this.endAt : 0,
      totalMs: this.totalMs,
      completedInSet: this.completedInSet,
    });
  }

  restore(state: TimerState): void {
    this.stopTicking();
    this.phase = state.phase;
    this.totalMs = state.totalMs || this.durationFor(state.phase);
    this.completedInSet = state.completedInSet;

    if (state.status === "running" && state.endAt > 0) {
      this.endAt = state.endAt;
      this.remainingMs = this.endAt - Date.now();
      this.status = "running";
      if (this.remainingMs <= 0) {
        this.remainingMs = 0;
        this.tick();
        return;
      }
      this.interval = setInterval(() => this.tick(), TICK_MS);
    } else if (state.status === "paused") {
      this.status = "paused";
      this.remainingMs = Math.max(0, state.remainingMs);
    } else {
      this.status = "idle";
      this.remainingMs = Math.max(0, state.remainingMs || this.totalMs);
    }
    this.emit();
  }

  start(): void {
    if (this.status === "running") return;
    if (this.remainingMs <= 0) this.remainingMs = this.totalMs;
    this.endAt = Date.now() + this.remainingMs;
    this.status = "running";
    this.interval = setInterval(() => this.tick(), TICK_MS);
    this.emit();
  }

  pause(): void {
    if (this.status !== "running") return;
    this.remainingMs = Math.max(0, this.endAt - Date.now());
    this.stopTicking();
    this.status = "paused";
    this.emit();
  }

  toggle(): void {
    if (this.status === "running") this.pause();
    else this.start();
  }

  private tick(): void {
    const remaining = this.endAt - Date.now();
    if (remaining <= 0) {
      this.remainingMs = 0;
      this.complete();
      return;
    }
    this.remainingMs = remaining;
    this.emit();
  }

  private complete(): void {
    this.stopTicking();
    const finished = this.phase;

    if (finished === "focus") {
      this.completedInSet += 1;
      this.events.onFocusEnd({
        phase: finished,
        completed: true,
        elapsedSec: Math.round(this.totalMs / 1000),
        endedAt: this.endAt || Date.now(),
      });
      const next: Phase =
        this.completedInSet >= this.settings.longBreakEvery ? "longBreak" : "shortBreak";
      this.setPhaseInternal(next);
      this.events.onPhaseComplete(finished, next);
    } else {
      if (finished === "longBreak") this.completedInSet = 0;
      this.setPhaseInternal("focus");
      this.events.onPhaseComplete(finished, "focus");
    }

    if (this.settings.autoStartNext) this.start();
    else this.emit();
  }

  reset(): void {
    if (this.status !== "idle" && this.phase === "focus") {
      this.events.onFocusEnd({
        phase: this.phase,
        completed: false,
        elapsedSec: Math.round((this.totalMs - this.remainingMs) / 1000),
        endedAt: Date.now(),
      });
    }
    this.stopTicking();
    this.status = "idle";
    this.totalMs = this.durationFor(this.phase);
    this.remainingMs = this.totalMs;
    this.emit();
  }

  skip(): void {
    this.stopTicking();
    const finished = this.phase;
    if (finished === "longBreak") this.completedInSet = 0;
    const next: Phase = finished === "focus" ? "shortBreak" : "focus";
    this.setPhaseInternal(next);
    this.events.onPhaseComplete(finished, next);
    this.emit();
  }

  selectPhase(phase: Phase): void {
    if (this.status === "running") return;
    this.stopTicking();
    this.setPhaseInternal(phase);
    this.emit();
  }

  /** Hard reset: stop the clock and start a fresh cycle without recording a session. */
  discard(): void {
    this.stopTicking();
    this.completedInSet = 0;
    this.setPhaseInternal("focus");
    this.emit();
  }

  applySettings(settings: Settings): void {
    this.settings = { ...settings };
    if (this.status === "idle") {
      this.totalMs = this.durationFor(this.phase);
      this.remainingMs = this.totalMs;
      this.emit();
    }
  }

  private setPhaseInternal(phase: Phase): void {
    this.phase = phase;
    this.totalMs = this.durationFor(phase);
    this.remainingMs = this.totalMs;
    this.status = "idle";
  }

  private stopTicking(): void {
    if (this.interval !== undefined) {
      clearInterval(this.interval);
      this.interval = undefined;
    }
  }
}
