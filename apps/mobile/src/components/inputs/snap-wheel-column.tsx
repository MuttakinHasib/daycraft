import * as Haptics from 'expo-haptics';
import { memo, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
  type AnimatedRef,
} from 'react-native-reanimated';

import { cn } from '@/lib/cn';

import type { WheelOption } from './wheel-types';

export const WHEEL_ROW_HEIGHT = 44;
// How long after a drag ends without momentum the wheel counts as settled: long enough for it to snap to a row.
const REST_AFTER_DRAG_MS = 300;

const indexOfOption = (options: readonly WheelOption[], value: number): number =>
  Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

interface WheelRowProps {
  label: string;
  selected: boolean;
}

/** One dial row: memoized, so a tick re-renders only the two rows that changed emphasis, not all 60. */
const WheelRow = memo(function WheelRow({ label, selected }: WheelRowProps) {
  return (
    <View style={{ height: WHEEL_ROW_HEIGHT }} className="items-center justify-center">
      <Text
        style={{ fontVariant: ['tabular-nums' as const] }}
        className={cn('text-center', {
          'type-title font-sans-semibold text-ink': selected,
          'type-activity text-ink-muted': !selected,
        })}
      >
        {label}
      </Text>
    </View>
  );
});

interface SnapWheelColumnProps {
  options: readonly WheelOption[];
  /** The opening selection, as an index into `options`. */
  initialIndex: number;
  scrollViewRef: AnimatedRef<Animated.ScrollView>;
  /** Fires for each option the wheel centers on, while scrolling and for accessibility steps. */
  onChange: (value: number) => void;
  /** Fires once the wheel settles after a drag or a flick. */
  onRest: () => void;
  accessibilityLabel: string;
  /** How many rows show, an odd number so one sits in the middle. */
  visibleRows: number;
}

/**
 * One snap-scroll dial: a 1-minute-step ScrollView that snaps to its rows, sizes the centered option
 * up, and reports each tick with a selection haptic. Reduce Motion makes programmatic steps land
 * instantly.
 */
export function SnapWheelColumnBase(props: SnapWheelColumnProps) {
  const { options, initialIndex, scrollViewRef, onChange, onRest, accessibilityLabel, visibleRows } = props;
  const height = WHEEL_ROW_HEIGHT * visibleRows;
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(initialIndex);
  const lastIndex = useSharedValue(initialIndex);
  // A drag let go without a flick sends no momentum events, so the end of the drag also counts as rest.
  const restTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const cancelRest = () => clearTimeout(restTimer.current);
  const restSoon = () => {
    cancelRest();
    restTimer.current = setTimeout(onRest, REST_AFTER_DRAG_MS);
  };
  useEffect(() => () => clearTimeout(restTimer.current), []);
  const tick = (value: number) => {
    setIndex(indexOfOption(options, value));
    void Haptics.selectionAsync();
    onChange(value);
  };
  const scrollHandler = useAnimatedScrollHandler((event) => {
    const next = Math.round(event.contentOffset.y / WHEEL_ROW_HEIGHT);
    if (next === lastIndex.value) return;
    if (next < 0 || next >= options.length) return;
    lastIndex.value = next;
    runOnJS(tick)(options[next]?.value ?? 0);
  });
  // Android ignores the opening `contentOffset`; land on it directly.
  useEffect(() => {
    scrollViewRef.current?.scrollTo({ y: initialIndex * WHEEL_ROW_HEIGHT, animated: false });
  }, [initialIndex, scrollViewRef]);
  const step = (delta: number) => {
    const next = Math.min(Math.max(index + delta, 0), options.length - 1);
    if (next !== index) scrollViewRef.current?.scrollTo({ y: next * WHEEL_ROW_HEIGHT, animated: !reduceMotion });
  };
  return (
    <View
      className="flex-1"
      accessibilityRole="adjustable"
      accessibilityLabel={accessibilityLabel}
      accessibilityValue={{ text: options[index]?.label ?? '' }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={(event) => step(event.nativeEvent.actionName === 'increment' ? 1 : -1)}
    >
      <Animated.ScrollView
        ref={scrollViewRef}
        onScroll={scrollHandler}
        scrollEventThrottle={16}
        snapToInterval={WHEEL_ROW_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        contentOffset={{ x: 0, y: initialIndex * WHEEL_ROW_HEIGHT }}
        onScrollBeginDrag={cancelRest}
        onScrollEndDrag={restSoon}
        onMomentumScrollBegin={cancelRest}
        onMomentumScrollEnd={onRest}
        style={{ height }}
        contentContainerStyle={{ paddingVertical: (height - WHEEL_ROW_HEIGHT) / 2 }}
      >
        {options.map((option, at) => (
          <WheelRow key={option.value} label={option.label} selected={at === index} />
        ))}
      </Animated.ScrollView>
    </View>
  );
}

/** A dial only re-renders when its own props change, so sibling dials' ticks don't re-render it. */
export const SnapWheelColumn = memo(SnapWheelColumnBase);
