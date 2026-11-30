# Design reference

Exported from the Daycraft design canvas so agents can see the design without canvas access. Layout and behavior come from page **v2 · Current**; the visual style is design system v2 “Clean” from page **v3 · Clean (new direction)** ([ADR-0008](../../adr/0008-visual-direction-clean.md)). This is the visual source of truth; token values live in `@daycraft/design-tokens` (ADR-0001). [daycraft-tailwind-v1.1.css](daycraft-tailwind-v1.1.css) and `design-system-v1.1.png` are frozen exports of the old v1.1 look, kept for history only. Shared by every app in the monorepo.

All screens use the prototype's fixed sample data and clock: **Tue, Nov 17, 2026, 10:40 AM**. Prototype screens were rendered with the bundled runtime in `prototype/vendor/` and checked against the canvas.

The **Onboarding flow**, the **Habits tab**, and the **create sheets and pickers** are the v3 generation, exported at @2x straight from the design canvas at the repo root (`daycraft-design.pen`). They are dark-only for now (light variants pending), and every modal uses the **Liquid Glass** material (iOS 26 style): translucent panel, background blur, 1 px light rim, glass buttons.

## Contents

| Path | What |
|---|---|
| `flows.md` | **Screen guide & flows (v3)**: navigation model, onboarding steps, add menu → create system, time/color drawers, habits and goals flows, interaction rules, and where the phone app differs from the exports |
| `screens/phone/dark/*.png`, `screens/phone/light/*.png` | Every phone screen and sheet, iPhone 390×844 @2x, both themes. Also the content and behavior reference for web modules without a desktop design (decision W5) |
| `screens/phone/dark/habits-375.png` | Habits tab at 375×812 (narrowest supported width; previous generation, no longer what the app builds) |
| `screens/phone/dark/onboarding-*.png`, `screens/phone/dark/toast.png` | v3 Onboarding flow (7 screens, ready state, toast) — dark only |
| `screens/phone/dark/sheet-time-picker.png`, `sheet-color-picker.png` | v3 pickers: start → end time wheels; color drawer with hue/darkness sliders |
| `screens/desktop/today-1440-dark.png`, `today-1440-light.png` | Desktop Plan at 1440 (full page) |
| `screens/desktop/today-768-dark.png` | Tablet 768: icon rail, details panel stacked under the timeline |
| `screens/desktop/today-1920-light.png` | Large desktop 1920: content capped at 1360 |
| `design-system-v2.png` | Design system v2 (Clean): neutrals, accent, activity hues and their capsule tints, Onest type scale, components, what changed from v1.1 |
| `design-system-v1.1.png` | The old v1.1 board (history only) |
| `brand/blocks-and-pen.png` | The current logo: blocks and pen with a rising sun (S2), icon in light and dark, sizes, lockups |
| `brand/sunrise-pen.png` | The previous logo, kept for history |
| `brand/logo-concepts.png`, `brand/logo-system.png` | Earlier logo exploration and the retired Daybreak system (history only) |
| `prototype/*.html` | **Runnable prototype.** Open in a browser (works offline). Click through screens; the logic in each file's `<script>` is the reference implementation of behavior such as the timeline layout and drag/resize |
| `daycraft-tailwind-v1.1.css` | Old v1.1 tokens (history only; current values are in `@daycraft/design-tokens`) |

## Phone screens

`screens/phone/{dark,light}/<name>.png`

