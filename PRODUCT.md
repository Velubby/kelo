# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

> Kelo ships as a native desktop app through Tauri's webview; the interface is a web surface.

## Stack

Tauri 2 + Vite + vanilla TypeScript. Persistence via `tauri-plugin-store`; alerts via `tauri-plugin-notification` + Web Audio.

## Users

Primary: knowledge workers and students with wandering attention (the ADHD-friendly audience), who want structured focus with as little friction as possible. Secondary: Pomodoro-technique purists who want honest, configurable timing; and desk-dwellers who want a small, pleasant companion window open all day.

## Product Purpose

Kelo is a small, warm, offline-first Pomodoro desktop app. It follows the Pomodoro Technique with configurable durations, attaches sessions to a lightweight task list, shows honest progress (today, last 7 days, a monthly heatmap, per-task totals, all-time), and communicates timer state through a hand-drawn hermit-crab mascot. Success: a new user completes one full focus→break cycle within 15 seconds of opening the app, and the app is pleasant enough to leave open all day.

## Positioning

A desktop-native, account-free focus companion whose mascot makes timer state legible as a feeling, on a hand-made sketchbook surface rather than another dashboard or a browser tab.

## Operating Context

Daily desktop use (Windows first, cross-platform by nature), alongside real work. The main window is glanced at rather than stared at, with an optional always-on-top mini timer for the corner of the screen. Fully local and offline by default: no accounts, sync, or telemetry; the only network call is a user-initiated update check. Detailed requirements live in [PRD.md](./PRD.md).

## Capabilities and Constraints

v1 + Tier 3 desktop: configurable focus / short break / long break durations (defaults 25/5/15, long break every 4), start / pause / reset (abandon) / skip, Space shortcut, global `Ctrl+Shift+P`, window-title countdown, tray icon with menu and tooltip, close-to-tray, an always-on-top mini timer window, and Light / Night Sketch / System themes; seven mascot states; task list with pomodoro estimates; today / 7-day / monthly heatmap / per-task / all-time stats; chime + OS notification; settings; a signed per-user Windows installer and opt-in, signed in-app updates. Constraints: timestamp-based timer accuracy, reduced-motion support, i18n-ready copy (English v1), fully local except an explicit update check. Non-goals: website blocking, mobile, accounts/sync, ambient sounds, integrations, custom palettes.

## Brand Commitments

- Name: **Kelo** (from *kelomang*, Indonesian for hermit crab).
- Mascot: Kelo, a hermit crab living in a tomato shell.
- Tagline: *Focus, one shell at a time.*
- Voice: warm, patient, curious, a little goofy; short, gentle, never nagging.
- Visual identity pinned by the user to **Sketchbook Ink**: light paper for day and **Night Sketch** for dark, both in the Zine Shelf register (recorded in DESIGN.md).

## Evidence on Hand

No external evidence exists yet: no customers, testimonials, benchmarks, or pricing. Do not fabricate them. Public reference apps studied: Otto, Pomofocus, Forest, Session, Flow; method: the Pomodoro Technique by Francesco Cirillo.

## Product Principles

1. One click to focus; no onboarding wall, no sign-in.
2. The mascot is the state, not decoration.
3. Calm surface, expressive details.
4. Honest numbers: only completed focus sessions count.
5. Local-first: data never leaves the machine.

## Accessibility & Inclusion

Full keyboard operation with visible focus, reduced-motion support, live-region phase announcements, and ADHD-friendly low-friction flows. Ink-on-paper contrast is maintained for all text in both Light and Night Sketch.
