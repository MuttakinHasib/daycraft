import type { ISODate } from '@daycraft/domain';
import { View } from 'react-native';

import { Chip, ChipTone } from '@/components/ui';
import { MonthPicker } from '@/features/plan/month-picker';

import { Drawer } from './drawer';

interface DateDrawerProps {
  /** The sheet's date, shown picked in its month; with none yet, today's month shows. */
  date: ISODate | null;
  today: ISODate;
  onClose: () => void;
  /** Picking a day — or Today — commits it to the sheet and closes the drawer. */
  onCommit: (date: ISODate) => void;
  /** Offers Clear, for a sheet whose date is optional. */
  onClear?: () => void;
}

/**
 * Plan's month picker is the whole sheet; its title row is the header.
 * A day tap or Today commits and closes, so there is no confirm check.
 */
export function DateDrawer({ date, today, onClose, onCommit, onClear }: DateDrawerProps) {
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
      {/* Under the grid, like the time drawer's Anytime: the title row has no room for it beside Today and ×. */}
      {onClear && (
        <View className="flex-row justify-center pt-1 pb-3">
          <Chip tone={ChipTone.TRANSLUCENT} accessibilityLabel="Clear the date" onPress={onClear}>
            Clear
          </Chip>
        </View>
      )}
    </Drawer>
  );
}
