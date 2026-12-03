import { durations, glass, radii, SemanticColor, shadows, springs } from '@daycraft/design-tokens';
import { useNavigation, useRoute } from 'expo-router';
import { StackActions } from 'expo-router/react-navigation';
import { createContext, use, useEffect, useRef, useState, type ReactNode } from 'react';
import { Keyboard, Platform, Pressable, useWindowDimensions, View, type LayoutChangeEvent } from 'react-native';
import { GestureDetector, usePanGesture, type PanGesture } from 'react-native-gesture-handler';
import Animated, {
  cancelAnimation,
  SlideInDown,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaInsetsContext, useSafeAreaInsets } from 'react-native-safe-area-context';
import { scheduleOnRN } from 'react-native-worklets';

import { GlassBehindContext } from '@/components';
import { DrawnGlass } from '@/components/glass/drawn-glass';
import { GlassSurface } from '@/components/glass/glass-surface';

const MAX_HEIGHT_SHARE = 0.92;
const DISMISS_TRANSLATION = 100;
const DISMISS_VELOCITY = 800;
const DRAG_ACTIVATION = 12;
const UPWARD_RUBBER = 0.15;
const SETTLE = { duration: durations.sheetUp };
const FALLBACK_PANEL_HEIGHT = 420;

type DismissPicker = (afterClose?: () => void) => void;

const PickerDismissContext = createContext<DismissPicker | null>(null);
const PickerDragGestureContext = createContext<PanGesture | null>(null);

export interface PickerFrameProps {
  surface?: boolean;
  children: ReactNode;
}

interface PickerDragAreaProps {
  children: ReactNode;
}

export function usePickerDismiss(): DismissPicker {
  const dismiss = use(PickerDismissContext);
  return dismiss ?? ((afterClose?: () => void) => afterClose?.());
}

export function PickerDragArea({ children }: PickerDragAreaProps) {
  const gesture = use(PickerDragGestureContext);
  if (!gesture) return children;
  return (
    <GestureDetector gesture={gesture}>
      <View collapsable={false}>{children}</View>
    </GestureDetector>
  );
}

function OverlayPickerFrame({ surface = false, children }: PickerFrameProps) {
  const insets = useSafeAreaInsets();
  const { height: windowHeight } = useWindowDimensions();
  const behind = use(GlassBehindContext);
  const reduceMotion = useReducedMotion();
  const navigation = useNavigation();
  const { key: routeKey } = useRoute();

  const [leaving, setLeaving] = useState(false);
  const leavingRef = useRef(false);
  const afterCloseRef = useRef<(() => void) | undefined>(undefined);
  const panelHeightRef = useRef(FALLBACK_PANEL_HEIGHT);

  const dragY = useSharedValue(0);
  const scrimOpacity = useSharedValue(1);

  const finishClose = () => {
    const callback = afterCloseRef.current;
    afterCloseRef.current = undefined;
    if (callback) {
      callback();
      return;
    }
    const state = navigation.getState();
    if (!state?.routes.some((route) => route.key === routeKey)) return;
    navigation.dispatch({ ...StackActions.pop(), source: routeKey, target: state.key });
  };

  const dismiss: DismissPicker = (afterClose) => {
    if (leavingRef.current) return;
    leavingRef.current = true;
    afterCloseRef.current = afterClose;
    setLeaving(true);
    Keyboard.dismiss();
    if (reduceMotion) {
      finishClose();
      return;
    }
    scrimOpacity.set(withTiming(0, SETTLE));
    dragY.set(
      withTiming(panelHeightRef.current, SETTLE, (finished) => {
        if (finished) scheduleOnRN(finishClose);
      }),
    );
  };

  useEffect(() => () => cancelAnimation(dragY), [dragY]);

  const pullToDismiss = usePanGesture({
    activeOffsetY: DRAG_ACTIVATION,
    runOnJS: true,
    onUpdate: (event) => {
      if (reduceMotion || leavingRef.current) return;
      const offset = event.translationY < 0 ? event.translationY * UPWARD_RUBBER : event.translationY;
      dragY.set(offset);
    },
    onDeactivate: (event) => {
      if (leavingRef.current) return;
      const pulled = event.translationY > DISMISS_TRANSLATION && event.velocityY >= 0;
      const flicked = event.velocityY > DISMISS_VELOCITY;
      if (pulled || flicked) {
        dismiss();
        return;
      }
      dragY.set(reduceMotion ? 0 : withSpring(0, springs.snap));
    },
  });

  const dragStyle = useAnimatedStyle(() => ({ transform: [{ translateY: dragY.get() }] }));
  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrimOpacity.get() }));

  const onPanelLayout = (event: LayoutChangeEvent) => {
    const { height } = event.nativeEvent.layout;
    if (height > 0) panelHeightRef.current = height;
  };

  const panelShape = {
    maxHeight: windowHeight * MAX_HEIGHT_SHARE,
    borderTopLeftRadius: radii.sheet.px,
    borderTopRightRadius: radii.sheet.px,
    overflow: 'hidden',
    boxShadow: shadows.lift,
  } as const;

  const panelContent = (
    <View className="shrink" style={{ paddingBottom: insets.bottom }}>
      <SafeAreaInsetsContext value={{ ...insets, bottom: 0 }}>{children}</SafeAreaInsetsContext>
    </View>
  );

  const entering = reduceMotion
    ? undefined
    : SlideInDown.springify()
        .stiffness(springs.snap.stiffness)
        .damping(springs.snap.damping)
        .mass(springs.snap.mass);

  return (
    <PickerDismissContext value={dismiss}>
      <PickerDragGestureContext value={pullToDismiss}>
        <View pointerEvents={leaving ? 'none' : 'auto'} className="flex-1 justify-end">
          <Animated.View style={scrimStyle} className="absolute inset-0 bg-scrim">
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close"
              onPress={() => dismiss()}
              className="flex-1"
            />
          </Animated.View>
          <Animated.View entering={entering} pointerEvents="box-none" className="flex-1 justify-end">
            <Animated.View accessibilityViewIsModal onLayout={onPanelLayout} style={dragStyle}>
              <View style={panelShape}>
                {Platform.OS === 'android' ? (
                  <GlassSurface
                    behind={behind}
                    radius={radii.sheet.px}
                    topOnly
                    veilColor={surface ? SemanticColor.SURFACE : SemanticColor.ELEVATED}
                    veilOpacity={surface ? glass.denseVeilOpacity : undefined}
                  />
                ) : (
                  <View className="absolute inset-0">
                    <DrawnGlass radius={0} className="flex-1" />
                  </View>
                )}
                {panelContent}
              </View>
            </Animated.View>
          </Animated.View>
        </View>
      </PickerDragGestureContext>
    </PickerDismissContext>
  );
}

export function PickerFrame({ surface = false, children }: PickerFrameProps) {
  if (Platform.OS === 'ios') return children;
  return <OverlayPickerFrame surface={surface}>{children}</OverlayPickerFrame>;
}
