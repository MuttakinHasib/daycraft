import {
  checkInId,
  dayWithCount,
  dayWithOneLess,
  dayWithOneMore,
  habitCount,
  habitDayOn,
  habitWeekdays,
  todayISO,
  type CheckIn,
  type Habit,
  type HabitChanges,
  type HabitDay,
  type HabitInput,
  type ISODate,
} from '@daycraft/domain';
import { and, asc, eq, gt, gte, isNull, lte, or } from 'drizzle-orm';

import { type AppDatabase } from './activity-repository';
import { habit, habitCheckIn, type HabitCheckInRow, type HabitRow } from './schema';

// The only way screens touch habit data. Inputs and outputs are domain types; rows never leave this file.

export interface RepositoryDeps {
  newId: () => string;
  now: () => Date;
}

type Listener = () => void;

/** What a new habit's row is made from. */
interface NewRow {
  input: HabitInput;
  createdDate: ISODate;
  /** An ISO instant: what the lists order habits by. */
  createdAt: string;
}

/** A habit and date, and which way their day changes. */
interface DayChange {
  habitId: string;
  date: ISODate;
  change: (day: HabitDay) => HabitDay;
}

/** The day a habit's check-in for a date is written with. */
interface DayWrite {
  habitId: string;
  date: ISODate;
  day: HabitDay;
}

function toCheckIn(row: HabitCheckInRow): CheckIn {
  return {
    habitId: row.habitId,
    date: row.checkInDate as ISODate,
    timesDone: row.timesDone,
    requiredCount: row.requiredCount,
  };
}

function toHabit(row: HabitRow): Habit {
  return {
    id: row.id,
    name: row.name,
    icon: row.icon as Habit['icon'],
    hue: row.hue as Habit['hue'],
    weekdays: JSON.parse(row.weekdays) as number[],
    count: row.count,
    reminderTime: row.reminderMinute,
    createdDate: row.createdDate as ISODate,
    deletedDate: (row.deletedDate as ISODate | null) ?? null,
  };
}

export interface HabitRepository {
  create(input: HabitInput): Habit;
  /** Live habits (not deleted) in creation order. */
  listLiveHabits(): Habit[];
  /** Every habit, deleted ones included, in creation order: what the all-habits heatmap reads. */
  listAllHabits(): Habit[];
  /** The habits that existed on the date (created on or before it, deleted after it), in creation order. */
  readHabitsOn(date: ISODate): Habit[];
  /** One habit by id, or null when it is gone. */
  readHabit(id: string): Habit | null;
  /**
   * Applies the changes to the habit; the streak is re-derived from the check-ins, which stay. A changed Count
   * reaches today's check-in at once; earlier ones keep the count they required.
   */
  update(id: string, changes: HabitChanges): Habit;
  /** Soft delete: the habit leaves today onward; its check-ins are kept for the dates it existed. */
  remove(id: string): void;
  /**
   * Writes onboarding's chosen habits inside the transaction the caller opened (the one that saves the routines
   * and the task), each created on `date`, in the order given. The listeners are called before the caller commits.
   */
  createOnboardingHabits(input: { habits: readonly HabitInput[]; date: ISODate; tx: AppDatabase }): void;
  /**
   * Does the habit once more on the date, never past the count the date requires: a full day is left alone. A
   * date's first check-in requires the habit's current Count, and its id is derived, so a date has one row.
   * Returns the day as it now is.
   */
  addOne(habitId: string, date: ISODate): HabitDay;
  /** Takes one back from the date; reaching zero removes the check-in. Returns the day as it now is. */
  removeOne(habitId: string, date: ISODate): HabitDay;
  /** One habit's check-ins, oldest first. */
  readCheckIns(habitId: string): CheckIn[];
  /** Every habit's check-in on the date. */
  readCheckInsOn(date: ISODate): CheckIn[];
  /** Every habit's check-ins on `from` and later: what reminders skip done days by, and the all-habits history. */
  readCheckInsFrom(from: ISODate): CheckIn[];
  /** Calls `listener` after every write. Returns the function that stops it. */
  subscribe(listener: Listener): () => void;
}

