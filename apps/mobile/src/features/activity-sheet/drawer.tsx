import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { IconButton, IconButtonSize } from '@/components/ui';

import { PickerFrame } from './picker-frame';

interface DrawerProps {
  children: ReactNode;
}

/**
 * Fill controls with `bg-ink/8`: `sunken` nearly matches `elevated` in dark.
 * The 8pt bottom padding keeps the last control clear of the rounded corners.
 */
export function Drawer({ children }: DrawerProps) {
  return (
    <PickerFrame>
      <ScrollView
        bounces={false}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="never"
        contentContainerClassName="pb-2"
        // As tall as its content, and no taller: the Android frame would otherwise stretch to its cap.
        className="grow-0"
      >
        {children}
      </ScrollView>
    </PickerFrame>
  );
}

interface DrawerHeaderProps {
  title: string;
  /** A live value beside the centred title: the color drawer's resolved hex. */
  value?: string;
  valueColor?: string;
  onClose: () => void;
  /** The accent check: commits the drawer's value back to the sheet and closes the drawer. */
  onConfirm?: () => void;
  /** What the check says to VoiceOver, such as "Set time". */
  confirmLabel?: string;
  confirmDisabled?: boolean;
}

/** The two 44pt side slots keep the title centred. A long value truncates before the title. */
export function DrawerHeader({
  title,
  value,
  valueColor,
  onClose,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
}: DrawerHeaderProps) {
  return (
    <View className="flex-row items-center gap-2 px-page pt-5 pb-4">
      <IconButton icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={onClose} />
      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2">
        <Text accessibilityRole="header" numberOfLines={1} className="shrink-0 type-heading text-ink">
          {title}
        </Text>
        {value && (
          <Text numberOfLines={1} style={{ color: valueColor }} className="shrink type-heading">
            {value}
          </Text>
        )}
      </View>
      {onConfirm ? (
        <IconButton
          icon="check"
          size={IconButtonSize.LG}
          prominent
          disabled={confirmDisabled}
          accessibilityLabel={confirmLabel ?? 'Done'}
          onPress={onConfirm}
        />
      ) : (
        <View className="size-touch" />
      )}
    </View>
  );
}
