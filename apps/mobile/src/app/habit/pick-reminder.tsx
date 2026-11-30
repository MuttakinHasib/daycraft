import type { MinutesOfDay } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';
import { ReminderDrawer } from '@/features/habits/reminder-drawer';

export default function PickReminderRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { time } = readPickParams<{ time: MinutesOfDay | null }>(params.value);
  return (
    <ReminderDrawer
      time={time}
      onClose={() => router.back()}
      onCommit={(picked) => {
        publishPick({ kind: 'reminder', time: picked });
        router.back();
      }}
    />
  );
}
