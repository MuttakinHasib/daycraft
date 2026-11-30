import type { IconName } from '@daycraft/domain';
import { Pressable, Text, useWindowDimensions, View } from 'react-native';

import { Icon } from '@/components/ui';
import { cn } from '@/lib/cn';

const TABULAR = { fontVariant: ['tabular-nums' as const] };
// Past the largest standard text size (about 1.35), a label and a value no longer share a line.
const LARGE_TEXT_SCALE = 1.4;

interface ValueRowProps {
  icon: IconName;
  label: string;
  value: string;
  /** What VoiceOver says when the label alone does not name the value, such as a goal's "By". */
  accessibilityLabel?: string;
  first?: boolean;
  /** At accessibility text sizes the value moves under the label and wraps, instead of shrinking beside it. */
  stacksAtLargeText?: boolean;
  /** Opens the row's drawer; absent keeps the row inert. */
  onPress?: () => void;
}

/** One row of a card on the spine: an icon, a label, the draft's value and a chevron into its drawer. */
export function ValueRow(props: ValueRowProps) {
  const { icon, label, value, accessibilityLabel = `${label}: ${value}`, first = false, onPress } = props;
  const { stacksAtLargeText = false } = props;
  const { fontScale } = useWindowDimensions();
  const stacked = stacksAtLargeText && fontScale >= LARGE_TEXT_SCALE;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={onPress ? undefined : { disabled: true }}
      disabled={!onPress}
      onPress={onPress}
      className={cn('flex-row items-center gap-3 pl-4', {
        'h-12': !stacked,
        'min-h-12': stacked,
        'active:bg-sunken': onPress,
      })}
    >
      <Icon name={icon} size={18} colorClassName="text-ink-muted" />
      <View
        className={cn('flex-1 flex-row items-center gap-2 pr-4', {
          'h-full': !stacked,
          'py-3': stacked,
          'border-t border-line': !first,
        })}
      >
        <View className={cn('flex-1 gap-2', { 'flex-row items-center': !stacked })}>
          <Text className="type-body font-sans-semibold text-ink">{label}</Text>
          <Text
            style={TABULAR}
            numberOfLines={stacked ? undefined : 1}
            // A long time range shrinks to fit a narrow phone instead of being cut off.
            adjustsFontSizeToFit={!stacked}
            minimumFontScale={0.8}
            className={cn('type-body text-ink-muted', { 'min-w-0 flex-1 text-right': !stacked })}
          >
            {value}
          </Text>
        </View>
        <Icon name="chev-r" size={16} colorClassName="text-ink-subtle" />
      </View>
    </Pressable>
  );
}
