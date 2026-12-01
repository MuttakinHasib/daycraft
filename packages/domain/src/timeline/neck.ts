import type { ActivityColor } from '../activity-hue';
import type { Timing } from './day-limits';
import type { DragPreview, SpineSegment, TimelineRow } from './layout';

// The Neck (proposed fluid timeline): the small liquid junction where the spine meets each capsule's edge. At rest
// it is a calm meniscus; dragging stretches it and releasing settles it (tickets 02 and 03). The geometry is pure:
// this module knows rows, spine segments and points, never views.

/** What the neck is doing: resting at its capsule, stretched by a drag, or settling after release. */
export const NeckPhase = {
  RESTING: 'resting',
  STRETCHING: 'stretching',
  SETTLING: 'settling',
} as const;

export type NeckPhase = (typeof NeckPhase)[keyof typeof NeckPhase];

/** Where the neck meets one capsule edge, in row-local points: y 0 is the row top, the capsule bottom is `capsuleHeight`. */
export interface NeckJunction {
  /** The spine's center x (a row spans the content's width, so row-local x equals absolute x). */
  x: number;
  /** The capsule edge's y within its row. */
  y: number;
  /** The neck's width where it meets the spine: as wide as the spine itself at rest. */
  baseWidth: number;
  /** The neck's width where it flares onto the capsule edge. */
  mouthWidth: number;
  /** How far the neck reaches from the capsule edge toward the spine. */
  height: number;
  /** The touching segment's hue at this end, the same hue as the capsule. */
  hue: ActivityColor;
  /** Inherited from the touching segment: true when both its neighbors are done. */
  dimmed: boolean;
}

/** One row's neck: the junctions where its capsule touches the spine, at most one per edge. */
export interface NeckShape {
  rowId: string;
  phase: NeckPhase;
  /** How far the capsule sits from its rest slot, in points; 0 at rest. A settling shape carries the stretch it was released at, which the rendered settle decays to 0. */
  stretch: number;
  /** A junction where a segment ends at this row's top, or null when none does. */
  top: NeckJunction | null;
  /** A junction where a segment starts at this capsule's bottom, or null when none does. */
  bottom: NeckJunction | null;
}

/** One row just released from a drag: the app reports it for the settle window while its neck reabsorbs. */
export interface NeckSettle {
  /** The released row's activity id. */
  rowId: string;
  /** The stretch the row was released at, in points: what the settle relaxes from toward 0. */
  stretch: number;
}

/** Everything the neck decides from: the day layout's rows and spine, the app's spine geometry, and the drag. */
export interface NeckInput {
  rows: readonly TimelineRow[];
  spine: readonly SpineSegment[];
  /** The spine's center x in row-local points. */
  spineCenterX: number;
  /** The spine's width in points; a resting neck's base is as wide as the spine. */
  spineWidth: number;
  /** The drag in progress, if any: the rows and spine already come laid out with it. */
  preview?: DragPreview | null;
  /** The same day laid out without the preview, so the dragged row's stretch reads against where it rests. */
  restRows?: readonly TimelineRow[];
  /** The row just released, settling back. The app reports it for about half a second after a drag ends, whether the drag placed the capsule or was canceled: the domain never learns which. */
  settle?: NeckSettle | null;
  /** True under Reduce Motion: a release returns to rest with no settle, the resting shape reported immediately. */
  reduceMotion?: boolean;
}

/** The resting neck's mouth, in points: wider than its base, so it flares onto the capsule edge. */
const RESTING_MOUTH_WIDTH = 16;
/** The resting neck's reach from the capsule edge toward the spine, in points: a clear drop, still calm. */
const RESTING_HEIGHT = 10;
/** The stretched neck's narrowest mouth, in points: a long pull thins it to a thread, never thinner. */
const STRETCHED_MOUTH_WIDTH = 3;
/** The pull in points at which a neck is half-thinned: thinning eases in with the pull instead of stepping. */
const HALF_THINNED_PULL = 24;

/** A width a neck narrows across as it is pulled: `from` at rest, easing to `to`. */
interface WidthRange {
  from: number;
  to: number;
}

/** How thinned a neck is at this pull, from 0 at rest toward 1 as the pull grows. */
function thinning(pull: number): number {
  return pull / (pull + HALF_THINNED_PULL);
}

/** The width a neck shows at this pull: its resting width easing toward the range's floor as the pull grows. */
function thinned(pull: number, range: WidthRange): number {
  return range.from + (range.to - range.from) * thinning(pull);
}

/** Segments match rows by position, and the layout's arithmetic can land a hair off, so positions compare loosely. */
const POSITION_EPSILON = 0.5;

/** The segment whose start lies at this content y, if one does. */
function segmentStartingAt(y: number, input: NeckInput): SpineSegment | undefined {
  return input.spine.find((segment) => Math.abs(segment.top - y) < POSITION_EPSILON);
}

