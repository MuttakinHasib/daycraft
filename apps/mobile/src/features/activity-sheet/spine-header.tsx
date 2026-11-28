import { Pressable, Text, View } from 'react-native';

import { IconButton, IconButtonSize } from '@/components/ui';

interface SpineHeaderProps {
  /** "New task" while creating, "Edit task" once editing lands. */
  title: string;
  onClose: () => void;
}

/** The sheet's chrome on the v3 spine: a grabber and a close button that both close, over the title. */
export function SpineHeader({ title, onClose }: SpineHeaderProps) {
  return (
    <View>
      <View className="items-center pt-3 pb-4">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close"
          hitSlop={12}
          onPress={onClose}
          className="h-1.5 w-9 rounded-full bg-line-strong"
        />
      </View>
      <View className="flex-row items-center justify-between gap-3">
        <Text accessibilityRole="header" className="type-heading text-ink">
          {title}
        </Text>
        <IconButton icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={onClose} />
      </View>
    </View>
  );
}
