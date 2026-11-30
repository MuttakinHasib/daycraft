import { Repeat, type ActivityChanges, type ActivityInput } from './activity';
import { addDays, datePartsOf, daysBetween, weekdayOf, type ISODate } from './calendar';
import { DAYCRAFT_NAMESPACE, uuidV5 } from './ids';

// Repeating activities (ADR-0006): a series holds a small RRULE subset, and each date it falls on gets an
// ordinary activity row (an occurrence) whose id comes from the series and the date.

const WEEKDAY_CODES = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;
type WeekdayCode = (typeof WEEKDAY_CODES)[number];
const WORKDAYS: readonly WeekdayCode[] = ['MO', 'TU', 'WE', 'TH', 'FR'];

export const RepeatFrequency = {
  DAILY: 'DAILY',
  WEEKLY: 'WEEKLY',
  MONTHLY: 'MONTHLY',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type RepeatFrequency = (typeof RepeatFrequency)[keyof typeof RepeatFrequency];

/** The RRULE subset Daycraft stores: FREQ, INTERVAL, BYDAY and BYMONTHDAY. */
export interface RepeatRule {
  freq: RepeatFrequency;
  interval: number;
  /** Weekdays for WEEKLY, Sunday first as RRULE codes. */
  byDay: WeekdayCode[];
  /** The day of the month for MONTHLY. */
  byMonthDay: number | null;
}

/** Where a change to a repeating activity goes. */
export const EditScope = {
  /** This date only: the occurrence is detached from its series. */
  THIS: 'this',
  /** This date and every later one. */
  FUTURE: 'future',
  /** Every date of the series. */
  ALL: 'all',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type EditScope = (typeof EditScope)[keyof typeof EditScope];

export interface OccurrenceRange {
  rule: RepeatRule;
  /** The series' first date. */
  start: ISODate;
  /** The series' last date, or null when it runs on. */
  until: ISODate | null;
  from: ISODate;
  to: ISODate;
}

/** The rule for a Repeat preset, anchored on the series' first date; null for a one-off activity. */
export function ruleFor(repeat: Repeat, start: ISODate): RepeatRule | null {
  switch (repeat) {
    case Repeat.DAILY:
      return { freq: RepeatFrequency.DAILY, interval: 1, byDay: [], byMonthDay: null };
    case Repeat.WEEKDAYS:
      return { freq: RepeatFrequency.WEEKLY, interval: 1, byDay: [...WORKDAYS], byMonthDay: null };
    case Repeat.WEEKLY:
      return {
        freq: RepeatFrequency.WEEKLY,
        interval: 1,
        byDay: [WEEKDAY_CODES[weekdayOf(start)] ?? 'MO'],
        byMonthDay: null,
      };
    case Repeat.MONTHLY:
      return { freq: RepeatFrequency.MONTHLY, interval: 1, byDay: [], byMonthDay: datePartsOf(start).day };
    default:
      return null;
  }
}

export function formatRule({ freq, interval, byDay, byMonthDay }: RepeatRule): string {
  const parts = [`FREQ=${freq}`, `INTERVAL=${interval}`];
  if (byDay.length > 0) parts.push(`BYDAY=${byDay.join(',')}`);
  if (byMonthDay !== null) parts.push(`BYMONTHDAY=${byMonthDay}`);
  return parts.join(';');
}

/** Reads a stored rule; anything outside the subset is null. */
export function parseRule(text: string): RepeatRule | null {
  const fields = new Map(
    text.split(';').map((part) => {
      const [key = '', value = ''] = part.split('=');
      return [key.trim().toUpperCase(), value.trim().toUpperCase()] as const;
    }),
  );
  const freq = fields.get('FREQ');
  if (freq !== RepeatFrequency.DAILY && freq !== RepeatFrequency.WEEKLY && freq !== RepeatFrequency.MONTHLY) {
    return null;
  }
  const interval = Number(fields.get('INTERVAL') ?? '1');
  if (!Number.isInteger(interval) || interval < 1) return null;
  const byDayText = fields.get('BYDAY');
  const byDay = byDayText ? byDayText.split(',') : [];
  if (!byDay.every((code): code is WeekdayCode => (WEEKDAY_CODES as readonly string[]).includes(code))) return null;
  const monthDayText = fields.get('BYMONTHDAY');
  const byMonthDay = monthDayText === undefined ? null : Number(monthDayText);
  if (byMonthDay !== null && (!Number.isInteger(byMonthDay) || byMonthDay < 1 || byMonthDay > 31)) return null;
  if (freq === RepeatFrequency.WEEKLY && byDay.length === 0) return null;
  if (freq === RepeatFrequency.MONTHLY && byMonthDay === null) return null;
  return { freq, interval, byDay, byMonthDay };
}

/** The Repeat preset a rule shows as. */
export function repeatOf(rule: RepeatRule): Repeat {
  if (rule.freq === RepeatFrequency.DAILY) return Repeat.DAILY;
  if (rule.freq === RepeatFrequency.MONTHLY) return Repeat.MONTHLY;
  const workdays = rule.byDay.length === WORKDAYS.length && WORKDAYS.every((code) => rule.byDay.includes(code));
  return workdays ? Repeat.WEEKDAYS : Repeat.WEEKLY;
}

// Weekday sets: the repeat drawer speaks in weekdayOf numbers (0 = Sunday) and maps onto weekly rules.

/** The repeat-related slice of an activity input: the preset, its first date, and the weekdays the drawer chose. */
export type RepeatInput = Pick<ActivityInput, 'date' | 'repeat' | 'weekdays'>;

const WORKDAYS_AS_DAYS = WORKDAYS.map((code) => WEEKDAY_CODES.indexOf(code));

/** Sorts a weekday set into its canonical form: distinct days, 0 = Sunday first. */
export function canonicalDays(days: readonly number[]): number[] {
  return [...new Set(days)].filter((day) => Number.isInteger(day) && day >= 0 && day <= 6).sort((a, b) => a - b);
}

/** The weekly rule for a weekday set (0 = Sunday); null when it is empty — no days means the activity never repeats. */
export function ruleForWeekdays(days: readonly number[]): RepeatRule | null {
  const picked = canonicalDays(days);
  if (picked.length === 0) return null;
  return {
    freq: RepeatFrequency.WEEKLY,
    interval: 1,
    byDay: WEEKDAY_CODES.filter((_, day) => picked.includes(day)),
    byMonthDay: null,
  };
}

/** The weekday set (0 = Sunday) a stored rule shows as; null when the drawer can't represent it: daily, monthly, or anything beyond a simple weekly set. */
export function weekdaysForRule(rule: RepeatRule): number[] | null {
  if (rule.freq !== RepeatFrequency.WEEKLY || rule.interval !== 1 || rule.byMonthDay !== null) return null;
  const days = rule.byDay.map((code) => WEEKDAY_CODES.indexOf(code));
  if (days.length === 0 || days.some((day) => day < 0)) return null;
  return days.sort((a, b) => a - b);
}

/** The weekday set (0 = Sunday) a repeat opens the drawer with; null when the drawer can't represent it and keeps the current summary instead. */
export function weekdaysOf({ repeat, weekdays }: RepeatInput): number[] | null {
  if (repeat === Repeat.NEVER) return [];
  if (weekdays) return canonicalDays(weekdays);
  if (repeat === Repeat.WEEKDAYS) return [...WORKDAYS_AS_DAYS];
  return null;
}

/** The rule an input asks for, anchored on the series' first date; the weekday set rides on the weekly preset (a stale set from another preset is ignored); null for a one-off. */
export function ruleForInput({ repeat, weekdays }: RepeatInput, start: ISODate): RepeatRule | null {
  if (repeat === Repeat.NEVER) return null;
  if (repeat === Repeat.WEEKLY && weekdays) return ruleForWeekdays(weekdays);
  return ruleFor(repeat, start);
}

/** The repeat fields committing a weekday set stores: never without a set, else the weekly preset carrying it. */
export function repeatForWeekdays(days: readonly number[]): ActivityChanges {
  if (days.length === 0) return { repeat: Repeat.NEVER, weekdays: undefined };
  return { repeat: Repeat.WEEKLY, weekdays: [...days] };
}

// What the activity sheet's Repeat row says. Weekdays are weekdayOf numbers (0 = Sunday).

const SHORT_DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;
const FULL_DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as const;
const ALL_DAYS: readonly number[] = [0, 1, 2, 3, 4, 5, 6];

/** Puts weekdays in calendar order, Monday first, the way the summary and day toggles read them. */
function mondayFirst(days: readonly number[]): number[] {
  return [...new Set(days)].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
}

/** One line on when an activity comes back: Never, Every day, Weekdays, Weekends, Every Tuesday, or joined day names ("Mon, Tue, Wed, and Fri"). */
export function weekdaySetSummary(days: readonly number[]): string {
  const sorted = mondayFirst(days);
  if (sorted.length === 0) return 'Never';
  if (sorted.length === 7) return 'Every day';
  if (sorted.length === 5 && sorted.every((day) => day >= 1 && day <= 5)) return 'Weekdays';
  if (sorted.length === 2 && sorted[0] === 6 && sorted[1] === 0) return 'Weekends';
  if (sorted.length === 1) return `Every ${FULL_DAYS[sorted[0] ?? 0]}`;
  const names = sorted.map((day) => SHORT_DAYS[day] ?? '');
  if (names.length === 2) return `${names[0]} and ${names[1]}`;
  return `${names.slice(0, -1).join(', ')}, and ${names.at(-1)}`;
}

/** The activity sheet's Repeat value for a stored preset: what the WHEN row says it will do. */
export function repeatSummary(repeat: Repeat, date: ISODate): string {
  if (repeat === Repeat.NEVER) return 'Never';
  if (repeat === Repeat.MONTHLY) return 'Monthly';
  if (repeat === Repeat.DAILY) return weekdaySetSummary(ALL_DAYS);
  const rule = ruleFor(repeat, date);
  if (!rule) return 'Never';
  return weekdaySetSummary(rule.byDay.map((code) => WEEKDAY_CODES.indexOf(code)));
}

/** The Repeat value for an activity input: the weekday set's summary when one is set, else the preset's. */
export function repeatInputSummary(input: RepeatInput): string {
  if (input.repeat === Repeat.NEVER) return 'Never';
  const days = weekdaysOf(input);
  if (days) return weekdaySetSummary(days);
  return repeatSummary(input.repeat, input.date);
}

/** The day's full name for an accessible label ("Tuesday"); weekdayOf numbers, 0 = Sunday. */
export function weekdayName(day: number): string {
  return FULL_DAYS[day] ?? '';
}

function monthsBetween(from: ISODate, to: ISODate): number {
  const a = datePartsOf(from);
  const b = datePartsOf(to);
  return (b.year - a.year) * 12 + (b.month - a.month);
}

function occursOn(rule: RepeatRule, start: ISODate, date: ISODate): boolean {
  const days = daysBetween(start, date);
  if (days < 0) return false;
  switch (rule.freq) {
    case RepeatFrequency.DAILY:
      return days % rule.interval === 0;
    case RepeatFrequency.WEEKLY: {
      const code = WEEKDAY_CODES[weekdayOf(date)];
      const weeks = Math.floor((days + weekdayOf(start)) / 7);
      return code !== undefined && rule.byDay.includes(code) && weeks % rule.interval === 0;
    }
    case RepeatFrequency.MONTHLY:
      return datePartsOf(date).day === rule.byMonthDay && monthsBetween(start, date) % rule.interval === 0;
    default:
      return false;
  }
}

/** The dates from `from` to `to` (both included) that the series falls on. */
export function occurrenceDates({ rule, start, until, from, to }: OccurrenceRange): ISODate[] {
  const first = daysBetween(from, start) > 0 ? start : from;
  const last = until !== null && daysBetween(until, to) > 0 ? until : to;
  const found: ISODate[] = [];
  for (let date = first; daysBetween(date, last) >= 0; date = addDays(date, 1)) {
    if (occursOn(rule, start, date)) found.push(date);
  }
  return found;
}

/** The occurrence's id: the same series and date always give the same id, so no date is created twice. */
export function occurrenceId(seriesId: string, date: ISODate): string {
  return uuidV5(DAYCRAFT_NAMESPACE, `occurrence:${seriesId}:${date}`);
}

// What every occurrence of a series shares; a change to any of these asks where it goes.
const TEMPLATE_FIELDS = ['title', 'start', 'durationMinutes', 'hue', 'icon', 'kind', 'repeat'] as const;

/** A weekday set's identity, ignoring order and duplicates, or null when the input carries no set. */
function weekdayKey(days?: readonly number[]): string | null {
  return days === undefined ? null : JSON.stringify(canonicalDays(days));
}

/** Whether a change touches what the series' occurrences share (and so needs a scope). */
export function templateChanged(saved: ActivityInput, draft: ActivityInput): boolean {
  return (
    TEMPLATE_FIELDS.some((field) => saved[field] !== draft[field]) ||
    weekdayKey(saved.weekdays) !== weekdayKey(draft.weekdays)
  );
}

/** One line on what changed, for the scope question: "Start time moved", "Title and colour changed". */
export function changeSummary(saved: ActivityInput, draft: ActivityInput): string {
  if (saved.repeat !== draft.repeat || weekdayKey(saved.weekdays) !== weekdayKey(draft.weekdays)) {
    return draft.repeat === Repeat.NEVER ? 'Repeat turned off' : 'Repeat changed';
  }
  const timeMoved = saved.start !== draft.start;
  const lengthChanged = saved.durationMinutes !== draft.durationMinutes;
  if (
    timeMoved &&
    !lengthChanged &&
    TEMPLATE_FIELDS.every((field) => field === 'start' || saved[field] === draft[field])
  ) {
    return 'Start time moved';
  }
  const names: string[] = [];
  if (timeMoved || lengthChanged) names.push('time');
  if (saved.title !== draft.title) names.push('title');
  if (saved.hue !== draft.hue) names.push('colour');
  if (saved.icon !== draft.icon) names.push('icon');
  if (saved.kind !== draft.kind) names.push('type');
  if (names.length === 0) return 'Changes';
  const joined = names.length === 1 ? names[0] : `${names.slice(0, -1).join(', ')} and ${names.at(-1)}`;
  return `${joined!.charAt(0).toUpperCase()}${joined!.slice(1)} changed`;
}
