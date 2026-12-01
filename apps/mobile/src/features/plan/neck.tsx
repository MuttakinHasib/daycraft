import type { NeckJunction, NeckShape } from '@daycraft/domain';
import { durations } from '@daycraft/design-tokens';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Path } from 'react-native-svg';

import { colorValue } from '@/components/ui';

import { DIMMED_OPACITY } from './timeline-geometry';

const AnimatedPath = Animated.createAnimatedComponent(Path);

interface NeckProps {
  shape: NeckShape;
}

/**
 * The Neck (proposed fluid timeline): a small liquid meniscus where the spine meets each of this capsule's edges,
 * in the capsule's own hue so the seam reads as one liquid. Purely decorative and drawn under the capsule, so it
 * never takes touches and the capsule's edge sits on top.
 */
export function Neck({ shape }: NeckProps) {
  if (!shape.top && !shape.bottom) return null;
  return (
    <View pointerEvents="none" className="absolute inset-0">
      {shape.top && <Junction junction={shape.top} reachesUp />}
      {shape.bottom && <Junction junction={shape.bottom} reachesUp={false} />}
    </View>
  );
}

interface JunctionProps {
  junction: NeckJunction;
  /** True when the spine runs above this edge (a row's top): the neck reaches up instead of down. */
  reachesUp: boolean;
}

/** One junction's meniscus, narrow at the spine and flaring onto the capsule edge. */
function Junction({ junction, reachesUp }: JunctionProps) {
  const reduceMotion = useReducedMotion();
  // The day relayouts in snapped steps while dragging; the junction's shape eases between the steps over the
  // reflow, so a stretch reads as fluid. Its place does not ease: the row's own transition already moves the
  // capsule edge the neck hangs from, and the dragged row travels with the finger.
  const height = useSharedValue(junction.height);
  const mouthWidth = useSharedValue(junction.mouthWidth);
  const baseWidth = useSharedValue(junction.baseWidth);

  useEffect(() => {
    const duration = reduceMotion ? 0 : durations.reflow;
    height.set(withTiming(junction.height, { duration }));
    mouthWidth.set(withTiming(junction.mouthWidth, { duration }));
    baseWidth.set(withTiming(junction.baseWidth, { duration }));
  }, [baseWidth, height, mouthWidth, reduceMotion, junction.baseWidth, junction.height, junction.mouthWidth]);

  const box = useAnimatedStyle(() => ({
    position: 'absolute',
    top: reachesUp ? junction.y - height.get() : junction.y,
    left: junction.x - mouthWidth.get() / 2,
    width: mouthWidth.get(),
    height: height.get(),
    opacity: junction.dimmed ? DIMMED_OPACITY : 1,
  }));
  const path = useAnimatedProps(() => ({
    d: meniscusPath({ baseWidth: baseWidth.get(), height: height.get(), mouthWidth: mouthWidth.get() }, reachesUp),
  }));

  return (
    <Animated.View style={box}>
      <Svg width="100%" height="100%">
        <AnimatedPath animatedProps={path} fill={colorValue(junction.hue)} />
      </Svg>
    </Animated.View>
  );
}

/**
 * The filled path of one junction in its box: the mouth along the capsule edge, the base as wide as the spine at
 * the far edge, curving between them like liquid meeting a boundary.
 */
function meniscusPath(junction: Pick<NeckJunction, 'baseWidth' | 'height' | 'mouthWidth'>, reachesUp: boolean): string {
  const { baseWidth, height, mouthWidth } = junction;
  const center = mouthWidth / 2;
  const halfBase = baseWidth / 2;
  const mouthY = reachesUp ? height : 0;
  const baseY = reachesUp ? 0 : height;
  return (
    `M 0 ${mouthY} ` +
    `L ${mouthWidth} ${mouthY} ` +
    `Q ${center + halfBase} ${mouthY} ${center + halfBase} ${baseY} ` +
    `L ${center - halfBase} ${baseY} ` +
    `Q ${center - halfBase} ${mouthY} 0 ${mouthY} Z`
  );
}
