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
import { Pressable, View } from 'react-native';

import { colorValue, Icon, inkClassOn, useHueInks } from '@/components/ui';
import { tapCheckIn } from '@/data/habit-store';
import { RING_STROKE, RingArcs } from '@/features/plan/progress-ring';
import { cn } from '@/lib/cn';
import { scaled } from '@/lib/scale';
import { useThemeColors } from '@/theme/app-theme';

/** How the button is drawn. Either way it takes a 44pt touch. */
export const HabitCheckLook = {
  /** Habit detail's: a 44pt circle outlined in the hue, with a check glyph. */
  OUTLINED: 'outlined',
  /** A list row's ring: 28pt, quiet and empty until the day has something to show. */
  RING: 'ring',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type HabitCheckLook = (typeof HabitCheckLook)[keyof typeof HabitCheckLook];

const RING_SIZE = scaled(28);
const RING_ARC_STROKE = scaled(3);

interface HabitCheckButtonProps {
  habit: Habit;
  /** The habit's day on `date`. */
  day: HabitDay;
  date: ISODate;
  look?: HabitCheckLook;
  /** Shows the day without being a way to change it: a future date, or a deleted habit. */
  readOnly?: boolean;
}

/**
 * A date's check button, filled once the day is done. A count habit's ring fills as its count rises, and a tap once
 * it is full does nothing.
 */
export function HabitCheckButton({
  habit,
  day,
  date,
  look = HabitCheckLook.OUTLINED,
  readOnly = false,
}: HabitCheckButtonProps) {
  const { line } = useHueInks(habit.hue);
  const colors = useThemeColors();
  const ring = look === HabitCheckLook.RING;
  const done = isDayDone(day);
  const filling = !done && day.requiredCount > ONCE_A_DAY;
  const label = habitControlLabel(habit.name, day);
  const face = (
    <View
      // The ring stays when done, so a fill close to the card's own color still has an edge. While a count
      // fills, the arcs are the ring.
      style={
        filling
          ? undefined
          : {
              borderColor: ring && !done ? colors['line-strong'] : line,
              backgroundColor: done ? colorValue(habit.hue) : undefined,
            }
      }
      className={cn('items-center justify-center rounded-full', {
        'size-7': ring,
        'size-touch': !ring,
        'border-2': !filling,
      })}
    >
      {filling && (
        <RingArcs
          size={ring ? RING_SIZE : TOUCH_TARGET}
          radius={((ring ? RING_SIZE : TOUCH_TARGET) - (ring ? RING_ARC_STROKE : RING_STROKE)) / 2}
          strokeWidth={ring ? RING_ARC_STROKE : RING_STROKE}
          percent={(day.timesDone / day.requiredCount) * 100}
          trackColor={colors['line-strong']}
          arcColor={line}
        />
      )}
      {done && <Icon name="check" size={ring ? 14 : 20} strokeWidth={2.6} colorClassName={inkClassOn(habit.hue)} />}
      {!done && !ring && <Icon name="check" size={20} strokeWidth={2.6} color={line} />}
    </View>
  );
  if (readOnly) {
    return (
      <View
        accessible
        accessibilityRole="checkbox"
        accessibilityState={{ checked: done, disabled: true }}
        accessibilityLabel={`${label}, ${habit.deletedDate === null ? 'read-only' : 'deleted'}`}
        className="size-touch items-center justify-center opacity-60"
      >
        {face}
      </View>
    );
  }
  const hint = habitTapHint(day);
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => {
        tapCheckIn(habit, date);
      }}
      className={cn('size-touch items-center justify-center rounded-full', { 'active:opacity-80': hint !== undefined })}
    >
      {face}
    </Pressable>
  );
}
