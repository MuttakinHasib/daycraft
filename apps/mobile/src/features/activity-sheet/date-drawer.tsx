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
 * Plan's month picker is the whole sheet; its title row is the header.
 * A day tap or Today commits and closes, so there is no confirm check.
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
