# Product overview

> Has a mobile counterpart in `apps/mobile/docs/product/`. Keep both in step except for platform notes like this one. On the web: "tap" means click or keyboard activation, phone **sheets** become the right-hand **detail panel** or centered dialogs, and the tab bar plus More become one sidebar.

## What Daycraft is

Daycraft is a personal productivity and life planner. People use it to shape their day intentionally: see the whole day at a glance, place responsibilities and commitments on it, keep habits and routines going, and make visible progress on goals and projects.

It should feel like a **personal life-management workspace**, not a task manager with a calendar bolted on. The visual and interaction language comes from the timeline-first reference app the founder liked (calm, vertical day timeline, pill-shaped activity blocks, floating navigation). Daycraft keeps that familiarity and adds its own identity: a white canvas with light-gray cards, saturated activity colors with white icons, a blue accent, Onest, and the blocks-and-pen logo (a day of blocks with a rising sun, written by a fountain pen). See [ADR-0008](../../../../docs/adr/0008-visual-direction-clean.md).

## Product philosophy

- **The timeline is the product.** Today's timeline is the home screen and the strongest, most refined surface. Every other module exists to feed it or to reflect on it.
- **Do not overwhelm.** Few, well-made modules. No dashboards of widgets. One accent color. Color is reserved for the user's own activities.
- **Each concept has one job:**
  - **Task**: a responsibility.
  - **Event**: a commitment at a fixed time.
  - **Habit**: a recurring behavior you check in on.
  - **Routine**: a reusable sequence of steps.
  - **Goal**: long-term direction made of milestones.
  - **Project**: related work.
  - **Journal**: reflection.
  - **Inbox**: unsorted capture.
- **Calm and precise.** Readable at a glance, exact when you need it (5-minute snapping, real durations, current-time indicator).

## Modules

| Module | Purpose | Prototype screen |
|---|---|---|
| **Plan** | Date header (title opens the month picker), week strip, daily progress ring, habit check-in row, the timeline. Scheduled tasks and events both live here | Sidebar → Plan |
| **Habits** | Habits due on chosen weekdays, once a day or a set number of times, with an optional reminder. A selectable day, streaks, completion % and heatmaps, a detail view for each. Web screens are not built | Sidebar → Habits |
| **Goals** | Active goals (with a target date) and Someday goals (without one), progress from milestones, a detail screen for each. Linking tasks to goals is not in v1 | Sidebar → Goals |
| **Inbox** | Quick capture; each item can be planned onto the timeline or cleared | Sidebar → Inbox |
| **Upcoming** | Chronological next 14 days of scheduled items, plus due-but-unscheduled tasks | Sidebar → Upcoming |
| **All tasks** | Every task with filters Open / Today / Unscheduled / Done; place unscheduled tasks on the timeline | Sidebar → All tasks |
| **Routines** | Reusable step sequences; "Add to today" drops one onto the timeline as a single block with steps as subtasks | Sidebar → Routines |
| **Projects** | Progress, deadline, milestones, tasks in List or Board (To do / In progress / Done) | Sidebar → Projects |
| **Focus** | Timer for one activity: choose 15/25/45/60/90 min, pause/resume, ±5 min, end, complete the task. On the phone, every session that ran is saved against its activity (or none) and local date, with the planned and actually focused time; the web app records none in v1 | From an activity's detail panel |
| **Journal** | Mood (5 levels), rotating reflection prompt, free text, history | Sidebar → Journal |
| **Settings / Appearance** | System / Light / Dark (System by default; saved per device) | Sidebar → Light/Dark switch |

There is no separate Calendar module: the Plan timeline is the day view, the month picker covers month navigation, and Upcoming covers the days ahead.

Navigation and screen specs: [navigation-and-modules.md](navigation-and-modules.md).

## Key user workflows

These are the flows every release must keep working. They are the end-to-end test candidates in [testing](../development/testing.md).

