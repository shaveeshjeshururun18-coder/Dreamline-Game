/**
 * Vana Wildlife Sanctuary Island — Dedicated Lively Wildlife Adventure Island
 *
 * Completely separate offshore island in the clear NE ocean (x = 725, z = -155, radius = 108m),
 * well clear of Dinosaur Island (560, 195) and Grand Prix Island (445, -175).
 *
 * Features:
 * - Multi-biome adventure terrain: Golden Cove Beach, Acacia Savanna Plains,
 *   Emerald Watering Lagoon, Eagle's Peak Waterfall Cliff, and Lush Jungle Canopy Ridge.
 * - Walkable structures: Arrival Safari Pier, Rope & Timber Suspension Bridge over the lagoon,
 *   and a climbable Elevated Safari Watchtower (9.2m panoramic lookout deck).
 * - 14 distinct real-world wildlife species (45 lively autonomous creatures) with natural
 *   herd grazing, watering-hole visits, stalking prowls, playful bounds, soaring flight,
 *   and player-proximity adventure reactions + live Safari Species Discovery tracker.
 */

import type { SeasonType, WeatherType } from './types';
import {
  buildSeasonalMigrationSummary,
  resolveWildlifeSeasonalZone,
  type SeasonalMigrationSummary,
} from './seasonalMigration';

export const WILDLIFE_ISLAND_CENTER = { x: 725, z: -155 } as const;
export const WILDLIFE_ISLAND_LAND_RADIUS = 108.0;
export const WILDLIFE_ISLAND_RADIUS = 116.0;

// Welcoming dry arrival plaza at Safari Basecamp (local 0, +74), facing North into the island!
export const WILDLIFE_ISLAND_SPAWN = {
  x: WILDLIFE_ISLAND_CENTER.x,
  z: WILDLIFE_ISLAND_CENTER.z + 74,
  heading: Math.PI, // facing -Z (North toward Lagoon, Watchtower, Savanna & Waterfall)
} as const;

// Emerald Freshwater Watering Lagoon (center of island)
export const WILDLIFE_LAGOON_CENTER = { lx: 4, lz: -6 } as const;
export const WILDLIFE_LAGOON_RX = 25.5;
export const WILDLIFE_LAGOON_RZ = 18.5;
export const WILDLIFE_LAGOON_WATER_Y = 2.05;

// Eagle's Peak Northern Waterfall Cliff
export const WILDLIFE_WATERFALL_PEAK = { lx: 6, lz: -62 } as const;

// Wooden Arrival Safari Pier extending south into the turquoise cove
export const WILDLIFE_PIER_BOUNDS = {
  minLx: -3.4,
  maxLx: 3.4,
  minLz: 96,
  maxLz: 118,
  deckY: 1.15,
} as const;

// Walkable Rope & Timber Suspension Bridge crossing the southern lagoon rim
export const WILDLIFE_BRIDGE_BOUNDS = {
  minLx: -24,
  maxLx: 30,
  centerLz: 16,
  halfWidthZ: 2.3,
  endY: 3.25,
  crownY: 4.15,
} as const;

// Walkable Elevated Safari Watchtower + Climbable Timber Ramp (SE Ridge overlooking Savanna & Lagoon)
export const WILDLIFE_WATCHTOWER = {
  lx: 44,
  lz: 26,
  deckHalfSize: 4.4,
  deckY: 9.2,
  rampStartLz: 42,
  rampEndLz: 30.4,
  rampHalfWidthX: 1.9,
  baseY: 3.55,
} as const;

export type WildlifeIslandLandmarkId = 'camp' | 'lagoon' | 'watchtower' | 'savanna' | 'jungle';

export interface WildlifeIslandLandmark {
  readonly id: WildlifeIslandLandmarkId;
  readonly name: string;
  readonly shortName: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
}

export const WILDLIFE_ISLAND_LANDMARKS: readonly WildlifeIslandLandmark[] = [
  {
    id: 'camp',
    name: 'Safari Basecamp & Pier',
    shortName: 'Camp',
    x: WILDLIFE_ISLAND_SPAWN.x,
    z: WILDLIFE_ISLAND_SPAWN.z,
    heading: Math.PI,
  },
  {
    id: 'lagoon',
    name: 'Emerald Watering Lagoon',
    shortName: 'Lagoon',
    x: WILDLIFE_ISLAND_CENTER.x + 2,
    z: WILDLIFE_ISLAND_CENTER.z + 16,
    heading: Math.PI,
  },
  {
    id: 'watchtower',
    name: 'Canopy Safari Watchtower',
    shortName: 'Watchtower',
    x: WILDLIFE_ISLAND_CENTER.x + WILDLIFE_WATCHTOWER.lx,
    z: WILDLIFE_ISLAND_CENTER.z + WILDLIFE_WATCHTOWER.lz,
    heading: -2.25,
  },
  {
    id: 'savanna',
    name: 'Acacia Savanna Plains',
    shortName: 'Savanna',
    x: WILDLIFE_ISLAND_CENTER.x - 52,
    z: WILDLIFE_ISLAND_CENTER.z + 12,
    heading: -2.6,
  },
  {
    id: 'jungle',
    name: 'Emerald Jungle Trail',
    shortName: 'Jungle',
    x: WILDLIFE_ISLAND_CENTER.x + 56,
    z: WILDLIFE_ISLAND_CENTER.z - 22,
    heading: -1.1,
  },
] as const;

