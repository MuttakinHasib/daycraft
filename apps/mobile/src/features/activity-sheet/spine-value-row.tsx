import type { IconName } from '@daycraft/domain';
import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface ValueRowProps {
  icon: IconName;
  label: string;
  value: string;
  /** What VoiceOver says when the label alone does not name the value, such as a goal's "By". */
  accessibilityLabel?: string;
  first?: boolean;
  /** Opens the row's drawer; absent keeps the row inert. */
  onPress?: () => void;
}

/** One row of a card on the spine: an icon, a label, the draft's value and a chevron into its drawer. */
export function ValueRow(props: ValueRowProps) {
  const { icon, label, value, accessibilityLabel = `${label}: ${value}`, first = false, onPress } = props;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={onPress ? undefined : { disabled: true }}
      disabled={!onPress}
      onPress={onPress}
      className={cn('h-12 flex-row items-center gap-3 pl-4', { 'active:bg-sunken': onPress })}
    >
      <Icon name={icon} size={18} colorClassName="text-ink-muted" />
      <View className={cn('h-full flex-1 flex-row items-center gap-2 pr-4', { 'border-t border-line': !first })}>
        <Text className="type-body font-sans-semibold text-ink">{label}</Text>
        <Text
          style={TABULAR}
          numberOfLines={1}
          // A long time range shrinks to fit a narrow phone instead of being cut off.
          adjustsFontSizeToFit
          minimumFontScale={0.8}
          className="min-w-0 flex-1 text-right type-body text-ink-muted"
        >
          {value}
        </Text>
        <Icon name="chev-r" size={16} colorClassName="text-ink-subtle" />
      </View>
    </Pressable>
  );
}
