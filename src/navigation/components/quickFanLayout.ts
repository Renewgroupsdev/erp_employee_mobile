export interface FanPoint {
  /** Center of the item, in pixels from the left edge of the screen */
  x: number;
  /** Center of the item, in pixels from the TOP of the tab bar (negative = above it) */
  y: number;
}

interface FanOptions {
  count: number;
  /** Screen width */
  width: number;
  /** Diameter of one item circle */
  itemSize: number;
  /** How far above the bar the middle (highest) item sits */
  apexLift?: number;
  /** Widest angle of the curve, in degrees (spread more for more items, up to this) */
  maxSpan?: number;
  /** Space kept free at the left and right screen edges */
  margin?: number;
  /** Largest radius of the curve */
  maxRadius?: number;
}

/** The most items the curve holds (more would crowd it; the dashboard still shows all of them) */
export const MAX_FAN_ITEMS = 6;

/**
 * Where the Quick button sits in the bottom bar: right after the first tab.
 * Bar order: Home, Quick, Attendance, Profile.
 */
export const QUICK_SLOT = 1;

/**
 * Position of a tab in the bar once the Quick button is counted
 * (the tabs after the Quick slot move one place to the right).
 */
export const slotOfRoute = (routeIndex: number, hasQuick: boolean): number =>
  hasQuick && routeIndex >= QUICK_SLOT ? routeIndex + 1 : routeIndex;

const DEGREES_PER_GAP = 36;

/** The curve: items sit at `angles` (radians, 0 = straight up, negative = left, positive = right) */
export interface FanArc {
  width: number;
  radius: number;
  apexLift: number;
  /** Half of the curve's opening angle, in radians */
  half: number;
  /** One angle per item, left to right */
  angles: number[];
}

/**
 * The curve for `count` items: centered on the screen, wider for more items, and with a radius
 * that shrinks on narrow screens so the outer items never leave the screen. Pure maths.
 */
export const computeFanArc = ({
  count,
  width,
  itemSize,
  apexLift = 168,
  maxSpan = 150,
  margin = 10,
  maxRadius = 170,
}: FanOptions): FanArc => {
  if (count <= 1) {
    return { width, radius: maxRadius, apexLift, half: 0, angles: count === 1 ? [0] : [] };
  }

  const span = Math.min(maxSpan, DEGREES_PER_GAP * (count - 1));
  const half = (span / 2) * (Math.PI / 180);
  const fitsScreen = (width / 2 - margin - itemSize / 2) / Math.sin(half);
  const radius = Math.max(60, Math.min(maxRadius, fitsScreen));

  return {
    width,
    radius,
    apexLift,
    half,
    angles: Array.from({ length: count }, (_, i) => -half + (2 * half * i) / (count - 1)),
  };
};

/** The spot on the curve at an angle: the middle is highest, the sides come down */
export const arcPoint = (arc: FanArc, angle: number): FanPoint => ({
  x: arc.width / 2 + arc.radius * Math.sin(angle),
  y: -arc.apexLift + arc.radius * (1 - Math.cos(angle)),
});

/** Where every item rests (left to right) */
export const computeFanLayout = (options: FanOptions): FanPoint[] => {
  const arc = computeFanArc(options);
  return arc.angles.map(angle => arcPoint(arc, angle));
};

/**
 * The path an item travels while the menu opens: it starts at the LEFT end of the curve and
 * moves CLOCKWISE along it (up over the top and down the right side) to its own spot.
 * Returns `steps + 1` offsets from the item's final spot: the first is where it starts,
 * the last is { dx: 0, dy: 0 }. Items that rest further right travel further, so with a stagger
 * they appear one after another in clockwise order.
 */
export const computeSweepOffsets = (
  arc: FanArc,
  finalAngle: number,
  steps = 14,
): { dx: number; dy: number }[] => {
  const end = arcPoint(arc, finalAngle);
  const startAngle = -arc.half;

  return Array.from({ length: steps + 1 }, (_, k) => {
    const angle = startAngle + ((finalAngle - startAngle) * k) / steps;
    const p = arcPoint(arc, angle);
    return { dx: p.x - end.x, dy: p.y - end.y };
  });
};
