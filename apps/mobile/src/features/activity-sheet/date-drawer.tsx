import { dateSummary, type ISODate } from '@daycraft/domain';
import { useState } from 'react';

import { MonthPicker } from '@/features/plan/month-picker';

import { Drawer, DrawerHeader } from './drawer';

interface DateDrawerProps {
  /** The sheet's date: the drawer opens with it picked, in its month. */
  date: ISODate;
  today: ISODate;
  onClose: () => void;
  /** The header check commits the picked date back to the sheet's Date row. */
  onCommit: (date: ISODate) => void;
}

/**
 * "Pick a date": Plan's month picker — swipeable months, the month/year wheel behind the title tap, its own
 * Today button — hosted in the drawer unchanged. The picked date lives in the header chip and nothing touches
 * the sheet until the header check commits. Today remounts the picker so the visible month jumps to today.
 */
export function DateDrawer({ date, today, onClose, onCommit }: DateDrawerProps) {
  const [picked, setPicked] = useState(date);
  const [todayJump, setTodayJump] = useState(0);
  return (
    <Drawer onClose={onClose}>
      <DrawerHeader
        title="Pick a date"
        chip={dateSummary(picked, today)}
        onClose={onClose}
        onConfirm={() => onCommit(picked)}
        confirmLabel="Set date"
      />
      <MonthPicker
        key={todayJump}
        selected={picked}
        today={today}
        onPick={setPicked}
        onToday={() => {
          setPicked(today);
          setTodayJump((jump) => jump + 1);
        }}
      />
    </Drawer>
  );
}
