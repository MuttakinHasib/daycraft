import { getRandomBytes } from 'expo-crypto';

import { HabitTap, uuidV7, type CheckIn, type Habit, type HabitDay, type ISODate } from '@daycraft/domain';

import { database } from '@/data/database';
import { createHabitRepository } from './habit-repository';
import { useLive } from '@/data/use-live';

interface TapCheckInInput {
  habit: Habit;
  date: ISODate;
  tap: HabitTap;
}

/** The app's habit repository: every read and write of habits and check-ins goes through it. */
export const habitRepository = createHabitRepository(database, {
  newId: () => uuidV7(getRandomBytes(10), Date.now()),
  now: () => new Date(),
});

/** Live habits in creation order. */
export function useHabits(): Habit[] {
  return useLive({ read: () => habitRepository.listLiveHabits(), key: 'habits', repository: habitRepository });
}

/** Every habit, deleted ones included, in creation order. */
export function useAllHabits(): Habit[] {
  return useLive({ read: () => habitRepository.listAllHabits(), key: 'all-habits', repository: habitRepository });
}

/** The habits that existed on the date, for Plan's row on that date. */
export function useHabitsOn(date: ISODate): Habit[] {
  return useLive({ read: () => habitRepository.readHabitsOn(date), key: `habits:${date}`, repository: habitRepository });
}

/** Every habit's check-in on the date. */
export function useCheckInsOn(date: ISODate): CheckIn[] {
  return useLive({
    read: () => habitRepository.readCheckInsOn(date),
    key: `check-ins-on:${date}`,
    repository: habitRepository,
  });
}

/** Every habit's check-ins on `from` and later. */
export function useCheckInsFrom(from: ISODate): CheckIn[] {
  return useLive({
    read: () => habitRepository.readCheckInsFrom(from),
    key: `check-ins-from:${from}`,
    repository: habitRepository,
  });
}

/** One habit's check-ins, for its streak and history. */
export function useCheckIns(habitId: string): CheckIn[] {
  return useLive({
    read: () => habitRepository.readCheckIns(habitId),
    key: `check-ins:${habitId}`,
    repository: habitRepository,
  });
}

/** One habit by id, or null when it is gone. */
export function useHabit(id: string): Habit | null {
  return useLive({ read: () => habitRepository.readHabit(id), key: `habit:${id}`, repository: habitRepository });
}

/** A tap on a habit's check control for a date: one more time done, or one less and never below zero. Returns the day the tap left. */
export function tapCheckIn({ habit, date, tap }: TapCheckInInput): HabitDay {
  return tap === HabitTap.ADD ? habitRepository.addOne(habit.id, date) : habitRepository.removeOne(habit.id, date);
}
