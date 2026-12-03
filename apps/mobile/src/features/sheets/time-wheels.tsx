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
import MaskedViewExport from '@react-native-masked-view/masked-view';
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactElement,
  type ReactNode,
} from 'react';
import { Text, View, type ViewProps } from 'react-native';
import Animated, { useAnimatedRef, useReducedMotion, type AnimatedRef } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';

import { SnapWheelColumn, WHEEL_ROW_HEIGHT } from '@/components/inputs/snap-wheel-column';
import type { WheelOption } from '@/components/inputs/wheel-types';
import { useColorScheme } from '@/theme/app-theme';

// The wheel's rhythm: five visible rows, the shared pill a touch taller than one row.
const VISIBLE_ROWS = 5;
const WHEEL_HEIGHT = WHEEL_ROW_HEIGHT * VISIBLE_ROWS;
const PILL_HEIGHT = 52;
const FADE_HEIGHT = WHEEL_ROW_HEIGHT * 2;
const FADE_OPACITY = 0.85;

const range = (count: number, from = 0): number[] => Array.from({ length: count }, (_, index) => from + index);
const pad = (value: number): string => String(value).padStart(2, '0');

const HOURS: WheelOption[] = range(12, 1).map((hour) => ({ value: hour, label: pad(hour) }));
const MINUTES: WheelOption[] = range(60).map((minute) => ({ value: minute, label: pad(minute) }));
const PERIODS: WheelOption[] = [
  { value: 0, label: 'AM' },
  { value: 1, label: 'PM' },
];

export const WheelSide = {
  START: 'start',
  END: 'end',
  /** A time on its own, such as a reminder: any time of day, so nothing clamps it. */
  FREE: 'free',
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
  ref.current?.scrollTo({ y: index * WHEEL_ROW_HEIGHT, animated });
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

const GROUP_LABEL: Record<WheelSide, string> = {
  [WheelSide.START]: 'Start time',
  [WheelSide.END]: 'End time',
  [WheelSide.FREE]: 'Time',
};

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
function WheelGroupBase({ side, initial, afterStart, onTick, onRest }: WheelGroupProps) {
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

  const move = useCallback(
    (parts: ClockParts) => {
      partsRef.current = parts;
      minutesRef.current = minutesOf(side, parts);
      onTick(minutesRef.current);
    },
    [side, onTick],
  );
  // Stable per group: a tick in one dial must not re-render the two sibling dials.
  const onHour = useCallback((hour: number) => move({ ...partsRef.current, hour }), [move]);
  const onMinute = useCallback((minute: number) => move({ ...partsRef.current, minute }), [move]);
  const onPeriod = useCallback((value: number) => move({ ...partsRef.current, pm: value === 1 }), [move]);
  const snapTo = useCallback(
    (minutes: MinutesOfDay) => {
      partsRef.current = dialParts(side, minutes);
      minutesRef.current = minutes;
      landDials({ refs, side, minutes, animated: !reduceMotion });
    },
    [refs, side, reduceMotion],
  );
  const rest = useCallback(() => {
    const minutes = minutesRef.current;
    let clamped = minutes;
    if (side === WheelSide.START) clamped = clampStart(minutes);
    if (side === WheelSide.END) clamped = clampEnd(afterStart ?? 0, minutes);
    if (clamped !== minutesRef.current) snapTo(clamped);
    onRest?.(clamped);
  }, [side, afterStart, snapTo, onRest]);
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
    <View className="flex-1 flex-row" accessibilityLabel={GROUP_LABEL[side]}>
      <SnapWheelColumn
        visibleRows={VISIBLE_ROWS}
        options={HOURS}
        initialIndex={indexOfOption(HOURS, initial.hour)}
        scrollViewRef={hourRef}
        accessibilityLabel="Hour"
        onChange={onHour}
        onRest={rest}
      />
      <SnapWheelColumn
        visibleRows={VISIBLE_ROWS}
        options={MINUTES}
        initialIndex={indexOfOption(MINUTES, initial.minute)}
        scrollViewRef={minuteRef}
        accessibilityLabel="Minute"
        onChange={onMinute}
        onRest={rest}
      />
      <SnapWheelColumn
        visibleRows={VISIBLE_ROWS}
        options={PERIODS}
        initialIndex={indexOfOption(PERIODS, initial.pm ? 1 : 0)}
        scrollViewRef={periodRef}
        accessibilityLabel="AM or PM"
        onChange={onPeriod}
        onRest={rest}
      />
    </View>
  );
}

/** Memoized: a tick in the other group, or the drawer re-rendering, doesn't rebuild this group's three dials. */
const WheelGroup = memo(WheelGroupBase);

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

