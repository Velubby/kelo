import "@fontsource/karla/latin-400.css";
import "@fontsource/karla/latin-700.css";
import "@fontsource/fredoka/latin-600.css";
import "@fontsource/caveat/latin-400.css";
import "@fontsource/caveat/latin-600.css";
import "./tokens.css";
import "./styles.css";

import {
  flushSave,
  getData,
  initStore,
  isTauri,
  replaceData,
  storeLoadFailed,
  subscribe,
  update,
} from "./store";
import { TimerEngine, type FocusEnd, type TimerSnapshot } from "./timer";
import { keloSvg } from "./mascot";
import {
  chime,
  ensureNotificationPermission,
  notificationState,
  notificationStateLabel,
  notify,
  primeAudio,
  syncAmbient,
} from "./alerts";
import { backupFileName, parseBackup, serializeBackup, type ParsedBackup } from "./data-transfer";
import {
  availableMonitors,
  currentMonitor,
  getCurrentWindow,
  PhysicalPosition,
} from "@tauri-apps/api/window";
import { WebviewWindow } from "@tauri-apps/api/webviewWindow";
import { emit, listen } from "@tauri-apps/api/event";
import { getVersion } from "@tauri-apps/api/app";
import { register, unregisterAll } from "@tauri-apps/plugin-global-shortcut";
import { check, type Update } from "@tauri-apps/plugin-updater";
import { relaunch } from "@tauri-apps/plugin-process";
import { initTray, updateTray } from "./tray";
import { allTimeStats, heatLevel, monthStats, taskStats, todayStats, weekStats } from "./stats";
import { resolveTheme } from "./theme";
import {
  MINI_COMMAND_EVENT,
  MINI_STATE_EVENT,
  type MiniCommand,
  type MiniState,
} from "./mini-contract";
import {
  DEFAULT_SETTINGS,
  PHASE_LABEL,
  PHASE_NOTE,
  type AmbientMode,
  type ChimeSound,
  type Phase,
  type Task,
  type ThemeMode,
} from "./types";

/* ── drawn pieces ─────────────────────────────────────── */

const ICON = {
  gear: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.2"/><path d="M12 3.2v2.4M12 18.4v2.4M3.2 12h2.4M18.4 12h2.4M5.8 5.8l1.7 1.7M16.5 16.5l1.7 1.7M18.2 5.8l-1.7 1.7M7.5 16.5l-1.7 1.7"/></svg>`,
  reset: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.3-5.6"/><path d="M4 4v5h5"/></svg>`,
  skip: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 6 L12 12 L5 18 Z"/><path d="M12 6 L19 12 L12 18 Z"/><path d="M21 6v12"/></svg>`,
  plus: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>`,
  trash: `<svg class="icon small" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7 h14 M9 7 V4.5 h6 V7 M7 7 l1 13 h8 l1-13 M10.5 10.5 v6 M13.5 10.5 v6"/></svg>`,
  pencil: `<svg class="icon small" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 l1-4 L16.5 4.5 a2.1 2.1 0 0 1 3 3 L8 19 Z M14.5 6.5 l3 3"/></svg>`,
  check: `<svg class="icon tiny" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5 Q4 8 5.5 10 Q7.5 5 10 2.5"/></svg>`,
  close: `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6 l12 12 M18 6 L6 18"/></svg>`,
  chevronLeft: `<svg class="icon small" viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5 L8 12 L14 19"/></svg>`,
  chevronRight: `<svg class="icon small" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 5 L16 12 L10 19"/></svg>`,
};

const SQUIGGLE = `<svg class="squiggle" viewBox="0 0 64 6" preserveAspectRatio="none" aria-hidden="true"><path d="M1 4 Q9 1 17 3.5 T33 3 T49 3.5 T63 2" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`;

const MARKER = `<svg class="marker" viewBox="0 0 8 10" aria-hidden="true"><path d="M1 1 L7 5 L1 9 Z" fill="currentColor"/></svg>`;

/* ── template ─────────────────────────────────────────── */

function appTemplate(): string {
  return `
  <div class="app">
    <header class="app-head">
      <span class="wordmark">Kelo<span>.</span></span>
      <button id="settingsBtn" class="icon-btn" type="button" aria-label="Settings">${ICON.gear}</button>
    </header>

    <nav class="tabs" id="phaseTabs" aria-label="Phase">
      ${(["focus", "shortBreak", "longBreak"] as Phase[])
        .map(
          (p) =>
            `<button class="tab" type="button" data-phase="${p}">${PHASE_LABEL[p]}${SQUIGGLE}</button>`,
        )
        .join("")}
    </nav>

    <section class="timer-zone">
      <div class="digits-wrap"><span id="digits" class="digits">25:00</span></div>
      <div id="phaseNote" class="annotation" data-phase="focus">focus</div>
      <svg id="progressTrail" class="progress-trail" viewBox="0 0 200 8" aria-hidden="true">
        <path class="track" d="M2 5 Q 25 2 50 4.5 T 100 4 T 150 4.5 T 198 3"/>
        <path class="fill" pathLength="100" d="M2 5 Q 25 2 50 4.5 T 100 4 T 150 4.5 T 198 3"/>
      </svg>
      <div id="shellRow" class="shell-row" aria-hidden="true"></div>
    </section>

    <section id="stage" class="stage" data-state="idle">${keloSvg()}</section>

    <div class="controls">
      <button id="startBtn" class="btn-primary" type="button">Start</button>
      <button id="resetBtn" class="icon-square" type="button" aria-label="Reset timer">${ICON.reset}</button>
      <button id="skipBtn" class="icon-square" type="button" aria-label="Skip phase">${ICON.skip}</button>
    </div>

    <div id="activeTask" class="active-task" data-empty="true"></div>

    <hr class="divider">

    <section class="tasks">
      <div class="section-head"><span>Tasks</span><span id="taskCount" class="task-count"></span></div>
      <form id="taskForm" class="task-form">
        <input id="taskInput" type="text" placeholder="What are you working on?" maxlength="120" autocomplete="off">
        <input id="taskEstimate" class="estimate-input" type="number" min="1" max="12" value="1" aria-label="Estimated pomodoros">
        <button class="icon-btn" type="submit" aria-label="Add task">${ICON.plus}</button>
      </form>
      <ul id="taskList" class="task-list"></ul>
    </section>

    <section id="stats" class="stats"></section>
  </div>

  <div id="liveRegion" class="sr-only" aria-live="polite"></div>

  <div id="scrim" class="scrim" hidden></div>
  <aside id="settingsSheet" class="sheet" hidden aria-label="Settings">
    <div class="sheet-head">
      <h2>Settings</h2>
      <button id="closeSettings" class="icon-btn" type="button" aria-label="Close settings">${ICON.close}</button>
    </div>
    <div id="settingsBody" class="sheet-body"></div>
    <input id="importFile" type="file" accept=".json,application/json" hidden aria-hidden="true" tabindex="-1">
    <button id="resetSettings" class="link-btn" type="button">Reset to defaults</button>
  </aside>

  <div id="toast" class="toast" hidden>
    <span id="toastText"></span>
    <button id="toastAction" class="toast-action" type="button" hidden></button>
  </div>`;
}

/* ── state ────────────────────────────────────────────── */

let engine!: TimerEngine;
let latest!: TimerSnapshot;
let transientState: string | null = null;
let transientTimeout: number | undefined;
let lastDeleted: { task: Task; index: number } | null = null;
let editingTaskId: string | null = null;
let ambientPreview = false;
let pendingImport: ParsedBackup | null = null;
let notificationStatusText = "Checking…";
let lastFocusedBeforeSettings: HTMLElement | null = null;
let toastTimer: number | undefined;
let lastNativeTitle = "";
let lastA11yPhase: Phase | null = null;
let minuteAnnounced = false;
let quitting = false;
let hasHiddenOnce = false;

const systemDark = window.matchMedia("(prefers-color-scheme: dark)");
let themeMode: ThemeMode = "system";
let miniWindow: WebviewWindow | null = null;
let lastMiniKey = "";

