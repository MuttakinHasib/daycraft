import { addDays, datePartsOf, daysBetween, formatShortDate, weekOf, type ISODate } from '@daycraft/domain';
import { useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, Text, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { colorValue, Icon } from '@/components/ui';
import { useWeekDots } from '@/data/activity-store';
import { cn } from '@/lib/cn';

const TABULAR = { fontVariant: ['tabular-nums' as const] };
const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
// The strip pages through ten years of weeks either side of today's.
const PAGE_SPAN = 520;
const PAGES = Array.from({ length: PAGE_SPAN * 2 + 1 }, (_, index) => index);

interface WeekStripProps {
  /** The date whose week shows. */
  date: ISODate;
  today: ISODate;
  /** The one day to mark. Without it, every week marks `date`'s weekday, so the mark follows a swipe. */
  markedDate?: ISODate;
  /** A swipe or ‹ › moved to the same weekday of another week. */
  onBrowse: (date: ISODate) => void;
  /** A day was tapped. */
  onSelectDate: (date: ISODate) => void;
}

interface WeekPageProps {
  week: ISODate[];
  markedDate: ISODate;
  today: ISODate;
  width: number;
  onSelectDate: (date: ISODate) => void;
}

/** One page of the strip: a Sunday-to-Saturday week with hue dots. */
function WeekPage({ week, markedDate, today, width, onSelectDate }: WeekPageProps) {
  const dots = useWeekDots(week);
  return (
    <View style={{ width }} className="flex-row">
      {week.map((day, index) => {
        const selected = day === markedDate;
        const isToday = day === today;
        return (
          <Pressable
            key={day}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            accessibilityLabel={`${formatShortDate(day)}${isToday ? ', today' : ''}`}
            onPress={() => onSelectDate(day)}
            className="flex-1 items-center gap-1.25 py-0.5 active:opacity-70"
          >
            <Text className="type-meta font-sans-semibold text-ink-subtle">{WEEKDAY_SHORT[index]}</Text>
            <View className={cn('size-9 items-center justify-center rounded-full', { 'bg-accent': selected })}>
              <Text
                style={TABULAR}
                className={cn('type-activity', {
                  'text-on-accent': selected,
                  'text-accent-text': !selected && isToday,
                  'text-ink': !selected && !isToday,
                })}
              >
                {datePartsOf(day).day}
              </Text>
            </View>
            <View className="h-2.5 flex-row items-center">
              {(dots[day] ?? []).map((hue) => (
                // A canvas halo around each dot keeps overlapping dots apart.
                <View
                  key={hue}
                  className="-ml-1.25 size-2.5 items-center justify-center rounded-full bg-canvas first:ml-0"
                >
                  <View style={{ backgroundColor: colorValue(hue) }} className="size-1.75 rounded-full" />
                </View>
              ))}
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

/**
 * Sunday to Saturday around `date`, with hue dots. The weeks are pages of a native paged list, so a swipe drags
 * the next week in under the finger; ‹ › page the same way. Both keep the weekday.
 */
export function WeekStrip({ date, today, markedDate, onBrowse, onSelectDate }: WeekStripProps) {
  // Pages are counted from the week of `today` at mount, PAGE_SPAN weeks either way.
  const [anchor] = useState(() => weekOf(today)[0] ?? today);
  const [width, setWidth] = useState(0);
  const listRef = useRef<FlatList<number>>(null);
  const pageOf = (day: ISODate) => PAGE_SPAN + Math.floor(daysBetween(anchor, day) / 7);
  const page = pageOf(date);
  const weekdayOffset = daysBetween(weekOf(date)[0] ?? date, date);

  // Follow a date set from outside the list (arrows, a day, the month picker, Today).
  useEffect(() => {
    if (width > 0) listRef.current?.scrollToOffset({ offset: page * width, animated: true });
  }, [page, width]);

  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const landed = Math.round(event.nativeEvent.contentOffset.x / width);
    if (landed !== page) onBrowse(addDays(date, (landed - page) * 7));
  };

  return (
    // ‹ › are 44pt wide: the header's 20pt margin, the 22pt the arrow takes in the row, and 2pt over the empty
    // edge of the nearest day. The row reaches the screen's edges, so the whole target is inside its parent.
    <View className="bleed-page mt-4 flex-row items-center">
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Previous week"
        onPress={() => onBrowse(addDays(date, -7))}
        // Above the days, which come after it, so the 2pt they share goes to the arrow.
        className="z-10 -mr-0.5 h-15 w-touch items-center justify-center pl-4.5"
      >
        <Icon name="chev-l" size={16} colorClassName="text-ink-subtle" />
      </Pressable>
      <View className="flex-1 overflow-hidden" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            ref={listRef}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            data={PAGES}
            keyExtractor={String}
            initialScrollIndex={page}
            contentOffset={{ x: page * width, y: 0 }}
            getItemLayout={(_, index) => ({ length: width, offset: width * index, index })}
            initialNumToRender={1}
            windowSize={3}
            maxToRenderPerBatch={2}
            onMomentumScrollEnd={settle}
            renderItem={({ item }) => {
              const sunday = addDays(anchor, (item - PAGE_SPAN) * 7);
              return (
                <WeekPage
                  week={weekOf(sunday)}
                  markedDate={markedDate ?? (item === page ? date : addDays(sunday, weekdayOffset))}
                  today={today}
                  width={width}
                  onSelectDate={onSelectDate}
                />
              );
            }}
            extraData={`${date}|${today}|${markedDate}`}
          />
        )}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Next week"
        onPress={() => onBrowse(addDays(date, 7))}
        className="z-10 -ml-0.5 h-15 w-touch items-center justify-center pr-4.5"
      >
        <Icon name="chev-r" size={16} colorClassName="text-ink-subtle" />
      </Pressable>
    </View>
  );
}
