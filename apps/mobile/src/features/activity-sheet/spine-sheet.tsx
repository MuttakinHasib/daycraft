import { durations } from '@daycraft/design-tokens';
import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Pressable, useWindowDimensions, View } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  runOnJS,
  SlideInDown,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { GlassPanel } from '@/components/ui';
import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { ScrollEdgeFade } from '@/components/ui/scroll-edge-fade';

import { confirmDiscard } from './discard';
import { SPINE_HEADER_HEIGHT, SpineHeader, type SpineHeaderProps } from './spine-header';
import { useKeyboardInset } from './use-keyboard-inset';

// Pulling the header this far down — or flicking it at this speed — dismisses the sheet;
// anything less slides back.
const DISMISS_TRANSLATION = 120;
const DISMISS_VELOCITY = 900;
// Pulling the header up this far, or flicking it up at that same speed, expands the sheet.
const EXPAND_TRANSLATION = 40;
// The drag activates after this small pull either way, so taps on × and the check still land.
const DRAG_ACTIVATION: [number, number] = [-12, 12];
// The full sheet's share of the screen.
const FULL_HEIGHT_SHARE = 0.94;
// Height changes and a released drag move as the sheet opens: the slide-in's duration on its default curve.
const SETTLE = { duration: durations.sheetUp };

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
 * drawn on a transparent modal route. It opens at the height of its content; pulling the header up makes it full
 * height, and so does the keyboard while it is open. It owns that height, the unsaved-changes guard,
 * pull-to-dismiss and keyboard handling; the caller owns the draft.
 */
