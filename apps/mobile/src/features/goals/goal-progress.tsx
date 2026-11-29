import type { ActivityColor } from '@daycraft/domain';
import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { strokeColor } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

const RING_STROKE = 4;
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
  const center = size / 2;
  const radius = (size - RING_STROKE) / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
        <Circle cx={center} cy={center} r={radius} fill="none" stroke={colors.sunken} strokeWidth={RING_STROKE} />
        {percent > 0 && (
          <Circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            stroke={strokeColor(hue)}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={`${(percent / 100) * circumference} ${circumference}`}
            transform={`rotate(-90 ${center} ${center})`}
          />
        )}
      </Svg>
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
  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`${percent} percent complete`}
      className="h-1 overflow-hidden rounded-full bg-sunken"
    >
      <View style={{ width: `${percent}%`, backgroundColor: strokeColor(hue) }} className="h-full rounded-full" />
    </View>
  );
}
