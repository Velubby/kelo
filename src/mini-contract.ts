import type { Phase } from "./types";

/** Main window -> mini window, once per visible second and on every state change. */
export const MINI_STATE_EVENT = "kelo:mini-state";

/** Mini window -> main window: commands and the initial ready handshake. */
export const MINI_COMMAND_EVENT = "kelo:mini-command";

export type MiniCommand = "ready" | "toggle" | "reset" | "show-main";

export interface MiniState {
  phase: Phase;
  status: "idle" | "running" | "paused";
  remainingMs: number;
  totalMs: number;
  completedInSet: number;
  longBreakEvery: number;
  theme: "light" | "dark";
  taskTitle: string | null;
}
