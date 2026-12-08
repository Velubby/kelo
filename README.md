<p align="center">
  <img src="src/assets/kelo-icon.svg" width="120" alt="Kelo, a hermit crab in a tomato shell" />
</p>

<h1 align="center">Kelo</h1>

<p align="center"><strong>Focus, one shell at a time.</strong></p>

<p align="center">
  <a href="https://github.com/Velubby/kelo/actions/workflows/ci.yml"><img src="https://github.com/Velubby/kelo/actions/workflows/ci.yml/badge.svg" alt="CI" /></a>
  <a href="https://github.com/Velubby/kelo/releases/latest"><img src="https://img.shields.io/github/v/release/Velubby/kelo?style=flat-square" alt="Latest release" /></a>
  <img src="https://img.shields.io/badge/license-MIT-blue?style=flat-square" alt="MIT license" />
  <img src="https://img.shields.io/badge/platform-Windows%2010%2F11-0078D4?style=flat-square" alt="Windows 10 and 11" />
  <img src="https://img.shields.io/badge/built%20with-Tauri%202-24C8DB?style=flat-square&logo=tauri&logoColor=white" alt="Built with Tauri 2" />
</p>

<p align="center">
  <img src="docs/kelo-light.png" width="330" alt="Kelo in the light paper theme" />
  &nbsp;&nbsp;
  <img src="docs/kelo-dark.png" width="330" alt="Kelo in the Night Sketch dark theme" />
</p>

Kelo is a small, warm, offline-first Pomodoro timer for the desktop. Its mascot,
a hermit crab named Kelo, lives in a tomato shell and mirrors the timer: focused,
resting, paused, or done. There is no account, no dashboard, and no telemetry —
just a quiet place to work.

Built with **Tauri 2**, **Vite**, and **vanilla TypeScript**. The Windows installer
is per-user, and updates are signed and checked only when you ask.

> **Status:** v0.1.0, Windows-first. The core timer, tasks, stats, tray, mini
> timer, themes, and signed updater are in place. Website blocking, accounts, and
> cloud sync are not part of v1.

## Features

- **A timer that behaves like one.** Configurable focus, short break, and long
  break durations; a configurable long-break cadence; optional auto-start; and
  timestamp-based accuracy that survives sleep and restarts.
- **A mascot that carries the state.** Seven hand-drawn poses. Kelo's posture and
  shell color tell you where you are without reading the clock.
- **Tasks without a project manager.** Add a task with a pomodoro estimate, mark
  it active, and let completed focus sessions count toward it.
- **Honest stats.** Today, the last seven days, a monthly focus heatmap, per-task
  totals, and all-time. Only completed focus sessions count.
- **Desktop-native.** Tray menu, close-to-tray, global `Ctrl+Shift+P`, an
  always-on-top mini timer, and a countdown in the window title.
- **Two papers.** Light paper and **Night Sketch** dark theme, or follow the
  system.
- **Local by default.** Data lives in one local file. The only network call is a
  manual update check.

<p align="center">
  <img src="docs/kelo-stats.png" width="420" alt="Kelo stats: today, seven-day bars, monthly heatmap, and per-task totals" />
</p>

## Install

### Windows 10/11 (x64)

