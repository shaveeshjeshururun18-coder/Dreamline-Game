/**
 * Classic Park Railways — Pure Simulation, Terrain Geometry & Heritage Steam Loop
 *
 * A scenic coastal park island surrounded by live turquoise ocean at (220, 445):
 *  - Closed heritage steam railway circuit with Classic Park Station,
 *    Red-Iron & Stone Arch River Bridge, and Coastal Ocean Trestle Bridge
 *  - Animated Vintage Steam Locomotive + 2 Crimson-and-Cream Passenger Coaches (rideable!)
 *  - Flowing Park River starting from a mossy highland waterfall spring and emptying into the Ocean
 *  - 2 Walkable Arched Footbridges over the river + Walkable Classic Park Ocean Bridge & Gazebo
 *  - 10 Little Storybook Cottages & 38 Dainty Little Ornamental Park Trees
 */

import { WATER_LEVEL } from './terrain';

export const CLASSIC_PARK_CENTER = { x: 220, z: 445 } as const;
export const CLASSIC_PARK_ISLAND_RADIUS = 84;
export const CLASSIC_PARK_BASE_Y = 2.05;

// Player spawn right on the sunny Classic Park Station Plaza facing the station, river & steam train
export const CLASSIC_PARK_SPAWN = {
  x: CLASSIC_PARK_CENTER.x - 28,
  z: CLASSIC_PARK_CENTER.z + 24,
} as const;

// Classic Park Heritage Station (local west meadow overlooking the river & ocean bridge)
export const CLASSIC_PARK_STATION_LOCAL = { x: -37, z: 12 } as const;
export const CLASSIC_PARK_STATION_POS = {
  x: CLASSIC_PARK_CENTER.x + CLASSIC_PARK_STATION_LOCAL.x,
  z: CLASSIC_PARK_CENTER.z + CLASSIC_PARK_STATION_LOCAL.z,
} as const;

// Flowing Park River longitudinal span in island-local Z
export const CLASSIC_PARK_RIVER_START_LZ = -56;
export const CLASSIC_PARK_RIVER_END_LZ = 90;

export interface ClassicParkFootbridgeSpec {
  readonly id: string;
  readonly name: string;
  readonly localZ: number;
  readonly centerLocalX: number;
  readonly spanHalfX: number;
  readonly halfWidthZ: number;
  readonly deckBaseY: number;
  readonly archLiftY: number;
  readonly style: 'timber' | 'stone';
}

export interface ClassicParkCottageSpec {
  readonly id: string;
  readonly name: string;
  readonly localX: number;
  readonly localZ: number;
  readonly rotY: number;
  readonly wallHex: number;
  readonly roofHex: number;
  readonly trimHex: number;
  readonly scale: number;
  readonly hasChimneySmoke: boolean;
}

export type ClassicParkLittleTreeKind = 'cherry' | 'park_oak' | 'cypress' | 'willow';

export interface ClassicParkLittleTreeSpec {
  readonly id: string;
  readonly localX: number;
  readonly localZ: number;
  readonly kind: ClassicParkLittleTreeKind;
  readonly scale: number;
  readonly yaw: number;
}

export interface ClassicParkRailSample {
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly tx: number;
  readonly ty: number;
  readonly tz: number;
  readonly heading: number;
  readonly pitch: number;
  readonly overRiverBridge: boolean;
  readonly overOceanTrestle: boolean;
}

