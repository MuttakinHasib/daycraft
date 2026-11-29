import type { MinutesOfDay } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';
import { TimeDrawer } from '@/features/activity-sheet/time-drawer';

interface TimePickParams {
  start: MinutesOfDay | null;
  durationMinutes: number;
  fallbackStart: MinutesOfDay;
}

/** The time picker as a native form sheet over the task sheet. */
export default function PickTimeRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { start, durationMinutes, fallbackStart } = readPickParams<TimePickParams>(params.value);
  return (
    <TimeDrawer
      start={start}
      durationMinutes={durationMinutes}
      fallbackStart={fallbackStart}
      onClose={() => router.back()}
      onCommit={(picked, duration) => {
        publishPick({ kind: 'time', start: picked, durationMinutes: duration });
        router.back();
      }}
    />
  );
}
