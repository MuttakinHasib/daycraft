import { addDays, daysBetween, type ISODate, weekOf } from './calendar';
import {
  dueHabits,
  habitDueOn,
  habitExistsOn,
  HISTORY_WEEKS,
  historyWindowStart,
  isDayDone,
  type CheckIn,
  type Habit,
  type HabitHistoryInput,
} from './habit';

/** What one day of a heatmap shows. */
export const HeatmapCell = {
  /** In the future, or before the habit (or the first habit) was created: nothing is drawn. */
  EMPTY: 'empty',
  /** Nothing was due. */
  DAY_OFF: 'day-off',
  /** Due, and none of it done. */
  MISSED: 'missed',
  /** Under half done. */
  PARTIAL_LOW: 'partial-low',
  /** Half or more done, short of full. */
  PARTIAL_HIGH: 'partial-high',
  FULL: 'full',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type HeatmapCell = (typeof HeatmapCell)[keyof typeof HeatmapCell];

export interface HeatmapDay {
  date: ISODate;
  cell: HeatmapCell;
}

export interface Heatmap {
  /** Sunday-to-Saturday weeks, oldest first, ending with today's; never fewer than HISTORY_WEEKS. */
  weeks: HeatmapDay[][];
  /** The latest HISTORY_WEEKS weeks in one sentence, which a screen reader hears instead of the cells. */
  summary: string;
}

/** How much of a date was done, of how much it asked for. Nothing asked is a day off. */
interface DayShare {
  done: number;
  required: number;
}

/** A heatmap's days: the first one that can hold anything, what each asked for, and whose history it is. */
interface HeatmapSource {
  subject: string;
  /** The word for a fully done day in the summary. */
  doneWords: string;
  first: ISODate;
  today: ISODate;
  /** The date's share, or null when the date is outside the history, so the cell is empty. */
  shareOn: (date: ISODate) => DayShare | null;
}

function cellOf(share: DayShare | null): HeatmapCell {
  if (share === null) return HeatmapCell.EMPTY;
  const { done, required } = share;
  if (required === 0) return HeatmapCell.DAY_OFF;
  if (done === 0) return HeatmapCell.MISSED;
  if (done >= required) return HeatmapCell.FULL;
  return done * 2 < required ? HeatmapCell.PARTIAL_LOW : HeatmapCell.PARTIAL_HIGH;
}

/** Every week from the first date's, or the latest HISTORY_WEEKS when that reaches further back, to today's. */
function weeksOf({ first, today, shareOn }: HeatmapSource): HeatmapDay[][] {
  const windowStart = historyWindowStart(today);
  const firstSunday = weekOf(first)[0] ?? first;
  const start = firstSunday < windowStart ? firstSunday : windowStart;
  const count = Math.floor(daysBetween(start, today) / 7) + 1;
  return Array.from({ length: count }, (_, week) => {
    const sunday = addDays(start, week * 7);
    return weekOf(sunday).map((date) => ({ date, cell: cellOf(date < first || date > today ? null : shareOn(date)) }));
  });
}

function summaryOf(weeks: HeatmapDay[][], { subject, doneWords }: HeatmapSource): string {
  const cells = weeks.slice(-HISTORY_WEEKS).flatMap((week) => week.map((day) => day.cell));
  const count = (...kinds: HeatmapCell[]) => cells.filter((cell) => kinds.includes(cell)).length;
  const full = count(HeatmapCell.FULL);
  const partial = count(HeatmapCell.PARTIAL_LOW, HeatmapCell.PARTIAL_HIGH);
  const due = full + partial + count(HeatmapCell.MISSED);
  const lead = `${subject} history, last ${HISTORY_WEEKS} weeks:`;
  if (due === 0) return `${lead} no due days.`;
  const partly = partial === 0 ? '' : `, partly done on ${partial}`;
  return `${lead} ${doneWords} on ${full} of ${due} due ${due === 1 ? 'day' : 'days'}${partly}.`;
}

function heatmapOf(source: HeatmapSource): Heatmap {
  const weeks = weeksOf(source);
  return { weeks, summary: summaryOf(weeks, source) };
}

/**
 * One habit's history from its own check-ins: each due day's times done over the count that date required, so a
 * once-a-day day is only missed or full. A deleted habit's days are empty from the day it was deleted.
 */
export function habitHeatmap(habit: Habit, { checkIns, today }: HabitHistoryInput): Heatmap {
  const byDate = new Map(checkIns.map((checkIn) => [checkIn.date, checkIn]));
  return heatmapOf({
    subject: habit.name,
    doneWords: 'done',
    first: habit.createdDate,
    today,
    shareOn: (date) => {
      if (!habitExistsOn(habit, date)) return null;
      if (!habitDueOn(habit, date)) return { done: 0, required: 0 };
      const checkIn = byDate.get(date);
      if (!checkIn) return { done: 0, required: 1 };
      return { done: checkIn.timesDone, required: checkIn.requiredCount };
    },
  });
}

/** The ids of the habits done in full on each date. */
function doneIdsByDate(checkIns: readonly CheckIn[]): Map<ISODate, Set<string>> {
  const byDate = new Map<ISODate, Set<string>>();
  for (const checkIn of checkIns) {
    if (!isDayDone(checkIn)) continue;
    const ids = byDate.get(checkIn.date);
    if (ids) ids.add(checkIn.habitId);
    else byDate.set(checkIn.date, new Set([checkIn.habitId]));
  }
  return byDate;
}

/**
 * All habits together, from every habit's check-ins: each day's done habits over the habits due, those deleted
 * since included on the dates they existed. It starts at the earliest creation. Null when no habit has existed on
 * any day, so there is no history to show.
 */
export function allHabitsHeatmap(habits: readonly Habit[], { checkIns, today }: HabitHistoryInput): Heatmap | null {
  const existed = habits.filter((habit) => habitExistsOn(habit, habit.createdDate));
  const [earliest] = existed.map((habit) => habit.createdDate).sort();
  if (earliest === undefined) return null;
  const doneIds = doneIdsByDate(checkIns);
  return heatmapOf({
    subject: 'All habits',
    doneWords: 'all done',
    first: earliest,
    today,
    shareOn: (date) => {
      const due = dueHabits(existed, date);
      const done = doneIds.get(date);
      return { done: due.filter((habit) => done?.has(habit.id)).length, required: due.length };
    },
  });
}
