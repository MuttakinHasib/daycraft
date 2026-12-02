import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Keyboard, View, useWindowDimensions } from 'react-native';
import Animated, { runOnJS, useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { initialWindowMetrics, useSafeAreaInsets } from 'react-native-safe-area-context';

import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { ScrollEdgeFade } from '@/components/ui/scroll-edge-fade';

import { confirmDiscard } from './discard';
import { planDetents } from './sheet-detents';
import type { SheetHostProps } from './sheet-host-types';
import { SPINE_HEADER_HEIGHT, SpineHeader } from './spine-header';
import { useKeyboardInset } from './use-keyboard-inset';

/**
 * iOS's create or edit sheet: the route presents it as the system's form sheet, so UIKit draws the
 * slide, the interactive swipe-down dismissal from anywhere, the fitted detent and the rise above
 * the keyboard. This component draws what the sheet holds — the floating header over one scroll of
 * sections — and owns the unsaved-changes guard, which is what resists the native swipe. The caller
 * owns the draft.
 */
export function SpineSheet(props: SheetHostProps) {
  const { title, moreMenu, onConfirm, confirmDisabled, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const insets = useSafeAreaInsets();
  const { height: screenHeight } = useWindowDimensions();
  // The system sizes detent fractions against the sheet's maximum detent — the screen minus its top
  // inset — so the plan measures against the same base, or every fitted sheet comes out short.
  const detentBase = screenHeight - (initialWindowMetrics?.insets.top ?? 0);
  // The native sheet rises above the keyboard itself, so the scroll takes no keyboard inset: that
  // would size the content twice and stretch the fitted detent. The field reveal stays for the tall,
  // scrollable sheet, where the keyboard can still cover a focused field.
  const { scrollRef, revealFocusedField, noteOffset, handleLayout } = useKeyboardInset();
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  // The detents the sheet presents now; the plan compares against them so the options only move when
  // the content's fitted height does so meaningfully.
  const presentedDetents = useRef<number[]>([]);
  const measureContent = (contentHeight: number) => {
    const plan = planDetents({ contentHeight, screenHeight: detentBase, current: presentedDetents.current });
    if (!plan.changed) return;
    presentedDetents.current = plan.detents;
    navigation.setOptions({ sheetAllowedDetents: plan.detents });
  };

  // A habit reminder's tap removes the route itself, so the guard asks about unsaved changes before
  // it may; it is also what stops a swipe on a dirty sheet. After Discard, what was stopped still
  // happens, such as the tap reaching the Habits tab.
  const blockedRemoval = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !leaving, ({ repeat }) =>
    confirmDiscard(() => {
      blockedRemoval.current = repeat;
      onLeave();
    }),
  );

  // × leaves the same way as the check, so every close asks the same question.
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

  // The sections are frozen per draft render: the sheet's own state changes re-render the sheet
  // without rebuilding them, which was re-mounting-scale work on every keyboard frame of change.
  const content = useMemo(() => children(revealFocusedField), [children, revealFocusedField]);

  // Leaving hands the route back to UIKit, which draws the slide-down. It pops this sheet by its own
  // key, never whatever is on top, and a removal the guard stopped goes in its place, since it
  // removes this sheet and goes on to where it was headed.
  useEffect(() => {
    if (!leaving) return;
    Keyboard.dismiss();
    const state = navigation.getState();
    if (!state?.routes.some((route) => route.key === routeKey)) return;
    if (blockedRemoval.current) {
      blockedRemoval.current();
      return;
    }
    navigation.dispatch({ ...StackActions.pop(), source: routeKey, target: state.key });
  }, [leaving, navigation, routeKey]);

  const closeMenu: IconButtonMenu | undefined = dirty
    ? {
        title: discardMenu.title,
        items: [{ label: discardMenu.action, icon: 'trash', destructive: true, onPress: onLeave }],
      }
    : undefined;

  return (
    // A closing sheet takes no more touches, so the check cannot save a second time on the way out.
    <View pointerEvents={leaving ? 'none' : 'auto'} className="flex-1">
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        ref={scrollRef}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        onLayout={handleLayout}
        // A growing note or a new checklist row pushes the focused field down, and moves the sheet's
        // fitted detent with it.
        onContentSizeChange={(width, height) => {
          measureContent(height);
          revealFocusedField();
        }}
        contentContainerClassName="gap-4 px-page"
        contentContainerStyle={{
          paddingTop: SPINE_HEADER_HEIGHT,
          paddingBottom: Math.max(insets.bottom, 16),
        }}
        scrollIndicatorInsets={{ top: SPINE_HEADER_HEIGHT }}
      >
        {content}
      </Animated.ScrollView>
      {/* Outside the scroll, so the check stays reachable while typing. */}
      <View className="absolute inset-x-0 top-0">
        <ScrollEdgeFade height={SPINE_HEADER_HEIGHT} scrollY={scrollY} />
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
    </View>
  );
}
