import {
  formatClock,
  formatGutterTime,
  formatHour,
  formatShortDuration,
  neckShapes,
  SpineKind,
  type DayLayout,
  type FreeTimeHint,
  type MinutesOfDay,
  type SpineSegment,
  type Timing,
} from '@daycraft/domain';
import type { ComponentRef, ReactNode, Ref } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';

import { Chip, ChipTone, colorValue, DesignSize, Icon } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

import { DIMMED_OPACITY, SPINE_CENTER_X, SPINE_LEFT, SPINE_WIDTH } from './timeline-geometry';
import { GUTTER_MAX_FONT_SCALE, ROW_TRANSITION, TimelineRow } from './timeline-row';
import type { TimelineDrag } from './use-timeline-drag';

const DASH = 5;
const NOW_LINE_WIDTH = 1.5;

interface TimelineProps {
  layout: DayLayout;
  /** The day laid out without the drag preview: where the dragged row would rest, for its neck's stretch (proposed fluid timeline). */
  restLayout?: DayLayout | null;
  /** Minutes of day for the now line's gutter label. */
  now: MinutesOfDay;
  scrollRef?: Ref<ComponentRef<typeof ScrollView>>;
  /** The activity created a moment ago: its capsule pops in. */
  justCreatedId: string | null;
  drag: TimelineDrag;
  // Each action is left out where the timeline is only for placing (onboarding): its control is hidden.
  onOpen?: (id: string) => void;
  onToggle?: (id: string) => void;
  onCreateAt?: (start: MinutesOfDay) => void;
  onPlanDay?: () => void;
  onAddInGap?: (timing: Timing) => void;
  /** Controls at a row's right edge (onboarding's − / + on the day edges). */
  renderAccessory?: (activityId: string) => ReactNode;
  /** Which rows the drag gestures move; every row when left out (Plan). */
  isDraggable?: (activityId: string) => boolean;
  /** Which rows offer moving and resizing as accessibility actions (onboarding's Place it; proposed for Plan). */
  hasDragActions?: (activityId: string) => boolean;
  /** Called when the timeline's content gets its size. */
  onContentSizeChange?: (width: number, height: number) => void;
}

interface FreeTimeProps {
  hint: FreeTimeHint;
  onAdd?: (timing: Timing) => void;
}

interface NowLineProps {
  y: number;
  now: MinutesOfDay;
}

interface SpineProps {
  segment: SpineSegment;
}

/** One stretch of spine between two capsules: a hue gradient, or dashes for a long gap (timeline guide §5). */
function Spine({ segment }: SpineProps) {
  const colors = useThemeColors();
  const dashes = segment.kind === SpineKind.DASHED ? Math.ceil(segment.height / (DASH * 2)) : 0;
  return (
    <Animated.View
      layout={ROW_TRANSITION}
      pointerEvents="none"
      style={{
        top: segment.top,
        height: segment.height,
        width: SPINE_WIDTH,
        left: SPINE_LEFT,
        opacity: segment.dimmed ? DIMMED_OPACITY : 1,
        backgroundImage:
          segment.kind === SpineKind.GRADIENT
            ? `linear-gradient(to bottom, ${colorValue(segment.fromHue)}, ${colorValue(segment.toHue)})`
            : undefined,
      }}
      className="absolute overflow-hidden"
    >
      {Array.from({ length: dashes }, (_, index) => (
        <View
          key={index}
          style={{ top: index * DASH * 2, height: DASH, backgroundColor: colors['line-strong'] }}
          className="absolute inset-x-0"
        />
      ))}
    </Animated.View>
  );
}