export function createHabitRepository(db: AppDatabase, deps: RepositoryDeps): HabitRepository {
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());

  const newRow = ({ input, createdDate, createdAt }: NewRow): HabitRow => {
    return {
      id: deps.newId(),
      name: input.name,
      icon: input.icon,
      hue: input.hue,
      weekdays: JSON.stringify(habitWeekdays(input.weekdays)),
      count: habitCount(input.count),
      reminderMinute: input.reminderTime,
      createdDate,
      deletedDate: null,
      createdAt,
      updatedAt: createdAt,
      deletedAt: null,
    };
  };

  const findHabit = (id: string): Habit | null => {
    const row = db.select().from(habit).where(eq(habit.id, id)).get();
    return row ? toHabit(row as HabitRow) : null;
  };

  const findCheckIn = (habitId: string, date: ISODate): HabitCheckInRow | undefined =>
    db
      .select()
      .from(habitCheckIn)
      .where(eq(habitCheckIn.id, checkInId(habitId, date)))
      .get() as HabitCheckInRow | undefined;

  // Inserts or updates the date's one row. A day at zero has no row.
  const writeDay = ({ habitId, date, day }: DayWrite) => {
    const id = checkInId(habitId, date);
    if (day.timesDone === 0) {
      db.delete(habitCheckIn).where(eq(habitCheckIn.id, id)).run();
      return;
    }
    const now = deps.now().toISOString();
    const values = { timesDone: day.timesDone, requiredCount: day.requiredCount, updatedAt: now };
    db.insert(habitCheckIn)
      .values({ id, habitId, checkInDate: date, createdAt: now, deletedAt: null, ...values })
      .onConflictDoUpdate({ target: habitCheckIn.id, set: values })
      .run();
  };

  // Nothing is written, and nobody is told, when the day stays as it was.
  const changeDay = ({ habitId, date, change }: DayChange): HabitDay => {
    const found = findHabit(habitId);
    if (!found) throw new Error(`No habit ${habitId}`);
    const day = habitDayOn(found, findCheckIn(habitId, date));
    const next = change(day);
    if (next.timesDone !== day.timesDone) {
      writeDay({ habitId, date, day: next });
      notify();
    }
    return next;
  };

  return {
    create(input) {
      const now = deps.now();
      const row = newRow({ input, createdDate: todayISO(now), createdAt: now.toISOString() });
      db.insert(habit).values(row).run();
      notify();
      return toHabit(row);
    },

    listLiveHabits() {
      return db
        .select()
        .from(habit)
        .where(isNull(habit.deletedAt))
        .orderBy(asc(habit.createdAt), asc(habit.id))
        .all()
        .map(toHabit);
    },

    listAllHabits() {
      return db.select().from(habit).orderBy(asc(habit.createdAt), asc(habit.id)).all().map(toHabit);
    },

    readHabitsOn(date) {
      return db
        .select()
        .from(habit)
        .where(and(lte(habit.createdDate, date), or(isNull(habit.deletedDate), gt(habit.deletedDate, date))))
        .orderBy(asc(habit.createdAt), asc(habit.id))
        .all()
        .map(toHabit);
    },

    readHabit: findHabit,

    update(id, changes) {
      const now = deps.now().toISOString();
      const values: Partial<HabitRow> = { updatedAt: now };
      if (changes.name !== undefined) values.name = changes.name;
      if (changes.icon !== undefined) values.icon = changes.icon;
      if (changes.hue !== undefined) values.hue = changes.hue;
      if (changes.weekdays !== undefined) values.weekdays = JSON.stringify(habitWeekdays(changes.weekdays));
      if (changes.count !== undefined) values.count = habitCount(changes.count);
      if (changes.reminderTime !== undefined) values.reminderMinute = changes.reminderTime;
      const { count } = changes;
      db.transaction(() => {
        const countBefore = findHabit(id)?.count;
        db.update(habit).set(values).where(eq(habit.id, id)).run();
        if (count === undefined || count === countBefore) return;
        const today = todayISO(deps.now());
        const checkIn = findCheckIn(id, today);
        if (checkIn) writeDay({ habitId: id, date: today, day: dayWithCount(checkIn, count) });
      });
      notify();
      return findHabit(id) as Habit;
    },

    remove(id) {
      const now = deps.now();
      db.update(habit)
        .set({ deletedDate: todayISO(now), deletedAt: now.toISOString(), updatedAt: now.toISOString() })
        .where(eq(habit.id, id))
        .run();
      notify();
    },

    addOne(habitId, date) {
      return changeDay({ habitId, date, change: dayWithOneMore });
    },

    removeOne(habitId, date) {
      return changeDay({ habitId, date, change: dayWithOneLess });
    },

    readCheckIns(habitId) {
      return db
        .select()
        .from(habitCheckIn)
        .where(eq(habitCheckIn.habitId, habitId))
        .orderBy(asc(habitCheckIn.checkInDate))
        .all()
        .map((row) => toCheckIn(row as HabitCheckInRow));
    },

    readCheckInsOn(date) {
      return db
        .select()
        .from(habitCheckIn)
        .where(eq(habitCheckIn.checkInDate, date))
        .all()
        .map((row) => toCheckIn(row as HabitCheckInRow));
    },

    readCheckInsFrom(from) {
      return db
        .select()
        .from(habitCheckIn)
        .where(gte(habitCheckIn.checkInDate, from))
        .all()
        .map((row) => toCheckIn(row as HabitCheckInRow));
    },

    createOnboardingHabits({ habits, date, tx }) {
      const start = deps.now().getTime();
      // A millisecond apart: habits list by creation time, and ids made in one millisecond have no order of their own.
      for (const [index, input] of habits.entries()) {
        const createdAt = new Date(start + index).toISOString();
        tx.insert(habit).values(newRow({ input, createdDate: date, createdAt })).run();
      }
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
