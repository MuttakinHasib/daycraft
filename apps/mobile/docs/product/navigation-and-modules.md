# Navigation and modules

Screen-by-screen reference for the phone app, taken from the prototype (canvas page "v2 · Current"). Each screen has a screenshot at `docs/design/reference/screens/phone/{dark,light}/<name>.png` (index: [reference README](../../../../docs/design/reference/README.md)). Numbers are in points (pt = px on the 390-wide reference device). Shared measurements (page padding, card padding, component heights) live in [spacing-and-layout](../design/spacing-and-layout.md). This file only lists what is specific to each screen.

## First launch

The animated splash, then [onboarding](onboarding.md) on the first run (Plan on every later launch). Onboarding ends on Plan.

## Navigation model

- **Tab bar: Plan · Habits · + · Goals · More.** Plan is the default. Two tabs sit on each side of a centered **+**, all inside one floating pill.
  - **Plan** is the timeline for the selected day. There is no separate Calendar or Tasks tab and no Day/Week/Month switch: scheduled tasks and events are on the timeline, the date title opens the month picker, and the week strip changes the day.
  - **Habits** and **Goals** are tab roots with no top segmented control.
  - **More** holds everything else, in three groups (see [More](#more)). It shows the Inbox count as a badge and stays highlighted for every screen opened from it.
- **+ (beside the tab pill, [ADR-0009](../../../../docs/adr/0009-tab-bar-plus-beside-the-pill.md)):** context-aware. Its action and `accessibilityLabel` follow the current screen:
  - on Plan, Projects, Inbox, Upcoming, Journal and More, **New task** (editor with the next free 15-minute slot after now on today, or 9:00 AM on other days);
  - on All tasks, **New task** with no time (Anytime);
  - on Habits, the **New habit** sheet;
  - on Goals and Goal detail, the **New goal** sheet;
  - on Routines, the **New routine** sheet.
- **Sub-screens** of More show a **‹ More** back control (Project detail shows **‹ Projects**).
- **Goal detail** is pushed inside the Goals tab, so the tab bar stays. Switching tabs keeps it open; tapping the Goals tab again goes back to the list.
- **Habit detail** is pushed inside the Habits tab the same way. A habit reminder's tap closes it and shows the list.
- **Focus** is full-screen: the tab bar is hidden. Close (×) returns to Plan.
- **Sheets** (the Activity, Habit and Goal sheets, the New routine sheet, the month picker and the pickers) slide up over the current screen. On Android they carry a scrim and tapping it closes them; on iOS the create and edit sheets are the system's form sheet ([ADR-0012](../../../../docs/adr/0012-native-form-sheets-for-create-and-edit.md)), where a tap on the dimmed screen does not close — dismissal is the swipe, × or the check. The pickers keep their own conventions on every platform.
- No screen has top tabs. Segmented controls appear only inside content (All tasks filters, Project List/Board, editor Task/Event).
- Implementation: a custom floating pill tab bar, decided in [ADR-0003](../../../../docs/adr/0003-custom-floating-pill-tab-bar.md) (D1).

### Planned Expo Router layout

Proposed; create the files as the screens are built. Keep route files thin: they compose feature components and hooks.

```text
src/app/
  _layout.tsx                 # providers, theme, fonts, root stack, animated splash
  onboarding.tsx              # first run: intro + setup steps (see onboarding.md)
  (tabs)/
    _layout.tsx               # Plan · Habits · + · Goals · More
    index.tsx                 # Plan (timeline)
    habits/
      _layout.tsx             # stack, anchored on the list
      index.tsx               # Habits tab
      [id].tsx                # Habit detail
    goals/
      _layout.tsx             # stack, anchored on the list
      index.tsx               # Goals tab
      [id].tsx                # Goal detail
    more/
      _layout.tsx             # stack
      index.tsx               # More list
      inbox.tsx
      upcoming.tsx
      tasks.tsx               # All tasks
      routines.tsx
      projects/index.tsx
      projects/[projectId].tsx
      journal.tsx
  focus/index.tsx             # full-screen modal, no activity
  focus/[activityId].tsx      # full-screen modal, on one activity
  activity/new.tsx            # activity sheet, creating (native form sheet on iOS, ADR-0012)
  activity/[activityId].tsx   # activity sheet, opened editable; no separate edit route; native form sheet on iOS
  habit/new.tsx               # habit sheet, creating and editing (?id=); native form sheet on iOS, transparent modal on Android
  habit/pick-reminder.tsx     # the habit sheet's reminder drawer
  goal/new.tsx                # goal sheet, creating and editing (?id=); native form sheet on iOS, transparent modal on Android
  routine/new.tsx
  month-picker.tsx
```

The + is not a route. It is a button in the tab bar that reads the focused route and opens the matching sheet.

Prefer Expo Router modal / form-sheet presentation for sheets so they get native gestures and back handling. Check the SDK 58 docs for the current presentation options before implementing.

## Screens

### Plan

- **Header** (24 from top, 20 side padding):
  - Date title in the `date` type preset: "November 17," in ink, the year in `accent-text`, then a › chevron. Tapping the title opens the month picker.
  - On the right: **Today** chip (only when another date is selected) and a 44pt daily progress ring (4pt stroke on a `line-strong` track). It shows the number without a % sign in 13pt extrabold, a check in `accent-text` at 100%, and only the track at 0.
- **Subline:** `body-sm` muted: "Tuesday · Today · 6 of 19 done".
- **Week strip:**
  - Seven columns Sun–Sat with ‹ › week arrows at both ends; a horizontal swipe also moves a week. Each arrow takes 22pt of the row and has a 44pt-wide target that reaches into the screen margin and 2pt over the empty edge of the nearest day.
  - Each column has a weekday label (`label` size, subtle), a 36pt date circle and up to four 7pt hue dots, one per distinct non-routine activity color that day.
  - The selected date's circle is filled with `accent` (text `on-accent`); today's number is shown in `accent-text`.
- **Timeline panel:**
  - `surface` background, top corners `radius-sheet` (30) and a top hairline. No grabber: the panel doesn't move.
  - Inside, the **habit row** sits on top: horizontally scrolling 44pt circles 56pt apart, each with an 11pt label below. A row with no habits for the date ends in the dashed **+ Habit** circle, which opens New habit; with habits due, the row has no add button and habits are added from the Habits tab.
    - It holds the habits due on Plan's date, plus habits deleted since, read-only, on dates they existed and were due. The row is hidden only until onboarding has been saved or skipped.
    - A circle is dashed and tinted until the day is done, then solid with the icon and a black `×N` badge. Each tap adds one time done, and a long-press removes one. A future date toasts instead ([timeline-guide §12](timeline-guide.md#12-date-navigation)).
  - The **timeline** sits below. See [timeline-guide](timeline-guide.md).

### Inbox

- Opened from More (‹ More back control).
- Title `display` "Inbox", subtitle "Capture now, organize later."
- **Capture field:**
  - 48pt pill on `surface` with a hairline border and a sparkle icon.
  - Placeholder "Capture a task or idea…".
  - Circular 36pt accent add button. Enter also submits.
- **List:**
  - `label` "4 UNSORTED", then cards (16 left / 12 right padding).
  - Each card has a 24pt ring (clears the item), the title in `activity`-weight 15, a meta line (note · age), and a **Plan** small chip in `accent-soft`.
- **Empty state:** illustration, "Inbox zero" in `heading`, one supporting sentence.

### More

- Header: "More" in `display`, no logo.
- **Groups:**
  - **Capture and plan ahead:** Inbox (count), Upcoming, All tasks ("N unscheduled").
  - **Build:** Routines (count), Projects (count).
  - **Focus and reflect:** Focus, Journal.
- Each row: 32pt hue tile with a white icon, label, right-aligned count, chevron.
- **Replay onboarding:** a plain row below the groups (see [onboarding](onboarding.md)).
- **Appearance:** segmented Light / Dark with a one-line explanation. The prototype has no "System" option; add one when theme persistence lands.

### Upcoming

- Opened from More.
- Next 14 days.
- Each day with content gets a heading ("Tomorrow", then "Thu, Nov 19") and a list.
- Each row: 4pt hue bar, title, time · location, and a kind tag.
- Unscheduled tasks due that day appear with a "Due" tag in `accent-soft`.
- Daily repeating routines and the generic "Deep work" block are filtered out to keep the list meaningful. Production: filter out repeating routine instances.

### All tasks

- Opened from More. Header has an accent **+ Task** chip; the + also adds an unscheduled task here.
- Filter chips with counts: **Open · Today · Unscheduled · Done**.
- **Cards:**
  - Ring on the left; title (struck through when done).
  - A tag row: when (`clock` icon + "Today · 2:30 PM", or `flag` + "Due Thu, Nov 19" for unscheduled), duration, priority (color: high `danger`, medium `amber`, low muted), subtask count, labels.
  - A **Place** chip appears on unscheduled tasks. It opens the editor with a suggested start time.
- **Empty state** per filter.

### Habits

Built from [habits.png](../../../../docs/design/reference/screens/phone/dark/habits.png). The export is dark only; light mode uses the theme tokens. The [screen flows](../../../../docs/design/reference/flows.md#4--habits-tab--check-ins-and-history) list each place the app differs from it.

- Tab root, no top switch. The + opens **New habit**.
- **Header:** the same parts as Plan's header (`DateHeader`, `ProgressRing`, `WeekStrip` with `hideDots`; the dots' row keeps its height, so the header is as tall as Plan's).
  - The title shows the tab's selected date, which is separate from Plan's.
  - Subline: "Tuesday · Today · 3 of 5 habits done" ("1 of 1 habit done"; "No habits due" when nothing is). Ring: done ÷ due habits, 0 when none are due. A **Today** chip shows on any other date.
  - A day in the strip, a swipe, ‹ › and the month picker all select a date and stay on the tab. Selecting today follows today, so the tab moves on after midnight.
  - Choosing another tab puts the tab back on today, along with the check-in of a Habit detail left open in it. Opening Habit detail, a sheet or the month picker doesn't. A habit reminder's tap also puts it back on today.
- **List:** a section label ("Today · 3 of 5 done", or the date as "Thu, Nov 19 · 0 of 2 done"; only the day when nothing is due), then the habits due that day in creation order, then a dashed **New habit** row. With nothing due, "No habits due today." (or "on this day.") takes the list's place.
- **Row:** a 44pt icon tile, the name (wraps) and a flame with "5 day streak" or "Start a streak". The streak is always the current one, counted to today. The tile is dashed and tinted until the day is done, then solid.
  - A 28pt check ring in a 44pt target checks in for the selected date: empty until done, then filled with a check. On a count habit its arc fills with each tap, and a tap once it is full does nothing. No toast.
  - On a future date, and for a deleted habit, the ring is dimmed and read-only.
  - The rest of the row opens **Habit detail**, which checks in the selected date.
- **Not today:** the habits that existed on the date but aren't due, with a plain tinted tile and no ring. They open detail too.
- A deleted habit appears, read-only, on the dates it existed and was due, and never under Not today.
- With no habits, the panel says "No habits yet.", what a habit is, and offers a **New habit** chip.
- **Consistency:** a card that closes the panel, whatever day is selected: the all-habits [heatmap](#heatmaps) and "Best streak: {name} · 12 days". Best streak is the highest current streak among live habits, ties to the older one; the line is hidden when every streak is zero. The card is there once any habit has existed on some day, so it also stays when all have been deleted.

### Habit detail

It has no design export and follows Goal detail. It is pushed over the Habits tab, keeps the tab bar, reads the habit live and checks in the date selected on the Habits tab. Leaving the tab keeps detail open and puts that date back on today.

- **Top bar:** 44pt back, edit (opens the **Edit habit** sheet) and ⋯ (a native menu with **Delete habit**). Delete asks first, keeps the check-ins, returns to the tab and toasts "Deleted · {name}". The habit's circles on dates it existed stay, read-only.
- **Summary:** a 44pt icon circle, the name (`heading`, wraps) and one line with the Repeat and, when set, the reminder: "Weekdays · Reminder 8:00 AM".
- **Check-in:** a card labelled with its date ("Check-in · Today", "Check-in · Thu, Nov 19"). Once a day is the 44pt check button beside "Done" or "Not done yet". A count day shows "5 of 8" with − and +; − takes one back from the number shown and + stops at the Count. A date the habit is not due on and a future date have no card.
- **Progress:** tiles for **Current streak** and **Longest streak**, as "3 days", and **Completion, last 16 weeks**: done due days over due days in the latest 16 Sunday-to-Saturday weeks, from creation at the earliest, today included (0% with no due day).
- **History:** the habit's [heatmap](#heatmaps) in its color.
- A habit that was already deleted when opened is read-only: "Deleted Nov 30" under the summary, and no edit, ⋯ or check-in. One deleted while the screen is open sends it back to the tab.

### Heatmaps

One component (`features/habits/heatmap-card.tsx`) for a habit and for all habits.

- Weekdays are rows, Sunday first, all seven labelled; weeks are columns. 16 weeks fill the card with the latest at the right, and a sideways swipe reaches back to the week of creation (the earliest creation for all habits). There are no month labels, and the cells can't be tapped.
- One habit shades a day by times done over the count that date required, so a once-a-day habit is only missed or full. All habits shade it by done habits over due habits, counting habits deleted since on the dates they existed. A partial count isn't a done habit.
- Today shows as missed until something is done. A deleted habit's own grid is empty from the day it was deleted. Shades are in the [design system](../../../../docs/design/design-system.md#hue-tints).
- A screen reader hears one element, a sentence about the latest 16 weeks: "Run history, last 16 weeks: done on 20 of 30 due days, partly done on 3." or "All habits history, last 16 weeks: all done on 12 of 80 due days, partly done on 30." Swiping doesn't change it.

### Routines

- Opened from More. Header has an accent **+ Routine** chip; the + opens the same sheet.
- Expandable cards:
  - 40×56 capsule-shaped hue icon, name, "4 steps · 30 min", chevron.
  - Expanded: the steps on a mini spine (dot · title · minutes) and an `md` primary button **Add to today** (or "Add to tomorrow" / the date).
- **New routine sheet:** name, steps list (numbered hue dots, remove ×), step composer (name + 5/10/15/20/30m chips + Add), color, icon, **Save routine**.

### Goals

Built from [goals.png](../../../../docs/design/reference/screens/phone/dark/goals.png). The export is dark only; light mode uses the theme tokens. The [screen guide](../../../../docs/design/reference/flows.md#5--goals-tab--goal-detail) lists where the app differs from the export.

- Tab root, no top switch. The + opens the **New goal** sheet.
- **Header:** the same parts as Plan's header (`DateHeader`, `ProgressRing`, `WeekStrip`).
  - The title shows today, whatever date Plan has selected.
  - Subline: "Sunday · 2 goals · 3 of 7 milestones done". It counts active goals, their milestones and their done milestones, with singular forms for one.
  - Ring: done ÷ total milestones across active goals, 0 when they have none. It reads "N percent complete" and shows a check at 100.
  - Tapping a day in the strip selects that date in Plan and switches to Plan. Swiping or ‹ › only browses. Leaving the tab puts the strip back on today's week.
  - The title opens the month picker, which marks today. A day or **Today** closes it and opens Plan on that date; × stays on Goals.
- **Panel:** `surface`, `radius-sheet` top corners and a top hairline, no grabber. It scrolls under the tab bar.
- **Active** goals are the ones with a target date. The section label counts their milestones: "Active · 3 of 7 milestones".
  - **Card:** a 40pt icon circle in the goal's color, the title (up to two lines), "By Sun, Dec 20" (the year shows only when it isn't the current one), the percentage, a 4pt progress bar, and a flag with "Next · {first unfinished milestone}" on one line. A goal with every milestone done has no Next line. A goal with no milestones has none either, and shows 0%.
  - The percentage, bar and flag use the goal's color, mixed toward `ink` where it would be too faint on `card`.
  - The whole card is one button that opens Goal detail. Its label reads the title, "N percent complete", the date line and the Next line.
- A dashed **New goal** row follows the Active cards. It shows even when there are none.
- **Someday** goals have no target date. Each is a quiet row: a 28pt `sunken` circle with the goal's icon in grey, the title muted (up to two lines) and a chevron. It opens Goal detail, and its label is the title.
- Both lists keep creation order, and an empty section is hidden. Adding or clearing a target date moves a goal between them.
- **Empty state:** the header stays, and the panel shows "No goals yet." with a **New goal** chip.

### Goal detail

Built from [goal-detail.png](../../../../docs/design/reference/screens/phone/dark/goal-detail.png). It reads the goal live, so a saved edit shows as soon as the sheet closes.

- **Top bar:** 44pt back, edit (opens the **Edit goal** sheet) and ⋯ (a native menu with **Delete goal**).
- **Hero:** a 44pt icon circle, the title (`heading`, wraps), "By Sun, Dec 20" when there is a target date, and a 52pt ring with the percentage. Below it are a full-width bar, then "1 of 3 milestones" and "33% complete". Notes follow when the goal has them. The ring and bar read "N percent complete".
- **Milestones panel:** the same panel shape as the tab, labelled "Milestones · 1 of 3", with one card per milestone in the order added. The 24pt circle sits in a 44pt target. It is a checkbox labelled with the milestone's title.
  - **Done:** filled with the goal's color, muted title, "Done Nov 12". A milestone finished before dates were recorded has no second line.
  - **Next** (the first unfinished one): empty circle and a **Next** chip, no second line.
  - **Later:** empty circle and "Due by Dec 20", the goal's target date. No line when the goal has no date.
- Checking toasts "Milestone reached · {title}" and records today's date. Unchecking clears the date and toasts nothing.
- **Add milestone** is a dashed row that turns into a field. Return adds a non-blank title to the end and drops a blank one. Leaving a blank field turns it back into the row; a field with text in it stays. The screen scrolls to keep it above the keyboard.
- **Delete goal**, here or in the sheet, asks "Delete “{title}”? This can’t be undone.", soft-deletes the goal (its rows are kept), returns to the Goals list and toasts "Deleted · {title}".

### Goal sheet

One sheet creates and edits, built from the task sheet's parts. On iOS it is the system's form sheet ([ADR-0012](../../../../docs/adr/0012-native-form-sheets-for-create-and-edit.md)); on Android it is a transparent modal over the dimmed screen — both with a floating header (see [interaction patterns](interaction-patterns.md#sheet-headers-confirm-check-decided-2026-11-29)).

- **Header:** ×, **New goal** or **Edit goal**, and the check. Editing adds ⋯ with **Delete goal**.
- **Sections, in order:**
  - Identity row: the icon on the goal's color and the title field, placeholder "e.g. Run a half marathon".
  - **Icon:** Target, Trophy, Flag, Mountain, Activity, Graduation cap, Rocket and ⋯ (the full icon picker). An icon picked there takes the last slot. New goals start on Target.
  - **Target date:** a **By** row that starts at "None" and opens the date drawer. The drawer has a **Clear** chip under the grid.
  - **Milestones:** one card of rows (round mark, inline title, ×), then **Add milestone**. Typing in the add row makes it a milestone, and Return goes on to the next row. The mark sets done or not done, also on a new goal. Blank rows are dropped on save. There is no limit.
  - **Color:** the nine named colors and a dashed + that opens the color drawer. A new goal starts on Sage.
  - **Notes:** a multiline field.
- **Saving:** a new goal always shows the check, disabled until the title isn't blank; saving toasts "Goal added". Editing shows the check only after a change; saving toasts "Goal saved". A milestone that stays done keeps its date, one newly marked done gets today's, and unmarking clears it.
- **Discarding:** with unsaved changes, every way of closing asks first, in the task sheet's wording with "goal" for "task".

### Projects

- Opened from More.
- **List:**
  - Cards with a 40pt hue tile, name, "8 tasks · 5 left · due Sun, Dec 20" and a progress bar with %.
- **Detail:**
  - Back to Projects; header with tile + `title` (24) + due line; description; progress bar.
  - Milestone tags in a horizontal scroll.
  - Segmented **List / Board**.
  - **List** groups To do / In progress / Done with rings, plus an "Add a task to this project…" field.
  - **Board** has three 250pt columns on `sunken` with `surface` cards and a move chip (Start → / Done → / Reopen →).

### Journal

- Opened from More.
- Date line.
- **Card:**
  - "How are you feeling?" then five mood faces (44pt circles). The selected face is filled with its mood hue.
  - Prompt banner in `accent-soft` with a shuffle button.
  - Multiline text field; **Save entry** / **Update entry**.
- **Earlier:** history cards (mood circle, date, one-line excerpt). Tapping a card expands the full text.

### Focus

- Full-screen, outside the tab bar. The × closes it without ending a running or paused session.
- **Entry:** a task's ⋯ menu (Start focus) and the activity sheet's **Start focus** button both open Focus on that task. Focus with no activity opens on `/focus`, but no UI entry leads there in v1 (the spec keeps a plain Focus out of v1).
- **Header:** close × (44pt), a "FOCUS" label, and a card for the activity (hue capsule, time, title).
- **Setup:**
  - 250pt ring showing the chosen length in the `clock` preset (56) with "Ready when you are". It opens on 25 minutes.
  - Length chips 15m / 25m / 45m / 60m / 90m.
  - Ambient sound chips below the lengths: Rain, Forest, Café, Waves, Brown noise and No sound. The choice is remembered and preselected next time.
  - **Start focus**. The end-notification permission is asked once, at the first start, after a one-line reason; declining leaves Focus working silently.
- **Running:**
  - The ring fills with the activity's hue as time passes; the state reads "Focusing" or "Paused".
  - Controls: −5 · play/pause (76pt accent circle) · +5. Below: **End session**.
  - −5 never takes the remaining time below 30 seconds; +5 adds five minutes. Neither changes the time already focused.
- **Background:** the timer counts from its start time, so leaving the app does not stop or drift it, and the ring shows the right remaining time as soon as the app returns. The ambient sound pauses while the app is away — and when the session is paused — and plays again on return only while the session is still running. With the permission granted, a local notification announces the end while away, and tapping it opens Focus at the session's Done state.
- **Ending early:** **End session** saves the time actually focused, not the planned length, and Done shows that length. Every session that ran saves once — the activity or none, the local date, the planned length and the focused time, rounded to the whole second. Sessions are written but no history screen reads them yet.
- **Reopening:** a running or paused session is kept in the key-value store when the × closes Focus, and reopening Focus restores it as it was while its time remains. Once its time has run out, the next open saves it once and shows Done.
- **Done:**
  - 96pt hue circle with a check, "Session complete" (`title`), and "You focused for X min Y s on {title}" — "on no activity" when the session had none.
  - Buttons: **Mark task as done** (only if not done yet, then Focus closes) and **Another session** (back to setup for the same activity with the length kept).

### Sheets

Specs in [spacing-and-layout](../design/spacing-and-layout.md#sheets). Behavior in [interaction-patterns](interaction-patterns.md).
