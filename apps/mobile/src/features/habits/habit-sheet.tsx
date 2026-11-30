import {
  formatClock,
  habitDraftChanged,
  habitDraftOf,
  Repeat,
  savedHabitDraft,
  suggestedIcon,
  todayISO,
  validateHabitName,
  weekdaySetSummary,
  type Habit,
  type HabitInput,
  type IconName,
} from '@daycraft/domain';
import { useEffect, useEffectEvent, useState } from 'react';
import { Text, View } from 'react-native';

import { useToast } from '@/components/ui';
import { habitRepository } from '@/data/habit-store';
import { openPicker, subscribePick, type PickResult } from '@/features/activity-sheet/pick-channel';
import type { RepeatDrawerParams } from '@/features/activity-sheet/repeat-drawer';
import { ColourRow } from '@/features/activity-sheet/spine-colour-row';
import { IconRow, IconRowSize } from '@/features/activity-sheet/spine-icon-row';
import { IdentityRow } from '@/features/activity-sheet/spine-identity';
import { SpineSheet } from '@/features/activity-sheet/spine-sheet';
import { ValueRow } from '@/features/activity-sheet/spine-value-row';

import { CheckInTypeSection } from './check-in-type-section';
import { deleteHabitMenu, useDeleteHabit } from './use-delete-habit';
import { useReminderPermission } from './use-reminder-permission';

// Seven icons plus ⋯. A suggested icon, or one picked from the full picker, takes a place at the end.
const HABIT_ICON_ROW: readonly IconName[] = ['leaf', 'drop', 'book', 'dumbbell', 'moon', 'wind', 'coffee'];

interface HabitSheetProps {
  /** The stored habit being edited; absent while creating one. */
  habit?: Habit;
}

/**
 * Creates and edits a habit on the task sheet's layout. Pickers stage into one draft. A new habit's check is always
 * enabled and a blank name toasts instead of saving. Editing shows the check only after a change; leaving with
 * changes asks first.
 */
export function HabitSheet({ habit }: HabitSheetProps) {
  const toast = useToast();
  const deleteHabit = useDeleteHabit();
  const isNew = habit === undefined;
  const [saved] = useState(() => habitDraftOf(habit));
  const [draft, setDraft] = useState(saved);
  // Set once saving, deleting or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
  const change = (changes: Partial<HabitInput>) => setDraft((current) => ({ ...current, ...changes }));
  const reminderPermission = useReminderPermission(draft.reminderTime);
  // The permission is asked for the first time a reminder is set; after an answer, asking shows nothing.
  const setReminder = useEffectEvent((reminderTime: HabitInput['reminderTime']) => {
    change({ reminderTime });
    if (reminderTime !== null) reminderPermission.ask();
  });
  // Each picker sheet sends its committed value back here.
  useEffect(
    () =>
      subscribePick((result: PickResult) => {
        // The habit's Repeat drawer cannot commit an empty set.
        if (result.kind === 'repeat' && result.weekdays?.length) change({ weekdays: result.weekdays });
        if (result.kind === 'colour') change({ hue: result.color });
        if (result.kind === 'icon') change({ icon: result.icon });
        if (result.kind === 'reminder') setReminder(result.time);
      }),
    // `change` only uses the stable state setter, so subscribing once is enough.
    [],
  );

  const openRepeat = () => {
    const params: RepeatDrawerParams = {
      date: todayISO(new Date()),
      repeat: Repeat.WEEKLY,
      weekdays: [...draft.weekdays],
      requiresDay: true,
    };
    openPicker('/activity/pick-repeat', params);
  };

  const save = () => {
    const message = validateHabitName(draft.name);
    if (message) {
      toast(message);
      return;
    }
    const values = savedHabitDraft(draft);
    if (habit) habitRepository.update(habit.id, values);
    else habitRepository.create(values);
    toast(isNew ? 'Habit added · tap it to check in' : 'Habit saved');
    setLeaving(true);
  };

  const remove = () => {
    if (habit) deleteHabit(habit, () => setLeaving(true));
  };

  const dirty = habitDraftChanged(saved, draft);

  return (
    <SpineSheet
      title={isNew ? 'New habit' : 'Edit habit'}
      moreMenu={isNew ? undefined : deleteHabitMenu(remove)}
      // A new habit's check stays enabled, so tapping it can say that the habit needs a name.
      onConfirm={isNew || dirty ? save : undefined}
      confirmLabel={isNew ? 'Add habit' : 'Save changes'}
      dirty={dirty}
      discardMenu={
        isNew
          ? { title: 'Discard this habit?', action: 'Discard habit' }
          : { title: 'Discard your changes?', action: 'Discard changes' }
      }
      leaving={leaving}
      onLeave={() => setLeaving(true)}
    >
      {() => (
        <>
          <IdentityRow
            hue={draft.hue}
            icon={draft.icon}
            title={draft.name}
            fieldLabel="Habit name"
            placeholder="e.g. Drink water, Stretch"
            onChangeTitle={(name) => change({ name })}
          />
          <IconRow
            size={IconRowSize.LARGE}
            choices={HABIT_ICON_ROW}
            suggestion={suggestedIcon(draft.name)}
            icon={draft.icon}
            hue={draft.hue}
            onPick={(icon) => change({ icon })}
            onOpenPicker={() =>
              openPicker('/activity/pick-icon', { color: draft.hue, icon: draft.icon, title: draft.name })
            }
          />
          <CheckInTypeSection count={draft.count} onChange={(count) => change({ count })} />
          <View className="overflow-hidden rounded-card bg-card">
            <ValueRow
              first
              stacksAtLargeText
              icon="repeat"
              label="Repeat"
              value={weekdaySetSummary(draft.weekdays)}
              onPress={openRepeat}
            />
            <ValueRow
              stacksAtLargeText
              icon="bell"
              label="Reminder"
              value={draft.reminderTime === null ? 'Off' : formatClock(draft.reminderTime)}
              onPress={() => openPicker('/habit/pick-reminder', { time: draft.reminderTime })}
            />
          </View>
          {reminderPermission.notificationsOff && (
            <Text accessibilityLiveRegion="polite" className="px-1 type-meta text-ink-muted">
              Notifications are off. Allow them for Daycraft in Settings to get this reminder.
            </Text>
          )}
          <ColourRow
            hue={draft.hue}
            onSelect={(hue) => change({ hue })}
            onOpenCustom={() => openPicker('/activity/pick-colour', { color: draft.hue, icon: draft.icon })}
          />
        </>
      )}
    </SpineSheet>
  );
}
