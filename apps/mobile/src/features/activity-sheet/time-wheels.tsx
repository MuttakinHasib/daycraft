import {
  clampEnd,
  clampStart,
  clockParts,
  endClockParts,
  endMinutesFromParts,
  fromClockParts,
  type ClockParts,
  type MinutesOfDay,
} from '@daycraft/domain';
import { glass } from '@daycraft/design-tokens';
import * as Haptics from 'expo-haptics';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import Animated, {
  runOnJS,
  useAnimatedRef,
  useAnimatedScrollHandler,
  useReducedMotion,
  useSharedValue,
  type AnimatedRef,
} from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { useColorScheme, useThemeColors } from '@/theme/app-theme';
import { cn } from '@/lib/cn';

// The wheel's rhythm: five visible rows, the shared pill a touch taller than one row.
const ROW_HEIGHT = 44;
const WHEEL_HEIGHT = ROW_HEIGHT * 5;
const PILL_HEIGHT = 52;
// The fades cover the two rows above and below the picked one.
const FADE_HEIGHT = ROW_HEIGHT * 2;
const FADE_OPACITY = 0.85;
// How long after a drag ends without momentum the wheel counts as settled: long enough for it to snap to a row.
const REST_AFTER_DRAG_MS = 300;

const range = (count: number, from = 0): number[] => Array.from({ length: count }, (_, index) => from + index);
const pad = (value: number): string => String(value).padStart(2, '0');

interface WheelOption {
  value: number;
  label: string;
}

const HOURS: WheelOption[] = range(12, 1).map((hour) => ({ value: hour, label: pad(hour) }));
const MINUTES: WheelOption[] = range(60).map((minute) => ({ value: minute, label: pad(minute) }));
const PERIODS: WheelOption[] = [
  { value: 0, label: 'AM' },
  { value: 1, label: 'PM' },
];

export const WheelSide = {
  START: 'start',
  END: 'end',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type WheelSide = (typeof WheelSide)[keyof typeof WheelSide];

/** The minutes a dial side means: the end's 12:00 AM is midnight, the start's is the day's first minute. */
const minutesOf = (side: WheelSide, parts: ClockParts): MinutesOfDay =>
  side === WheelSide.END ? endMinutesFromParts(parts) : fromClockParts(parts);

/** The clock parts a dial side shows: the end reads midnight as 12:00 AM. */
const dialParts = (side: WheelSide, minutes: MinutesOfDay): ClockParts =>
  side === WheelSide.END ? endClockParts(minutes) : clockParts(minutes);

const indexOfOption = (options: WheelOption[], value: number): number =>
  Math.max(
    0,
    options.findIndex((option) => option.value === value),
  );

interface DialRefs {
  hour: AnimatedRef<Animated.ScrollView>;
  minute: AnimatedRef<Animated.ScrollView>;
  period: AnimatedRef<Animated.ScrollView>;
}

interface ScrollDialInput {
  /** The row to center, as an index into the dial's options. */
  index: number;
  animated: boolean;
}

/**
 * Scrolls one dial from the JavaScript thread, where every caller here runs. Reanimated's `scrollTo` only works on
 * the UI thread and does nothing from here.
 */
function scrollDial(ref: AnimatedRef<Animated.ScrollView>, { index, animated }: ScrollDialInput) {
  ref.current?.scrollTo({ y: index * ROW_HEIGHT, animated });
}

interface LandDialsInput {
  refs: DialRefs;
  side: WheelSide;
  minutes: MinutesOfDay;
  animated: boolean;
}

/** Lands the three dials of one side on `minutes`; the scroll events re-report the ticks on the way. */
function landDials({ refs, side, minutes, animated }: LandDialsInput) {
  const parts = dialParts(side, minutes);
  scrollDial(refs.hour, { index: indexOfOption(HOURS, parts.hour), animated });
  scrollDial(refs.minute, { index: indexOfOption(MINUTES, parts.minute), animated });
  scrollDial(refs.period, { index: indexOfOption(PERIODS, parts.pm ? 1 : 0), animated });
}

interface WheelColumnProps {
  options: WheelOption[];
  /** The opening selection, as an index into `options`. */
  initialIndex: number;
  scrollViewRef: AnimatedRef<Animated.ScrollView>;
  /** Fires for each option the wheel centers on, while scrolling and for accessibility steps. */
  onChange: (value: number) => void;
  /** Fires once the wheel settles after a drag or a flick. */
  onRest: () => void;
  accessibilityLabel: string;
}

/**
 * One snap-scroll dial: a 1-minute-step ScrollView that snaps to its rows, sizes the centered option
 * up, and reports each tick with a selection haptic. Reduce Motion makes programmatic steps land
 * instantly.
 */
function WheelColumn({ options, initialIndex, scrollViewRef, onChange, onRest, accessibilityLabel }: WheelColumnProps) {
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
    const next = Math.round(event.contentOffset.y / ROW_HEIGHT);
    if (next === lastIndex.value) return;
    if (next < 0 || next >= options.length) return;
    lastIndex.value = next;
    runOnJS(tick)(options[next]?.value ?? 0);
  });
  // Android ignores the opening `contentOffset`; land on it directly.
  useEffect(() => {
    scrollDial(scrollViewRef, { index: initialIndex, animated: false });
  }, [initialIndex, scrollViewRef]);
  const step = (delta: number) => {
    const next = Math.min(Math.max(index + delta, 0), options.length - 1);
    if (next !== index) scrollDial(scrollViewRef, { index: next, animated: !reduceMotion });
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
        snapToInterval={ROW_HEIGHT}
        snapToAlignment="start"
        decelerationRate="fast"
        showsVerticalScrollIndicator={false}
        nestedScrollEnabled
        contentOffset={{ x: 0, y: initialIndex * ROW_HEIGHT }}
        onScrollBeginDrag={cancelRest}
        onScrollEndDrag={restSoon}
        onMomentumScrollBegin={cancelRest}
        onMomentumScrollEnd={onRest}
        style={{ height: WHEEL_HEIGHT, flex: 1 }}
        contentContainerStyle={{ paddingVertical: (WHEEL_HEIGHT - ROW_HEIGHT) / 2 }}
      >
        {options.map((option, at) => (
          <View key={option.value} style={{ height: ROW_HEIGHT }} className="items-center justify-center">
            <Text
              style={{ fontVariant: ['tabular-nums' as const] }}
              className={cn('text-center', {
                'type-title font-sans-semibold text-ink': at === index,
                'type-activity text-ink-muted': at !== index,
              })}
            >
              {option.label}
            </Text>
          </View>
        ))}
      </Animated.ScrollView>
    </View>
  );
}

