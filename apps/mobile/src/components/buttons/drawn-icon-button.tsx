import { Pressable } from 'react-native';

import { cn } from '@/lib/cn';
import { scaledSlop } from '@/lib/scale';

import { Icon } from '@/components/display/icon';
import { IconButtonSize, type IconButtonProps } from './icon-button-types';

/** A round icon-only button drawn in React Native, with an `ink` icon. */
export function DrawnIconButton({
  icon,
  accessibilityLabel,
  onPress,
  size = IconButtonSize.SM,
  onSunken = false,
  prominent = false,
  disabled = false,
}: IconButtonProps) {
  const small = size === IconButtonSize.SM;
  const filled = prominent && !disabled;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={small ? scaledSlop(32, 6) : 0}
      className={cn('items-center justify-center rounded-full active:opacity-70', {
        'size-8': small,
        'size-touch': !small,
        'bg-sunken': !filled && !onSunken,
        'bg-surface': !filled && onSunken,
        'bg-accent': filled,
      })}
    >
      <Icon
        name={icon}
        size={small ? 16 : 18}
        colorClassName={cn({
          'text-on-accent': filled,
          'text-ink': !filled && !disabled,
          'text-ink-subtle': disabled,
        })}
      />
    </Pressable>
  );
}
