import type { ActivityColor, IconName, ISODate, MinutesOfDay } from '@daycraft/domain';
import { router } from 'expo-router';
import { Keyboard } from 'react-native';

/** The picker drawers' routes. Any sheet can open them. */
type PickerPath =
  | '/activity/pick-date'
  | '/activity/pick-time'
  | '/activity/pick-repeat'
  | '/activity/pick-colour'
  | '/activity/pick-icon'
  | '/habit/pick-reminder';

/** What a picker drawer hands back to the sheet that opened it. */
export type PickResult =
  | { kind: 'date'; date: ISODate }
  /** Only from a date drawer opened as clearable, so a sheet that requires a date never receives it. */
  | { kind: 'clear-date' }
  | { kind: 'time'; start: MinutesOfDay | null; durationMinutes: number }
  | { kind: 'repeat'; weekdays: number[] | null }
  /** A habit's reminder time; null turns it off. */
  | { kind: 'reminder'; time: MinutesOfDay | null }
  | { kind: 'colour'; color: ActivityColor }
  | { kind: 'icon'; icon: IconName };

type PickListener = (result: PickResult) => void;

const listeners = new Set<PickListener>();

/**
 * Delivers to the newest subscriber only: a drawer opens from the top sheet, which mounted last. A sheet
 * left open underneath, such as one that a link opened another over, keeps its draft.
 */
export function publishPick(result: PickResult): void {
  [...listeners].at(-1)?.(result);
}

export function subscribePick(listener: PickListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Opens a picker drawer over the sheet; its commit returns through `subscribePick`. */
export function openPicker(pathname: PickerPath, value: object): void {
  Keyboard.dismiss();
  router.push({ pathname, params: { value: JSON.stringify(value) } });
}

/** Reads the JSON a sheet passed as a picker route's `value` param. */
export function readPickParams<T>(raw: string | undefined): T {
  return JSON.parse(raw ?? '{}') as T;
}
