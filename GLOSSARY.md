# Daycraft

Daycraft is a calm personal planner whose center is the **Plan timeline**: a vertical day made of colored capsules on a spine. Tasks, events, habits, routines, goals, projects, focus and journal all feed the timeline rather than competing with it.

> One copy for the whole monorepo: `apps/mobile`, `apps/web` and future apps and packages all use these terms. How to use this vocabulary: [docs/agents/domain.md](docs/agents/domain.md).

## Language

### The timeline

**Plan**:
The main tab and module: the timeline for the selected date, with its week strip, progress ring and habit row.
_Avoid_: Today (for the screen), Calendar, day view

**Timeline**:
The vertical, time-proportional day of capsules on a spine, shown in Plan.

**Today**:
The current calendar date only, as in the Today chip, the Today filter and "Add to today".
_Avoid_: using it as the name of the Plan screen

**Activity**:
Anything placed on a day: a task, an event, or a routine instance.
_Avoid_: item, entry, block (in code)

**Capsule**:
The pill-shaped visual an activity takes on the timeline.
_Avoid_: bubble, card

**Spine**:
The vertical line connecting the day's capsules.
_Avoid_: rail, track

**Neck**:
The liquid meniscus connecting a timeline capsule to the spine. Always present; stretches while dragging, settles on release.
_Avoid_: band, string, tail

**Free time**:
Unscheduled time between activities on the timeline.
_Avoid_: empty slot (UI), hole

**Now line**:
The current-time indicator on the timeline.
_Avoid_: red line, cursor

**Day edges**:
When a person's day starts and ends, set in onboarding as two daily routines, Rise and shine and Wind down. Not stored apart from those routines; the timeline itself runs from the day's first activity to its last.
_Avoid_: day limits, working hours, Wake up and Bedtime (as anchors)

**Activity sheet**:
The one sheet that creates, shows and edits a task or event. It opens ready to edit; there is no separate view or edit screen.
_Avoid_: detail sheet, editor, edit screen

**Unscheduled**:
A task with a date but no start time; shown as "Anytime" in the create and activity sheets.
_Avoid_: backlog

### Kinds of activity

**Task**:
A responsibility that can be completed; may be unscheduled.
_Avoid_: todo

**Event**:
A commitment at a fixed time, optionally with a location; never unscheduled.
_Avoid_: appointment (in code)

**Routine**:
A reusable sequence of steps; added to a day as one activity whose subtasks are the steps.
_Avoid_: template

**Steps**:
The timed lines that make up a routine.
_Avoid_: subtasks

**Subtask**:
A checklist line inside an activity.
_Avoid_: step (steps belong to routines)

**Habit**:
A recurring behavior that is due on its Repeat weekdays (at least one), with a check-in per date. A day is done after at least one tap. A habit has no limit on how many times it can be done in a day.
_Avoid_: streak (the streak is derived), count habit, one-tap habit

**Check-in**:
A habit's record for one date: how many times it was done that day. Any day with at least one time done is done.

**Times done**:
How many times a habit was tapped on one date. Each tap adds one; a long-press removes one, and the number never goes below zero.
_Avoid_: count, target, goal

**Inbox item**:
A raw capture in the Inbox, not yet an activity.
_Avoid_: note

**Priority**:
A task's importance: none, low, medium or high. Removed from the UI for now — the stored field stays so it can return.
_Avoid_: importance

**Label**:
A grouping name on an activity (Work, Personal, Health, Errand, Learning). Removed from the UI for now — the stored field stays so it can return.
_Avoid_: category

**Repeat**:
The weekdays an activity or habit comes back on. An activity with no weekdays never repeats.
_Avoid_: recurrence rule (in UI)

**Occurrence**:
One dated activity created from a repeating activity. Changing it asks whether the change is for this task only, all future tasks or all tasks; completing it is always for that date only.
_Avoid_: instance (in code)

**Streak**:
The run of consecutive due days on which a habit was done. A day outside its Repeat neither counts nor breaks it, today never breaks it, and time before the habit existed does not count. Always derived, never stored.

**Longest streak**:
The longest Streak one habit has ever had.

**Best streak**:
The highest current Streak among the habits that haven't been deleted.

**Daily progress**:
Completed scheduled activities plus done habits, divided by the scheduled activities plus habits due on the date. Derived.

**Focus session**:
A timed run of attention on one activity, or on none, recorded once when it ends. Started from Focus itself.
_Avoid_: pomodoro

### Longer horizons

**Goal**:
Long-term direction made of milestones, known by its hue, icon and name. It never sits on the timeline.

**Target date**:
A goal's date by which it should be reached.
_Avoid_: deadline (that is a project's), due date

**Active goal**:
A goal with a target date.

**Someday goal**:
A goal with no target date. Giving it one makes it active; no one marks a goal as someday.
_Avoid_: backlog, draft, idea

**Notes** (goal):
Free text on a goal.
_Avoid_: description

**Milestone**:
A completion marker on a goal or a project. A goal's milestone has no due date of its own; it remembers the day it was completed.

**Next milestone**:
A goal's first milestone, in order, that is not yet completed.

**Project**:
Related work with a deadline, tracked as a list or a board.

**Journal entry**:
A dated reflection with a mood and free text.

**Mood**:
A journal entry's rating from 1 (Rough) to 5 (Great); each level has a hue.

### First run

**Splash**:
The launch animation in which the logo builds itself, shown on every launch.
_Avoid_: launch screen (that is the plain native background under it)

**Onboarding**:
The screens shown once per device before the first Plan: the intro, then setup steps that create the day edges routines, daily habits and one task. Never named in UI copy.
_Avoid_: tutorial, walkthrough, welcome

### Color

**Hue**:
The color an activity is tinted with: one of the nine named activity colors, or a custom color the person picks.
_Avoid_: color, theme color
