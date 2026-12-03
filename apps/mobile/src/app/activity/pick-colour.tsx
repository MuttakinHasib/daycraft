import type { ActivityColor, IconName } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { ColourDrawer } from '@/features/sheets/pickers/colour-drawer';
import { publishPick, readPickParams } from '@/features/sheets/pick-channel';

interface ColourPickParams {
  color: ActivityColor;
  icon: IconName;
}

export default function PickColourRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { color, icon } = readPickParams<ColourPickParams>(params.value);
  return (
    <ColourDrawer
      color={color}
      icon={icon}
      onClose={() => router.back()}
      onCommit={(picked) => {
        publishPick({ kind: 'colour', color: picked });
        router.back();
      }}
    />
  );
}
