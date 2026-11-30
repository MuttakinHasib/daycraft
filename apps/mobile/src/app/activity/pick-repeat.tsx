import { router, useLocalSearchParams } from 'expo-router';

import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';
import { RepeatDrawer, type RepeatDrawerParams } from '@/features/activity-sheet/repeat-drawer';

export default function PickRepeatRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { requiresDay, ...repeat } = readPickParams<RepeatDrawerParams>(params.value);
  return (
    <RepeatDrawer
      repeat={repeat}
      requiresDay={requiresDay}
      onClose={() => router.back()}
      onCommit={(weekdays) => {
        publishPick({ kind: 'repeat', weekdays });
        router.back();
      }}
    />
  );
}
