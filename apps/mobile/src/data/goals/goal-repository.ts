import {
  DEFAULT_GOAL_ICON,
  isActivityColor,
  isIconName,
  toHexColor,
  todayISO,
  type Goal,
  type GoalChanges,
  type GoalInput,
  type ISODate,
  type Milestone,
  type MilestoneChange,
} from '@daycraft/domain';
import { and, asc, desc, eq, inArray, isNull } from 'drizzle-orm';

import { type AppDatabase } from '@/data/activity/activity-repository';
import { goal, goalMilestone, type GoalMilestoneRow, type GoalRow } from '@/data/schema';

// The only way screens touch goal data. Inputs and outputs are domain types; rows never leave this file.

export interface GoalRepositoryDeps {
  newId: () => string;
  now: () => Date;
}

type Listener = () => void;

interface Marking {
  done: boolean;
  /** The row as stored; absent for a new milestone. */
  stored?: GoalMilestoneRow;
  today: ISODate;
}

interface MilestoneEdit {
  goalId: string;
  changes: readonly MilestoneChange[];
  today: ISODate;
  newId: () => string;
  tx: AppDatabase;
}

function toMilestone(row: GoalMilestoneRow): Milestone {
  return { id: row.id, title: row.title, done: row.done, completedDate: row.completedDate as ISODate | null };
}

function toGoal(row: GoalRow, milestones: Milestone[]): Goal {
  return {
    id: row.id,
    title: row.title,
    icon: isIconName(row.icon) ? row.icon : DEFAULT_GOAL_ICON,
    hue: isActivityColor(row.hue) ? (toHexColor(row.hue) ?? row.hue) : 'slate',
    targetDate: (row.targetDate as ISODate | null) ?? null,
    notes: row.notes,
    createdDate: row.createdDate as ISODate,
    milestones,
  };
}

type Mark = Pick<GoalMilestoneRow, 'done' | 'completedDate'>;

/** What a milestone's row stores once it is marked: staying done keeps the stored date, even a missing one. */
function markOf({ done, stored, today }: Marking): Mark {
  if (!done) return { done, completedDate: null };
  return { done, completedDate: stored?.done ? stored.completedDate : today };
}

/** Rewrites the goal's milestones to the edit's list, in its order: a kept id is the same milestone, an absent id
 * is a new one, and a row that left the list is gone. */
function applyMilestoneChanges({ goalId, changes, today, newId, tx }: MilestoneEdit): void {
  const current = tx.select().from(goalMilestone).where(eq(goalMilestone.goalId, goalId)).all();
  const byId = new Map(current.map((row) => [row.id, row]));
  const keptIds = new Set(changes.flatMap((change) => (change.id ? [change.id] : [])));
  for (const row of current) {
    if (!keptIds.has(row.id)) tx.delete(goalMilestone).where(eq(goalMilestone.id, row.id)).run();
  }
  changes.forEach((change, position) => {
    const stored = change.id ? byId.get(change.id) : undefined;
    const done = change.done ?? stored?.done ?? false;
    const values = { position, title: change.title, ...markOf({ done, stored, today }) };
    if (stored) {
      tx.update(goalMilestone).set(values).where(eq(goalMilestone.id, stored.id)).run();
    } else {
      tx.insert(goalMilestone).values({ id: newId(), goalId, ...values }).run();
    }
  });
}

export interface GoalRepository {
  create(input: GoalInput): Goal;
  /** Live goals (not deleted) in creation order, each with its milestones in their position order. */
  listLiveGoals(): Goal[];
  /** One goal by id with its milestones, or null when it is gone or deleted. */
  readGoal(id: string): Goal | null;
  /**
   * Applies the changes to the goal; `targetDate: null` clears the target date, and `milestones` replaces the
   * list in its given order. A kept milestone that stays done keeps its completed date.
   */
  update(id: string, changes: GoalChanges): Goal;
  /** Soft delete: sets the goal's `deleted_date`, so it and its milestones stop listing; the data is kept. */
  softDeleteGoal(id: string): void;
  /**
   * Marks one milestone done, completed today, or not done, with no date. Returns whether it is done after the
   * toggle, for the caller's toast.
   */
  toggleMilestone(id: string): boolean;
  /** Adds an open milestone to the end of the goal's list, trimmed. A blank title is dropped and writes nothing. */
  appendMilestone(goalId: string, title: string): void;
  /** Calls `listener` after every write. Returns the function that stops it. */
  subscribe(listener: Listener): () => void;
}

