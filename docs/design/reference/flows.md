# Screen flows — v3

How the v3 screens (`daycraft-design.pen`, dark-only) connect: navigation model, every
flow step by step, and the interaction rules baked into them. File names refer to
`screens/phone/dark/`; see [README.md](README.md) for the full index and canvas node
ids. Visual language (tokens, hues, type, Liquid Glass spec) lives in
[design-system.md](../design-system.md).

- **Sample data**: Tue, Nov 17, 2026. All v3 exports are dark; light variants pending.
- **Status**: Onboarding, Habits, Goals, Goal detail, Focus, Add menu and the create
  system are designed. Routine and Capture create screens reuse the same spine and
  are pending.

## Navigation model

```
Tab bar: Plan · Habits · Goals · More      FAB (center-right) = Add menu
Tab screens are pushes; detail screens keep the tab bar.
Creation is always a Liquid Glass sheet/drawer stacked over the current screen:
sheet → drawer is allowed (drawer dims the sheet behind it).
```

Glass recipe for every modal: translucent dark fill (~70%) + background blur +
1 px light rim + glass buttons (CTAs are accent-tinted glass).

## 1 · Onboarding (first launch)

Linear, one decision per screen, `Continue` advances. Skip is top-right on all but
the first. After `Place it` the user lands in the app with their first plan built.

```
Intro · Problem → Intro · Cost → Intro · Answer → Day edges → Habits
                → One thing → Place it → Ready · Plan (+ toast)
```

| Step | File | What the user does |
|---|---|---|
| Intro 1 | [onboarding-intro-problem.png](screens/phone/dark/onboarding-intro-problem.png) | Sees the problem: a plain checklist ("Your list looks short.") has no durations |
| Intro 2 | [onboarding-intro-cost.png](screens/phone/dark/onboarding-intro-cost.png) | Sees the cost: the list totals **6 hr 30 min** but only **5 hr** of today is left — a "5 hr left today" pill and a line at the cutoff |
| Intro 3 | [onboarding-intro-answer.png](screens/phone/dark/onboarding-intro-answer.png) | Sees the promise: each item gets a time on a spine; what doesn't fit moves to tomorrow. CTA **Set up today** |
| Step 1 | [onboarding-day-edges.png](screens/phone/dark/onboarding-day-edges.png) | Drags **Rise and shine** / **Wind down** (or −/+) to set day edges; live "16 hr to plan" hint |
| Step 2 | [onboarding-habits.png](screens/phone/dark/onboarding-habits.png) | Picks up to **4** daily habits from tiles + list (one-tap check rings) |
| Step 3 | [onboarding-one-thing.png](screens/phone/dark/onboarding-one-thing.png) | Names **one thing** for today in a capture pill; idea chips carry lengths ("Groceries · 45 min") |
| Step 4 | [onboarding-place-it.png](screens/phone/dark/onboarding-place-it.png) | Drags the block onto the timeline; drag body to move, bottom grip to resize; now line + free hint |
| Ready | [onboarding-ready.png](screens/phone/dark/onboarding-ready.png) | Lands on Plan with their day built; toast **"Today is set up" · Replay** ([toast.png](screens/phone/dark/toast.png)) |

Rules: onboarding never asks for account or notifications; every step produces
real app state (day edges, habits, one task) so skipping later still works.

## 2 · Plan tab — the daily timeline

Entry: first tab. File: `screens/phone/dark/plan.png` (v2 prototype render; v3 canvas equivalent is the base of every create screen).