1. **See today.** Open the app. Plan scrolls so the current time sits about a third of the way down, and the current block shows its progress and time left.
2. **Move between dates.** Tap a day in the week strip, use the ‹ › week arrows, tap the date title to open the month picker, tap the **Today** chip to return.
3. **Create a task.** Click **+ New task** in the sidebar (or an empty half-hour on the timeline, or "Add task" in a free-time gap) to open the activity sheet. Set the title, time, duration, color, icon, priority, labels, subtasks, repeat and notes, then tap the **check in the sheet header** to save.
4. **Edit a task.** Tap a block. The activity sheet opens ready to edit; change what you need, then tap the **check in the sheet header**. **Delete task** sits below the fields.
5. **Complete.** Tap the check ring on a block, in the activity sheet, or in All tasks.
6. **Reschedule.** Drag a block vertically (5-minute snapping). **Resize:** drag its bottom grip.
7. **Events.** Event creation is paused — no editor offers a new event right now (the Task/Event toggle is gone). Edit an existing event by tapping its block on Plan.
8. **Habits.** Click a habit chip on Plan, or a check ring in Habits, for today or a past day. Open a habit for its history, to fix a count, edit or delete. Add a habit from Plan or from Habits.
9. **Routines.** Create one (name, steps with durations, color, icon). **Add to today** places it at the next free slot.
10. **Focus.** In an activity's sheet, open ⋯ and tap Start focus, choose a length, run the session and end it, then tap "Mark task as done".
11. **Capture and plan.** Type in Inbox and the item appears. **Plan** opens the editor pre-filled, and saving removes the item from Inbox.
12. **Theme.** More → Appearance → Light / Dark (web: the sidebar's Light/Dark switch).

Every one of these gives visible feedback (toast, state change, or animation). See [interaction-patterns](interaction-patterns.md).

## Vocabulary

Use these exact terms in code, UI copy, issues and tests. The vocabulary lives in the monorepo root [`GLOSSARY.md`](../../../../GLOSSARY.md), which is the canonical reference (see the root [`docs/agents/domain.md`](../../../../docs/agents/domain.md) for the rules).

## Domain model (from the prototype)

The prototype's in-memory model is the starting point for `packages/domain/src/`. Field names below are the recommended production names. The prototype's short names are in brackets.

```ts
type ISODate = string;          // 'YYYY-MM-DD', the user's local calendar date
type MinutesOfDay = number;     // 0–1439, local wall-clock minutes from midnight

type ActivityKind = 'task' | 'event' | 'routine';
type Repeat = 'never' | 'daily' | 'weekdays' | 'weekly';
type Priority = 'none' | 'low' | 'medium' | 'high';

interface Activity {
  id: string;
  date: ISODate;
  start: MinutesOfDay | null;   // null = unscheduled (tasks only)
  durationMinutes: number;      // [dur] 0 = point in time (e.g. "Rise and shine")
  title: string;
  hue: ActivityHue;             // 'clay' | 'amber' | 'sun' | 'sage' | 'pine' | 'sky' | 'iris' | 'rose' | 'slate'
  icon: IconName;
  kind: ActivityKind;
  done: boolean;
  notes: string;
  subtasks: { id: string; title: string; done: boolean }[]; // [subs: {t}]
  repeat: Repeat;
  priority: Priority;           // tasks only in UI
  labels: string[];             // Work, Personal, Health, Errand, Learning
  location: string;             // events
  projectId: string | null;     // [project]
}

interface Habit {
  id: string; name: string; icon: IconName;
  hue: ActivityColor;                 // a named hue or a custom hex color, as on an activity
  weekdays: number[];                 // its Repeat, 0 = Sunday; at least one
  count: number;                      // 1 is "Once a day"; a count habit has 2 to 20
  reminderTime: MinutesOfDay | null;  // null for no reminder
  createdDate: ISODate;               // nothing before it counts
  deletedDate: ISODate | null;        // soft delete; its check-ins are kept
}
interface CheckIn {            // one row per (habit, date), with a v5 id of that pair
  habitId: string; date: ISODate;
  timesDone: number;           // a day with 0 has no row; kept past a lowered Count, shown capped at requiredCount
  requiredCount: number;       // the Count that date required: done when timesDone reaches it
}

interface Routine { id: string; name: string; icon: IconName; hue: ActivityHue;
  steps: { title: string; minutes: number }[] }                       // [steps: {t, d}]
interface FocusSession {      // written by the phone once when a session ends; the web app writes none in v1
  id: string;
  activityId: string | null;  // null when the session focused on no activity
  sessionDate: ISODate;       // the local date the session ran on
  plannedSeconds: number;     // the length the −5/+5 controls left
  focusedSeconds: number;     // actually focused, excluding paused time; less than planned when ended early
}
interface Goal {
  id: string; title: string;
  icon: IconName;                     // 'target' unless picked
  hue: ActivityColor;                 // a named hue or a custom hex color, as on an activity
  notes: string;                      // '' when there are none
  targetDate: ISODate | null;         // null makes it a Someday goal
  createdDate: ISODate;               // both lists keep creation order
  deletedDate: ISODate | null;        // soft delete; it and its milestones stop listing, the rows are kept
  milestones: { id: string; title: string; done: boolean;  // ordered as added, no due dates of their own
    completedDate: ISODate | null }[];  // null when open, or when finished before dates were recorded
}
interface Project { id: string; name: string; icon: IconName; hue: ActivityHue; deadline: ISODate; description: string;
  milestones: { title: string; date: ISODate; done: boolean }[];
  tasks: { id: string; title: string; status: 'todo' | 'doing' | 'done'; due: ISODate }[] }
interface JournalEntry { date: ISODate; mood: 1 | 2 | 3 | 4 | 5; text: string }
interface InboxItem { id: string; title: string; note: string; createdAt: string }
```

Derived values are computed and never stored:

- Whether a habit is due on a date: it exists then and the date's weekday is one of its weekdays. Check-ins on other dates are kept and ignored.
- A habit's Streak (consecutive done due days; today never breaks it), Longest streak, completion % (the latest 16 weeks) and heatmap, and across habits the Best streak and the all-habits heatmap. All follow the habit's current weekdays.
- Goal progress (completed milestones ÷ total, a whole percent, 0 with none).
- Whether a goal is active or Someday (whether it has a target date), its next milestone (the first unfinished one), and the Goals tab's summary and ring (active goals only).
- Project progress (done tasks ÷ total).
- Daily progress (completed scheduled activities + done habits ÷ scheduled activities + habits due on the date). A partial count isn't done.

Mood labels and hues:

| Mood | Hue |
|---|---|
| 1 Rough | rose |
| 2 Low | amber |
| 3 Okay | slate |
| 4 Good | sage |
| 5 Great | pine |
