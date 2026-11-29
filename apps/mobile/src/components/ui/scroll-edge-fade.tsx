import MaskedViewExport from '@react-native-masked-view/masked-view';
import { BlurView } from 'expo-blur';
import type { ComponentType, ReactElement } from 'react';
import { Platform, StyleSheet, View, type ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

// Soft enough that the edge never reads as a band; content turns to shapes only near the top.
const BLUR_INTENSITY = 24;
// The share of the height that stays at full strength before the ramp to nothing starts: it covers
// most of the header's buttons, so nothing scrolled under them competes with them.
const SOLID_STOP = 0.7;
// How much `surface` sits over the blur at the top: nearly all of it, or scrolled icons and swatches
// show through the header.
const VEIL_OPACITY = 0.94;

const BLUR_TINT = { light: 'systemUltraThinMaterialLight', dark: 'systemUltraThinMaterialDark' } as const;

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

/** A vertical ramp from `opacity` at the top to nothing at the bottom, filling its parent. */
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
}

/**
 * The soft top edge under a floating header: content scrolls beneath it and dissolves, with no bar,
 * line or hard edge. On iOS a blur masked by the ramp, so the blur itself fades out; elsewhere the
 * `surface` ramp alone. Lies along the top of its parent and never takes touches.
 */
export function ScrollEdgeFade({ height }: ScrollEdgeFadeProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      className="absolute inset-x-0 top-0"
      style={{ height }}
    >
      {Platform.OS === 'ios' && (
        <MaskedView
          style={StyleSheet.absoluteFill}
          // Only the mask's alpha counts, so its color is arbitrary.
          maskElement={<FadeRamp id="scroll-edge-mask" color={colors.ink} opacity={1} />}
        >
          <BlurView intensity={BLUR_INTENSITY} tint={BLUR_TINT[scheme]} style={StyleSheet.absoluteFill} />
        </MaskedView>
      )}
      <View style={StyleSheet.absoluteFill}>
        <FadeRamp id="scroll-edge-veil" color={colors.surface} opacity={VEIL_OPACITY} />
      </View>
    </View>
  );
}
