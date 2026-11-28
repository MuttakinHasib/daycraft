import { dateSummary, type ISODate } from '@daycraft/domain';

import { MonthPicker } from '@/features/plan/month-picker';

import { Drawer, DrawerHeader } from './drawer';

interface DateDrawerProps {
  /** The sheet's date, shown picked in its month. */
  date: ISODate;
  today: ISODate;
  onClose: () => void;
  /** Picking a day — or Today — commits it to the sheet and closes the drawer. */
  onCommit: (date: ISODate) => void;
}

/**
 * "Pick a date": Plan's month picker — swipeable months, the month/year wheel behind the title tap, its own
 * Today button — hosted in the drawer unchanged. There is no confirm check: a day tap or Today commits to the
 * sheet and closes the drawer, exactly like the picker on Plan.
 */
export function DateDrawer({ date, today, onClose, onCommit }: DateDrawerProps) {
  return (
    <Drawer onClose={onClose}>
      <DrawerHeader title="Pick a date" chip={dateSummary(date, today)} onClose={onClose} />
      <MonthPicker selected={date} today={today} onPick={onCommit} onToday={() => onCommit(today)} />
    </Drawer>
  );
}
