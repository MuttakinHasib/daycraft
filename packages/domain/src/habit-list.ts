import type { ISODate } from './calendar';
import { dailyProgress, type DailyProgress } from './completion';
import { dueHabits, habitDueOn, habitExistsOn, type CheckIn, type Habit } from './habit';
import { dateTitle, formatRelativeDate, formatShortDate } from './timeline/format';

/** The date the Habits tab shows, the day it is now, and check-ins, of which the date's full ones count. */
export interface HabitListDayInput {
  date: ISODate;
  today: ISODate;
  checkIns: readonly CheckIn[];
}

/** What the Habits tab shows for one date. */
export interface HabitListDay {
  /** The habits due on the date, deleted ones included on the dates they existed, in the order given. */
  due: Habit[];
  /** The live habits that existed on the date and are not due on it: "Not today". */
  notDue: Habit[];
  /** Done habits over the habits due. */
  progress: DailyProgress;
  /** The line under the date title: `Tuesday · Today · 3 of 5 habits done`. */
  subline: string;
  /** What the progress ring reads to a screen reader. */
  ringLabel: string;
  /** The label over the due habits: `Today · 3 of 5 done`, or just the day when nothing is due. */
  sectionLabel: string;
  /** What stands in the list's place when nothing is due. */
  nothingDueLine: string;
}

/** The Habits tab's day. A deleted habit is only history, so it is never listed on a day it was off. */
export function habitListDay(habits: readonly Habit[], { date, today, checkIns }: HabitListDayInput): HabitListDay {
  const due = dueHabits(habits, date);
  const notDue = habits.filter(
    (habit) => habit.deletedDate === null && habitExistsOn(habit, date) && !habitDueOn(habit, date),
  );
  const progress = dailyProgress([], { date, habits: due, checkIns });
  const { done, total, percent } = progress;
  const counted = `${done} of ${total} ${total === 1 ? 'habit' : 'habits'} done`;
  const summary = total === 0 ? 'No habits due' : counted;
  const sectionDay = date === today ? 'Today' : formatShortDate(date);
  return {
    due,
    notDue,
    progress,
    subline: `${dateTitle(date).weekday} · ${formatRelativeDate(date, today)} · ${summary}`,
    ringLabel: `${percent} percent, ${total === 0 ? 'no habits due' : counted}`,
    sectionLabel: total === 0 ? sectionDay : `${sectionDay} · ${done} of ${total} done`,
    nothingDueLine: date === today ? 'No habits due today.' : 'No habits due on this day.',
  };
}