export interface ClassicParkState {
  /** Normalized loop position 0..1 */
  trainT: number;
  /** Current speed in m/s along the closed park railway loop */
  speed: number;
  /** Dwell seconds remaining when paused at Classic Park Station */
  dwellTimer: number;
  /** Whether the train is currently boarding at Classic Park Station */
  atStation: boolean;
  /** Accumulated wheel rotation in radians */
  wheelPhase: number;
  /** Countdown seconds for steam whistle puff effect */
  whistleTimer: number;
  /** Current locomotive world pose */
  locoX: number;
  locoY: number;
  locoZ: number;
  locoHeading: number;
  /** Current passenger coach #1 world pose (used when riding the Classic Park Steam Train) */
  coach1X: number;
  coach1Y: number;
  coach1Z: number;
  coach1Heading: number;
  /** Current passenger coach #2 world pose */
  coach2X: number;
  coach2Y: number;
  coach2Z: number;
  coach2Heading: number;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Centerline local X of the Flowing Park River as a function of island-local Z.
 * Starts at the northern mossy spring waterfall (-56) and meanders gracefully south into the Ocean (+90).
 */
export function classicParkRiverLocalX(lz: number): number {
  return Math.sin((lz + 18) * 0.044) * 11.5 + Math.cos(lz * 0.022) * 2.8 - 1.5;
}

/**
 * Half-width of the Flowing Park River in meters at island-local Z.
 * Gently widens as it approaches the southern turquoise ocean cove.
 */
export function classicParkRiverHalfWidth(lz: number): number {
  const progress = clamp01((lz - CLASSIC_PARK_RIVER_START_LZ) / (CLASSIC_PARK_RIVER_END_LZ - CLASSIC_PARK_RIVER_START_LZ));
  const mouthFlare = smoothstep(0.76, 1.0, progress) * 5.2;
  return 4.3 + progress * 2.4 + mouthFlare;
}

/**
 * Water surface Y of the Flowing Park River, sloping steadily downhill from
 * the northern mossy waterfall basin (y = 0.72m) right down to ocean WATER_LEVEL (-0.35m).
 */
export function classicParkRiverWaterY(lz: number): number {
  const progress = clamp01((lz - CLASSIC_PARK_RIVER_START_LZ) / (CLASSIC_PARK_RIVER_END_LZ - CLASSIC_PARK_RIVER_START_LZ));
  const drop = smoothstep(0.0, 0.92, progress);
  return 0.72 * (1 - drop) + WATER_LEVEL * drop;
}

/** True when world (x, z) lies inside the Flowing Park River channel. */
export function isInClassicParkRiver(x: number, z: number, extraMargin = 0): boolean {
  const lx = x - CLASSIC_PARK_CENTER.x;
  const lz = z - CLASSIC_PARK_CENTER.z;
  if (lz < CLASSIC_PARK_RIVER_START_LZ - 2 || lz > CLASSIC_PARK_RIVER_END_LZ) return false;
  const cx = classicParkRiverLocalX(lz);
  const hw = classicParkRiverHalfWidth(lz) + extraMargin;
  return Math.abs(lx - cx) <= hw;
}

/** True when world (x, z) lies inside the dry landmass of Classic Park Island (excluding the carved river mouth). */
export function isInsideClassicParkIsland(x: number, z: number, margin = 0): boolean {
  const lx = x - CLASSIC_PARK_CENTER.x;
  const lz = z - CLASSIC_PARK_CENTER.z;
  const d = Math.hypot(lx, lz);
  if (d > CLASSIC_PARK_ISLAND_RADIUS + margin) return false;
  // Let the southern ocean flow seamlessly into the river mouth
  if (lz > 68 && isInClassicParkRiver(x, z, -0.5)) return false;
  return true;
}

/**
 * Two walkable arched footbridges spanning the Flowing Park River so explorers can cross dry on foot or bike.
 */
export const CLASSIC_PARK_FOOTBRIDGES: readonly ClassicParkFootbridgeSpec[] = [
  {
    id: 'cp_north_timber_bridge',
    name: 'Willow Creek Timber Arch Bridge',
    localZ: -24,
    centerLocalX: classicParkRiverLocalX(-24),
    spanHalfX: 11.5,
    halfWidthZ: 2.6,
    deckBaseY: 2.15,
    archLiftY: 1.25,
    style: 'timber',
  },
  {
    id: 'cp_south_stone_bridge',
    name: 'Blossom Cove Stone Arch Bridge',
    localZ: 38,
    centerLocalX: classicParkRiverLocalX(38),
    spanHalfX: 12.8,
    halfWidthZ: 2.8,
    deckBaseY: 2.08,
    archLiftY: 1.35,
    style: 'stone',
  },
] as const;

/**
 * Walkable Classic Park Ocean Bridge & Lookout Gazebo extending due North from the park coast
 * right out across the sparkling turquoise Gerstner Ocean!
 */
export const CLASSIC_PARK_OCEAN_BRIDGE = {
  centerLocalX: -24,
  halfWidthX: 3.6,
  startLocalZ: -74, // anchors firmly onto northern park coastal terrace
  endLocalZ: -134, // extends 60m out over live open ocean
  baseDeckY: 2.25,
  archPeakLiftY: 1.65,
  gazeboCenterLocalX: -24,
  gazeboCenterLocalZ: -138,
  gazeboRadius: 8.2,
  gazeboDeckY: 2.55,
} as const;

/** Classic Park Station elevated timber platform footprint (local coords). */
export const CLASSIC_PARK_STATION_PLATFORM = {
  minLocalX: -43.5,
  maxLocalX: -32.2,
  minLocalZ: 0.5,
  maxLocalZ: 24.5,
  deckY: 2.52,
} as const;

/**
 * Returns the walkable elevated deck Y if (x, z) is on any Classic Park footbridge,
 * the Classic Park Ocean Bridge & Lookout Gazebo, or the Classic Park Station platform.
 */
export function classicParkBridgeHeightAt(x: number, z: number): number | null {
  const lx = x - CLASSIC_PARK_CENTER.x;
  const lz = z - CLASSIC_PARK_CENTER.z;

  // 1. Two walkable arched footbridges across the Flowing Park River
  for (let i = 0; i < CLASSIC_PARK_FOOTBRIDGES.length; i++) {
    const b = CLASSIC_PARK_FOOTBRIDGES[i];
    if (
      Math.abs(lz - b.localZ) <= b.halfWidthZ &&
      Math.abs(lx - b.centerLocalX) <= b.spanHalfX
    ) {
      const u = (lx - b.centerLocalX) / b.spanHalfX; // -1..1
      const arch = Math.cos(u * Math.PI * 0.5);
      return b.deckBaseY + arch * arch * b.archLiftY;
    }
  }

  // 2. Classic Park Ocean Bridge extending north over the turquoise Ocean
  const ob = CLASSIC_PARK_OCEAN_BRIDGE;
  if (
    Math.abs(lx - ob.centerLocalX) <= ob.halfWidthX &&
    lz <= ob.startLocalZ &&
    lz >= ob.endLocalZ
  ) {
    const t = clamp01((ob.startLocalZ - lz) / (ob.startLocalZ - ob.endLocalZ));
    const arch = Math.sin(t * Math.PI);
    return ob.baseDeckY + arch * ob.archPeakLiftY + t * (ob.gazeboDeckY - ob.baseDeckY);
  }

  // 3. Octagonal Ocean Lookout Gazebo Deck at the north end of the Ocean Bridge
  if (Math.hypot(lx - ob.gazeboCenterLocalX, lz - ob.gazeboCenterLocalZ) <= ob.gazeboRadius) {
    return ob.gazeboDeckY;
  }

  // 4. Classic Park Heritage Railway Station Platform
  const sp = CLASSIC_PARK_STATION_PLATFORM;
  if (lx >= sp.minLocalX && lx <= sp.maxLocalX && lz >= sp.minLocalZ && lz <= sp.maxLocalZ) {
    return sp.deckY;
  }

  return null;
}

/** True when (x, z) is on a walkable Classic Park bridge, ocean pier gazebo, or station deck. */
export function isOnClassicParkBridge(x: number, z: number): boolean {
  return classicParkBridgeHeightAt(x, z) !== null;
}

/**
 * Deterministic terrain height override for Classic Park Island & Flowing Park River.
 * Blends smoothly from the surrounding ocean seabed up to the lush park meadow (y ≈ 2.05..2.65m),
 * raises the northern mossy waterfall spring knoll (y ≈ 7.2m), and carves the meandering river channel
 * flowing straight into the ocean.
 */
export function applyClassicParkTerrainHeight(x: number, z: number, currentH: number): number {
  const lx = x - CLASSIC_PARK_CENTER.x;
  const lz = z - CLASSIC_PARK_CENTER.z;
  const d = Math.hypot(lx, lz);
  if (d > CLASSIC_PARK_ISLAND_RADIUS + 20) return currentH;

  const islandMask = 1 - smoothstep(CLASSIC_PARK_ISLAND_RADIUS - 3.5, CLASSIC_PARK_ISLAND_RADIUS + 16.0, d);
  if (islandMask <= 0.0001) return currentH;

  // Lush gently rolling emerald park meadow (100% dry above WATER_LEVEL)
  const meadowRoll =
    Math.sin(lx * 0.045) * Math.cos(lz * 0.042) * 0.42 +
    Math.cos((lx - lz) * 0.031) * 0.24;
  let targetH = CLASSIC_PARK_BASE_Y + meadowRoll * (1 - smoothstep(56, 80, d));

  // Northern Mossy Spring Knoll behind the waterfall headwaters (local -6, -63)
  const dKnoll = Math.hypot((lx + 6) * 0.85, (lz + 63) * 1.0);
  if (dKnoll < 22) {
    const knollRise = (1 - smoothstep(4.5, 22.0, dKnoll)) * 5.4;
    targetH += knollRise;
  }

  // Smooth flat station & village plaza on the west side
  const dStationPlaza = Math.hypot(lx + 34, lz - 14);
  if (dStationPlaza < 24) {
    const stFlat = 1 - smoothstep(13, 24, dStationPlaza);
    targetH = targetH * (1 - stFlat) + CLASSIC_PARK_BASE_Y * stFlat;
  }

  // Smooth coastal approach for the North Ocean Bridge anchor (-24, -74)
  const dBridgeAnchor = Math.hypot(lx + 24, lz + 72);
  if (dBridgeAnchor < 14) {
    const baFlat = 1 - smoothstep(6.5, 14.0, dBridgeAnchor);
    targetH = targetH * (1 - baFlat) + (CLASSIC_PARK_OCEAN_BRIDGE.baseDeckY - 0.1) * baFlat;
  }

  // Carve the continuous Flowing Park River channel from the northern waterfall spring to the southern ocean mouth
  if (lz >= CLASSIC_PARK_RIVER_START_LZ - 6 && lz <= CLASSIC_PARK_RIVER_END_LZ + 6) {
    const cx = classicParkRiverLocalX(lz);
    const hw = classicParkRiverHalfWidth(lz);
    const distRiver = Math.abs(lx - cx);
    if (distRiver < hw + 5.2) {
      const riverCarve = 1 - smoothstep(hw * 0.45, hw + 5.2, distRiver);
      const bedY = classicParkRiverWaterY(lz) - 1.55;
      targetH = targetH * (1 - riverCarve) + bedY * riverCarve;
    }
  }

  // Gentle sandy coastal embankment near the outer rim of the island
  if (d > CLASSIC_PARK_ISLAND_RADIUS - 6) {
    const rimDrop = smoothstep(CLASSIC_PARK_ISLAND_RADIUS - 6, CLASSIC_PARK_ISLAND_RADIUS + 8, d);
    targetH = targetH * (1 - rimDrop) + -0.95 * rimDrop;
  }

  return currentH * (1 - islandMask) + targetH * islandMask;
}

// ============================================================================
// CLASSIC PARK HERITAGE STEAM RAILWAY CLOSED LOOP SPLINE
// ============================================================================

interface ParkRailControlPt {
  readonly lx: number;
  readonly lz: number;
  readonly y: number;
}

/**
 * 16 smooth closed-loop waypoints circling Classic Park Island:
 *  - Passes straight through Classic Park Station (lx = -46.5, lz = 12)
 *  - Climbs across the Red-Iron & Stone Arch Railway Bridge spanning the Flowing River (lz = 6, y = 4.35m)
 *  - Sweeps out across the East Coastal Ocean Trestle Bridge right above the turquoise Ocean (lx = +84..+92, y = 3.65m!)
 *  - Curves gracefully past the northern spring waterfall, little cottages & little ornamental trees
 */
const PARK_RAIL_CONTROL_POINTS: readonly ParkRailControlPt[] = [
  { lx: -46.5, lz: 12, y: 2.25 }, // Station platform stop (t ≈ 0.0)
  { lx: -46.5, lz: -14, y: 2.25 },
  { lx: -44, lz: -42, y: 2.35 },
  { lx: -26, lz: -58, y: 2.55 },
  { lx: 6, lz: -58, y: 2.65 },
  { lx: 38, lz: -52, y: 2.45 },
  { lx: 66, lz: -38, y: 2.85 },
  { lx: 88, lz: -16, y: 3.65 }, // East Coastal Ocean Trestle Bridge (over live turquoise ocean!)
  { lx: 92, lz: 14, y: 3.65 },  // East Coastal Ocean Trestle Bridge peak
  { lx: 84, lz: 42, y: 3.35 },  // Returning onto southeast headland
  { lx: 56, lz: 60, y: 2.35 },
  { lx: 24, lz: 58, y: 2.85 },  // Approaching River Arch Railway Bridge
  { lx: 2, lz: 16, y: 4.35 },   // Red-Iron & Stone Arch Railway Bridge spanning Flowing Park River!
  { lx: -16, lz: 56, y: 2.95 }, // West bridge ramp down past cottages
  { lx: -42, lz: 50, y: 2.25 },
  { lx: -47, lz: 32, y: 2.25 },
] as const;

// Better scenic loop: keep the river crossing clean and wide without sharp hairpins!
const SCENIC_PARK_RAIL_POINTS: readonly ParkRailControlPt[] = [
  { lx: -46.5, lz: 12, y: 2.28 },  // 0: Classic Park Station (west meadow)
  { lx: -47.0, lz: -14, y: 2.28 }, // 1: West cottage lane
  { lx: -42.0, lz: -40, y: 2.38 }, // 2: NW blossom curve
  { lx: -20.0, lz: -54, y: 2.68 }, // 3: Approaching North River Arch Bridge
  { lx: 6.0, lz: -48, y: 4.15 },   // 4: Upper River & Waterfall View Bridge!
  { lx: 34.0, lz: -46, y: 2.55 },  // 5: NE meadow descent
  { lx: 62.0, lz: -34, y: 2.95 },  // 6: Coastline approach
  { lx: 87.0, lz: -12, y: 3.65 },  // 7: East Ocean Trestle Bridge (over live ocean!)
  { lx: 91.0, lz: 16, y: 3.65 },   // 8: East Ocean Trestle Bridge mid-span
  { lx: 82.0, lz: 42, y: 3.25 },   // 9: SE ocean bend
  { lx: 56.0, lz: 58, y: 2.45 },   // 10: South-east cottage gardens
  { lx: 28.0, lz: 56, y: 3.15 },   // 11: Approaching South Red-Iron River Arch Bridge
  { lx: 2.0, lz: 56, y: 4.25 },    // 12: Red-Iron & Stone Arch Railway Bridge over Flowing River!
  { lx: -24.0, lz: 56, y: 3.05 },  // 13: West bridge approach
  { lx: -44.0, lz: 44, y: 2.28 },  // 14: SW garden sweep
  { lx: -46.5, lz: 28, y: 2.28 },  // 15: Station southern approach
] as const;

// Keep reference so TS doesn't complain if needed
void PARK_RAIL_CONTROL_POINTS;

function catmullRom1D(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    0.5 *
    (2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3)
  );
}

