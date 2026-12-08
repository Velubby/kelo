# DESIGN — Kelo

> Visual system for Kelo, the mindful Pomodoro desktop app.
> Companion doc: [PRD.md](./PRD.md). This file owns durable visual decisions.

---

## 1. Brand

- **Name:** Kelo (from *kelomang*, Indonesian for hermit crab)
- **Mascot:** Kelo, a hermit crab whose shell is a tomato
- **Tagline:** *Focus, one shell at a time.*
- **Personality:** warm, patient, curious, a little goofy. A small friend, never a coach.
- **Voice:** short, gentle, never nagging. Speaks in the first person only occasionally ("I'll keep watch."). No exclamation-mark hype.

### Brand story (one paragraph)

Kelo carries its home on its back. That is the whole philosophy: focus is portable, rest is going inward, and growth is just finding a slightly bigger shell. The app should feel like a page from a naturalist's sketchbook kept on a desk: ink, paper, a small creature doing its best.

## 2. Visual world: Sketchbook Ink

**Concept:** a working desk notebook where a hand-drawn crab keeps you company. The interface is paper; the mascot is ink and one living color.

**Chosen register:** *Zine Shelf* (variant C of the style exploration) — the committed, loud volume of the notebook: heavy ink frames, oversized numerals on a tomato wash, big rotated stamps.

**Surface mode:** Operate (a tool used daily). Restraint rules the layout; expression lives in Kelo, type, and tiny hand-made details.

### Principles

1. **Calm surface, expressive details.** The UI is quiet; personality leaks through the mascot, numerals, and microcopy.
2. **Ink, not chrome.** No gradients, glass, glow, or bevels. Lines are strokes, surfaces are paper.
3. **The shell is the only living color.** Phase color lives on Kelo's shell, the cycle indicator, and thin status marks, nowhere else.
4. **Imperfect on purpose, ordered by rhythm.** Wobbly borders and rotated stamps sit on a strict spacing grid.
5. **One notebook page.** All states belong to the same paper world; nothing floats outside it.

## 3. Color

Two palettes: **Light paper** (default) and **Night Sketch** (dark). The mini timer shares them. Color strategy: **Restrained** (tinted neutrals + one accent role at a time).

| Token | Hex | Role |
|---|---|---|
| `--paper` | `#F7F2E8` | App ground |
| `--paper-raised` | `#FFFDF7` | Cards, inputs, sheets |
| `--paper-sunk` | `#EFE8DA` | Pressed states, wells |
| `--ink` | `#221D16` | Primary text, strokes |
| `--ink-soft` | `#5C5446` | Secondary text |
| `--ink-faint` | `#8F8574` | Disabled, captions |
| `--line` | `#D9CFBE` | Hairlines, dividers |
| `--tomato` | `#D9483B` | Focus phase (shell), primary accent |
| `--tomato-deep` | `#A93328` | Pressed focus, stamp text |
| `--tomato-tint` | `#F6E1DC` | Focus wash |
| `--heat-1` | `#F6E1DC` | Heatmap: 1–29 focused min |
| `--heat-2` | `#EFC2B9` | Heatmap: 30–59 focused min |
| `--heat-3` | `#E39A8D` | Heatmap: 60–89 focused min |
| `--heat-4` | `#D66A5B` | Heatmap: 90+ focused min |
| `--sea` | `#2E7D6A` | Break phase (shell), break accent |
| `--sea-tint` | `#DFEDE6` | Break wash |
| `--gold` | `#C99A3C` | Completion/celebration |
| `--gold-tint` | `#F4E9D3` | Celebration wash |

**Night Sketch** is the same desk after dark: ink-washed paper, warm off-white strokes, the same accent roles. It is a second palette, not an inverted filter.

