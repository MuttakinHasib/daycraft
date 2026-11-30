import { Pressable, Text, View } from 'react-native';

import { Icon } from '@/components/ui';

/** The dashed circle with a plus that leads a row which adds something. */
export function DashedAddMark() {
  return (
    <View className="size-7 items-center justify-center rounded-full border-2 border-dashed border-line-strong">
      <Icon name="plus" size={14} colorClassName="text-ink-subtle" />
    </View>
  );
}

interface DashedAddRowProps {
  label: string;
  onPress: () => void;
}

/** The quiet row at the end of a list that adds to it: New goal on the tab, Add milestone on Goal detail. */
export function DashedAddRow({ label, onPress }: DashedAddRowProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className="min-h-touch flex-row items-center gap-2.5 px-3 active:opacity-70"
    >
      <DashedAddMark />
      <Text className="type-body font-sans-medium text-ink-subtle">{label}</Text>
    </Pressable>
  );
}
