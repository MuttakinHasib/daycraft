import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { Icon } from '@/components/ui';
import { useThemeColors } from '@/theme/app-theme';

const TABULAR = { fontVariant: ['tabular-nums' as const] };
const RING_SIZE = 44;
const RING_RADIUS = 19;
const RING_STROKE = 4;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface ProgressRingProps {
  percent: number;
  /** What the percent counts, in words. */
  accessibilityLabel: string;
}

/** The 44pt header ring: the percent inside, a check at 100%, only the track at zero. */
export function ProgressRing({ percent, accessibilityLabel }: ProgressRingProps) {
  const colors = useThemeColors();
  return (
    <View
      accessible
      accessibilityRole="image"
      accessibilityLabel={accessibilityLabel}
      className="size-11 items-center justify-center"
    >
      <Svg
        width={RING_SIZE}
        height={RING_SIZE}
        viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
        style={{ position: 'absolute' }}
      >
        <Circle cx={22} cy={22} r={RING_RADIUS} fill="none" stroke={colors['line-strong']} strokeWidth={RING_STROKE} />
        {percent > 0 && (
          <Circle
            cx={22}
            cy={22}
            r={RING_RADIUS}
            fill="none"
            stroke={colors.accent}
            strokeWidth={RING_STROKE}
            strokeLinecap="round"
            strokeDasharray={`${(Math.min(percent, 100) / 100) * RING_CIRCUMFERENCE} ${RING_CIRCUMFERENCE}`}
            transform="rotate(-90 22 22)"
          />
        )}
      </Svg>
      {percent >= 100 ? (
        <Icon name="check" size={18} strokeWidth={3} colorClassName="text-accent-text" />
      ) : (
        <Text style={TABULAR} className="type-control font-sans-semibold text-ink">
          {percent}
        </Text>
      )}
    </View>
  );
}