| Token | Hex | Role |
|---|---|---|
| `--paper` | `#211C18` | App ground |
| `--paper-raised` | `#2B241E` | Cards, inputs, sheets |
| `--paper-sunk` | `#191512` | Pressed states, wells |
| `--ink` | `#F1E7D8` | Primary text, strokes |
| `--ink-soft` | `#C8BCAA` | Secondary text |
| `--ink-faint` | `#9A8D7C` | Disabled, captions |
| `--line` | `#4B4137` | Hairlines, dividers |
| `--tomato` | `#EF6F5F` | Focus phase (shell), primary accent |
| `--tomato-deep` | `#F08A7C` | Pressed focus, stamp text |
| `--tomato-tint` | `#3B2420` | Focus wash |
| `--heat-1` | `#3B2420` | Heatmap: 1–29 focused min |
| `--heat-2` | `#562D26` | Heatmap: 30–59 focused min |
| `--heat-3` | `#7A3A30` | Heatmap: 60–89 focused min |
| `--heat-4` | `#A34B3E` | Heatmap: 90+ focused min |
| `--sea` | `#74C7AD` | Break phase (shell), break accent |
| `--sea-tint` | `#20362F` | Break wash |
| `--gold` | `#E3B662` | Completion/celebration |
| `--gold-tint` | `#3A2F1B` | Celebration wash |

**Rules**

- Text is always `--ink` or `--ink-soft`. Never set body copy in `--tomato`/`--sea`/`--gold` (they fail AA at small sizes on paper).
- Accent colors are for: shell tint, phase label (≥ 18 px bold), cycle shells, chart bars, and status dots.
- Fills are flat. Tints are flat washes (no alpha gradients). The heatmap uses four discrete steps, never a continuous blend.
- Phase transition: shell color cross-fades over 240 ms; the rest of the UI does not flood with color.
- The countdown sits on a flat `--tomato-tint` marker wash (rotated −1°) in the Zine register; it is the one large colored field on the page.

## 4. Typography

Fonts are bundled locally (SIL OFL, via Fontsource or the font files in `src/assets/fonts`).

| Role | Family | Usage |
|---|---|---|
| UI | **Karla** | Everything operational: labels, buttons, tasks, settings |
| Display | **Fredoka** | Countdown digits, big numbers, the wordmark |
| Annotation | **Caveat** | Sparse hand-written notes: phase name under timer, tiny captions |

### Scale

| Token | Size / line | Face | Use |
|---|---|---|---|
| `display-xl` | 96 / 0.95 | Fredoka 600 | Countdown digits |
| `display-l` | 48 / 1 | Fredoka 600 | All-time number |
| `h1` | 24 / 1.2 | Karla 700 | Screen titles |
| `h2` | 18 / 1.3 | Karla 700 | Section headings |
| `body` | 15 / 1.5 | Karla 400 | Default |
| `small` | 13 / 1.45 | Karla 400 | Secondary |
| `caption` | 11 / 1.4 | Karla 700, uppercase, tracking 0.08em | Stamp labels |
| `note` | 18 / 1.2 | Caveat 400 | Hand-written annotations |

**Rules**

- Timer digits use tabular figures (`font-variant-numeric: tabular-nums`) so the countdown doesn't dance.
- Max two weights per face; no faux bold.
- No serif faces in this world.

## 5. Space, layout, grid

- Base unit **4 px**, rhythm in **8 px** multiples.
- Window: default **420 × 700**, min **380 × 600**, content max-width **520**.
- One column. Vertical stack, generous margins (24 px side padding).
- Sections separated by a dashed hairline, not cards.

```
┌────────────────────────────────────┐
│  Kelo · Focus              ⚙       │  ← header: wordmark + settings
│                                    │
│   ( Focus )  Short  Long           │  ← phase tabs, active underlined
│                                    │
│            25:00                   │  ← display-xl digits
│            fokus                   │  ← Caveat annotation
│         ○ ○ ○ ●                    │  ← cycle shells
│                                    │
│         ┌──────────┐               │
│         │   KELO   │               │  ← mascot stage (~180 px tall)
│         └──────────┘               │
│                                    │
│   [ Start ]        ↺       ⏭       │  ← stamp button + icon buttons
│                                    │
│  ┌─ active task ─────────────────┐  │
│  │ ▸ Write the PRD      ●●○     │  │
│  └───────────────────────────────┘  │
│  ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─ ─   │
│  Tasks                      +      │
│  □ Write PRD            ○○  ✕      │
│  □ Sketch Kelo          ●   ✕      │
│                                    │
│  Today  ●● 2 shells · 50 min        │
│  This week  ▁▂▃▅▂▇█                 │
│  ┌ 127 shells all time ┐            │  ← rotated stamp
└────────────────────────────────────┘
```

