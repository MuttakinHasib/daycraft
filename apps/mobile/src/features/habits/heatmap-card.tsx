import { heatmapShades, withOpacity } from '@daycraft/design-tokens';
import { HeatmapCell, HISTORY_WEEKS, weekdayName, type Heatmap, type HeatmapDay } from '@daycraft/domain';
import { useState } from 'react';
import { FlatList, Text, View } from 'react-native';

import { cn } from '@/lib/cn';
import { scaled } from '@/lib/scale';

const CELL_GAP = scaled(3);
// A row is only as tall as a cell, so the weekday labels grow a little with text size and no further.
const MAX_LABEL_SCALE = 1.2;
// Sunday first.
const WEEKDAY_LABELS = [0, 1, 2, 3, 4, 5, 6].map((day) => weekdayName(day).slice(0, 3));

/** How strong the color is in each filled cell. The other cells take none of it. */
const SHARES: Partial<Record<HeatmapCell, number>> = {
  [HeatmapCell.PARTIAL_LOW]: heatmapShades.partialLow,
  [HeatmapCell.PARTIAL_HIGH]: heatmapShades.partialHigh,
  [HeatmapCell.FULL]: heatmapShades.full,
};

interface HeatmapCardProps {
  heatmap: Heatmap;
  /** The 6-digit hex color of a full day, which reads on a card in the current theme. */
  color: string;
  /** A line under the grid. */
  footnote?: string;
}

/** A habit's history, or all habits', on a card. */
export function HeatmapCard({ heatmap, color, footnote }: HeatmapCardProps) {
  return (
    <View className="gap-3 rounded-card bg-card p-4">
      <HeatmapGrid heatmap={heatmap} color={color} />
      {footnote !== undefined && <Text className="type-meta text-ink-muted">{footnote}</Text>}
    </View>
  );
}

type HeatmapGridProps = Pick<HeatmapCardProps, 'heatmap' | 'color'>;

/**
 * Weekdays as rows, Sunday first, and weeks as columns. The latest 16 weeks fill the width, and a swipe reaches
 * the older ones. The cells can't be tapped, and a screen reader hears the whole grid as its one-sentence summary.
 */
function HeatmapGrid({ heatmap, color }: HeatmapGridProps) {
  const [width, setWidth] = useState(0);
  const pitch = width / HISTORY_WEEKS;
  const cell = Math.max(pitch - CELL_GAP, 0);
  const latest = Math.max(heatmap.weeks.length - HISTORY_WEEKS, 0);
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={heatmap.summary} className="flex-row gap-1.5">
      <View style={{ gap: CELL_GAP }}>
        {WEEKDAY_LABELS.map((label) => (
          <View key={label} style={{ height: cell }} className="justify-center">
            <Text maxFontSizeMultiplier={MAX_LABEL_SCALE} className="type-micro text-ink-subtle">
              {label}
            </Text>
          </View>
        ))}
      </View>
      <View className="flex-1" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 && (
          <FlatList
            // A new column starts the list over on the latest week.
            key={heatmap.weeks.length}
            horizontal
            showsHorizontalScrollIndicator={false}
            data={heatmap.weeks}
            keyExtractor={(week) => week[0]?.date ?? ''}
            initialScrollIndex={latest}
            contentOffset={{ x: latest * pitch, y: 0 }}
            getItemLayout={(_, index) => ({ length: pitch, offset: pitch * index, index })}
            initialNumToRender={HISTORY_WEEKS}
            windowSize={5}
            renderItem={({ item }) => <WeekColumn week={item} cell={cell} color={color} />}
            extraData={`${color}|${cell}`}
          />
        )}
      </View>
    </View>
  );
}

interface WeekColumnProps {
  week: HeatmapDay[];
  /** A cell's side, in points. */
  cell: number;
  color: string;
}

function WeekColumn({ week, cell, color }: WeekColumnProps) {
  return (
    // The gap is on the left, so the latest week ends at the card's padding.
    <View style={{ gap: CELL_GAP, paddingLeft: CELL_GAP }}>
      {week.map((day) => {
        const share = SHARES[day.cell];
        // A style that names backgroundColor, even as undefined, replaces the class's color.
        const fill = share === undefined ? null : { backgroundColor: withOpacity(color, share) };
        return (
          <View
            key={day.date}
            style={[{ width: cell, height: cell }, fill]}
            className={cn('rounded-check', {
              'bg-line/40': day.cell === HeatmapCell.EMPTY,
              'bg-line': day.cell === HeatmapCell.MISSED,
              'border border-line-strong': day.cell === HeatmapCell.DAY_OFF,
            })}
          />
        );
      })}
    </View>
  );
}
