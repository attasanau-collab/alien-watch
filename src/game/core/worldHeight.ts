import { ZONES, WORLD_RADIUS } from './constants';
import { ZoneId } from './types';

/**
 * Deterministic procedural terrain elevation for NOVA FRONTIER.
 * Shared across visual terrain mesh, Rapier trimesh/height, props, NPCs, enemies, and camera collision.
 */
export function getZoneAt(x: number, z: number): ZoneId {
  const distCity = Math.hypot(x, z);
  if (distCity < 48) return 'nova_city';

  let closest: ZoneId = 'nova_city';
  let minD = Infinity;
  (Object.keys(ZONES) as ZoneId[]).forEach((id) => {
    const [cx, cz] = ZONES[id].center;
    const d = Math.hypot(x - cx, z - cz);
    if (d < minD) {
      minD = d;
      closest = id;
    }
  });
  return closest;
}

export function getTerrainHeight(x: number, z: number): number {
  const r = Math.hypot(x, z);

  // Flat central plaza & roads in Nova City
  if (r < 34) {
    return 0;
  }

  // Smooth ramp out of Nova City
  const cityBlend = Math.min(1, Math.max(0, (r - 34) / 22));

  // Gentle base rolling hills
  let h =
    (Math.sin(x * 0.045) * Math.cos(z * 0.045) * 2.2 +
      Math.sin(x * 0.09 + 1.3) * Math.sin(z * 0.08 - 0.7) * 1.1) *
    cityBlend;

  // Frozen Peak elevation (NW/SW quadrant around [-82, 74])
  const dFrozen = Math.hypot(x - -82, z - 74);
  if (dFrozen < 62) {
    const t = Math.max(0, 1 - dFrozen / 62);
    // Flat arena plateau near peak center for boss battle
    const plateau = dFrozen < 18 ? 1 : Math.pow(t, 1.4);
    h += plateau * 7.5;
  }

  // Volcanic Wasteland ridges (around [86, -54])
  const dVolc = Math.hypot(x - 86, z - -54);
  if (dVolc < 58) {
    const t = Math.max(0, 1 - dVolc / 58);
    // Crater rim around radius 24..36, flatter magma basin inside
    const rim = Math.exp(-Math.pow((dVolc - 30) / 10, 2)) * 5.2;
    h += rim + t * 1.8;
  }

  // Crystal Forest gentle terraces (around [-82, -55])
  const dForest = Math.hypot(x - -82, z - -55);
  if (dForest < 55) {
    const t = Math.max(0, 1 - dForest / 55);
    h += Math.sin(dForest * 0.25) * 0.9 * t + t * 1.6;
  }

  // Alien Ruins stepped sanctuary plateau (around [82, 76])
  const dRuins = Math.hypot(x - 82, z - 76);
  if (dRuins < 56) {
    const t = Math.max(0, 1 - dRuins / 56);
    const step = dRuins < 24 ? 4.2 : t * 4.2;
    h += step;
  }

  // World boundary natural ridge wall
  if (r > WORLD_RADIUS - 22) {
    const edge = Math.min(1, (r - (WORLD_RADIUS - 22)) / 22);
    h += edge * edge * 18;
  }

  // Smooth roads radiating from Nova City to the 4 outer zones
  const roadDirs: [number, number][] = [
    [-82, -55],
    [86, -54],
    [-82, 74],
    [82, 76],
  ];
  for (const [tx, tz] of roadDirs) {
    const len = Math.hypot(tx, tz);
    const ux = tx / len;
    const uz = tz / len;
    const proj = x * ux + z * uz;
    if (proj > 20 && proj < len - 18) {
      const perp = Math.abs(x * -uz + z * ux);
      if (perp < 5.5) {
        const flatten = 1 - perp / 5.5;
        h *= 1 - flatten * 0.55;
      }
    }
  }

  return Number.isFinite(h) ? h : 0;
}

export function getTerrainColor(x: number, z: number): [number, number, number] {
  const r = Math.hypot(x, z);
  const zone = getZoneAt(x, z);

  // Roads radiating from Nova City
  const roadDirs: [number, number][] = [
    [-82, -55],
    [86, -54],
    [-82, 74],
    [82, 76],
  ];
  for (const [tx, tz] of roadDirs) {
    const len = Math.hypot(tx, tz);
    const ux = tx / len;
    const uz = tz / len;
    const proj = x * ux + z * uz;
    if (proj > 12 && proj < len - 14) {
      const perp = Math.abs(x * -uz + z * ux);
      if (perp < 3.6) {
        return [0.13, 0.19, 0.28];
      }
    }
  }

  if (r < 42) {
    // Nova City futuristic asphalt & tech tiles
    const grid = (Math.abs(Math.floor(x / 6)) + Math.abs(Math.floor(z / 6))) % 2;
    return grid === 0 ? [0.1, 0.14, 0.22] : [0.12, 0.17, 0.26];
  }

  switch (zone) {
    case 'crystal_forest':
      return [0.06, 0.22, 0.2];
    case 'volcanic_wasteland': {
      const dVolc = Math.hypot(x - 86, z - -54);
      if (dVolc < 14) return [0.45, 0.12, 0.05];
      return [0.16, 0.09, 0.08];
    }
    case 'frozen_peak':
      return [0.58, 0.74, 0.88];
    case 'alien_ruins':
      return [0.13, 0.1, 0.24];
    default:
      return [0.11, 0.15, 0.22];
  }
}
