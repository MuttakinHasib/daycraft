import { Repeat, type ISODate } from '@daycraft/domain';
import { useState } from 'react';
import { TextInput, View } from 'react-native';

import { Button, Icon, Segmented } from '@/components/ui';
import { MonthPicker } from '@/features/plan/month-picker';
import { useThemeColors } from '@/theme/app-theme';

import { SubSheetHeader } from './sub-sheet';

const REPEAT_OPTIONS = [
  { value: Repeat.NEVER, label: 'Once' },
  { value: Repeat.DAILY, label: 'Daily' },
  { value: Repeat.WEEKLY, label: 'Weekly' },
  { value: Repeat.MONTHLY, label: 'Monthly' },
] as const;

interface DateSheetProps {
  date: ISODate;
  today: ISODate;
  onPick: (date: ISODate) => void;
  onClose: () => void;
  /** Clears the date instead of picking one; absent when the date is required (the activity sheet). */
  onClear?: () => void;
}

interface RepeatSheetProps {
  value: Repeat;
  onChange: (repeat: Repeat) => void;
  onClose: () => void;
}

interface LocationSheetProps {
  value: string;
  onDone: (location: string) => void;
  onClose: () => void;
}

/** Plan's month grid with Today: picking a day sets it and closes the sheet. */
export function DateSheet({ date, today, onPick, onClose, onClear }: DateSheetProps) {
  return (
    <MonthPicker
      selected={date}
      today={today}
      onPick={onPick}
      onClose={onClose}
      onToday={() => onPick(today)}
      onClear={onClear}
    />
  );
}

/** Once, Daily, Weekly or Monthly; the choice applies at once. */
export function RepeatSheet({ value, onChange, onClose }: RepeatSheetProps) {
  return (
    <View>
      <SubSheetHeader title="Repeat" onClose={onClose} />
      <View className="px-5 pb-2">
        <Segmented
          options={REPEAT_OPTIONS}
          // A stored "Weekdays" (no longer offered) shows no selection until another is picked.
          value={value}
          onChange={onChange}
          accessibilityLabel="Repeat"
        />
      </View>
    </View>
  );
}

/** An event's place or link. */
export function LocationSheet({ value, onDone, onClose }: LocationSheetProps) {
  const colors = useThemeColors();
  const [location, setLocation] = useState(value);
  return (
    <View>
      <SubSheetHeader title="Location" onClose={onClose} />
      <View className="gap-4 px-5">
        <View className="h-12 flex-row items-center gap-2.5 rounded-field bg-sunken px-4">
          <Icon name="pin" size={18} colorClassName="text-ink-subtle" />
          <TextInput
            accessibilityLabel="Location"
            autoFocus
            value={location}
            onChangeText={setLocation}
            onSubmitEditing={() => onDone(location.trim())}
            returnKeyType="done"
            placeholder="Add a place or link"
            placeholderTextColor={colors['ink-subtle']}
            className="h-full flex-1 type-body text-ink"
          />
        </View>
        <Button onPress={() => onDone(location.trim())}>Done</Button>
      </View>
    </View>
  );
}
