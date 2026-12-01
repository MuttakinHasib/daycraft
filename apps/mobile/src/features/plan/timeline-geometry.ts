import { SPACING_UNIT } from '@daycraft/design-tokens';

/**
 * The spine's visual constants and the timeline's dim, in one place so the Spine's views and the neck's SVG cannot
 * drift apart — the intro illustration's frozen spine deliberately keeps its own classes. The units here are the
 * classes' own spacing unit, multiplied into points for JavaScript sizes: inside `DesignSize`, which pins
 * `--spacing` to `SPACING_UNIT`, the points are exact at every phone width.
 */

/** The spine's left offset from the timeline's left edge, in points at the design size. */
export const SPINE_LEFT = 18.75 * SPACING_UNIT;
/** The spine's width, in points at the design size. */
export const SPINE_WIDTH = 0.5 * SPACING_UNIT;
/** The spine's center x, where every neck hangs from (row-local x equals absolute x). */
export const SPINE_CENTER_X = SPINE_LEFT + SPINE_WIDTH / 2;

/** How far the timeline dims done work: a dimmed spine segment's and its necks' opacity. */
export const DIMMED_OPACITY = 0.45;
