import type { ActivityColor } from './activity-hue';
import type { ISODate } from './calendar';
import type { IconName } from './icon-name';
import { dateTitle, formatMilestoneDate, formatTargetDate } from './timeline/format';

/** A completion marker on a goal (glossary). */
export interface Milestone {
  id: string;
  title: string;
  done: boolean;
  /** The local date it was marked done; null while open, or when it was done before dates were saved. */
  completedDate: ISODate | null;
}

/** What creating a milestone starts from: a sheet row before it has an id. */
export interface MilestoneInput {
  title: string;
  /** Absent means not done. */
  done?: boolean;
}

/** What editing a goal's milestones may change: a kept id is the same milestone, an absent id is a new one. */
export interface MilestoneChange {
  id?: string;
  title: string;
  /** Absent leaves a kept milestone as it was and starts a new one open. */
  done?: boolean;
}

/** The icon a new goal starts with, and the one goals saved before goals had icons were given. */
export const DEFAULT_GOAL_ICON = 'target' satisfies IconName;

/** A long-term direction made of milestones: never an activity and never on the timeline. */
export interface Goal {
  id: string;
  title: string;
  icon: IconName;
  /** A named hue or a custom color, as on an activity. */
  hue: ActivityColor;
  /** The date the goal should be reached by (glossary), or null when it has none. */
  targetDate: ISODate | null;
  /** Free text about the goal (glossary); empty when it has none. */
  notes: string;
  /** The local date the goal was created on. */
  createdDate: ISODate;
  /** The goal's milestones in the order they were added. */
  milestones: Milestone[];
}

/** What creating a goal starts from: the sheet's fields. */
export interface GoalInput {
  title: string;
  icon: IconName;
  hue: ActivityColor;
  /** Optional: a goal without one has no target date. */
  targetDate?: ISODate;
  notes: string;
  milestones: MilestoneInput[];
}

/** What editing a goal may change; `targetDate: null` clears the target date, and `milestones` replaces the
 * list in its given order. */
export interface GoalChanges {
  title?: string;
  icon?: IconName;
  hue?: ActivityColor;
  targetDate?: ISODate | null;
  notes?: string;
  milestones?: MilestoneChange[];
}

/** What the goal sheet holds while creating or editing. Its milestone rows may still be blank. */
export interface GoalDraft {
  title: string;
  icon: IconName;
  hue: ActivityColor;
  targetDate: ISODate | null;
  notes: string;
  milestones: MilestoneChange[];
}

/** The draft as saving writes it: text trimmed and blank milestone rows left out, the rest in their order. */
export function savedGoalDraft<Draft extends GoalDraft>(draft: Draft): Draft {
  const milestones = draft.milestones
    .map((milestone) => ({ ...milestone, title: milestone.title.trim() }))
    .filter((milestone) => milestone.title !== '');
  return { ...draft, title: draft.title.trim(), notes: draft.notes.trim(), milestones };
}

// Listed field by field, so two equal drafts always compare equal whatever order their keys are in.
function writtenFields(draft: GoalDraft): string {
  const { title, icon, hue, targetDate, notes, milestones } = savedGoalDraft(draft);
  const rows = milestones.map((milestone) => [milestone.id, milestone.title, milestone.done ?? false]);
  return JSON.stringify([title, icon, hue, targetDate, notes, rows]);
}

/** Whether the goal sheet holds changes that saving would write. */
export function goalDraftChanged(saved: GoalDraft, draft: GoalDraft): boolean {
  return writtenFields(saved) !== writtenFields(draft);
}

/** The message when the sheet tries to save a goal with no usable title. Mirrors HABIT_NAME_MESSAGE. */
export const GOAL_NAME_MESSAGE = 'Name your goal first';

/** The sheet's title rule: a title with no characters that are not spaces is not a title. */
export function validateGoalName(title: string): string | null {
  return title.trim() === '' ? GOAL_NAME_MESSAGE : null;
}

