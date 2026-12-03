import { Pressable, Text } from 'react-native';

import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { ButtonSize, ButtonVariant, type ButtonProps } from './button-types';
import { DrawnGlass } from '@/components/glass/drawn-glass';
import { Icon } from '@/components/display/icon';

// The motion table's press scale: the primary presses less deep (0.98) than the rest (0.96).
const PRESS_SCALE = { primary: 0.98, secondary: 0.96 } as const;

/**
 * The sheet CTA drawn as Liquid Glass (ADR-0010): solid accent on primary, a neutral veil on secondary. Nothing is
 * blurred inside a button, so a see-through accent would only dull it beside the other accent buttons.
 */
export function Button(props: ButtonProps) {
  const { variant = ButtonVariant.PRIMARY, size = ButtonSize.LG, icon, disabled = false, onPress, children } = props;
  const colors = useThemeColors();
  const isPrimary = variant === ButtonVariant.PRIMARY;
  const textColor = cn({ 'text-on-accent': isPrimary, 'text-ink': !isPrimary });
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className="w-full disabled:opacity-50"
      style={({ pressed }) => ({ transform: [{ scale: pressed ? PRESS_SCALE[variant] : 1 }] })}
    >
      <DrawnGlass
        radius="full"
        veilColor={isPrimary ? colors.accent : undefined}
        className={cn('w-full flex-row items-center justify-center gap-2 px-4 py-2', {
          'min-h-13': size === ButtonSize.LG,
          'min-h-touch': size === ButtonSize.MD,
        })}
      >
        {icon && <Icon name={icon} size={18} colorClassName={textColor} />}
        <Text className={cn('shrink text-center type-body font-sans-semibold', textColor)}>{children}</Text>
      </DrawnGlass>
    </Pressable>
  );
}