1. Open [Releases](https://github.com/Velubby/kelo/releases/latest).
2. Download `Kelo_<version>_x64-setup.exe`.
3. Run the installer. It installs for the current user — no administrator prompt —
   to `%LOCALAPPDATA%\Kelo`.

Kelo uses the WebView2 runtime, which is included with Windows 11 and current
Windows 10. Settings, tasks, sessions, and the timer state live in
`%APPDATA%\me.kelo.app\kelo.json`.

> The installer is not Authenticode-signed yet, so Windows SmartScreen may show a
> warning. The source is open; you can build it yourself with the steps below.
> Update packages are minisign-signed and verified before installation.

## Keyboard shortcuts

| Key | Action |
|---|---|
| `Space` | Start / pause in the app |
| `Ctrl+Shift+P` | Start / pause globally, even when Kelo is hidden |
| `R` | Reset the current phase (abandons a running focus session) |
| `S` | Skip the current phase |
| `Esc` | Close settings, or hide the mini timer when it has focus |

Closing the main window hides Kelo to the system tray; the timer keeps running.
The tray menu can start, pause, reset, open the mini timer, show Kelo, or quit.

## Stack

| Layer | Choice |
|---|---|
| Shell | Tauri 2 (Rust) |
| UI | Vite + vanilla TypeScript, no framework |
| Persistence | `tauri-plugin-store` (local JSON), localStorage fallback in browser dev |
| Desktop | Tray, global shortcut, notifications, updater, process, window state, single instance |
| Quality | Vitest, ESLint, Prettier, GitHub Actions |

## Development

Requirements:

- Node.js 20+
- Rust stable with the MSVC toolchain
- [Tauri prerequisites](https://tauri.app/start/prerequisites/) for Windows
  (WebView2 and the C++ build tools)

```bash
npm install
npm run tauri dev      # desktop app (compiles Rust on first run)
npm run dev            # browser-only UI at http://localhost:1420
npm run check          # lint + tests + production build
```

The browser-only mode uses localStorage in place of the Tauri store, so most of
the UI can be developed without rebuilding Rust.

Other useful commands:

```bash
npm test               # Vitest suites
npm run lint           # ESLint
npm run format         # Prettier
```

CI (`.github/workflows/ci.yml`) runs the same checks on every push and pull
request, plus `cargo check` for the Tauri crate.

## Build

Signing keys are required for updater artifacts. Keep the private key outside the
repository (for example, `~/.tauri/kelo.key`) and never commit it.

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = "$env:USERPROFILE\.tauri\kelo.key"
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = "<key password>"
npm run tauri build
```

The Windows installers land in `src-tauri/target/release/bundle`:

- `nsis/Kelo_<version>_x64-setup.exe` — per-user installer
- `msi/Kelo_<version>_x64_en-US.msi`
- matching `.sig` files used by the updater

## Releases and updates

Pushing a `v*` tag (or running the **Release** workflow manually) builds the
Windows installers and signed updater artifacts, then publishes a draft GitHub
release with `latest.json`. Review the draft and publish it. The updater endpoint
is:

```text
https://github.com/Velubby/kelo/releases/latest/download/latest.json
```

The workflow needs two repository secrets:

- `TAURI_SIGNING_PRIVATE_KEY` — the contents of the private key file
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — its password

GitHub-hosted update checks require the repository (or at least its releases) to
be publicly reachable. For a private repository, host `latest.json` and the
installers on a public static host instead.

Settings → Updates checks only when you ask. There is no background polling.
Downloaded packages are verified against the public key embedded in
`src-tauri/tauri.conf.json`.

## Privacy

- No accounts, sign-in, cloud sync, analytics, telemetry, or crash reporting.
- Tasks, sessions, settings, and timer state stay in the local JSON store.
- The app makes no network calls except a user-initiated update check.
- Notifications and the chime are local.
- Only completed focus sessions count toward stats; abandoned sessions are not
  counted as focus time.

## Project layout

```text
├─ .github/workflows/
│  ├─ ci.yml             # lint, test, build, cargo check
│  └─ release.yml        # installers, signed updater artifacts, draft release
├─ docs/                 # README screenshots
├─ design/               # visual explorations (open via the dev server)
├─ public/
│  ├─ theme-boot.js      # pre-paint theme selection
│  └─ tray.png           # tray icon
├─ src/
│  ├─ main.ts            # main window wiring and rendering
│  ├─ mini.ts            # mini timer UI
│  ├─ timer.ts           # timestamp-based phase state machine
│  ├─ stats.ts           # today / 7-day / heatmap / per-task / all-time
│  ├─ store.ts           # Tauri store wrapper (localStorage fallback)
│  ├─ tray.ts            # tray icon, menu, and tooltip
│  ├─ alerts.ts          # Web Audio chime + OS notifications
│  ├─ theme.ts           # Light / Night / System resolution
│  ├─ tokens.css         # shared Light + Night Sketch palette
│  ├─ mascot.ts          # Kelo SVG
│  └─ styles.css
├─ src-tauri/
│  ├─ src/lib.rs         # Tauri builder + plugins
│  ├─ capabilities/      # main and mini window permissions
│  ├─ icons/             # app icons
│  └─ tauri.conf.json
└─ index.html / mini.html
```

The tray icon lives in `public/tray.png`; it is deliberately simpler than the app
icon so it still reads at 16 px.

## Docs

- [PRD.md](./PRD.md) — product requirements, features, acceptance criteria
- [DESIGN.md](./DESIGN.md) — visual system (Sketchbook Ink / Zine Shelf register)
- [PRODUCT.md](./PRODUCT.md) — product brief: audience, principles, constraints
- `design/style-exploration.html` and `design/mascot-states.html` — early visual
  explorations; run `npm run dev` and open them in the browser

## Contributing

Bug reports and focused pull requests are welcome. Run `npm run check` before
opening a pull request. For larger changes, open an issue first so the scope can
be discussed.

## License

[MIT](./LICENSE) © 2026 Velubby
