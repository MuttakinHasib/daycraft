/** The screen width the design is drawn at. Narrower screens scale down in proportion; wider ones do not scale up. */
export const DESIGN_WIDTH = 390;

/** The smallest scale, reached at about 359 wide. */
export const MIN_SCALE = 0.92;

/** The spacing unit at the design width, in px: Tailwind's `--spacing`, which every size class multiplies. */
export const SPACING_UNIT = 4;

/** The smallest touch target, in px. It never scales: the `*-touch` classes on mobile. */
export const TOUCH_TARGET = 44;

/** Scaling never takes text below this size, in px. */
export const MIN_TEXT_SIZE = 11;

/** How much a screen of this width scales the design: 1 from the design width up. */
export function uiScale(width: number): number {
  return Math.min(1, Math.max(MIN_SCALE, width / DESIGN_WIDTH));
}

/**
 * The widest screen that gets the compact sizes: the iPhone mini and SE widths. The compact page padding and large
 * titles are fixed values that replace the scaled ones, so they are not scaled a second time.
 */
export const COMPACT_MAX_WIDTH = 375;

/** The side inset of screens and sheets, in px: the `*-page` classes on mobile. */
export const pagePadding = { regular: 20, compact: 16 } as const;
