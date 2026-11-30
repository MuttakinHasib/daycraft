import { addDays, type ISODate, type MinutesOfDay, weekdayOf } from './calendar';
import { ActivityHue, type ActivityColor } from './activity-hue';
import type { IconName } from './icon-name';
import { DAYCRAFT_NAMESPACE, uuidV5 } from './ids';
import { canonicalDays } from './repeat';

/** The weekdays of a habit that is due every day (weekdayOf numbers, 0 = Sunday): what a new one starts with. */
export const EVERY_DAY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** The Count of a habit that is done with one tap. */
export const ONCE_A_DAY = 1;

/** A recurring behavior with a check-in per date, never an activity and never on the timeline. */
export interface Habit {
  id: string;
  name: string;
  icon: IconName;
  /** A named hue or a custom color, as on an activity. */
  hue: ActivityColor;
  /** The weekdays it is due on, its Repeat: at least one, weekdayOf numbers (0 = Sunday) in order. */
  weekdays: readonly number[];
  /** How many times a due day needs it done: 1 is "Once a day". */
  count: number;
  /** The local time of day to be reminded at, or null for no reminder. */
  reminderTime: MinutesOfDay | null;
  /** The local date the habit was created on; nothing before it counts. */
  createdDate: ISODate;
  /** The local date the habit was deleted on (soft delete); check-ins before it are kept. */
  deletedDate: ISODate | null;
}

/** What creating a habit starts from: everything but what the repository sets. */
export type HabitInput = Pick<Habit, 'name' | 'icon' | 'hue' | 'weekdays' | 'count' | 'reminderTime'>;

/** What editing a habit may change; a field left out stays, and a null reminder time clears it. */
export type HabitChanges = Partial<HabitInput>;

/** A weekday set as a habit stores it: distinct days in order. A habit is always due on some day, so none throws. */
export function habitWeekdays(days: readonly number[]): number[] {
  const weekdays = canonicalDays(days);
  if (weekdays.length === 0) throw new Error('A habit needs at least one weekday');
  return weekdays;
}

/** What the habit sheet edits: every field it writes. */
export type HabitDraft = HabitInput;

/** What the sheet opens with: the habit's own values, or what a new habit starts from. */
export function habitDraftOf(habit?: Habit): HabitDraft {
  if (!habit) {
    return {
      name: '',
      icon: 'leaf',
      hue: ActivityHue.SAGE,
      weekdays: EVERY_DAY,
      count: ONCE_A_DAY,
      reminderTime: null,
    };
  }
  const { name, icon, hue, weekdays, count, reminderTime } = habit;
  return { name, icon, hue, weekdays, count, reminderTime };
}

/** The draft as saving writes it: the name trimmed. */
export function savedHabitDraft(draft: HabitDraft): HabitDraft {
  return { ...draft, name: draft.name.trim() };
}

// Listed field by field, so two equal drafts always compare equal whatever order their keys are in.
function writtenFields(draft: HabitDraft): string {
  const { name, icon, hue, weekdays, count, reminderTime } = savedHabitDraft(draft);
  return JSON.stringify([name, icon, hue, canonicalDays(weekdays), count, reminderTime]);
}

/** Whether the habit sheet holds changes that saving would write. */
export function habitDraftChanged(saved: HabitDraft, draft: HabitDraft): boolean {
  return writtenFields(saved) !== writtenFields(draft);
}

/** The message when the sheet tries to save a habit with no usable name (the prototype's toast). */
export const HABIT_NAME_MESSAGE = 'Name your habit first';

/** The sheet's name rule: a name with no characters that are not spaces is not a name. */
export function validateHabitName(name: string): string | null {
  return name.trim() === '' ? HABIT_NAME_MESSAGE : null;
}

/** A habit exists on a date when it was created on or before it and deleted after it. */
export function habitExistsOn(habit: Habit, date: ISODate): boolean {
  return habit.createdDate <= date && (habit.deletedDate === null || date < habit.deletedDate);
}

/** The check-in's id: the same habit and date always give the same id (ADR-0007). */
export function checkInId(habitId: string, date: ISODate): string {
  return uuidV5(DAYCRAFT_NAMESPACE, `check-in:${habitId}:${date}`);
}

/** A habit is due on a date when it exists then and the date's weekday is one of its weekdays. */
export function habitDueOn(habit: Habit, date: ISODate): boolean {
  return habitExistsOn(habit, date) && habit.weekdays.includes(weekdayOf(date));
}

/** The habits due on the date, in the order given: what Plan's row, daily progress and the summaries count. */
export function dueHabits(habits: readonly Habit[], date: ISODate): Habit[] {
  return habits.filter((habit) => habitDueOn(habit, date));
}

/** What a streak and the completion % read: the dates the habit was done, as of today. */
export interface HabitHistoryInput {
  doneDates: readonly ISODate[];
  today: ISODate;
}

/**
 * Consecutive done due days, counted back from today when today is done and otherwise from the previous due
 * day. Days the habit is not due on neither count nor break it, and it stops at the first missed due day or at
 * the creation date.
 */
export function habitStreak(habit: Habit, { doneDates, today }: HabitHistoryInput): number {
  const done = new Set(doneDates);
  let streak = 0;
  for (let date = today; date >= habit.createdDate; date = addDays(date, -1)) {
    if (!habitDueOn(habit, date)) continue;
    if (done.has(date)) streak += 1;
    else if (date !== today) break;
  }
  return streak;
}

/** The Sunday that starts the 5-week window the heatmap and the completion % read. */
export function windowStartOf({ today }: Pick<HabitHistoryInput, 'today'>): ISODate {
  return addDays(today, -weekdayOf(today) - 28);
}

/** Done due days ÷ due days from the later of the window's first Sunday and creation through today, rounded. */
export function completionPercent(habit: Habit, { doneDates, today }: HabitHistoryInput): number {
  const done = new Set(doneDates);
  const windowStart = windowStartOf({ today });
  let due = 0;
  let doneDue = 0;
  const start = windowStart > habit.createdDate ? windowStart : habit.createdDate;
  for (let date = start; date <= today; date = addDays(date, 1)) {
    if (!habitDueOn(habit, date)) continue;
    due += 1;
    if (done.has(date)) doneDue += 1;
  }
  return due === 0 ? 0 : Math.round((doneDue / due) * 100);
}
