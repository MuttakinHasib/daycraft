/**
 * The splash mark as grains: where each one sits in the mark, and where it is at a moment of the
 * animation. Mark units are the 100-unit drawing; screen offsets are points from the screen centre.
 */

export const MarkPart = { PEN: 'pen', BLUE: 'blue', GREEN: 'green', SUN: 'sun' } as const;
export type MarkPart = (typeof MarkPart)[keyof typeof MarkPart];

export interface MarkParticle {
  part: MarkPart;
  /** Resting place in the mark, as points from the screen centre. */
  x: number;
  y: number;
  /** When the dissolve lets this grain go, in ms. */
  release: number;
  /** Five fixed random numbers in [0, 1) that make each grain move its own way. */
  seeds: [number, number, number, number, number];
}

export interface ParticlePose {
  x: number;
  y: number;
  /** 0 hides the grain; 1 is its full size. */
  scale: number;
}

/** Points per mark unit, and the mark-unit point that sits at the screen centre. */
export const MARK_UNIT = (200 * 0.94) / 79.5;
export const MARK_CENTRE = { x: 50, y: 49.3 };

/** The box around everything the mark draws, in mark units. */
export const MARK_BOUNDS = { left: 17.8, top: 10.5, right: 80, bottom: 89 };
const SWEEP = MARK_BOUNDS.right - MARK_BOUNDS.left + (MARK_BOUNDS.bottom - MARK_BOUNDS.top);

/** The dissolve runs from the top right corner to the bottom left one, along this gradient. */
export const SWEEP_START = { x: MARK_BOUNDS.right, y: MARK_BOUNDS.top };
export const SWEEP_VECTOR = { x: -SWEEP / 2, y: SWEEP / 2 };

export const SPLASH_TIMING = {
  /** Grains gather into the mark. */
  gatherStagger: 160,
  gather: 300,
  /** The solid mark fades in over the gathered grains. */
  solidIn: 340,
  solid: 200,
  /** The dissolve crosses the mark, then each grain flies for its own lifetime. */
  release: 1050,
  releaseSpread: 560,
  releaseJitter: 90,
  lifeMin: 450,
  lifeRange: 300,
  /** The overlay fades into the app. */
  out: 2250,
  total: 2600,
} as const;

export const RAY_LINES = [150, 90, 30].map((angle) => {
  const rad = (angle * Math.PI) / 180;
  return {
    x1: 33 + 13 * Math.cos(rad),
    y1: 28 - 13 * Math.sin(rad),
    x2: 33 + 17.5 * Math.cos(rad),
    y2: 28 - 17.5 * Math.sin(rad),
  };
});
export const RAY_WIDTH = 3.5;

export const PEN_BARREL = { x: 54, y: 12, width: 26, height: 52, radius: 13 };
export const PEN_NIB_PATH = 'M54 68H80L71.5 84Q67 91 62.5 84Z';
export const PEN_HOLE = { x: 67, y: 74, radius: 2.6 };
export const PEN_SLIT = { x: 66, y: 74, width: 2, height: 11, radius: 1 };
export const BLUE_BLOCK = { x: 20, y: 64, width: 26, height: 23, radius: 11.5 };
export const GREEN_CHIP = { x: 20, y: 45, width: 26, height: 15, radius: 7.5 };
export const SUN_DISC = { x: 33, y: 28, radius: 10 };

interface Point {
  x: number;
  y: number;
}

interface RoundedRect extends Point {
  width: number;
  height: number;
  radius: number;
}

function inRoundedRect(point: Point, rect: RoundedRect): boolean {
  const dx = Math.max(rect.x + rect.radius - point.x, 0, point.x - (rect.x + rect.width - rect.radius));
  const dy = Math.max(rect.y + rect.radius - point.y, 0, point.y - (rect.y + rect.height - rect.radius));
  const inside =
    point.x >= rect.x && point.x <= rect.x + rect.width && point.y >= rect.y && point.y <= rect.y + rect.height;
  return inside && dx * dx + dy * dy <= rect.radius * rect.radius;
}

