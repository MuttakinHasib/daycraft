import type { ISODate } from '@daycraft/domain';
import { router, useLocalSearchParams } from 'expo-router';

import { DateDrawer } from '@/features/sheets/pickers/date-drawer';
import { publishPick, readPickParams } from '@/features/sheets/pick-channel';

interface DatePickParams {
  date: ISODate | null;
  today: ISODate;
  /** Set by a sheet whose date is optional, so it can go back to having none. */
  clearable?: boolean;
}

export default function PickDateRoute() {
  const params = useLocalSearchParams<{ value?: string }>();
  const { date, today, clearable } = readPickParams<DatePickParams>(params.value);
  return (
    <DateDrawer
      date={date}
      today={today}
      onClose={() => router.back()}
      onCommit={(picked) => {
        publishPick({ kind: 'date', date: picked });
        router.back();
      }}
      onClear={
        clearable
          ? () => {
              publishPick({ kind: 'clear-date' });
              router.back();
            }
          : undefined
      }
    />
  );
}
