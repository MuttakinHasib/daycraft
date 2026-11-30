import {
  dateSummary,
  formatSchedule,
  repeatInputSummary,
  type ActivityInput,
  type ISODate,
} from '@daycraft/domain';
import { View } from 'react-native';

import { SectionLabel } from '@/components/ui';

import { ValueRow } from './spine-value-row';

interface WhenCardProps {
  draft: Pick<ActivityInput, 'date' | 'start' | 'durationMinutes' | 'repeat' | 'weekdays'>;
  today: ISODate;
  /** Opens the date drawer (ticket 02). */
  onPressDate?: () => void;
  /** Opens the repeat drawer (ticket 04). */
  onPressRepeat?: () => void;
  /** Opens the time drawer (ticket 03). */
  onPressTime?: () => void;
}

/** The WHEN card on the spine: Date, Time and Repeat with the draft's real values. */
export function WhenCard({ draft, today, onPressDate, onPressRepeat, onPressTime }: WhenCardProps) {
  return (
    <View className="gap-2">
      <SectionLabel>When</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card py-1">
        <ValueRow first icon="calendar" label="Date" value={dateSummary(draft.date, today)} onPress={onPressDate} />
        <ValueRow
          icon="clock"
          label="Time"
          value={draft.start === null ? 'Anytime' : formatSchedule(draft.start, draft.durationMinutes)}
          onPress={onPressTime}
        />
        <ValueRow icon="repeat" label="Repeat" value={repeatInputSummary(draft)} onPress={onPressRepeat} />
      </View>
    </View>
  );
}
