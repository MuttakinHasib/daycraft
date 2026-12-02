import type { ReactNode } from 'react';

import type { SpineHeaderProps } from './spine-header';

/** The wording of the menu × turns into while there are unsaved changes. */
export interface DiscardMenu {
  /** The question, such as "Discard your changes?". */
  title: string;
  /** The destructive item, such as "Discard changes". */
  action: string;
}

type SheetHeaderProps = Pick<
  SpineHeaderProps,
  'title' | 'moreMenu' | 'onConfirm' | 'confirmDisabled' | 'confirmLabel'
>;

/**
 * The sheet host contract: what the Activity, Habit and Goal sheets hand whichever host draws them. Two
 * implementations satisfy it, one per platform file of the sheet host.
 */
export interface SheetHostProps extends SheetHeaderProps {
  /** There are unsaved changes, so every way of closing asks first. */
  dirty: boolean;
  discardMenu: DiscardMenu;
  /** True once the caller has saved or deleted, or the person has discarded: the sheet closes without asking. */
  leaving: boolean;
  /** Sets `leaving`: the sheet calls it for a discard, or for a pull-down with nothing to lose. */
  onLeave: () => void;
  /** The sheet's sections. Each of their text fields calls `onFieldFocus` to stay above the keyboard. */
  children: (onFieldFocus: () => void) => ReactNode;
}
