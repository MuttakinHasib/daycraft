import { Text, View } from 'react-native';

import { IconButton, IconButtonSize } from '@/components/ui';
import { cn } from '@/lib/cn';
import type { IconButtonMenu } from '@/components/ui/icon-button-types';

/** The header floats over the sheet's scroll, so the content starts this far down. */
export const SPINE_HEADER_HEIGHT = 76;

interface SpineHeaderProps {
  /** "New task" while creating, "Edit task" once editing lands. */
  title: string;
  onClose: () => void;
  /** While there are unsaved changes, × turns into this menu instead of closing. */
  closeMenu?: IconButtonMenu;
  /** The task's ⋯ menu; left out where there is nothing saved to act on. */
  moreMenu?: IconButtonMenu;
  /** The confirm check's action; left out for headers without one. */
  onConfirm?: () => void;
  /** The check stays disabled until the sheet can commit, such as a blank title. */
  confirmDisabled?: boolean;
  /** What VoiceOver says for the check, such as "Add task" for a new task. */
  confirmLabel: string;
}

/**
 * The sheet header on the v3 spine: × in a glass circle, the centred title, then the ⋯ menu of a saved
 * task and a filled accent glass circle with a white check that saves and closes — there is no bottom
 * CTA. It has no bar of its own: it floats on the content, which fades out beneath it.
 */
export function SpineHeader(props: SpineHeaderProps) {
  const { title, onClose, closeMenu, moreMenu, onConfirm, confirmDisabled = false, confirmLabel } = props;
  // Both sides take the same width, room for two buttons when there is a ⋯, so the title stays centred.
  const side = cn({ 'w-11': !moreMenu, 'w-24': Boolean(moreMenu) });
  return (
    <View style={{ height: SPINE_HEADER_HEIGHT }} className="flex-row items-center gap-3 px-4">
      <View className={cn('flex-row', side)}>
        <IconButton
          icon="x"
          size={IconButtonSize.LG}
          accessibilityLabel="Close"
          onPress={onClose}
          menu={closeMenu}
        />
      </View>
      <Text
        accessibilityRole="header"
        numberOfLines={1}
        className="min-w-0 flex-1 text-center type-heading text-ink"
      >
        {title}
      </Text>
      <View className={cn('flex-row justify-end gap-2', side)}>
        {moreMenu && (
          // The menu opens on tap, so there is nothing for onPress to do.
          <IconButton icon="more" size={IconButtonSize.LG} accessibilityLabel="More" onPress={() => {}} menu={moreMenu} />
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
