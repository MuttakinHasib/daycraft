import { DrawnButton } from './drawn-button';
import type { ButtonProps } from './button-types';

/** The sheet CTA. iOS 26+ draws native Liquid Glass (`button.ios.tsx`); elsewhere this drawn one. */
export function Button(props: ButtonProps) {
  return <DrawnButton {...props} />;
}
