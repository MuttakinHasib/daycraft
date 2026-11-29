import type { ActivityColor, IconName } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { IconDrawer } from '@/features/activity-sheet/icon-drawer';
import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';

interface IconPickParams {
  color: ActivityColor;
  icon: IconName;
  title: string;
}

/** The icon picker as a native form sheet over the task sheet. */
export default function PickIconRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { color, icon, title } = readPickParams<IconPickParams>(params.value);
  return (
    <IconDrawer
      color={color}
      icon={icon}
      title={title}
      onClose={() => router.back()}
      onCommit={(picked) => {
        publishPick({ kind: 'icon', icon: picked });
        router.back();
      }}
    />
  );
}