const today = new Date();
let heatYear = today.getFullYear();
let heatMonth = today.getMonth();

type UpdateState =
  | { kind: "idle" }
  | { kind: "checking" }
  | { kind: "current" }
  | { kind: "available"; version: string }
  | { kind: "downloading"; version: string; percent: number }
  | { kind: "ready"; version: string }
  | { kind: "error"; message: string };

let appVersion = "0.1.1";
let updateState: UpdateState = { kind: "idle" };
let pendingUpdate: Update | null = null;

type NumericSetting = "focusMin" | "shortBreakMin" | "longBreakMin" | "longBreakEvery";

const SETTING_META: {
  key: NumericSetting;
  label: string;
  min: number;
  max: number;
  step: number;
}[] = [
  { key: "focusMin", label: "Focus", min: 5, max: 120, step: 5 },
  { key: "shortBreakMin", label: "Short break", min: 1, max: 30, step: 1 },
  { key: "longBreakMin", label: "Long break", min: 5, max: 60, step: 5 },
  { key: "longBreakEvery", label: "Long break every", min: 2, max: 8, step: 1 },
];

const THEME_OPTIONS: { mode: ThemeMode; label: string }[] = [
  { mode: "light", label: "Light" },
  { mode: "dark", label: "Night" },
  { mode: "system", label: "System" },
];

const CHIME_OPTIONS: { value: ChimeSound; label: string }[] = [
  { value: "marimba", label: "Marimba" },
  { value: "bell", label: "Bell" },
  { value: "soft", label: "Soft" },
  { value: "bright", label: "Bright" },
];

const AMBIENT_OPTIONS: { value: AmbientMode; label: string }[] = [
  { value: "off", label: "Off" },
  { value: "rain", label: "Rain" },
  { value: "ocean", label: "Ocean" },
  { value: "wind", label: "Wind" },
  { value: "fireplace", label: "Fireplace crackle" },
  { value: "brownNoise", label: "Brown noise" },
];

type ToggleSetting = "autoStartNext" | "soundEnabled" | "notificationEnabled";
type SelectSetting = "chimeSound" | "ambientMode";
type VolumeSetting = "soundVolume" | "ambientVolume";

function settingsOpen(): boolean {
  return !document.getElementById("settingsSheet")!.hidden;
}

function syncAmbientForState(): void {
  const { settings } = getData();
  syncAmbient({
    mode: settings.ambientMode,
    volume: settings.ambientVolume,
    audible: settings.soundEnabled && (ambientPreview || latest?.status === "running"),
  });
}

function maybeEnsureNotificationPermission(): void {
  if (getData().settings.notificationEnabled) void ensureNotificationPermission();
}

async function refreshNotificationStatus(): Promise<void> {
  notificationStatusText = notificationStateLabel(await notificationState());
  if (settingsOpen()) renderSettings();
}

/* ── boot ────────────────────────────────────────────── */

async function boot(): Promise<void> {
  try {
    await initStore();
  } catch (err) {
    // Last line of defense: a bad store must not leave the user with a blank window.
    console.error("Boot: could not initialize the store.", err);
  }

  applyThemeMode(getData().settings.theme);
  systemDark.addEventListener("change", () => {
    if (themeMode === "system") applyThemeMode("system");
  });

  document.getElementById("app")!.innerHTML = appTemplate();

  engine = new TimerEngine(getData().settings, {
    onTick: (snap) => {
      latest = snap;
      renderTimer(snap);
      renderMascot(snap);
    },
    onFocusEnd: handleFocusEnd,
    onPhaseComplete: handlePhaseComplete,
    onPersist: (state) => {
      update((d) => {
        d.timer = state;
      });
    },
  });

  wireEvents();

  if (isTauri()) {
    void initTray({
      toggle: () => {
        primeAudio();
        maybeEnsureNotificationPermission();
        engine.toggle();
      },
      reset: () => engine.reset(),
      show: showKelo,
      mini: openMini,
      quit: quitKelo,
    }).then(() => {
      if (latest) syncTray(latest);
    });
  }

  const saved = getData().timer;
  if (saved) engine.restore(saved);
  latest = engine.snapshot();

  renderTimer(latest);
  renderMascot(latest);
  renderTasks();
  renderStats();
  renderSettings();

  if (isTauri()) {
    void getVersion()
      .then((version) => {
        appVersion = version;
        renderSettings();
      })
      .catch((err) => console.error("Could not read the app version:", err));
  }

  subscribe(() => {
    renderTasks();
    renderStats();
    renderSettings();
    if (latest) syncMini(latest);
  });

  wireDesktop();
  void restoreMiniIfOpen();

  if (storeLoadFailed()) {
    showToast("Couldn't read your saved data - starting fresh.");
  }

  if (new URLSearchParams(location.search).has("settings")) openSettings();
}

/**
 * Close hides to the tray so the timer keeps running; quit flushes and destroys.
 * Store writes are debounced, so both paths wait for a flush first.
 */
function wireDesktop(): void {
  if (!isTauri()) {
    window.addEventListener("beforeunload", () => void flushSave());
    return;
  }

  const win = getCurrentWindow();
  void win
    .onCloseRequested(async (event) => {
      event.preventDefault();
      try {
        await flushSave();
      } catch (err) {
        console.error("Could not flush data before closing:", err);
      }

      if (quitting) {
        await win.destroy().catch((err) => console.error("Could not quit:", err));
        return;
      }

      await win.hide().catch((err) => console.error("Could not hide the window:", err));
      if (!hasHiddenOnce) {
        hasHiddenOnce = true;
        if (getData().settings.notificationEnabled) {
          void notify(
            "Kelo is still running",
            "The timer keeps going in the system tray. Right-click the shell to quit.",
          );
        }
      }
    })
    .catch((err) => console.error("Could not register the close handler:", err));

  void registerGlobalShortcut();
  void wireMiniEvents();
}

async function showKelo(): Promise<void> {
  const win = getCurrentWindow();
  await win.show();
  await win.unminimize();
  await win.setFocus();
}

async function quitKelo(): Promise<void> {
  quitting = true;
  // The mini window is a second top-level window. Destroy it first so closing
  // the main window still ends the process instead of leaving a stray timer.
  if (miniWindow) {
    await miniWindow.destroy().catch(() => {});
    miniWindow = null;
  }
  await getCurrentWindow().close();
}

async function registerGlobalShortcut(): Promise<void> {
  try {
    // A dev page reload leaves the old native registration pointing at a dead
    // handler; clearing first keeps exactly one live shortcut.
    await unregisterAll();
    await register("Ctrl+Shift+P", (event) => {
      if (event.state !== "Pressed") return;
      primeAudio();
      maybeEnsureNotificationPermission();
      engine.toggle();
    });
  } catch (err) {
    console.error("Could not register Ctrl+Shift+P:", err);
    showToast("Ctrl+Shift+P is already in use by another app.");
  }
}

/* ── theme ───────────────────────────────────────────── */

function applyThemeMode(mode: ThemeMode): void {
  themeMode = mode;
  const resolved = resolveTheme(mode, systemDark.matches);
  document.documentElement.dataset.theme = resolved;
  document.documentElement.style.colorScheme = resolved;
  try {
    localStorage.setItem("kelo:theme", resolved);
  } catch {
    // Storage can be unavailable; the in-memory theme still applies.
  }

  if (isTauri()) {
    void getCurrentWindow()
      .setTheme(resolved)
      .catch(() => {});
    if (miniWindow) void miniWindow.setTheme(resolved).catch(() => {});
  }

  if (latest) syncMini(latest, true);
}

/* ── mini timer ──────────────────────────────────────── */

