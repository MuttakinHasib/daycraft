import { hueColors } from '@daycraft/design-tokens';
import {
  Atlas,
  Blur,
  Canvas,
  Circle,
  Group,
  Image,
  LinearGradient,
  Line,
  Paint,
  Path,
  Rect,
  RoundedRect,
  Skia,
  rect,
  useRSXformBuffer,
  useTexture,
} from '@shopify/react-native-skia';
import { PixelRatio, StyleSheet, useWindowDimensions } from 'react-native';
import { useDerivedValue, type SharedValue } from 'react-native-reanimated';

import {
  BLUE_BLOCK,
  GREEN_CHIP,
  MARK_BOUNDS,
  MARK_CENTRE,
  MARK_UNIT,
  MarkPart,
  PEN_BARREL,
  PEN_HOLE,
  PEN_NIB_PATH,
  PEN_SLIT,
  RAY_LINES,
  RAY_WIDTH,
  SPLASH_TIMING,
  SUN_DISC,
  SWEEP_START,
  SWEEP_VECTOR,
  createMarkParticles,
  particlePose,
} from '@/features/splash/mark-particles';

const SUN = '#ffc233';

const PART_COLORS: Record<MarkPart, string> = {
  [MarkPart.PEN]: hueColors.clay,
  [MarkPart.BLUE]: hueColors.sky,
  [MarkPart.GREEN]: hueColors.sage,
  [MarkPart.SUN]: SUN,
};

// Grain spacing and size in points. A grain is a little wider than the spacing, so the mark reads as
// solid grain while it gathers.
const GRAIN_STEP = 2.2;
const GRAIN_SIZE = 2.5;
const DOT_PIXELS = 8;

/** The soft edge of the dissolve, as a share of the sweep across the mark. */
const SWEEP_EDGE = 0.22;
const GLOW_BLUR = 5;
const GLOW_OPACITY = 0.45;

/** Points per pixel for offscreen baking. */
const GLOW_SCALE = MARK_UNIT * PixelRatio.get();
/** The blur's sigma in mark units, as the original declarative glow drew it inside the scaled group. */
const GLOW_SIGMA = GLOW_BLUR * MARK_UNIT;
/** The box the glow texture covers, in mark units: the mark plus two sigma of falloff. */
const GLOW_BOX = {
  x: MARK_BOUNDS.left - GLOW_SIGMA * 2,
  y: MARK_BOUNDS.top - GLOW_SIGMA * 2,
  width: MARK_BOUNDS.right - MARK_BOUNDS.left + GLOW_SIGMA * 4,
  height: MARK_BOUNDS.bottom - MARK_BOUNDS.top + GLOW_SIGMA * 4,
};

const PARTICLES = createMarkParticles(GRAIN_STEP);
const SPRITES = PARTICLES.map(() => rect(0, 0, DOT_PIXELS, DOT_PIXELS));
// Each grain gets its own strength, which is what makes the cloud look grainy.
const COLORS = PARTICLES.map((particle) => {
  const color = Skia.Color(PART_COLORS[particle.part]);
  color[3] = 0.65 + particle.seeds[2] * 0.35;
  return color;
});

/** The solid mark in mark units, with the nib's keyhole cut out of its layer. */
function SolidMark() {
  return (
    <Group layer>
      <RoundedRect
        x={PEN_BARREL.x}
        y={PEN_BARREL.y}
        width={PEN_BARREL.width}
        height={PEN_BARREL.height}
        r={PEN_BARREL.radius}
        color={hueColors.clay}
      />
      <Path path={PEN_NIB_PATH} color={hueColors.clay} />
      <Circle cx={PEN_HOLE.x} cy={PEN_HOLE.y} r={PEN_HOLE.radius} blendMode="clear" />
      <RoundedRect
        x={PEN_SLIT.x}
        y={PEN_SLIT.y}
        width={PEN_SLIT.width}
        height={PEN_SLIT.height}
        r={PEN_SLIT.radius}
        blendMode="clear"
      />
      <RoundedRect
        x={BLUE_BLOCK.x}
        y={BLUE_BLOCK.y}
        width={BLUE_BLOCK.width}
        height={BLUE_BLOCK.height}
        r={BLUE_BLOCK.radius}
        color={hueColors.sky}
      />
      <RoundedRect
        x={GREEN_CHIP.x}
        y={GREEN_CHIP.y}
        width={GREEN_CHIP.width}
        height={GREEN_CHIP.height}
        r={GREEN_CHIP.radius}
        color={hueColors.sage}
      />
      <Circle cx={SUN_DISC.x} cy={SUN_DISC.y} r={SUN_DISC.radius} color={SUN} />
      {RAY_LINES.map((ray) => (
        <Line
          key={ray.x1}
          p1={{ x: ray.x1, y: ray.y1 }}
          p2={{ x: ray.x2, y: ray.y2 }}
          color={SUN}
          style="stroke"
          strokeWidth={RAY_WIDTH}
          strokeCap="round"
        />
      ))}
    </Group>
  );
}

