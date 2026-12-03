import { Text, View } from 'react-native';

import { IconButton, IconButtonSize } from '@/components';
import { cn } from '@/lib/cn';
import type { IconButtonMenu } from '@/components/buttons/icon-button-types';
import { MAX_CHROME_FONT_SCALE, scaled } from '@/lib/scale';

/** The header floats over the sheet's scroll, so the content starts this far down. */
export const SPINE_HEADER_HEIGHT = scaled(76);

export interface SpineHeaderProps {
  /** What is being made or edited, such as "New task" or "Edit task". */
  title: string;
  onClose: () => void;
  /** While there are unsaved changes, × turns into this menu instead of closing. */
  closeMenu?: IconButtonMenu;
  /** The ⋯ menu; left out where there is nothing saved to act on. */
  moreMenu?: IconButtonMenu;
  /** The confirm check's action; left out for headers without one. */
  onConfirm?: () => void;
  /** The check stays disabled until the sheet can commit, such as a blank title. */
  confirmDisabled?: boolean;
  /** What VoiceOver says for the check, such as "Add task" for a new task. */
  confirmLabel: string;
}

/** Floats over the scroll with no bar. The check saves and closes; there is no bottom CTA. */
export function SpineHeader(props: SpineHeaderProps) {
  const { title, onClose, closeMenu, moreMenu, onConfirm, confirmDisabled = false, confirmLabel } = props;
  // Both sides take the same width, room for two buttons when there is a ⋯, so the title stays centred.
  const side = cn({ 'w-touch': !moreMenu, 'w-touch-pair': Boolean(moreMenu) });
  return (
    <View style={{ height: SPINE_HEADER_HEIGHT }} className="flex-row items-center gap-3 px-4">
      <View className={cn('flex-row', side)}>
        <IconButton icon="x" size={IconButtonSize.LG} accessibilityLabel="Close" onPress={onClose} menu={closeMenu} />
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
        className="min-w-0 flex-1 text-center type-heading text-ink"
      >
        {title}
      </Text>
      <View className={cn('flex-row justify-end gap-2', side)}>
        {moreMenu && (
          // The menu opens on tap, so there is nothing for onPress to do.
          <IconButton
            icon="more"
            size={IconButtonSize.LG}
            accessibilityLabel="More"
            onPress={() => {}}
            menu={moreMenu}
          />
        )}
        {onConfirm && (
          <IconButton
            icon="check"
            size={IconButtonSize.LG}
            prominent
            disabled={confirmDisabled}
            accessibilityLabel={confirmLabel}
            onPress={onConfirm}
          />
        )}
      </View>
    </View>
  );
}
