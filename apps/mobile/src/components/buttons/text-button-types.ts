import type { IconButtonSize } from './icon-button-types';

export interface TextButtonProps {
  label: string;
  onPress: () => void;
  /** The icon button size to stand as tall as: small by default, large beside a large icon button. */
  size?: IconButtonSize;
}
