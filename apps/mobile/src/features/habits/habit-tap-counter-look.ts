import { habitControlLabel, isDayDone, type HabitDay } from '@daycraft/domain';

export const TapCounterBorder = {
  DOTTED: 'dotted',
  SOLID: 'solid',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type TapCounterBorder = (typeof TapCounterBorder)[keyof typeof TapCounterBorder];

export interface TapCounterLook {
  border: TapCounterBorder;
  /** The count badge, from the first tap; null while nothing is done. */
  badge: string | null;
  label: string;
  hint: string;
}

const TAP_COUNTER_HINT = 'Long-press to remove one';

/** How a tap counter reads for a habit's day: its border, badge, and what a screen reader hears. */
export function tapCounterLook(name: string, day: HabitDay): TapCounterLook {
  return {
    border: isDayDone(day) ? TapCounterBorder.SOLID : TapCounterBorder.DOTTED,
    badge: day.timesDone === 0 ? null : `×${day.timesDone}`,
    label: habitControlLabel(name, day),
    hint: TAP_COUNTER_HINT,
  };
}
