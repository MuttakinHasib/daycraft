import type { Button } from '@expo/ui/swift-ui';
import type { ComponentProps } from 'react';

import type { IconButtonProps, MenuIconName } from '@/components/buttons/icon-button-types';

export type SFSymbol = NonNullable<ComponentProps<typeof Button>['systemImage']>;

// The symbols beside menu items. Kept apart: an entry in SF_SYMBOLS would turn every such IconButton native.
/** iOS only. */
export const MENU_SYMBOLS: Record<MenuIconName, SFSymbol> = {
  copy: 'plus.square.on.square',
  trash: 'trash',
};

// The SF Symbol for each icon the native button draws; any other icon keeps the drawn button.
/** iOS only. */
export const SF_SYMBOLS: Partial<Record<IconButtonProps['icon'], SFSymbol>> = {
  x: 'xmark',
  check: 'checkmark',
  'chev-l': 'chevron.left',
  'chev-r': 'chevron.right',
  'chev-d': 'chevron.down',
  more: 'ellipsis',
  edit: 'pencil',
  plus: 'plus',
  minus: 'minus',
};
