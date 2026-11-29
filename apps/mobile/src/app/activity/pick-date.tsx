import type { ISODate } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { DateDrawer } from '@/features/activity-sheet/date-drawer';
import { publishPick, readPickParams } from '@/features/activity-sheet/pick-channel';

interface DatePickParams {
  date: ISODate;
  today: ISODate;
}

/** The date picker as a native form sheet over the task sheet. */
export default function PickDateRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { date, today } = readPickParams<DatePickParams>(params.value);
  return (
    <DateDrawer
      date={date}
      today={today}
      onClose={() => router.back()}
      onCommit={(picked) => {
        publishPick({ kind: 'date', date: picked });
        router.back();
      }}
    />
  );
}
