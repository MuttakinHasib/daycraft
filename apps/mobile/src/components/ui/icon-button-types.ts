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
  /**
   * A solid fill instead of glass, for a button on a card in a glass sheet: glass on glass doesn't show in
   * dark. Ignored with a `menu`.
   */
  solid?: boolean;
  /** `surface` instead of `sunken`, for a button that sits on a sunken track. */
  onSunken?: boolean;
  /** A tap opens this menu instead of calling `onPress`, except on web. iOS 26 morphs the button into it. */
  menu?: IconButtonMenu;
  /**
   * iOS only: a React Native tap target over drawn glass, with no native press effect.
   * For older form sheets, where a native tap can fall through.
   */
  touchOnTop?: boolean;
}
