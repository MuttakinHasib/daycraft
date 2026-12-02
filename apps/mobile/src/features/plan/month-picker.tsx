import {
  addMonths,
  datePartsOf,
  monthGrid,
  monthName,
  monthOf,
  type CalendarMonth,
  type ISODate,
} from '@daycraft/domain';
import { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import Animated from 'react-native-reanimated';

import { ButtonGroup, colorValue, Icon, Wheel, type WheelOption } from '@/components/ui';
import { useWeekDots } from '@/data/activity-store';
import { PickerDragArea, usePickerDismiss } from '@/features/activity-sheet/picker-frame';
import { cn } from '@/lib/cn';
import { MAX_CHROME_FONT_SCALE, scaledSlop } from '@/lib/scale';
import { TABULAR } from '@/lib/tabular';

import { useHorizontalSwipe } from './use-horizontal-swipe';

const WEEKDAY_SHORT = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
const MONTH_OPTIONS: WheelOption[] = Array.from({ length: 12 }, (_, index) => ({
  value: index + 1,
  label: monthName(index + 1),
}));
// The month and year wheel reaches this many years either side of today.
const YEAR_SPAN = 10;
const MAX_DOTS = 3;

const PickerView = {
  DAYS: 'days',
  MONTHS: 'months',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
type PickerView = (typeof PickerView)[keyof typeof PickerView];

const TITLE_SLOP = { top: scaledSlop(25, 10), bottom: scaledSlop(25, 10) };

interface MonthPickerProps {
  /** `elevated` instead of `surface`, for the picker nested over another sheet. */
  elevated?: boolean;
  /** Null while no date is picked: no day is marked and today's month shows. */
  selected: ISODate | null;
  today: ISODate;
  onPick: (date: ISODate) => void;
  /** Closes the picker; absent when the host provides its own close (the date drawer's header). */
  onClose?: () => void;
  /** Picks today; in the days view it takes the place of ‹ ›. */
  onToday: () => void;
}

interface DayGridProps {
  shown: CalendarMonth;
  selected: ISODate | null;
  today: ISODate;
  onPick: (date: ISODate) => void;
  /** On `elevated`, where the weekday names and neighbouring days need more contrast. */
  elevated: boolean;
}

interface MonthYearWheelProps {
  shown: CalendarMonth;
  today: ISODate;
  onChange: (month: CalendarMonth) => void;
}

/** The month's days in weeks, with hue dots; days of the neighbouring months are dimmed. */
function DayGrid({ shown, selected, today, onPick, elevated }: DayGridProps) {
  const dates = monthGrid(shown);
  const dots = useWeekDots(dates);
  const weeks = Array.from({ length: dates.length / 7 }, (_, week) => dates.slice(week * 7, week * 7 + 7));
  return (
    <View>
      <View className="flex-row">
        {WEEKDAY_SHORT.map((weekday) => (
          <Text
            maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
            key={weekday}
            className={cn('flex-1 text-center type-meta font-sans-medium', {
              'text-ink-subtle': !elevated,
              'text-ink-muted': elevated,
            })}
          >
            {weekday}
          </Text>
        ))}
      </View>
      {weeks.map((week) => (
        <View key={week[0]} className="flex-row">
          {week.map((date) => {
            const { month, day } = datePartsOf(date);
            const inMonth = month === shown.month;
            const isSelected = date === selected;
            const isToday = date === today;
            return (
              <Pressable
                key={date}
                accessibilityRole="button"
                accessibilityState={{ selected: isSelected }}
                accessibilityLabel={`${monthName(month)} ${day}${isToday ? ', today' : ''}`}
                onPress={() => onPick(date)}
                className={cn('h-13 flex-1 items-center gap-0.5 pt-1 active:opacity-70', {
                  'opacity-40': !inMonth && !elevated,
                  'opacity-65': !inMonth && elevated,
                })}
              >
                <View
                  className={cn('size-9 items-center justify-center rounded-full', {
                    'bg-accent': isSelected,
                  })}
                >
                  <Text
                    numberOfLines={1}
                    maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
                    style={TABULAR}
                    className={cn('type-activity', {
                      'text-on-accent': isSelected,
                      'text-accent-text': !isSelected && isToday,
                      'text-ink': !isSelected && !isToday,
                    })}
                  >
                    {day}
                  </Text>
                </View>
                <View className="h-1.75 flex-row gap-0.75">
                  {(dots[date] ?? []).slice(0, MAX_DOTS).map((hue) => (
                    <View key={hue} style={{ backgroundColor: colorValue(hue) }} className="size-1.5 rounded-full" />
                  ))}
                </View>
              </Pressable>
            );
          })}
        </View>
      ))}
    </View>
  );
}

/** A native month and year wheel, ten years either side of today; turning it moves the calendar there. */
function MonthYearWheel({ shown, today, onChange }: MonthYearWheelProps) {
  const thisYear = monthOf(today).year;
  const years: WheelOption[] = Array.from({ length: YEAR_SPAN * 2 + 1 }, (_, index) => {
    const year = thisYear - YEAR_SPAN + index;
    return { value: year, label: String(year) };
  });
  return (
    <Wheel
      accessibilityLabel="Month and year"
      columns={[
        {
          key: 'month',
          label: 'Month',
          options: MONTH_OPTIONS,
          value: shown.month,
          onChange: (month) => onChange({ year: shown.year, month }),
        },
        {
          key: 'year',
          label: 'Year',
          options: years,
          value: shown.year,
          onChange: (year) => onChange({ year, month: shown.month }),
        },
      ]}
    />
  );
}

/**
 * The month picker sheet (timeline guide §12): a month grid with hue dots; a swipe changes the month. Tapping the
 * title switches to a native month and year wheel (⌄), and tapping it again goes back to the days. Tapping a day
 * picks it; Today picks today.
 */
export function MonthPicker({ selected, today, onPick, onClose, onToday, elevated = false }: MonthPickerProps) {
  const [shown, setShown] = useState(() => monthOf(selected ?? today));
  const [view, setView] = useState<PickerView>(PickerView.DAYS);
  const dismiss = usePickerDismiss();
  const months = view === PickerView.MONTHS;
  const swipe = useHorizontalSwipe((direction) => setShown((month) => addMonths(month, direction)));

  return (
    <View className="px-page pt-6 pb-2">
      <PickerDragArea>
        <View className="mb-4 flex-row items-center gap-2">
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={
              months
                ? `${monthName(shown.month)} ${shown.year}. Show days`
                : `${monthName(shown.month)} ${shown.year}. Choose a month and year`
            }
            onPress={() => setView(months ? PickerView.DAYS : PickerView.MONTHS)}
            hitSlop={TITLE_SLOP}
            className="min-w-0 shrink flex-row items-center gap-1 active:opacity-70"
          >
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
              className="shrink type-heading text-ink"
            >
              {`${monthName(shown.month)} `}
              <Text className="text-accent-text">{shown.year}</Text>
            </Text>
            <Icon name={months ? 'chev-d' : 'chev-r'} size={18} strokeWidth={2.5} colorClassName="text-accent-text" />
          </Pressable>
          <View className="flex-1" />
          <ButtonGroup
            buttons={[
              { label: 'Today', onPress: () => dismiss(onToday) },
              ...(onClose ? [{ icon: 'x' as const, accessibilityLabel: 'Close', onPress: () => dismiss(onClose) }] : []),
            ]}
          />
        </View>
      </PickerDragArea>
      <GestureDetector gesture={swipe.gesture}>
        <Animated.View style={swipe.style}>
          {months ? (
            <MonthYearWheel shown={shown} today={today} onChange={setShown} />
          ) : (
            <DayGrid
              elevated={elevated}
              shown={shown}
              selected={selected}
              today={today}
              onPick={(date) => dismiss(() => onPick(date))}
            />
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