const RAIL_LUT_COUNT = 320;

interface RailLutEntry {
  x: number;
  y: number;
  z: number;
  cumLen: number;
}

const RAIL_LUT: RailLutEntry[] = [];
let RAIL_TOTAL_LENGTH = 1;

function initRailLut(): void {
  if (RAIL_LUT.length > 0) return;
  const pts = SCENIC_PARK_RAIL_POINTS;
  const n = pts.length;
  let cum = 0;
  for (let i = 0; i <= RAIL_LUT_COUNT; i++) {
    const u = (i / RAIL_LUT_COUNT) * n;
    const seg = Math.floor(u) % n;
    const localT = u - Math.floor(u);
    const p0 = pts[(seg - 1 + n) % n];
    const p1 = pts[seg];
    const p2 = pts[(seg + 1) % n];
    const p3 = pts[(seg + 2) % n];
    const lx = catmullRom1D(p0.lx, p1.lx, p2.lx, p3.lx, localT);
    const ly = catmullRom1D(p0.y, p1.y, p2.y, p3.y, localT);
    const lz = catmullRom1D(p0.lz, p1.lz, p2.lz, p3.lz, localT);
    const x = CLASSIC_PARK_CENTER.x + lx;
    const z = CLASSIC_PARK_CENTER.z + lz;
    if (i > 0) {
      const prev = RAIL_LUT[i - 1];
      cum += Math.hypot(x - prev.x, ly - prev.y, z - prev.z);
    }
    RAIL_LUT.push({ x, y: ly, z, cumLen: cum });
  }
  RAIL_TOTAL_LENGTH = Math.max(1, cum);
}