interface WheelStageProps {
  children: ReactNode;
}

interface MaskedViewProps extends ViewProps {
  maskElement: ReactElement;
}

// The library's class types don't type-check as JSX against React 19, so name the props used here.
const MaskedView = MaskedViewExport as unknown as ComponentType<MaskedViewProps>;

const MASK_ID = 'wheel-stage-mask';
// Where the clear middle of the mask starts and ends, as a share of the wheel's height.
const MASK_CLEAR_START = FADE_HEIGHT / WHEEL_HEIGHT;
const MASK_CLEAR_END = 1 - MASK_CLEAR_START;

/**
 * Fades the outer wheel rows out instead of painting over them, so they dissolve into whatever the
 * picker sheet shows behind them: solid, or the glass veil over the page. The picked row stays clear.
 */
function WheelStage({ children }: WheelStageProps) {
  return (
    <View className="relative">
      <SelectionPill />
      <MaskedView
        style={{ height: WHEEL_HEIGHT }}
        maskElement={
          <Svg width="100%" height="100%">
            <Defs>
              <LinearGradient id={MASK_ID} x1="0" y1="0" x2="0" y2="1">
                <Stop offset={0} stopColor="#000" stopOpacity={1 - FADE_OPACITY} />
                <Stop offset={MASK_CLEAR_START} stopColor="#000" stopOpacity={1} />
                <Stop offset={MASK_CLEAR_END} stopColor="#000" stopOpacity={1} />
                <Stop offset={1} stopColor="#000" stopOpacity={1 - FADE_OPACITY} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height="100%" fill={`url(#${MASK_ID})`} />
          </Svg>
        }
      >
        <View className="flex-row" style={{ height: WHEEL_HEIGHT }}>
          {children}
        </View>
      </MaskedView>
    </View>
  );
}

interface ClockWheelsProps {
  /** The opening time. */
  initial: MinutesOfDay;
  /** Fires for every wheel move. */
  onTick: (minutes: MinutesOfDay) => void;
}

/** One time of day on the time drawer's wheels: hour, minute and AM-PM. */
export function ClockWheels({ initial, onTick }: ClockWheelsProps) {
  return (
    <WheelStage>
      <WheelGroup side={WheelSide.FREE} initial={clockParts(initial)} onTick={onTick} />
    </WheelStage>
  );
}

interface TimeWheelsProps {
  /** The opening start, already clamped. */
  initialStart: MinutesOfDay;
  /** The opening end, already clamped. */
  initialEnd: MinutesOfDay;
  /** A point in time has no end, so only the start wheels show. */
  startOnly?: boolean;
  /** Fires for every wheel move with the raw dial pair, so the drawer can follow live. */
  onTick: (start: MinutesOfDay, end: MinutesOfDay) => void;
}

/**
 * The time drawer's dual start → end wheels: hour / minute / AM-PM twice with an arrow between, one
 * shared selection pill spanning both groups, and edges that fade the rows out into the sheet — the dark
 * sheet-time-picker export. The dials scroll independently; the pill stands still.
 */
export function TimeWheels({ initialStart, initialEnd, startOnly = false, onTick }: TimeWheelsProps) {
  const [startRest, setStartRest] = useState(() => clampStart(initialStart));
  const pairRef = useRef({ start: initialStart, end: initialEnd });
  const report = useCallback(
    (side: WheelSide, minutes: MinutesOfDay) => {
      pairRef.current =
        side === WheelSide.START ? { ...pairRef.current, start: minutes } : { ...pairRef.current, end: minutes };
      onTick(pairRef.current.start, pairRef.current.end);
    },
    [onTick],
  );
  // Stable per side: a tick in one group must not re-render the other's three dials.
  const reportStart = useCallback((minutes: MinutesOfDay) => report(WheelSide.START, minutes), [report]);
  const reportEnd = useCallback((minutes: MinutesOfDay) => report(WheelSide.END, minutes), [report]);
  const restStart = useCallback((minutes: MinutesOfDay) => setStartRest(minutes), []);
  return (
    <WheelStage>
      <WheelGroup side={WheelSide.START} initial={clockParts(initialStart)} onTick={reportStart} onRest={restStart} />
      {!startOnly && (
        <>
          <View pointerEvents="none" className="w-10 items-center justify-center">
            <Text className="type-title font-sans-semibold text-ink">→</Text>
          </View>
          <WheelGroup
            side={WheelSide.END}
            initial={endClockParts(initialEnd)}
            afterStart={startRest}
            onTick={reportEnd}
          />
        </>
      )}
    </WheelStage>
  );
}