/** The segment whose end lies at this content y, if one does. */
function segmentEndingAt(y: number, input: NeckInput): SpineSegment | undefined {
  return input.spine.find((segment) => Math.abs(segment.top + segment.height - y) < POSITION_EPSILON);
}

/** A junction to build: the edge's row-local y, the segment end touching it, and how far the edge is pulled. */
interface JunctionSite {
  y: number;
  segment: SpineSegment;
  /** Which end of the segment touches the edge: its start (below a capsule bottom) or its end (above a row top). */
  at: 'start' | 'end';
  /** How far this capsule edge sits from where it rests, in points; 0 at rest. */
  stretch: number;
}

function junction({ y, segment, at, stretch }: JunctionSite, input: NeckInput): NeckJunction {
  return {
    x: input.spineCenterX,
    y,
    baseWidth: thinned(stretch, { from: input.spineWidth, to: input.spineWidth / 2 }),
    mouthWidth: thinned(stretch, { from: RESTING_MOUTH_WIDTH, to: STRETCHED_MOUTH_WIDTH }),
    height: RESTING_HEIGHT + stretch,
    hue: at === 'start' ? segment.fromHue : segment.toHue,
    dimmed: segment.dimmed,
  };
}

/** How far the dragged capsule's two edges sit from where they rest, in points: a move pulls both, a resize only the bottom. */
function edgeStretch(row: TimelineRow, rest: TimelineRow): { top: number; bottom: number } {
  return {
    top: Math.abs(row.top - rest.top),
    bottom: Math.abs(row.top + row.capsuleHeight - (rest.top + rest.capsuleHeight)),
  };
}

/** The timings a finished drag reports: where the capsule ended and the rest slot it began at. */
export interface ReleasedDrag {
  /** The drag's final timing. */
  preview: Timing;
  /** The timing the drag began from. */
  original: Timing;
}

/**
 * How far the released capsule sat from its rest slot, in points: a move pulls both edges, a resize the bottom,
 * so the larger of the two is the stretch the settle relaxes from. This is the release-time counterpart of
 * `edgeStretch`, the drag-time measurement of the same pull, and the two formulas must stay equal.
 */
export function releasedStretch({ preview, original }: ReleasedDrag, scale: number): number {
  const moved = Math.abs(preview.start - original.start);
  const resized = Math.abs(preview.durationMinutes - original.durationMinutes);
  return Math.max(moved, resized) * scale;
}

/** Every row's neck, in the rows' order: one shape per row, junctions where its capsule touches the spine. */
export function neckShapes(input: NeckInput): NeckShape[] {
  // The previewed row is the dragged one. The layout already puts it where it heads, so its pull is the
  // distance from the row it would rest as, read from the same day laid out without the preview.
  const dragged =
    input.preview == null ? undefined : input.rows.find((row) => row.activity.id === input.preview?.id);
  const rested =
    dragged && input.restRows
      ? input.restRows.find((row) => row.activity.id === dragged.activity.id)
      : undefined;
  const pull = dragged && rested ? edgeStretch(dragged, rested) : null;
  // A released row settles from the stretch it was released at, for the app's settle window. A release at
  // zero stretch has nothing to reabsorb, and under Reduce Motion there is no settle at all: the release
  // reports the resting shape immediately. The domain cannot tell a placed drag from a canceled one, and
  // never needs to: both end in the same descriptor.
  const release = !input.reduceMotion && input.settle && input.settle.stretch > 0 ? input.settle : undefined;

  return input.rows.map((row) => {
    // Junctions hang from the row's own edges, matched to the segments at their places in the day layout.
    const starting = segmentStartingAt(row.top + row.capsuleHeight, input);
    const ending = segmentEndingAt(row.top, input);
    const isDragged = row.activity.id === input.preview?.id;
    const settling = !isDragged && release?.rowId === row.activity.id ? release : undefined;
    const topStretch = pull !== null && isDragged ? pull.top : 0;
    const bottomStretch = pull !== null && isDragged ? pull.bottom : 0;
    const stretch = Math.max(topStretch, bottomStretch);
    // A settling row dragged again before its window ends is stretching once more: the drag wins over the
    // stale release. The settling shape's junctions already sit at rest — the target the rendered spring
    // decays the still-stretched values toward.
    return {
      rowId: row.activity.id,
      phase: stretch > 0 ? NeckPhase.STRETCHING : settling ? NeckPhase.SETTLING : NeckPhase.RESTING,
      stretch: settling ? settling.stretch : stretch,
      top: ending ? junction({ y: 0, segment: ending, at: 'end', stretch: topStretch }, input) : null,
      bottom: starting
        ? junction({ y: row.capsuleHeight, segment: starting, at: 'start', stretch: bottomStretch }, input)
        : null,
    };
  });
}
