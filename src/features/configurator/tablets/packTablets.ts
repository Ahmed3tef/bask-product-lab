/**
 * Loose, believable tablet fill without physics: tablets are laid in
 * jittered hexagonal layers that follow the container's inner radius, each
 * with a random yaw and a modest tilt, and layers are stacked loosely as
 * poured tablets settle. Deterministic for a given input, so the fill never
 * "jumps" between renders. Pure math: no three.js.
 */

export type TabletPlacement = {
  x: number;
  y: number;
  z: number;
  /** Rotation about the vertical axis. */
  yaw: number;
  /** Tilt angle and the horizontal direction it leans toward. */
  tilt: number;
  tiltDirection: number;
};

export type PackInput = {
  count: number;
  /** Tablet's longest dimension, in container units. */
  span: number;
  /** Tablet thickness, in container units. */
  thickness: number;
  /** Inner radius of the container at height y (0 where it can't hold tablets). */
  radiusAt: (y: number) => number;
  floorY: number;
  /** Highest allowed tablet center. */
  maxY: number;
  seed?: number;
};

function mulberry32(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const MAX_TILT = 0.5; // radians, about 29°

export function packTablets({ count, span, thickness, radiusAt, floorY, maxY, seed = 11 }: PackInput): TabletPlacement[] {
  const random = mulberry32(seed);
  const placements: TabletPlacement[] = [];
  // Neighbours never closer than one span, so tablets don't interpenetrate
  // within a layer. Poured tablets settle loosely, never close-packed: the
  // spacing and pitch are calibrated so 90 × 11 mm tablets reach the
  // shoulder of the reference bottle, as in the photo.
  const spacing = span * 1.12;
  const pitch = thickness * 1.3 + span * 0.24;

  let y = floorY + thickness * 0.6;
  let layer = 0;
  while (placements.length < count && y <= maxY) {
    // Usable radius for tablet centers, checked at the layer's top so tilted
    // tablets clear the shoulder as it narrows.
    const limit = Math.min(radiusAt(y), radiusAt(y + thickness)) - span * 0.52;
    if (limit < span * 0.3) break;

    // Rotate and offset each layer's grid so columns never line up.
    const angle = random() * Math.PI;
    const cos = Math.cos(angle);
    const sin = Math.sin(angle);
    const ox = random() * spacing;
    const oz = random() * spacing;
    const cells: Array<[number, number]> = [];
    const rows = Math.ceil(limit / (spacing * 0.866)) + 1;
    for (let j = -rows; j <= rows; j++) {
      const gz = j * spacing * 0.866 + oz;
      const shift = (j & 1) * spacing * 0.5 + ox;
      for (let i = -rows; i <= rows; i++) {
        const gx = i * spacing + shift;
        const x = gx * cos - gz * sin;
        const z = gx * sin + gz * cos;
        if (x * x + z * z <= limit * limit) cells.push([x, z]);
      }
    }
    // Shuffle so a partial top layer is scattered, not a tidy half-disc.
    for (let i = cells.length - 1; i > 0; i--) {
      const k = Math.floor(random() * (i + 1));
      [cells[i], cells[k]] = [cells[k], cells[i]];
    }

    for (const [cx, cz] of cells) {
      if (placements.length >= count) break;
      const tilt = random() * MAX_TILT;
      const jitter = span * 0.06;
      placements.push({
        x: cx + (random() - 0.5) * jitter,
        // Tilted tablets sit higher; alternate layers nest a little.
        y: y + (span / 2) * Math.sin(tilt) * 0.55 + (random() - 0.5) * thickness * 0.5 + (layer & 1) * thickness * 0.15,
        z: cz + (random() - 0.5) * jitter,
        yaw: random() * Math.PI * 2,
        tilt,
        tiltDirection: random() * Math.PI * 2,
      });
    }
    y += pitch;
    layer++;
  }
  return placements;
}
