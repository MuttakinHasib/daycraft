import type { ISODate } from '@daycraft/domain';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chip, ChipTone } from '@/components';
import { MonthPicker } from '@/features/plan/month-picker';
import { scaledSlop } from '@/lib/scale';

import { PickerFrame, usePickerDismiss } from '@/features/sheets/picker-frame';

const CLEAR_SLOP = {
  top: scaledSlop(36, 4),
  bottom: scaledSlop(36, 6),
  left: scaledSlop(36, 4),
  right: scaledSlop(36, 4),
};

interface DateDrawerProps {
  date: ISODate | null;
  today: ISODate;
  onClose: () => void;
  onCommit: (date: ISODate) => void;
  onClear?: () => void;
}

interface ClearDateActionProps {
  onClear: () => void;
}

function ClearDateAction({ onClear }: ClearDateActionProps) {
  const dismiss = usePickerDismiss();
  return (
    <View className="flex-row justify-center pt-1 pb-3">
      <Chip
        tone={ChipTone.TRANSLUCENT}
        hitSlop={CLEAR_SLOP}
        accessibilityLabel="Clear the date"
        onPress={() => dismiss(onClear)}
      >
        Clear
      </Chip>
    </View>
  );
}

function DateDrawerContent({ date, today, onClose, onCommit, onClear }: DateDrawerProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="grow-0"
    >
      <MonthPicker
        elevated
        selected={date}
        today={today}
        onPick={onCommit}
        onClose={onClose}
        onToday={() => onCommit(today)}
      />
      {onClear && <ClearDateAction onClear={onClear} />}
    </ScrollView>
  );
}

export function DateDrawer(props: DateDrawerProps) {
  return (
    <PickerFrame>
      <DateDrawerContent {...props} />
    </PickerFrame>
  );
}
