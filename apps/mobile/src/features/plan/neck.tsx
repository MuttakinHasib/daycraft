import { NeckPhase, type NeckJunction, type NeckShape } from '@daycraft/domain';
import { durations, springs } from '@daycraft/design-tokens';
import { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedProps,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSpring,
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
  const settling = shape.phase === NeckPhase.SETTLING;
  return (
    <View pointerEvents="none" className="absolute inset-0">
      {shape.top && <Junction junction={shape.top} reachesUp settling={settling} />}
      {shape.bottom && <Junction junction={shape.bottom} reachesUp={false} settling={settling} />}
    </View>
  );
}

interface JunctionProps {
  junction: NeckJunction;
  /** True when the spine runs above this edge (a row's top): the neck reaches up instead of down. */
  reachesUp: boolean;
  /** True while this row settles a release: the reabsorb plays on the snap spring instead of the reflow ease. */
  settling: boolean;
}

/** One junction's meniscus, narrow at the spine and flaring onto the capsule edge. */
function Junction({ junction, reachesUp, settling }: JunctionProps) {
  const reduceMotion = useReducedMotion();
  // The day relayouts in snapped steps while dragging; the junction's shape eases between the steps over the
  // reflow, so a stretch reads as fluid. A settling junction reabsorbs on the snap spring instead, whose soft
  // landing is the release's wobble. Its place does not ease: the row's own transition already moves the
  // capsule edge the neck hangs from, and the dragged row travels with the finger.
  const height = useSharedValue(junction.height);
  const mouthWidth = useSharedValue(junction.mouthWidth);
  const baseWidth = useSharedValue(junction.baseWidth);

  useEffect(() => {
    // Reduce Motion lands on the new shape with no animation at all — the domain already reports a settling
    // row resting under it, so a settle never reaches the spring.
    const easeTo = (to: number) =>
      settling && !reduceMotion
        ? withSpring(to, springs.snap)
        : withTiming(to, { duration: reduceMotion ? 0 : durations.reflow });
    height.set(easeTo(junction.height));
    mouthWidth.set(easeTo(junction.mouthWidth));
    baseWidth.set(easeTo(junction.baseWidth));
  }, [baseWidth, height, mouthWidth, reduceMotion, settling, junction.baseWidth, junction.height, junction.mouthWidth]);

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
  'worklet';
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
