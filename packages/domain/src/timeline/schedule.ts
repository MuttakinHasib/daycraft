import type { MinutesOfDay } from '../calendar';

import { DAY_END, DAY_START, MIN_DURATION } from './day-limits';
import { clockParts, fromClockParts, type ClockParts } from './editor';
import { formatDuration } from './format';

// The start → end rules behind the time drawer: where the wheels may rest, how long start → end
// lasts, and what the header chip says. Keeping a start and its end inside these rules also keeps
// the pair valid for `validateActivity`, so a drawer commit never bounces.

/** The starts a time drawer may rest on: inside the day window, always leaving room for the shortest activity. */
export function clampStart(start: MinutesOfDay): MinutesOfDay {
  return Math.min(Math.max(start, DAY_START), DAY_END - MIN_DURATION);
}

/**
 * The end a time drawer may rest on for a start the drawer has already clamped with `clampStart`:
 * at least the shortest activity after it, and never past midnight.
 */
export function clampEnd(start: MinutesOfDay, end: MinutesOfDay): MinutesOfDay {
  return Math.min(Math.max(end, start + MIN_DURATION), DAY_END);
}

/** How long start → end lasts, with both sides kept inside the drawer's rules. */
export function derivedDuration(start: MinutesOfDay, end: MinutesOfDay): number {
  const from = clampStart(start);
  return clampEnd(from, end) - from;
}

/** The time drawer's header chip: the derived duration as `5 min`, `45 min`, `1 hr`, `1 hr 30 min`. */
export function durationChip(start: MinutesOfDay, end: MinutesOfDay): string {
  return formatDuration(derivedDuration(start, end));
}

/** The 12-hour clock parts an end time shows: midnight closes the day as 12:00 AM, not the day's first minute. */
export function endClockParts(end: MinutesOfDay): ClockParts {
  return end >= DAY_END ? { hour: 12, minute: 0, pm: false } : clockParts(end);
}

/** The minutes a picked end means: 12:00 AM is midnight, the day's last minute. */
export function endMinutesFromParts({ hour, minute, pm }: ClockParts): MinutesOfDay {
  const minutes = fromClockParts({ hour, minute, pm });
  return minutes === 0 ? DAY_END : minutes;
}
