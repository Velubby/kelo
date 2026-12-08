import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-700.css";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/caveat/latin-400.css";
import "@fontsource/caveat/latin-600.css";
import "./tokens.css";
import "./mini.css";

import { emit, listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import {
  MINI_COMMAND_EVENT,
  MINI_STATE_EVENT,
  type MiniCommand,
  type MiniState,
} from "./mini-contract";
import { PHASE_LABEL } from "./types";

const ICON = {
  play: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M5 3.5 L12 8 L5 12.5 Z" fill="currentColor" stroke="none"/></svg>`,
  pause: `<svg viewBox="0 0 16 16" aria-hidden="true"><rect x="4.5" y="3.5" width="2.5" height="9" rx="1" fill="currentColor" stroke="none"/><rect x="9" y="3.5" width="2.5" height="9" rx="1" fill="currentColor" stroke="none"/></svg>`,
  reset: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8a5 5 0 1 0 1.5-3.6"/><path d="M3 3.5v3h3"/></svg>`,
  open: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3.5h6.5V10"/><path d="M12.5 3.5 5 11"/><path d="M11 12.5H4.5a1 1 0 0 1-1-1V5"/></svg>`,
  close: `<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`,
};

const TRAIL = `<path class="track" d="M2 3.5 Q 25 1.5 50 3 T 100 3 T 150 3 T 198 2.5"/>
  <path class="fill" pathLength="100" d="M2 3.5 Q 25 1.5 50 3 T 100 3 T 150 3 T 198 2.5"/>`;

function template(): string {
  return `
  <main class="mini-card" data-tauri-drag-region data-phase="focus" data-status="idle">
    <header class="mini-top" data-tauri-drag-region>
      <span class="mini-phase" id="miniPhase">Focus</span>
      <span class="mini-task" id="miniTask" data-tauri-drag-region>No task selected</span>
    </header>
    <button class="mini-close" id="miniClose" type="button" aria-label="Hide mini timer">${ICON.close}</button>
    <div class="mini-mid">
      <span class="mini-digits" id="miniDigits">25:00</span>
      <div class="mini-controls">
        <button class="mini-btn primary" id="miniToggle" type="button" aria-label="Start">${ICON.play}</button>
        <button class="mini-btn" id="miniReset" type="button" aria-label="Reset timer">${ICON.reset}</button>
        <button class="mini-btn" id="miniOpen" type="button" aria-label="Open Kelo">${ICON.open}</button>
      </div>
    </div>
    <svg class="mini-trail" viewBox="0 0 200 6" preserveAspectRatio="none" aria-hidden="true">${TRAIL}</svg>
  </main>`;
}

const tauri = "__TAURI_INTERNALS__" in window;

document.getElementById("mini")!.innerHTML = template();

const card = document.querySelector<HTMLElement>(".mini-card")!;
const phaseEl = document.getElementById("miniPhase")!;
const taskEl = document.getElementById("miniTask")!;
const digitsEl = document.getElementById("miniDigits")!;
const trailEl = document.querySelector<SVGElement>(".mini-trail")!;
const toggleBtn = document.getElementById("miniToggle") as HTMLButtonElement;
const resetBtn = document.getElementById("miniReset") as HTMLButtonElement;
const openBtn = document.getElementById("miniOpen") as HTMLButtonElement;
const closeBtn = document.getElementById("miniClose") as HTMLButtonElement;

let lastStatus = "";
let lastTheme = "";
let saveTimer: number | undefined;

function formatTime(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function render(state: MiniState): void {
  card.dataset.phase = state.phase;
  card.dataset.status = state.status;

  phaseEl.textContent = `${PHASE_LABEL[state.phase]}${
    state.status === "paused" ? " · paused" : ""
  }`;
  taskEl.textContent = state.taskTitle ?? "No task selected";
  taskEl.title = state.taskTitle ?? "";
  digitsEl.textContent = formatTime(state.remainingMs);

  const progress = state.totalMs > 0 ? 1 - state.remainingMs / state.totalMs : 0;
  trailEl.style.setProperty("--progress", progress.toFixed(4));

  if (state.status !== lastStatus) {
    lastStatus = state.status;
    toggleBtn.innerHTML = state.status === "running" ? ICON.pause : ICON.play;
    toggleBtn.setAttribute(
      "aria-label",
      state.status === "running" ? "Pause" : state.status === "paused" ? "Resume" : "Start",
    );
  }

  document.title = `${formatTime(state.remainingMs)} · ${PHASE_LABEL[state.phase]}`;

  if (state.theme !== lastTheme) {
    lastTheme = state.theme;
    document.documentElement.dataset.theme = state.theme;
    document.documentElement.style.colorScheme = state.theme;
    try {
      localStorage.setItem("kelo:theme", state.theme);
    } catch {
      // The in-memory theme still applies without storage.
    }
  }
}

function send(command: MiniCommand): void {
  if (!tauri) return;
  void emit(MINI_COMMAND_EVENT, command).catch(() => {});
}

function hideMini(): void {
  if (tauri)
    void getCurrentWindow()
      .hide()
      .catch(() => {});
}

function savePosition(x: number, y: number): void {
  window.clearTimeout(saveTimer);
  saveTimer = window.setTimeout(() => {
    try {
      localStorage.setItem("kelo:mini-pos", JSON.stringify({ x, y }));
    } catch {
      // Position persistence is a convenience, not a requirement.
    }
  }, 200);
}

async function init(): Promise<void> {
  toggleBtn.addEventListener("click", () => send("toggle"));
  resetBtn.addEventListener("click", () => send("reset"));
  openBtn.addEventListener("click", () => send("show-main"));
  closeBtn.addEventListener("click", hideMini);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") hideMini();
  });

  if (!tauri) return;

  try {
    await listen<MiniState>(MINI_STATE_EVENT, (event) => render(event.payload));

    const win = getCurrentWindow();
    await win.onCloseRequested(async (event) => {
      event.preventDefault();
      await win.hide();
    });
    await win.onMoved(({ payload }) => savePosition(payload.x, payload.y));

    send("ready");
  } catch (err) {
    console.error("Could not wire the mini timer:", err);
  }
}

void init();
