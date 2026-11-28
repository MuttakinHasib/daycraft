import {
  formatMonthDay,
  formatRelativeDate,
  formatSchedule,
  repeatSummary,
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
}

/** One inert WHEN row: the values are real, the drawer behind the chevron arrives with tickets 02–04. */
function WhenRow({ icon, label, value, first = false }: WhenRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}: ${value}`}
      accessibilityState={{ disabled: true }}
      disabled
      className="h-12 flex-row items-center gap-3 pl-4"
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

/** "Today · Nov 17"; further out, where the toast says it went ("Thu, Nov 19"). */
function dateRow(date: ISODate, today: ISODate): string {
  const relative = formatRelativeDate(date, today);
  return relative === 'Today' || relative === 'Tomorrow' || relative === 'Yesterday'
    ? `${relative} · ${formatMonthDay(date)}`
    : relative;
}

interface WhenCardProps {
  draft: Pick<ActivityInput, 'date' | 'start' | 'durationMinutes' | 'repeat'>;
  today: ISODate;
}

/** The WHEN card on the spine: Date, Time and Repeat with the draft's real values. */
export function WhenCard({ draft, today }: WhenCardProps) {
  return (
    <View className="gap-2.5">
      <SectionLabel>When</SectionLabel>
      <View className="overflow-hidden rounded-card bg-card py-1">
        <WhenRow first icon="calendar" label="Date" value={dateRow(draft.date, today)} />
        <WhenRow
          icon="clock"
          label="Time"
          value={draft.start === null ? 'Anytime' : formatSchedule(draft.start, draft.durationMinutes)}
        />
        <WhenRow icon="repeat" label="Repeat" value={repeatSummary(draft.repeat, draft.date)} />
      </View>
    </View>
  );
}
