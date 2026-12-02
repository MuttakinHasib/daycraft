import type { MinutesOfDay } from '@daycraft/domain';
import { useState } from 'react';
import { View } from 'react-native';

import { Chip, ChipTone } from '@/components/ui';
import { Drawer, DrawerHeader } from '@/features/activity-sheet/drawer';
import { usePickerDismiss } from '@/features/activity-sheet/picker-frame';
import { ClockWheels } from '@/features/activity-sheet/time-wheels';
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

interface ReminderDrawerProps {
  /** The draft's reminder time, or null while the habit has none. */
  time: MinutesOfDay | null;
  onClose: () => void;
  /** The header check commits the wheels' time; Turn off, offered once a time is set, commits null. */
  onCommit: (time: MinutesOfDay | null) => void;
}

interface TurnOffActionProps {
  onTurnOff: () => void;
}

function TurnOffAction({ onTurnOff }: TurnOffActionProps) {
  const dismiss = usePickerDismiss();
  return (
    <View className="flex-row justify-center pb-3">
      <Chip
        tone={ChipTone.TRANSLUCENT}
        hitSlop={OFF_SLOP}
        accessibilityLabel="Turn the reminder off"
        onPress={() => dismiss(onTurnOff)}
      >
        Turn off
      </Chip>
    </View>
  );
}

export function ReminderDrawer({ time, onClose, onCommit }: ReminderDrawerProps) {
  const [initial] = useState(() => time ?? DEFAULT_REMINDER_TIME);
  const [picked, setPicked] = useState(initial);
  return (
    <Drawer>
      <DrawerHeader title="Reminder" onClose={onClose} onConfirm={() => onCommit(picked)} confirmLabel="Set reminder" />
      <View className="px-3 pt-1 pb-2">
        <ClockWheels initial={initial} onTick={setPicked} />
      </View>
      {time !== null && <TurnOffAction onTurnOff={() => onCommit(null)} />}
    </Drawer>
  );
}