async function wireMiniEvents(): Promise<void> {
  try {
    await listen<MiniCommand>(MINI_COMMAND_EVENT, (event) => {
      switch (event.payload) {
        case "ready":
          if (latest) syncMini(latest, true);
          break;
        case "toggle":
          primeAudio();
          maybeEnsureNotificationPermission();
          engine.toggle();
          break;
        case "reset":
          engine.reset();
          break;
        case "show-main":
          void showMainFromMini();
          break;
      }
    });
  } catch (err) {
    console.error("Could not listen for mini timer commands:", err);
  }
}

async function showMainFromMini(): Promise<void> {
  await showKelo();
  if (miniWindow) await miniWindow.hide().catch(() => {});
}

function syncMini(snap: TimerSnapshot, force = false): void {
  if (!isTauri()) return;
  const d = getData();
  const active = d.tasks.find((t) => t.id === d.activeTaskId && !t.done);
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  const state: MiniState = {
    phase: snap.phase,
    status: snap.status,
    remainingMs: snap.remainingMs,
    totalMs: snap.totalMs,
    completedInSet: snap.completedInSet,
    longBreakEvery: d.settings.longBreakEvery,
    theme,
    taskTitle: active?.title ?? null,
  };
  const key = [
    formatTime(state.remainingMs),
    state.phase,
    state.status,
    state.theme,
    state.taskTitle ?? "",
    state.completedInSet,
    state.longBreakEvery,
  ].join("|");
  if (!force && key === lastMiniKey) return;
  lastMiniKey = key;
  void emit(MINI_STATE_EVENT, state).catch(() => {});
}

async function openMini(): Promise<void> {
  if (!isTauri()) return;

  try {
    if (!miniWindow) miniWindow = await WebviewWindow.getByLabel("mini");
    if (miniWindow) {
      await miniWindow.show();
      if (latest) syncMini(latest, true);
      return;
    }

    const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
    const win = new WebviewWindow("mini", {
      url: "mini.html",
      title: "Kelo mini timer",
      width: 260,
      height: 112,
      resizable: false,
      maximizable: false,
      minimizable: false,
      decorations: false,
      transparent: true,
      shadow: false,
      alwaysOnTop: true,
      skipTaskbar: true,
      focus: false,
      visible: false,
      noRedirectionBitmap: true,
      theme,
    });
    miniWindow = win;

    win.once("tauri://created", () => {
      void placeMini(win);
    });
    win.once("tauri://error", (event) => {
      console.error("Could not create the mini timer:", event);
      miniWindow = null;
      showToast("Could not open the mini timer.");
    });
  } catch (err) {
    console.error("Could not open the mini timer:", err);
    showToast("Could not open the mini timer.");
  }
}

async function placeMini(win: WebviewWindow): Promise<void> {
  try {
    const size = await win.outerSize();
    const monitors = await availableMonitors();
    const current = await currentMonitor();
    const saved = readMiniPosition();
    const monitor =
      (saved &&
        monitors.find(
          (m) =>
            saved.x >= m.position.x &&
            saved.x < m.position.x + m.size.width &&
            saved.y >= m.position.y &&
            saved.y < m.position.y + m.size.height,
        )) ||
      current ||
      monitors[0];

    if (monitor) {
      const minX = monitor.position.x;
      const minY = monitor.position.y;
      const maxX = monitor.position.x + monitor.size.width - size.width;
      const maxY = monitor.position.y + monitor.size.height - size.height;
      const x = saved ? Math.min(Math.max(saved.x, minX), maxX) : maxX - 24;
      const y = saved ? Math.min(Math.max(saved.y, minY), maxY) : minY + 24;
      await win.setPosition(new PhysicalPosition(Math.round(x), Math.round(y)));
    }

    await win.show();
    if (latest) syncMini(latest, true);
  } catch (err) {
    console.error("Could not place the mini timer:", err);
    await win.show().catch(() => {});
  }
}

function readMiniPosition(): { x: number; y: number } | null {
  try {
    const raw = localStorage.getItem("kelo:mini-pos");
    if (!raw) return null;
    const value = JSON.parse(raw) as { x?: unknown; y?: unknown };
    if (
      typeof value.x === "number" &&
      typeof value.y === "number" &&
      Number.isFinite(value.x) &&
      Number.isFinite(value.y)
    ) {
      return { x: value.x, y: value.y };
    }
  } catch {
    // A corrupt position should not stop the mini timer from opening.
  }
  return null;
}

async function restoreMiniIfOpen(): Promise<void> {
  if (!isTauri()) return;
  try {
    const existing = await WebviewWindow.getByLabel("mini");
    if (!existing) return;
    miniWindow = existing;
    if (latest) syncMini(latest, true);
  } catch (err) {
    console.error("Could not find the mini timer window:", err);
  }
}

/* ── timer & mascot rendering ─────────────────────────── */

function formatTime(ms: number): string {
  const total = Math.ceil(ms / 1000);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

function syncTray(snap: TimerSnapshot): void {
  updateTray({
    status: snap.status,
    time: formatTime(snap.remainingMs),
    phase: PHASE_LABEL[snap.phase],
  });
}

function renderTimer(snap: TimerSnapshot): void {
  const text = formatTime(snap.remainingMs);
  document.getElementById("digits")!.textContent = text;

  const note = document.getElementById("phaseNote")!;
  note.textContent = PHASE_NOTE[snap.phase];
  note.dataset.phase = snap.phase;

  document.querySelector<HTMLElement>(".timer-zone")!.dataset.phase = snap.phase;
  const progress = snap.totalMs > 0 ? 1 - snap.remainingMs / snap.totalMs : 0;
  document.getElementById("progressTrail")!.style.setProperty("--progress", progress.toFixed(4));

  const startBtn = document.getElementById("startBtn")!;
  startBtn.textContent =
    snap.status === "running" ? "Pause" : snap.status === "paused" ? "Resume" : "Start";

  document.querySelectorAll<HTMLButtonElement>(".tab").forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.phase === snap.phase);
  });

  const every = Math.min(getData().settings.longBreakEvery, 8);
  document.getElementById("shellRow")!.innerHTML = Array.from({ length: every }, (_, i) =>
    shellGlyph(i < snap.completedInSet),
  ).join("");

  const title = `${text} · ${PHASE_LABEL[snap.phase]}`;
  document.title = title;
  if (isTauri() && title !== lastNativeTitle) {
    lastNativeTitle = title;
    void getCurrentWindow()
      .setTitle(title)
      .catch(() => {});
  }

  syncTray(snap);
  syncMini(snap);
  syncAmbientForState();

  if (snap.phase !== lastA11yPhase) {
    lastA11yPhase = snap.phase;
    minuteAnnounced = false;
  }
  if (
    snap.status === "running" &&
    !minuteAnnounced &&
    snap.remainingMs <= 60_000 &&
    snap.remainingMs > 0
  ) {
    minuteAnnounced = true;
    announce("One minute left.");
  }
}

function mascotState(snap: TimerSnapshot): string {
  if (transientState) return transientState;
  if (snap.status === "paused") return "paused";
  if (snap.phase === "focus") return snap.status === "running" ? "focus" : "idle";
  return snap.phase;
}

function renderMascot(snap: TimerSnapshot): void {
  document.getElementById("stage")!.dataset.state = mascotState(snap);
}

function setTransient(state: string, ms: number): void {
  transientState = state;
  window.clearTimeout(transientTimeout);
  renderMascot(latest);
  transientTimeout = window.setTimeout(() => {
    transientState = null;
    renderMascot(latest);
  }, ms);
}

/* ── session events ───────────────────────────────────── */

function handleFocusEnd(e: FocusEnd): void {
  update((d) => {
    d.sessions.push({
      id: crypto.randomUUID(),
      taskId: d.activeTaskId,
      kind: e.phase,
      startedAt: e.endedAt - e.elapsedSec * 1000,
      endedAt: e.endedAt,
      durationSec: e.elapsedSec,
      completed: e.completed,
    });
    if (e.completed && d.activeTaskId) {
      const task = d.tasks.find((t) => t.id === d.activeTaskId);
      if (task && !task.done) task.completed = Math.min(task.estimate, task.completed + 1);
    }
  });
}

