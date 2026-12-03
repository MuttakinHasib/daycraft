import { glass } from '@daycraft/design-tokens';
import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useAnimatedRef, type AnimatedRef } from 'react-native-reanimated';
import type Animated from 'react-native-reanimated';

import { useColorScheme } from '@/theme/app-theme';

import { SnapWheelColumn, WHEEL_ROW_HEIGHT } from './snap-wheel-column';
import { WHEEL_HEIGHT, type WheelColumn, type WheelProps } from './wheel-types';

const VISIBLE_ROWS = 3;

interface ValueColumnProps {
  column: WheelColumn;
}

/** One column that follows its value: a preset or a clamp scrolls the wheel to what it set. */
function ValueColumn({ column }: ValueColumnProps) {
  const ref: AnimatedRef<Animated.ScrollView> = useAnimatedRef<Animated.ScrollView>();
  const index = Math.max(
    0,
    column.options.findIndex((option) => option.value === column.value),
  );
  const [initialIndex] = useState(index);
  const shown = useRef(index);
  const emitted = useRef<Set<number>>(new Set());
  useEffect(() => {
    if (emitted.current.has(index)) {
      if (shown.current === index) emitted.current.clear();
      return;
    }
    if (shown.current === index) return;
    emitted.current.clear();
    shown.current = index;
    ref.current?.scrollTo({ y: index * WHEEL_ROW_HEIGHT, animated: false });
  }, [index, ref]);
  return (
    <SnapWheelColumn
      options={column.options}
      initialIndex={initialIndex}
      scrollViewRef={ref}
      accessibilityLabel={column.label}
      visibleRows={VISIBLE_ROWS}
      onChange={(value) => {
        const nextIndex = column.options.findIndex((option) => option.value === value);
        shown.current = nextIndex;
        emitted.current.add(nextIndex);
        column.onChange(value);
      }}
      onRest={() => undefined}
    />
  );
}

/** Snap-scroll wheels side by side, one per column, on every platform. */
export function Wheel({ columns, accessibilityLabel }: WheelProps) {
  const scheme = useColorScheme();
  return (
    <View accessibilityLabel={accessibilityLabel} style={{ height: WHEEL_HEIGHT }} className="justify-center">
      <View>
        <View
          pointerEvents="none"
          className="absolute inset-x-2 rounded-full"
          style={{ top: WHEEL_ROW_HEIGHT, height: WHEEL_ROW_HEIGHT, backgroundColor: glass.selection[scheme] }}
        />
        <View className="flex-row">
          {columns.map((column) => (
            <ValueColumn key={column.key} column={column} />
          ))}
        </View>
      </View>
    </View>
  );
}
