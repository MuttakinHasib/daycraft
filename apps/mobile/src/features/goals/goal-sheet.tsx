import {
  ActivityHue,
  DEFAULT_GOAL_ICON,
  formatTargetDate,
  goalDraftChanged,
  savedGoalDraft,
  todayISO,
  validateGoalName,
  type Goal,
  type GoalDraft,
  type IconName,
  type MilestoneChange,
} from '@daycraft/domain';
import { useEffect, useState } from 'react';
import { Alert, View } from 'react-native';

import { SectionLabel, useToast } from '@/components/ui';
import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { goalRepository } from '@/data/goal-store';
import { openPicker, type PickResult, subscribePick } from '@/features/activity-sheet/pick-channel';
import { ChecklistSection, NotesSection } from '@/features/activity-sheet/spine-checklist-notes';
import { ColourRow } from '@/features/activity-sheet/spine-colour-row';
import { IconRow } from '@/features/activity-sheet/spine-icon-row';
import { IdentityRow } from '@/features/activity-sheet/spine-identity';
import { SpineSheet } from '@/features/activity-sheet/spine-sheet';
import { ValueRow } from '@/features/activity-sheet/spine-value-row';
import { useNow } from '@/lib/use-now';

// Seven icons plus ⋯. An icon picked from the full picker takes the last slot.
const GOAL_ICON_ROW: readonly IconName[] = ['target', 'trophy', 'flag', 'mountain', 'activity', 'cap', 'rocket'];

/** A milestone row as the sheet lists it: the stored done state shows on its mark. */
type MilestoneDraft = MilestoneChange & { done: boolean };

interface SheetDraft extends GoalDraft {
  milestones: MilestoneDraft[];
}

function draftOf(goal: Goal | undefined): SheetDraft {
  if (!goal) {
    return {
      title: '',
      icon: DEFAULT_GOAL_ICON,
      hue: ActivityHue.SAGE,
      targetDate: null,
      notes: '',
      milestones: [],
    };
  }
  const { title, icon, hue, targetDate, notes, milestones } = goal;
  return { title, icon, hue, targetDate, notes, milestones };
}

interface GoalSheetProps {
  /** The stored goal being edited; absent while creating one. */
  goal?: Goal;
}

/**
 * Creates and edits a goal on the task sheet's layout. Pickers, milestones and notes stage into one draft.
 * Editing shows the check only after a change; leaving with changes asks first.
 */
export function GoalSheet({ goal }: GoalSheetProps) {
  const toast = useToast();
  const today = todayISO(useNow());
  const isNew = goal === undefined;
  const [saved] = useState(() => draftOf(goal));
  const [draft, setDraft] = useState(saved);
  // Set once saving, deleting or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
  const targetDate = draft.targetDate === null ? 'None' : formatTargetDate(draft.targetDate, today);
  const change = (changes: Partial<SheetDraft>) => setDraft((current) => ({ ...current, ...changes }));
  // Each picker sheet sends its committed value back here.
  useEffect(
    () =>
      subscribePick((result: PickResult) => {
        if (result.kind === 'date') change({ targetDate: result.date });
        if (result.kind === 'clear-date') change({ targetDate: null });
        if (result.kind === 'colour') change({ hue: result.color });
        if (result.kind === 'icon') change({ icon: result.icon });
      }),
    // `change` only uses the stable state setter, so subscribing once is enough.
    [],
  );

  const save = () => {
    const values = savedGoalDraft(draft);
    if (goal) goalRepository.update(goal.id, values);
    else goalRepository.create({ ...values, targetDate: values.targetDate ?? undefined });
    toast(isNew ? 'Goal added' : 'Goal saved');
    setLeaving(true);
  };

  const remove = () => {
    if (!goal) return;
    Alert.alert(`Delete “${goal.title}”?`, 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => {
          goalRepository.softDeleteGoal(goal.id);
          toast(`Deleted · ${goal.title}`);
          setLeaving(true);
        },
      },
    ]);
  };

  const moreMenu: IconButtonMenu | undefined = isNew
    ? undefined
    : { items: [{ label: 'Delete goal', icon: 'trash', destructive: true, onPress: remove }] };
  const dirty = goalDraftChanged(saved, draft);

  return (
    <SpineSheet
      title={isNew ? 'New goal' : 'Edit goal'}
      moreMenu={moreMenu}
      // A new goal always has the check, disabled until it has a title.
      onConfirm={isNew || dirty ? save : undefined}
      confirmDisabled={validateGoalName(draft.title) !== null}
      confirmLabel={isNew ? 'Add goal' : 'Save changes'}
      dirty={dirty}
      discardMenu={
        isNew
          ? { title: 'Discard this goal?', action: 'Discard goal' }
          : { title: 'Discard your changes?', action: 'Discard changes' }
      }
      leaving={leaving}
      onLeave={() => setLeaving(true)}
    >
      {(onFieldFocus) => (
        <>
          <IdentityRow
            hue={draft.hue}
            icon={draft.icon}
            title={draft.title}
            placeholder="e.g. Run a half marathon"
            onChangeTitle={(title) => change({ title })}
          />
          <IconRow
            large
            choices={GOAL_ICON_ROW}
            icon={draft.icon}
            hue={draft.hue}
            onPick={(icon) => change({ icon })}
            onOpenPicker={() =>
              openPicker('/activity/pick-icon', { color: draft.hue, icon: draft.icon, title: draft.title })
            }
          />
          <View className="gap-2">
            <SectionLabel>Target date</SectionLabel>
            <View className="overflow-hidden rounded-card bg-card">
              <ValueRow
                first
                icon="flag"
                label="By"
                value={targetDate}
                accessibilityLabel={`Target date: ${targetDate}`}
                onPress={() => openPicker('/activity/pick-date', { date: draft.targetDate, today, clearable: true })}
              />
            </View>
          </View>
          <ChecklistSection
            title="Milestones"
            itemName="Milestone"
            addLabel="Add milestone"
            hue={draft.hue}
            items={draft.milestones}
            marksLocked
            onChangeItems={(milestones) => change({ milestones })}
            onFieldFocus={onFieldFocus}
          />
          <ColourRow
            hue={draft.hue}
            onSelect={(hue) => change({ hue })}
            onOpenCustom={() => openPicker('/activity/pick-colour', { color: draft.hue, icon: draft.icon })}
          />
          <NotesSection notes={draft.notes} onChangeNotes={(notes) => change({ notes })} onFieldFocus={onFieldFocus} />
        </>
      )}
    </SpineSheet>
  );
}
