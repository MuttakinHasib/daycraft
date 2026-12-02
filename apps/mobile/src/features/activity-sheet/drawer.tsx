import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, IconButtonSize } from '@/components/ui';

import type { DrawerHeaderProps, DrawerProps } from './drawer-types';
import { PickerDragArea, PickerFrame, usePickerDismiss } from './picker-frame';

function DrawerScroll({ children }: DrawerProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 16) }}
      className="grow-0"
    >
      {children}
    </ScrollView>
  );
}

export function Drawer({ children }: DrawerProps) {
  return (
    <PickerFrame>
      <DrawerScroll>{children}</DrawerScroll>
    </PickerFrame>
  );
}

export function DrawerHeader({
  title,
  onClose,
  onConfirm,
  confirmLabel = 'Done',
  confirmDisabled = false,
}: DrawerHeaderProps) {
  const dismiss = usePickerDismiss();
  return (
    <PickerDragArea>
      <View className="flex-row items-center gap-2 px-4 pt-3.5 pb-2.5">
        <IconButton
          icon="x"
          size={IconButtonSize.LG}
          accessibilityLabel="Close"
          onPress={() => dismiss(onClose)}
        />
        <View className="min-w-0 flex-1 flex-row items-center justify-center">
          <Text accessibilityRole="header" numberOfLines={1} className="shrink type-activity font-sans-semibold text-ink">
            {title}
          </Text>
        </View>
        {onConfirm ? (
          <IconButton
            icon="check"
            size={IconButtonSize.LG}
            prominent
            disabled={confirmDisabled}
            accessibilityLabel={confirmLabel}
            onPress={() => dismiss(onConfirm)}
          />
        ) : (
          <View className="size-touch" />
        )}
      </View>
    </PickerDragArea>
  );
}
