import type { ActivityColor, IconName, ISODate, MinutesOfDay } from '@daycraft/domain';

/** What a picker sheet hands back to the task sheet it was opened from. */
export type PickResult =
  | { kind: 'date'; date: ISODate }
  | { kind: 'time'; start: MinutesOfDay | null; durationMinutes: number }
  | { kind: 'repeat'; weekdays: number[] | null }
  | { kind: 'colour'; color: ActivityColor }
  | { kind: 'icon'; icon: IconName };

type PickListener = (result: PickResult) => void;

const listeners = new Set<PickListener>();

export function publishPick(result: PickResult): void {
  listeners.forEach((listener) => listener(result));
}

export function subscribePick(listener: PickListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Reads the JSON a task sheet passed as a picker route's `value` param. */
export function readPickParams<T>(raw: string | undefined): T {
  return JSON.parse(raw ?? '{}') as T;
}
