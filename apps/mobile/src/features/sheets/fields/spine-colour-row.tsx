import { hexFromHsv } from '@daycraft/design-tokens';
import { ActivityHue, isHexColor, type ActivityColor, type ActivityHue as Hue } from '@daycraft/domain';
import { Pressable, View } from 'react-native';
import Animated from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colorValue, SectionLabel } from '@/components';
import { SoftDisc, SoftEdgeItem, useSoftEdgeRow } from '@/components/display/soft-edge';
import { scaled } from '@/lib/scale';

import { ColourSwatch, SWATCH_SLOP } from '@/features/sheets/pickers/colour-swatch';

const NAMED_HUES = Object.values(ActivityHue);

// The wheel is a ring of wedges, one per 10 degrees of hue. Each runs 1.5 wedges wide, so no seam shows.
const WEDGES = 36;
const WHEEL_CENTER = 16;
const WHEEL_RADIUS = 16;

function wedgePath(index: number): string {
  const point = (step: number) => {
    const angle = (step / WEDGES) * 2 * Math.PI;
    return `${WHEEL_CENTER + WHEEL_RADIUS * Math.cos(angle)} ${WHEEL_CENTER + WHEEL_RADIUS * Math.sin(angle)}`;
  };
  return `M${WHEEL_CENTER} ${WHEEL_CENTER} L${point(index)} A${WHEEL_RADIUS} ${WHEEL_RADIUS} 0 0 1 ${point(index + 1.5)} Z`;
}

const WHEEL_WEDGES = Array.from({ length: WEDGES }, (_, index) => ({
  path: wedgePath(index),
  fill: hexFromHsv({ h: (index / WEDGES) * 360, s: 1, v: 1 }),
}));

const SWATCH_SIZE = scaled(32);

// The soft wheel: three of its hues, each pushed toward where it sits on the ring.
const WHEEL_BLOBS = [0, 120, 240].map((hue) => ({
  color: hexFromHsv({ h: hue, s: 1, v: 1 }),
  x: 6 * Math.cos((hue / 180) * Math.PI),
  y: 6 * Math.sin((hue / 180) * Math.PI),
}));

interface ColourRowProps {
  /** The draft's hue; a custom color takes the row's trailing swatch. */
  hue: ActivityColor;
  onSelect: (hue: Hue) => void;
  /** Opens the color drawer, from the wheel or from the custom swatch once one is set. */
  onOpenCustom: () => void;
}

/**
 * The COLOR row on the spine: a color wheel that opens the color drawer, a divider, then the nine named hues.
 * Once a custom color is set, it follows the hues as the selected swatch and still opens the drawer. The row
 * scrolls edge to edge, and whatever passes the page inset on either side turns soft.
 */
export function ColourRow({ hue, onSelect, onOpenCustom }: ColourRowProps) {
  const { edge, scrollProps } = useSoftEdgeRow();
  const item = { edge, size: SWATCH_SIZE };
  const swatch = (color: ActivityColor, onPress: () => void) => (
    <SoftEdgeItem key={color} {...item} soft={<SoftDisc blobs={[{ color: colorValue(color) }]} />}>
      <ColourSwatch color={color} selected={color === hue} onPress={onPress} />
    </SoftEdgeItem>
  );
  return (
    <View className="gap-2">
      <SectionLabel>Color</SectionLabel>
      {/* The vertical padding, taken back by the margin, gives the soft circles room inside the scroll's clip. */}
      <View className="bleed-page -my-3">
        <Animated.ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          {...scrollProps}
          contentContainerClassName="flex-row items-center gap-3 px-page py-3"
        >
          <SoftEdgeItem {...item} soft={<SoftDisc blobs={WHEEL_BLOBS} />}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Custom color"
              hitSlop={SWATCH_SLOP}
              onPress={onOpenCustom}
              className="size-8 overflow-hidden rounded-full"
            >
              <Svg width="100%" height="100%" viewBox="0 0 32 32">
                {WHEEL_WEDGES.map((wedge) => (
                  <Path key={wedge.fill} d={wedge.path} fill={wedge.fill} />
                ))}
              </Svg>
            </Pressable>
          </SoftEdgeItem>
          <SoftEdgeItem {...item}>
            <View className="h-6 w-0.5 rounded-full bg-line-strong" />
          </SoftEdgeItem>
          {NAMED_HUES.map((named) => swatch(named, () => onSelect(named)))}
          {isHexColor(hue) && swatch(hue, onOpenCustom)}
        </Animated.ScrollView>
      </View>
    </View>
  );
}