| Name | Shows |
|---|---|
| `plan` | Plan tab: date header, week strip, progress ring, habit row, timeline (active block at 10:40, done blocks, free-time hints), tab bar with center + (the app's habit row shows only the habits due that day and counts such as `5/8`; see [flows](flows.md#2--plan-tab--the-daily-timeline)) |
| `habits` | Habits tab (v3): Today one-tap check-ins with hue rings and streaks, weekly rhythm grid, best streak, Habits tab active (the app has no grabber or strip dots, shows a **Consistency** heatmap instead of the grid, opens a detail screen from a row, and lists **Not today**; see [flows](flows.md#4--habits-tab--check-ins-and-history)) |
| `goals` | Goals tab (v3): active goal cards with hue identity, target date, linked-task count, milestone progress bars, next milestone, someday list, Goals tab active (the app has no task counts yet; see [flows](flows.md#5--goals-tab--goal-detail)) |
| `more` | More tab: Inbox, Upcoming, All tasks / Routines, Projects / Focus, Journal / Appearance |
| `inbox` | More → Inbox: capture field, unsorted items with Plan chips |
| `upcoming` | More → Upcoming: next 14 days, due-but-unscheduled tasks |
| `all-tasks` | More → All tasks: Open / Today / Unscheduled / Done filters, task cards, Place chip |
| `routines` | More → Routines: expanded routine with steps and “Add to today” |
| `projects` | More → Projects: list with progress bars |
| `project-list` | Project detail, List view |
| `project-board` | Project detail, Board (kanban) view |
| `journal` | More → Journal: mood, prompt, entry, history |
| `sheet-detail` | Activity detail sheet (tinted hue header, info rows, subtasks, Start focus) |
| `sheet-new-task` | Create task sheet (v3, Liquid Glass): icon picker, When (date, start → end with derived duration), color presets + custom color, subtasks card and notes; confirm check in the header |
| `sheet-edit-task` | Edit task sheet (v3, Liquid Glass): the same sheet filled in — done subtask, notes — with a Delete task danger row and the header check (the app has since moved Delete into a header ⋯ menu) |
| `sheet-new-event` | Create event sheet (v3, Liquid Glass): icon picker, When (date + time range), Where, color presets; confirm check in the header |
| `sheet-new-habit` | Create habit sheet (v3, Liquid Glass): icon picker, check-in type (once a day / count × per day), repeats with streak rule, reminder, color presets; confirm check in the header (the app has a Repeat row and drawer instead of the weekday toggles, a reminder that is off by default and a different icon row; see [flows](flows.md#where-the-habit-sheet-differs-from-its-export)) |
| `sheet-new-goal` | Create goal sheet (v3, Liquid Glass): icon picker, target date, milestones, color presets; confirm check in the header (the app adds Notes after the colors) |
| `sheet-new-routine` | New routine sheet (previous generation) |
| `sheet-time-picker` | Time drawer over Create task (v3, Liquid Glass): start → end wheels in a selection pill; confirm check in the drawer header (the screenshot still shows the since-removed duration chip) |
| `sheet-color-picker` | Color drawer over Create task (v3, Liquid Glass): hue + darkness sliders, presets grid with live icon preview; confirm check in the drawer header |
| `goal-detail` | Goal detail (v3): hero with progress ring, target date and linked-task count, checkable milestones (done / NEXT chip / due), planned tasks with timeline slots, add milestone (the app has no task counts or planned tasks yet; see [flows](flows.md#5--goals-tab--goal-detail)) |
| `sheet-repeat-picker.png` | Repeat drawer over Create task (v3, Liquid Glass): seven day toggles, quick preset chips; confirm check in the drawer header (the screenshot still shows the since-removed summary badge) |
| `focus.png` | v3 Focus: immersive session — ambient ember glow, gradient countdown ring in the task hue, glass task capsule, ambient-sound tiles (None / Rain / Waves / Forest / Cafe, “None” included), −5 / Pause / +5, End session, notifications off |
| `toast` | Onboarding success toast component: check, “Today is set up”, Replay |
| `sheet-month-picker` | Month picker sheet (tap the date title) |
| `focus-setup` | Focus: setup (length chips) — previous generation |
| `focus-running` | Focus: running (ring, −5 / pause / +5, End session) — previous generation |
| `focus-done` | Focus: session complete — previous generation |

## Onboarding flow (v3)

`screens/phone/dark/onboarding-*.png`, exported from `daycraft-design.pen`.

| Name | Shows |
|---|---|
| `onboarding-intro-problem` | Intro 1: a list with no durations — “Your list looks short.” |
| `onboarding-intro-cost` | Intro 2: the list totals 6 hr 30 min but you have 5 hours left today |
| `onboarding-intro-answer` | Intro 3: Daycraft gives each item a time; what doesn't fit moves to tomorrow |
| `onboarding-day-edges` | Step 1: drag Rise and shine / Wind down to set when your day starts and ends |
| `onboarding-habits` | Step 2: pick up to four daily habits (one-tap check-ins) |
| `onboarding-one-thing` | Step 3: name one thing you want to do today (idea chips with lengths) |
| `onboarding-place-it` | Step 4: drag it onto the timeline |
| `onboarding-ready` | Ready state: the first plan, Habits tab active |
| `toast` | Success toast: “Today is set up” with Replay |

## Canvas sources (v3)

Every v3 export above comes from `daycraft-design.pen` at the repo root. Node ids, so designers and agents can jump straight to the layer:

| File | Screen node | Sheet / drawer / content layer |
|---|---|---|
| `habits.png` | `YFaB8` | content `RrmeM` |
| `goals.png` | `Q9gB0k` | content `XLMTz` |
| `goal-detail.png` | `sOJjx` | content `mdKW2` |
| `sheet-new-habit.png` | `Dbey8` | sheet `LktWV` |
| `sheet-new-task.png` | `Z9T9xo` | sheet `u9Fnh` |
| `sheet-new-event.png` | `Pbc0b` | sheet `h29VMi` |
| `sheet-new-goal.png` | `u6gW4` | sheet `IXKC9` |
| `sheet-time-picker.png` | `Z4D59Y` | drawer `XK1jG` (overlay layer `JYcPb`) |
| `sheet-color-picker.png` | `iBT6P` | drawer `Dr0bf` (overlay layer `KRP1n`) |
| `onboarding-intro-problem.png` | `l29Yzd` | — |
| `onboarding-intro-cost.png` | `WVXtH` | — |
| `onboarding-intro-answer.png` | `PCcDg` | — |
| `onboarding-day-edges.png` | `qUnUW` | — |
| `onboarding-habits.png` | `X7L6Rz` | — |
| `onboarding-one-thing.png` | `yDxck` | — |
| `onboarding-place-it.png` | `OgHwc` | — |
| `onboarding-ready.png` | `D4Jop` | content `coNMh` |
| `toast.png` | `D4Jop` | toast `Lraao` |
| `sheet-repeat-picker.png` | `wdEkY` | drawer `F9JJx5` |
| `focus.png` | `C3N7p` | — |
| Add menu (not exported yet) | `C9Fx3` | sheet `kskKi` |

## Prototype files

| File | What |
|---|---|
| `prototype/phone-dark.html` | iPhone app, dark (390×844 frame) |
| `prototype/phone-light.html` | iPhone app, light |
| `prototype/design-system.html` | Design system v2 board |

The prototype is a reference, not production code:
- Do not copy its structure: it is a single-file prototype with inline styles and `dk-*` classes. Implement with this repo's components and tokens.
- Do copy its **behavior and numbers** where the docs point to it (timeline layout, snapping, gap rules, copy).
- `vendor/dc-mini-runtime.js` is a tiny renderer for the canvas file format (template holes, `sc-if`, `sc-for`), included only so the files run offline.

## Updating

When the design canvas changes, re-export the affected screens and prototype files here in the same change as the code or doc update, and keep file names stable so links keep working.

## Desktop screens

| File | Shows |
|---|---|
| `screens/desktop/today-1440-dark.png` | Sidebar (Plan, Habits, Goals, then the More group), header with week strip, habit chips, timeline with the selected (active) block, detail panel, daily progress, up next, inbox |
| `screens/desktop/today-1440-light.png` | Same in light |
| `screens/desktop/today-768-dark.png` | Rail mode (≤ 1100 container) |
| `screens/desktop/today-1920-light.png` | 1920: centered 1360 content |

Desktop prototypes: `prototype/desktop-dark.html` (resize the window to see rail mode at ≤ 1100) and `prototype/desktop-light.html`.
