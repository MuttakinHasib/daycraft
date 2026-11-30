import type { Activity } from './activity';
import type { ISODate } from './calendar';
import { dueHabits, isDayDone, type CheckIn, type Habit } from './habit';

/**
 * The activity after its check ring is tapped. Completing it completes every subtask;
 * uncompleting it leaves the subtasks as they are, so their progress is kept.
 */
export function completionToggled(activity: Activity): Activity {
  const done = !activity.done;
  return {
    ...activity,
    done,
    subtasks: done ? activity.subtasks.map((subtask) => ({ ...subtask, done: true })) : activity.subtasks,
  };
}

/** Completed scheduled activities plus done habits over the scheduled activities plus the habits due on the date. */
export interface DailyProgress {
  done: number;
  total: number;
  /** 0–100, rounded. */
  percent: number;
}

/** The date, the habits to pick the due ones from, and check-ins, of which the date's full ones count. */
export interface DailyProgressHabits {
  date: ISODate;
  habits: readonly Habit[];
  checkIns: readonly CheckIn[];
}

export function dailyProgress(activities: readonly Activity[], { date, habits, checkIns }: DailyProgressHabits): DailyProgress {
  const scheduled = activities.filter((activity) => activity.start !== null);
  const due = dueHabits(habits, date);
  const total = scheduled.length + due.length;
  const doneIds = new Set(
    checkIns.filter((checkIn) => checkIn.date === date && isDayDone(checkIn)).map((checkIn) => checkIn.habitId),
  );
  const done = scheduled.filter((activity) => activity.done).length + due.filter((habit) => doneIds.has(habit.id)).length;
  return { done, total, percent: total === 0 ? 0 : Math.round((done / total) * 100) };
}
