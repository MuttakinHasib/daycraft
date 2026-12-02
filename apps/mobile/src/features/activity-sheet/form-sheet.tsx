import { durations } from '@daycraft/design-tokens';
import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useEffect, useMemo, useRef, useState } from 'react';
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
import type { FormSheetProps } from './form-sheet-types';
import { SPINE_HEADER_HEIGHT, SpineHeader } from './spine-header';
import { useKeyboardInset } from './use-keyboard-inset';

const DISMISS_TRANSLATION = 120;
const DISMISS_VELOCITY = 900;
const EXPAND_TRANSLATION = 40;
const DRAG_ACTIVATION: [number, number] = [-12, 12];
const FULL_HEIGHT_SHARE = 0.94;
const SETTLE = { duration: durations.sheetUp };

export function FormSheet(props: FormSheetProps) {
  const { title, moreMenu, onConfirm, confirmDisabled, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { scrollRef, keyboardHeight, keyboardOpen, revealFocusedField, noteOffset, handleLayout } = useKeyboardInset();
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  const blockedRemoval = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !leaving, ({ repeat }) =>
    confirmDiscard(() => {
      blockedRemoval.current = repeat;
      onLeave();
    }),
  );

  const requestClose = (onCancelled: () => void) => {
    if (dirty) confirmDiscard(onLeave, onCancelled);
    else onLeave();
  };

  const close = () => {
    if (dirty) confirmDiscard(onLeave);
    else onLeave();
  };

  const scrollY = useSharedValue(0);
  const notedOffset = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    const y = event.contentOffset.y;
    scrollY.set(y);
    if (Math.abs(y - notedOffset.get()) >= 4) {
      notedOffset.set(y);
      runOnJS(noteOffset)(y);
    }
  });

  const content = useMemo(() => children(revealFocusedField), [children, revealFocusedField]);

  const fullHeight = useWindowDimensions().height * FULL_HEIGHT_SHARE;
  const [pulledUp, setPulledUp] = useState(false);
  const [contentHeight, setContentHeight] = useState(0);
  const expanded = pulledUp || keyboardOpen;
  const raised = pulledUp && contentHeight < fullHeight;
  const fitHeight = Math.min(contentHeight, fullHeight);
  const minHeight = useSharedValue(0);
  const wasExpanded = useRef(false);
  useEffect(() => {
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
    minHeight.set(
      withTiming(fitHeight, SETTLE, (finished) => {
        if (finished) minHeight.set(0);
      }),
    );
  }, [leaving, expanded, fitHeight, fullHeight, minHeight, reduceMotion]);
  const heightStyle = useAnimatedStyle(() => ({ minHeight: minHeight.get() }));

  const dragY = useSharedValue(0);
  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));

  const shownHeight = expanded ? fullHeight : fitHeight;
  const leaveDistance = useRef(shownHeight);
  useEffect(() => {
    if (!leaving) leaveDistance.current = shownHeight;
  }, [leaving, shownHeight]);
  const scrimOpacity = useSharedValue(1);
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrimOpacity.get() }));
  useEffect(() => {
    if (!leaving) return;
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
  useEffect(() => () => cancelAnimation(dragY), [dragY]);

  const takeOverDrag = () => {
    const dragged = dragY.get();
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
        if (keyboardOpen) {
          Keyboard.dismiss();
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
    <View pointerEvents={leaving ? 'none' : 'auto'} className="flex-1">
      <Animated.View style={scrimStyle} className="absolute inset-0 bg-scrim">
        <Pressable
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          onPress={close}
          className="flex-1"
        />
      </Animated.View>
      <Animated.View
        entering={reduceMotion ? undefined : SlideInDown.duration(durations.sheetUp)}
        pointerEvents="box-none"
        className="flex-1"
      >
        <Animated.View style={dragStyle} pointerEvents="box-none" className="flex-1 justify-end">
          <GlassPanel maxHeight={fullHeight}>
            <Animated.View style={heightStyle} className="shrink">
              <Animated.ScrollView
                keyboardShouldPersistTaps="handled"
                ref={scrollRef}
                onScroll={scrollHandler}
                scrollEventThrottle={16}
                onLayout={handleLayout}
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
