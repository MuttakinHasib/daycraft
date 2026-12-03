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
  // The row the wheel is on. A value that came from the wheel itself leaves it where the finger has it.
  const shown = useRef(index);
  useEffect(() => {
    if (shown.current === index) return;
    shown.current = index;
    // Without animation: the rows passed on the way would each report back as a new value.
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
        shown.current = column.options.findIndex((option) => option.value === value);
        column.onChange(value);
      }}
      onRest={() => undefined}
    />
  );
}

/** Snap-scroll wheels side by side, one per column, where the platform has no native wheel (Android). */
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