/** Free time of an hour or more: its length, what comes next and an Add task chip (timeline guide §8). */
function FreeTime({ hint, onAdd }: FreeTimeProps) {
  const rest = hint.nowInside ? ` left, then ${hint.next.title}` : ` free before ${hint.next.title}`;
  return (
    <View pointerEvents="box-none" style={{ top: hint.top }} className="absolute right-5 left-28 items-start gap-2">
      <View className="flex-row items-center gap-1.5">
        <Icon name="clock" size={15} colorClassName="text-ink-muted" />
        <Text numberOfLines={2} className="shrink type-body-sm font-sans-medium text-ink-muted">
          <Text className="font-sans-semibold text-accent-text">{formatShortDuration(hint.minutes)}</Text>
          {rest}
        </Text>
      </View>
      {onAdd && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Add a task at ${formatClock(hint.addStart)}`}
          hitSlop={6}
          onPress={() => onAdd({ start: hint.addStart, durationMinutes: hint.addDuration })}
          className="h-8 flex-row items-center gap-1.5 rounded-full bg-sunken pr-3 pl-1.5 active:opacity-85"
        >
          <View className="size-4.5 items-center justify-center rounded-full bg-accent">
            <Icon name="plus" size={12} strokeWidth={2.8} colorClassName="text-on-accent" />
          </View>
          <Text className="type-control text-accent-text">Add task</Text>
        </Pressable>
      )}
    </View>
  );
}

/** Today's current time: a line behind the rows, a dot on the spine and the time in the gutter (timeline guide §7). */
function NowLine({ y, now }: NowLineProps) {
  return (
    <View pointerEvents="none" style={{ top: y }} className="absolute inset-x-0 h-0">
      <Text
        numberOfLines={1}
        maxFontSizeMultiplier={GUTTER_MAX_FONT_SCALE}
        style={{ fontVariant: ['tabular-nums'] }}
        className="absolute -top-2 left-1 w-10 text-right type-micro font-sans-semibold text-accent-text"
      >
        {formatGutterTime(now)}
      </Text>
      <View style={{ height: NOW_LINE_WIDTH }} className="absolute top-0 right-5 left-13 bg-accent opacity-50" />
      <View className="absolute -top-2 left-17 size-4 rounded-full border-3 border-surface bg-accent" />
    </View>
  );
}

function TimelineContent({
  layout,
  restLayout,
  now,
  scrollRef,
  justCreatedId,
  drag,
  onOpen,
  onToggle,
  onCreateAt,
  onPlanDay,
  onAddInGap,
  renderAccessory,
  isDraggable,
  hasDragActions,
  onContentSizeChange,
}: TimelineProps) {
  const empty = layout.rows.length === 0;
  // One neck per row, in the rows' order, hanging each capsule from the spine (proposed fluid timeline).
  // During a drag the neck reads the day without the preview too, so the dragged row's stretch is its
  // distance from where that row would rest; just after a drag ends it reads the release, so the neck
  // settles. Under Reduce Motion the release reports rest itself, with no settle to render.
  const reduceMotion = useReducedMotion();
  const necks = neckShapes({
    rows: layout.rows,
    spine: layout.spine,
    spineCenterX: SPINE_CENTER_X,
    spineWidth: SPINE_WIDTH,
    preview: drag.preview,
    restRows: restLayout?.rows,
    settle: drag.settle,
    reduceMotion,
  });
  return (
    <ScrollView
      ref={scrollRef}
      scrollEnabled={drag.preview === null}
      onContentSizeChange={onContentSizeChange}
      className="flex-1"
      showsVerticalScrollIndicator={false}
    >
      <View style={{ height: layout.contentHeight }}>
        {onCreateAt &&
          layout.slots.map((slot) => (
            <Pressable
              key={slot.start}
              accessibilityRole="button"
              accessibilityLabel={`Add something at ${formatClock(slot.start)}`}
              onPress={() => onCreateAt(slot.start)}
              style={{ top: slot.top, height: slot.height }}
              className="absolute right-3 left-13 rounded-tile active:bg-accent-soft"
            />
          ))}
        {!empty &&
          layout.hours.map((label) => (
            <View key={label.hour} pointerEvents="none" style={{ top: label.y }} className="absolute right-5 left-0">
              <Text
                numberOfLines={1}
                maxFontSizeMultiplier={GUTTER_MAX_FONT_SCALE}
                style={{ fontVariant: ['tabular-nums'] }}
                className="absolute -top-2 left-1 w-10 text-right type-micro text-ink-subtle"
              >
                {formatHour(label.hour)}
              </Text>
              <View className="absolute right-0 left-13 top-0 h-px bg-line" />
            </View>
          ))}
        {layout.spine.map((segment, index) => (
          <Spine key={index} segment={segment} />
        ))}
        {/* An empty day shows no timeline chrome but the slots, so no now line crosses its message. */}
        {!empty && layout.nowY !== null && <NowLine y={layout.nowY} now={now} />}
        {layout.freeTime.map((hint) => (
          <FreeTime key={hint.next.id} hint={hint} onAdd={onAddInGap} />
        ))}
        {layout.rows.map((row, index) => (
          <TimelineRow
            key={row.activity.id}
            row={row}
            // neckShapes returns exactly one shape per row, in layout.rows' order, so this index always resolves.
            neck={necks[index]!}
            isNew={row.activity.id === justCreatedId}
            dragging={drag.preview?.id === row.activity.id}
            drag={drag}
            onOpen={onOpen}
            onToggle={onToggle}
            draggable={isDraggable?.(row.activity.id) ?? true}
            dragActions={hasDragActions?.(row.activity.id) ?? false}
            accessory={renderAccessory?.(row.activity.id)}
          />
        ))}
        {empty && (
          <View className="absolute top-10 right-6 left-28 items-start gap-2.5">
            <Text className="type-heading text-ink">A blank canvas</Text>
            <Text className="type-body-sm text-ink-muted">
              Nothing planned for this day yet. Tap any hour to drop something in, or start from a routine.
            </Text>
            {onPlanDay && (
              <Chip tone={ChipTone.ACCENT} icon="plus" onPress={onPlanDay}>
                Plan this day
              </Chip>
            )}
          </View>
        )}
      </View>
    </ScrollView>
  );
}

/** The Plan timeline: renders `layoutDay`'s output and holds no layout logic of its own. */
export function Timeline(props: TimelineProps) {
  return (
    <DesignSize>
      <TimelineContent {...props} />
    </DesignSize>
  );
}
