import { useNavigation, usePreventRemove, useRoute } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { useEffect, useMemo, useRef } from 'react';
import { Keyboard, View } from 'react-native';
import Animated, { useAnimatedScrollHandler, useSharedValue } from 'react-native-reanimated';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { initialWindowMetrics } from 'react-native-safe-area-context';

import type { IconButtonMenu } from '@/components/ui/icon-button-types';
import { ScrollEdgeFade } from '@/components/ui/scroll-edge-fade';

import { confirmDiscard } from './discard';
import type { SheetHostProps } from './sheet-host-types';
import { SPINE_HEADER_HEIGHT, SpineHeader } from './spine-header';

const LIQUID_GLASS = isLiquidGlassAvailable();

/**
 * iOS's create or edit sheet: the route presents it as the system's form sheet sized to its content,
 * so UIKit draws the slide, the interactive swipe-down dismissal from anywhere and the rise above the
 * keyboard. This component draws what the sheet holds — the floating header over one scroll of
 * sections — and owns the unsaved-changes guard, which is what resists the native swipe. The caller
 * owns the draft.
 */
export function SpineSheet(props: SheetHostProps) {
  const { title, moreMenu, onConfirm, confirmDisabled, confirmLabel } = props;
  const { dirty, discardMenu, leaving, onLeave, children } = props;
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  const blockedRemoval = useRef<(() => void) | null>(null);
  usePreventRemove(dirty && !leaving, ({ repeat }) =>
    confirmDiscard(() => {
      blockedRemoval.current = repeat;
      onLeave();
    }),
  );

  const close = () => {
    if (dirty) confirmDiscard(onLeave);
    else onLeave();
  };

  const scrollY = useSharedValue(0);
  const scrollHandler = useAnimatedScrollHandler((event) => {
    scrollY.set(event.contentOffset.y);
  });

  const content = useMemo(() => children(() => {}), [children]);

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
    <View pointerEvents={leaving ? 'none' : 'auto'} className="flex-1">
      <Animated.ScrollView
        keyboardShouldPersistTaps="handled"
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        contentContainerClassName="gap-4 px-page"
        contentContainerStyle={{
          paddingTop: SPINE_HEADER_HEIGHT,
          paddingBottom: Math.max(initialWindowMetrics?.insets.bottom ?? 0, 16),
        }}
        scrollIndicatorInsets={{ top: SPINE_HEADER_HEIGHT }}
      >
        {content}
      </Animated.ScrollView>
      <View className="absolute inset-x-0 top-0">
        {!LIQUID_GLASS && <ScrollEdgeFade height={SPINE_HEADER_HEIGHT} scrollY={scrollY} />}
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
