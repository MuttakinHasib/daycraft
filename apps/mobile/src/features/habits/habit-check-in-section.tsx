import {
  formatRelativeDate,
  habitControlLabel,
  habitDayOn,
  isDayDone,
  ONCE_A_DAY,
  type CheckIn,
  type Habit,
  type HabitDay,
  type ISODate,
} from '@daycraft/domain';
import { AccessibilityInfo, Text, View } from 'react-native';

import { IconButton, IconButtonSize, SectionLabel } from '@/components/ui';
import { habitRepository } from '@/data/habit-store';

import { HabitCheckButton } from './habit-check-button';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface HabitCheckInSectionProps {
  habit: Habit;
  /** The habit's check-ins; the one on `date` is read from them. */
  checkIns: readonly CheckIn[];
  /** A date the habit can be checked in on. */
  date: ISODate;
  today: ISODate;
}

/**
 * Detail's check-in for one date, which its label names. The date's required count picks the control: a toggle for
 * once a day, and for a count day its number with − and +, which corrects a mistaken tap.
 */
export function HabitCheckInSection({ habit, checkIns, date, today }: HabitCheckInSectionProps) {
  const day = habitDayOn(habit, checkIns.find((checkIn) => checkIn.date === date));
  const counted = day.requiredCount > ONCE_A_DAY;
  const status = isDayDone(day) ? 'Done' : 'Not done yet';
  return (
    <View className="gap-3">
      <SectionLabel>{`Check-in · ${formatRelativeDate(date, today)}`}</SectionLabel>
      {/* At large text the controls move under the words instead of squeezing them. */}
      <View className="flex-row flex-wrap items-center justify-between gap-3 rounded-card bg-card p-4">
        {counted ? (
          <>
            <View accessible accessibilityLabel={habitControlLabel(habit.name, day)} className="gap-0.5">
              <Text style={TABULAR} className="type-heading text-ink">
                {`${day.timesDone} of ${day.requiredCount}`}
              </Text>
              <Text className="type-meta text-ink-muted">{status}</Text>
            </View>
            <CountButtons habit={habit} day={day} date={date} />
          </>
        ) : (
          <>
            <Text className="type-activity font-sans-semibold text-ink">{status}</Text>
            <HabitCheckButton habit={habit} day={day} date={date} />
          </>
        )}
      </View>
    </View>
  );
}

interface CountButtonsProps {
  habit: Habit;
  day: HabitDay;
  date: ISODate;
}

/** − takes one back from the date, down to no check-in; + adds one, up to the count the date requires. */
function CountButtons({ habit, day, date }: CountButtonsProps) {
  // The button keeps VoiceOver's focus, so the new count is said.
  const announce = (next: HabitDay) => {
    AccessibilityInfo.announceForAccessibility(habitControlLabel(habit.name, next));
  };
  return (
    <View className="flex-row gap-2">
      <IconButton
        icon="minus"
        size={IconButtonSize.LG}
        accessibilityLabel={`Remove one: ${habit.name}`}
        disabled={day.timesDone === 0}
        onPress={() => announce(habitRepository.removeOne(habit.id, date))}
      />
      <IconButton
        icon="plus"
        size={IconButtonSize.LG}
        accessibilityLabel={`Add one: ${habit.name}`}
        disabled={isDayDone(day)}
        onPress={() => announce(habitRepository.addOne(habit.id, date))}
      />
    </View>
  );
}