initRailLut();

export const CLASSIC_PARK_RAIL_LENGTH_M = RAIL_TOTAL_LENGTH;

function sampleRawPosAtDist(distM: number): { x: number; y: number; z: number } {
  const wrapped = ((distM % RAIL_TOTAL_LENGTH) + RAIL_TOTAL_LENGTH) % RAIL_TOTAL_LENGTH;
  let lo = 0;
  let hi = RAIL_LUT.length - 1;
  while (lo + 1 < hi) {
    const mid = (lo + hi) >> 1;
    if (RAIL_LUT[mid].cumLen <= wrapped) lo = mid;
    else hi = mid;
  }
  const a = RAIL_LUT[lo];
  const b = RAIL_LUT[hi];
  const span = Math.max(0.0001, b.cumLen - a.cumLen);
  const f = (wrapped - a.cumLen) / span;
  return {
    x: a.x + (b.x - a.x) * f,
    y: a.y + (b.y - a.y) * f,
    z: a.z + (b.z - a.z) * f,
  };
}

/**
 * Arc-length parameterized sampler for the Classic Park Heritage Steam Railway Loop.
 * Returns smooth position, unit tangent, heading, pitch, and bridge zone flags.
 */
export function sampleClassicParkRail(tNorm: number): ClassicParkRailSample {
  const t = ((tNorm % 1) + 1) % 1;
  const dist = t * RAIL_TOTAL_LENGTH;
  const p = sampleRawPosAtDist(dist);
  const pAhead = sampleRawPosAtDist(dist + 0.8);
  const pBehind = sampleRawPosAtDist(dist - 0.8);
  const dx = pAhead.x - pBehind.x;
  const dy = pAhead.y - pBehind.y;
  const dz = pAhead.z - pBehind.z;
  const len = Math.hypot(dx, dy, dz) || 1;
  const tx = dx / len;
  const ty = dy / len;
  const tz = dz / len;
  const horiz = Math.hypot(tx, tz) || 1;
  const heading = Math.atan2(tx, tz);
  const pitch = Math.atan2(ty, horiz);

  const lx = p.x - CLASSIC_PARK_CENTER.x;
  const lz = p.z - CLASSIC_PARK_CENTER.z;
  const overRiverBridge =
    isInClassicParkRiver(p.x, p.z, 3.2) ||
    (Math.abs(lz - 56) < 6 && Math.abs(lx - classicParkRiverLocalX(56)) < 18) ||
    (Math.abs(lz + 49) < 7 && Math.abs(lx - classicParkRiverLocalX(-49)) < 15);
  const overOceanTrestle = Math.hypot(lx, lz) > CLASSIC_PARK_ISLAND_RADIUS - 3.5;

  return {
    x: p.x,
    y: p.y,
    z: p.z,
    tx,
    ty,
    tz,
    heading,
    pitch,
    overRiverBridge,
    overOceanTrestle,
  };
}