export type WildlifeIslandSpeciesId =
  | 'savanna_elephant'
  | 'giraffe'
  | 'zebra'
  | 'african_lion'
  | 'white_rhino'
  | 'bengal_tiger'
  | 'black_panther'
  | 'silverback_gorilla'
  | 'spotted_deer'
  | 'timber_wolf'
  | 'grizzly_bear'
  | 'nile_crocodile'
  | 'pink_flamingo'
  | 'golden_eagle';

export type WildlifeBehaviorState =
  | 'grazing'
  | 'roaming'
  | 'drinking'
  | 'prowling'
  | 'sprinting'
  | 'playful'
  | 'sunning'
  | 'soaring'
  | 'migrating'
  | 'alert';

export interface WildlifeIslandSpeciesSpec {
  readonly id: WildlifeIslandSpeciesId;
  readonly name: string;
  readonly habitat: 'Savanna Plains' | 'Emerald Lagoon' | 'Jungle Canopy' | 'Highland Sky';
  readonly primaryHex: number;
  readonly secondaryHex: number;
  readonly accentHex: number;
  readonly baseSpeed: number;
  readonly scale: number;
  readonly isAquatic?: boolean;
  readonly isAirborne?: boolean;
  readonly isShy?: boolean;
  readonly greetingAction: string;
}

export const WILDLIFE_ISLAND_SPECIES: readonly WildlifeIslandSpeciesSpec[] = [
  {
    id: 'savanna_elephant',
    name: 'Savanna Elephant',
    habitat: 'Savanna Plains',
    primaryHex: 0x7b7874,
    secondaryHex: 0x625f5b,
    accentHex: 0xf4ecd8,
    baseSpeed: 2.3,
    scale: 1.38,
    greetingAction: 'trumpets & raises trunk',
  },
  {
    id: 'giraffe',
    name: 'Reticulated Giraffe',
    habitat: 'Savanna Plains',
    primaryHex: 0xe2b45d,
    secondaryHex: 0x7b451c,
    accentHex: 0xf7ebd2,
    baseSpeed: 2.8,
    scale: 1.25,
    greetingAction: 'browses high acacia canopy',
  },
  {
    id: 'zebra',
    name: 'Plains Zebra',
    habitat: 'Savanna Plains',
    primaryHex: 0xf4f4f0,
    secondaryHex: 0x1c1c1e,
    accentHex: 0x3b3532,
    baseSpeed: 4.9,
    scale: 1.05,
    isShy: true,
    greetingAction: 'gallops playfully across savanna',
  },
  {
    id: 'african_lion',
    name: 'African Lion',
    habitat: 'Savanna Plains',
    primaryHex: 0xcf9b4c,
    secondaryHex: 0x5c3614,
    accentHex: 0xf2dfc0,
    baseSpeed: 3.9,
    scale: 1.12,
    greetingAction: 'roars proudly from the sunlit grass',
  },
  {
    id: 'white_rhino',
    name: 'Great White Rhino',
    habitat: 'Savanna Plains',
    primaryHex: 0x6f6c68,
    secondaryHex: 0x54524f,
    accentHex: 0xd9cfb8,
    baseSpeed: 2.9,
    scale: 1.22,
    greetingAction: 'snorts & stomps dust',
  },
  {
    id: 'bengal_tiger',
    name: 'Royal Bengal Tiger',
    habitat: 'Jungle Canopy',
    primaryHex: 0xd97728,
    secondaryHex: 0x1b140d,
    accentHex: 0xf8efe2,
    baseSpeed: 4.4,
    scale: 1.1,
    greetingAction: 'prowls through mossy ferns',
  },
  {
    id: 'black_panther',
    name: 'Jungle Black Panther',
    habitat: 'Jungle Canopy',
    primaryHex: 0x1f2229,
    secondaryHex: 0x111318,
    accentHex: 0x9ef01a,
    baseSpeed: 5.2,
    scale: 1.0,
    greetingAction: 'stalks silently with glowing green eyes',
  },
  {
    id: 'silverback_gorilla',
    name: 'Silverback Gorilla',
    habitat: 'Jungle Canopy',
    primaryHex: 0x26282e,
    secondaryHex: 0x9fa6b2,
    accentHex: 0x423a35,
    baseSpeed: 2.7,
    scale: 1.15,
    greetingAction: 'beats chest on mossy boulders',
  },
  {
    id: 'spotted_deer',
    name: 'Spotted Axis Deer',
    habitat: 'Jungle Canopy',
    primaryHex: 0xb67238,
    secondaryHex: 0xf6ebd6,
    accentHex: 0x58361c,
    baseSpeed: 5.4,
    scale: 0.96,
    isShy: true,
    greetingAction: 'leaps gracefully through sunlit glades',
  },
  {
    id: 'timber_wolf',
    name: 'Wilderness Timber Wolf',
    habitat: 'Jungle Canopy',
    primaryHex: 0x6c737c,
    secondaryHex: 0xd4d8de,
    accentHex: 0x2c3036,
    baseSpeed: 4.8,
    scale: 0.95,
    greetingAction: 'trots alertly with the pack',
  },
  {
    id: 'grizzly_bear',
    name: 'Highland Forest Bear',
    habitat: 'Jungle Canopy',
    primaryHex: 0x5a3a22,
    secondaryHex: 0x3f2715,
    accentHex: 0x9a7554,
    baseSpeed: 3.0,
    scale: 1.18,
    greetingAction: 'forages by the waterfall stream',
  },
  {
    id: 'nile_crocodile',
    name: 'Emerald Lagoon Crocodile',
    habitat: 'Emerald Lagoon',
    primaryHex: 0x3b5933,
    secondaryHex: 0x263b21,
    accentHex: 0xa7b07a,
    baseSpeed: 1.85,
    scale: 1.15,
    isAquatic: true,
    greetingAction: 'glides smoothly across the lagoon',
  },
  {
    id: 'pink_flamingo',
    name: 'Lagoon Pink Flamingo',
    habitat: 'Emerald Lagoon',
    primaryHex: 0xf472b6,
    secondaryHex: 0xfbcfe8,
    accentHex: 0x1f1f24,
    baseSpeed: 1.4,
    scale: 0.95,
    isAquatic: true,
    greetingAction: 'wades & dips beak in the turquoise shallows',
  },
  {
    id: 'golden_eagle',
    name: 'Eagle Peak Golden Eagle',
    habitat: 'Highland Sky',
    primaryHex: 0x5e3c1f,
    secondaryHex: 0xd69e3a,
    accentHex: 0xfacc15,
    baseSpeed: 8.4,
    scale: 1.15,
    isAirborne: true,
    greetingAction: 'soars high above the waterfall cliffs',
  },
] as const;

