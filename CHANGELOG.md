# Changelog

All notable changes to Kelo are documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project aims to follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.1.1] - 2026-12-09

### Added

- Backup export to a JSON file, copyable backup JSON, and import with a confirmation step.
- Inline task editing for title and pomodoro estimate, preserving the task's history.
- Four chime sounds (Marimba, Bell, Soft, Bright) with independent volume.
- Six generated ambient modes — Off, Rain, Ocean, Wind, Fireplace crackle, and Brown noise — with volume and an in-settings preview. Ambient audio is synthesized locally; no audio files are bundled or downloaded.
- Notification on/off setting with permission status and a test notification.
- `SHA256SUMS.txt` checksums are attached to GitHub releases.

### Changed

- Settings sheet now traps Tab focus, moves focus into the sheet on open, and returns focus on close.
- Settings rerenders preserve focus and no longer rebuild selects/sliders while they are being used.

### Fixed

- Global timer shortcuts no longer fire while Settings is open or when Ctrl, Alt, or Meta is held.
- Persisted/imported data is validated and clamped before use, so malformed entries cannot crash the UI or produce invalid settings.

## [0.1.0] - 2026-12-08

### Added

- First public release: configurable Pomodoro timer, tasks with estimates, honest focus stats, monthly heatmap, per-task totals, system tray, mini timer, global shortcut, light/Night Sketch themes, per-user Windows installer, and signed opt-in updates.

[Unreleased]: https://github.com/Velubby/kelo/compare/v0.1.1...HEAD
[0.1.1]: https://github.com/Velubby/kelo/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/Velubby/kelo/releases/tag/v0.1.0
