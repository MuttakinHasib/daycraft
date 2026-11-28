import {
  dateSummary,
  formatSchedule,
  repeatInputSummary,
  type ActivityInput,
  type IconName,
  type ISODate,
} from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { Icon, SectionLabel } from '@/components/ui';
import { cn } from '@/lib/cn';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface WhenRowProps {
  icon: IconName;
  label: string;
  value: string;
  first?: boolean;
  /** Opens the row's drawer; absent keeps the row inert until its drawer's ticket lands. */
  onPress?: () => void;
}

/** One WHEN row: the values are real; Date, Time and Repeat open their drawers. */
function WhenRow({ icon, label, value, first = false, onPress }: WhenRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityState={onPress ? undefined : { disabled: true }}
      disabled={!onPress}
      onPress={onPress}
      className={cn('h-12 flex-row items-center gap-3 pl-4', { 'active:bg-sunken': onPress })}
    >
      <Icon name={icon} size={18} colorClassName="text-ink-muted" />
      <View className={cn('h-full flex-1 flex-row items-center gap-2 pr-4', { 'border-t border-line': !first })}>
        <Text className="type-body font-sans-semibold text-ink">{label}</Text>
        <Text style={TABULAR} numberOfLines={1} className="min-w-0 flex-1 text-right type-body text-ink-muted">
          {value}
        </Text>
        <Icon name="chev-r" size={16} colorClassName="text-ink-subtle" />
      </View>
    </Pressable>
  );
}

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
    <View className="gap-2.5">
      <SectionLabel>When</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card py-1">
        <WhenRow first icon="calendar" label="Date" value={dateSummary(draft.date, today)} onPress={onPressDate} />
        <WhenRow
          icon="clock"
          label="Time"
          value={draft.start === null ? 'Anytime' : formatSchedule(draft.start, draft.durationMinutes)}
          onPress={onPressTime}
        />
        <WhenRow icon="repeat" label="Repeat" value={repeatInputSummary(draft)} onPress={onPressRepeat} />
      </View>
    </View>
  );
}
