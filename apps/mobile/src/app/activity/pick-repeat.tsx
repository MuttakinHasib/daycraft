import type { RepeatInput } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';
import { RepeatDrawer } from '@/features/activity-sheet/repeat-drawer';

/** The repeat picker as a native form sheet over the task sheet. */
export default function PickRepeatRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const repeat = readPickParams<RepeatInput>(params.value);
  return (
    <RepeatDrawer
      repeat={repeat}
      onClose={() => router.back()}
      onCommit={(weekdays) => {
        publishPick({ kind: 'repeat', weekdays });
        router.back();
      }}
    />
  );
}
