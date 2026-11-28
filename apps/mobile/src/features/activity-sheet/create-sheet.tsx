import { springs } from '@daycraft/design-tokens';
import {
  DEFAULT_START,
  draftChanged,
  repeatForWeekdays,
  savedToast,
  validateActivity,
  VALIDATION_MESSAGES,
  type ActivityInput,
  type ISODate,
  type MinutesOfDay,
} from '@daycraft/domain';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Keyboard, ScrollView, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPanel, useToast } from '@/components/ui';
import { activityRepository } from '@/data/activity-store';
import { markJustCreated } from '@/features/plan/plan-state';

import { confirmDiscard } from './discard';
import { DateDrawer } from './date-drawer';
import { ColourDrawer } from './colour-drawer';
import { IconDrawer } from './icon-drawer';
import { RepeatDrawer } from './repeat-drawer';
import { TimeDrawer } from './time-drawer';
import { ColourRow } from './spine-colour-row';
import { IconRow } from './spine-icon-row';
import { IdentityRow } from './spine-identity';
import { NotesSection, SubtasksSection } from './spine-subtasks-notes';
import { SpineHeader } from './spine-header';
import { WhenCard } from './spine-when-card';

// Pulling the header this far down — or flicking it at this speed — dismisses the sheet;
// anything less springs back.
const DISMISS_TRANSLATION = 120;
const DISMISS_VELOCITY = 900;
// The drag activates after this small pull, so taps on × and the check still land.
const DRAG_ACTIVATION = 12;

interface CreateTaskSheetProps {
  initial: ActivityInput;
  today: ISODate;
}

/**
 * The activity sheet's task flavor on the v3 spine (Liquid Glass over Plan): grabber → header (× ·
 * centred "New task" · accent confirm check) → identity row → ICON row → WHEN card → COLOR row →
 * SUBTASKS → NOTES, and no bottom CTA — the header check commits the entry's defaults as a real
 * task. The route's slide-up carries the sheet's motion, and dragging the header pulls the sheet
 * down to dismiss it. The Date, Time, Repeat, Color and Icon rows open their drawers; subtask lines
 * and notes stage into the draft and commit with the task. Closing with unsaved changes asks first
 * — the discard guard replaces native swipe-to-dismiss.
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
  // One drawer at a time: the slot holds the open drawer (date, time, repeat, color and icon), so
  // opening one closes any other, and null returns to the sheet.
  const [drawer, setDrawer] = useState<'date' | 'time' | 'repeat' | 'colour' | 'icon' | null>(null);
  // The last start the sheet held, so a task gone Anytime can pick its time up again.
  const [lastStart, setLastStart] = useState<MinutesOfDay | null>(initial.start);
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

  // Closing through the drag runs the same guard: Discard closes, Keep editing springs back below.
  const requestClose = () => {
    if (dirty) confirmDiscard(() => setLeaving(true));
    else setLeaving(true);
  };

  // Dragging the header follows the finger downward; with Reduce Motion the sheet stays put and a
  // past-threshold release closes it directly.
  const dragY = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));
  const pullToDismiss = usePanGesture({
    activeOffsetY: DRAG_ACTIVATION,
    runOnJS: true,
    onUpdate: (event) => {
      if (!reduceMotion) dragY.set(Math.max(0, event.translationY));
    },
    onDeactivate: (event) => {
      const pulled = event.translationY > DISMISS_TRANSLATION && event.velocityY >= 0;
      const flicked = event.velocityY > DISMISS_VELOCITY;
      if (pulled || flicked) {
        // The route's slide-down takes over from wherever the drag left the sheet.
        requestClose();
        return;
      }
      dragY.set(withSpring(0, springs.snap));
    },
  });

  return (
    <View className="flex-1">
      <Animated.View style={dragStyle} className="flex-1 justify-end">
        <GlassPanel>
          <GestureDetector gesture={pullToDismiss}>
            <View collapsable={false}>
              {/* The header sits outside the scroll, so the confirm check is reachable while typing. */}
              <SpineHeader
                title="New task"
                onClose={() => router.back()}
                onConfirm={save}
                confirmDisabled={draft.title.trim() === ''}
              />
            </View>
          </GestureDetector>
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
            <IconRow
              icon={draft.icon}
              hue={draft.hue}
              title={draft.title}
              onPick={(icon) => change({ icon })}
              onOpenPicker={() => {
                Keyboard.dismiss();
                setDrawer('icon');
              }}
            />
            <WhenCard
              draft={draft}
              today={today}
              onPressDate={() => {
                Keyboard.dismiss();
                setDrawer('date');
              }}
              onPressTime={() => {
                Keyboard.dismiss();
                setDrawer('time');
              }}
              onPressRepeat={() => {
                Keyboard.dismiss();
                setDrawer('repeat');
              }}
            />
            <ColourRow
              hue={draft.hue}
              onSelect={(hue) => change({ hue })}
              onOpenCustom={() => {
                Keyboard.dismiss();
                setDrawer('colour');
              }}
            />
            <SubtasksSection
              hue={draft.hue}
              subtasks={draft.subtasks}
              onChangeSubtasks={(subtasks) => change({ subtasks })}
            />
            <NotesSection notes={draft.notes} onChangeNotes={(notes) => change({ notes })} />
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
      {drawer === 'time' && (
        <TimeDrawer
          start={draft.start}
          durationMinutes={draft.durationMinutes}
          fallbackStart={lastStart ?? DEFAULT_START}
          onClose={() => setDrawer(null)}
          onCommit={(start, durationMinutes) => {
            if (start !== null) setLastStart(start);
            change({ start, durationMinutes });
            setDrawer(null);
          }}
        />
      )}
      {drawer === 'repeat' && (
        <RepeatDrawer
          repeat={draft}
          onClose={() => setDrawer(null)}
          onCommit={(weekdays) => {
            // null keeps a repeat the drawer cannot represent untouched; empty means one-time.
            if (weekdays) change(repeatForWeekdays(weekdays));
            setDrawer(null);
          }}
        />
      )}
      {drawer === 'colour' && (
        <ColourDrawer
          color={draft.hue}
          icon={draft.icon}
          onClose={() => setDrawer(null)}
          onCommit={(color) => {
            change({ hue: color });
            setDrawer(null);
          }}
        />
      )}
      {drawer === 'icon' && (
        <IconDrawer
          color={draft.hue}
          icon={draft.icon}
          title={draft.title}
          onClose={() => setDrawer(null)}
          onCommit={(icon) => {
            change({ icon });
            setDrawer(null);
          }}
        />
      )}
    </View>
  );
}
