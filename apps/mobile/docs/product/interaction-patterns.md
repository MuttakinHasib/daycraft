# Interaction patterns

> Has a web counterpart in `apps/web/docs/product/`. Keep both in step except for platform notes.

The shared behaviors every screen uses. Component dimensions are in [components](../design/components.md). The timeline's own gestures are in [timeline-guide](timeline-guide.md).

## Feedback: every action answers

Every state-changing action gives **immediate visible feedback**:

- the state change itself (ring fills, item disappears, sheet closes);
- plus a **toast** for anything that is not obvious on screen (saved elsewhere, moved, deleted, captured).

Silent success is a bug.

### Toast copy

Short, past tense or state, with a middle dot `·` separating the object. No exclamation marks, no emoji.

| Action                | Toast                                                                      |
| --------------------- | -------------------------------------------------------------------------- |
| Complete / uncomplete | `Done · {title}` / `Marked as not done`                                    |
| Create                | `Task added · Today, 10:45 AM` · `Event added · Thu, Nov 19, 3:00 PM`      |
| Edit                  | `Saved · Today, 2:30 PM`                                                   |
| Move / resize         | `Moved to 11:15 AM–12:15 PM` · `Now 1 hr 15 min · ends 12:45 PM`           |
| Delete                | `Deleted · {title}` (Proposed: with **Undo**, see D5)                      |
| Habit check-in (Plan's row only; the Habits tab and Habit detail show no toast) | `{name} · checked in` / `{name} · unchecked` · count: `{name} · 5 of 8` |
| Habit sheet and delete | `Habit added · tap it to check in` · `Habit saved` · `Deleted · {name}`  |
| Goal                  | `Goal added` · `Goal saved` · `Milestone reached · {title}`                |
| Routine added         | `{routine} added · 7:30–8:15 PM`                                           |
| Capture               | `Captured to Inbox`                                                        |
| Validation            | `Give it a name first` · `Name your habit first` · `Add at least one step` |
| Theme                 | `Light appearance` / `Dark appearance`                                     |
| Onboarding Done       | `Today is set up` with **Replay**                                          |

Toast behavior:

- One toast at a time; a new one replaces the current one.
- Auto-dismiss after 2.4s.
- Positioned above the tab bar.
- At most one action, a small accent pill at the end (**Replay**); tapping it closes the toast. Without an action the toast ignores touches.
- On screen readers it is a polite live announcement (`accessibilityLiveRegion="polite"` / `AccessibilityInfo.announceForAccessibility`).

## Sheets

- Every create and edit flow opens in a **bottom sheet**. Full-screen screens are reserved for Focus.
- **On iOS the create and edit sheets (Activity, Habit and Goal) are the system's form sheet** ([ADR-0012](../../../../docs/adr/0012-native-form-sheets-for-create-and-edit.md)):
  - **Opening:** the sheet slides up with the system's spring at the height of its content, up to three quarters of the screen; longer content scrolls inside it. The screen behind dims.
  - **Expand and collapse:** content that already fills the screen opens the sheet full height with nothing to expand. A scrolled sheet grows to full height when its content reaches the bottom edge and shrinks back to its content's height at the content's top edge (the Apple Maps pattern). Adding rows or note text raises the sheet's height as far as the three-quarter mark; removing it lowers the sheet again.
  - **Keyboard:** the system raises the sheet above the keyboard at its fitted height and settles it back where it was when the keyboard closes; a focused field that would sit under the keyboard scrolls into view.
  - **Closing:** swipe down anywhere on the sheet, or × (top-left), or the check. Tapping the dimmed screen does not close these sheets on iOS — they behave like the pickers and every system sheet. Motion follows the OS Reduce Motion setting; there is no app-specific easing.
- **On Android the sheets keep their drawn host:** the sheet slides up (`sheet-up`: 48pt, 340ms, `ease-snap`) over a scrim, and the scrim, ×, or a pull on the header closes it. Pulling the header up makes it full height, and so does the keyboard while it is open. Closing slides the sheet down as it slid up while the dimmed screen clears, and the sheet takes no touches while closing. Pulling down steps back one level first: a full sheet closes the keyboard or returns to its content's height, and the next pull closes the sheet. Android's back button with nothing to lose only fades. The Android system form sheet is not used because it takes the vertical drags the wheels need.
- **Unsaved changes (both platforms):** a sheet with unsaved changes resists every way of leaving — the swipe included — and shows an action sheet: "You have unsaved changes." · **Discard changes** (`danger`) · **Keep editing**. Keep editing leaves the sheet exactly where it was; Discard saves nothing and goes on to whatever was asked.
- **Sheet types:**
  - **Activity sheet** (one sheet to open, edit and create tasks and events; canvas row "Activity sheet" on the v3 page):
    - **Opens editable.** Tapping a capsule, a list row or a search result opens the sheet with every field live. There is no read-only view, no pencil and no separate edit screen.
    - **Header band** in the activity hue: × (close) on the left; ⋯ (more) on the right for existing activities. Below: the 56pt icon tile, the time line ("9:30–11:30 AM (2 hr)"), the title as an inline text field, and the check ring (existing only). A new activity shows a **Task / Event** segmented control in place of ⋯ and has no check ring.
    - **Rows card** (`card`, 22 radius, 56pt rows, 22pt icons in the activity hue, value, muted hint, chevron):
      - Date: "Tue, Nov 17" · "Today" / "Tomorrow" / "Yesterday" → the **Date sheet**;
      - Time: "9:30–11:30 AM" · "2 hr" → the **Time sheet**;
      - Alert: "1 alert" · "At start" → the **Alert sheet**. Hidden until activity alerts exist: a setting that never fires would mislead.
    - **Pills** (48pt, `card`): Repeat (Never / Every day / Weekdays / Every week), Priority (tasks), Colour (hue and icon). Events show Location instead of Priority. Each opens its own small sheet. Until repeating activities are built, Repeat shows its value and does not open. Labels are not in the sheet; labels already saved on an activity are kept.
    - **Subtasks and notes card:** tickable subtasks, an "Add subtask" field (Return adds the next), a hairline, then the notes field.
    - **Delete task / Delete event:** a full-width `card` button with `danger` text, existing activities only.
    - **⋯ menu:** Start focus (tasks), Duplicate, Move to Inbox (tasks), a separator, Delete (`danger`). Start focus and Move to Inbox appear once Focus and Inbox exist.
    - **Duplicate** opens a new activity sheet filled in with a copy: same title, kind, colour, icon, length, notes and subtasks (unticked), starting when the original ends. Nothing is saved until **Add to timeline**.
  - **Saving:**
    - **Save changes** is hidden while the sheet matches what is saved. The first change (title, date, time, alert, repeat, priority, colour, notes, adding or renaming subtasks) slides it up from the bottom (`sheet-up`), pinned 30pt above the safe area. Saving writes, toasts `Saved · Today, 9:30 AM` and closes the sheet. While the keyboard is up, Save steps aside (it would cover the field being typed in) and slides back when the keyboard goes down; dragging the content down closes the keyboard.
    - **Instant actions don't wait for Save:** the check ring and subtask ticks save at once with their usual toast, as on the timeline.
    - **New activities** show the primary button from the start, reading **Add to timeline** (scheduled task), **Add task** (Anytime) or **Add event**, disabled until the title is not blank.
    - **Closing:** a clean sheet closes on × or swipe down. A sheet with unsaved changes blocks the swipe and shows an action sheet: "You have unsaved changes." · **Discard changes** (`danger`) · **Keep editing**.
    - **Delete** asks first: "Delete “{title}”? This can’t be undone." · **Delete task** · **Cancel**.
  - **Date sheet:** Plan's month picker: month title (tap for the year's months), **Today** and × joined in one glass group; a Sunday-to-Saturday grid with activity dots; the selected day is an `accent` circle, today is `accent` text. It is the same picker as Plan's month picker. Picking a day sets it and closes the sheet.
  - **Time sheet:** a **Starts** wheel (hour, minute in 5-minute steps, AM/PM) and a **Duration** wheel (hours 0–12, minutes in 5-minute steps), both on `card` with the selection band in `raised`; fixed preset chips 15m 30m 45m 1h 1h 30m 2h; **Done**. Tasks also get the Timeline / Anytime switch here when Anytime is available.
  - **Alert sheet:** None / At start / 5 min before / 15 min before / 1 hr before (one alert for now); picking one closes the sheet.
  - **New routine / Month picker:** plain header (title in `heading` + close). The task, habit and goal sheets use the confirm-check header below.
  - **Habit sheet** (New habit and Edit habit, on the task sheet's parts): the name beside its hue and icon; an ICON row of seven icons and More, where an icon suggested by the name takes the last place and only a tap picks it; **Once a day** or **Count**, where Count shows a times-per-day stepper from 2 to 20 and says "Each tap adds one · the day completes at {n}"; the Repeat row; the Reminder row (**Off** by default), whose drawer picks one time on the time drawer's wheels (any time of day, 1-minute steps) and offers **Turn off** once one is set; the COLOR row with the color drawer. A new habit's check is always enabled, and a blank name toasts "Name your habit first". Editing shows the check after a change and has a ⋯ menu with **Delete habit**. Closing with changes asks first.
- **Habit reminders:** the notification permission is asked for when a reminder time is first set, and a denial is never asked over; while notifications are off, a sheet with a reminder says so under the row. A notification is titled with the habit's name, comes only on due days that aren't done yet, and also shows while the app is open. Its tap opens the Habits tab on today. Over a sheet with unsaved changes it asks first: **Discard changes** goes on to the tab, **Keep editing** stays on the sheet. While a Focus session's clock is running, the tap leaves Focus in front, so the session keeps its time and its end alert; with Focus in setup, paused or done, it closes Focus. The app keeps the soonest 63 pending (iOS allows 64, one of them Focus's), rebuilt after every habit or check-in write and each time it returns to the foreground, so reminders run out if the app stays closed past that window.