const SPECIES_MAP = new Map<WildlifeIslandSpeciesId, WildlifeIslandSpeciesSpec>(
  WILDLIFE_ISLAND_SPECIES.map((s) => [s.id, s])
);

export function getWildlifeIslandSpecies(id: WildlifeIslandSpeciesId): WildlifeIslandSpeciesSpec {
  return SPECIES_MAP.get(id) ?? WILDLIFE_ISLAND_SPECIES[0];
}

export interface WildlifeIslandActor {
  uid: string;
  speciesId: WildlifeIslandSpeciesId;
  x: number;
  y: number;
  z: number;
  heading: number;
  speed: number;
  behavior: WildlifeBehaviorState;
  homeLx: number;
  homeLz: number;
  patrolRadius: number;
  phase: number;
  stateTimer: number;
  gaitPhase: number;
  altitude: number;
  alertBoost: number;
  waypointIndex: number;
  waypoints: ReadonlyArray<{ lx: number; lz: number }>;
}

export interface WildlifeIslandHudState {
  onIsland: boolean;
  discoveredCount: number;
  totalSpecies: number;
  nearestSpeciesName: string | null;
  nearestHabitat: string | null;
  nearestBehavior: string | null;
  nearestDistanceM: number | null;
  recentDiscoveryName: string | null;
  migration?: SeasonalMigrationSummary;
}