interface WheelGroupProps {
  /** Which dial this group drives: the start may not cross the day's edges, the end stays after `afterStart`. */
  side: WheelSide;
  /** The opening position, as clock parts. */
  initial: ClockParts;
  /** The rested start this end wheel stays after; the end side only. */
  afterStart?: MinutesOfDay;
  /** Fires for every dial tick with the side's raw dial minutes. */
  onTick: (minutes: MinutesOfDay) => void;
  /** Fires when the dials settle, with the side's clamped minutes. */
  onRest?: (minutes: MinutesOfDay) => void;
}

/**
 * One side of the drawer: hour, minute and AM-PM dials moving in 1-minute steps. While a dial moves
 * the ticks stream out raw; when it settles the side clamps into the drawer's rules — the start
 * stays inside the day window, the end never rests at or before the start or past midnight — and a
 * wheel left outside them is scrolled back, instantly under Reduce Motion.
 */
function WheelGroup({ side, initial, afterStart, onTick, onRest }: WheelGroupProps) {
  const reduceMotion = useReducedMotion();
  const partsRef = useRef(initial);
  const minutesRef = useRef(minutesOf(side, initial));
  const hourRef = useAnimatedRef<Animated.ScrollView>();
  const minuteRef = useAnimatedRef<Animated.ScrollView>();
  const periodRef = useAnimatedRef<Animated.ScrollView>();
  // The dials move as one, so the three scroll refs travel together.
  const refs = useMemo<DialRefs>(
    () => ({ hour: hourRef, minute: minuteRef, period: periodRef }),
    [hourRef, minuteRef, periodRef],
  );

  const move = (parts: ClockParts) => {
    partsRef.current = parts;
    minutesRef.current = minutesOf(side, parts);
    onTick(minutesRef.current);
  };
  const snapTo = (minutes: MinutesOfDay) => {
    partsRef.current = dialParts(side, minutes);
    minutesRef.current = minutes;
    landDials({ refs, side, minutes, animated: !reduceMotion });
  };
  const rest = () => {
    const clamped =
      side === WheelSide.START
        ? clampStart(minutesRef.current)
        : clampEnd(afterStart ?? 0, minutesRef.current);
    if (clamped !== minutesRef.current) snapTo(clamped);
    onRest?.(clamped);
  };
  // The start wheel rested closer: pull this end wheel after it.
  useEffect(() => {
    if (afterStart === undefined) return;
    const clamped = clampEnd(afterStart, minutesRef.current);
    if (clamped !== minutesRef.current) {
      partsRef.current = dialParts(side, clamped);
      minutesRef.current = clamped;
      landDials({ refs, side, minutes: clamped, animated: !reduceMotion });
    }
  }, [afterStart, refs, reduceMotion, side]);

  return (
    <View className="flex-1 flex-row" accessibilityLabel={side === WheelSide.START ? 'Start time' : 'End time'}>
      <WheelColumn
        options={HOURS}
        initialIndex={indexOfOption(HOURS, initial.hour)}
        scrollViewRef={hourRef}
        accessibilityLabel="Hour"
        onChange={(hour) => move({ ...partsRef.current, hour })}
        onRest={rest}
      />
      <WheelColumn
        options={MINUTES}
        initialIndex={indexOfOption(MINUTES, initial.minute)}
        scrollViewRef={minuteRef}
        accessibilityLabel="Minute"
        onChange={(minute) => move({ ...partsRef.current, minute })}
        onRest={rest}
      />
      <WheelColumn
        options={PERIODS}
        initialIndex={indexOfOption(PERIODS, initial.pm ? 1 : 0)}
        scrollViewRef={periodRef}
        accessibilityLabel="AM or PM"
        onChange={(value) => move({ ...partsRef.current, pm: value === 1 })}
        onRest={rest}
      />
    </View>
  );
}

