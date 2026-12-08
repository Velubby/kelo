# PRD — Kelo

| Field | Value |
|---|---|
| Product | Kelo — a mindful Pomodoro timer for the desktop |
| Mascot | Kelo, a hermit crab living in a tomato shell |
| Tagline | *Focus, one shell at a time.* |
| Doc status | v1.0 — direction approved |
| Date | 2026-12-07 |
| Platform | Desktop (Windows first; Tauri makes macOS/Linux portable) |
| Tech | Tauri 2 + Vite + vanilla TypeScript |

---

## 1. Summary

Kelo is a small, warm, offline-first Pomodoro desktop app. It follows the Pomodoro Technique (25 min focus, 5 min short break, longer break every four pomodoros) with configurable durations, a task list, daily and all-time statistics, and a hand-drawn mascot whose state always mirrors the timer.

The product's one-line pitch: **a sketchbook focus companion that keeps time with you.**

## 2. Problem

Distraction is the default state of a computer. Existing Pomodoro apps split into two camps:

- **Browser-bound timers** (Pomofocus, Otto) that live in a tab and disappear under other windows.
- **Generic timers** that are either sterile utilities or overloaded productivity suites.

Users with wandering attention (the ADHD-friendly audience Otto proved is large) need something with *low friction to start* and *low visual noise while running*, plus a small amount of warmth so the habit sticks.

Kelo's answer: a real desktop window, one-click start, a calm sketchbook surface, and a mascot that turns timer state into a feeling instead of a number.

## 3. Goals & non-goals

### Goals

- G1: Start a focus session in one click from launch.
- G2: Make timer state legible at a glance through the mascot, digits, and phase color.
- G3: Keep a lightweight task list so focus sessions attach to something meaningful.
- G4: Show honest progress: today, last 7 days, all-time.
- G5: Stay fully local and offline. No accounts, no network calls.
- G6: Feel hand-made: ink, paper, personality. Not another dashboard.

### Non-goals (v1)

- Website/app blocking
- Mobile app or cloud sync
- Accounts, teams, or sharing
- Background/ambient sounds
- Calendar or todo-app integrations
- Themes beyond the Light / Night / System choices (custom palettes are out of scope)
- Gamification beyond the mascot's shell-upgrade gag

## 4. Target users

1. **The wandering mind** (student or knowledge worker, possibly ADHD): needs low-friction structure and gentle accountability, not another dashboard.
2. **The technique purist**: wants an honest Pomodoro implementation (indivisible sessions, breaks, long-break cadence) with configurable durations.
3. **The desk-dweller**: wants a small always-companion window that looks good and never nags.

## 5. Product principles

1. **One click to focus.** No onboarding wall, no sign-in.
2. **The mascot is the state, not decoration.** Every timer state has a distinct Kelo pose.
3. **Calm surface, expressive details.** The UI stays quiet; personality lives in Kelo, type, and microcopy.
4. **Honest numbers.** Only completed focus sessions count. Abandoned ones are discarded.
5. **Local-first.** Data lives in the app data directory; nothing leaves the machine.

## 6. Feature requirements

### F1 — Core timer

The timer is a cycle of focus and break phases following the Pomodoro Technique.

**Requirements**

- F1.1 Three phases: `focus`, `shortBreak`, `longBreak`.
- F1.2 Defaults: focus 25 min, short break 5 min, long break 15 min, long break after every 4 completed focus sessions. All configurable (F6).
- F1.3 Controls: Start, Pause/Resume, Reset, Skip.
- F1.4 Reset during a running focus phase = **abandon**: the session is discarded and does not count toward stats or the long-break cadence.
- F1.5 Skip moves to the next phase in the cycle without crediting the skipped one. Skipping a focus phase does not count a pomodoro.
- F1.6 After a focus phase completes, the next phase auto-advances (see cycle logic). Whether it auto-starts is configurable (default: off, so the user takes the break deliberately).
- F1.7 Cycle logic: focus → short break, repeated; after the 4th completed focus → long break; then the cycle counter resets.
- F1.8 `Space` toggles start/pause when the timer is not being edited elsewhere in the UI.
- F1.9 Remaining time is shown in the window title (`25:00 · Focus`), updating at least once per second.
- F1.10 Timer accuracy is timestamp-based (store phase end time, compute remaining on tick). It must not drift after pause/resume or window sleep.
- F1.11 The timer state survives app restarts: a running phase resumes from its absolute end time, a paused phase resumes where it stopped, and a phase whose time elapsed while the app was closed completes on reopen and is recorded at its scheduled end time.

