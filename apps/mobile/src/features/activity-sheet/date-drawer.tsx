import type { ISODate } from '@daycraft/domain';

import { MonthPicker } from '@/features/plan/month-picker';

import { Drawer } from './drawer';

interface DateDrawerProps {
  /** The sheet's date, shown picked in its month. */
  date: ISODate;
  today: ISODate;
  onClose: () => void;
  /** Picking a day — or Today — commits it to the sheet and closes the drawer. */
  onCommit: (date: ISODate) => void;
}

/**
 * "Pick a date": Plan's month picker, hosted unchanged as the drawer's only content. Its own title row
 * (month and year, Today, ×) is the header, so the drawer adds no grabber or second title. There is no
 * confirm check: a day tap or Today commits to the sheet and closes the drawer, like the picker on Plan.
 */
export function DateDrawer({ date, today, onClose, onCommit }: DateDrawerProps) {
  return (
    <Drawer>
      <MonthPicker
        elevated
        selected={date}
        today={today}
        onPick={onCommit}
        onClose={onClose}
        onToday={() => onCommit(today)}
      />
    </Drawer>
  );
}