- Settings opens as a paper sheet over the timer (full-height panel, ink border, slide-up 240 ms).
- Scroll only if content overflows; the timer stays pinned at top.

## 6. Shape & texture

- **Hand-drawn border recipe** (CSS): `border: 2px solid var(--ink)` on primary frames and `1.5px` on controls + irregular radius, e.g.
  `border-radius: 14px 11px 16px 10px / 10px 15px 9px 14px` + `transform: rotate(-0.3deg)`.
- **No block shadows.** Depth is declared once with a border; pressed controls move 1 px and change fill. No `box-shadow` on controls or stamps.
- **Dashed hairline:** `1px dashed var(--line)` for section dividers.
- **Stamp labels:** uppercase caption text in a wobbly box, rotated -3°, used for all-time stats and "today". They are large enough to read as print ephemera, not as a badge.
- **Paper surface:** flat `--paper`; no noise filters. Texture comes only from the dot grid and the ink strokes.
- **No dot grid on the notebook page.** The Zine register keeps the paper flat; energy comes from line weight and scale, not texture.
- No rounded-pill everything: radii vary by element and never look machine-perfect.

## 7. Kelo mascot specification

### Construction

- Stage viewBox `240 × 200`, rendered at ~180 px wide.
- Parts (back to front): shell → legs → body → eyestalks → eyes → claws → accessories.
- Stroke: `--ink`, 2.5 px, round caps and joins. Fill: `--paper` for the body; shell filled with phase color + ink outline and spiral.
- Shell = tomato: round body, spiral line, tiny stem/leaf on top. It is a *home*, not a fruit bowl prop.

### State map

| State | Pose | Face | Motion / accessory |
|---|---|---|---|
| `idle` | Peeking from shell, claws resting | Curious, wide eyes | Antennae sway 3.2 s loop; blink every ~4 s |
| `focus` | Fully out, hunched over | Determined, focused brows | Big claw scribbles a tiny loop (1 s); shell bobs 2 s; sweat drop after 20 s |
| `paused` | Half-retracted | One eye out, sleepy | Frozen pose; slow blink only; "…" bubble |
| `shortBreak` | Tucked in, shell on its side | Relaxed, eyes closed | Shell breathing scale 1 → 1.02 (4 s); floating "z z z" |
| `longBreak` | Reclining beside the shell, shell upright behind like a beanbag | Blissful, eyes closed | Small sun overhead with slowly turning rays; leaf attached to the shell stem; body at rest |
| `complete` | Claws up | Joyful open mouth | Bounce 0.6 s; 3 sparkles pop |
| `shellUpgrade` | Old shell pops off, bigger shell drops in | Surprised → delighted | Plays once after the 4th focus; 1.2 s gag |

### Hand-drawn "boil"

- Two variants of every static group (`A`/`B`) with ~0.75 px offset.
- Cross-swap every 400 ms using `steps(1)`.
- Disabled under `prefers-reduced-motion`.

### Do / don't

- Do keep Kelo small, soft, and slightly imperfect.
- Don't anthropomorphize with clothing or speech bubbles full of text.
- Don't recolor Kelo's body; only the shell carries phase color.

## 8. Motion

| Token | Value | Use |
|---|---|---|
| `--dur-press` | 120 ms | Button press |
| `--dur-state` | 240 ms | Phase change, sheet open, shell tint |
| `--dur-boil` | 400 ms | Hand-drawn line swap |
| `--dur-breathe` | 4 s | Ambient mascot loops |
| `--ease-paper` | `cubic-bezier(0.2, 0.8, 0.2, 1)` | Default easing |

- Phase changes use a "stamp" feel: opacity 0 → 1 with scale 0.96 → 1 over 240 ms.
- The countdown's colon blinks with a hard step (50 % duty, 1 s), not a fade.
- No parallax, no hover glow, no springy overshoot.
- `prefers-reduced-motion`: ambient loops stop; transitions become opacity-only ≤ 120 ms.

## 9. Components

### Phase tabs
Text-only segmented control (`Focus`, `Short break`, `Long break`). Active = `--ink` + hand-drawn squiggle underline (inline SVG, 2 px stroke). Inactive = `--ink-faint`. No pills, no background fills.

