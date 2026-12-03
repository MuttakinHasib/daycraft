import type { IconName } from '@daycraft/domain';

export const ButtonVariant = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type ButtonVariant = (typeof ButtonVariant)[keyof typeof ButtonVariant];

export const ButtonSize = {
  /** 52 tall: the main action of a sheet or screen. */
  LG: 'lg',
  /** 44 tall: secondary actions and steppers. */
  MD: 'md',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type ButtonSize = (typeof ButtonSize)[keyof typeof ButtonSize];

export interface ButtonProps {
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: IconName;
  disabled?: boolean;
  onPress?: () => void;
  children: string;
}