**Acceptance criteria**

- [ ] Start focus, let it finish → stats increment by 1, short break is offered.
- [ ] Complete 4 focus sessions → long break is offered, cycle indicator resets.
- [ ] Reset mid-focus → no stat increment, no cycle credit.
- [ ] Pause for 2 minutes, resume → remaining time is exactly what it was when paused.
- [ ] `Space` starts and pauses from the main view.

### F2 — Kelo mascot

A hand-drawn SVG hermit crab in a tomato shell, reactive to timer state.

**Requirements**

- F2.1 One distinct pose per state: `idle`, `focus`, `paused`, `shortBreak`, `longBreak`, `complete`, `shellUpgrade`.
- F2.2 The shell tint encodes phase: tomato red (focus), sea green (break), gold (complete).
- F2.3 Ambient animation (antennae sway, breathing, blinking) runs while visible; a hand-drawn "boil" wiggle keeps lines alive.
- F2.4 `prefers-reduced-motion`: ambient loops freeze; state changes remain as instant swaps with opacity transitions only.
- F2.5 The mascot is decorative-but-meaningful: `aria-hidden="true"`, while timer state is announced via text and a polite live region.

**Acceptance criteria**

- [ ] Every timer state shows a visibly different Kelo pose.
- [ ] Shell color changes with phase within one transition.
- [ ] With reduced motion enabled, no looping animation plays.
- [ ] After the 4th focus completion, the shell-upgrade gag plays once.

### F3 — Task list

Lightweight, session-scoped tasks.

**Requirements**

- F3.1 Add a task via text input (Enter or + button).
- F3.2 Each task has: title, estimate (pomodoros, 1–12, default 1), completed count, done flag.
- F3.3 Select an active task; the timer view shows it. Completing a focus session increments the active task's completed count.
- F3.4 Check a task off; unchecked tasks remain; delete a task (with inline undo for 5 s, or a confirm-less trash + undo toast).
- F3.5 Estimate display: filled shells = completed, outlined = remaining estimate (cap the glyph row at 8, then `+n`).
- F3.6 Tasks persist across restarts.

**Acceptance criteria**

- [ ] Add / complete / delete / undo all work and survive a restart.
- [ ] Finishing a focus session increments the active task's shells.
- [ ] Empty state shows a friendly prompt and Kelo.
- [ ] An overlong title truncates with ellipsis but is readable on hover/focus.

### F4 — Stats

**Requirements**

- F4.1 Today: completed focus sessions + focused minutes.
- F4.2 Last 7 days: a compact strip (7 columns, day initials, bar height by focused minutes, today highlighted).
- F4.3 All-time: total completed focus sessions + total focused minutes, shown as a rotated stamp.
- F4.4 Day boundaries follow the local timezone.
- F4.5 Per-task: all-time completed focus sessions and focused minutes per task. Sessions without a task stay visible as "No task"; deleted tasks group under "Removed task".
- F4.6 Monthly heatmap: one Monday-first calendar month with five flat intensity steps by focused minutes (empty, 1–29, 30–59, 60–89, 90+), today outlined, a month total, and previous/next navigation capped at the current month.
- F4.7 Only completed focus phases count. Breaks and abandoned sessions never count.

**Acceptance criteria**

- [ ] Complete a session → today, the week strip, all-time, the monthly heatmap, and per-task totals all update immediately.
- [ ] Previous/next month changes the heatmap and summary; next stops at the current month.
- [ ] Deleting a task keeps its focus time visible under "Removed task".
- [ ] Restarting the app preserves stats.
- [ ] Changing the system date adds a new column and keeps history.

