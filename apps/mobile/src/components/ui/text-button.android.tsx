import { Pressable, Text } from 'react-native';

import { scaledSlop } from '@/lib/scale';

import { DrawnGlass } from './drawn-glass';
import type { TextButtonProps } from './text-button-types';

/** A small text button, such as Today: the drawn Liquid Glass capsule (ADR-0010). */
export function TextButton({ label, onPress }: TextButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={scaledSlop(32, 6)}
      onPress={onPress}
      style={({ pressed }) => ({ transform: [{ scale: pressed ? 0.96 : 1 }] })}
    >
      <DrawnGlass radius="full" className="h-8 items-center justify-center px-3">
        <Text className="type-control font-sans-semibold text-ink">{label}</Text>
      </DrawnGlass>
    </Pressable>
  );
}
