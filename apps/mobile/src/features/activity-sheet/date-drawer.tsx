import {
  addMonths,
  dateSummary,
  monthName,
  monthOf,
  type ISODate,
} from '@daycraft/domain';
import { useState } from 'react';
import { Text, View } from 'react-native';

import { Chip, ChipSize, ChipTone, IconButton, IconButtonSize } from '@/components/ui';
import { DayGrid } from '@/features/plan/month-picker';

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
 * "Pick a date": Plan's month grid with ‹ › month navigation and a Today shortcut. The picked date
 * lives in the header chip; nothing touches the sheet until the header check commits.
 */
export function DateDrawer({ date, today, onClose, onCommit }: DateDrawerProps) {
  const [picked, setPicked] = useState(date);
  const [shown, setShown] = useState(() => monthOf(date));
  const goToday = () => {
    setPicked(today);
    setShown(monthOf(today));
  };
  return (
    <Drawer onClose={onClose}>
      <DrawerHeader
        title="Pick a date"
        chip={dateSummary(picked, today)}
        onClose={onClose}
        onConfirm={() => onCommit(picked)}
        confirmLabel="Set date"
      />
      <View className="px-4 pb-2">
        <View className="mb-2 flex-row items-center gap-1">
          <IconButton
            icon="chev-l"
            size={IconButtonSize.SM}
            accessibilityLabel="Previous month"
            onPress={() => setShown((month) => addMonths(month, -1))}
          />
          <Text accessibilityRole="header" className="min-w-0 flex-1 text-center type-body font-sans-semibold text-ink">
            {`${monthName(shown.month)} ${shown.year}`}
          </Text>
          <IconButton
            icon="chev-r"
            size={IconButtonSize.SM}
            accessibilityLabel="Next month"
            onPress={() => setShown((month) => addMonths(month, 1))}
          />
          <Chip size={ChipSize.SM} tone={ChipTone.ACCENT_SOFT} accessibilityLabel="Pick today" onPress={goToday}>
            Today
          </Chip>
        </View>
        <DayGrid shown={shown} selected={picked} today={today} onPick={setPicked} />
      </View>
    </Drawer>
  );
}
