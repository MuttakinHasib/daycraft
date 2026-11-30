import { hueTints, withOpacity } from '@daycraft/design-tokens';
import {
  canCheckInHabit,
  habitDayAt,
  habitStreak,
  habitStreakLine,
  isDayDone,
  type Habit,
  type ISODate,
} from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { colorValue, Icon, inkClassOn, tintOn, useHueInks } from '@/components/ui';
import { useCheckIns } from '@/data/habit-store';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

import { HabitCheckButton, HabitCheckLook } from './habit-check-button';
import { openHabit } from './open-habit';

/** How a row's icon tile is drawn. */
const TileState = {
  /** Due and not done: dashed and tinted. */
  PENDING: 'pending',
  /** Done: solid. */
  DONE: 'done',
  /** Not due on the date, so neither: tinted, with no edge. */
  OFF: 'off',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
type TileState = (typeof TileState)[keyof typeof TileState];

interface RowState {
  due: boolean;
  /** Whether the date's count is reached, which only matters on a due date. */
  done: boolean;
}

/** The tile of a row that is due on the date or not, and done on it or not. */
function tileStateOf({ due, done }: RowState): TileState {
  if (!due) return TileState.OFF;
  return done ? TileState.DONE : TileState.PENDING;
}

interface HabitListRowProps {
  habit: Habit;
  /** The date selected on the tab: what the ring checks in. */
  date: ISODate;
  today: ISODate;
  /** Whether the habit is due on the date. A row that isn't has no ring. */
  due: boolean;
}

/**
 * One habit in the Habits tab's list: icon tile, name, current streak and, when due, the date's check ring. The ring
 * and the rest of the row are separate touches; the rest opens Habit detail.
 */
export function HabitListRow({ habit, date, today, due }: HabitListRowProps) {
  const checkIns = useCheckIns(habit.id);
  const streakLine = habitStreakLine(habitStreak(habit, { checkIns, today }));
  const day = habitDayAt(habit, { checkIns, date });
  const done = due && isDayDone(day);
  const deletedSuffix = habit.deletedDate === null ? '' : ', deleted';
  return (
    <View className={cn('flex-row items-center rounded-field bg-card', { 'pr-1': due })}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${habit.name}, ${streakLine}${deletedSuffix}`}
        accessibilityHint="Opens the habit"
        onPress={() => openHabit(habit.id)}
        className="min-h-12.5 min-w-0 flex-1 flex-row items-center gap-3 px-3 py-0.75 active:opacity-70"
      >
        <HabitTile habit={habit} state={tileStateOf({ due, done })} />
        <View className="min-w-0 flex-1 gap-0.5">
          <Text className={cn('type-body font-sans-medium', { 'text-ink': !done, 'text-ink-muted': done })}>
            {habit.name}
          </Text>
          <View className="flex-row items-center gap-1.25">
            <Icon name="flame" size={12} colorClassName="text-amber" />
            <Text className="shrink type-meta text-ink-subtle">{streakLine}</Text>
          </View>
        </View>
      </Pressable>
      {due && (
        <HabitCheckButton
          habit={habit}
          day={day}
          date={date}
          look={HabitCheckLook.RING}
          readOnly={!canCheckInHabit(habit, { date, today })}
        />
      )}
    </View>
  );
}

interface HabitTileProps {
  habit: Habit;
  state: TileState;
}

function HabitTile({ habit, state }: HabitTileProps) {
  const colors = useThemeColors();
  // The dashed edge and the icon are shaded until they read on the tint over the card, in either theme.
  const { line } = useHueInks(habit.hue, tintOn(habit.hue, { surface: colors.card, share: hueTints.habitCircle }));
  const done = state === TileState.DONE;
  return (
    <View
      style={{
        backgroundColor: done ? colorValue(habit.hue) : withOpacity(colorValue(habit.hue), hueTints.habitCircle),
        ...(state === TileState.PENDING && { borderColor: line, borderStyle: 'dashed' as const }),
      }}
      className={cn('size-11 items-center justify-center rounded-full', { 'border-2': state === TileState.PENDING })}
    >
      {done ? (
        <Icon name={habit.icon} size={20} colorClassName={inkClassOn(habit.hue)} />
      ) : (
        <Icon name={habit.icon} size={20} color={line} />
      )}
    </View>
  );
}