### Timer display
`display-xl` digits in `--ink` on a `--tomato-tint` wash block (rotated −1°), `tabular-nums`. Below: phase name in Caveat, colored by phase (`--tomato` / `--sea`). Cycle indicator: four 14 px shell glyphs; filled = completed focus in the set, outline = remaining.

**Progress trail:** a 180 px wobbly line between the phase note and the shell row. Dashed `--line` track, solid phase-colored fill advancing left→right as the session elapses (SVG `pathLength=100`, `stroke-dashoffset` driven by a `--progress` custom property). It is the session's remaining-time cue, not a loading spinner.

### Buttons
- **Primary (Start/Pause):** paper-raised fill, 2 px ink border, wobbly radius, Karla 700 15 px, padding 10×20. Pressed: translateY(1px) with `--paper-sunk` fill. No shadow.
- **Secondary icon (Reset/Skip):** 36×36 square, ink stroke icon, wobbly radius, no shadow. Pressed: paper-sunk fill.
- Focus ring: `2px dashed var(--ink)` offset 2 px.

### Task row
Hand-drawn square checkbox (18 px), title (Karla 15), shell estimate at right (`●` filled = done, `○` = remaining, cap 8 then `+n`), trash icon on hover/focus. Done: title struck through, `--ink-faint`. Active task: 2 px tomato left rule + `▸` marker.

### Active task chip
Dashed border tag above the list: `▸ <title> · <done>/<estimate>`; click cycles to the next unfinished task; long-press/right-click clears.

### Stats strip
Seven tiny columns: day initial (caption), bar height ∝ focused minutes, tomato dot for today. All-time: rotated stamp `N shells all time` in `--tomato-deep` on `--gold-tint`.

Below it, two stacked blocks separated by a dashed rule:

- **Focus heatmap:** a Monday-first calendar card. Month name in Caveat between two 32 px ‹ › steppers; next is disabled on the current month. The grid uses 22 px wobbly cells with the day number centered. Empty days are outline cells; completed days use four flat `--heat-*` steps (1–29 / 30–59 / 60–89 / 90+ focused minutes), today gets an ink outline, and future days sit at 40% opacity. The footer pairs the month total (`N shells · Xh Ym`) with a Less → More swatch legend.
- **By task:** an all-time dotted-leader list sorted by focused minutes, then sessions, then title. Each row is `title · N shells · duration`; titles truncate with ellipsis. Sessions without a task appear as "No task" and deleted tasks collapse into "Removed task" so time never silently disappears.

### Settings sheet
Full-height paper sheet with ink border on the left edge. Sections: *Timer*, *Behavior*, *Appearance*, *Desktop*, *Data*, *Updates*. Steppers (`− 25 +`) with hand-drawn buttons; toggles as drawn checkboxes; update actions reuse the ink-bordered data button. Footer: "Reset to defaults" in Caveat underlined.

### Mini timer
A 260 × 112 frameless, transparent, always-on-top card. It is the same paper note as the main window, not a widget skin: ink border, wobbly radius, phase-colored wash behind the digits.

- Header: phase label (Karla 700) + truncated active task; × hides the card.
- Middle: 32 px Fredoka digits + three 30 px icon buttons (32 px primary).
- Footer: the same wobbly progress trail as the main timer, 6 px tall.
- Dragging anywhere on the paper moves the window; the position is remembered and clamped to the nearest monitor. Default position is the top-right corner with a 24 px inset.
- The card follows the main window's theme (Light or Night Sketch) and its timer state; it never owns the timer.
- Under reduced motion, the trail updates without interpolation and no ambient animation runs.

### Toast
Small paper note, rotated 1°, bottom-center, ink border, 3 s lifetime. Used for denied notifications and task undo.

## 10. Iconography

Hand-drawn 24 × 24 inline SVGs, stroke 1.5, round caps: gear, plus, check, trash, play, pause, reset (circular arrow), skip, close. Slight wobble, no filled icons. Icons inherit `--ink`.

## 11. Accessibility

