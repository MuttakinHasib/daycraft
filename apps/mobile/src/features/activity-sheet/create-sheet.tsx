import { durations } from '@daycraft/design-tokens';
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
import { ScrollView, View } from 'react-native';
import Animated, {
  useAnimatedKeyboard,
  useAnimatedStyle,
  useReducedMotion,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button, GlassPanel, sheetUp, useToast } from '@/components/ui';
import { activityRepository } from '@/data/activity-store';
import { markJustCreated } from '@/features/plan/plan-state';

import { confirmDiscard } from './discard';
import { ColourRow } from './spine-colour-row';
import { IconRow } from './spine-icon-row';
import { IdentityRow } from './spine-identity';
import { NotesSection, SubtasksSection } from './spine-subtasks-notes';
import { SpineHeader } from './spine-header';
import { WhenCard } from './spine-when-card';

// Create task floats this far above the bottom safe area.
const SAVE_LIFT = 30;

interface CreateTaskSheetProps {
  initial: ActivityInput;
  today: ISODate;
}

/**
 * The activity sheet's task flavor on the v3 spine (Liquid Glass over Plan): grabber → "New task" +
 * close → identity row → ICON row → WHEN card → COLOR row → SUBTASKS → NOTES → "Create task", which
 * commits the entry's defaults as a real task. WHEN rows, the dashed ⋯ and + swatches are inert until
 * their drawers land (tickets 02–05); subtasks and notes are not editable yet (ticket 06). Closing
 * with unsaved changes asks first — the discard guard replaces native swipe-to-dismiss.
 */
export function CreateTaskSheet({ initial, today }: CreateTaskSheetProps) {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const keyboard = useAnimatedKeyboard();
  const reduceMotion = useReducedMotion();
  // Creating never writes back to `saved`; edit mode (ticket 07) picks the setter up.
  const [saved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  // Set once saving or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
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

  // While typing, Create task steps aside: floating above the keyboard it would cover the field being
  // edited. It slides back when the keyboard goes down.
  const ctaLift = useAnimatedStyle(() => {
    const typing = keyboard.height.value > 0;
    return {
      paddingBottom: insets.bottom + SAVE_LIFT,
      opacity: withTiming(typing ? 0 : 1, { duration: durations.press }),
      transform: [{ translateY: withTiming(typing ? 24 : 0, { duration: durations.press }) }],
    };
  });

  return (
    <View className="flex-1">
      <Animated.View entering={reduceMotion ? undefined : sheetUp} className="flex-1 justify-end">
        <GlassPanel>
          <ScrollView
            keyboardShouldPersistTaps="handled"
            automaticallyAdjustKeyboardInsets
            // Dragging the content down closes the keyboard, which brings Create task back.
            keyboardDismissMode="interactive"
            contentContainerClassName="gap-5 px-5 pb-32"
          >
            <SpineHeader title="New task" onClose={() => router.back()} />
            <IdentityRow
              hue={draft.hue}
              icon={draft.icon}
              title={draft.title}
              onChangeTitle={(title) => change({ title })}
            />
            <IconRow icon={draft.icon} hue={draft.hue} title={draft.title} onPick={(icon) => change({ icon })} />
            <WhenCard draft={draft} today={today} />
            <ColourRow hue={draft.hue} onSelect={(hue) => change({ hue })} />
            <SubtasksSection hue={draft.hue} subtasks={draft.subtasks} />
            <NotesSection notes={draft.notes} />
          </ScrollView>
          <Animated.View
            pointerEvents="box-none"
            style={ctaLift}
            className="absolute inset-x-0 bottom-0 px-5"
          >
            <Button disabled={draft.title.trim() === ''} onPress={save}>
              Create task
            </Button>
          </Animated.View>
        </GlassPanel>
      </Animated.View>
    </View>
  );
}
