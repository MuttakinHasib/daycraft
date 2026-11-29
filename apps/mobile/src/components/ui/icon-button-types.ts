import type { IconName } from '@daycraft/domain';

export const IconButtonSize = {
  /** 32: dense rows, such as the editor's day arrows. */
  SM: 'sm',
  /** 44: steppers. */
  LG: 'lg',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type IconButtonSize = (typeof IconButtonSize)[keyof typeof IconButtonSize];

export interface IconButtonMenuItem {
  /** Also the item's key, so unique within its menu. */
  label: string;
  /** `copy` or `trash`; each has its symbol in `sf-symbols.ts`. */
  icon: MenuIconName;
  /** `danger`, in its own group below the others. */
  destructive?: boolean;
  disabled?: boolean;
  onPress: () => void;
}

export type MenuIconName = Extract<IconName, 'copy' | 'trash'>;

/** A native menu the button turns into. */
export interface IconButtonMenu {
  /** The menu's heading, such as "Discard this task?" or why an item is disabled. */
  title?: string;
  items: readonly IconButtonMenuItem[];
}

export interface IconButtonProps {
  icon: IconName;
  /** Required: the button has no visible text. */
  accessibilityLabel: string;
  onPress: () => void;
  size?: IconButtonSize;
  /** The confirming action of a header: `accent` glass with an `on-accent` icon. */
  prominent?: boolean;
  /** Dimmed and untappable; a disabled prominent button loses its accent. */
  disabled?: boolean;
  /** `surface` instead of `sunken`, for a button that sits on a sunken track. */
  onSunken?: boolean;
  /** Tapping opens this menu instead of calling `onPress` (iOS and Android; web calls `onPress`). On iOS 26 the button itself morphs into it. */
  menu?: IconButtonMenu;
  /**
   * iOS only: a React Native tap target takes the touch over the drawn glass, so there is no native
   * press effect. For the older form sheets, where a native tap can fall through to what is below.
   */
  touchOnTop?: boolean;
}
