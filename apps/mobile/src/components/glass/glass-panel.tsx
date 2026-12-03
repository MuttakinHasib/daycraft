import { glass, radii, SemanticColor, shadows, withOpacity } from '@daycraft/design-tokens';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { use, type ReactNode } from 'react';
import { Platform, View, type DimensionValue } from 'react-native';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { DrawnGlass } from './drawn-glass';
import { GlassBehindContext } from './glass-behind';
import { GlassSurface } from './glass-surface';

// Read once at load. Liquid Glass needs iOS 26; below it the drawn recipe takes over.
const LIQUID_GLASS = isLiquidGlassAvailable();

interface GlassPanelProps {
  children: ReactNode;
  /** Round all four corners (a drawer card) instead of the top only (a sheet body). */
  rounded?: boolean;
  /** The height cap as a share of the screen; the sheet body's 94% by default. */
  maxHeight?: DimensionValue;
}

/**
 * The Liquid Glass body of a bottom modal (the create sheet, a drawer card) over the screen behind
 * it (ADR-0010). The system's glass on iOS 26+; the drawn recipe below it; the blurred layer
 * behind under the veil on Android. Full width, taking its height from its content; the caller anchors it. Corners and
 * the height cap are set in style, not class: the animated panel drops class-based corners, and
 * GlassView paints nothing from class-based sizing.
 */
export function GlassPanel({ children, rounded = false, maxHeight = '94%' }: GlassPanelProps) {
  const scheme = useColorScheme();
  const colors = useThemeColors();
  const behind = use(GlassBehindContext);
  const shape = {
    borderTopLeftRadius: rounded ? undefined : radii.sheet.px,
    borderTopRightRadius: rounded ? undefined : radii.sheet.px,
    borderRadius: rounded ? radii.sheet.px : undefined,
    maxHeight,
    overflow: 'hidden',
  } as const;
  if (LIQUID_GLASS) {
    return (
      <GlassView
        colorScheme={scheme}
        glassEffectStyle="regular"
        // Mostly `surface`: untinted, the glass takes on the scrim behind it and turns gray in light.
        tintColor={withOpacity(colors.surface, glass.veil[scheme].opacity)}
        style={shape}
      >
        {children}
      </GlassView>
    );
  }
  if (Platform.OS === 'android') {
    return (
      <View style={[shape, { boxShadow: shadows.lift }]}>
        <GlassSurface behind={behind} radius={radii.sheet.px} topOnly={!rounded} veilColor={SemanticColor.SURFACE} />
        {children}
      </View>
    );
  }
  return (
    <View style={[shape, { boxShadow: shadows.lift }]}>
      {/* The drawn recipe fills the panel; its straight rim is clipped to the panel's corners. */}
      <View className="absolute inset-0">
        <DrawnGlass radius={0} className="flex-1" />
      </View>
      {children}
    </View>
  );
}
