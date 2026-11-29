/**
 * The widest screen that gets the compact sizes: the iPhone mini and SE widths. Compact tightens the page padding
 * and the large titles only. Touch targets, body text and component sizes are the same on every phone.
 */
export const COMPACT_MAX_WIDTH = 375;

/** The side inset of screens and sheets, in px: the `*-page` classes on mobile. */
export const pagePadding = { regular: 20, compact: 16 } as const;