/** Minimum horizontal distance from world (x, z) to the Classic Park railway track. */
export function distanceToClassicParkRail(x: number, z: number): number {
  let bestSq = Infinity;
  for (let i = 0; i < RAIL_LUT.length; i += 2) {
    const p = RAIL_LUT[i];
    const dx = x - p.x;
    const dz = z - p.z;
    const dSq = dx * dx + dz * dz;
    if (dSq < bestSq) bestSq = dSq;
  }
  return Math.sqrt(bestSq);
}

// ============================================================================
// CLASSIC PARK STEAM TRAIN SIMULATION
// ============================================================================

const CLASSIC_TRAIN_CRUISE_SPEED = 8.4; // Relaxed heritage steam sightseeing pace (~30 km/h)
const CLASSIC_STATION_T = 0.0; // Classic Park Station at lx=-46.5, lz=12
const COACH1_OFFSET_M = 8.4;
const COACH2_OFFSET_M = 16.0;

function computeTrainPoses(trainT: number) {
  const loco = sampleClassicParkRail(trainT);
  const c1 = sampleClassicParkRail(trainT - COACH1_OFFSET_M / RAIL_TOTAL_LENGTH);
  const c2 = sampleClassicParkRail(trainT - COACH2_OFFSET_M / RAIL_TOTAL_LENGTH);
  return { loco, c1, c2 };
}

