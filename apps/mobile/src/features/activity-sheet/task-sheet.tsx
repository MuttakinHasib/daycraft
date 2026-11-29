import { durations, springs } from '@daycraft/design-tokens';
import {
  changeSummary,
  DEFAULT_START,
  draftChanged,
  EditScope,
  repeatForWeekdays,
  savedToast,
  templateChanged,
  validateActivity,
  VALIDATION_MESSAGES,
  type ActivityInput,
  type ISODate,
  type MinutesOfDay,
} from '@daycraft/domain';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, useState } from 'react';
import { Alert, Keyboard, Pressable, ScrollView, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  SlideInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPanel, useToast } from '@/components/ui';
import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { ScrollEdgeFade } from '@/components/ui/scroll-edge-fade';
import { activityRepository } from '@/data/activity-store';
import { markJustCreated } from '@/features/plan/plan-state';
import { askScope, ScopeAction, scopeToastSuffix } from '@/features/repeat/ask-scope';

import { confirmDiscard } from './discard';
import { type PickResult, subscribePick } from './pick-channel';
import { ColourRow } from './spine-colour-row';
import { IconRow } from './spine-icon-row';
import { IdentityRow } from './spine-identity';
import { NotesSection, SubtasksSection } from './spine-subtasks-notes';
import { SPINE_HEADER_HEIGHT, SpineHeader } from './spine-header';
import { WhenCard } from './spine-when-card';
import { useKeyboardInset } from './use-keyboard-inset';

type PickerPath =
  | '/activity/pick-date'
  | '/activity/pick-time'
  | '/activity/pick-repeat'
  | '/activity/pick-colour'
  | '/activity/pick-icon';

// Pulling the header this far down — or flicking it at this speed — dismisses the sheet;
// anything less springs back.
const DISMISS_TRANSLATION = 120;
const DISMISS_VELOCITY = 900;
// The drag activates after this small pull, so taps on × and the check still land.
const DRAG_ACTIVATION = 12;

interface TaskSheetProps {
  initial: ActivityInput;
  today: ISODate;
  /** The stored task being edited, or null while creating one. */
  activityId: string | null;
}

/**
 * The activity sheet's task flavor on the v3 spine (Liquid Glass over Plan): a floating header (× ·
 * centred "New task" or "Edit task" · accent confirm check) over a scroll of identity row → ICON row → WHEN card →
 * COLOR row → SUBTASKS → NOTES, and no bottom CTA — the header check commits the
 * draft. The route's slide-up carries the sheet's motion, and dragging the header pulls the sheet
 * down to dismiss it. The Date, Time, Repeat, Color and Icon rows open their drawers; subtask lines
 * and notes stage into the draft and commit with the task. The check stays disabled until the draft
 * is valid; while editing it appears only once something has changed, and a saved task has a ⋯ menu
 * (Duplicate, Delete task). Closing with unsaved changes asks first — the discard guard replaces
 * native swipe-to-dismiss; it covers edit sessions the same way.
 */
