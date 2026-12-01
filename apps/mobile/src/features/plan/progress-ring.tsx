import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/ui';
import { MAX_CHROME_FONT_SCALE, scaled } from '@/lib/scale';
import { TABULAR } from '@/lib/tabular';
import { useThemeColors } from '@/theme/app-theme';

const HEADER_RING_SIZE = scaled(44);
const HEADER_RING_RADIUS = scaled(19);
export const RING_STROKE = scaled(4);

interface RingArcsProps {
  /** The square the ring is centered in, in points. */
  size: number;
  /** To the middle of the stroke. */
  radius: number;
  percent: number;
  trackColor: string;
  arcColor: string;
  /** `RING_STROKE` unless a small ring needs a thinner one. */
  strokeWidth?: number;
}

/**
 * The drawing every progress ring shares: a full track and a round-capped arc from 12 o'clock, with no arc at 0.
 * It fills its parent's center, under whatever the ring shows inside.
 */
export function RingArcs({ size, radius, percent, trackColor, arcColor, strokeWidth = RING_STROKE }: RingArcsProps) {
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ position: 'absolute' }}>
      <Circle cx={center} cy={center} r={radius} fill="none" stroke={trackColor} strokeWidth={strokeWidth} />
      {percent > 0 && (
        <Circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={arcColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={`${(Math.min(percent, 100) / 100) * circumference} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      )}
    </Svg>
  );
}

interface ProgressRingProps {
  percent: number;
  /** What the percent counts, in words. */
  accessibilityLabel: string;
}

/** The header ring, 44pt at the design size: the percent inside, a check at 100%, only the track at zero. */
export function ProgressRing({ percent, accessibilityLabel }: ProgressRingProps) {
  const colors = useThemeColors();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="size-11 items-center justify-center"
    >
      <RingArcs
        size={HEADER_RING_SIZE}
        radius={HEADER_RING_RADIUS}
        percent={percent}
        trackColor={colors['line-strong']}
        arcColor={colors.accent}
      />
      {percent >= 100 ? (
        <Icon name="check" size={18} strokeWidth={3} colorClassName="text-accent-text" />
      ) : (
        <Text
          maxFontSizeMultiplier={MAX_CHROME_FONT_SCALE}
          style={TABULAR}
          className="type-control font-sans-semibold text-ink"
        >
          {percent}
        </Text>
      )}
    </View>
  );
}
