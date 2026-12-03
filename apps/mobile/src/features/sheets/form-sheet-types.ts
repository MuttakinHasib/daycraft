import type { ReactNode } from 'react';

import type { IconButtonMenu } from '@/components/buttons/icon-button-types';

export interface DiscardMenu {
  title: string;
  action: string;
}

export interface FormSheetProps {
  title: string;
  moreMenu?: IconButtonMenu;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  confirmLabel: string;
  dirty: boolean;
  discardMenu: DiscardMenu;
  leaving: boolean;
  onLeave: () => void;
  children: (onFieldFocus: () => void) => ReactNode;
}
