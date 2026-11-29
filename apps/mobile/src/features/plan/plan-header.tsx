import { dateTitle, formatRelativeDate, type DailyProgress, type ISODate } from '@daycraft/domain';
import { router } from 'expo-router';
import { View } from 'react-native';

import { TextButton } from '@/components/ui';

import { DateHeader } from './date-header';
import { ProgressRing } from './progress-ring';
import { WeekStrip } from './week-strip';

interface PlanHeaderProps {
  date: ISODate;
  today: ISODate;
  progress: DailyProgress;
  onSelectDate: (date: ISODate) => void;
}

/** Plan's date title, Today chip, progress ring, subline and week strip (timeline guide §12). */
export function PlanHeader({ date, today, progress, onSelectDate }: PlanHeaderProps) {
  const isToday = date === today;
  const { percent, done, total } = progress;
  const day = isToday ? 'Today' : formatRelativeDate(date, today);
  return (
    <DateHeader
      date={date}
      onPressTitle={() => router.push('/month-picker')}
      accessory={
        <View className="flex-row items-center gap-2">
          {!isToday && <TextButton label="Today" onPress={() => onSelectDate(today)} />}
          <ProgressRing percent={percent} accessibilityLabel={`${percent} percent, ${done} of ${total} done`} />
        </View>
      }
      subline={`${dateTitle(date).weekday} · ${day} · ${done} of ${total} done`}
    >
      {/* On Plan, moving to another week selects the same weekday in it. */}
      <WeekStrip date={date} today={today} onBrowse={onSelectDate} onSelectDate={onSelectDate} />
    </DateHeader>
  );
}
