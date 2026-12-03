import {
  canCheckInHabit,
  completionPercent,
  dayCount,
  formatMilestoneDate,
  habitHeatmap,
  habitScheduleLine,
  habitStreak,
  longestStreak,
  HISTORY_WEEKS,
  todayISO,
  type Habit,
  type ISODate,
} from '@daycraft/domain';
import { router, useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { ScrollView, Text, useWindowDimensions, View } from 'react-native';

import { colorValue, Icon, IconButton, IconButtonSize, inkClassOn, SectionLabel, useHueInks } from '@/components';
import { useCheckIns, useHabit } from '@/data/habits/habit-store';
import { scaled } from '@/lib/scale';
import { TABULAR } from '@/lib/tabular';
import { useNow } from '@/lib/use-now';
import { useTopInset } from '@/lib/use-top-inset';

import { HabitCheckInSection } from './habit-check-in-section';
import { useHabitsDate } from './habits-date';
import { HeatmapCard } from './heatmap-card';
import { deleteHabitMenu, useDeleteHabit } from './use-delete-habit';

interface HabitDetailScreenProps {
  id: string;
}

/**
 * One habit on a screen pushed over the Habits tab, read live. A habit opened already deleted, from a date it
 * existed on, is shown read-only. One deleted while the screen is open, here or from its sheet, sends the screen
 * back to the tab as soon as it is the one in front.
 */
export function HabitDetailScreen({ id }: HabitDetailScreenProps) {
  const habit = useHabit(id);
  const [openedDeleted] = useState(() => habit !== null && habit.deletedDate !== null);
  const gone = habit === null || (habit.deletedDate !== null && !openedDeleted);
  // The last habit read before it went stays drawn while the screen leaves.
  const [shown, setShown] = useState(habit);
  if (!gone && habit !== shown) setShown(habit);
  const focused = useIsFocused();
  useEffect(() => {
    // While the sheet is in front, going back would close it and leave this screen.
    if (gone && focused) router.back();
  }, [gone, focused]);

  if (!shown) return <View className="flex-1 bg-canvas" />;
  return <HabitDetail habit={shown} />;
}

interface HabitDetailProps {
  habit: Habit;
}

function HabitDetail({ habit }: HabitDetailProps) {
  const topInset = useTopInset();
  const today = todayISO(useNow());
  const checkIns = useCheckIns(habit.id);
  const deleteHabit = useDeleteHabit();
  const inks = useHueInks(habit.hue);
  // The day selected on the tab, which leaving the tab puts back on today.
  const checkInDate = useHabitsDate(today);
  const history = { checkIns, today };
  return (
    <View style={{ paddingTop: topInset }} className="flex-1 bg-canvas">
      <View className="flex-row items-center justify-between px-page py-2">
        <IconButton icon="chev-l" size={IconButtonSize.LG} accessibilityLabel="Back" onPress={() => router.back()} />
        {habit.deletedDate === null && (
          <View className="flex-row gap-2.5">
            <IconButton
              icon="edit"
              size={IconButtonSize.LG}
              accessibilityLabel="Edit habit"
              onPress={() => router.push({ pathname: '/habit/new', params: { id: habit.id } })}
            />
            {/* The menu opens on tap, so there is nothing for onPress to do. */}
            <IconButton
              icon="more"
              size={IconButtonSize.LG}
              accessibilityLabel="More"
              onPress={() => {}}
              menu={deleteHabitMenu(() => deleteHabit(habit))}
            />
          </View>
        )}
      </View>
      <ScrollView contentContainerClassName="grow">
        <HabitSummary habit={habit} today={today} />
        <View className="mt-5 grow gap-6 rounded-t-sheet border-t border-line bg-surface px-page pt-6 pb-30">
          {canCheckInHabit(habit, { date: checkInDate, today }) && (
            <HabitCheckInSection habit={habit} checkIns={checkIns} date={checkInDate} today={today} />
          )}
          <View className="gap-3">
            <SectionLabel>Progress</SectionLabel>
            <View className="flex-row flex-wrap gap-1.5">
              <StatTile label="Current streak" value={dayCount(habitStreak(habit, history))} />
              <StatTile label="Longest streak" value={dayCount(longestStreak(habit, history))} />
              <StatTile
                label={`Completion, last ${HISTORY_WEEKS} weeks`}
                value={`${completionPercent(habit, history)}%`}
              />
            </View>
          </View>
          <View className="gap-3">
            <SectionLabel>History</SectionLabel>
            <HeatmapCard heatmap={habitHeatmap(habit, history)} color={inks.line} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

interface HabitSummaryProps {
  habit: Habit;
  today: ISODate;
}

/** The habit's setup at a glance: icon, name, Repeat and, when it has one, the reminder time. */
function HabitSummary({ habit, today }: HabitSummaryProps) {
  return (
    <View className="flex-row items-center gap-3 px-page pt-3">
      <View
        style={{ backgroundColor: colorValue(habit.hue) }}
        className="size-11 items-center justify-center rounded-full"
      >
        <Icon name={habit.icon} size={22} colorClassName={inkClassOn(habit.hue)} />
      </View>
      <View className="min-w-0 flex-1 gap-0.5">
        <Text accessibilityRole="header" className="type-heading text-ink">
          {habit.name}
        </Text>
        <Text style={TABULAR} className="type-meta text-ink-muted">
          {habitScheduleLine(habit)}
        </Text>
        {habit.deletedDate !== null && (
          <Text style={TABULAR} className="type-meta text-ink-muted">
            {`Deleted ${formatMilestoneDate(habit.deletedDate, today)}`}
          </Text>
        )}
      </View>
    </View>
  );
}

interface StatTileProps {
  label: string;
  value: string;
}

// A tile's width before it grows to fill the row, at the default text size.
const STAT_TILE_WIDTH = 128;

/** One number about the habit, read as one element. Tiles share a row and wrap when the text no longer fits. */
function StatTile({ label, value }: StatTileProps) {
  const { fontScale } = useWindowDimensions();
  return (
    <View
      accessible
      accessibilityLabel={`${label}, ${value}`}
      style={{ flexBasis: scaled(STAT_TILE_WIDTH) * Math.max(1, fontScale) }}
      className="grow gap-1 rounded-card bg-card p-4"
    >
      <Text style={TABULAR} className="type-heading text-ink">
        {value}
      </Text>
      <Text className="type-meta text-ink-muted">{label}</Text>
    </View>
  );
}