/** `By Mon, Dec 21`: a goal's target date as its card and detail show it. */
export function targetDateLine(targetDate: ISODate, today: ISODate): string {
  return `By ${formatTargetDate(targetDate, today)}`;
}

export interface GoalSections<Item> {
  /** The goals with a target date (glossary: Active goal). */
  active: Item[];
  /** The goals without one (glossary: Someday goal). */
  someday: Item[];
}

/** The goals split by whether they have a target date, each section in the order given. */
export function splitGoals<Item extends Pick<Goal, 'targetDate'>>(goals: readonly Item[]): GoalSections<Item> {
  return {
    active: goals.filter((goal) => goal.targetDate !== null),
    someday: goals.filter((goal) => goal.targetDate === null),
  };
}

function doneCount(milestones: readonly Milestone[]): number {
  return milestones.filter((milestone) => milestone.done).length;
}

/** Done milestones ÷ all milestones, rounded to a whole percent; 0 when there are no milestones. */
export function goalProgress(milestones: readonly Milestone[]): number {
  if (milestones.length === 0) return 0;
  return Math.round((doneCount(milestones) / milestones.length) * 100);
}

/** The first milestone not done yet, in the goal's order, or null when none is open. */
export function nextMilestone(milestones: readonly Milestone[]): Milestone | null {
  return milestones.find((milestone) => !milestone.done) ?? null;
}

/** `1 of 3`: the done milestones out of all of them, for a heading that already says what it counts. */
export function milestoneTally(milestones: readonly Milestone[]): string {
  return `${doneCount(milestones)} of ${milestones.length}`;
}

/** `1 of 3 milestones`: the same count with its noun. */
export function milestoneCountLine(milestones: readonly Milestone[]): string {
  return `${milestoneTally(milestones)} ${milestones.length === 1 ? 'milestone' : 'milestones'}`;
}

export interface GoalsSummary {
  /** `Tuesday · 3 goals · 5 of 10 milestones done` */
  line: string;
  /** Done ÷ all milestones across the active goals, as a whole percent. */
  percent: number;
}

/** The Goals tab's header for `today`, in words and as its ring. Only active goals count. */
export function goalsSummary(goals: readonly Pick<Goal, 'targetDate' | 'milestones'>[], today: ISODate): GoalsSummary {
  const { active } = splitGoals(goals);
  const milestones = active.flatMap((goal) => goal.milestones);
  const count = `${active.length} ${active.length === 1 ? 'goal' : 'goals'}`;
  return {
    line: `${dateTitle(today).weekday} · ${count} · ${milestoneCountLine(milestones)} done`,
    percent: goalProgress(milestones),
  };
}

/** What Goal detail shows a milestone as. Next is the first open one; the open ones after it are queued. */
export const MilestoneState = {
  DONE: 'done',
  NEXT: 'next',
  QUEUED: 'queued',
} as const;

export type MilestoneState = (typeof MilestoneState)[keyof typeof MilestoneState];

export interface GoalMilestoneListRow {
  milestone: Milestone;
  state: MilestoneState;
  /** The row's second line, or null when it has none. */
  detail: string | null;
}

/** Goal detail's milestone rows, in the goal's order. */
export function goalMilestoneRows(
  goal: Pick<Goal, 'milestones' | 'targetDate'>,
  today: ISODate,
): GoalMilestoneListRow[] {
  const nextId = nextMilestone(goal.milestones)?.id;
  const dueBy = goal.targetDate === null ? null : `Due by ${formatMilestoneDate(goal.targetDate, today)}`;
  return goal.milestones.map((milestone) => {
    if (milestone.done) {
      const { completedDate } = milestone;
      const detail = completedDate === null ? null : `Done ${formatMilestoneDate(completedDate, today)}`;
      return { milestone, state: MilestoneState.DONE, detail };
    }
    if (milestone.id === nextId) return { milestone, state: MilestoneState.NEXT, detail: null };
    return { milestone, state: MilestoneState.QUEUED, detail: dueBy };
  });
}
