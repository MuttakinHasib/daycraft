import { useState } from 'react';
import { useWindowDimensions, type LayoutChangeEvent } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { scaled } from '@/lib/scale';

// The full sheet's share of the tallest height iOS allows.
const FULL_DETENT = 0.94;
// New habit's content at the design size: the route opens at this height, so measuring it moves nothing.
const NEW_HABIT_HEIGHT = 320;

interface ScreenSpace {
  windowHeight: number;
  topInset: number;
}

/** A content height as a share of the tallest height iOS allows. */
function detentFor(contentHeight: number, { windowHeight, topInset }: ScreenSpace): number {
  return Number(Math.min(contentHeight / (windowHeight - topInset), FULL_DETENT).toFixed(3));
}

/** The habit route's detents before its content has been measured. */
export function openingHabitDetents(space: ScreenSpace): number[] {
  return [detentFor(scaled(NEW_HABIT_HEIGHT), space), FULL_DETENT];
}

/**
 * The heights the habit sheet can rest at: its content's own height, which the person can pull up to full. iOS makes
 * it full for the keyboard by itself, in step with the keyboard. It is only full while `forceFull` holds, such as for
 * a picker drawn over it.
 */
export function useHabitSheetDetents(forceFull: boolean) {
  const { height: windowHeight } = useWindowDimensions();
  const { top: topInset } = useSafeAreaInsets();
  const [contentHeight, setContentHeight] = useState(0);
  const space = { windowHeight, topInset };
  const opening = openingHabitDetents(space);
  const fit = contentHeight > 0 ? detentFor(contentHeight, space) : opening[0];
  const full = forceFull || fit === FULL_DETENT;

  return {
    detents: full ? [FULL_DETENT] : [fit ?? FULL_DETENT, FULL_DETENT],
    /** For the view that wraps the sheet's content at its natural height. */
    measureContent: (event: LayoutChangeEvent) => setContentHeight(event.nativeEvent.layout.height),
  };
}
