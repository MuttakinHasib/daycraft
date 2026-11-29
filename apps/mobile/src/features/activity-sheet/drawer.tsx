import type { ReactNode } from 'react';
import { ScrollView, Text, View } from 'react-native';

import { IconButton, IconButtonSize } from '@/components/ui';

interface DrawerProps {
  children: ReactNode;
}

/**
 * The body of a picker sheet: a native form sheet supplies the `elevated` background and the swipe
 * to dismiss. Controls inside fill with translucent ink (`bg-ink/8`): `sunken` all but matches `elevated` in dark.
 * The sheet also keeps the home-indicator zone clear below the body, and the body adds its own 8pt, so
 * the last control never sits on the indicator or in the rounded corners. Scrolls when taller than the sheet.
 */
export function Drawer({ children }: DrawerProps) {
  return (
    <ScrollView
      bounces={false}
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="never"
      contentContainerClassName="pb-2"
    >
      {children}
    </ScrollView>
  );
}

interface DrawerHeaderProps {
  /** "Pick a time", "Repeat", "Choose a color". */
  title: string;
  /** The live value beside the centred title: the derived duration, the summary. */
  chip?: string;
  /** Renders the chip as plain text in this color instead of the soft pill — the color drawer's resolved hex. */
  chipColor?: string;
  onClose: () => void;
  /** The accent check: commits the drawer's value back to the sheet and closes the drawer. */
  onConfirm?: () => void;
  /** What the check says to VoiceOver, such as "Set time". */
  confirmLabel?: string;
  confirmDisabled?: boolean;
}

/**
 * The picker's header: × and the centred title with its value chip, and the accent check that commits
 * (the same prominent glass button as the sheet header). Both buttons are 44pt, like the date picker's and the
 * sheet header's; a long chip truncates before the title does. Equal side slots keep the title centred.
 */
export function DrawerHeader({
  title,
  chip,
  chipColor,
  onClose,
  onConfirm,
  confirmLabel,
  confirmDisabled = false,
}: DrawerHeaderProps) {
  return (
    <View className="flex-row items-center gap-2 px-5 pt-5 pb-4">
      <IconButton icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={onClose} />
      <View className="min-w-0 flex-1 flex-row items-center justify-center gap-2">
        <Text accessibilityRole="header" numberOfLines={1} className="shrink-0 type-heading text-ink">
          {title}
        </Text>
        {chip &&
          (chipColor ? (
            <Text numberOfLines={1} style={{ color: chipColor }} className="shrink type-heading">
              {chip}
            </Text>
          ) : (
            <View className="h-8 shrink items-center justify-center rounded-full bg-accent-soft px-3">
              <Text numberOfLines={1} className="type-control text-accent-text">
                {chip}
              </Text>
            </View>
          ))}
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
        <View className="size-11" />
      )}
    </View>
  );
}
