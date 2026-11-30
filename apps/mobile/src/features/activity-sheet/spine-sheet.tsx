import { durations, springs } from '@daycraft/design-tokens';
import { router, usePreventRemove } from 'expo-router';
import { useEffect, type ReactNode } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  SlideInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GlassPanel } from '@/components/ui';
import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { ScrollEdgeFade } from '@/components/ui/scroll-edge-fade';

import { confirmDiscard } from './discard';
import { SPINE_HEADER_HEIGHT, SpineHeader, type SpineHeaderProps } from './spine-header';
import { useKeyboardInset } from './use-keyboard-inset';

// Pulling the header this far down — or flicking it at this speed — dismisses the sheet;
// anything less springs back.
const DISMISS_TRANSLATION = 120;
const DISMISS_VELOCITY = 900;
// The drag activates after this small pull, so taps on × and the check still land.
const DRAG_ACTIVATION = 12;

/** The wording of the menu × turns into while there are unsaved changes. */
interface DiscardMenu {
  /** The question, such as "Discard your changes?". */
  title: string;
  /** The destructive item, such as "Discard changes". */
  action: string;
}

type SheetHeaderProps = Pick<
  SpineHeaderProps,
  'title' | 'moreMenu' | 'onConfirm' | 'confirmDisabled' | 'confirmLabel'
>;

interface SpineSheetProps extends SheetHeaderProps {
  /** There are unsaved changes, so every way of closing asks first. */
  dirty: boolean;
  discardMenu: DiscardMenu;
  /** True once the caller has saved or deleted, or the person has discarded: the sheet closes without asking. */
  leaving: boolean;
  /** Sets `leaving`: the sheet calls it for a discard, or for a pull-down with nothing to lose. */
  onLeave: () => void;
  /** The sheet's sections. Each of their text fields calls `onFieldFocus` to stay above the keyboard. */
  children: (onFieldFocus: () => void) => ReactNode;
}

/**
 * A create or edit sheet over a dimmed screen: a glass panel with a floating header and one scroll of sections,
 * drawn on a transparent modal route. It owns the unsaved-changes guard, pull-to-dismiss and keyboard handling;
 * the caller owns the draft.
 */
export function SpineSheet(props: SpineSheetProps) {
  const { title, moreMenu, onConfirm, confirmDisabled, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { scrollRef, keyboardHeight, revealFocusedField, handleScroll, handleLayout } = useKeyboardInset();

  // The close button and Android's back button both leave through router.back(); the
  // guard asks about unsaved changes before any of them may remove the sheet.
  usePreventRemove(dirty && !leaving, () => confirmDiscard(onLeave));
  useEffect(() => {
    if (leaving) router.back();
  }, [leaving]);

  // Closing through the drag runs the same guard: Discard leaves (the route's slide-down takes over
  // from the dragged offset); when the guard cancels ("Keep editing"), its callback springs the
  // sheet back below so it doesn't stay stuck at the drag.
  const requestClose = (onCancelled: () => void) => {
    if (dirty) confirmDiscard(onLeave, onCancelled);
    else onLeave();
  };

  const scrollY = useSharedValue(0);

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

  const closeMenu: IconButtonMenu | undefined = dirty
    ? {
        title: discardMenu.title,
        items: [{ label: discardMenu.action, icon: 'trash', destructive: true, onPress: onLeave }],
      }
    : undefined;

  return (
    <View className="flex-1">
      {/* A tap on the dimmed screen closes through the discard guard. VoiceOver uses × instead. */}
      <Pressable
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        onPress={() => router.back()}
        className="absolute inset-0 bg-scrim"
      />
      {/* Separate from the drag's transform. It only slides: Liquid Glass disappears under animated opacity. */}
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
              onScroll={(event) => {
                scrollY.set(event.nativeEvent.contentOffset.y);
                handleScroll(event);
              }}
              scrollEventThrottle={16}
              onLayout={handleLayout}
              // A growing note or a new checklist row pushes the focused field down.
              onContentSizeChange={revealFocusedField}
              contentInset={{ bottom: keyboardHeight }}
              keyboardDismissMode="interactive"
              contentContainerClassName="gap-4 px-page"
              contentContainerStyle={{
                paddingTop: SPINE_HEADER_HEIGHT,
                paddingBottom: Math.max(insets.bottom, 16),
              }}
              scrollIndicatorInsets={{ top: SPINE_HEADER_HEIGHT, bottom: keyboardHeight }}
            >
              {children(revealFocusedField)}
            </ScrollView>
            {/* Outside the scroll, so the check stays reachable while typing. */}
            <View className="absolute inset-x-0 top-0">
              <ScrollEdgeFade height={SPINE_HEADER_HEIGHT} scrollY={scrollY} />
              <GestureDetector gesture={pullToDismiss}>
                <View collapsable={false}>
                  <SpineHeader
                    title={title}
                    onClose={() => router.back()}
                    closeMenu={closeMenu}
                    moreMenu={moreMenu}
                    onConfirm={onConfirm}
                    confirmDisabled={confirmDisabled}
                    confirmLabel={confirmLabel}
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
