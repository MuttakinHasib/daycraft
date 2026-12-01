import { Pressable, Text } from 'react-native';

import { cn } from '@/lib/cn';

import { ButtonSize, ButtonVariant, type ButtonProps } from './button-types';
import { Icon } from './icon';

/** The drawn CTA: `accent` fill on primary, `sunken` on secondary. The fallback below iOS 26. */
export function DrawnButton(props: ButtonProps) {
  const { variant = ButtonVariant.PRIMARY, size = ButtonSize.LG, icon, disabled = false, onPress, children } = props;
  const isPrimary = variant === ButtonVariant.PRIMARY;
  const textColor = cn({ 'text-on-accent': isPrimary, 'text-ink': !isPrimary });
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      className={cn(
        'w-full flex-row items-center justify-center gap-2 rounded-full px-4 py-2 active:opacity-90 disabled:opacity-50',
        {
          'min-h-13': size === ButtonSize.LG,
          'min-h-touch': size === ButtonSize.MD,
          'bg-accent': isPrimary,
          'bg-sunken': !isPrimary,
        },
      )}
    >
      {icon && <Icon name={icon} size={18} colorClassName={textColor} />}
      <Text className={cn('shrink text-center type-body font-sans-semibold', textColor)}>{children}</Text>
    </Pressable>
  );
}
