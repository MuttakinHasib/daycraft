import { TOUCH_TARGET } from '@daycraft/design-tokens';
import {
  habitControlLabel,
  habitTapHint,
  isDayDone,
  ONCE_A_DAY,
  type Habit,
  type HabitDay,
  type ISODate,
} from '@daycraft/domain';
import { Pressable } from 'react-native';

import { colorValue, Icon, inkClassOn, useHueInks } from '@/components/ui';
import { tapCheckIn } from '@/data/habit-store';
import { RING_STROKE, RingArcs } from '@/features/plan/progress-ring';
import { cn } from '@/lib/cn';
import { useThemeColors } from '@/theme/app-theme';

interface HabitCheckButtonProps {
  habit: Habit;
  /** The habit's day on `date`. */
  day: HabitDay;
  date: ISODate;
}

/**
 * A date's check button: outlined in the hue and filled once the day is done. A count habit's outline fills as
 * its count rises, and a tap once it is full does nothing.
 */
export function HabitCheckButton({ habit, day, date }: HabitCheckButtonProps) {
  const { line } = useHueInks(habit.hue);
  const colors = useThemeColors();
  const done = isDayDone(day);
  const filling = !done && day.requiredCount > ONCE_A_DAY;
  const hint = habitTapHint(day);
  const tap = () => {
    tapCheckIn(habit, date);
  };
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={habitControlLabel(habit.name, day)}
      accessibilityHint={hint}
      onPress={tap}
      // The ring stays when done, so a fill close to the card's own color still has an edge. While a count
      // fills, the arcs are the ring.
      style={filling ? undefined : { borderColor: line, backgroundColor: done ? colorValue(habit.hue) : undefined }}
      className={cn('size-touch items-center justify-center rounded-full', {
        'border-2': !filling,
        'active:opacity-80': hint !== undefined,
      })}
    >
      {filling && (
        <RingArcs
          size={TOUCH_TARGET}
          radius={(TOUCH_TARGET - RING_STROKE) / 2}
          percent={(day.timesDone / day.requiredCount) * 100}
          trackColor={colors['line-strong']}
          arcColor={line}
        />
      )}
      {done ? (
        <Icon name="check" size={20} strokeWidth={2.6} colorClassName={inkClassOn(habit.hue)} />
      ) : (
        <Icon name="check" size={20} strokeWidth={2.6} color={line} />
      )}
    </Pressable>
  );
}
