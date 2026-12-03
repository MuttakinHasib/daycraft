import { glass, withOpacity } from '@daycraft/design-tokens';
import { BlurView } from 'expo-blur';
import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { cn } from '@/lib/cn';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { glassRim } from './glass-rim';

interface DrawnGlassProps {
  /** Pill radius (`rounded-full`) or an explicit px radius. */
  radius: 'full' | number;
  /** Overrides the neutral `glass` veil (the primary CTA's accent tint). */
  veilColor?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * The glass recipe drawn in React Native (ADR-0010): background blur on iOS below 26, the mostly
 * opaque `glass` veil over it (the veil alone on Android), the 1 px rim and the top highlight.
 * Fills its parent, which must size it.
 */
export function DrawnGlass(props: DrawnGlassProps) {
  const { radius, veilColor, className, children } = props;
  const scheme = useColorScheme();
  const colors = useThemeColors();
  const veil = glass.veil[scheme];
  const full = radius === 'full';
  const radiusStyle: StyleProp<ViewStyle> = full ? undefined : { borderRadius: radius };
  return (
    <View className={cn('overflow-hidden', { 'rounded-full': full }, className)} style={radiusStyle}>
      {/* Android blurs only through a `BlurTargetView`; without one the veil carries the glass alone. */}
      {Platform.OS !== 'android' && <BlurView intensity={glass.nativeBlurIntensity} style={StyleSheet.absoluteFill} />}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: veilColor ?? withOpacity(colors[veil.color], veil.opacity) },
        ]}
      />
      {/* The rim and its top highlight are one border with the glass's own corners, so a circle keeps both curved. */}
      <View className={cn('absolute inset-0', { 'rounded-full': full })} style={[glassRim(scheme), radiusStyle]} />
      {children}
    </View>
  );
}
