import { glass, withOpacity } from '@daycraft/design-tokens';
import { BlurView } from 'expo-blur';
import { type ReactNode } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import { cn } from '@/lib/cn';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

interface DrawnGlassProps {
  /** Pill radius (`rounded-full`) or an explicit px radius. */
  radius: 'full' | number;
  /** Overrides the neutral `glass` veil (the primary CTA's accent tint). */
  veilColor?: string;
  className?: string;
  children?: ReactNode;
}

/**
 * The glass recipe drawn in React Native (ADR-0010): real background blur on Android 12+ (the
 * plain veil below), the mostly opaque `glass` veil over it, the 1 px rim and the top highlight.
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
      <BlurView
        intensity={glass.nativeBlurIntensity}
        experimentalBlurMethod="dimezisBlurViewSdk31Plus"
        style={StyleSheet.absoluteFill}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: veilColor ?? withOpacity(colors[veil.color], veil.opacity) },
        ]}
      />
      <View
        style={[
          StyleSheet.absoluteFill,
          { borderColor: glass.edge[scheme], borderWidth: 1 },
          radiusStyle,
        ]}
      />
      <View
        style={{
          backgroundColor: glass.highlight[scheme],
          height: 1,
          left: 0,
          position: 'absolute',
          right: 0,
          top: 0,
        }}
      />
      {children}
    </View>
  );
}
