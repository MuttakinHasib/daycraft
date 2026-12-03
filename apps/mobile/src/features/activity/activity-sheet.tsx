import {
  ActivityKind,
  changeSummary,
  DEFAULT_START,
  draftChanged,
  EditScope,
  newDraftChanged,
  repeatForWeekdays,
  savedToast,
  templateChanged,
  tickSubtask,
  validateActivity,
  VALIDATION_MESSAGES,
  type ActivityInput,
  type ISODate,
  type MinutesOfDay,
} from '@daycraft/domain';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';

import { showDialog, useToast } from '@/components';
import type { IconButtonMenu } from '@/components/buttons/icon-button-types';
import { activityRepository } from '@/data/activity/activity-store';
import { markJustCreated } from '@/features/plan/plan-state';
import { askScope, ScopeAction, scopeToastSuffix } from '@/features/activity/ask-scope';

import { FormSheet } from '@/features/sheets/form-sheet';
import { openPicker, type PickResult, subscribePick } from '@/features/sheets/pick-channel';
import { ChecklistSection, NotesSection } from '@/features/sheets/fields/spine-checklist-notes';
import { ColourRow } from '@/features/sheets/fields/spine-colour-row';
import { IdentityRow } from '@/features/sheets/fields/spine-identity';
import { LocationSection } from '@/features/sheets/fields/spine-location';
import { WhenCard } from '@/features/sheets/fields/spine-when-card';

interface ActivitySheetProps {
  initial: ActivityInput;
  today: ISODate;
  /** The stored activity being edited, or null while creating one. */
  activityId: string | null;
}

/**
 * Creates and edits an activity of any kind over a dimmed Plan; an event has a location in place of subtasks. Pickers, subtasks and notes stage into one draft, except that
 * ticking a stored subtask saves at once. Editing shows the check only after a change; leaving with changes asks
 * first.
 */