function handlePhaseComplete(finished: Phase, next: Phase): void {
  const { settings } = getData();
  if (settings.soundEnabled) chime(settings.chimeSound, settings.soundVolume);

  const title = finished === "focus" ? "Focus done" : "Break's over";
  const body =
    finished === "focus"
      ? `Time for a ${PHASE_LABEL[next].toLowerCase()}.`
      : "Ready for the next focus session?";
  if (settings.notificationEnabled) {
    void notify(title, body).then((ok) => {
      if (!ok) showToast("Notifications are off — the timer still runs.");
    });
  }

  const nextMinutes =
    next === "focus"
      ? settings.focusMin
      : next === "shortBreak"
        ? settings.shortBreakMin
        : settings.longBreakMin;
  announce(
    `${finished === "focus" ? "Focus complete" : "Break over"}. ${PHASE_LABEL[next]}, ${nextMinutes} minutes.`,
  );

  const upgraded =
    finished === "focus" && engine.snapshot().completedInSet >= settings.longBreakEvery;
  setTransient(upgraded ? "upgrade" : "complete", upgraded ? 2200 : 1400);
}

/* ── tasks ────────────────────────────────────────────── */

function escapeHtml(s: string): string {
  const map: Record<string, string> = {
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  };
  return s.replace(/[&<>"']/g, (c) => map[c] ?? c);
}

function shellGlyph(filled: boolean): string {
  return `<svg class="shell-glyph" viewBox="0 0 14 14" aria-hidden="true">
    <circle cx="7" cy="8" r="4.6" ${
      filled ? 'fill="currentColor"' : 'fill="none" stroke="currentColor" stroke-width="1.3"'
    }/>
    <path d="M7 3.4 V1.6 M5.5 2.4 q1.5 1.2 3 0" fill="none" stroke="currentColor" stroke-width="1.2" stroke-linecap="round"/>
  </svg>`;
}

function estimateGlyphs(done: number, estimate: number): string {
  const shown = Math.min(estimate, 8);
  let out = "";
  for (let i = 0; i < shown; i++) out += shellGlyph(i < done);
  if (estimate > 8) out += `<span class="more">+${estimate - 8}</span>`;
  return out;
}

function taskRow(t: Task): string {
  const active = getData().activeTaskId === t.id;

  if (editingTaskId === t.id) {
    return `<li class="task-item editing${active ? " active" : ""}">
      <form class="task-edit-form" data-edit-task="${t.id}">
        <input class="task-edit-title" type="text" value="${escapeHtml(t.title)}" maxlength="120"
          aria-label="Task title" autocomplete="off">
        <input class="estimate-input task-edit-estimate" type="number" min="1" max="12" value="${t.estimate}"
          aria-label="Estimated pomodoros">
        <button class="task-edit" type="submit" aria-label="Save task">${ICON.check}</button>
        <button class="task-edit" type="button" data-action="cancel-edit" data-id="${t.id}" aria-label="Cancel editing">${ICON.close}</button>
      </form>
    </li>`;
  }

  return `<li class="task-item${t.done ? " done" : ""}${active ? " active" : ""}">
    <button class="checkbox${t.done ? " checked" : ""}" type="button" data-action="toggle" data-id="${t.id}"
      aria-label="${t.done ? "Mark as not done" : "Mark as done"}">${t.done ? ICON.check : ""}</button>
    <button class="task-title" type="button" data-action="activate" data-id="${t.id}"
      title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</button>
    <span class="est" aria-hidden="true">${estimateGlyphs(t.completed, t.estimate)}</span>
    <button class="task-edit" type="button" data-action="edit" data-id="${t.id}" aria-label="Edit task">${ICON.pencil}</button>
    <button class="task-delete" type="button" data-action="delete" data-id="${t.id}" aria-label="Delete task">${ICON.trash}</button>
  </li>`;
}

function renderTasks(force = false): void {
  const d = getData();
  const open = d.tasks.filter((t) => !t.done).length;
  document.getElementById("taskCount")!.textContent = open ? `${open} open` : "";

  const list = document.getElementById("taskList")!;
  const editingInProgress = editingTaskId !== null && list.contains(document.activeElement);
  if (force || !editingInProgress) {
    list.innerHTML = d.tasks.length
      ? d.tasks.map(taskRow).join("")
      : `<li class="task-empty">Nothing on the list. Add one small thing.</li>`;
  }

  const active = d.tasks.find((t) => t.id === d.activeTaskId);
  const chip = document.getElementById("activeTask")!;
  if (active) {
    chip.dataset.empty = "false";
    chip.innerHTML = `<span class="name">${MARKER}${escapeHtml(active.title)}</span>
      <span class="mini-shells" aria-hidden="true">${estimateGlyphs(active.completed, active.estimate)}</span>`;
  } else {
    chip.dataset.empty = "true";
    chip.innerHTML = `<span class="name">No task selected — click a task to focus on it.</span>`;
  }
}

function focusTaskEditor(id: string): void {
  const input = document.querySelector<HTMLInputElement>(
    `form[data-edit-task="${id.replace(/"/g, '\\"')}"] .task-edit-title`,
  );
  input?.focus();
  input?.select();
}

function startEditTask(id: string): void {
  editingTaskId = id;
  renderTasks(true);
  focusTaskEditor(id);
}

function cancelEditTask(focusId: string | null = editingTaskId): void {
  editingTaskId = null;
  renderTasks(true);
  if (focusId) {
    document
      .querySelector<HTMLButtonElement>(
        `[data-action="edit"][data-id="${focusId.replace(/"/g, '\\"')}"]`,
      )
      ?.focus();
  }
}

function saveTaskEdit(form: HTMLFormElement): void {
  const id = form.dataset.editTask;
  if (!id) return;
  const titleInput = form.querySelector<HTMLInputElement>(".task-edit-title");
  const estimateInput = form.querySelector<HTMLInputElement>(".task-edit-estimate");
  const title = titleInput?.value.trim() ?? "";
  if (!title) {
    showToast("Task title can't be empty.");
    titleInput?.focus();
    return;
  }

  const estimate = Math.min(12, Math.max(1, Math.round(Number(estimateInput?.value) || 1)));
  editingTaskId = null;
  update((d) => {
    const task = d.tasks.find((t) => t.id === id);
    if (task) {
      task.title = title;
      task.estimate = estimate;
    }
  });
  renderTasks(true);
  document
    .querySelector<HTMLButtonElement>(`[data-action="edit"][data-id="${id.replace(/"/g, '\\"')}"]`)
    ?.focus();
  showToast("Task updated.");
}

function deleteTask(id: string): void {
  const d = getData();
  const index = d.tasks.findIndex((t) => t.id === id);
  if (index < 0) return;
  lastDeleted = { task: d.tasks[index], index };
  if (editingTaskId === id) editingTaskId = null;
  update((dd) => {
    dd.tasks.splice(index, 1);
    if (dd.activeTaskId === id) dd.activeTaskId = null;
  });
  showToast("Task deleted.", "Undo", () => {
    if (!lastDeleted) return;
    const { task, index: i } = lastDeleted;
    update((dd) => dd.tasks.splice(Math.min(i, dd.tasks.length), 0, task));
    lastDeleted = null;
  });
}

/* ── stats ───────────────────────────────────────────── */

function shellLabel(count: number): string {
  return `${count} ${count === 1 ? "shell" : "shells"}`;
}

function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest ? `${hours}h ${rest}m` : `${hours}h`;
}

function renderStats(): void {
  const d = getData();
  const todayTotals = todayStats(d.sessions);
  const week = weekStats(d.sessions);
  const all = allTimeStats(d.sessions);
  const max = Math.max(1, ...week.map((w) => w.minutes));

  const bars = week
    .map((w) => {
      const h = w.minutes > 0 ? Math.max(6, Math.round((w.minutes / max) * 46)) : 3;
      const label = w.date.toLocaleDateString("en-US", { weekday: "narrow" });
      return `<div class="day${w.isToday ? " today" : ""}" title="${w.minutes} min">
        <div class="bar" style="height:${h}px"></div>
        <span class="label">${label}</span>
      </div>`;
    })
    .join("");

  const month = monthStats(d.sessions, heatYear, heatMonth);
  const monthDate = new Date(heatYear, heatMonth, 1);
  const monthName = monthDate.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  const now = new Date();
  const onCurrentMonth = heatYear === now.getFullYear() && heatMonth === now.getMonth();
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  // Monday-first calendar. The heat levels use local dates, like every other stat.
  const leading = (monthDate.getDay() + 6) % 7;
  const blanks = Array.from(
    { length: leading },
    () => `<span class="heat-cell blank" aria-hidden="true"></span>`,
  );
  const heatCells = month.days.map((day) => {
    const level = heatLevel(day.minutes);
    const label = day.date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    const detail = day.count
      ? `${label}: ${formatMinutes(day.minutes)}, ${shellLabel(day.count)}`
      : `${label}: no focus`;
    const future = day.date.getTime() > midnight ? " future" : "";
    return `<span class="heat-cell${day.isToday ? " today" : ""}${future}" data-level="${level}" title="${detail}" aria-hidden="true">${day.date.getDate()}</span>`;
  });
  const monthSummary = month.count
    ? `${shellLabel(month.count)} · ${formatMinutes(month.minutes)}`
    : onCurrentMonth
      ? "No focus yet this month."
      : "No focus recorded this month.";

  const byTask = taskStats(d.sessions, d.tasks);
  const taskRows = byTask.length
    ? byTask
        .map(
          (t) => `<li>
            <span class="task-stat-name" title="${escapeHtml(t.title)}">${escapeHtml(t.title)}</span>
            <span class="task-stat-meta">${shellLabel(t.count)} · ${formatMinutes(t.minutes)}</span>
          </li>`,
        )
        .join("")
    : `<li class="task-stat-empty">Finish a focus session with a task selected to see its stats.</li>`;

  document.getElementById("stats")!.innerHTML = `
    <div class="today-line">
      <span>Today</span>
      <span><strong>${shellLabel(todayTotals.count)}</strong> · ${todayTotals.minutes} min</span>
    </div>
    <div class="week" aria-hidden="true">${bars}</div>
    <div class="stamp">${all.count} shells all time</div>

    <div class="month-block">
      <div class="stats-head">
        <span class="stats-title">Focus heatmap</span>
        <div class="month-nav">
          <button type="button" class="month-step" data-month-nav="-1" aria-label="Previous month">${ICON.chevronLeft}</button>
          <span class="month-label" aria-live="polite">${monthName}</span>
          <button type="button" class="month-step" data-month-nav="1" aria-label="Next month" ${onCurrentMonth ? "disabled" : ""}>${ICON.chevronRight}</button>
        </div>
      </div>
      <div class="heatmap" role="img" aria-label="${monthName}: ${shellLabel(month.count)}, ${formatMinutes(month.minutes)} focused">
        <div class="heat-weekdays" aria-hidden="true">${["M", "T", "W", "T", "F", "S", "S"]
          .map((day) => `<span>${day}</span>`)
          .join("")}</div>
        <div class="heat-grid">${blanks.join("")}${heatCells.join("")}</div>
      </div>
      <div class="month-foot">
        <span class="month-summary">${monthSummary}</span>
        <span class="heat-legend" aria-hidden="true">
          <span>Less</span>
          ${[1, 2, 3, 4].map((level) => `<i class="heat-swatch" data-level="${level}"></i>`).join("")}
          <span>More</span>
        </span>
      </div>
    </div>

    <div class="by-task">
      <div class="stats-head">
        <span class="stats-title">By task</span>
        <span class="stats-sub">all time</span>
      </div>
      <ul class="task-stats">${taskRows}</ul>
    </div>`;
}

/* ── settings ────────────────────────────────────────── */

function cssAttrSelector(name: string, value: string): string {
  return `[${name}="${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"]`;
}

function renderSettings(force = false): void {
  const sheet = document.getElementById("settingsSheet");
  const body = document.getElementById("settingsBody");
  if (!sheet || !body) return;

  const active = document.activeElement;
  const activeInSheet = active instanceof HTMLElement && sheet.contains(active);
  const activeIsTextControl =
    active instanceof HTMLElement &&
    (active.tagName === "SELECT" ||
      active.tagName === "TEXTAREA" ||
      (active instanceof HTMLInputElement && (active.type === "range" || active.type === "file")));

  // Timer ticks re-render settings; do not rebuild the sheet under an open
  // select/range/textarea. The control's own change handler forces a rerender.
  if (!force && !sheet.hidden && activeIsTextControl) return;

  let focusId: string | null = null;
  let focusSelector: string | null = null;
  let selectionStart: number | null = null;
  let selectionEnd: number | null = null;
  if (activeInSheet && active instanceof HTMLElement) {
    if (active.id) focusId = active.id;
    else if (active.dataset.toggle)
      focusSelector = cssAttrSelector("data-toggle", active.dataset.toggle);
    else if (active.dataset.setting && active.dataset.delta)
      focusSelector = `${cssAttrSelector("data-setting", active.dataset.setting)}${cssAttrSelector("data-delta", active.dataset.delta)}`;
    else if (active.dataset.action)
      focusSelector = cssAttrSelector("data-action", active.dataset.action);
    else if (active.dataset.themeMode)
      focusSelector = cssAttrSelector("data-theme-mode", active.dataset.themeMode);

    if (active instanceof HTMLInputElement || active instanceof HTMLTextAreaElement) {
      try {
        selectionStart = active.selectionStart;
        selectionEnd = active.selectionEnd;
      } catch {
        selectionStart = null;
        selectionEnd = null;
      }
    }
  }

  const d = getData();
  const { settings } = d;
  const focusSessions = d.sessions.filter((s) => s.kind === "focus" && s.completed).length;
  body.innerHTML = `
    <h3>Timer</h3>
    ${SETTING_META.map(
      (m) => `
      <div class="setting-row">
        <span>${m.label}</span>
        <div class="stepper">
          <button type="button" data-setting="${m.key}" data-delta="${-m.step}" aria-label="Decrease ${m.label}">−</button>
          <output>${settings[m.key]}</output>
          <button type="button" data-setting="${m.key}" data-delta="${m.step}" aria-label="Increase ${m.label}">+</button>
        </div>
      </div>`,
    ).join("")}
    <h3>Behavior</h3>
    <label class="setting-row">
      <span>Auto-start next phase</span>
      <input type="checkbox" data-toggle="autoStartNext" ${settings.autoStartNext ? "checked" : ""}>
    </label>
    <div class="setting-row">
      <label class="setting-name" for="notificationToggle">Notifications</label>
      <div class="setting-actions">
        <span class="setting-status">${notificationStatusText}</span>
        <button type="button" class="sound-test" data-action="test-notification">Test</button>
        <label class="checkbox-hit">
          <input id="notificationToggle" type="checkbox" data-toggle="notificationEnabled" ${settings.notificationEnabled ? "checked" : ""}>
        </label>
      </div>
    </div>

    <h3>Sound</h3>
    <div class="setting-row">
      <label class="setting-name" for="soundToggle">Chime</label>
      <div class="setting-actions">
        <button type="button" class="sound-test" data-action="test-sound">Test</button>
        <label class="checkbox-hit">
          <input id="soundToggle" type="checkbox" data-toggle="soundEnabled" ${settings.soundEnabled ? "checked" : ""}>
        </label>
      </div>
    </div>
    <div class="setting-row">
      <label class="setting-name" for="chimeSelect">Chime sound</label>
      <select id="chimeSelect" class="setting-select" data-select="chimeSound" ${settings.soundEnabled ? "" : "disabled"}>
        ${CHIME_OPTIONS.map((option) => `<option value="${option.value}" ${settings.chimeSound === option.value ? "selected" : ""}>${option.label}</option>`).join("")}
      </select>
    </div>
    <div class="setting-row">
      <label class="setting-name" for="soundVolume">Chime volume</label>
      <span class="range-wrap">
        <output id="soundVolumeOut">${settings.soundVolume}%</output>
        <input id="soundVolume" type="range" min="0" max="100" step="5" value="${settings.soundVolume}"
          data-range="soundVolume" ${settings.soundEnabled ? "" : "disabled"}>
      </span>
    </div>
    <div class="setting-row">
      <label class="setting-name" for="ambientSelect">Ambient sound</label>
      <select id="ambientSelect" class="setting-select" data-select="ambientMode" ${settings.soundEnabled ? "" : "disabled"}>
        ${AMBIENT_OPTIONS.map((option) => `<option value="${option.value}" ${settings.ambientMode === option.value ? "selected" : ""}>${option.label}</option>`).join("")}
      </select>
    </div>
    <div class="setting-row">
      <label class="setting-name" for="ambientVolume">Ambient volume</label>
      <span class="range-wrap">
        <output id="ambientVolumeOut">${settings.ambientVolume}%</output>
        <input id="ambientVolume" type="range" min="0" max="100" step="5" value="${settings.ambientVolume}"
          data-range="ambientVolume" ${settings.soundEnabled ? "" : "disabled"}>
      </span>
    </div>
    <div class="setting-row">
      <span>Ambient preview</span>
      <button type="button" class="sound-test" data-action="preview-ambient" ${settings.soundEnabled ? "" : "disabled"}>${ambientPreview ? "Stop" : "Preview"}</button>
    </div>
    <p class="setting-note">Ambient loops are generated locally on this device — no audio files or network calls. They play while the timer is running; preview works here in Settings.</p>
    <h3>Appearance</h3>
    <div class="theme-picker" role="group" aria-label="Theme">
      ${THEME_OPTIONS.map(
        (option) => `
        <button type="button" class="theme-choice" data-theme-mode="${option.mode}"
          aria-pressed="${settings.theme === option.mode}">${option.label}</button>`,
      ).join("")}
    </div>
    <h3>Desktop</h3>
    <div class="setting-row"><span>Global shortcut</span><output>Ctrl+Shift+P</output></div>
    <div class="setting-row">
      <span>Mini timer</span>
      <button type="button" class="data-btn" data-action="mini">Show mini timer</button>
    </div>
    <p class="setting-note">The mini timer is a small always-on-top card. Drag it anywhere; its × hides it. Closing the main window keeps Kelo in the system tray. Right-click the shell icon to quit.</p>
    <h3>Data</h3>
    <div class="setting-row"><span>Completed focus sessions</span><output>${focusSessions}</output></div>
    <div class="setting-row"><span>Tasks</span><output>${d.tasks.length}</output></div>
    <div class="data-actions">
      <button type="button" class="data-btn" data-action="export-file">Export file</button>
      <button type="button" class="data-btn" data-action="copy-backup">Copy JSON</button>
      <button type="button" class="data-btn" data-action="import">Import backup</button>
      <button type="button" class="data-btn danger" data-action="clear">Clear all data</button>
    </div>
    <p class="setting-note">Export downloads a JSON backup you can restore with Import. Import asks before replacing anything.</p>
    ${
      pendingImport
        ? `
      <div class="import-box" role="group" aria-label="Confirm import">
        <p><strong>Import this backup?</strong> It replaces your current tasks, sessions, settings, and timer.</p>
        <p class="import-meta">${pendingImport.data.tasks.length} tasks · ${pendingImport.data.sessions.length} sessions${pendingImport.exportedAt ? ` · exported ${escapeHtml(pendingImport.exportedAt)}` : ""}</p>
        <div class="data-actions">
          <button type="button" class="data-btn danger" data-action="import-confirm">Replace data</button>
          <button type="button" class="data-btn" data-action="import-cancel">Cancel</button>
        </div>
      </div>`
        : ""
    }
    <div id="exportBox" class="export-box" hidden>
      <textarea id="exportText" readonly aria-label="Exported JSON"></textarea>
    </div>
    <h3>Updates</h3>
    <div class="setting-row"><span>Version</span><output>${appVersion}</output></div>
    <div class="update-box">
      <p class="update-status" role="status" aria-live="polite" aria-atomic="true">${updateStatusText()}</p>
      ${updateAction()}
    </div>
    <p class="setting-note">Updates are signed and verified. Kelo checks only when you ask.</p>`;

  const restoreFocus = focusId
    ? document.getElementById(focusId)
    : focusSelector
      ? body.querySelector<HTMLElement>(focusSelector)
      : null;
  restoreFocus?.focus();
  if (
    restoreFocus &&
    (restoreFocus instanceof HTMLInputElement || restoreFocus instanceof HTMLTextAreaElement) &&
    selectionStart !== null &&
    selectionEnd !== null
  ) {
    try {
      restoreFocus.setSelectionRange(selectionStart, selectionEnd);
    } catch {
      // Some input types (range/checkbox) do not expose a text selection.
    }
  }
}

function updateStatusText(): string {
  switch (updateState.kind) {
    case "idle":
      return "Check for a newer version.";
    case "checking":
      return "Checking for updates…";
    case "current":
      return `Kelo ${appVersion} is up to date.`;
    case "available":
      return `Version ${escapeHtml(updateState.version)} is available.`;
    case "downloading":
      return `Downloading version ${escapeHtml(updateState.version)}… ${updateState.percent}%`;
    case "ready":
      return `Version ${escapeHtml(updateState.version)} is installed.`;
    case "error":
      return updateState.message;
  }
}

function updateAction(): string {
  switch (updateState.kind) {
    case "checking":
      return `<button type="button" class="data-btn" disabled>Checking…</button>`;
    case "downloading":
      return `<button type="button" class="data-btn" disabled>Installing…</button>`;
    case "ready":
      return `<button type="button" class="data-btn" data-action="restart-update">Restart Kelo</button>`;
    case "available":
      return `<button type="button" class="data-btn" data-action="install-update">Download &amp; install</button>`;
    case "current":
    case "error":
      return `<button type="button" class="data-btn" data-action="check-update">Check again</button>`;
    case "idle":
      return `<button type="button" class="data-btn" data-action="check-update">Check for updates</button>`;
  }
}

async function checkForUpdate(): Promise<void> {
  if (!isTauri()) {
    showToast("Update checks are available in the desktop app.");
    return;
  }
  updateState = { kind: "checking" };
  renderSettings();
  try {
    const update = await check();
    if (update) {
      pendingUpdate = update;
      updateState = { kind: "available", version: update.version };
    } else {
      pendingUpdate = null;
      updateState = { kind: "current" };
    }
  } catch (err) {
    console.error("Update check failed:", err);
    pendingUpdate = null;
    updateState = {
      kind: "error",
      message: "Couldn't check for updates. Check your connection and try again.",
    };
  }
  renderSettings();
}

async function installUpdate(): Promise<void> {
  const update = pendingUpdate;
  if (!update) return;
  const version = update.version;
  let total = 0;
  let downloaded = 0;
  let lastPercent = -1;
  updateState = { kind: "downloading", version, percent: 0 };
  renderSettings();
  try {
    await update.downloadAndInstall((event) => {
      if (event.event === "Started") {
        total = event.data.contentLength ?? 0;
      } else if (event.event === "Progress") {
        downloaded += event.data.chunkLength;
        const percent = total > 0 ? Math.min(100, Math.round((downloaded / total) * 100)) : 0;
        if (percent !== lastPercent) {
          lastPercent = percent;
          updateState = { kind: "downloading", version, percent };
          renderSettings();
        }
      } else if (event.event === "Finished") {
        updateState = { kind: "ready", version };
        renderSettings();
      }
    });
    // Windows closes the app during installation; other platforms need a restart.
    updateState = { kind: "ready", version };
    renderSettings();
  } catch (err) {
    console.error("Update install failed:", err);
    updateState = {
      kind: "error",
      message: "The update couldn't be installed. Try again in a moment.",
    };
    renderSettings();
  }
}

async function restartForUpdate(): Promise<void> {
  try {
    await flushSave();
  } catch (err) {
    console.error("Could not flush data before restarting:", err);
  }
  try {
    await relaunch();
  } catch (err) {
    console.error("Could not restart Kelo:", err);
    showToast("Couldn't restart. Quit Kelo and open it again.");
  }
}

function changeSetting(key: NumericSetting, delta: number, min: number, max: number): void {
  update((d) => {
    d.settings[key] = Math.min(max, Math.max(min, d.settings[key] + delta));
  });
  engine.applySettings(getData().settings);
}

function toggleSetting(key: ToggleSetting, value: boolean): void {
  update((d) => {
    d.settings[key] = value;
  });
  engine.applySettings(getData().settings);
  if (key === "soundEnabled" && !value) ambientPreview = false;
  syncAmbientForState();
  if (key === "notificationEnabled") {
    if (value) void ensureNotificationPermission();
    void refreshNotificationStatus();
  }
}

function selectSetting(key: SelectSetting, value: string): void {
  update((d) => {
    if (key === "chimeSound") d.settings.chimeSound = value as ChimeSound;
    else d.settings.ambientMode = value as AmbientMode;
  });
  engine.applySettings(getData().settings);
  syncAmbientForState();
  renderSettings(true);
}

function volumeSetting(key: VolumeSetting, value: number): void {
  const volume = Math.min(100, Math.max(0, Math.round(Number.isFinite(value) ? value : 0)));
  update((d) => {
    d.settings[key] = volume;
  });
  engine.applySettings(getData().settings);
  syncAmbientForState();
  renderSettings(true);
}

function testChime(): void {
  primeAudio();
  const { settings } = getData();
  if (!settings.soundEnabled) {
    showToast("Sound is off. Turn Chime on to preview it.");
    return;
  }
  chime(settings.chimeSound, settings.soundVolume);
}

function toggleAmbientPreview(): void {
  primeAudio();
  const { settings } = getData();
  if (!settings.soundEnabled) {
    showToast("Sound is off. Turn Chime on to preview ambience.");
    return;
  }
  if (settings.ambientMode === "off") {
    showToast("Choose an ambient sound first.");
    return;
  }
  ambientPreview = !ambientPreview;
  syncAmbientForState();
  renderSettings(true);
}

async function testNotification(): Promise<void> {
  const { settings } = getData();
  if (!settings.notificationEnabled) {
    showToast("Notifications are off. Turn them on first.");
    return;
  }
  const ok = await notify("Kelo notification test", "Notifications are working.");
  notificationStatusText = notificationStateLabel(await notificationState());
  renderSettings(true);
  showToast(ok ? "Notification sent." : "Notifications are off or blocked.");
}

function downloadBackup(): void {
  const text = serializeBackup(getData());
  const blob = new Blob([text], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = backupFileName();
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  showToast("Backup file downloaded.");
}

async function copyBackup(): Promise<void> {
  const json = serializeBackup(getData());
  try {
    await navigator.clipboard.writeText(json);
    showToast("Backup JSON copied to clipboard.");
  } catch {
    const box = document.getElementById("exportBox");
    const text = document.getElementById("exportText") as HTMLTextAreaElement | null;
    if (box && text) {
      box.hidden = false;
      text.value = json;
      text.focus();
      text.select();
    }
    showToast("Clipboard unavailable - copy the JSON below.");
  }
}

function chooseImportFile(): void {
  document.getElementById("importFile")?.click();
}

async function handleImportFile(input: HTMLInputElement): Promise<void> {
  const file = input.files?.[0];
  input.value = "";
  if (!file) return;

  try {
    pendingImport = parseBackup(await file.text());
  } catch (err) {
    pendingImport = null;
    showToast(err instanceof Error ? err.message : "Couldn't read that backup file.");
    return;
  }

  renderSettings(true);
  document.querySelector<HTMLButtonElement>('[data-action="import-confirm"]')?.focus();
}

function cancelImport(): void {
  pendingImport = null;
  renderSettings(true);
  document.querySelector<HTMLButtonElement>('[data-action="import"]')?.focus();
}

function confirmImport(): void {
  if (!pendingImport) return;

  const next = pendingImport.data;
  pendingImport = null;
  editingTaskId = null;
  ambientPreview = false;

  replaceData(next);
  engine.applySettings(getData().settings);
  const importedTimer = getData().timer;
  if (importedTimer) engine.restore(importedTimer);
  else engine.discard();
  latest = engine.snapshot();
  applyThemeMode(getData().settings.theme);
  syncAmbientForState();
  renderTasks(true);
  renderStats();
  renderSettings(true);
  void refreshNotificationStatus();
  showToast("Backup imported.");
}

let clearArmed = false;
let clearTimer: number | undefined;

function handleClearClick(btn: HTMLButtonElement): void {
  if (!clearArmed) {
    clearArmed = true;
    btn.dataset.armed = "true";
    btn.textContent = "Really clear? Click again";
    window.clearTimeout(clearTimer);
    clearTimer = window.setTimeout(() => {
      clearArmed = false;
      btn.dataset.armed = "false";
      btn.textContent = "Clear all data";
    }, 4000);
    return;
  }

  clearArmed = false;
  window.clearTimeout(clearTimer);
  editingTaskId = null;
  pendingImport = null;
  ambientPreview = false;
  update((d) => {
    d.tasks = [];
    d.sessions = [];
    d.activeTaskId = null;
    d.timer = null;
    d.settings = { ...DEFAULT_SETTINGS };
  });
  engine.applySettings(getData().settings);
  engine.discard();
  applyThemeMode(getData().settings.theme);
  syncAmbientForState();
  closeSettings();
  showToast("All data cleared.");
}

function openSettings(): void {
  const sheet = document.getElementById("settingsSheet")!;
  if (!sheet.hidden) return;

  lastFocusedBeforeSettings =
    document.activeElement instanceof HTMLElement ? document.activeElement : null;
  sheet.hidden = false;
  document.getElementById("scrim")!.hidden = false;
  void refreshNotificationStatus();
  document.getElementById("closeSettings")!.focus();
}

function closeSettings(): void {
  const sheet = document.getElementById("settingsSheet")!;
  if (sheet.hidden) return;

  sheet.hidden = true;
  document.getElementById("scrim")!.hidden = true;

  if (ambientPreview && latest?.status !== "running") {
    ambientPreview = false;
    syncAmbientForState();
  }

  const restoreTarget =
    lastFocusedBeforeSettings?.isConnected && !sheet.contains(lastFocusedBeforeSettings)
      ? lastFocusedBeforeSettings
      : document.getElementById("settingsBtn");
  restoreTarget?.focus();
  lastFocusedBeforeSettings = null;
}

function trapSettingsTab(e: KeyboardEvent): void {
  const sheet = document.getElementById("settingsSheet")!;
  const focusables = Array.from(
    sheet.querySelectorAll<HTMLElement>(
      'button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [href], [tabindex]:not([tabindex="-1"])',
    ),
  ).filter((el) => el.getClientRects().length > 0 && !el.hasAttribute("disabled"));

  if (!focusables.length) return;
  const first = focusables[0]!;
  const last = focusables[focusables.length - 1]!;
  const active = document.activeElement;

  if (!active || !sheet.contains(active)) {
    e.preventDefault();
    first.focus();
  } else if (e.shiftKey && active === first) {
    e.preventDefault();
    last.focus();
  } else if (!e.shiftKey && active === last) {
    e.preventDefault();
    first.focus();
  }
}

/* ── toast ──────────────────────────────────────────── */

function showToast(text: string, actionLabel?: string, action?: () => void): void {
  const toast = document.getElementById("toast")!;
  const actionBtn = document.getElementById("toastAction") as HTMLButtonElement;
  document.getElementById("toastText")!.textContent = text;
  actionBtn.hidden = !actionLabel;
  actionBtn.textContent = actionLabel ?? "";
  actionBtn.onclick = () => {
    action?.();
    hideToast();
  };
  toast.hidden = false;
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(hideToast, 4500);
}

function hideToast(): void {
  document.getElementById("toast")!.hidden = true;
}

function announce(message: string): void {
  const region = document.getElementById("liveRegion");
  if (region) region.textContent = message;
}

/* ── events ─────────────────────────────────────────── */

function wireEvents(): void {
  document.getElementById("startBtn")!.addEventListener("click", () => {
    primeAudio();
    maybeEnsureNotificationPermission();
    engine.toggle();
  });
  document.getElementById("resetBtn")!.addEventListener("click", () => engine.reset());
  document.getElementById("skipBtn")!.addEventListener("click", () => engine.skip());

  document.getElementById("phaseTabs")!.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-phase]");
    if (btn) engine.selectPhase(btn.dataset.phase as Phase);
  });

  document.getElementById("taskForm")!.addEventListener("submit", (e) => {
    e.preventDefault();
    const input = document.getElementById("taskInput") as HTMLInputElement;
    const est = document.getElementById("taskEstimate") as HTMLInputElement;
    const title = input.value.trim();
    if (!title) return;
    const estimate = Math.min(12, Math.max(1, Number(est.value) || 1));
    update((d) => {
      const task: Task = {
        id: crypto.randomUUID(),
        title,
        estimate,
        completed: 0,
        done: false,
        createdAt: Date.now(),
      };
      d.tasks.unshift(task);
      if (!d.activeTaskId) d.activeTaskId = task.id;
    });
    input.value = "";
    est.value = "1";
    input.focus();
  });

  document.getElementById("taskList")!.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-action]");
    if (!btn) return;
    const id = btn.dataset.id!;
    const action = btn.dataset.action;
    if (action === "toggle") {
      update((d) => {
        const t = d.tasks.find((x) => x.id === id);
        if (t) t.done = !t.done;
      });
    } else if (action === "activate") {
      update((d) => {
        d.activeTaskId = d.activeTaskId === id ? null : id;
      });
    } else if (action === "edit") {
      startEditTask(id);
    } else if (action === "cancel-edit") {
      cancelEditTask(id);
    } else if (action === "delete") {
      deleteTask(id);
    }
  });

  document.getElementById("taskList")!.addEventListener("submit", (e) => {
    const form = e.target as HTMLFormElement;
    if (!form.hasAttribute("data-edit-task")) return;
    e.preventDefault();
    saveTaskEdit(form);
  });

  document.getElementById("taskList")!.addEventListener("keydown", (e) => {
    if (e.key !== "Escape") return;
    const form = (e.target as HTMLElement).closest<HTMLFormElement>("form[data-edit-task]");
    if (!form) return;
    e.preventDefault();
    e.stopPropagation();
    cancelEditTask(form.dataset.editTask ?? null);
  });

  document.getElementById("activeTask")!.addEventListener("click", () => {
    const d = getData();
    const open = d.tasks.filter((t) => !t.done);
    if (!open.length) return;
    const i = open.findIndex((t) => t.id === d.activeTaskId);
    const next = open[(i + 1) % open.length];
    update((dd) => {
      dd.activeTaskId = next.id;
    });
  });

  document.getElementById("stats")!.addEventListener("click", (e) => {
    const btn = (e.target as HTMLElement).closest<HTMLButtonElement>("[data-month-nav]");
    if (!btn || btn.disabled) return;
    const delta = Number(btn.dataset.monthNav);
    const target = new Date(heatYear, heatMonth + delta, 1);
    const now = new Date();
    if (target > new Date(now.getFullYear(), now.getMonth(), 1)) return;
    heatYear = target.getFullYear();
    heatMonth = target.getMonth();
    renderStats();
    const restored =
      document.querySelector<HTMLButtonElement>(
        `#stats [data-month-nav="${delta}"]:not(:disabled)`,
      ) ?? document.querySelector<HTMLButtonElement>('#stats [data-month-nav="-1"]');
    restored?.focus();
  });

  document.getElementById("settingsBtn")!.addEventListener("click", openSettings);
  document.getElementById("closeSettings")!.addEventListener("click", closeSettings);
  document.getElementById("scrim")!.addEventListener("click", closeSettings);

  document.getElementById("settingsBody")!.addEventListener("click", (e) => {
    const target = e.target as HTMLElement;
    const themeBtn = target.closest<HTMLButtonElement>("[data-theme-mode]");
    if (themeBtn) {
      const mode = themeBtn.dataset.themeMode as ThemeMode;
      update((d) => {
        d.settings.theme = mode;
      });
      applyThemeMode(mode);
      return;
    }
    const btn = target.closest<HTMLButtonElement>("[data-setting]");
    if (btn) {
      const meta = SETTING_META.find((m) => m.key === btn.dataset.setting);
      if (meta) changeSetting(meta.key, Number(btn.dataset.delta), meta.min, meta.max);
      return;
    }
    const action = target.closest<HTMLButtonElement>("[data-action]");
    if (!action) return;
    const actionName = action.dataset.action;
    if (actionName === "export-file") downloadBackup();
    if (actionName === "copy-backup") void copyBackup();
    if (actionName === "import") chooseImportFile();
    if (actionName === "import-confirm") confirmImport();
    if (actionName === "import-cancel") cancelImport();
    if (actionName === "clear") handleClearClick(action);
    if (actionName === "mini") void openMini();
    if (actionName === "test-sound") testChime();
    if (actionName === "preview-ambient") toggleAmbientPreview();
    if (actionName === "test-notification") void testNotification();
    if (actionName === "check-update") void checkForUpdate();
    if (actionName === "install-update") void installUpdate();
    if (actionName === "restart-update") void restartForUpdate();
  });

  document.getElementById("settingsBody")!.addEventListener("change", (e) => {
    const target = e.target as HTMLElement;

    if (target instanceof HTMLInputElement && target.dataset.toggle) {
      toggleSetting(target.dataset.toggle as ToggleSetting, target.checked);
      return;
    }

    if (target instanceof HTMLSelectElement && target.dataset.select) {
      selectSetting(target.dataset.select as SelectSetting, target.value);
      return;
    }

    if (target instanceof HTMLInputElement && target.dataset.range) {
      volumeSetting(target.dataset.range as VolumeSetting, Number(target.value));
    }
  });

  document.getElementById("settingsBody")!.addEventListener("input", (e) => {
    const target = e.target as HTMLElement;
    if (!(target instanceof HTMLInputElement) || !target.dataset.range) return;
    const output = document.getElementById(`${target.dataset.range}Out`);
    if (output) output.textContent = `${target.value}%`;
  });

  document.getElementById("importFile")!.addEventListener("change", (e) => {
    void handleImportFile(e.currentTarget as HTMLInputElement);
  });

  document.getElementById("resetSettings")!.addEventListener("click", () => {
    ambientPreview = false;
    pendingImport = null;
    update((d) => {
      d.settings = { ...DEFAULT_SETTINGS };
    });
    engine.applySettings(getData().settings);
    applyThemeMode(getData().settings.theme);
    syncAmbientForState();
    void refreshNotificationStatus();
  });

  document.addEventListener("keydown", (e) => {
    const target = e.target as HTMLElement;

    if (e.key === "Tab" && settingsOpen()) {
      trapSettingsTab(e);
      return;
    }

    if (e.key === "Escape") {
      if (editingTaskId && target.closest("#taskList")) return;
      if (settingsOpen()) {
        e.preventDefault();
        closeSettings();
      }
      return;
    }

    if (settingsOpen()) return;
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (target.matches("input, textarea, select, [contenteditable]")) return;

    if (e.code === "Space") {
      if (target.closest("button, a")) return;
      e.preventDefault();
      primeAudio();
      maybeEnsureNotificationPermission();
      engine.toggle();
    } else if (e.key === "r" || e.key === "R") {
      engine.reset();
    } else if (e.key === "s" || e.key === "S") {
      engine.skip();
    }
  });
}

void boot();