export function createInitialClassicParkState(): ClassicParkState {
  const startT = 0.015; // Departing Classic Park Station so players immediately see the vintage train chugging!
  const { loco, c1, c2 } = computeTrainPoses(startT);
  return {
    trainT: startT,
    speed: CLASSIC_TRAIN_CRUISE_SPEED,
    dwellTimer: 0,
    atStation: false,
    wheelPhase: 0,
    whistleTimer: 1.5,
    locoX: loco.x,
    locoY: loco.y,
    locoZ: loco.z,
    locoHeading: loco.heading,
    coach1X: c1.x,
    coach1Y: c1.y,
    coach1Z: c1.z,
    coach1Heading: c1.heading,
    coach2X: c2.x,
    coach2Y: c2.y,
    coach2Z: c2.z,
    coach2Heading: c2.heading,
  };
}

export function stepClassicParkState(state: ClassicParkState, rawDt: number): ClassicParkState {
  const dt = Math.min(Math.max(rawDt, 0), 0.1);
  let { trainT, speed, dwellTimer, atStation, wheelPhase, whistleTimer } = state;

  whistleTimer = Math.max(0, whistleTimer - dt);

  if (atStation) {
    speed = Math.max(0, speed - 6.5 * dt);
    dwellTimer -= dt;
    if (dwellTimer <= 0) {
      atStation = false;
      dwellTimer = 0;
      whistleTimer = 2.6; // Cheerful steam departure whistle!
    }
  } else {
    // Smooth acceleration up to classic steam cruise speed
    speed = Math.min(CLASSIC_TRAIN_CRUISE_SPEED, speed + 3.4 * dt);
    const prevT = trainT;
    const dT = (speed * dt) / RAIL_TOTAL_LENGTH;
    trainT = (trainT + dT) % 1;
    wheelPhase = (wheelPhase + speed * dt * 1.95) % (Math.PI * 200);

    // Pause briefly (4.5s) whenever the locomotive glides into Classic Park Station (t wraps past 0)
    if (prevT > 0.92 && trainT <= 0.08 && Math.abs(trainT - CLASSIC_STATION_T) < 0.04) {
      trainT = CLASSIC_STATION_T;
      speed = 0;
      atStation = true;
      dwellTimer = 4.5;
      whistleTimer = 1.4;
    }
  }

  const { loco, c1, c2 } = computeTrainPoses(trainT);
  return {
    trainT,
    speed,
    dwellTimer,
    atStation,
    wheelPhase,
    whistleTimer,
    locoX: loco.x,
    locoY: loco.y,
    locoZ: loco.z,
    locoHeading: loco.heading,
    coach1X: c1.x,
    coach1Y: c1.y,
    coach1Z: c1.z,
    coach1Heading: c1.heading,
    coach2X: c2.x,
    coach2Y: c2.y,
    coach2Z: c2.z,
    coach2Heading: c2.heading,
  };
}

