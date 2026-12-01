import {
  formatClock,
  formatDuration,
  formatRange,
  movedTiming,
  type NeckSettle,
  PHONE_SCALE,
  resizedTiming,
  snapMinutes,
  SNAP_MINUTES,
  type Activity,
  type DragPreview,
  type Timing,
} from '@daycraft/domain';
import { useRef, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

// Drag to move and drag the grip to resize (timeline guide §10). Moves snap to 5 minutes and stay within the day;
// the preview drives the layout so other rows reflow; release commits, an interrupted gesture changes nothing.

export const DragMode = {
  MOVE: 'move',
  RESIZE: 'resize',
} as const;

// eslint-disable-next-line @typescript-eslint/no-redeclare -- const + same-named type is intentional
export type DragMode = (typeof DragMode)[keyof typeof DragMode];

// A tap right after a drag must not also open the detail sheet.
const SUPPRESS_PRESS_MS = 80;
// An accessibility action moves or resizes by this many minutes (timeline guide §14).
const NUDGE_MINUTES = 15;
// How long a release is reported while its neck settles, matching the snap spring's visual rest (proposed
// fluid timeline): the settle must land under about half a second.
const SETTLE_WINDOW_MS = 500;

interface ActiveDrag {
  id: string;
  mode: DragMode;
  original: Timing;
  preview: Timing;
}

export interface CommittedDrag {
  id: string;
  timing: Timing;
  /** "Moved to 11:15 AM–12:15 PM" or "Now 1 hr 15 min · ends 12:45 PM". */
  message: string;
}

/** One step of a drag without dragging: which activity, moved or resized, and which way. */
export interface DragNudge {
  activity: Activity;
  mode: DragMode;
  direction: 1 | -1;
}

export interface TimelineDrag {
  /** The activity being dragged and its preview timing, for the layout. */
  preview: DragPreview | null;
  /** The row just released and the stretch it ended at, reported while its neck settles (proposed fluid timeline). */
  settle: NeckSettle | null;
  begin: (activity: Activity, mode: DragMode) => void;
  update: (deltaY: number) => void;
  end: (canceled: boolean) => void;
  /** Moves or resizes by 15 minutes as a finished drag would, then says the new time for screen readers. */
  nudge: (nudge: DragNudge) => void;
  /** True for a moment after a drag ends, so the release isn't also a tap. */
  isPressSuppressed: () => boolean;
}

function commitMessage(mode: DragMode, timing: Timing): string {
  if (mode === DragMode.MOVE) return `Moved to ${formatRange(timing.start, timing.durationMinutes)}`;
  return `Now ${formatDuration(timing.durationMinutes)} · ends ${formatClock(timing.start + timing.durationMinutes)}`;
}

/** How far the released capsule sat from its rest slot, in points: a move pulls both edges, a resize the bottom. */
function releasedStretch(drag: ActiveDrag, scale: number): number {
  const moved = Math.abs(drag.preview.start - drag.original.start);
  const resized = Math.abs(drag.preview.durationMinutes - drag.original.durationMinutes);
  return Math.max(moved, resized) * scale;
}

export interface DragOptions {
  /** Minutes a drag snaps to: 5 on Plan, 15 for the day edges in onboarding. */
  step?: number;
  /** Points per minute of the timeline being dragged (onboarding fits the whole day). */
  scale?: number;
}

/** Drag state for the timeline. `onCommit` saves a finished drag. */
export function useTimelineDrag(
  onCommit: (drag: CommittedDrag) => void | Promise<void>,
  { step = SNAP_MINUTES, scale = PHONE_SCALE }: DragOptions = {},
): TimelineDrag {
  const [active, setActive] = useState<ActiveDrag | null>(null);
  // Gesture callbacks read the latest drag synchronously, between renders.
  const activeRef = useRef<ActiveDrag | null>(null);
  const suppressUntil = useRef(0);
  // The release outlives the drag that made it, so its settle is state with a timer to clear it.
  const [settle, setSettle] = useState<NeckSettle | null>(null);
  const settleTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const set = (next: ActiveDrag | null) => {
    activeRef.current = next;
    setActive(next);
  };

  // A release is reported for the settle window and cleared after it; a newer release replaces one still open.
  const startSettle = (released: NeckSettle) => {
    if (settleTimer.current !== null) clearTimeout(settleTimer.current);
    setSettle(released);
    settleTimer.current = setTimeout(() => setSettle(null), SETTLE_WINDOW_MS);
  };

  return {
    preview: active ? { id: active.id, ...active.preview } : null,
    settle,

    begin(activity, mode) {
      if (activity.start === null) return;
      const original = { start: activity.start, durationMinutes: activity.durationMinutes };
      set({ id: activity.id, mode, original, preview: original });
    },

    update(deltaY) {
      const current = activeRef.current;
      if (!current) return;
      const delta = Math.round(snapMinutes(deltaY, scale) / step) * step || 0;
      const preview =
        current.mode === DragMode.MOVE ? movedTiming(current.original, delta) : resizedTiming(current.original, delta);
      if (preview.start === current.preview.start && preview.durationMinutes === current.preview.durationMinutes)
        return;
      set({ ...current, preview });
    },

    end(canceled) {
      const current = activeRef.current;
      set(null);
      suppressUntil.current = Date.now() + SUPPRESS_PRESS_MS;
      // A placed drag and a canceled one settle alike: the neck reabsorbs from wherever the drag ended
      // (proposed fluid timeline). The commit below is the only place the two part ways.
      if (current) startSettle({ rowId: current.id, stretch: releasedStretch(current, scale) });
      if (!current || canceled) return;
      const { original, preview } = current;
      if (preview.start === original.start && preview.durationMinutes === original.durationMinutes) return;
      onCommit({ id: current.id, timing: preview, message: commitMessage(current.mode, preview) });
    },

    nudge({ activity, mode, direction }) {
      if (activity.start === null) return;
      const original = { start: activity.start, durationMinutes: activity.durationMinutes };
      const timing =
        mode === DragMode.MOVE
          ? movedTiming(original, NUDGE_MINUTES * direction)
          : resizedTiming(original, NUDGE_MINUTES * direction);
      // At the day's edge there is nothing left to move or resize to.
      if (timing.start === original.start && timing.durationMinutes === original.durationMinutes) return;
      const message = commitMessage(mode, timing);
      onCommit({ id: activity.id, timing, message });
      // The action has no visible drag to answer it, so the new time is spoken.
      AccessibilityInfo.announceForAccessibility(message);
    },

    isPressSuppressed: () => Date.now() < suppressUntil.current,
  };
}
