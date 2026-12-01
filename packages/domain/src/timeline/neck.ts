import type { ActivityColor } from '../activity-hue';
import type { SpineSegment, TimelineRow } from './layout';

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
  /** How far the capsule sits from its rest slot, in points; 0 at rest. */
  stretch: number;
  /** A junction where a segment ends at this row's top, or null when none does. */
  top: NeckJunction | null;
  /** A junction where a segment starts at this capsule's bottom, or null when none does. */
  bottom: NeckJunction | null;
}

/** Everything the neck decides from: the day layout's rows and spine, and the app's spine geometry. */
export interface NeckInput {
  rows: readonly TimelineRow[];
  spine: readonly SpineSegment[];
  /** The spine's center x in row-local points. */
  spineCenterX: number;
  /** The spine's width in points; a resting neck's base is as wide as the spine. */
  spineWidth: number;
}

/** The resting neck's mouth, in points: wider than its base, so it flares onto the capsule edge. */
const RESTING_MOUTH_WIDTH = 10;
/** The resting neck's reach from the capsule edge toward the spine, in points: a few, small and calm. */
const RESTING_HEIGHT = 5;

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

/** A junction to build: the edge's row-local y, and the segment end touching it. */
interface RestingJunction {
  y: number;
  segment: SpineSegment;
  /** Which end of the segment touches the edge: its start (below a capsule bottom) or its end (above a row top). */
  at: 'start' | 'end';
}

function restingJunction({ y, segment, at }: RestingJunction, input: NeckInput): NeckJunction {
  return {
    x: input.spineCenterX,
    y,
    baseWidth: input.spineWidth,
    mouthWidth: RESTING_MOUTH_WIDTH,
    height: RESTING_HEIGHT,
    hue: at === 'start' ? segment.fromHue : segment.toHue,
    dimmed: segment.dimmed,
  };
}

/** Every row's neck, in the rows' order: one shape per row, junctions where its capsule touches the spine. */
export function neckShapes(input: NeckInput): NeckShape[] {
  return input.rows.map((row) => {
    // Junctions hang from the row's own edges, matched to the segments at their places in the day layout.
    const starting = segmentStartingAt(row.top + row.capsuleHeight, input);
    const ending = segmentEndingAt(row.top, input);
    return {
      rowId: row.activity.id,
      phase: NeckPhase.RESTING,
      stretch: 0,
      top: ending ? restingJunction({ y: 0, segment: ending, at: 'end' }, input) : null,
      bottom: starting ? restingJunction({ y: row.capsuleHeight, segment: starting, at: 'start' }, input) : null,
    };
  });
}
