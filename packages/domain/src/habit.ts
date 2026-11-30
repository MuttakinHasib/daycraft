import { addDays, type ISODate, type MinutesOfDay, weekdayOf, weekOf } from './calendar';
import { ActivityHue, type ActivityColor } from './activity-hue';
import type { IconName } from './icon-name';
import { DAYCRAFT_NAMESPACE, uuidV5 } from './ids';
import { canonicalDays, weekdaySetSummary } from './repeat';
import { formatClock } from './timeline/format';

/** The weekdays of a habit that is due every day (weekdayOf numbers, 0 = Sunday): what a new one starts with. */
export const EVERY_DAY: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** The Count of a habit that is done with one tap. */
export const ONCE_A_DAY = 1;

/** The range of a count habit's Count. */
export const MIN_COUNT = 2;
export const MAX_COUNT = 20;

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

/** A Count as a habit stores it: once a day, or 2 to 20 times. Anything else throws. */
export function habitCount(count: number): number {
  if (!Number.isInteger(count) || count < ONCE_A_DAY || count > MAX_COUNT) {
    throw new Error(`A habit's Count is ${ONCE_A_DAY} to ${MAX_COUNT}, not ${count}`);
  }
  return count;
}

/** A count habit's times per day one step up or down, kept from 2 to 20. */
export function steppedCount(count: number, by: 1 | -1): number {
  return Math.min(MAX_COUNT, Math.max(MIN_COUNT, count + by));
}