export function createInitialWildlifeIslandHudState(): WildlifeIslandHudState {
  return {
    onIsland: false,
    discoveredCount: 0,
    totalSpecies: WILDLIFE_ISLAND_SPECIES.length,
    nearestSpeciesName: null,
    nearestHabitat: null,
    nearestBehavior: null,
    nearestDistanceM: null,
    recentDiscoveryName: null,
    migration: buildSeasonalMigrationSummary('spring', 'clear', 'wildlife_island'),
  };
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Returns true if world (x, z) lies on Vana Wildlife Sanctuary Island's land mass.
 */
export function isInsideWildlifeIsland(x: number, z: number, pad = 0): boolean {
  const lx = x - WILDLIFE_ISLAND_CENTER.x;
  const lz = z - WILDLIFE_ISLAND_CENTER.z;
  // Slightly organic coastline contour so the island feels natural, not a rigid circle
  const ang = Math.atan2(lz, lx);
  const coastMod =
    Math.sin(ang * 3 + 0.6) * 5.2 + Math.cos(ang * 5 - 0.9) * 2.8;
  return Math.hypot(lx, lz) <= WILDLIFE_ISLAND_LAND_RADIUS + coastMod + pad;
}

export function isOnWildlifeIsland(x: number, z: number): boolean {
  return (
    isInsideWildlifeIsland(x, z, 6) ||
    isOnWildlifeArrivalPier(x, z)
  );
}

export function isOnWildlifeArrivalPier(x: number, z: number): boolean {
  const lx = x - WILDLIFE_ISLAND_CENTER.x;
  const lz = z - WILDLIFE_ISLAND_CENTER.z;
  return (
    lx >= WILDLIFE_PIER_BOUNDS.minLx &&
    lx <= WILDLIFE_PIER_BOUNDS.maxLx &&
    lz >= WILDLIFE_PIER_BOUNDS.minLz &&
    lz <= WILDLIFE_PIER_BOUNDS.maxLz
  );
}

export function wildlifeLagoonNormDist(x: number, z: number): number {
  const lx = x - WILDLIFE_ISLAND_CENTER.x - WILDLIFE_LAGOON_CENTER.lx;
  const lz = z - WILDLIFE_ISLAND_CENTER.z - WILDLIFE_LAGOON_CENTER.lz;
  return Math.hypot(lx / WILDLIFE_LAGOON_RX, lz / WILDLIFE_LAGOON_RZ);
}

export function isInWildlifeLagoonWater(x: number, z: number): boolean {
  return wildlifeLagoonNormDist(x, z) < 0.96;
}

/**
 * Deterministic multi-biome terrain height for Vana Wildlife Sanctuary Island.
 * Blends cleanly down to ocean bed outside the coastline.
 */
export function applyWildlifeIslandTerrainHeight(x: number, z: number, currentH: number): number {
  const lx = x - WILDLIFE_ISLAND_CENTER.x;
  const lz = z - WILDLIFE_ISLAND_CENTER.z;
  const dist = Math.hypot(lx, lz);
  if (dist > WILDLIFE_ISLAND_RADIUS + 20) return currentH;

  const ang = Math.atan2(lz, lx);
  const coastRadius =
    WILDLIFE_ISLAND_LAND_RADIUS +
    Math.sin(ang * 3 + 0.6) * 5.2 +
    Math.cos(ang * 5 - 0.9) * 2.8;

  const islandMask = 1 - smoothstep(coastRadius - 8.5, coastRadius + 14.0, dist);
  if (islandMask <= 0.0005) return currentH;

  // Base gently undulating tropical island plateau (2.4m..5.6m)
  let targetH =
    2.65 +
    Math.sin(lx * 0.042 + lz * 0.031) * 0.95 +
    Math.cos(lx * 0.025 - lz * 0.048) * 0.72;

  // Golden beach slope near outer shoreline
  const beachSlope = smoothstep(coastRadius - 22, coastRadius - 2, dist);
  targetH = targetH * (1 - beachSlope * 0.72) + 0.65 * (beachSlope * 0.72);

  // Acacia Savanna gentle sunlit mesa on the West side (-60, +5)
  const dSavanna = Math.hypot(lx + 54, lz - 4);
  const savannaRaise = (1 - smoothstep(14, 48, dSavanna)) * 2.1;
  targetH += savannaRaise;

  // Jungle Canopy rolling ridge on the East / NE side (+58, -18)
  const dJungle = Math.hypot(lx - 58, lz + 18);
  const jungleRaise = (1 - smoothstep(12, 46, dJungle)) * 3.4;
  targetH += jungleRaise;

  // Towering Eagle's Peak Waterfall Cliff on the North side (+6, -62)
  const dPeak = Math.hypot((lx - WILDLIFE_WATERFALL_PEAK.lx) * 0.85, lz - WILDLIFE_WATERFALL_PEAK.lz);
  const peakRaise = (1 - smoothstep(8, 36, dPeak)) * 15.2;
  targetH += peakRaise;

  // Flatten Safari Basecamp clearing nicely around y = 2.2m at (0, +74)
  const dCamp = Math.hypot(lx, lz - 74);
  const campFlat = 1 - smoothstep(14, 28, dCamp);
  targetH = targetH * (1 - campFlat) + 2.2 * campFlat;

  // Flatten Watchtower hillside pad around y = 3.55m at (+44, +26..+42)
  const dTowerPad = Math.hypot(lx - WILDLIFE_WATCHTOWER.lx, lz - 34);
  const towerFlat = 1 - smoothstep(11, 22, dTowerPad);
  targetH = targetH * (1 - towerFlat) + WILDLIFE_WATCHTOWER.baseY * towerFlat;

  // Carve Emerald Watering Lagoon basin down to y = 0.65m (water surface at y = 2.05m)
  const lagD = wildlifeLagoonNormDist(x, z);
  if (lagD < 1.32) {
    const basinMask = 1 - smoothstep(0.72, 1.32, lagD);
    targetH = targetH * (1 - basinMask) + 0.68 * basinMask;
  }

  // Carve narrow stream channel from Eagle's Peak waterfall into the lagoon
  if (lz >= -52 && lz <= -18 && Math.abs(lx - 5) < 7.5) {
    const streamT = 1 - smoothstep(2.4, 7.5, Math.abs(lx - 5));
    targetH = targetH * (1 - streamT * 0.65) + 1.55 * (streamT * 0.65);
  }

  // Smooth drop below sea level outside coastline
  const seaDrop = smoothstep(coastRadius - 2, coastRadius + 12, dist);
  const finalTarget = targetH * (1 - seaDrop) + -3.4 * seaDrop;

  return currentH * (1 - islandMask) + finalTarget * islandMask;
}

/**
 * Returns walkable deck height for Wildlife Island's elevated structures:
 * - Southern Arrival Wooden Pier
 * - Lagoon Rope & Timber Suspension Bridge
 * - Climbable Elevated Safari Watchtower Ramp & Panoramic Deck
 */
export function getWildlifeIslandStructureHeight(
  x: number,
  z: number,
  currentY?: number
): number | null {
  const lx = x - WILDLIFE_ISLAND_CENTER.x;
  const lz = z - WILDLIFE_ISLAND_CENTER.z;
  if (Math.hypot(lx, lz) > WILDLIFE_ISLAND_RADIUS + 20) return null;

  // 1. Southern Wooden Safari Arrival Pier
  if (
    lx >= WILDLIFE_PIER_BOUNDS.minLx &&
    lx <= WILDLIFE_PIER_BOUNDS.maxLx &&
    lz >= WILDLIFE_PIER_BOUNDS.minLz &&
    lz <= WILDLIFE_PIER_BOUNDS.maxLz
  ) {
    return WILDLIFE_PIER_BOUNDS.deckY;
  }

  // 2. Arched Rope & Timber Suspension Bridge across the southern lagoon edge
  if (
    lx >= WILDLIFE_BRIDGE_BOUNDS.minLx &&
    lx <= WILDLIFE_BRIDGE_BOUNDS.maxLx &&
    Math.abs(lz - WILDLIFE_BRIDGE_BOUNDS.centerLz) <= WILDLIFE_BRIDGE_BOUNDS.halfWidthZ
  ) {
    const u =
      (lx - WILDLIFE_BRIDGE_BOUNDS.minLx) /
      (WILDLIFE_BRIDGE_BOUNDS.maxLx - WILDLIFE_BRIDGE_BOUNDS.minLx);
    const arch = Math.sin(u * Math.PI);
    return WILDLIFE_BRIDGE_BOUNDS.endY + arch * (WILDLIFE_BRIDGE_BOUNDS.crownY - WILDLIFE_BRIDGE_BOUNDS.endY);
  }

  // 3. Elevated Safari Watchtower Ramp (climbs from baseY=3.55 at lz=42 to deckY=9.2 at lz=30.4)
  if (
    Math.abs(lx - WILDLIFE_WATCHTOWER.lx) <= WILDLIFE_WATCHTOWER.rampHalfWidthX &&
    lz >= WILDLIFE_WATCHTOWER.rampEndLz - 0.8 &&
    lz <= WILDLIFE_WATCHTOWER.rampStartLz + 1.2
  ) {
    const t = clamp(
      (WILDLIFE_WATCHTOWER.rampStartLz - lz) /
        (WILDLIFE_WATCHTOWER.rampStartLz - WILDLIFE_WATCHTOWER.rampEndLz),
      0,
      1
    );
    return WILDLIFE_WATCHTOWER.baseY + t * (WILDLIFE_WATCHTOWER.deckY - WILDLIFE_WATCHTOWER.baseY);
  }

  // 4. Elevated Safari Watchtower Panoramic Lookout Deck (y = 9.2m)
  if (
    Math.abs(lx - WILDLIFE_WATCHTOWER.lx) <= WILDLIFE_WATCHTOWER.deckHalfSize &&
    Math.abs(lz - WILDLIFE_WATCHTOWER.lz) <= WILDLIFE_WATCHTOWER.deckHalfSize
  ) {
    if (currentY === undefined || currentY >= WILDLIFE_WATCHTOWER.deckY - 2.4) {
      return WILDLIFE_WATCHTOWER.deckY;
    }
  }

  return null;
}

interface ActorSeedSpec {
  speciesId: WildlifeIslandSpeciesId;
  count: number;
  waypoints: ReadonlyArray<{ lx: number; lz: number }>;
  patrolRadius: number;
}

const ISLAND_ROSTER: readonly ActorSeedSpec[] = [
  // Savanna Elephants (family herd of 4 migrating between West Savanna & Emerald Lagoon!)
  {
    speciesId: 'savanna_elephant',
    count: 4,
    waypoints: [
      { lx: -46, lz: 28 },
      { lx: -24, lz: 4 },
      { lx: -56, lz: -18 },
      { lx: -72, lz: 12 },
    ],
    patrolRadius: 12,
  },
  // Reticulated Giraffes (3 browsing tall umbrella acacias!)
  {
    speciesId: 'giraffe',
    count: 3,
    waypoints: [
      { lx: -68, lz: -12 },
      { lx: -44, lz: -34 },
      { lx: -34, lz: 22 },
      { lx: -66, lz: 34 },
    ],
    patrolRadius: 10,
  },
  // Plains Zebras (lively herd of 5 trotting & galloping across the golden plains!)
  {
    speciesId: 'zebra',
    count: 5,
    waypoints: [
      { lx: -38, lz: 44 },
      { lx: -62, lz: 18 },
      { lx: -48, lz: -22 },
      { lx: -24, lz: 14 },
    ],
    patrolRadius: 9,
  },
  // African Lions (pride of 3 patrolling sunlit rocky savanna outcrops)
  {
    speciesId: 'african_lion',
    count: 3,
    waypoints: [
      { lx: -58, lz: -42 },
      { lx: -34, lz: -50 },
      { lx: -26, lz: -28 },
      { lx: -54, lz: -18 },
    ],
    patrolRadius: 8,
  },
  // Great White Rhinos (2 grazing near the southern savanna edge)
  {
    speciesId: 'white_rhino',
    count: 2,
    waypoints: [
      { lx: -44, lz: 52 },
      { lx: -24, lz: 42 },
      { lx: -36, lz: 24 },
      { lx: -60, lz: 42 },
    ],
    patrolRadius: 7,
  },
  // Royal Bengal Tigers (2 stalking through the East Emerald Jungle!)
  {
    speciesId: 'bengal_tiger',
    count: 2,
    waypoints: [
      { lx: 46, lz: -14 },
      { lx: 68, lz: -32 },
      { lx: 54, lz: -50 },
      { lx: 34, lz: -24 },
    ],
    patrolRadius: 8,
  },
  // Jungle Black Panther (1 sleek stealth prowler on the NE canopy ridge)
  {
    speciesId: 'black_panther',
    count: 1,
    waypoints: [
      { lx: 64, lz: -8 },
      { lx: 74, lz: -36 },
      { lx: 48, lz: -44 },
      { lx: 50, lz: 4 },
    ],
    patrolRadius: 7,
  },
  // Silverback Gorillas (3 troop members roaming mossy eastern boulders)
  {
    speciesId: 'silverback_gorilla',
    count: 3,
    waypoints: [
      { lx: 58, lz: 10 },
      { lx: 74, lz: -4 },
      { lx: 62, lz: -24 },
      { lx: 42, lz: -4 },
    ],
    patrolRadius: 8,
  },
  // Spotted Axis Deer (5 nimble deer bounding along sunlit jungle clearings & camp trail!)
  {
    speciesId: 'spotted_deer',
    count: 5,
    waypoints: [
      { lx: 22, lz: 46 },
      { lx: 40, lz: 10 },
      { lx: 64, lz: 22 },
      { lx: 34, lz: 56 },
    ],
    patrolRadius: 9,
  },
  // Wilderness Timber Wolves (3 running as an agile pack along the north foothills)
  {
    speciesId: 'timber_wolf',
    count: 3,
    waypoints: [
      { lx: -18, lz: -54 },
      { lx: 28, lz: -56 },
      { lx: 42, lz: -34 },
      { lx: -12, lz: -36 },
    ],
    patrolRadius: 8,
  },
  // Highland Forest Bears (2 foraging near the northern waterfall stream)
  {
    speciesId: 'grizzly_bear',
    count: 2,
    waypoints: [
      { lx: 18, lz: -42 },
      { lx: -8, lz: -44 },
      { lx: -14, lz: -28 },
      { lx: 24, lz: -26 },
    ],
    patrolRadius: 7,
  },
  // Emerald Lagoon Crocodiles (3 gliding in the turquoise lagoon & sunning on the banks)
  {
    speciesId: 'nile_crocodile',
    count: 3,
    waypoints: [
      { lx: -10, lz: -10 },
      { lx: 12, lz: -14 },
      { lx: 18, lz: -2 },
      { lx: -4, lz: 4 },
    ],
    patrolRadius: 4,
  },
  // Lagoon Pink Flamingos (5 wading gracefully along the sunny shallow rim)
  {
    speciesId: 'pink_flamingo',
    count: 5,
    waypoints: [
      { lx: -16, lz: 2 },
      { lx: -6, lz: 8 },
      { lx: 16, lz: 6 },
      { lx: 22, lz: -6 },
    ],
    patrolRadius: 3.5,
  },
  // Eagle Peak Golden Eagles (4 soaring & banking majestically over the island & cliffs!)
  {
    speciesId: 'golden_eagle',
    count: 4,
    waypoints: [
      { lx: 6, lz: -55 },
      { lx: 58, lz: -10 },
      { lx: 4, lz: 42 },
      { lx: -56, lz: -6 },
    ],
    patrolRadius: 16,
  },
];

export function createWildlifeIslandActors(): WildlifeIslandActor[] {
  const actors: WildlifeIslandActor[] = [];
  let seq = 0;

  for (const seed of ISLAND_ROSTER) {
    const spec = getWildlifeIslandSpecies(seed.speciesId);
    for (let i = 0; i < seed.count; i++) {
      const wpIdx = i % seed.waypoints.length;
      const wp = seed.waypoints[wpIdx];
      const angleOffset = (i / Math.max(1, seed.count)) * Math.PI * 2 + seq * 0.4;
      const spread = seed.count > 1 ? 3.2 + (i % 3) * 2.1 : 0;
      const lx = wp.lx + Math.cos(angleOffset) * spread;
      const lz = wp.lz + Math.sin(angleOffset) * spread;
      const wx = WILDLIFE_ISLAND_CENTER.x + lx;
      const wz = WILDLIFE_ISLAND_CENTER.z + lz;
      const groundY = applyWildlifeIslandTerrainHeight(wx, wz, -2.5);
      const altitude = spec.isAirborne ? 19 + (i % 4) * 3.8 : 0;
      const y = spec.isAirborne
        ? Math.max(groundY + 12, altitude)
        : spec.isAquatic
        ? Math.max(groundY, WILDLIFE_LAGOON_WATER_Y - (seed.speciesId === 'nile_crocodile' ? 0.16 : 0.25))
        : groundY;

      actors.push({
        uid: `wli_${seed.speciesId}_${i}`,
        speciesId: seed.speciesId,
        x: wx,
        y,
        z: wz,
        heading: angleOffset,
        speed: spec.baseSpeed * (0.88 + (i % 3) * 0.12),
        behavior: spec.isAirborne
          ? 'soaring'
          : spec.isAquatic
          ? seed.speciesId === 'nile_crocodile'
            ? 'roaming'
            : 'drinking'
          : 'roaming',
        homeLx: wp.lx,
        homeLz: wp.lz,
        patrolRadius: seed.patrolRadius,
        phase: seq * 1.17,
        stateTimer: 2.5 + (seq % 5) * 1.6,
        gaitPhase: seq * 0.9,
        altitude,
        alertBoost: 0,
        waypointIndex: (wpIdx + 1) % seed.waypoints.length,
        waypoints: seed.waypoints,
      });
      seq++;
    }
  }

  return actors;
}

export interface WildlifeIslandStepResult {
  hud: WildlifeIslandHudState;
  newlyDiscoveredSpecies: WildlifeIslandSpeciesSpec | null;
}

/**
 * Advances all 45 lively wildlife animals with natural grazing, prowling, swimming, soaring,
 * herd spacing, and player-proximity adventure reactions + Species Discovery tracking.
 */
export function stepWildlifeIslandActors(
  actors: WildlifeIslandActor[],
  discoveredSet: Set<WildlifeIslandSpeciesId>,
  playerX: number,
  playerZ: number,
  dt: number,
  elapsed: number,
  prevHud: WildlifeIslandHudState,
  season: SeasonType = 'spring',
  weather: WeatherType = 'clear'
): WildlifeIslandStepResult {
  const stepDt = Math.min(dt, 0.05);
  const onIsland = isOnWildlifeIsland(playerX, playerZ);
  let nearestActor: WildlifeIslandActor | null = null;
  let nearestDist = Infinity;
  let newlyDiscoveredSpecies: WildlifeIslandSpeciesSpec | null = null;

  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    const spec = getWildlifeIslandSpecies(a.speciesId);

    // Distance to player for lively reactions & safari species discovery
    const dxP = a.x - playerX;
    const dzP = a.z - playerZ;
    const distP = Math.hypot(dxP, dzP);
    if (onIsland && distP < nearestDist) {
      nearestDist = distP;
      nearestActor = a;
    }

    // Discover species automatically when player gets within 36m (or 55m for soaring eagles)
    const discoverRange = spec.isAirborne ? 58 : 34;
    if (onIsland && distP < discoverRange && !discoveredSet.has(a.speciesId)) {
      discoveredSet.add(a.speciesId);
      newlyDiscoveredSpecies = spec;
    }

    if (spec.isAirborne) {
      // Soaring Golden Eagles circle high in sweeping figure-8 thermals
      const orbAng = elapsed * 0.24 + a.phase;
      const rx = 56 + (i % 3) * 14;
      const rz = 46 + ((i + 1) % 3) * 12;
      const nextX = WILDLIFE_ISLAND_CENTER.x + Math.cos(orbAng) * rx;
      const nextZ = WILDLIFE_ISLAND_CENTER.z - 8 + Math.sin(orbAng * 1.0) * rz;
      a.heading = Math.atan2(nextX - a.x, nextZ - a.z);
      a.x = nextX;
      a.z = nextZ;
      a.y = a.altitude + Math.sin(elapsed * 0.75 + a.phase) * 3.2;
      a.gaitPhase += stepDt * 6.5;
      a.behavior = 'soaring';
      continue;
    }

    // Seasonal & weather migration zone target for real-world wildlife herds!
    const seasonalZone = resolveWildlifeSeasonalZone(a.speciesId, season, weather);
    const migWorldX = seasonalZone.worldX;
    const migWorldZ = seasonalZone.worldZ;
    const distSeasonal = Math.hypot(migWorldX - a.x, migWorldZ - a.z);
    const isBigCatOrWolf =
      a.speciesId === 'bengal_tiger' ||
      a.speciesId === 'black_panther' ||
      a.speciesId === 'african_lion' ||
      a.speciesId === 'timber_wolf';

    // State timer cycling between active roaming, grazing/drinking pauses, and predator prowls
    a.stateTimer -= stepDt;
    if (a.stateTimer <= 0) {
      const cycle = Math.abs(Math.sin(elapsed * 0.37 + a.phase * 2.1));
      if (spec.isAquatic) {
        a.behavior =
          a.speciesId === 'nile_crocodile'
            ? cycle < 0.35
              ? 'sunning'
              : 'roaming'
            : cycle < 0.45
            ? 'drinking'
            : 'roaming';
        a.stateTimer = 3.5 + cycle * 4.5;
      } else if (isBigCatOrWolf) {
        a.behavior = cycle < 0.36 ? 'prowling' : cycle < 0.58 ? 'sprinting' : 'roaming';
        a.stateTimer = 3.2 + cycle * 4.2;
      } else if (a.speciesId === 'silverback_gorilla' || a.speciesId === 'zebra' || a.speciesId === 'spotted_deer') {
        a.behavior = cycle < 0.28 ? 'grazing' : cycle < 0.54 ? 'playful' : 'roaming';
        a.stateTimer = 3.0 + cycle * 4.0;
      } else {
        a.behavior = cycle < 0.34 ? 'grazing' : 'roaming';
        a.stateTimer = 3.6 + cycle * 4.6;
      }
    }

    // Player proximity lively reaction + seasonal habitat migration!
    let targetX: number;
    let targetZ: number;
    let speedMult = 1.0;

    if (onIsland && distP < 18 && distP > 0.5 && spec.isShy) {
      // Shy deer & zebras bound away along natural curved escape arcs
      a.behavior = 'sprinting';
      a.alertBoost = 1.0;
      const escapeAng = Math.atan2(dzP, dxP) + Math.sin(elapsed * 0.8 + a.phase) * 0.38;
      targetX = a.x + Math.cos(escapeAng) * 20;
      targetZ = a.z + Math.sin(escapeAng) * 20;
      speedMult = 1.52;
    } else if (onIsland && distP < 20 && isBigCatOrWolf && !spec.isAquatic) {
      // Predators stalk in a cautious curved arc around the explorer rather than freezing awkwardly
      a.behavior = distP < 12 ? 'alert' : 'prowling';
      a.alertBoost = 1.0;
      const stalkAng = Math.atan2(dzP, dxP) + (i % 2 === 0 ? 1.1 : -1.1);
      targetX = playerX + Math.cos(stalkAng) * 14;
      targetZ = playerZ + Math.sin(stalkAng) * 14;
      speedMult = distP < 12 ? 0.14 : 0.62;
    } else if (onIsland && distP < 14 && !spec.isShy && !spec.isAquatic) {
      // Majestic wildlife (elephants, gorillas, rhinos, giraffes) turn alertly & greet!
      a.behavior = 'alert';
      a.alertBoost = 1.0;
      targetX = playerX;
      targetZ = playerZ;
      speedMult = 0.08;
    } else if (!spec.isAquatic && distSeasonal > seasonalZone.radius * 1.1) {
      // Seasonal wildlife migration across Vana Wildlife Sanctuary Island!
      a.alertBoost = Math.max(0, a.alertBoost - stepDt * 1.4);
      a.behavior = 'migrating';
      const migAng = Math.atan2(migWorldZ - a.z, migWorldX - a.x) + Math.sin(elapsed * 0.35 + a.phase) * 0.25;
      targetX = a.x + Math.cos(migAng) * 18;
      targetZ = a.z + Math.sin(migAng) * 18;
      speedMult = isBigCatOrWolf ? 0.82 : 0.9;
    } else {
      a.alertBoost = Math.max(0, a.alertBoost - stepDt * 1.4);
      const wp = a.waypoints[a.waypointIndex];
      const wobbleX = Math.sin(elapsed * 0.35 + a.phase) * (a.patrolRadius * 0.45);
      const wobbleZ = Math.cos(elapsed * 0.29 + a.phase * 1.3) * (a.patrolRadius * 0.45);
      const rawWpX = WILDLIFE_ISLAND_CENTER.x + wp.lx + wobbleX;
      const rawWpZ = WILDLIFE_ISLAND_CENTER.z + wp.lz + wobbleZ;
      targetX = spec.isAquatic ? rawWpX : rawWpX * 0.55 + migWorldX * 0.45;
      targetZ = spec.isAquatic ? rawWpZ : rawWpZ * 0.55 + migWorldZ * 0.45;

      if (Math.hypot(targetX - a.x, targetZ - a.z) < 5.0) {
        a.waypointIndex = (a.waypointIndex + 1) % a.waypoints.length;
      }

      if (a.behavior === 'grazing' || a.behavior === 'drinking' || a.behavior === 'sunning') {
        speedMult = 0.14;
      } else if (a.behavior === 'prowling') {
        speedMult = 0.58;
      } else if (a.behavior === 'sprinting' || a.behavior === 'playful') {
        speedMult = 1.44;
      }
    }

    const toX = targetX - a.x;
    const toZ = targetZ - a.z;
    const toDist = Math.hypot(toX, toZ);
    if (toDist > 0.25) {
      const desiredHeading = Math.atan2(toX, toZ);
      let dH = desiredHeading - a.heading;
      while (dH > Math.PI) dH -= Math.PI * 2;
      while (dH < -Math.PI) dH += Math.PI * 2;
      const turnRate = a.behavior === 'prowling' ? 2.4 : a.behavior === 'sprinting' ? 4.2 : 3.0;
      a.heading += dH * Math.min(1, stepDt * turnRate);

      const alignFactor = Math.max(0.45, Math.cos(Math.min(Math.PI * 0.5, Math.abs(dH))));
      const moveStep = a.speed * speedMult * alignFactor * stepDt;
      const candX = a.x + Math.sin(a.heading) * moveStep;
      const candZ = a.z + Math.cos(a.heading) * moveStep;

      // Keep aquatic creatures in the lagoon and land creatures safely on dry island terrain
      const candLx = candX - WILDLIFE_ISLAND_CENTER.x;
      const candLz = candZ - WILDLIFE_ISLAND_CENTER.z;
      const candLagD = wildlifeLagoonNormDist(candX, candZ);
      const valid = spec.isAquatic
        ? candLagD < 1.04
        : Math.hypot(candLx, candLz) < WILDLIFE_ISLAND_LAND_RADIUS - 9 &&
          candLagD > 0.92 &&
          Math.hypot(candLx, candLz - 74) > 10; // Keep Safari Basecamp tent plaza clear

      if (valid) {
        a.x = candX;
        a.z = candZ;
      } else {
        a.waypointIndex = (a.waypointIndex + 1) % a.waypoints.length;
        a.heading += 0.9;
      }
    }

    const groundY = applyWildlifeIslandTerrainHeight(a.x, a.z, 0);
    if (spec.isAquatic) {
      a.y =
        a.speciesId === 'nile_crocodile'
          ? Math.max(groundY, WILDLIFE_LAGOON_WATER_Y - 0.15)
          : Math.max(groundY, WILDLIFE_LAGOON_WATER_Y - 0.28);
    } else {
      a.y = groundY;
    }

    const gaitRate =
      a.behavior === 'sprinting' || a.behavior === 'playful'
        ? 9.2
        : a.behavior === 'prowling'
        ? 3.8
        : a.behavior === 'grazing' || a.behavior === 'alert' || a.behavior === 'sunning'
        ? 1.4
        : 5.2;
    a.gaitPhase += stepDt * gaitRate;
  }

  const nearestSpec = nearestActor ? getWildlifeIslandSpecies(nearestActor.speciesId) : null;
  const hud: WildlifeIslandHudState = {
    onIsland,
    discoveredCount: discoveredSet.size,
    totalSpecies: WILDLIFE_ISLAND_SPECIES.length,
    nearestSpeciesName: nearestSpec ? nearestSpec.name : null,
    nearestHabitat: nearestSpec ? nearestSpec.habitat : null,
    nearestBehavior:
      nearestActor && nearestSpec
        ? nearestActor.behavior === 'alert'
          ? nearestSpec.greetingAction
          : nearestActor.behavior
        : null,
    nearestDistanceM: nearestActor ? Math.round(nearestDist) : null,
    recentDiscoveryName: newlyDiscoveredSpecies
      ? newlyDiscoveredSpecies.name
      : onIsland
      ? prevHud.recentDiscoveryName
      : null,
    migration: buildSeasonalMigrationSummary(season, weather, 'wildlife_island'),
  };

  return { hud, newlyDiscoveredSpecies };
}
