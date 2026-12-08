# Contributing

Thanks for considering a contribution to Kelo. Bug fixes and focused features
that preserve Kelo's local-first, no-account, no-telemetry design are welcome.

## Development setup

Requirements:

- Node.js 20+
- Rust stable with the MSVC toolchain
- Tauri prerequisites for Windows (WebView2 and C++ build tools)

```bash
npm install
npm run tauri dev      # desktop app
npm run dev            # browser-only UI at http://localhost:1420
```

## Before opening a pull request

Run the full check:

```bash
npm run check
cargo fmt --check --manifest-path src-tauri/Cargo.toml
cargo clippy --manifest-path src-tauri/Cargo.toml --all-targets -- -D warnings
```

`npm run check` includes version-sync validation, ESLint, Vitest, TypeScript,
and the production Vite build.

For user-visible changes:

- update `CHANGELOG.md` under `[Unreleased]`;
- add or update tests for pure logic (timer, stats, validation, transfer);
- keep UI copy in English for now and preserve the Sketchbook Ink visual system;
- include a screenshot for layout changes when practical.

## Pull requests

- Keep changes focused; avoid unrelated refactors in feature PRs.
- Explain the user problem and the change in the PR description.
- Do not commit signing keys, local data files (`kelo.json`), build output, or
  generated icon sets. See `.gitignore`.
- For larger features, open an issue first to discuss scope.

## Releases

Maintainers bump versions with:

```bash
npm run version:set -- <x.y.z>
cargo check --manifest-path src-tauri/Cargo.toml
```

Tagging `v<x.y.z>` runs the Release workflow, which builds signed updater
artifacts and creates a draft GitHub release from the matching `CHANGELOG.md`
section. Review the draft, confirm `SHA256SUMS.txt` is attached, then publish.