export function ActivitySheet({ initial, today, activityId }: ActivitySheetProps) {
  const toast = useToast();
  const isNew = activityId === null;
  const isEvent = initial.kind === ActivityKind.EVENT;
  // What the sheet's copy calls the activity; a routine reads as a task.
  const noun = isEvent ? 'event' : 'task';
  // Editing compares the draft against the values the sheet opened with. Completion stays on the capsule's check
  // ring; a stored tick needs no write back, because the comparison ignores ticks.
  const [saved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  // Set once saving, deleting or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
  // The last start the sheet held, so a task gone Anytime can pick its time up again.
  const [lastStart, setLastStart] = useState<MinutesOfDay | null>(initial.start);
  const dirty = isNew ? newDraftChanged(saved, draft) : draftChanged(saved, draft);
  const change = (changes: Partial<ActivityInput>) => setDraft((current) => ({ ...current, ...changes }));
  // Each picker sheet sends its committed value back here.
  useEffect(
    () =>
      subscribePick((result: PickResult) => {
        if (result.kind === 'date') change({ date: result.date });
        if (result.kind === 'time') {
          if (result.start !== null) setLastStart(result.start);
          change({ start: result.start, durationMinutes: result.durationMinutes });
        }
        // null keeps a repeat the picker cannot represent untouched; empty means one-time.
        if (result.kind === 'repeat' && result.weekdays) change(repeatForWeekdays(result.weekdays));
        if (result.kind === 'colour') change({ hue: result.color });
        if (result.kind === 'icon') change({ icon: result.icon });
      }),
    // `change` only uses the stable state setter, so subscribing once is enough.
    [],
  );

  // A stored subtask ticks at once, on this date alone, so neither Discard nor a series question touches it.
  const toggleSubtask = (index: number) => {
    const { storedId } = tickSubtask({
      subtasks: draft.subtasks,
      savedSubtasks: isNew ? [] : saved.subtasks,
      index,
    });
    if (storedId) activityRepository.toggleSubtask(storedId);
    setDraft((current) => ({
      ...current,
      subtasks: tickSubtask({ subtasks: current.subtasks, savedSubtasks: [], index }).subtasks,
    }));
  };

  const save = async () => {
    const result = validateActivity(draft);
    if (!result.ok) {
      toast(VALIDATION_MESSAGES[result.reason]);
      return;
    }
    // A change to what a repeating task's dates share asks where it goes; anything else is this date only.
    let scope: EditScope = EditScope.THIS;
    if (activityId && saved.seriesId && templateChanged(saved, result.value)) {
      const asked = await askScope({
        action: ScopeAction.UPDATE,
        summary: changeSummary(saved, result.value),
        noun,
      });
      if (!asked) return;
      scope = asked;
    }
    const written = activityId
      ? activityRepository.update(activityId, result.value, scope)
      : activityRepository.create(result.value);
    if (isNew) markJustCreated(written.id);
    toast(`${savedToast({ activity: written, today, created: isNew })}${scopeToastSuffix(scope)}`);
    setLeaving(true);
  };

  const removeWith = (scope: EditScope) => {
    if (!activityId) return;
    activityRepository.remove(activityId, scope);
    toast(`Deleted · ${saved.title}${scopeToastSuffix(scope)}`);
    setLeaving(true);
  };

  const remove = async () => {
    if (!activityId) return;
    // Deleting a repeating activity asks which dates it takes; a one-off gets one plain question.
    if (saved.seriesId) {
      const scope = await askScope({ action: ScopeAction.DELETE, noun });
      if (scope) removeWith(scope);
      return;
    }
    showDialog({
      title: `Delete “${saved.title}”?`,
      message: 'This can’t be undone.',
      buttons: [
        { text: 'Cancel', style: 'cancel' },
        { text: `Delete ${noun}`, style: 'destructive', onPress: () => removeWith(EditScope.THIS) },
      ],
    });
  };

  // Replaces this sheet with an unsaved copy.
  const duplicate = () => {
    if (activityId) router.replace({ pathname: '/activity/new', params: { from: activityId } });
  };
  const moreMenu: IconButtonMenu | undefined = isNew
    ? undefined
    : {
        items: [
          {
            label: 'Duplicate',
            subtitle: dirty ? 'Save changes to duplicate' : undefined,
            icon: 'copy',
            disabled: dirty,
            onPress: duplicate,
          },
          { label: `Delete ${noun}`, icon: 'trash', destructive: true, onPress: remove },
        ],
      };

  return (
    <FormSheet
      title={`${isNew ? 'New' : 'Edit'} ${noun}`}
      moreMenu={moreMenu}
      onConfirm={isNew || dirty ? save : undefined}
      confirmDisabled={!validateActivity(draft).ok}
      confirmLabel={isNew ? `Add ${noun}` : 'Save changes'}
      dirty={dirty}
      discardMenu={
        isNew
          ? { title: `Discard this ${noun}?`, action: `Discard ${noun}` }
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
            placeholder={isEvent ? 'Event name' : 'What do you want to do?'}
            onChangeTitle={(title) => change({ title })}
            onOpenIcon={() =>
              openPicker('/activity/pick-icon', { color: draft.hue, icon: draft.icon, title: draft.title })
            }
          />
          <WhenCard
            draft={draft}
            today={today}
            onPressDate={() => openPicker('/activity/pick-date', { date: draft.date, today })}
            onPressTime={() =>
              openPicker('/activity/pick-time', {
                start: draft.start,
                durationMinutes: draft.durationMinutes,
                fallbackStart: lastStart ?? DEFAULT_START,
              })
            }
            onPressRepeat={() => openPicker('/activity/pick-repeat', draft)}
          />
          <ColourRow
            hue={draft.hue}
            onSelect={(hue) => change({ hue })}
            onOpenCustom={() => openPicker('/activity/pick-colour', { color: draft.hue, icon: draft.icon })}
          />
          {isEvent ? (
            <LocationSection
              location={draft.location}
              onChangeLocation={(location) => change({ location })}
              onFieldFocus={onFieldFocus}
            />
          ) : (
            <ChecklistSection
              title="Subtasks"
              itemName="Subtask"
              addLabel="Add subtask"
              hue={draft.hue}
              items={draft.subtasks}
              onChangeItems={(subtasks) => change({ subtasks })}
              onToggleItem={toggleSubtask}
              onFieldFocus={onFieldFocus}
            />
          )}
          <NotesSection notes={draft.notes} onChangeNotes={(notes) => change({ notes })} onFieldFocus={onFieldFocus} />
        </>
      )}
    </FormSheet>
  );
}
