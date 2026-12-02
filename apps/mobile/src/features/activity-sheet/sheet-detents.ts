/** The sheet's content and the detents it presents right now. */
export interface DetentInputs {
  /** The measured height of the sheet's content, in points. */
  contentHeight: number;
  /** The screen's height, in points. */
  screenHeight: number;
  /** The detents the sheet presents at the moment of the call; empty before the first measure. */
  current: number[];
}

export interface DetentPlan {
  /** The detents to present, as fractions of the screen height: the fitted height, then full. */
  detents: number[];
  /** True when the content already fills the screen, so there is nothing to expand. */
  fullOnly: boolean;
  /** True when the plan differs from `current` by enough to matter, so the options should change. */
  changed: boolean;
}

// A fitted-detent move smaller than this is noise: a keystroke of note growth must not retarget the
// sheet, while a new subtask row clears it easily.
export const FITTED_STEP = 0.02;

// The fitted detent stops here: longer content scrolls inside the sheet instead, and scrolling it to
// the bottom edge is what expands the sheet to full — there has to be content left to scroll for
// that gesture to exist.
export const FITTED_CAP = 0.75;

// Under this share even the barest sheet would be unusable; the clamp only ever binds for
// pathological measures, never for a real form.
const MIN_FITTED = 0.1;

/** The detents a form sheet should present for its content: fitted to it, expandable to full. */
export function planDetents({ contentHeight, screenHeight, current }: DetentInputs): DetentPlan {
  if (contentHeight <= 0 || screenHeight <= 0) {
    return { detents: current, fullOnly: false, changed: false };
  }
  const fitted = Math.min(Math.max(contentHeight / screenHeight, MIN_FITTED), FITTED_CAP);
  // Content that already fills the screen leaves nothing to expand, so the detents collapse to
  // full-only and the sheet opens at full height.
  const fullOnly = contentHeight >= screenHeight;
  const detents = fullOnly ? [1] : [fitted, 1];
  const changed =
    current.length === 0 ||
    fullOnly !== (current.length === 1 && current[0] === 1) ||
    (!fullOnly && Math.abs(fitted - (current[0] ?? 0)) >= FITTED_STEP);
  return { detents, fullOnly, changed };
}
