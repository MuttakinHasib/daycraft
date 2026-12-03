import { Stack } from 'expo-router';
import { useHeaderHeight } from 'expo-router/react-navigation';
import { ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useThemeColors } from '@/theme/app-theme';

import type { DrawerHeaderProps, DrawerProps } from './drawer-types';

export function Drawer({ children }: DrawerProps) {
  const headerHeight = useHeaderHeight();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      automaticallyAdjustKeyboardInsets
      contentContainerStyle={{
        paddingTop: headerHeight + 4,
        paddingBottom: Math.max(insets.bottom, 16),
      }}
      scrollIndicatorInsets={{ top: headerHeight }}
    >
      {children}
    </ScrollView>
  );
}

export function DrawerHeader({
  title,
  onClose,
  onConfirm,
  confirmLabel = 'Done',
  confirmDisabled = false,
}: DrawerHeaderProps) {
  const colors = useThemeColors();
  return (
    <>
      <Stack.Title>{title}</Stack.Title>
      <Stack.Toolbar placement="left">
        <Stack.Toolbar.Button icon="xmark" accessibilityLabel="Close" onPress={onClose}>
          Close
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
      <Stack.Toolbar placement="right">
        <Stack.Toolbar.Button
          icon="checkmark"
          variant="prominent"
          tintColor={colors.accent}
          separateBackground
          disabled={confirmDisabled}
          hidden={!onConfirm}
          accessibilityLabel={confirmLabel}
          onPress={onConfirm}
        >
          {confirmLabel}
        </Stack.Toolbar.Button>
      </Stack.Toolbar>
    </>
  );
}
