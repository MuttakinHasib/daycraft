/** Whose date the month picker reads and sets, sent as its `target` param. Without one it is Plan's. */
export const MonthPickerTarget = {
  /** A title on another tab, which shows today: a date picked from it opens on Plan. */
  SHOW_ON_PLAN: 'show-on-plan',
  /** The Habits tab's own selected date. */
  HABITS: 'habits',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type MonthPickerTarget = (typeof MonthPickerTarget)[keyof typeof MonthPickerTarget];
