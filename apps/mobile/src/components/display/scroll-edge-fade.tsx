import MaskedViewExport from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import type { ComponentType, ReactElement } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedStyle, type SharedValue } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { cn } from '@/lib/cn';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

// A progressive blur from stacked layers: each is shorter than the one before, so the strength builds
// toward the top. `reach` is a layer's share of the full height; each ramps out over its own lower part.
const LAYERS = [
  { id: 'edge-blur-1', reach: 1, intensity: 14 },
  { id: 'edge-blur-2', reach: 0.94, intensity: 22 },
  { id: 'edge-blur-3', reach: 0.84, intensity: 30 },
  { id: 'edge-blur-4', reach: 0.68, intensity: 36 },
] as const;
// How far the effect reaches below the header, so rows sharpen under it instead of at its edge.
const TAIL = 24;
const SOLID_STOP = 0.68;
// Light enough that the blurred colors still show through.
const VEIL_OPACITY = 0.72;

const SIDE_WIDTH = 32;
// An ease from solid to clear, flat at the inner end. A straight ramp stops abruptly there and reads as a line.
const SIDE_STOPS = [
  { offset: 0, opacity: 1 },
  { offset: 0.15, opacity: 0.93 },
  { offset: 0.3, opacity: 0.77 },
  { offset: 0.45, opacity: 0.54 },
  { offset: 0.6, opacity: 0.31 },
  { offset: 0.74, opacity: 0.15 },
  { offset: 0.87, opacity: 0.04 },
  { offset: 1, opacity: 0 },
] as const;

const BLUR_TINT = { light: 'light', dark: 'dark' } as const;

interface MaskedViewProps extends ViewProps {
  maskElement: ReactElement;
}

// The library's class types don't type-check as JSX against React 19, so name the props used here.
const MaskedView = MaskedViewExport as unknown as ComponentType<MaskedViewProps>;

interface FadeRampProps {
  /** The gradient's id, unique among the ramps drawn together. */
  id: string;
  color: string;
  opacity: number;
}

function FadeRamp({ id, color, opacity }: FadeRampProps) {
  return (
    <Svg width="100%" height="100%">
      <Defs>
        <LinearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <Stop offset={0} stopColor={color} stopOpacity={opacity} />
          <Stop offset={SOLID_STOP} stopColor={color} stopOpacity={opacity * 0.9} />
          <Stop offset={1} stopColor={color} stopOpacity={0} />
        </LinearGradient>
      </Defs>
      <Rect width="100%" height="100%" fill={`url(#${id})`} />
    </Svg>
  );
}

interface ScrollEdgeFadeProps {
  height: number;
  /** How far the content under the header has scrolled. */
  scrollY: SharedValue<number>;
}

/**
 * Softens content under a floating header, with no bar or edge. At rest it ends at `height`, so nothing is
 * veiled; it slides down with the first `TAIL` of scroll, to reach that far below. Takes no touches. iOS
 * masks each blur layer with a ramp under a light `surface` veil; other platforms draw a near-opaque
 * `surface` ramp alone.
 */
export function ScrollEdgeFade({ height, scrollY }: ScrollEdgeFadeProps) {
  // Moved, not faded: a blur renders wrong under animated opacity.
  const slide = useAnimatedStyle(() => ({
    transform: [{ translateY: Math.min(Math.max(scrollY.get(), 0), TAIL) - TAIL }],
  }));
  const scheme = useColorScheme();
  const colors = useThemeColors();
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="absolute inset-x-0 top-0"
      style={[{ height: height + TAIL }, slide]}
    >
      {Platform.OS === 'ios' &&
        LAYERS.map((layer) => (
          <MaskedView
            key={layer.id}
            style={{ position: 'absolute', top: 0, left: 0, right: 0, height: (height + TAIL) * layer.reach }}
            // Only the mask's alpha counts, so its color is arbitrary.
            maskElement={<FadeRamp id={layer.id} color={colors.ink} opacity={1} />}
          >
            <BlurView intensity={layer.intensity} tint={BLUR_TINT[scheme]} style={StyleSheet.absoluteFill} />
          </MaskedView>
        ))}
      <View style={StyleSheet.absoluteFill}>
        <FadeRamp
          id="scroll-edge-veil"
          color={colors.surface}
          // Without a blur (Android here), only a near-opaque ramp keeps the text unreadable.
          opacity={Platform.OS === 'ios' ? VEIL_OPACITY : 0.96}
        />
      </View>
    </Animated.View>
  );
}

interface HorizontalScrollEdgeFadeProps {
  /** The row's edge the fade sits on. */
  side: 'start' | 'end';
  /** How far the row has scrolled. */
  scrollX: SharedValue<number>;
  /** How far the row can scroll in all. */
  maxScrollX: SharedValue<number>;
}

/**
 * A narrow, eased fade into `surface` on a horizontal row's edge, for a row on `surface`. It has no blur: a blur view tints
 * its whole rectangle, which shows over so narrow a strip. It shows only while the row can scroll that way, coming
 * in over the first `TAIL` of scroll. Takes no touches.
 */
export function HorizontalScrollEdgeFade({ side, scrollX, maxScrollX }: HorizontalScrollEdgeFadeProps) {
  const colors = useThemeColors();
  const visibility = useAnimatedStyle(() => {
    const distance = side === 'start' ? scrollX.get() : maxScrollX.get() - scrollX.get();
    return { opacity: Math.min(Math.max(distance, 0), TAIL) / TAIL };
  });
  return (
    <Animated.View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className={cn('absolute inset-y-0', { 'left-0': side === 'start', 'right-0': side === 'end' })}
      style={[{ width: SIDE_WIDTH }, visibility]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={`row-${side}`} x1={side === 'start' ? 0 : 1} y1={0} x2={side === 'start' ? 1 : 0} y2={0}>
            {SIDE_STOPS.map((stop) => (
              <Stop key={stop.offset} offset={stop.offset} stopColor={colors.surface} stopOpacity={stop.opacity} />
            ))}
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#row-${side})`} />
      </Svg>
    </Animated.View>
  );
}
