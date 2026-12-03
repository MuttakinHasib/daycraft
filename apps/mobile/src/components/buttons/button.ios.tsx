import { glass, TOUCH_TARGET, withOpacity } from '@daycraft/design-tokens';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cn } from '@/lib/cn';
import { scaled } from '@/lib/scale';
import { useColorScheme, useThemeColors } from '@/theme/app-theme';

import { ButtonSize, ButtonVariant, type ButtonProps } from './button-types';
import { DrawnButton } from './drawn-button';
import { Icon } from '@/components/display/icon';

// The GlassView sizes itself by style, not by class: class sizing left the glass unpainted here.
const HEIGHT_PX = { lg: scaled(52), md: TOUCH_TARGET } as const;

// Read once at load. Liquid Glass needs iOS 26; below it the drawn button takes over.
const LIQUID_GLASS = isLiquidGlassAvailable();

/** The sheet CTA as native Liquid Glass (ADR-0010): interactive glass, accent-tinted on primary. */
export function Button(props: ButtonProps) {
  const colors = useThemeColors();
  const scheme = useColorScheme();
  if (!LIQUID_GLASS) return <DrawnButton {...props} />;
  const { variant = ButtonVariant.PRIMARY, size = ButtonSize.LG, icon, disabled = false, onPress, children } = props;
  const isPrimary = variant === ButtonVariant.PRIMARY;
  const textColor = cn({ 'text-on-accent': isPrimary, 'text-ink': !isPrimary });
  return (
    <View style={{ minHeight: HEIGHT_PX[size] }}>
      {isPrimary && (
        <View
          pointerEvents="none"
          style={[
            StyleSheet.absoluteFill,
            {
              borderRadius: 9999,
              backgroundColor: colors.accent,
              boxShadow: `${glass.primaryGlow.shadow} ${withOpacity(colors.accent, glass.primaryGlow.shadowOpacity)}`,
            },
          ]}
        />
      )}
      <GlassView
        colorScheme={scheme}
        glassEffectStyle="regular"
        isInteractive
        tintColor={isPrimary ? colors.accent : undefined}
        style={{ borderRadius: 9999, minHeight: HEIGHT_PX[size] }}
      >
        <Pressable
          accessibilityRole="button"
          disabled={disabled}
          onPress={onPress}
          style={{ minHeight: HEIGHT_PX[size] }}
          className="w-full flex-row items-center justify-center gap-2 px-4 py-2 disabled:opacity-50"
        >
          {icon && <Icon name={icon} size={18} colorClassName={textColor} />}
          <Text className={cn('shrink text-center type-body font-sans-semibold', textColor)}>{children}</Text>
        </Pressable>
      </GlassView>
    </View>
  );
}