### F5 — Alerts

**Requirements**

- F5.1 Phase end plays a short, warm chime (synthesized with Web Audio; no audio asset).
- F5.2 Phase end raises an OS notification (tauri-plugin-notification) with the phase result and next step.
- F5.3 Sound respects the F6 toggle; notification permission is requested on first use with a graceful fallback (in-app toast if denied).
- F5.4 Audio is initialized on the first user gesture (Start), per browser autoplay rules.

**Acceptance criteria**

- [ ] Focus ends → chime + notification appear.
- [ ] Sound off → no chime, notification still fires.
- [ ] Notification denied → in-app toast appears instead; app remains usable.

### F6 — Settings

**Requirements**

- F6.1 Durations: focus (5–120 min), short break (1–30), long break (5–60), long break every (2–8 sessions).
- F6.2 Toggles: auto-start next phase, sound.
- F6.3 Reset to defaults.
- F6.4 All settings persist.
- F6.5 Changing a duration while a phase runs does not retime the running phase; it applies from the next phase. (Running phase can be reset to apply.)
- F6.6 Theme: Light, Night, or System. The choice applies to the main window and the mini timer and persists.

**Acceptance criteria**

- [ ] Every setting survives a restart.
- [ ] Invalid values (0, negative, absurd) are clamped.
- [ ] Reset restores 25/5/15/every 4.
- [ ] Switching Light / Night / System repaints both windows immediately and survives a restart.

### F7 — Desktop integration

**Requirements**

- F7.1 A system tray icon shows Kelo; its tooltip mirrors the timer (`Kelo · 24:31 · Focus`).
- F7.2 The tray menu offers Start/Pause/Resume, Reset, Mini timer, Show Kelo, and Quit.
- F7.3 Closing the window hides Kelo to the tray and the timer keeps running; quitting is explicit from the tray menu.
- F7.4 `Ctrl+Shift+P` toggles start/pause globally, even when the window is hidden or another app has focus.
- F7.5 Launching a second instance focuses the existing window instead of starting another process.
- F7.6 Quitting flushes pending writes before the process exits.
- F7.7 A mini timer window can be opened from Settings or the tray. It is small, frameless, always-on-top, and remembers its screen position.
- F7.8 The mini timer shows phase, time, active task, and progress; it offers start/pause, reset, open-main, and hide.
- F7.9 The mini timer stays in sync with the main window and tray. Closing the main window leaves the mini timer and the countdown running.
- F7.10 Quit exits the process even when the mini timer is open; pending writes are flushed first.

**Acceptance criteria**

- [ ] Closing the window leaves the process alive, the tray icon visible, and the timer counting.
- [ ] The tray menu can start, pause, reset, open the mini timer, show, and quit without opening the window.
- [ ] `Ctrl+Shift+P` starts and pauses while another application has focus.
- [ ] Tray → Quit exits the process and the latest timer state survives a relaunch.
- [ ] The mini timer stays above other windows, can be dragged, and reopens at its last position.
- [ ] Mini controls update the main window and tray immediately; the countdown keeps running while the main window is hidden.
- [ ] Tray → Quit exits with the mini timer open, and the latest state survives a relaunch.

### F8 — Install and updates

A per-user Windows installer and an opt-in, signed update path.

**Requirements**

- F8.1 The Windows NSIS installer installs Kelo per user without requiring administrator rights.
- F8.2 Release builds produce signed updater artifacts (`.sig`) and an update manifest.
- F8.3 Settings → Updates shows the installed version and checks for updates only when the user asks.
- F8.4 When an update is available, Kelo shows its version and can download, verify, install, and restart.
- F8.5 Every update is verified against the public key embedded in the app; unsigned or tampered artifacts are rejected.
- F8.6 Kelo never checks for updates automatically and sends no telemetry.

**Acceptance criteria**

- [ ] The installer installs and launches Kelo with existing local data intact.
- [ ] Settings → Updates reports “up to date” when the latest release matches the installed version.
- [ ] A newer signed release downloads, installs, and relaunches into the new version.
- [ ] A tampered artifact is rejected and the app stays on the current version.
- [ ] With no network, the check fails gracefully and the timer keeps working.