- **Date header**: date button (opens month picker), progress ring (today's %),
  subtitle (`Tuesday · Today · 6 of 19 done`), **week strip** (tap a day to switch;
  dots = activity, selected day = accent pill).
- **Habit strip**: today's habits as one-tap chips above the timeline — tap = check
  in (count habits show `5/8` and fill at target).
  **Where the phone app differs from [plan.png](screens/phone/dark/plan.png):** the
  strip follows Plan's date and holds only the habits due on it, plus habits deleted
  since, dimmed and read-only, on dates they existed and were due. **+ Habit** stays
  when nothing is due. A once-a-day tap checks in or out; a count tap adds one and does
  nothing once full. A count circle shows `5/8` in place of its icon until the day is
  full (the export has no count habit). A pending circle's dashed edge is the habit's
  color at full strength, mixed toward the text color until it reads, not the export's
  fainter edge. A future date toasts instead of checking in. Like the rest of Plan's
  panel, it has no grabber.
- **Timeline**: blocks on hour lines, now line, free-gap chips ("1h 15m free before
  Journal and reflect" with **Add task**), tap an empty hour to plan.
- **Tab bar** + FAB.

## 3 · Add menu → creation system (Liquid Glass)

```
FAB → Add menu sheet ── tile ──→ Create task / Create event / Create habit /
                                   Create goal sheet → header check → item on Plan
        └─ Time row  → Time drawer  → check in the drawer header
        └─ "+" swatch → Color drawer → check in the drawer header
        └─ From Inbox card → plan an inbox thought (Task flow pre-filled)
```

**Add menu** (`C9Fx3`, sheet `kskKi` — not yet exported): header states context
("Add to your day · next free 11:30 AM"), a **From Inbox** suggestion card, and six
tiles: **Task** (block time), **Event** (already set), **Habit** (one tap),
**Routine** (step by step), **Goal** (aim further), **Capture** (park a thought).

**Shared create-sheet spine** — every sheet is: grabber → header (× in a glass
circle · centred `New {type}` · filled accent check — the confirm; there is no
bottom CTA) → **identity row** (hue tile + name, a live preview) → **ICON** row
(type-flavored set + dashed More) → type-specific cards → **COLOR** (9 presets +
dashed "+"). Tasks and events carry a **Repeat** row in WHEN (default Never);
in the export, habits carry their schedule as weekday toggles (the app gives them a
Repeat row too) — flavors of the same
"when does this come back?" question. Tasks end with **SUBTASKS** (a card of
subtask rows — open ring or filled check tile, hairlines between, an "Add
subtask" row) and a **NOTES** field after COLOR. Editing an existing activity
reuses the same sheet filled in ([sheet-edit-task.png](screens/phone/dark/sheet-edit-task.png))
with a **⋯** menu in the header (**Duplicate**, **Delete task**) in place of the Delete task row the export shows; the check appears once something has changed.

| Sheet | File | Type-specific cards |
|---|---|---|
| Create task | [sheet-new-task.png](screens/phone/dark/sheet-new-task.png) | **WHEN**: Date + Time (`11:30 AM → 12:30 PM · 1 hr`, defaults to the next free slot) + **Repeat** (summary + day toggles drawer — completing a repeating task schedules its next occurrence). Duration is *derived from the end time* — there are no duration presets anymore |
| Create event | [sheet-new-event.png](screens/phone/dark/sheet-new-event.png) | **WHEN**: Date + fixed time range + **Repeat** (e.g. `Weekly · Tue` — the event recurs on schedule). **WHERE**: location or link (Google Meet) |
| Create habit | [sheet-new-habit.png](screens/phone/dark/sheet-new-habit.png) | **CHECK-IN TYPE**: `Once a day` or `Count` → **times per day** stepper ("each tap adds one · the day completes at 8"). **REPEATS**: weekday toggles + streak rule ("streak counts every scheduled day done in a row"). **REMINDER**. The app differs, see [below](#where-the-habit-sheet-differs-from-its-export) |
| Create goal | [sheet-new-goal.png](screens/phone/dark/sheet-new-goal.png) | **TARGET DATE** ("By" and "None" until a day is picked; the date drawer can clear it). **MILESTONES**: typed inline, round marks, then an add row. **NOTES** after COLOR, which the export leaves out. Unlike the export, the app draws a × on each milestone, rings the chosen color in its own hue and has no grabber. Editing reuses the sheet, with a **⋯** menu (**Delete goal**) |

**Time drawer** ([sheet-time-picker.png](screens/phone/dark/sheet-time-picker.png)):
opened from the Time row. Dual start → end wheels (hour / minute / AM-PM) with the
selected row in a full-width pill and edge fades; the header has no duration badge
(the screenshot predates its removal); the check in the header commits. The sheet's Time row then reads
`start → end · duration`.

**Repeat drawer** ([sheet-repeat-picker.png](screens/phone/dark/sheet-repeat-picker.png)):
opened from the Repeat row (tasks and events). Same drawer anatomy as time and
color: header (× · **Repeat** · accent check, with no summary badge; the screenshot
predates its removal), a glass hairline over seven **day toggles** (tap to select, deselect all =
one-time) and quick preset chips (Never / Every day / Weekdays / Weekends) that set
the circles. The sheet row mirrors the summary.

### Where the habit sheet differs from its export

- **Repeat** is a row that opens the task's Repeat drawer, in place of the inline
  weekday toggles. There is no REPEATS label and no streak line. A new habit starts as
  **Every day**; for a habit the drawer has no **Never**, and its check is unavailable
  while no day is selected.
- **Reminder** shares the Repeat row's card, with no REMINDER label. It is **Off** by
  default (the export shows 9:00 AM set). Its drawer, which has no export, is one
  time on native wheels, opening on 9:00 AM, with **Turn off** once a time is set.
  While notifications are off, a line under the card says so.
- **ICON** row: leaf, drop, book, dumbbell, moon, wind, coffee and More (the export's
  flame and brain are not activity icons). An icon suggested by the name takes the
  last place; only a tap picks it.
- A new habit starts as **Once a day** (the export shows Count at 8); Count starts
  at 2 and runs to 20.
- It is the app's task and goal sheet: no grabber. Editing shows the check after a
  change and has a **⋯** menu (**Delete habit**).

**Color drawer** ([sheet-color-picker.png](screens/phone/dark/sheet-color-picker.png)):
opened from the "+" swatch. Hue spectrum slider + darkness slider (black → hue),
resolved hex beside the title, **Presets** grid (the 9 system hues) with a live icon
preview; the check in the header commits.

Routine and Capture reuse the same spine (screens pending). Custom duration lives
inside the time pick (any end time is allowed); nothing is preset-locked.

## 4 · Habits tab — check-ins and history

This section describes what the phone app is built to do (2026-11-30; on-device testing
is pending). The full screen specs are in
[mobile navigation](../../../apps/mobile/docs/product/navigation-and-modules.md#habits).

```
Habits tab ── check ring = check in (count: add one) for the selected day
     ├─ rest of a row ──→ Habit detail ── check in, − / + · edit → habit sheet · ⋯ → Delete habit
     ├─ New habit row (or +) → habit sheet
     └─ day in the week strip or month picker → the same tab on that day
```

Entry: Habits tab. File: [habits.png](screens/phone/dark/habits.png)

- **TODAY · 3 OF 5 DONE**: one row per habit due on the selected day — hue tile (solid
  = done, dashed tint = pending), name, streak flame and a check ring (count habits'
  rings fill). A dashed **New habit** row follows → habit sheet.
- **NOT TODAY**: the habits not due that day, with no ring.
- **CONSISTENCY**: a heatmap of all habits and "Best streak: Read · 21 days".
- Header: the selected date, "Tuesday · Today · 3 of 5 habits done", the habit ring
  (60% = 3 of 5) and the week strip.

**Habit detail** (no export; it follows Goal detail): pushed, tab bar stays. Back, edit
and ⋯ (**Delete habit**); icon, name, "Weekdays · Reminder 8:00 AM"; a check-in card
naming its day (none on a day off or a future day); **PROGRESS** tiles (current streak,
longest streak, completion over the last 16 weeks); **HISTORY**, the habit's heatmap.

**Where the app differs from the export.**

- The panel has no grabber, and the week strip has no dots (their row keeps its height).
- The **Consistency** heatmap replaces the **THIS WEEK** dot grid: weekdays as rows,
  weeks starting on Sunday (the heatmap reference image from the design discussion
  starts on Saturday), 16 weeks visible and older ones a swipe away, no month labels or
  legend, and no flame beside **Best streak**. It comes after **Not today**, doesn't
  follow the selected day, and the Best streak line hides when every streak is zero.
- Only the ring checks in; a tap anywhere else on a row opens Habit detail.
- Picking a day stays on the tab, and leaving the tab returns it to today. On another
  day a **Today** chip shows and the label names that day. Future days, and habits
  deleted since, are read-only.
- A pending tile's dashed edge is the habit's color at full strength, mixed toward the
  text color until it reads.
- **Not today**, the empty state ("No habits yet.") and the day with nothing due are
  not in the export.
- The More tab has no badge, as elsewhere in the app. The export is dark only; light
  mode uses the theme tokens.

Onboarding's Habits step is unchanged: its presets are saved as once-a-day, every-day
habits.

## 5 · Goals tab → Goal detail

This section describes what the phone app ships (2026-11-29). The full screen specs are in [mobile navigation](../../../apps/mobile/docs/product/navigation-and-modules.md#goals).

```
Goals tab ── tap card or Someday row ──→ Goal detail ── milestone circle = toggle done
     ├─ New goal row (or +) → goal sheet            └─ edit → goal sheet · ⋯ → Delete goal
     └─ day in the week strip or month picker → Plan on that date
```

**Goals tab** ([goals.png](screens/phone/dark/goals.png)): Plan's date header with
today's date. The subline and ring count done milestones across active goals.
**ACTIVE** goals (those with a target date): hue identity circle, name, target date,
milestone **progress bar** with hue percent, and the **next milestone** with a flag in
the goal's hue. A dashed **New goal** row follows. **SOMEDAY** (no target date):
desaturated rows. Adding or clearing a date moves a goal between the two; there is no
separate promote action.

**Goal detail** ([goal-detail.png](screens/phone/dark/goal-detail.png)): pushed,
tab bar stays.

- **Hero**: identity circle, name, "By Sun, Dec 21" (no line without a date), progress
  ring, full-width bar, stat row ("1 of 3 milestones / 33% complete"), then the
  goal's notes when it has any.
- **MILESTONES · 1 OF 3**, the core list. Tap a circle to toggle:
  - done → filled hue check, muted title, "Done Nov 12"
  - next up → empty circle + **NEXT** chip
  - later → empty circle + "Due by Dec 21" (the goal's date; nothing without one)
  - dashed **Add milestone** row, which turns into a field.
- Top bar: back, edit (opens the goal sheet filled in), ⋯ (**Delete goal**).

**Where the app differs from the exports.** Tasks can't be linked to goals yet, so
there are no task counts, no linked-task line under the next milestone and no
**PLANNED TASKS** list. There is no "Mark goal complete", and a goal at 100% stays in
its section. The panels have no grabber, like Plan's, and More has no badge. The
exports are dark only. Light mode uses the theme tokens, and where a goal's color
draws lines or text it is mixed toward the text color until it is readable.

Goals never appear on the timeline themselves.

## 6 · Focus

Entry: Focus itself — sessions start from Focus, not from the Activity sheet (the
sheet's Start focus is gone until the Focus pass revisits entry points).

```
Focus → Focus running ── X = minimize (session keeps running)
                      └─ End session → back to Plan
```

**Focus** ([focus.png](screens/phone/dark/focus.png)) is immersive — no tab bar.

- **Ambient stage**: dark canvas with a soft ember glow (task hue) behind the ring
  and a cool glow low-left; the glow is the animation anchor — in code it breathes
  slowly with the countdown.
- **Countdown ring**: thin ember → ice gradient arc (Clay → pale → icy blue) over a
  faint halo track, with a breathing tip dot on the arc end; "Focus Time" caption,
  time ("42:18"), and "remaining" stacked inside; below: a glass **task
  capsule** (hue dot, name, "Until 11:30 AM").
- **AMBIENT SOUND** glass card: five tiles — None / Rain / Waves / Forest / Cafe
  (None is a first-class choice). Selected tile tints in the task hue with a small
  equalizer; label row shows the current soundscape ("Rain on leaves").
- **Controls**: −5 / **Pause** / +5 as glass circles and pill; **End session** in
  danger red. Session length defaults to the task's remaining time — ±5 adjusts
  in-session, so there is no setup screen.
- **Notifications off** chip (moon) — DND while in focus. Minimize (X) keeps the
  session running and returns to Plan (a running-focus banner on Plan is pending).
- **Motion spec (code)**: ring arc eases counter-clockwise each second; tip dot and
  ambient glow pulse on a 4 s breath cycle; equalizer bars animate while a
  soundscape plays; tiles cross-fade on selection; drawer/sheet springs stay at the
  app's standard transition.

## Interaction conventions (all v3 screens)

- **One tap = the primary action**: habit chips, milestone rings, week-strip days.
- **Creation is bottom-up**: sheet → drawer; nothing navigates away from context.
- **Derived, not duplicated**: duration derives from start→end; progress derives
  from milestones; day % derives from done activities.
- **Identity is hue + icon + name** — chosen once at creation, reused everywhere
  (chips, rows, cards, drawers).
- **Accent is selection/progress only** (active tab, selected day, now line,
  rings, NEXT chip); activity hues carry identity.
- **Liquid Glass** is reserved for modals (sheets, drawers, their buttons); tab
  screens stay opaque for readability.