### Activity sheet, Structured-style controls (decided 2026-11-19)

These follow the person's reference app and replace the matching parts above where they differ.

- **Small sheets float:** Date, Time, Repeat, Priority, Location and Colour & Icon open as cards inset from the screen edges with all four corners rounded, stacked over the activity sheet; × closes; choices apply at once.
- **Segmented control:** a dark `sunken` track with the selected option as an `accent` pill in `on-accent` text (Task / Event, Repeat, Duration).
- **Date sheet:** tapping the month title switches the day grid to a native month and year wheel (title chevron turns to ⌄; tap again for the days). Today and × stay.
- **Repeat sheet:** "Repeat" with ×, a segmented **Once · Daily · Weekly · Monthly**. Choosing one makes the activity a series: it appears on every matching date, each with its own completion and subtasks. No Pro panel. A stored "Weekdays" still shows as Weekdays.
- **Subtasks:** typing the first letter in "Add subtask" turns that row into a subtask (with ×) and a new empty "Add subtask" row appears below; Return moves to it; an empty Return closes the keyboard. The header shows a done/total counter under the title once there are subtasks.
- **Labels:** small "Subtasks" and "Notes" labels (`label` preset, `ink-subtle`) above each part of that card.
- **Button:** a full-width `accent` pill reading **Update task** / **Update event** (was Save changes); still hidden until something changes, steps aside while the keyboard is up (the fields continue under it, so a floating button would cover them — onboarding's One-thing sheet keeps its CTA above the keyboard instead, where the title is the last field), and closes the sheet.
- **Colour & Icon sheet:** colour circles wrapping over as many lines as they need (selected ringed), ⋯ for a custom colour, a "Suggestions" chip with icons matched to the title, a bar of icon categories, a search field and the icon grid.
- **Custom colour ("Choose a colour"):** a hue slider, a shade slider, a hex field, a preview capsule, and presets: the nine named colours plus the three most recent custom colours (no Edit). A custom colour is stored as a hex code in the same field as a named colour, looks the same in both themes, and works everywhere a named colour does. Icons and text on a light colour switch from `on-hue` to `ink` when white would fall below 3:1.

### One sheet for every activity (decided 2026-12-01)

The previous activity sheet (the hue header band, the pills and its small floating sheets) is removed. Events and routines open on the same sheet as tasks. Where the parts above describe that sheet, this section and the next win.

- **Events** read "event" in the sheet's copy, take a LOCATION field in place of subtasks, and still need a start time.
- **Routines** read "task". A day edge ("Rise and shine", "Wind down") has no duration: its time drawer shows the start wheels alone, with no Anytime, and keeps it without a duration.
- **Gone with the old sheet:** its check ring (completion is on the capsule) and setting Monthly repeat (a stored monthly repeat is kept).
- **Fills:** the sheet's fields and groups are all `card`.

### Android sheets, menus and dialogs (decided 2026-12-01)

Android's native form sheet takes every vertical drag to move itself, so wheels inside it can't scroll and a swipe on one closes the sheet. There, each picker route is a transparent modal that draws its own bottom panel (`PickerFrame`); a tap on the dimmed screen or the back button closes it. iOS keeps its form sheets. Menus and dialogs are Daycraft's own, drawn like the iOS ones, on [Android glass](../design/components.md#iconbutton-and-textbutton-native).

### Sheet headers: confirm check (decided 2026-11-29)

The current canvas replaces the bottom primary button of every form sheet and drawer — the activity sheet, New habit, New goal, Edit goal, Time, Choose a colour and Repeat — with a confirm in the header. Where this differs from the parts above, this section wins.

- **Header:** × in a glass circle on the left, the title centred (`heading`, 20 semibold), and a filled `accent` circle with a white check on the right. The check saves and closes the sheet; there is no full-width pill at the bottom any more.
- **Drawer headers have no value badge** (decided 2026-11-30). Time and Repeat show only their title: the wheels and day toggles show the choice, and the sheet's Time and Repeat rows summarize it. Choose a colour shows the resolved hex as plain text beside its title.
- **New activities:** the check stays disabled until the title is not blank. The **Add to timeline** / **Add task** / **Add event** labels are gone.
- **Subtasks and notes** are labelled sections of the activity sheet: a subtask card — one row per subtask, open ring or filled check tile, hairlines between rows, then an "Add subtask" row — and a notes field below it. The done/total counter under the sheet title is dropped (Focus keeps its count).
- **Subtask ticks in the task sheet:** ticking or unticking a saved subtask saves at once, for that date only. It never shows the save check or the repeating-task question, and Discard keeps it. A subtask added in the sheet keeps its tick in the draft until the check saves it, and so does every subtask of a new task or a copy.
- **⋯ menu (decided 2026-11-29, replaces the Delete task row):** an existing task's header has a ⋯ glass button before the check: **Duplicate**, then **Delete task** (`danger`) in its own group. A new task has no ⋯, and the sheet has no Delete row. Start focus is not in the menu.
- **Duplicate** swaps the sheet for a **New task** holding a copy: same title, color, icon, length, notes and subtasks (unticked), starting when the original ends, never repeating. Nothing is saved until the check. While there are unsaved changes it is disabled, under "Save changes to duplicate".
- **While editing, the check shows only once something has changed.** A new task always shows it, so an untouched copy can be saved. The reference screen [sheet-edit-task.png](../../../../docs/design/reference/screens/phone/dark/sheet-edit-task.png) predates the ⋯ menu: it still shows the Delete task row and an always-visible check.
- **How the task and goal sheets open.** Creating and editing use the same sheet over the dimmed screen. Events and routines use the same sheet (2026-12-01). The goal sheet is built from the task sheet's parts, so the keyboard and unsaved-changes rules below apply to both.
- **A custom sheet (decided 2026-11-29, superseded on iOS by [ADR-0012](../../../../docs/adr/0012-native-form-sheets-for-create-and-edit.md)).** We first tried native sheets on iOS 26.3 and went back to the drawn `SpineSheet`: opening a picker over a native form sheet hid the task sheet, and the `@expo/ui` BottomSheet failed with the date picker and the discard prompt. The 2026-12-02 perf audit froze every sheet open on the app's own threads, so the iOS create and edit sheets moved to the system's form sheet after all — pickers now stack over it fine, and the discard guard rides the native dismissal. `SpineSheet` remains Android's host, and anything in it that depends on iOS 26 needs a fallback.
- **Header blur.** Content blurs progressively as it scrolls under the sheet header ([ScrollEdgeFade](../design/components.md#iconbutton-and-textbutton-native)). Android draws a near-opaque fade with no blur. iOS before 26 has not been tested.
- **Keyboard on these sheets.** On iOS the system raises the sheet above the keyboard, and the scroll takes no keyboard inset (double-sizing it stretched the fitted sheet); `useKeyboardInset` keeps only the field reveal, scrolling just as far as a focused field needs on a tall sheet. Android's drawn sheet adds the keyboard's height as an inset: `automaticallyAdjustKeyboardInsets` measured the scroll view during the slide-in, while it was still below the screen, and the content scrolled out of view.
- **Unsaved-changes guard.** On these sheets, once something has changed, × turns into a native menu. A new task shows "Discard this task?" and **Discard task**, and a new goal says "goal" in both. Editing shows "Discard your changes?" and **Discard changes**. A tap outside the menu keeps editing. On iOS the blocked swipe asks "You have unsaved changes." with **Discard changes** and **Keep editing**; on Android a tap on the dimmed screen or a pull down on the header asks the same. Other sheets ask the same.

- Switching a task from Anytime to Timeline restores the last start time. An event can never be unscheduled.

## Completing things

- Check rings toggle (`checkbox` role). Completing an activity **also completes all its subtasks**. Uncompleting leaves subtasks as they are.
- Subtasks toggle individually in the activity sheet, saved at once.
- Milestones toggle on Goal detail, saved at once, and in the goal sheet, saved with the sheet. Only checking one on Goal detail toasts "Milestone reached".
- A once-a-day habit toggles per date. Each tap on a count habit adds one until its Count is reached, and a tap on a full one does nothing. Lowering the Count keeps today's times done: the number shows capped at the Count (8 done reads "5 of 5"), raising it again brings them back, and removing one counts down from the shown number. Future dates are blocked (see the habit toast in [timeline-guide](timeline-guide.md#12-date-navigation)).
- Done items: struck through, muted, and kept in place (not hidden) on the timeline. Tasks' Done filter lists them.

## Creating

| Entry point                                                   | Opens                              | Pre-filled                                                                                              |
| ------------------------------------------------------------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- |
| **+** (Plan, Projects, Inbox, Upcoming, Journal, More)         | Activity sheet (new task)          | date = selected date; start = next free slot after now (today) or 9:00 AM; 30 min; hue clay; icon check |
| Empty half-hour on timeline                                   | Activity sheet (new task)          | that start time                                                                                         |
| "Add task" in a gap                                           | Activity sheet (new task)          | gap start, gap-sized duration (15–60)                                                                   |
| **+** on Habits / Goals / Routines                             | New habit / New goal / New routine sheet | None                                                                                              |
| All tasks **+ Task** chip, or **+** on All tasks              | Activity sheet (new task, Anytime) | today                                                                                                   |
| Inbox **Plan**                                                | Activity sheet (new task)          | title, notes from the item; saving removes the item from Inbox                                          |
| All tasks **Place**                                           | Activity sheet                     | suggested start; past dates move to today                                                               |
| Routine **Add to today**                                      | None (adds directly)               | next free slot that fits the full routine; then switches to Plan and pops the new capsule               |

"Next free slot" = round up to the next 15 minutes from the reference time, then skip past any activity it would collide with (snap to 5 minutes after it). The algorithm lives in `packages/domain/src/timeline/`.

## Focus

- **States:** setup, then run, then done.
  - Setup picks a length (15/25/45/60/90, opening on 25) and an ambient sound (Rain, Forest, Café, Waves, Brown noise or No sound), then **Start focus**.
  - −5 / +5 adjust the remaining time and the planned total (never below 30 seconds remaining); play/pause holds the clock; **End session** goes to done with the time actually focused.
- **Background:** the timer counts from its start time, so it keeps counting while the app is away and the screen shows the right remaining time on return. The ambient sound pauses when the app leaves the foreground and when the session is paused; it plays again on return only while the session is still running. With the permission granted, a local notification announces the end while away, and its tap opens Focus at done.
- **Reopening:** the × leaves without ending the session. Reopening Focus restores a running or paused session while it still has time; once its time has run out, the next open saves it once and shows done.
- **Done:** the time actually focused and the activity ("on no activity" with none), **Mark task as done** when the task is not done yet, and **Another session** back to setup with the length kept.

## Theme switching

- More → Appearance → Light / Dark switches instantly, with no reload.
- Production adds **System** and persists the choice. See [theming](../design/theming.md).

## Destructive actions

- Delete is an icon button in `danger` color, never the primary button.
- The activity sheet asks before deleting a single activity: "Delete “{title}”? This can't be undone." · **Delete task** · **Cancel** (decided, D5). A repeating activity asks the scope question instead. Habits and goals ask first too. A habit asks "Delete “{name}”? This can't be undone." from Habit detail and from its sheet; its check-ins are kept. A goal asks "Delete “{title}”? This can't be undone." from Goal detail and from its sheet. Other deletes outside the sheet are immediate with a toast; Undo in the toast stays a proposal for surfaces without a dialog.

## Copy style

- Sentence case everywhere ("Add to timeline", not "Add To Timeline"). Uppercase only via the `label` preset.
- Direct and warm, never cute: "Inbox zero", "A blank canvas", "Ready when you are".
- Times: `9:30 AM`, ranges `9:30–11:30 AM` (en dash). Durations: `45 min`, `1 hr 30 min`; compact `1h 30m` in tags and gaps.
- Dates: `Today`, `Tomorrow`, `Yesterday`, otherwise `Thu, Nov 19`.

## Repeating activities (built 2026-11-25)

- A repeating activity is a series (ADR-0006); each date it falls on gets its own occurrence, created when Plan or the week strip first shows that date.
- Changing what the dates share (title, time, length, colour, icon, type or Repeat), from the sheet or by dragging, asks **Apply changes to which tasks?** with what changed ("Start time moved") and **Update this task only** / **Update all future tasks** / **Update all tasks** / Cancel. Deleting asks **Delete which tasks?** the same way. The toast says "· this and later dates" or "· every date".
- Completion, subtask ticks, notes and priority belong to one date and never ask.
- "This task only" detaches the date; series edits leave detached and done dates alone. A deleted date stays deleted.
