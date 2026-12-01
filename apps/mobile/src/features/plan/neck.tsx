import type { NeckJunction, NeckShape } from '@daycraft/domain';
import { View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { colorValue } from '@/components/ui';

import { DIMMED_OPACITY } from './timeline-geometry';

interface NeckProps {
  shape: NeckShape;
}

/**
 * The resting Neck (proposed fluid timeline): a small liquid meniscus where the spine meets each of this capsule's
 * edges, in the capsule's own hue so the seam reads as one liquid. Purely decorative and drawn under the capsule,
 * so it never takes touches and the capsule's edge sits on top.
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
  return (
    <Svg
      width={junction.mouthWidth}
      height={junction.height}
      style={{
        position: 'absolute',
        top: reachesUp ? junction.y - junction.height : junction.y,
        left: junction.x - junction.mouthWidth / 2,
        opacity: junction.dimmed ? DIMMED_OPACITY : 1,
      }}
    >
      <Path d={meniscusPath(junction, reachesUp)} fill={colorValue(junction.hue)} />
    </Svg>
  );
}

/**
 * The filled path of one junction in its box: the mouth along the capsule edge, the base as wide as the spine at
 * the far edge, curving between them like liquid meeting a boundary.
 */
function meniscusPath(junction: NeckJunction, reachesUp: boolean): string {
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