## 7. Core UX flows

### First run

1. Window opens on the timer, Kelo idle, nothing configured.
2. User clicks Start (or presses Space).
3. Focus phase begins. Kelo works. Digits count down.

### A focus session

1. User optionally adds a task and selects it.
2. Start → focus runs → chime + notification at 0.
3. Stats increment; active task gains one shell; Kelo celebrates.
4. Break is offered. Start break (or skip). After the break, focus is offered again.

### Interruption

- Pause: timer freezes, Kelo half-retracts. Resume continues.
- Abandon (Reset during focus): session discarded, Kelo returns to idle, no stats change.

### Completing a set

- After the 4th focus session: long break offered, shell indicator empties, Kelo does the shell-upgrade gag.

## 8. Data model

Persisted as JSON via `tauri-plugin-store` in the app data directory. `schemaVersion` is stored for future migrations.

```ts
type Task = {
  id: string;            // uuid
  title: string;
  estimate: number;      // 1..12 pomodoros
  completed: number;     // completed pomodoros
  done: boolean;
  createdAt: number;     // epoch ms
};

type SessionRecord = {
  id: string;
  taskId: string | null;
  kind: "focus" | "shortBreak" | "longBreak";
  startedAt: number;
  endedAt: number;
  durationSec: number;
  completed: boolean;    // false = abandoned
};

type Settings = {
  focusMin: number;      // default 25
  shortBreakMin: number; // default 5
  longBreakMin: number;  // default 15
  longBreakEvery: number; // default 4
  autoStartNext: boolean; // default false
  soundEnabled: boolean;  // default true
};

type StoreShape = {
  schemaVersion: 1;
  tasks: Task[];
  sessions: SessionRecord[];
  settings: Settings;
  activeTaskId: string | null;
  timer: TimerState | null; // persisted clock state, restored on launch
};

type TimerState = {
  phase: Phase;
  status: "idle" | "running" | "paused";
  remainingMs: number;
  endAt: number;       // absolute epoch ms while running
  totalMs: number;
  completedInSet: number;
};
```

Stats are derived from `sessions` (no duplicated counters to keep in sync).

## 9. Non-functional requirements

- **Offline by default:** no network calls at runtime except an explicit update check; fonts and assets bundled.
- **Performance:** cold start < 2 s; idle CPU near zero; countdown repaints once per second.
- **Robustness:** store writes are atomic per save; corrupt store falls back to defaults with a warning.
- **Accessibility:** full keyboard operation, visible focus, ink-on-paper contrast, reduced-motion support, live-region phase announcements.
- **i18n-ready:** all copy in a single strings module, keyed. v1 ships English; Indonesian is the first candidate locale.
- **Privacy:** no telemetry, no accounts, no browsing data.

## 10. Architecture

```
src/
  main.ts          # bootstrap + wiring
  timer.ts         # phase state machine (timestamp-based)
  tasks.ts         # task CRUD + active task
  stats.ts         # derive today / week / month / per-task / all-time
  settings.ts      # settings form + defaults
  store.ts         # tauri-plugin-store wrapper (load/save/migrate)
  alerts.ts        # Web Audio chime + notification
  mascot/kelo.ts   # SVG state renderer
  ui/              # small render helpers
  styles.css
src-tauri/         # Tauri shell, plugins, updater config, capabilities
```

State: a single app store object with a tiny pub/sub; views re-render from state. No framework.

## 11. Roadmap

Delivered:

- [x] Dark "night sketch" theme
- [x] Tray icon + mini timer window
- [x] Global shortcut
- [x] Per-task stats and a monthly focus heatmap
- [x] Installer and signed updater

Next:

- [ ] Website blocker during focus
- [ ] Mobile companion with sync
- [ ] Additional sounds / ambient options

## 12. Success criteria for v1

- A new user can complete one full focus→break cycle within 15 seconds of opening the app without reading instructions.
- Every feature above passes its acceptance criteria on Windows.
- The app is pleasant enough to leave open all day: low CPU, no visual fatigue.
