import { Pressable, Text, View } from 'react-native';

import { Icon, IconButton, IconButtonSize } from '@/components/ui';

interface SpineHeaderProps {
  /** "New task" while creating, "Edit task" once editing lands. */
  title: string;
  onClose: () => void;
  /** The confirm check's action; left out for headers without one. */
  onConfirm?: () => void;
  /** The check stays disabled until the sheet can commit, such as a blank title. */
  confirmDisabled?: boolean;
}

/**
 * The sheet header on the v3 spine: × in a glass circle, the centred title, and a filled accent
 * circle with a white check that saves and closes — there is no bottom CTA.
 */
export function SpineHeader({ title, onClose, onConfirm, confirmDisabled = false }: SpineHeaderProps) {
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
      <View className="flex-row items-center gap-3">
        <View className="size-9 items-center justify-center">
          <IconButton icon="x" size={IconButtonSize.SM} accessibilityLabel="Close" onPress={onClose} />
        </View>
        <Text
          accessibilityRole="header"
          numberOfLines={1}
          className="min-w-0 flex-1 text-center type-heading text-ink"
        >
          {title}
        </Text>
        {onConfirm && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Save"
            accessibilityState={{ disabled: confirmDisabled }}
            disabled={confirmDisabled}
            hitSlop={4}
            onPress={onConfirm}
            className="size-9 items-center justify-center rounded-full bg-accent active:opacity-85 disabled:opacity-50"
          >
            <Icon name="check" size={18} strokeWidth={2.4} colorClassName="text-on-accent" />
          </Pressable>
        )}
      </View>
    </View>
  );
}
