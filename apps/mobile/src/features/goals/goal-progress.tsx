import type { ActivityColor } from '@daycraft/domain';
import { Text, View } from 'react-native';

import { useHueInks } from '@/components/ui';
import { RING_STROKE, RingArcs } from '@/features/plan/progress-ring';
import { useThemeColors } from '@/theme/app-theme';

const TABULAR = { fontVariant: ['tabular-nums' as const] };

interface GoalRingProps {
  hue: ActivityColor;
  percent: number;
  /** The ring's diameter in points. */
  size: number;
}

/** A goal's progress as a ring in its color, with the percent inside. */
export function GoalRing({ hue, percent, size }: GoalRingProps) {
  const colors = useThemeColors();
  const { line } = useHueInks(hue);
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      {/* The stroke's outer edge meets the ring's own edge. */}
      <RingArcs
        size={size}
        radius={(size - RING_STROKE) / 2}
        percent={percent}
        trackColor={colors.sunken}
        arcColor={line}
      />
      <Text style={TABULAR} className="type-control font-sans-semibold text-ink">
        {`${percent}%`}
      </Text>
    </View>
  );
}

interface GoalProgressBarProps {
  hue: ActivityColor;
  percent: number;
}

/** A goal's progress as a thin bar filled in its color. */
export function GoalProgressBar({ hue, percent }: GoalProgressBarProps) {
  const { line } = useHueInks(hue);
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${percent} percent complete`}
      className="h-1 overflow-hidden rounded-full bg-sunken"
    >
      <View style={{ width: `${percent}%`, backgroundColor: line }} className="h-full rounded-full" />
    </View>
  );
}