/** The nib narrows in a straight line from y 68 to 84, then rounds off to its tip. */
function inNib({ x, y }: Point): boolean {
  if (y < 68 || y > 87.5) return false;
  const half = y <= 84 ? 13 - ((y - 68) / 16) * 8.5 : 4.5 * Math.sqrt((87.5 - y) / 3.5);
  const offCentre = Math.abs(x - PEN_HOLE.x);
  const inHole = Math.hypot(x - PEN_HOLE.x, y - PEN_HOLE.y) <= PEN_HOLE.radius;
  return offCentre <= half && !inHole && !inRoundedRect({ x, y }, PEN_SLIT);
}

function onRay({ x, y }: Point): boolean {
  return RAY_LINES.some((ray) => {
    const vx = ray.x2 - ray.x1;
    const vy = ray.y2 - ray.y1;
    const t = Math.min(1, Math.max(0, ((x - ray.x1) * vx + (y - ray.y1) * vy) / (vx * vx + vy * vy)));
    return Math.hypot(x - ray.x1 - t * vx, y - ray.y1 - t * vy) <= RAY_WIDTH / 2;
  });
}

function partAt(point: Point): MarkPart | null {
  if (inRoundedRect(point, PEN_BARREL) || inNib(point)) return MarkPart.PEN;
  if (inRoundedRect(point, BLUE_BLOCK)) return MarkPart.BLUE;
  if (inRoundedRect(point, GREEN_CHIP)) return MarkPart.GREEN;
  const inSun = Math.hypot(point.x - SUN_DISC.x, point.y - SUN_DISC.y) <= SUN_DISC.radius;
  return inSun || onRay(point) ? MarkPart.SUN : null;
}

/** A repeatable stand-in for Math.random, so every launch draws the same grain. */
function randomFrom(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state * 1664525 + 1013904223) % 4294967296;
    return state / 4294967296;
  };
}

/** Fills the mark with grains on a jittered grid `step` points apart. */
export function createMarkParticles(step: number): MarkParticle[] {
  const random = randomFrom(7);
  const cell = step / MARK_UNIT;
  const particles: MarkParticle[] = [];
  for (let row = MARK_BOUNDS.top; row <= MARK_BOUNDS.bottom; row += cell) {
    for (let column = MARK_BOUNDS.left; column <= MARK_BOUNDS.right; column += cell) {
      const point = { x: column + (random() - 0.5) * cell * 0.7, y: row + (random() - 0.5) * cell * 0.7 };
      const part = partAt(point);
      if (!part) continue;
      const sweep = (MARK_BOUNDS.right - point.x + (point.y - MARK_BOUNDS.top)) / SWEEP;
      particles.push({
        part,
        x: (point.x - MARK_CENTRE.x) * MARK_UNIT,
        y: (point.y - MARK_CENTRE.y) * MARK_UNIT,
        release:
          SPLASH_TIMING.release + sweep * SPLASH_TIMING.releaseSpread + random() * SPLASH_TIMING.releaseJitter,
        seeds: [random(), random(), random(), random(), random()],
      });
    }
  }
  return particles;
}

/** Where a grain is `ms` into the animation: gathering, hidden under the solid mark, or rising away. */
export function particlePose(particle: MarkParticle, ms: number): ParticlePose {
  'worklet';
  const [a, b, c, d, e] = particle.seeds;

  if (ms >= particle.release) {
    const life = SPLASH_TIMING.lifeMin + e * SPLASH_TIMING.lifeRange;
    const u = Math.min(1, (ms - particle.release) / life);
    // The plume leaves slowly, then speeds up the screen and fans out.
    const fan = particle.x * 1.1 + (a - 0.4) * 190;
    const wobble = Math.sin(u * 7 + c * Math.PI * 2) * 9 * u;
    return {
      x: particle.x + fan * u * u + wobble,
      y: particle.y - (50 * u + (150 + b * 240) * u * u),
      scale: (1 - u * u) * (0.65 + d * 0.7 * (1 - u)),
    };
  }

  // Under the solid mark the grains are not drawn.
  if (ms >= SPLASH_TIMING.solidIn + SPLASH_TIMING.solid) return { x: particle.x, y: particle.y, scale: 0 };

  const t = Math.min(1, Math.max(0, (ms - d * SPLASH_TIMING.gatherStagger) / SPLASH_TIMING.gather));
  const away = (1 - t) * (1 - t) * (1 - t);
  const angle = a * Math.PI * 2;
  const distance = 8 + b * 34;
  return {
    x: particle.x + Math.cos(angle) * distance * away,
    y: particle.y + Math.sin(angle) * distance * away,
    scale: t * (0.75 + c * 0.5),
  };
}
