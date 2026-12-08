# Kelo

> Focus, one shell at a time.

Kelo is a small, warm, offline-first Pomodoro timer for the desktop. Its mascot,
Kelo the hermit crab, lives in a tomato shell and mirrors the timer state.

Built with **Tauri 2 + Vite + vanilla TypeScript**.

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

```bash
npm run tauri build   # installer in src-tauri/target/release/bundle
```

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
├─ index.html
├─ src/
│  ├─ main.ts        # wiring + rendering
│  ├─ timer.ts       # timestamp-based phase state machine
│  ├─ tray.ts        # system tray icon, menu and tooltip
│  ├─ store.ts       # tauri-plugin-store wrapper (localStorage fallback)
│  ├─ stats.ts       # today / 7-day / all-time derivations
│  ├─ alerts.ts      # Web Audio chime + OS notifications
│  ├─ mascot.ts      # Kelo SVG
│  ├─ types.ts
│  └─ styles.css
├─ src-tauri/
│  ├─ src/lib.rs     # Tauri builder + plugins
│  ├─ src/main.rs
│  ├─ Cargo.toml
│  ├─ tauri.conf.json
│  └─ capabilities/default.json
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
| `Esc` | Close settings |

Closing the window hides Kelo to the system tray; the timer keeps running.
Use the tray menu to start, pause, reset, reopen, or quit.

## Notes

- Data lives locally: `kelo.json` in the app data directory (via the store plugin).
- Pending writes are flushed before the window closes, so a quick close still keeps the last state.
- If the store cannot be read, Kelo starts on defaults and says so instead of overwriting the file.
- Only completed focus sessions count toward stats.
- UI copy is English in v1, structured for localization.