/** What the sheet opens with: the habit's own values, or what a new habit starts from. The sheet edits every one. */
export function habitDraftOf(habit?: Habit): HabitInput {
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
export function savedHabitDraft(draft: HabitInput): HabitInput {
  return { ...draft, name: draft.name.trim() };
}

// Listed field by field, so two equal drafts always compare equal whatever order their keys are in.
function writtenFields(draft: HabitInput): string {
  const { name, icon, hue, weekdays, count, reminderTime } = savedHabitDraft(draft);
  return JSON.stringify([name, icon, hue, canonicalDays(weekdays), count, reminderTime]);
}

/** Whether the habit sheet holds changes that saving would write. */
export function habitDraftChanged(saved: HabitInput, draft: HabitInput): boolean {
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

/** The first date any of the habits was created on: no check-in is older. Undefined without a habit. */
export function earliestCreatedDate(habits: readonly Habit[]): ISODate | undefined {
  return habits.map((habit) => habit.createdDate).sort()[0];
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

/** A date to check a habit in on, and the day it is now. */
export interface CheckInDateInput {
  date: ISODate;
  today: ISODate;
}

/** Check-ins are allowed on a live habit's due dates, up to today. A deleted habit is read-only. */
export function canCheckInHabit(habit: Habit, { date, today }: CheckInDateInput): boolean {
  return habit.deletedDate === null && date <= today && habitDueOn(habit, date);
}

/** A habit's setup in one line: its Repeat, and the reminder time when it has one. */
export function habitScheduleLine({ weekdays, reminderTime }: Pick<Habit, 'weekdays' | 'reminderTime'>): string {
  const repeat = weekdaySetSummary(weekdays);
  return reminderTime === null ? repeat : `${repeat} · Reminder ${formatClock(reminderTime)}`;
}

/** `1 day`, `5 days`: how long a streak is, where the number stands on its own. */
export function dayCount(days: number): string {
  return days === 1 ? '1 day' : `${days} days`;
}

/** How far a habit got on one date: the times it was done, and the count that date requires. */
export interface HabitDay {
  timesDone: number;
  requiredCount: number;
}

/**
 * A habit's stored record for one date. A date with none has not been done at all. After the Count is lowered it can
 * keep more times done than it requires; `habitDayOn` gives the number to show.
 */
export interface CheckIn extends HabitDay {
  habitId: string;
  date: ISODate;
}

/**
 * A habit's day from the date's check-in, which keeps the count it required; with none, the current Count applies.
 * The times done are capped at the required count: the day as it is shown, compared and changed.
 */
export function habitDayOn(habit: Pick<Habit, 'count'>, checkIn: HabitDay | undefined): HabitDay {
  if (!checkIn) return { timesDone: 0, requiredCount: habit.count };
  const { timesDone, requiredCount } = checkIn;
  return { timesDone: Math.min(timesDone, requiredCount), requiredCount };
}

/** A date, and check-ins to find a habit's among. They may hold other habits and dates. */
export interface HabitDayQuery {
  checkIns: readonly CheckIn[];
  date: ISODate;
}

/** `habitDayOn` for a habit and date, from check-ins not yet narrowed to them. */
export function habitDayAt(habit: Pick<Habit, 'id' | 'count'>, { checkIns, date }: HabitDayQuery): HabitDay {
  return habitDayOn(
    habit,
    checkIns.find((checkIn) => checkIn.habitId === habit.id && checkIn.date === date),
  );
}

/** A day is done only when the full required count is reached. */
export function isDayDone({ timesDone, requiredCount }: HabitDay): boolean {
  return timesDone >= requiredCount;
}

/** The dates of the done check-ins, in the order given; partial ones are left out. */
export function doneDatesOf(checkIns: readonly CheckIn[]): ISODate[] {
  return checkIns.filter(isDayDone).map((checkIn) => checkIn.date);
}

/** The ids of the habits done in full on each date. A date with none has no entry. */
export function doneIdsByDate(checkIns: readonly CheckIn[]): Map<ISODate, Set<string>> {
  const byDate = new Map<ISODate, Set<string>>();
  for (const checkIn of checkIns) {
    if (!isDayDone(checkIn)) continue;
    const ids = byDate.get(checkIn.date);
    if (ids) ids.add(checkIn.habitId);
    else byDate.set(checkIn.date, new Set([checkIn.habitId]));
  }
  return byDate;
}

/** The day, as `habitDayOn` gives it, with one more, never past the required count. */
export function dayWithOneMore({ timesDone, requiredCount }: HabitDay): HabitDay {
  return { timesDone: Math.min(timesDone + 1, requiredCount), requiredCount };
}

/** The day, as `habitDayOn` gives it, with one less, never below zero. A day at zero has no check-in. */
export function dayWithOneLess({ timesDone, requiredCount }: HabitDay): HabitDay {
  return { timesDone: Math.max(timesDone - 1, 0), requiredCount };
}

/**
 * A check-in's day under a new Count, which today's takes at once. The times done are kept, past a lowered Count too,
 * so raising it again brings them back.
 */
export function dayWithCount({ timesDone }: HabitDay, count: number): HabitDay {
  return { timesDone, requiredCount: count };
}

/** What a tap on a habit's check control does. */
export const HabitTap = {
  ADD: 'add',
  REMOVE: 'remove',
  NONE: 'none',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type HabitTap = (typeof HabitTap)[keyof typeof HabitTap];

/**
 * A once-a-day day checks in and out. A count day gains one until it is full, and then a tap does nothing, so an
 * extra tap cannot wipe it. The date's required count decides which of the two it is.
 */
export function habitTapOn(day: HabitDay): HabitTap {
  if (!isDayDone(day)) return HabitTap.ADD;
  return day.requiredCount === ONCE_A_DAY ? HabitTap.REMOVE : HabitTap.NONE;
}

/** A current streak in words, as the Habits tab's rows show it. */
export function habitStreakLine(streak: number): string {
  return streak === 0 ? 'Start a streak' : `${streak} day streak`;
}

/** What a screen reader hears on a habit's check control: the name, a count day's count, and the state. */
export function habitControlLabel(name: string, day: HabitDay): string {
  const count = day.requiredCount > ONCE_A_DAY ? `, ${day.timesDone} of ${day.requiredCount}` : '';
  return `${name}${count}, ${isDayDone(day) ? 'done' : 'not done yet'}`;
}

/** What a screen reader hears a tap on the check control will do; nothing for a full count, which it leaves alone. */
export function habitTapHint(day: HabitDay): string | undefined {
  const tap = habitTapOn(day);
  if (tap === HabitTap.NONE) return undefined;
  if (tap === HabitTap.REMOVE) return 'Unchecks';
  return day.requiredCount === ONCE_A_DAY ? 'Checks in' : 'Adds one';
}

/** The toast after a tap, from the day it left. */
export function habitTapMessage(name: string, day: HabitDay): string {
  if (isDayDone(day)) return `${name} · checked in`;
  return day.timesDone === 0 ? `${name} · unchecked` : `${name} · ${day.timesDone} of ${day.requiredCount}`;
}

/** What the streaks read: the habit's check-ins, as of today. */
export interface HabitHistoryInput {
  checkIns: readonly CheckIn[];
  today: ISODate;
}

/**
 * Consecutive done due days, counted back from today when today is done and otherwise from the previous due
 * day. Days the habit is not due on neither count nor break it, and it stops at the first missed due day or at
 * the creation date.
 */
export function habitStreak(habit: Habit, { checkIns, today }: HabitHistoryInput): number {
  const done = new Set(doneDatesOf(checkIns));
  let streak = 0;
  for (let date = today; date >= habit.createdDate; date = addDays(date, -1)) {
    if (!habitDueOn(habit, date)) continue;
    if (done.has(date)) streak += 1;
    else if (date !== today) break;
  }
  return streak;
}

/** The longest run of consecutive done due days since creation, by the weekdays the habit has now. */
export function longestStreak(habit: Habit, { checkIns, today }: HabitHistoryInput): number {
  const done = new Set(doneDatesOf(checkIns));
  let longest = 0;
  let run = 0;
  for (let date = habit.createdDate; date <= today; date = addDays(date, 1)) {
    if (!habitDueOn(habit, date)) continue;
    run = done.has(date) ? run + 1 : 0;
    if (run > longest) longest = run;
  }
  return longest;
}

/** The Sunday-to-Saturday weeks, the current one last, that completion % covers and a heatmap shows at once. */
export const HISTORY_WEEKS = 16;

/** The Sunday the latest HISTORY_WEEKS weeks start on. */
export function historyWindowStart(today: ISODate): ISODate {
  return addDays(weekOf(today)[0] ?? today, -7 * (HISTORY_WEEKS - 1));
}

/**
 * Done due days over due days, 0–100 and rounded, in the latest 16 Sunday-to-Saturday weeks: from the later of
 * their start and the creation date through today, today included. With no due day it is 0.
 */
export function completionPercent(habit: Habit, { checkIns, today }: HabitHistoryInput): number {
  const done = new Set(doneDatesOf(checkIns));
  const windowStart = historyWindowStart(today);
  let due = 0;
  let completed = 0;
  for (let date = habit.createdDate > windowStart ? habit.createdDate : windowStart; date <= today; date = addDays(date, 1)) {
    if (!habitDueOn(habit, date)) continue;
    due += 1;
    if (done.has(date)) completed += 1;
  }
  return due === 0 ? 0 : Math.round((completed / due) * 100);
}

/** Check-ins by the habit they belong to. A habit with none has no entry. */
function checkInsByHabit(checkIns: readonly CheckIn[]): Map<string, CheckIn[]> {
  const grouped = new Map<string, CheckIn[]>();
  for (const checkIn of checkIns) {
    const own = grouped.get(checkIn.habitId);
    if (own) own.push(checkIn);
    else grouped.set(checkIn.habitId, [checkIn]);
  }
  return grouped;
}

/** The habit holding the Best streak, and how many days it is. */
export interface BestStreak {
  habit: Habit;
  streak: number;
}

/**
 * The highest current streak among the live habits; `checkIns` are every habit's. A tie goes to the habit created
 * first, and between two created the same day to the one given first (the repository lists them in creation
 * order). Null when every streak is zero.
 */
export function bestStreak(habits: readonly Habit[], { checkIns, today }: HabitHistoryInput): BestStreak | null {
  const grouped = checkInsByHabit(checkIns);
  let best: BestStreak | null = null;
  for (const habit of habits) {
    if (habit.deletedDate !== null) continue;
    const streak = habitStreak(habit, { checkIns: grouped.get(habit.id) ?? [], today });
    if (streak === 0) continue;
    const older = best !== null && streak === best.streak && habit.createdDate < best.habit.createdDate;
    if (best === null || streak > best.streak || older) best = { habit, streak };
  }
  return best;
}

/** `Best streak: Read · 12 days`. */
export function bestStreakLine({ habit, streak }: BestStreak): string {
  return `Best streak: ${habit.name} · ${dayCount(streak)}`;
}
