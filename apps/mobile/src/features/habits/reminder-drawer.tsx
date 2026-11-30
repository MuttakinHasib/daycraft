import { clockParts, fromClockParts, type MinutesOfDay } from '@daycraft/domain';
import { useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipTone, Wheel, type WheelOption } from '@/components/ui';
import { Drawer, DrawerHeader } from '@/features/activity-sheet/drawer';
import { scaledSlop } from '@/lib/scale';

// Where the wheels open when the habit has no reminder yet: 9:00 AM.
const DEFAULT_REMINDER_TIME: MinutesOfDay = 9 * 60;

// The drawer is a form sheet, drawn at about 96% on iOS 26, so the 36pt chip needs 46 to be 44 on screen.
const OFF_SLOP = {
  top: scaledSlop(36, 5),
  bottom: scaledSlop(36, 5),
  left: scaledSlop(36, 4),
  right: scaledSlop(36, 4),
};

const range = (count: number, from = 0): number[] => Array.from({ length: count }, (_, index) => from + index);
const HOURS: WheelOption[] = range(12, 1).map((hour) => ({ value: hour, label: String(hour) }));
const MINUTES: WheelOption[] = range(60).map((minute) => ({ value: minute, label: String(minute).padStart(2, '0') }));
const PERIODS: WheelOption[] = [
  { value: 0, label: 'AM' },
  { value: 1, label: 'PM' },
];

interface ReminderDrawerProps {
  /** The draft's reminder time, or null while the habit has none. */
  time: MinutesOfDay | null;
  onClose: () => void;
  /** The header check commits the wheels' time; Turn off, offered once a time is set, commits null. */
  onCommit: (time: MinutesOfDay | null) => void;
}

/** "Reminder": one time of day on the native wheels. */
export function ReminderDrawer({ time, onClose, onCommit }: ReminderDrawerProps) {
  const [parts, setParts] = useState(() => clockParts(time ?? DEFAULT_REMINDER_TIME));
  const change = (changes: Partial<typeof parts>) => setParts((current) => ({ ...current, ...changes }));
  return (
    <Drawer>
      <DrawerHeader
        title="Reminder"
        onClose={onClose}
        onConfirm={() => onCommit(fromClockParts(parts))}
        confirmLabel="Set reminder"
      />
      <View className="mx-4 mb-3 overflow-hidden rounded-card bg-ink/8">
        <Wheel
          accessibilityLabel="Reminder time"
          columns={[
            {
              key: 'hour',
              label: 'Hour',
              options: HOURS,
              value: parts.hour,
              onChange: (hour) => change({ hour }),
            },
            {
              key: 'minute',
              label: 'Minutes',
              options: MINUTES,
              value: parts.minute,
              onChange: (minute) => change({ minute }),
            },
            {
              key: 'period',
              label: 'AM or PM',
              options: PERIODS,
              value: parts.pm ? 1 : 0,
              onChange: (period) => change({ pm: period === 1 }),
            },
          ]}
        />
      </View>
      {time !== null && (
        <View className="flex-row justify-center pb-3">
          <Chip
            tone={ChipTone.TRANSLUCENT}
            hitSlop={OFF_SLOP}
            accessibilityLabel="Turn the reminder off"
            onPress={() => onCommit(null)}
          >
            Turn off
          </Chip>
        </View>
      )}
    </Drawer>
  );
}
