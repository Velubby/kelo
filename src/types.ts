export type Phase = "focus" | "shortBreak" | "longBreak";

export type ThemeMode = "light" | "dark" | "system";

export type ChimeSound = "marimba" | "bell" | "soft" | "bright";

export type AmbientMode = "off" | "rain" | "ocean" | "wind" | "fireplace" | "brownNoise";

export const CHIME_SOUNDS: readonly ChimeSound[] = ["marimba", "bell", "soft", "bright"];

export const AMBIENT_MODES: readonly AmbientMode[] = [
  "off",
  "rain",
  "ocean",
  "wind",
  "fireplace",
  "brownNoise",
];

export interface Task {
  id: string;
  title: string;
  estimate: number;
  completed: number;
  done: boolean;
  createdAt: number;
}

export interface SessionRecord {
  id: string;
  taskId: string | null;
  kind: Phase;
  startedAt: number;
  endedAt: number;
  durationSec: number;
  completed: boolean;
}

export interface Settings {
  focusMin: number;
  shortBreakMin: number;
  longBreakMin: number;
  longBreakEvery: number;
  autoStartNext: boolean;
  soundEnabled: boolean;
  notificationEnabled: boolean;
  chimeSound: ChimeSound;
  soundVolume: number;
  ambientMode: AmbientMode;
  ambientVolume: number;
  theme: ThemeMode;
}

export interface TimerState {
  phase: Phase;
  status: "idle" | "running" | "paused";
  remainingMs: number;
  endAt: number;
  totalMs: number;
  completedInSet: number;
}

export interface AppData {
  schemaVersion: 1;
  tasks: Task[];
  sessions: SessionRecord[];
  settings: Settings;
  activeTaskId: string | null;
  timer: TimerState | null;
}

export const DEFAULT_SETTINGS: Settings = {
  focusMin: 25,
  shortBreakMin: 5,
  longBreakMin: 15,
  longBreakEvery: 4,
  autoStartNext: false,
  soundEnabled: true,
  notificationEnabled: true,
  chimeSound: "marimba",
  soundVolume: 80,
  ambientMode: "off",
  ambientVolume: 35,
  theme: "system",
};

export const PHASE_LABEL: Record<Phase, string> = {
  focus: "Focus",
  shortBreak: "Short break",
  longBreak: "Long break",
};

export const PHASE_NOTE: Record<Phase, string> = {
  focus: "focus",
  shortBreak: "short break",
  longBreak: "long break",
};
