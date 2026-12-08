# Kelo

> Focus, one shell at a time.

Kelo is a small, warm, offline-first Pomodoro timer for the desktop. Its mascot,
Kelo the hermit crab, lives in a tomato shell and mirrors the timer state.

Built with **Tauri 2 + Vite + vanilla TypeScript**.

## What's inside

- Pomodoro cycle with configurable focus / short break / long break durations and long-break cadence.
- Kelo, a hand-drawn hermit crab whose pose and shell color mirror the timer state.
- Task list with pomodoro estimates; the active task follows the timer.
- Honest stats: today, last 7 days, a monthly focus heatmap, per-task totals, all-time.
- System tray with start/pause, reset, mini timer, show, and quit.
- Always-on-top mini timer window that keeps the countdown visible while the main window is hidden.
- Light paper and **Night Sketch** dark themes, or follow the system.
- Global `Ctrl+Shift+P` shortcut, close-to-tray, and restart-safe timer state.
- Signed in-app updates and a per-user Windows installer.

## Docs

- [PRD.md](./PRD.md) - product requirements, features, acceptance criteria
- [DESIGN.md](./DESIGN.md) - visual system (Sketchbook Ink / Zine Shelf register)
- [PRODUCT.md](./PRODUCT.md) - product truth for the Impeccable design skill

## Run it

Requirements: Node 20+, Rust (stable, MSVC toolchain), and the Tauri prerequisites
(WebView2 on Windows).

```bash
npm install
npm run tauri dev      # desktop app (compiles Rust on first run)
npm run dev           # browser-only UI at http://localhost:1420 (store falls back to localStorage)
```

## Build

Signing keys are required for updater artifacts. The private key lives outside the repo
(for example `~/.tauri/kelo.key`); never commit it.

```powershell
$env:TAURI_SIGNING_PRIVATE_KEY = "$env:USERPROFILE\.tauri\kelo.key"
$env:TAURI_SIGNING_PRIVATE_KEY_PASSWORD = "<key password>"
npm run tauri build
```

The Windows installers land in `src-tauri/target/release/bundle`:

- `nsis/Kelo_<version>_x64-setup.exe` (per-user installer)
- `msi/Kelo_<version>_x64_en-US.msi`
- matching `.sig` files used by the updater

## Releases and updates

Settings → Updates checks only when you ask. Updates are signed and verified against the
public key embedded in `src-tauri/tauri.conf.json`.

Pushing a `v*` tag (or running the `Release` workflow manually) builds the signed Windows
installers and publishes a draft GitHub release with `latest.json`. Review the draft and
publish it; the updater endpoint is
`https://github.com/Velubby/kelo/releases/latest/download/latest.json`.

The workflow needs two repository secrets:

- `TAURI_SIGNING_PRIVATE_KEY` — contents of the private key file
- `TAURI_SIGNING_PRIVATE_KEY_PASSWORD` — its password

GitHub-hosted update checks require the repository (or at least its releases) to be
publicly reachable. For a private repository, host `latest.json` and the installers on a
public static host instead.

## Quality

```bash
npm run check         # lint + tests + production build
npm test              # Vitest suites
npm run lint          # ESLint
npm run format        # Prettier
```

CI (`.github/workflows/ci.yml`) runs the same checks on every push and pull
request, plus `cargo check` for the Tauri crate.

## Project layout

```
├─ .github/workflows/
│  ├─ ci.yml          # lint, test, build, cargo check
│  └─ release.yml     # signed installers + draft GitHub release
├─ index.html
├─ mini.html          # mini timer entry page
├─ public/
│  ├─ tray.png
│  └─ theme-boot.js   # pre-paint theme selection
├─ src/
│  ├─ main.ts         # wiring + rendering
│  ├─ mini.ts         # mini timer UI and commands
│  ├─ mini-contract.ts # mini event names + payload types
│  ├─ timer.ts        # timestamp-based phase state machine
│  ├─ tray.ts         # system tray icon, menu and tooltip
│  ├─ store.ts        # tauri-plugin-store wrapper (localStorage fallback)
│  ├─ stats.ts        # today / 7-day / month heatmap / per-task / all-time
│  ├─ alerts.ts       # Web Audio chime + OS notifications
│  ├─ theme.ts        # Light / Night / System resolution
│  ├─ tokens.css      # shared Light + Night Sketch palette
│  ├─ mini.css        # mini timer layout
│  ├─ mascot.ts       # Kelo SVG
│  ├─ types.ts
│  └─ styles.css
├─ src-tauri/
│  ├─ src/lib.rs      # Tauri builder + plugins
│  ├─ src/main.rs
│  ├─ Cargo.toml
│  ├─ tauri.conf.json
│  └─ capabilities/
│     ├─ default.json # main window permissions
│     └─ mini.json    # mini window permissions
└─ design/
   └─ style-exploration.html
```

The tray icon lives in `public/tray.png`; it is deliberately simpler than the
app icon so it still reads at 16 px.

## Shortcuts

| Key | Action |
|---|---|
| `Space` | Start / pause in the app |
| `Ctrl+Shift+P` | Start / pause globally, even when Kelo is hidden |
| `R` | Reset current phase (abandons a running focus session) |
| `S` | Skip phase |
| `Esc` | Close settings, or hide the mini timer when it has focus |

Closing the main window hides Kelo to the system tray; the timer keeps running.
Use the tray menu to start, pause, reset, open the mini timer, show Kelo, or
quit.

## Mini timer and themes

Open the mini timer from Settings → Desktop or the tray. It is a small
always-on-top card: drag it anywhere, use its controls without opening the main
window, and press × or `Esc` to hide it. Kelo remembers its position.

Settings → Appearance switches between Light, Night (Night Sketch), and System.
Both windows repaint immediately and the choice persists.

## Notes

- Data lives locally: `kelo.json` in the app data directory (via the store plugin).
- Pending writes are flushed before the window closes, so a quick close still keeps the last state.
- If the store cannot be read, Kelo starts on defaults and says so instead of overwriting the file.
- Only completed focus sessions count toward stats.
- The theme choice and mini timer position are stored locally; System follows the OS preference.
- Kelo makes no network calls except a user-initiated update check.
- UI copy is English in v1, structured for localization.