export function triggerClassicParkWhistle(state: ClassicParkState): ClassicParkState {
  return {
    ...state,
    whistleTimer: 2.8,
  };
}

// ============================================================================
// 10 LITTLE STORYBOOK COTTAGES & 38 DAINTY LITTLE ORNAMENTAL PARK TREES
// Carefully placed on dry park land, clear of the flowing river & railway track!
// ============================================================================

export const CLASSIC_PARK_COTTAGES: readonly ClassicParkCottageSpec[] = [
  // West Village Meadow Cottages (along the sunny park lane near the station)
  {
    id: 'cp_cottage_1',
    name: 'Buttercup Station Cottage',
    localX: -62,
    localZ: 2,
    rotY: Math.PI * 0.48,
    wallHex: 0xfff1d6,
    roofHex: 0xc2543a,
    trimHex: 0x6b442a,
    scale: 0.92,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_2',
    name: 'Rosemary Bakehouse',
    localX: -61,
    localZ: 24,
    rotY: Math.PI * 0.42,
    wallHex: 0xfde2df,
    roofHex: 0x3f5e78,
    trimHex: 0x5c3d2e,
    scale: 0.88,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_3',
    name: 'Willow Lane Little House',
    localX: -24,
    localZ: -2,
    rotY: Math.PI * 0.15,
    wallHex: 0xe6f2e2,
    roofHex: 0xb64b35,
    trimHex: 0x5d4632,
    scale: 0.86,
    hasChimneySmoke: false,
  },
  {
    id: 'cp_cottage_4',
    name: 'Clover Brook Cottage',
    localX: -26,
    localZ: -36,
    rotY: Math.PI * 0.28,
    wallHex: 0xfdf6e4,
    roofHex: 0x4b6e57,
    trimHex: 0x6a4932,
    scale: 0.9,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_5',
    name: 'Lantern Garden Cottage',
    localX: -28,
    localZ: 34,
    rotY: -Math.PI * 0.18,
    wallHex: 0xf8e7c8,
    roofHex: 0x3b5873,
    trimHex: 0x583c2b,
    scale: 0.85,
    hasChimneySmoke: true,
  },
  // East Riverside & Ocean-View Little Cottages
  {
    id: 'cp_cottage_6',
    name: 'Harbour Breeze Little House',
    localX: 28,
    localZ: -18,
    rotY: -Math.PI * 0.42,
    wallHex: 0xe5f0fa,
    roofHex: 0xc2523b,
    trimHex: 0x573d2c,
    scale: 0.9,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_7',
    name: 'Sunbeam Meadow Cottage',
    localX: 48,
    localZ: -12,
    rotY: -Math.PI * 0.56,
    wallHex: 0xfff0cc,
    roofHex: 0x456953,
    trimHex: 0x634530,
    scale: 0.86,
    hasChimneySmoke: false,
  },
  {
    id: 'cp_cottage_8',
    name: 'Seaglass Tea House',
    localX: 30,
    localZ: 14,
    rotY: -Math.PI * 0.35,
    wallHex: 0xf9e6ec,
    roofHex: 0x3c5b75,
    trimHex: 0x5d412e,
    scale: 0.92,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_9',
    name: 'Pebble Creek Cottage',
    localX: 54,
    localZ: 18,
    rotY: -Math.PI * 0.65,
    wallHex: 0xebf4e6,
    roofHex: 0xbe4e38,
    trimHex: 0x664631,
    scale: 0.84,
    hasChimneySmoke: true,
  },
  {
    id: 'cp_cottage_10',
    name: 'Ocean Cove Gatehouse',
    localX: 42,
    localZ: 38,
    rotY: -Math.PI * 0.82,
    wallHex: 0xfcf2dc,
    roofHex: 0x4c687f,
    trimHex: 0x593d2c,
    scale: 0.88,
    hasChimneySmoke: true,
  },
] as const;

