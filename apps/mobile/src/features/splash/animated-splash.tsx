import * as SplashScreen from 'expo-splash-screen';
import { useEffect, useState } from 'react';
import { StyleSheet } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { SPLASH_TIMING } from '@/features/splash/mark-particles';
import { SplashMarkCanvas } from '@/features/splash/splash-mark-canvas';
import { useThemeColors } from '@/theme/app-theme';

// The native launch screen (background only) stays up until this overlay has drawn the same frame.
void SplashScreen.preventAutoHideAsync();

interface AnimatedSplashProps {
  /** True once the app can show its first screen; the animation plays, then the overlay leaves. */
  ready: boolean;
}

/** With Reduce Motion the clock stays here, where the mark is solid and whole. */
const STILL_FRAME_MS = SPLASH_TIMING.solidIn + SPLASH_TIMING.solid;

/**
 * The launch animation. The native launch screen shows only the background, so the mark gathers
 * there out of grain, holds solid, then breaks up from its top right corner and rises away before
 * everything fades into the app. 2.6s; Reduce Motion shows the whole mark and only fades.
 */
export function AnimatedSplash({ ready }: AnimatedSplashProps) {
  const colors = useThemeColors();
  const reduceMotion = useReducedMotion();
  const [drawn, setDrawn] = useState(false);
  const [done, setDone] = useState(false);

  const clock = useSharedValue(0);
  const out = useSharedValue(0);

  useEffect(() => {
    if (!ready || !drawn) return;
    const finish = (finished?: boolean) => {
      'worklet';
      if (finished) scheduleOnRN(setDone, true);
    };
    if (reduceMotion) {
      clock.set(STILL_FRAME_MS);
      out.set(withDelay(400, withTiming(1, { duration: 300 }, finish)));
      return;
    }
    // Every part of the mark reads its own timing off this one linear clock.
    clock.set(withTiming(SPLASH_TIMING.total, { duration: SPLASH_TIMING.total, easing: Easing.linear }));
    const fade = { duration: SPLASH_TIMING.total - SPLASH_TIMING.out, easing: Easing.in(Easing.quad) };
    out.set(withDelay(SPLASH_TIMING.out, withTiming(1, fade, finish)));
  }, [ready, drawn, reduceMotion, clock, out]);

  const rootStyle = useAnimatedStyle(() => ({ opacity: 1 - out.get() }));

  const onLayout = () => {
    if (drawn) return;
    setDrawn(true);
    // The overlay now shows the launch screen's frame (the plain background), so the native screen can go.
    requestAnimationFrame(() => SplashScreen.hide());
  };

  if (done) return null;
  return (
    <Animated.View
      onLayout={onLayout}
      accessible
      accessibilityLabel="Daycraft"
      style={[StyleSheet.absoluteFill, { backgroundColor: colors.canvas, zIndex: 1000 }, rootStyle]}
    >
      <SplashMarkCanvas clock={clock} />
    </Animated.View>
  );
}
