import {
  draftChanged,
  savedToast,
  validateActivity,
  VALIDATION_MESSAGES,
  type ActivityInput,
  type ISODate,
} from '@daycraft/domain';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPanel, sheetUp, useToast } from '@/components/ui';
import { activityRepository } from '@/data/activity-store';
import { markJustCreated } from '@/features/plan/plan-state';

import { confirmDiscard } from './discard';
import { DateDrawer } from './date-drawer';
import { ColourRow } from './spine-colour-row';
import { IconRow } from './spine-icon-row';
import { IdentityRow } from './spine-identity';
import { NotesSection, SubtasksSection } from './spine-subtasks-notes';
import { SpineHeader } from './spine-header';
import { WhenCard } from './spine-when-card';

interface CreateTaskSheetProps {
  initial: ActivityInput;
  today: ISODate;
}

/**
 * The activity sheet's task flavor on the v3 spine (Liquid Glass over Plan): grabber → header (× ·
 * centred "New task" · accent confirm check) → identity row → ICON row → WHEN card → COLOR row →
 * SUBTASKS → NOTES, and no bottom CTA — the header check commits the entry's defaults as a real
 * task. The Date row opens the date drawer; Time, Repeat, the dashed ⋯ and + swatches are inert
 * until their drawers land (tickets 03–05); subtasks and notes are not editable yet (ticket 06).
 * Closing with unsaved changes asks first — the discard guard replaces native swipe-to-dismiss.
 */
export function CreateTaskSheet({ initial, today }: CreateTaskSheetProps) {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  // Creating never writes back to `saved`; edit mode (ticket 07) picks the setter up.
  const [saved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  // Set once saving or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
  // One drawer at a time: the slot holds the open drawer (Date now; Time, Repeat, Color next), so
  // opening one closes any other, and null returns to the sheet.
  const [drawer, setDrawer] = useState<'date' | null>(null);
  const dirty = draftChanged(saved, draft);
  const change = (changes: Partial<ActivityInput>) => setDraft((current) => ({ ...current, ...changes }));

  // The grabber, the close button and Android's back button all leave through router.back(); the
  // guard asks about unsaved changes before any of them may remove the sheet.
  usePreventRemove(dirty && !leaving, () => confirmDiscard(() => setLeaving(true)));
  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

  const save = () => {
    const result = validateActivity(draft);
    if (!result.ok) {
      toast(VALIDATION_MESSAGES[result.reason]);
      return;
    }
    const written = activityRepository.create(result.value);
    markJustCreated(written.id);
    toast(savedToast({ activity: written, today, created: true }));
    setLeaving(true);
  };

  return (
    <View className="flex-1">
      <Animated.View entering={reduceMotion ? undefined : sheetUp} className="flex-1 justify-end">
        <GlassPanel>
          {/* The header sits outside the scroll, so the confirm check is reachable while typing. */}
          <SpineHeader
            title="New task"
            onClose={() => router.back()}
            onConfirm={save}
            confirmDisabled={draft.title.trim() === ''}
          />
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            // Dragging the content down closes the keyboard.
            keyboardDismissMode="interactive"
            contentContainerClassName="gap-5 px-5"
            contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
          >
            <IdentityRow
              hue={draft.hue}
              icon={draft.icon}
              title={draft.title}
              onChangeTitle={(title) => change({ title })}
            />
            <IconRow icon={draft.icon} hue={draft.hue} title={draft.title} onPick={(icon) => change({ icon })} />
            <WhenCard
              draft={draft}
              today={today}
              onPressDate={() => {
                Keyboard.dismiss();
                setDrawer('date');
              }}
            />
            <ColourRow hue={draft.hue} onSelect={(hue) => change({ hue })} />
            <SubtasksSection hue={draft.hue} subtasks={draft.subtasks} />
            <NotesSection notes={draft.notes} />
          </ScrollView>
        </GlassPanel>
      </Animated.View>
      {drawer === 'date' && (
        <DateDrawer
          date={draft.date}
          today={today}
          onClose={() => setDrawer(null)}
          onCommit={(date) => {
            change({ date });
            setDrawer(null);
          }}
        />
      )}
    </View>
  );
}
