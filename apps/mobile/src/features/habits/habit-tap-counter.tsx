import { HabitTap, type Habit, type HabitDay, type ISODate } from '@daycraft/domain';
import * as Haptics from 'expo-haptics';
import { Pressable, Text, View } from 'react-native';

import { Icon, useHueInks } from '@/components';
import { tapCheckIn } from '@/data/habits/habit-store';
import { cn } from '@/lib/cn';

import { tapCounterLook, TapCounterBorder } from './habit-tap-counter-look';

interface HabitTapCounterProps {
  habit: Habit;
  /** The habit's day on `date`. */
  day: HabitDay;
  date: ISODate;
  /** Shows the day without being a way to change it: a deleted habit. */
  readOnly?: boolean;
}

/**
 * A habit's count control: a tap adds one time done, a long-press removes one. Dotted until the day has one, then
 * solid, with a ×N badge.
 */
export function HabitTapCounter({ habit, day, date, readOnly = false }: HabitTapCounterProps) {
  const { line } = useHueInks(habit.hue);
  const { border, badge, label, hint } = tapCounterLook(habit.name, day);
  const face = (
    <View
      style={{ borderColor: line }}
      className={cn('size-9 items-center justify-center rounded-full border-2', {
        'border-dashed': border === TapCounterBorder.DOTTED,
      })}
    >
      <Icon name={habit.icon} size={18} color={line} />
      {badge && (
        <View className="absolute -bottom-1 -right-1 h-5 min-w-5 items-center justify-center rounded-full bg-ink px-1">
          <Text numberOfLines={1} className="type-micro font-sans-semibold text-canvas">
            {badge}
          </Text>
        </View>
      )}
    </View>
  );
  const tapWith = (tap: HabitTap) => {
    void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    tapCheckIn({ habit, date, tap });
  };
  if (readOnly) {
    return (
      <View
        accessible
        accessibilityLabel={`${label}, ${habit.deletedDate === null ? 'read-only' : 'deleted'}`}
        className="size-touch items-center justify-center opacity-60"
      >
        {face}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityHint={hint}
      onPress={() => tapWith(HabitTap.ADD)}
      onLongPress={() => tapWith(HabitTap.REMOVE)}
      className="size-touch items-center justify-center active:opacity-80"
    >
      {face}
    </Pressable>
  );
}
