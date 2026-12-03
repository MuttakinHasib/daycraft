import { glass, withOpacity } from '@daycraft/design-tokens';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { ButtonSize, ButtonVariant, type ButtonProps } from './button-types';
import { DrawnGlass } from '@/components/glass/drawn-glass';
import { Icon } from '@/components/display/icon';

/** The drawn CTA: a glass accent body with a coral glow on primary, `sunken` on secondary. The fallback below iOS 26. */
export function DrawnButton(props: ButtonProps) {
  const { variant = ButtonVariant.PRIMARY, size = ButtonSize.LG, icon, disabled = false, onPress, children } = props;
  const colors = useThemeColors();
  const isPrimary = variant === ButtonVariant.PRIMARY;
  const textColor = cn({ 'text-on-accent': isPrimary, 'text-ink': !isPrimary });
  return (
    <View>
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
      <Pressable
        accessibilityRole="button"
        disabled={disabled}
        onPress={onPress}
        className={cn(
          'w-full flex-row items-center justify-center gap-2 rounded-full px-4 py-2 active:opacity-90 disabled:opacity-50',
          {
            'min-h-13': size === ButtonSize.LG,
            'min-h-touch': size === ButtonSize.MD,
            'bg-sunken': !isPrimary,
          },
        )}
      >
        {isPrimary && <DrawnGlass radius="full" veilColor={colors.accent} className="absolute inset-0" />}
        {icon && <Icon name={icon} size={18} colorClassName={textColor} />}
        <Text className={cn('shrink text-center type-body font-sans-semibold', textColor)}>{children}</Text>
      </Pressable>
    </View>
  );
}
