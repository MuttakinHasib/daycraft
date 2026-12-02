import type { ReactNode } from 'react';

export interface DrawerProps {
  children: ReactNode;
}

export interface DrawerHeaderProps {
  title: string;
  onClose: () => void;
  onConfirm?: () => void;
  confirmLabel?: string;
  confirmDisabled?: boolean;
}