export function SpineSheet(props: SpineSheetProps) {
  const { title, moreMenu, onConfirm, confirmDisabled, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { scrollRef, keyboardHeight, keyboardOpen, revealFocusedField, noteOffset, handleLayout } =
    useKeyboardInset();
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  // Android's back button and a habit reminder's tap remove the route themselves, so the guard asks about unsaved
  // changes before they may. After Discard, what was stopped still happens, such as the tap reaching the Habits tab.
  const blockedRemoval = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !leaving, ({ repeat }) =>
    confirmDiscard(() => {
      blockedRemoval.current = repeat;
      onLeave();
    }),
  );

  // Closing through the drag runs the same guard: Discard leaves (the slide-down starts from the dragged
  // offset); when the guard cancels ("Keep editing"), its callback eases the
  // sheet back below so it doesn't stay stuck at the drag.
  const requestClose = (onCancelled: () => void) => {
    if (dirty) confirmDiscard(onLeave, onCancelled);
    else onLeave();
  };

  // × and a tap outside leave the same way as the check, so every close slides down.
  const close = () => {
    if (dirty) confirmDiscard(onLeave);
    else onLeave();
  };

  const scrollY = useSharedValue(0);
  // The scroll runs on the UI thread; only the keyboard's offset bookkeeping crosses to JavaScript,
  // and no more often than every 4pt — a per-event crossing re-runs JS work at 60Hz while scrolling.
  const notedOffset = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    const y = event.contentOffset.y;
    scrollY.set(y);
    if (Math.abs(y - notedOffset.get()) >= 4) {
      notedOffset.set(y);
      runOnJS(noteOffset)(y);
    }
  });

  // The sections are frozen per draft render: SpineSheet's own state changes (keyboard height, pull-up,
  // content size) re-render the sheet without rebuilding them, which was re-mounting-scale work on
  // every keyboard frame of change.
  const content = useMemo(() => children(revealFocusedField), [children, revealFocusedField]);

  // The sheet is as tall as its content until the person pulls it up or the keyboard opens.
  const fullHeight = useWindowDimensions().height * FULL_HEIGHT_SHARE;
  const [pulledUp, setPulledUp] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const expanded = pulledUp || keyboardOpen;
  // Content that already fills the screen leaves nothing to expand, so a pull-down closes straight away.
  const raised = pulledUp && contentHeight < fullHeight;
  // A floor under the content's own height: at 0 the sheet fits its content. The animation runs between the two
  // heights the sheet shows, so it moves from the first frame and stops where it lands.
  const fitHeight = Math.min(contentHeight, fullHeight);
  const minHeight = useSharedValue(0);
  const wasExpanded = useRef(false);
  useEffect(() => {
    // A closing sheet keeps its shape: the keyboard going down must not resize it on the way out.
    if (leaving || expanded === wasExpanded.current) return;
    wasExpanded.current = expanded;
    if (reduceMotion) {
      minHeight.set(expanded ? fullHeight : 0);
      return;
    }
    if (expanded) {
      minHeight.set(Math.max(minHeight.get(), fitHeight));
      minHeight.set(withTiming(fullHeight, SETTLE));
      return;
    }
    // Once down, the floor goes, so the sheet follows its content again.
    minHeight.set(
      withTiming(fitHeight, SETTLE, (finished) => {
        if (finished) minHeight.set(0);
      }),
    );
  }, [leaving, expanded, fitHeight, fullHeight, minHeight, reduceMotion]);
  const heightStyle = useAnimatedStyle(() => ({ minHeight: minHeight.get() }));

  // Dragging the header follows the finger downward; with Reduce Motion the sheet stays put and a
  // past-threshold release closes it directly.
  const dragY = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));

  // Leaving mirrors the opening: the sheet slides off the bottom while the dimmed screen clears, and only then does
  // the route go, with nothing left on it to see.
  // It travels its own height, not the screen's, so the whole move shows, down to the eased stop.
  const shownHeight = expanded ? fullHeight : fitHeight;
  const leaveDistance = useRef(shownHeight);
  // Held from before leaving: the keyboard going down on the way out must not retarget the slide.
  useEffect(() => {
    if (!leaving) leaveDistance.current = shownHeight;
  }, [leaving, shownHeight]);
  const scrimOpacity = useSharedValue(1);
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrimOpacity.get() }));
  useEffect(() => {
    if (!leaving) return;
    // Pops this sheet by its own key, never whatever is on top: Android's back button may have removed it during
    // the slide, and a plain back would then take the screen under it too. A removal the guard stopped goes in its
    // place, since it removes this sheet and goes on to where it was headed.
    const popSheet = () => {
      const state = navigation.getState();
      if (!state?.routes.some((route) => route.key === routeKey)) return;
      if (blockedRemoval.current) {
        blockedRemoval.current();
        return;
      }
      navigation.dispatch({ ...StackActions.pop(), source: routeKey, target: state.key });
    };
    Keyboard.dismiss();
    if (reduceMotion) {
      popSheet();
      return;
    }
    scrimOpacity.set(withTiming(0, SETTLE));
    dragY.set(
      withTiming(leaveDistance.current, SETTLE, (finished) => {
        if (finished) scheduleOnRN(popSheet);
      }),
    );
  }, [leaving, reduceMotion, dragY, scrimOpacity, navigation, routeKey]);
  // A sheet removed mid-slide stops its animation, so the slide never reports that it finished.
  useEffect(() => () => cancelAnimation(dragY), [dragY]);

  // Hands a released drag to the height, so only one of them moves while the sheet steps down. Both put the top
  // edge in the same place, so the swap is invisible; two animations started a frame apart would bob it. A drag
  // that went below the content's height keeps the rest as offset, which slides back up.
  const takeOverDrag = () => {
    const dragged = dragY.get();
    // The height on screen now, which is short of full while an expansion is still running.
    const shown = Math.min(Math.max(minHeight.get(), fitHeight), fullHeight);
    const left = shown - dragged;
    minHeight.set(Math.max(left, fitHeight));
    dragY.set(Math.max(0, fitHeight - left));
    dragY.set(withTiming(0, SETTLE));
  };

  const pullToDismiss = usePanGesture({
    activeOffsetY: DRAG_ACTIVATION,
    runOnJS: true,
    onUpdate: (event) => {
      if (!reduceMotion) dragY.set(Math.max(0, event.translationY));
    },
    onDeactivate: (event) => {
      if (event.translationY < -EXPAND_TRANSLATION || event.velocityY < -DISMISS_VELOCITY) {
        setPulledUp(true);
        return;
      }
      const pulled = event.translationY > DISMISS_TRANSLATION && event.velocityY >= 0;
      const flicked = event.velocityY > DISMISS_VELOCITY;
      if ((pulled || flicked) && (keyboardOpen || raised)) {
        // An expanded sheet steps down first: the keyboard closes, or the sheet returns to its content's height.
        if (keyboardOpen) {
          Keyboard.dismiss();
          // A sheet pulled up before typing stays full once the keyboard has gone.
          if (pulledUp) {
            dragY.set(withTiming(0, SETTLE));
            return;
          }
        } else {
          setPulledUp(false);
        }
        takeOverDrag();
        return;
      }
      if (pulled || flicked) {
        // On a real close the slide-down starts from wherever the drag left the sheet;
        // a cancelled guard ("Keep editing") eases the sheet back to rest.
        requestClose(() => dragY.set(withTiming(0, SETTLE)));
        return;
      }
      dragY.set(withTiming(0, SETTLE));
    },
  });

  const closeMenu: IconButtonMenu | undefined = dirty
    ? {
        title: discardMenu.title,
        items: [{ label: discardMenu.action, icon: 'trash', destructive: true, onPress: onLeave }],
      }
    : undefined;

  return (
    // A closing sheet takes no more touches, so the check cannot save a second time on the way out.
    <View pointerEvents={leaving ? 'none' : 'auto'} className="flex-1">
      {/* A tap on the dimmed screen closes through the discard guard. VoiceOver uses × instead. */}
      <Animated.View style={scrimStyle} className="absolute inset-0 bg-scrim">
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={close}
          className="flex-1"
        />
      </Animated.View>
      {/* Separate from the drag's transform. It only slides: Liquid Glass disappears under animated opacity. */}
      <Animated.View
        entering={reduceMotion ? undefined : SlideInDown.duration(durations.sheetUp)}
        pointerEvents="box-none"
        className="flex-1"
      >
        <Animated.View style={dragStyle} pointerEvents="box-none" className="flex-1 justify-end">
          <GlassPanel maxHeight={fullHeight}>
            <Animated.View style={heightStyle} className="shrink">
              {/* Reanimated's scroll handler needs the animated scroll view. */}
              <Animated.ScrollView
                keyboardShouldPersistTaps="handled"
                ref={scrollRef}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                onLayout={handleLayout}
                // A growing note or a new checklist row pushes the focused field down.
                onContentSizeChange={(_width, height) => {
                  setContentHeight(height);
                  revealFocusedField();
                }}
                contentInset={{ bottom: keyboardHeight }}
                keyboardDismissMode="interactive"
                contentContainerClassName="gap-4 px-page"
                contentContainerStyle={{
                  paddingTop: SPINE_HEADER_HEIGHT,
                  paddingBottom: Math.max(insets.bottom, 16),
                }}
                scrollIndicatorInsets={{ top: SPINE_HEADER_HEIGHT, bottom: keyboardHeight }}
              >
                {content}
              </Animated.ScrollView>
            </Animated.View>
            {/* Outside the scroll, so the check stays reachable while typing. */}
            <View className="absolute inset-x-0 top-0">
              <ScrollEdgeFade height={SPINE_HEADER_HEIGHT} scrollY={scrollY} />
              <GestureDetector gesture={pullToDismiss}>
                <View collapsable={false}>
                  <SpineHeader
                    title={title}
                    onClose={close}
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