export function TaskSheet({ initial, today, activityId }: TaskSheetProps) {
  const toast = useToast();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { scrollRef, keyboardHeight, revealFocusedField, handleScroll, handleLayout } = useKeyboardInset();
  const isNew = activityId === null;
  // Editing compares the draft against the stored values and never writes back to `saved`: completion
  // stays on the capsule's check ring and subtask ticks stage into the draft here.
  const [saved] = useState(initial);
  const [draft, setDraft] = useState(initial);
  // Set once saving, deleting or discarding is done, so leaving skips the unsaved-changes question.
  const [leaving, setLeaving] = useState(false);
  // The last start the sheet held, so a task gone Anytime can pick its time up again.
  const [lastStart, setLastStart] = useState<MinutesOfDay | null>(initial.start);
  const dirty = draftChanged(saved, draft);
  const change = (changes: Partial<ActivityInput>) => setDraft((current) => ({ ...current, ...changes }));
  // The pickers are native form sheets over this one; each commit comes back here as a pick.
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

  // The close button and Android's back button both leave through router.back(); the
  // guard asks about unsaved changes before any of them may remove the sheet.
  usePreventRemove(dirty && !leaving, () => confirmDiscard(() => setLeaving(true)));
  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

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
        noun: 'task',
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
    // Deleting a repeating task asks which dates it takes; a one-off gets one plain question.
    if (saved.seriesId) {
      const scope = await askScope({ action: ScopeAction.DELETE, noun: 'task' });
      if (scope) removeWith(scope);
      return;
    }
    Alert.alert(`Delete “${saved.title}”?`, 'This can’t be undone.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete task', style: 'destructive', onPress: () => removeWith(EditScope.THIS) },
    ]);
  };

  // Closing through the drag runs the same guard: Discard leaves (the route's slide-down takes over
  // from the dragged offset); when the guard cancels ("Keep editing"), its callback springs the
  // sheet back below so it doesn't stay stuck at the drag.
  const requestClose = (onCancelled: () => void) => {
    if (dirty) confirmDiscard(() => setLeaving(true), onCancelled);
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
        // On a real close the route's slide-down takes over from wherever the drag left the sheet;
        // a cancelled guard ("Keep editing") springs the sheet back to rest.
        requestClose(() => dragY.set(withSpring(0, springs.snap)));
        return;
      }
      dragY.set(withSpring(0, springs.snap));
    },
  });

  // The copy opens as a new task in this sheet's place; nothing is saved until its check.
  const duplicate = () => {
    if (activityId) router.replace({ pathname: '/activity/new', params: { from: activityId } });
  };
  // The ⋯ of a saved task. Duplicating copies the stored task, so it waits for unsaved changes.
  const moreMenu: IconButtonMenu | undefined = isNew
    ? undefined
    : {
        title: dirty ? 'Save changes to duplicate' : undefined,
        items: [
          { label: 'Duplicate', icon: 'copy', disabled: dirty, onPress: duplicate },
          { label: 'Delete task', icon: 'trash', destructive: true, onPress: remove },
        ],
      };

  // Opens a picker as a native form sheet; its commit returns through the pick channel above.
  const openPicker = (pathname: PickerPath, value: object) => {
    Keyboard.dismiss();
    router.push({ pathname, params: { value: JSON.stringify(value) } });
  };

  return (
    <View className="flex-1">
      {/* Dims Plan so the sheet reads as a layer above it; a tap closes through the same guard as ×,
          which carries the Close label. */}
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => router.back()}
        className="absolute inset-0 bg-scrim"
      />
      {/* The entrance is on its own view: the drag below owns that view's transform. It only moves,
          because Liquid Glass stops drawing under an animated opacity. */}
      <Animated.View
        entering={reduceMotion ? undefined : SlideInDown.duration(durations.sheetUp)}
        pointerEvents="box-none"
        className="flex-1"
      >
        <Animated.View style={dragStyle} pointerEvents="box-none" className="flex-1 justify-end">
          <GlassPanel>
            <ScrollView
              keyboardShouldPersistTaps="handled"
              ref={scrollRef}
              onScroll={handleScroll}
              scrollEventThrottle={16}
              onLayout={handleLayout}
              // A growing note or a new subtask pushes the focused field down.
              onContentSizeChange={revealFocusedField}
              contentInset={{ bottom: keyboardHeight }}
              // Dragging the content down closes the keyboard.
              keyboardDismissMode="interactive"
              contentContainerClassName="gap-4 px-5"
              contentContainerStyle={{
                paddingTop: SPINE_HEADER_HEIGHT,
                paddingBottom: Math.max(insets.bottom, 16),
              }}
              scrollIndicatorInsets={{ top: SPINE_HEADER_HEIGHT, bottom: keyboardHeight }}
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
                onPick={(icon) => change({ icon })}
                onOpenPicker={() =>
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
              <SubtasksSection
                hue={draft.hue}
                subtasks={draft.subtasks}
                onChangeSubtasks={(subtasks) => change({ subtasks })}
                onFieldFocus={revealFocusedField}
              />
              <NotesSection
                notes={draft.notes}
                onChangeNotes={(notes) => change({ notes })}
                onFieldFocus={revealFocusedField}
              />
            </ScrollView>
            {/* After the scroll so it draws above it; outside it, so the check is reachable while typing. */}
            <View className="absolute inset-x-0 top-0">
              {/* No taller than the header, so nothing is veiled before it scrolls. */}
              <ScrollEdgeFade height={SPINE_HEADER_HEIGHT} />
              <GestureDetector gesture={pullToDismiss}>
                <View collapsable={false}>
                  <SpineHeader
                    title={isNew ? 'New task' : 'Edit task'}
                    onClose={() => router.back()}
                    closeMenu={
                      dirty
                        ? {
                            title: isNew ? 'Discard this task?' : 'Discard your changes?',
                            items: [
                              {
                                label: isNew ? 'Discard task' : 'Discard changes',
                                icon: 'trash',
                                destructive: true,
                                onPress: () => setLeaving(true),
                              },
                            ],
                          }
                        : undefined
                    }
                    moreMenu={moreMenu}
                    // While editing, the check appears once there is something to save. A new task
                    // keeps it: an untouched duplicate is saved with it.
                    onConfirm={isNew || dirty ? save : undefined}
                    confirmDisabled={!validateActivity(draft).ok}
                    confirmLabel={isNew ? 'Add task' : 'Save changes'}
                  />
                </View>
              </GestureDetector>
            </View>
          </GlassPanel>
        </Animated.View>
      </Animated.View>
    </View>
  );
}
