import { glass, withOpacity, type SemanticColor } from '@daycraft/design-tokens';
import { BlurView } from 'expo-blur';
import { StyleSheet, View } from 'react-native';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { glassRim } from './glass-rim';
import { useGlassTargetView } from './glass-targets';

interface GlassSurfaceProps {
  /** The layer to blur, by its `GlassTarget` key. */
  behind: string | undefined;
  /** The surface's corner radius: Android clips the blur to it only when the blur view has it too. */
  radius: number;
  /** Rounds the top corners alone, for a panel that meets the screen's bottom edge. */
  topOnly?: boolean;
  /** The veil's color, where the `glass` token's own is wrong for the surface: a sheet stays on its background. */
  veilColor?: SemanticColor;
  /** The veil over the blur, from 0 to 1. The `glass` token's own by default. */
  veilOpacity?: number;
}

/**
 * The fill of an Android glass surface: the layer behind it, blurred, under the `glass` veil and rim. It fills its
 * parent, which clips it. Without a layer to blur (or below Android 12) the veil turns solid, so nothing behind
 * stays half readable.
 */
export function GlassSurface(props: GlassSurfaceProps) {
  const { behind, radius, topOnly = false, veilColor, veilOpacity } = props;
  const corners = topOnly ? { borderTopLeftRadius: radius, borderTopRightRadius: radius } : { borderRadius: radius };
  const scheme = useColorScheme();
  const colors = useThemeColors();
  const view = useGlassTargetView(behind);
  const veil = glass.veil[scheme];
  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, corners, { overflow: 'hidden' }]}>
      {view && (
        // A new ref object for each view: the blur view only looks again when what the ref holds changes.
        <BlurView
          blurTarget={{ current: view }}
          blurMethod="dimezisBlurViewSdk31Plus"
          intensity={glass.nativeBlurIntensity}
          tint={scheme}
          style={[StyleSheet.absoluteFill, corners]}
        />
      )}
      <View
        style={[
          StyleSheet.absoluteFill,
          { backgroundColor: withOpacity(colors[veilColor ?? veil.color], view ? (veilOpacity ?? veil.opacity) : 1) },
        ]}
      />
      <View style={[StyleSheet.absoluteFill, glassRim(scheme), corners]} />
    </View>
  );
}
