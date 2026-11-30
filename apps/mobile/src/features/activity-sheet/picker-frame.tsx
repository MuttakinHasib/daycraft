import type { ReactNode } from 'react';

export interface PickerFrameProps {
  /** `surface` for the month picker; the task pickers are `elevated`. */
  surface?: boolean;
  children: ReactNode;
}

/** A picker route's panel. On iOS the native form sheet is the panel, so there is nothing to draw. */
export function PickerFrame({ children }: PickerFrameProps) {
  return children;
}