const RAW_LITTLE_TREE_COORDS: ReadonlyArray<readonly [number, number, ClassicParkLittleTreeKind, number]> = [
  // West meadow & cottage gardens
  [-68, -10, 'cherry', 0.92],
  [-66, 14, 'park_oak', 0.88],
  [-65, 34, 'cherry', 0.85],
  [-56, -24, 'cypress', 0.95],
  [-54, 38, 'park_oak', 0.84],
  [-36, -16, 'cherry', 0.88],
  [-34, -26, 'cypress', 0.92],
  [-36, 30, 'cherry', 0.86],
  [-32, 42, 'park_oak', 0.84],
  [-20, -14, 'willow', 0.95],
  [-18, 12, 'willow', 0.92],
  [-22, 24, 'cherry', 0.82],
  [-26, 46, 'cypress', 0.88],
  [-18, -40, 'park_oak', 0.86],
  [-36, -54, 'cherry', 0.9],
  // Northern ocean bridge promenade & waterfall garden
  [-34, -66, 'cypress', 0.94],
  [-14, -68, 'cherry', 0.88],
  [16, -64, 'park_oak', 0.86],
  [26, -58, 'cherry', 0.9],
  [46, -56, 'cypress', 0.92],
  // East riverside & ocean-view little cottage lanes
  [18, -32, 'willow', 0.96],
  [22, -6, 'willow', 0.92],
  [20, 22, 'willow', 0.94],
  [38, -28, 'cherry', 0.88],
  [44, -2, 'park_oak', 0.86],
  [40, 24, 'cherry', 0.84],
  [58, -24, 'park_oak', 0.9],
  [64, -4, 'cherry', 0.86],
  [64, 10, 'cypress', 0.92],
  [64, 28, 'park_oak', 0.88],
  [52, 34, 'cherry', 0.85],
  [48, 46, 'cypress', 0.9],
  [30, 46, 'park_oak', 0.84],
  // Southern cove overlook
  [-52, 54, 'cherry', 0.88],
  [-34, 64, 'park_oak', 0.86],
  [36, 66, 'cherry', 0.86],
  [52, 68, 'park_oak', 0.82],
  [-14, 68, 'willow', 0.9],
];

export const CLASSIC_PARK_LITTLE_TREES: readonly ClassicParkLittleTreeSpec[] = RAW_LITTLE_TREE_COORDS.map(
  ([localX, localZ, kind, scale], idx) => ({
    id: `cp_tree_${idx + 1}`,
    localX,
    localZ,
    kind,
    scale,
    yaw: ((idx * 1.6180339) % 1) * Math.PI * 2,
  })
);