interface SplashMarkCanvasProps {
  /** Milliseconds into the splash animation. */
  clock: SharedValue<number>;
}

/** The mark in the middle of the screen: it gathers from grain, holds solid, then rises away as grain. */
export function SplashMarkCanvas({ clock }: SplashMarkCanvasProps) {
  const { width, height } = useWindowDimensions();
  const centreX = width / 2;
  const centreY = height / 2;

  const dot = useTexture(
    <Circle cx={DOT_PIXELS / 2} cy={DOT_PIXELS / 2} r={DOT_PIXELS / 2} color="white" />,
    { width: DOT_PIXELS, height: DOT_PIXELS },
  );

  // The glow is rendered once to a texture: blurring the live mark re-ran the filter on the GPU every
  // animated frame. It draws through the declarative pipeline, where the blur filter applies.
  const glow = useTexture(
    <Group transform={[{ scale: GLOW_SCALE }, { translateX: -GLOW_BOX.x }, { translateY: -GLOW_BOX.y }]}>
      <Group layer={<Paint><Blur blur={GLOW_SIGMA} /></Paint>}>
        <SolidMark />
      </Group>
    </Group>,
    { width: Math.ceil(GLOW_BOX.width * GLOW_SCALE), height: Math.ceil(GLOW_BOX.height * GLOW_SCALE) },
  );

  const transforms = useRSXformBuffer(PARTICLES.length, (transform, index) => {
    'worklet';
    // One clock read per frame, not one per grain; hidden grains skip the pose math entirely.
    const ms = clock.get();
    const particle = PARTICLES[index];
    if (ms >= SPLASH_TIMING.solidIn + SPLASH_TIMING.solid && ms < particle.release) {
      transform.set(0, 0, 0, 0);
      return;
    }
    const pose = particlePose(particle, ms);
    const scale = (pose.scale * GRAIN_SIZE) / DOT_PIXELS;
    const half = (scale * DOT_PIXELS) / 2;
    transform.set(scale, 0, centreX + pose.x - half, centreY + pose.y - half);
  });

  const solidOpacity = useDerivedValue(() =>
    Math.min(1, Math.max(0, (clock.get() - SPLASH_TIMING.solidIn) / SPLASH_TIMING.solid)),
  );
  // Where the dissolve's soft edge starts; the solid mark is erased behind it as the grains leave.
  const edge = useDerivedValue(
    () => (clock.get() - SPLASH_TIMING.release - SPLASH_TIMING.releaseJitter / 2) / SPLASH_TIMING.releaseSpread - SWEEP_EDGE / 2,
  );
  const sweepFrom = useDerivedValue(() => ({
    x: SWEEP_START.x + SWEEP_VECTOR.x * edge.get(),
    y: SWEEP_START.y + SWEEP_VECTOR.y * edge.get(),
  }));
  const sweepTo = useDerivedValue(() => ({
    x: SWEEP_START.x + SWEEP_VECTOR.x * (edge.get() + SWEEP_EDGE),
    y: SWEEP_START.y + SWEEP_VECTOR.y * (edge.get() + SWEEP_EDGE),
  }));

  return (
    <Canvas style={StyleSheet.absoluteFill}>
      <Group layer={<Paint opacity={solidOpacity} />}>
        <Group
          transform={[
            { translateX: centreX - MARK_CENTRE.x * MARK_UNIT },
            { translateY: centreY - MARK_CENTRE.y * MARK_UNIT },
            { scale: MARK_UNIT },
          ]}
        >
          <Image
            image={glow}
            x={GLOW_BOX.x}
            y={GLOW_BOX.y}
            width={GLOW_BOX.width}
            height={GLOW_BOX.height}
            opacity={GLOW_OPACITY}
          />
          <SolidMark />
          <Rect x={-50} y={-50} width={200} height={200} blendMode="dstIn">
            <LinearGradient start={sweepFrom} end={sweepTo} colors={['transparent', 'black']} />
          </Rect>
        </Group>
      </Group>
      <Atlas image={dot} sprites={SPRITES} transforms={transforms} colors={COLORS} colorBlendMode="modulate" />
    </Canvas>
  );
}