/** The quiet pill behind the selected row, spanning both wheel groups. */
function SelectionPill() {
  const scheme = useColorScheme();
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0 rounded-full"
      style={{
        top: (WHEEL_HEIGHT - PILL_HEIGHT) / 2,
        height: PILL_HEIGHT,
        backgroundColor: glass.selection[scheme],
      }}
    />
  );
}

interface WheelFadeProps {
  /** Which edge of the wheels the fade hangs from. */
  edge: 'top' | 'bottom';
}

/** Lets the outer wheel rows dissolve into the picker's `elevated`; the picked row stays clear. */
function WheelFade({ edge }: WheelFadeProps) {
  const colors = useThemeColors();
  const toward = edge === 'top' ? { y1: '0%', y2: '100%' } : { y1: '100%', y2: '0%' };
  const id = `wheel-fade-${edge}`;
  return (
    <View
      pointerEvents="none"
      className="absolute inset-x-0"
      style={[{ height: FADE_HEIGHT }, edge === 'top' ? { top: 0 } : { bottom: 0 }]}
    >
      <Svg width="100%" height="100%">
        <Defs>
          <LinearGradient id={id} x1="0%" x2="0%" y1={toward.y1} y2={toward.y2}>
            {/* react-native-svg drops the alpha in `stopColor`, so it goes in `stopOpacity`. */}
            <Stop offset={0} stopColor={colors.elevated} stopOpacity={FADE_OPACITY} />
            <Stop offset={1} stopColor={colors.elevated} stopOpacity={0} />
          </LinearGradient>
        </Defs>
        <Rect width="100%" height="100%" fill={`url(#${id})`} />
      </Svg>
    </View>
  );
}

interface TimeWheelsProps {
  /** The opening start, already clamped. */
  initialStart: MinutesOfDay;
  /** The opening end, already clamped. */
  initialEnd: MinutesOfDay;
  /** Fires for every wheel move with the raw dial pair, so the header chip can follow live. */
  onTick: (start: MinutesOfDay, end: MinutesOfDay) => void;
}

/**
 * The time drawer's dual start → end wheels: hour / minute / AM-PM twice with an arrow between, one
 * shared selection pill spanning both groups, and glass edge fades — the dark sheet-time-picker
 * export. The dials scroll independently; the pill and the fades stand still.
 */
export function TimeWheels({ initialStart, initialEnd, onTick }: TimeWheelsProps) {
  const [startRest, setStartRest] = useState(() => clampStart(initialStart));
  const pairRef = useRef({ start: initialStart, end: initialEnd });
  const report = (side: WheelSide, minutes: MinutesOfDay) => {
    pairRef.current =
      side === WheelSide.START
        ? { ...pairRef.current, start: minutes }
        : { ...pairRef.current, end: minutes };
    onTick(pairRef.current.start, pairRef.current.end);
  };
  return (
    <View className="relative">
      <SelectionPill />
      <View className="flex-row" style={{ height: WHEEL_HEIGHT }}>
        <WheelGroup
          side={WheelSide.START}
          initial={clockParts(initialStart)}
          onTick={(minutes) => report(WheelSide.START, minutes)}
          onRest={(minutes) => setStartRest(minutes)}
        />
        <View pointerEvents="none" className="w-10 items-center justify-center">
          <Text className="type-title font-sans-semibold text-ink">→</Text>
        </View>
        <WheelGroup
          side={WheelSide.END}
          initial={endClockParts(initialEnd)}
          afterStart={startRest}
          onTick={(minutes) => report(WheelSide.END, minutes)}
        />
      </View>
      <WheelFade edge="top" />
      <WheelFade edge="bottom" />
    </View>
  );
}
