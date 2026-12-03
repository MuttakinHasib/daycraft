import { ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton, IconButtonSize } from '@/components';

import type { DrawerHeaderProps, DrawerProps } from './drawer-types';
import { PickerFrame, usePickerDismiss } from './picker-frame';

// The last row keeps its own 12 below it, so the home indicator's area takes only what's left.
const SCROLL_BOTTOM_MIN = 16;
const ROW_BOTTOM = 12;

function DrawerScroll({ children }: DrawerProps) {
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      contentContainerStyle={{ paddingBottom: Math.max(insets.bottom - ROW_BOTTOM, SCROLL_BOTTOM_MIN) }}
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
    <View className="flex-row items-center gap-2 px-4 pt-3.5 pb-2.5">
      <IconButton icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={() => dismiss(onClose)} />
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
  );
}
