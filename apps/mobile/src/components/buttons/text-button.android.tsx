import { Pressable, Text } from 'react-native';

import { cn } from '@/lib/cn';
import { scaledSlop } from '@/lib/scale';

import { DrawnGlass } from '@/components/glass/drawn-glass';
import { IconButtonSize } from './icon-button-types';
import type { TextButtonProps } from './text-button-types';

/** A small text button, such as Today: the drawn Liquid Glass capsule (ADR-0010). */
export function TextButton({ label, onPress, size = IconButtonSize.SM }: TextButtonProps) {
  const small = size === IconButtonSize.SM;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={small ? scaledSlop(32, 6) : 0}
      onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <DrawnGlass
        radius="full"
        className={cn('items-center justify-center py-1', { 'min-h-8 px-3': small, 'min-h-touch px-5': !small })}
      >
        <Text className="type-control font-sans-semibold text-ink">{label}</Text>
      </DrawnGlass>
    </Pressable>
  );
}
