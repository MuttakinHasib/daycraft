import { pagePadding } from '@daycraft/design-tokens';
import type { ReactNode } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  type SharedValue,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

// How far an item travels past the row's inset to go from sharp to fully soft.
const RAMP = 24;
const SOFT_OPACITY = 0.8;

// How a disc looks under a wide blur, as alpha along the radius of a box 1.75 times its size.
const BLUR_FALLOFF = [
  { offset: 0, alpha: 1 },
  { offset: 0.29, alpha: 0.93 },
  { offset: 0.39, alpha: 0.82 },
  { offset: 0.5, alpha: 0.62 },
  { offset: 0.57, alpha: 0.45 },
  { offset: 0.68, alpha: 0.25 },
  { offset: 0.79, alpha: 0.1 },
  { offset: 1, alpha: 0 },
] as const;

// The gradients' own units: a 32 disc in a 56 box.
const BOX = 56;
const BOX_SCALE = BOX / 32;

interface SoftBlob {
  color: string;
  /** The blob's centre, from the box's centre. */
  x?: number;
  y?: number;
}

/** A blurred disc drawn as radial gradients, one per blob, so it needs no blur view behind it. */
export function SoftDisc({ blobs }: { blobs: readonly SoftBlob[] }) {
  return (
    <Svg width="100%" height="100%" viewBox={`0 0 ${BOX} ${BOX}`}>
      <Defs>
        {blobs.map((blob) => (
          <RadialGradient key={blob.color} id={`soft-${blob.color}`} cx="50%" cy="50%" r="50%">
            {BLUR_FALLOFF.map((stop) => (
              <Stop key={stop.offset} offset={stop.offset} stopColor={blob.color} stopOpacity={stop.alpha} />
            ))}
          </RadialGradient>
        ))}
      </Defs>
      {blobs.map((blob) => (
        <Circle
          key={blob.color}
          cx={BOX / 2 + (blob.x ?? 0)}
          cy={BOX / 2 + (blob.y ?? 0)}
          // An offset blob shrinks by its offset, so the box never cuts it flat.
          r={BOX / 2 - Math.hypot(blob.x ?? 0, blob.y ?? 0)}
          fill={`url(#soft-${blob.color})`}
        />
      ))}
    </Svg>
  );
}

interface SoftEdge {
  /** How far the row has scrolled. */
  scrollX: SharedValue<number>;
  /** The row's visible width. */
  viewWidth: SharedValue<number>;
}

/** What a row of `SoftEdgeItem`s tracks: `scrollProps` go on its `Animated.ScrollView`, `edge` on each item. */
export function useSoftEdgeRow() {
  const scrollX = useSharedValue(0);
  const viewWidth = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler((event) => {
    scrollX.set(event.contentOffset.x);
  });
  const onLayout = (event: LayoutChangeEvent) => viewWidth.set(event.nativeEvent.layout.width);
  return { edge: { scrollX, viewWidth }, scrollProps: { onScroll, onLayout, scrollEventThrottle: 16 } };
}

interface SoftEdgeItemProps {
  edge: SoftEdge;
  /** The diameter of the item's circle, which sits at its top, centered. */
  size: number;
  /** The blurred stand-in. Without one the item only dims. */
  soft?: ReactNode;
  children: ReactNode;
}

/**
 * An item in a horizontal row that turns soft at either end of it, crossfading to `soft`. Nothing is
 * laid over the row, so its background has no band or edge. Its 44pt box keeps the child's hit slop inside it.
 */
export function SoftEdgeItem({ edge, size, soft, children }: SoftEdgeItemProps) {
  const { scrollX, viewWidth } = edge;
  const box = size * BOX_SCALE;
  const center = useSharedValue(0);
  const softness = useDerivedValue(() => {
    if (viewWidth.get() === 0 || center.get() === 0) return 0;
    const position = center.get() - scrollX.get();
    // The compact inset, the smaller one, so no item at rest against either end counts as past it.
    const inset = pagePadding.compact + size / 2;
    const past = Math.max(inset - position, position - (viewWidth.get() - inset), 0);
    return Math.min(past / RAMP, 1);
  });
  // A boolean crosses into the worklet; the `soft` element itself must not, or Reanimated would try
  // to copy the whole React element (FiberNode and all) to the UI thread on every frame.
  const hasSoft = soft !== undefined;
  const sharpStyle = useAnimatedStyle(() => ({ opacity: hasSoft ? 1 - softness.get() : 1 - softness.get() * 0.6 }));
  const softStyle = useAnimatedStyle(() => ({ opacity: softness.get() * SOFT_OPACITY }));
  return (
    <View
      className="-m-1.5 p-1.5"
      onLayout={(event) => center.set(event.nativeEvent.layout.x + event.nativeEvent.layout.width / 2)}
    >
      <View>
        {soft !== undefined && (
          <Animated.View
            pointerEvents="none"
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            className="absolute inset-x-0 items-center"
            style={[{ top: (size - box) / 2 }, softStyle]}
          >
            <View style={{ width: box, height: box }}>{soft}</View>
          </Animated.View>
        )}
        <Animated.View style={sharpStyle}>{children}</Animated.View>
      </View>
    </View>
  );
}
