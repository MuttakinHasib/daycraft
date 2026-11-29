import type { ActivityColor } from '@daycraft/domain';
import { Text, View } from 'react-native';

import { legibleColor } from '@/components/ui';
import { RING_STROKE, RingArcs } from '@/features/plan/progress-ring';
import { useThemeColors } from '@/theme/app-theme';

// WCAG contrast: lines and icons need 3, small text 4.5.
const LINE_CONTRAST = 3;
const TEXT_CONTRAST = 4.5;
const TABULAR = { fontVariant: ['tabular-nums' as const] };

/** The shades of a goal's color for lines and for small text that read on a card in the current theme. */
export function useGoalInks(hue: ActivityColor): { line: string; text: string } {
  const colors = useThemeColors();
  const against = { surface: colors.card, ink: colors.ink };
  return {
    line: legibleColor(hue, { ...against, minimum: LINE_CONTRAST }),
    text: legibleColor(hue, { ...against, minimum: TEXT_CONTRAST }),
  };
}

interface GoalRingProps {
  hue: ActivityColor;
  percent: number;
  /** The ring's diameter in points. */
  size: number;
}

/** A goal's progress as a ring in its color, with the percent inside. */
export function GoalRing({ hue, percent, size }: GoalRingProps) {
  const colors = useThemeColors();
  const { line } = useGoalInks(hue);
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
  const { line } = useGoalInks(hue);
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