export function createGoalRepository(db: AppDatabase, deps: GoalRepositoryDeps): GoalRepository {
  const listeners = new Set<Listener>();
  const notify = () => listeners.forEach((listener) => listener());

  return {
    create(input) {
      // One clock read, so the creation and completion dates cannot disagree across midnight.
      const now = deps.now();
      const today = todayISO(now);
      const row: GoalRow = {
        id: deps.newId(),
        title: input.title,
        icon: input.icon,
        hue: input.hue,
        targetDate: input.targetDate ?? null,
        notes: input.notes,
        createdDate: today,
        deletedDate: null,
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };
      const rows = input.milestones.map((milestone, position) => ({
        id: deps.newId(),
        goalId: row.id,
        position,
        title: milestone.title,
        ...markOf({ done: milestone.done ?? false, today }),
      }));
      db.transaction((tx) => {
        tx.insert(goal).values(row).run();
        if (rows.length > 0) tx.insert(goalMilestone).values(rows).run();
      });
      notify();
      return toGoal(row, rows.map(toMilestone));
    },

    listLiveGoals() {
      const rows = db
        .select()
        .from(goal)
        .where(isNull(goal.deletedDate))
        .orderBy(asc(goal.createdAt), asc(goal.id))
        .all();
      if (rows.length === 0) return [];
      // One read for every goal's milestones, grouped per goal in position order, as the activity's subtasks are.
      const byGoal = new Map<string, Milestone[]>();
      const milestoneRows = db
        .select()
        .from(goalMilestone)
        .where(inArray(goalMilestone.goalId, rows.map((row) => row.id)))
        .orderBy(asc(goalMilestone.position))
        .all();
      for (const milestoneRow of milestoneRows) {
        const list = byGoal.get(milestoneRow.goalId) ?? [];
        list.push(toMilestone(milestoneRow));
        byGoal.set(milestoneRow.goalId, list);
      }
      return rows.map((row) => toGoal(row, byGoal.get(row.id) ?? []));
    },

    readGoal(id) {
      const row = db.select().from(goal).where(and(eq(goal.id, id), isNull(goal.deletedDate))).get();
      if (!row) return null;
      const milestones = db
        .select()
        .from(goalMilestone)
        .where(eq(goalMilestone.goalId, id))
        .orderBy(asc(goalMilestone.position))
        .all()
        .map(toMilestone);
      return toGoal(row, milestones);
    },

    toggleMilestone(id) {
      const row = db.select().from(goalMilestone).where(eq(goalMilestone.id, id)).get();
      if (!row) throw new Error(`No milestone ${id}`);
      const mark = markOf({ done: !row.done, stored: row, today: todayISO(deps.now()) });
      db.update(goalMilestone).set(mark).where(eq(goalMilestone.id, id)).run();
      notify();
      return mark.done;
    },

    appendMilestone(goalId, title) {
      const trimmed = title.trim();
      if (trimmed === '') return;
      const updatedAt = deps.now().toISOString();
      db.transaction((tx) => {
        const live = tx.select().from(goal).where(and(eq(goal.id, goalId), isNull(goal.deletedDate))).get();
        if (!live) throw new Error(`No goal ${goalId}`);
        const last = tx
          .select()
          .from(goalMilestone)
          .where(eq(goalMilestone.goalId, goalId))
          .orderBy(desc(goalMilestone.position))
          .limit(1)
          .get();
        tx.insert(goalMilestone)
          .values({
            id: deps.newId(),
            goalId,
            position: last ? last.position + 1 : 0,
            title: trimmed,
            done: false,
            completedDate: null,
          })
          .run();
        tx.update(goal).set({ updatedAt }).where(eq(goal.id, goalId)).run();
      });
      notify();
    },

    update(id, changes) {
      const now = deps.now();
      db.transaction((tx) => {
        const values: Partial<GoalRow> = { updatedAt: now.toISOString() };
        if (changes.title !== undefined) values.title = changes.title;
        if (changes.icon !== undefined) values.icon = changes.icon;
        if (changes.hue !== undefined) values.hue = changes.hue;
        if (changes.notes !== undefined) values.notes = changes.notes;
        if (changes.targetDate !== undefined) values.targetDate = changes.targetDate;
        tx.update(goal).set(values).where(eq(goal.id, id)).run();
        if (changes.milestones !== undefined) {
          const { milestones } = changes;
          applyMilestoneChanges({ goalId: id, changes: milestones, today: todayISO(now), newId: deps.newId, tx });
        }
      });
      notify();
      const updated = this.readGoal(id);
      if (!updated) throw new Error(`No goal ${id}`);
      return updated;
    },

    softDeleteGoal(id) {
      const now = deps.now();
      db.update(goal)
        .set({ deletedDate: todayISO(now), updatedAt: now.toISOString() })
        .where(eq(goal.id, id))
        .run();
      notify();
    },

    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
