import { radii, shadows } from '@daycraft/design-tokens';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import { useColorScheme } from '@/theme/app-theme';

import { DrawnGlass } from './drawn-glass';

// Read once at load. Liquid Glass needs iOS 26; below it the drawn recipe takes over.
const LIQUID_GLASS = isLiquidGlassAvailable();

// Corners and the height cap are set in style, not class: the animated panel drops class-based
// corners, and GlassView paints nothing from class-based sizing.
const PANEL_SHAPE = {
  borderTopLeftRadius: radii.sheet.px,
  borderTopRightRadius: radii.sheet.px,
  maxHeight: '94%',
  overflow: 'hidden',
} as const;

interface GlassPanelProps {
  children: ReactNode;
}

/**
 * The Liquid Glass body of a bottom modal (the create sheet): a rounded-top panel over the screen
 * behind it, which stays visible (ADR-0010). The system's glass on iOS 26+; the drawn recipe below
 * it and on Android. Full width, taking its height from its content; the caller anchors it.
 */
export function GlassPanel({ children }: GlassPanelProps) {
  const scheme = useColorScheme();
  if (LIQUID_GLASS) {
    return (
      <GlassView colorScheme={scheme} glassEffectStyle="regular" style={PANEL_SHAPE}>
        {children}
      </GlassView>
    );
  }
  return (
    <View style={[PANEL_SHAPE, { boxShadow: shadows.lift }]}>
      {/* The drawn recipe fills the panel; its straight rim is clipped to the rounded top here. */}
      <View className="absolute inset-0">
        <DrawnGlass radius={0} className="flex-1" />
      </View>
      {children}
    </View>
  );
}