- Contrast: `--ink` on `--paper` ≈ 13:1 (≈ 12:1 in Night Sketch); `--ink-soft` ≈ 6:1; accents only at ≥ 18 px bold or as non-text indicators. The Night Sketch palette keeps the same contrast targets on its warm dark ground.
- All interactive elements reachable by Tab; visible dashed focus ring.
- Keyboard map: `Space` start/pause · `R` reset · `S` skip · `Esc` closes settings (or hides the mini timer when it has focus).
- Live region (`aria-live="polite"`) announces phase changes ("Break time. 5 minutes.").
- The month heatmap is a single `role="img"` with an accessible month summary; individual day cells are visual, with `title` details for pointer users. The month label is `aria-live="polite"`, and the 32 px month steppers restore focus after re-render.
- Mascot `aria-hidden`; meaning is always duplicated in text.
- Minimum target 32 × 32 px in the main window; the mini card uses a compact 24–32 px scale to fit its 260 × 112 footprint.
- Reduced motion honored globally.
- Browser surfaces are themed from the palette, never left at defaults: text selection (`--tomato-tint`), caret (`--tomato`), scrollbar (paper track, ink thumb), and the dashed focus ring.
- Timer digits are text, not canvas, so screen readers can read remaining time on demand (aria-live off for the per-second tick; announce at phase change and at 1 minute remaining).

## 12. Microcopy

| Context | Copy |
|---|---|
| Idle | *Ready when you are.* |
| Focus running | *Head down. I'll keep watch.* |
| Paused | *Taking a breath?* |
| Short break | *Stretch. Drink some water.* |
| Long break | *Go outside for a bit.* |
| Complete | *One more shell in the bag.* |
| 4th complete | *New shell, who dis?* (upgrade gag) |
| Empty tasks | *Nothing on the list. Add one small thing.* |
| Add placeholder | *What are you working on?* |
| Stats footer | *Every shell is a finished focus.* |

Tone rules: sentence case, no emoji in UI, no shaming ("You haven't focused yet" is banned), max one pun per screen.

## 13. Anti-patterns (never)

- Gradients, glassmorphism, neon glow, drop shadows with blur on content.
- Corporate blue or purple SaaS palettes.
- Perfect geometric borders without the hand-made wobble.
- Mascot as decoration: every pose must map to a real state.
- Confetti storms or gamified badges.
- Modal interstitials or onboarding carousels.
- Hiding the timer behind the task list; the timer is always hero.

## 14. Decision log

| # | Decision | Why |
|---|---|---|
| D1 | App named after the mascot (Kelo) | Mascot-first identity, like Otto; memorable and ownable |
| D2 | Hermit crab in a tomato shell | Combines the Pomodoro symbol (tomato) with a creature whose nature maps to focus/rest/growth |
| D3 | Sketchbook Ink style, light paper | Warm, personal, distinct from generic minimal timers; hand-drawn mascot gets a coherent home |
| D4 | Light paper is the v1 palette | Warm, personal, distinct from generic minimal timers; Night Sketch arrives later as a second palette (D15) |
| D5 | Cycle dots are shells | The mascot's logic bleeds into the interface |
| D6 | Shell color encodes phase | State legibility without flooding the UI with color |
| D7 | English UI in v1, i18n-ready | Universal default; Indonesian is the first candidate locale |
| D8 | No framework (vanilla TS) | Small app, few views; keeps startup fast and code legible |
| D9 | Zine Shelf register (variant C) chosen from the style exploration | The user picked the boldest volume; the app commits to heavy ink frames, oversized numerals on a tomato wash, and big stamps |
| D10 | Long-break pose redrawn as its own composition | The first transform-based version read as a squashed crab with a floating leaf; the dedicated sunbathing scene matches the description and the state |
| D11 | Progress trail under the timer | Gives the running session a felt sense of progress without adding a ring or a chart; phase-colored so it doubles as state |
| D12 | Timer state persisted across restarts | Closing the window should not throw away a running pomodoro; the absolute end time keeps the countdown honest while the app is closed |
| D13 | Dedicated simplified tray icon | The full crab illustration turns to mud at 16 px; a standalone tomato shell with a thicker spiral still reads in the notification area |
| D14 | Close hides to tray, quit is explicit | The timer is meant to run all day; the window is a view, not the app. Pending writes flush on hide and on quit |
| D15 | Night Sketch is a real second palette, not an inverted filter | Warm ink-washed paper (`#211C18`), off-white strokes, same accent roles; the desk stays hand-made after dark |
| D16 | Mini timer is a separate always-on-top window | A 260 × 112 frameless card keeps the countdown glanceable while the main window is hidden; it follows the main theme, never owns the timer, and remembers its position |
