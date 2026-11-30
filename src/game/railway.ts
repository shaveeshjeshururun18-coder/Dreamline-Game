import type {
  StationStop,
  TrainBoardingStatus,
  TrainRoutePlan,
  TrainState,
} from './types';
import { registerRailSamplesForTerrain } from './terrain';
import { normalizeHours } from './timeWeather';
import { DINOSAUR_STATION_APPROX } from './dinosaurIsland';
import { EXHIBITION_STATION_POS } from './exhibitionComplex';
import { DESERT_TRAIN_STATION_APPROX } from './desertOasis';
import {
  DEFAULT_CANAL_CONFIG,
  SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX,
} from './japaneseCanalDistrict';
import {
  ADVENTURE_BRIDGE_END_X,
  ADVENTURE_BRIDGE_START_X,
  ADVENTURE_BRIDGE_TRAIN_LANE_Z,
  sampleAdventureBridgeDeckY,
} from './adventureSkyBridge';

export const SNOW_SUMMIT_RAIL_STATION_APPROX = { x: -100.0, z: -128.0 } as const;

export type RailwayGradeType = 'surface' | 'elevated' | 'sky_bridge' | 'subway_tunnel';

export interface SplinePoint {
  x: number;
  y: number;
  z: number;
  tx: number; // unit tangent x
  tz: number; // unit tangent z
  angle: number; // heading in radians (atan2(tx, tz))
  pitch: number; // vertical climb/descent slope angle in radians (+ = climbing up)
  gradeType: RailwayGradeType;
}

export const DREAMLINE_TRAIN_NAME = 'Dreamline Scenic Express';
export const DREAMLINE_TRAIN_NUMBER = 'DL-402';

/**
 * Control points for the closed scenic railway loop (clockwise).
 * Links all 9 stations in order:
 * 1. ஷவீஷ் ஜெஷுருன் சா (0, 9.6) — Main Blossom Valley Station
 * 2. Pachai Meadow Halt (35.5, 11.8) — Golden Countryside Fields
 * 3. Universal Exhibition Complex (204, 210) — Ocean Showroom & Hangar Island
 * 4. SSJ Dinosaur Island (280, 106) — Offshore Sea Island via Ocean Railway Bridge
 * 5. Neelam Lakeside (56.5, -5.5) — Mirror Lake & Campsite Shore
 * 6. Thendral Malai Halt (-18, -56.2) — Stone Tunnel Foothill Stop
 * 7. Panimalai Snow Summit (-100, -128) — Snow Area Alpine Station (AVS Snow House & Caves!)
 * 8. Thar Desert Oasis (-168, 112) — Thar Golden Desert Oasis & Pyramid Ruins Station!
 * 9. Iceland Express Halt (-46.5, -20.0) — Northwest Glacier Transfer Stop
 */
const CONTROL_POINTS: Array<{ x: number; z: number }> = [
  { x: -16, z: 9.6 },
  { x: 0, z: 9.6 },
  { x: 18, z: 9.8 },
  { x: 38, z: 12.0 },
  { x: 68, z: 24.0 },
  { x: 96, z: 54.0 },
  { x: 122, z: 102.0 },
  { x: 146, z: 158.0 },
  { x: 174, z: 198.0 },
  { x: 204, z: 210.0 }, // Universal Exhibition Complex Ocean Station!
  { x: 246, z: 204.0 },
  { x: 294, z: 188.0 },
  { x: 326, z: 158.0 },
  { x: 344, z: 128.0 }, // Jurassic Park · SSJ Dinosaur Island Station (NW Headland)!
  { x: 356, z: 98.0 },
  { x: 354, z: 72.0 },
  // Grand Sky Adventure Bridge Crossing (East Ocean Sky-Atoll -> 36.5m Sky Peak -> West Entry Arch!)
  { x: 336, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: 280, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: 220, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: 130, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: 40, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: -4, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: -42, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  { x: -76, z: ADVENTURE_BRIDGE_TRAIN_LANE_Z },
  // Clear South Meadow return corridor (passes beneath +7.4m Skyway) -> Neelam Lakeside
  { x: -72, z: 48.0 },
  { x: -18, z: 48.0 },
  { x: 44, z: 42.0 },
  { x: 72, z: 22.0 },
  { x: 66, z: 4.0 },
  { x: 56.5, z: -5.5 },
  { x: 52, z: -26.0 },
  { x: 40, z: -48.0 },
  { x: 16, z: -61.5 },
  { x: -18, z: -56.2 },
  // Northwest Snow Area Extension -> Panimalai Snow Summit Station
  { x: -48, z: -82.0 },
  { x: -80, z: -122.0 },
  { x: -100, z: -128.0 }, // Panimalai Snow Summit Station (AVS Snow House & Caves)
  { x: -134, z: -104.0 },
  { x: -162, z: -56.0 },
  // Western Alpine-to-Desert Corridor -> Thar Golden Desert Oasis Station
  { x: -176, z: 6.0 },
  { x: -178, z: 66.0 },
  { x: -168, z: 112.0 }, // Thar Desert Oasis & Pyramid Ruins Station
  // Scenic Southward Extension to Sakura Horikawa Canal & Joined Expanded Sakura Grand Tunnel!
  { x: -162, z: 152.0 },
  { x: -140, z: 184.0 },
  { x: -94, z: 194.0 },
  { x: -86.2, z: 238.0 },
  { x: -85.4, z: 295.0 }, // Sakura Horikawa Canal Station (Direct World Train ↔ Canal Transfer!)
  { x: -84.6, z: 348.0 }, // Entering Joined & Expanded Sakura Grand Tunnel South Portal!
  { x: -83.4, z: 388.0 }, // Inside Joined & Expanded Sakura Grand Tunnel (Alongside Indian, Maglev & Shinkansen!)
  { x: -82.4, z: 422.0 }, // Exiting Joined & Expanded Sakura Grand Tunnel North Portal!
  { x: -62.0, z: 426.0 },
  { x: -53.0, z: 372.0 },
  { x: -55.0, z: 295.0 },
  { x: -60.0, z: 214.0 },
  { x: -84, z: 156.0 },
  { x: -124, z: 136.0 },
  { x: -136, z: 96.0 },
  { x: -140, z: 48.0 },
  { x: -134, z: 6.0 },
  { x: -104, z: -16.0 },
  { x: -70, z: -24.0 },
  { x: -48, z: -20.0 }, // Iceland Express Halt
  { x: -44, z: 3.5 },
  { x: -30, z: 9.2 },
];

function catmullRom(p0: number, p1: number, p2: number, p3: number, t: number): number {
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

const TABLE_SIZE = 3000;

interface LutEntry {
  x: number;
  z: number;
  arcLen: number;
}

const rawSamples: LutEntry[] = [];
let totalLength = 0;

(function buildRailLut() {
  const n = CONTROL_POINTS.length;
  let prevX = 0;
  let prevZ = 0;
  for (let i = 0; i <= TABLE_SIZE; i++) {
    const u = (i / TABLE_SIZE) * n;
    const seg = Math.floor(u) % n;
    const localT = u - Math.floor(u);

    const p0 = CONTROL_POINTS[(seg - 1 + n) % n];
    const p1 = CONTROL_POINTS[seg];
    const p2 = CONTROL_POINTS[(seg + 1) % n];
    const p3 = CONTROL_POINTS[(seg + 2) % n];

    const x = catmullRom(p0.x, p1.x, p2.x, p3.x, localT);
    const z = catmullRom(p0.z, p1.z, p2.z, p3.z, localT);

    if (i > 0) {
      totalLength += Math.hypot(x - prevX, z - prevZ);
    }
    rawSamples.push({ x, z, arcLen: totalLength });
    prevX = x;
    prevZ = z;
  }

  const terrainSamples = [];
  for (let i = 0; i < TABLE_SIZE; i += 4) {
    terrainSamples.push({ x: rawSamples[i].x, z: rawSamples[i].z });
  }
  registerRailSamplesForTerrain(terrainSamples);
})();

export const RAILWAY_TOTAL_LENGTH = totalLength;

export function wrapT(t: number): number {
  const r = t % 1;
  return r < 0 ? r + 1 : r;
}

export function forwardDeltaT(fromT: number, toT: number): number {
  const d = wrapT(toT) - wrapT(fromT);
  return d >= 0 ? d : d + 1;
}

function smooth01(x: number): number {
  const c = Math.max(0, Math.min(1, x));
  return c * c * (3 - 2 * c);
}

// Continuous real-life combined Surface + Elevated Sky Viaduct + Grand Sky Adventure Bridge (36.5m!) + Underground Metro Subway Tunnel ranges (computed after STATIONS)
let ELEVATED_START_T = 0.048;
let ELEVATED_END_T = 0.118;
let SKY_BRIDGE_START_T = 0.30;
let SKY_BRIDGE_END_T = 0.48;
let SAKURA_CANAL_START_T = 0.72;
let SAKURA_CANAL_END_T = 0.785;
let SUBWAY_START_T = 0.825;
let SUBWAY_END_T = 0.935;

function sampleRawXZ(tNormalized: number): { x: number; z: number } {
  const t = wrapT(tNormalized);
  const targetLen = t * totalLength;
  let lo = 0;
  let hi = TABLE_SIZE;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (rawSamples[mid].arcLen <= targetLen) lo = mid;
    else hi = mid;
  }
  const a = rawSamples[lo];
  const b = rawSamples[hi];
  const span = Math.max(1e-6, b.arcLen - a.arcLen);
  const f = (targetLen - a.arcLen) / span;
  return {
    x: a.x + (b.x - a.x) * f,
    z: a.z + (b.z - a.z) * f,
  };
}

export function getRailwayGradeProfile(tNormalized: number): {
  y: number;
  gradeType: RailwayGradeType;
} {
  const t = wrapT(tNormalized);
  // 1. Real-Life Elevated Sky Viaduct (+7.4m above countryside/coast between Pachai Meadow & Exhibition)
  if (t >= ELEVATED_START_T && t <= ELEVATED_END_T) {
    const span = ELEVATED_END_T - ELEVATED_START_T;
    const u = (t - ELEVATED_START_T) / span;
    const rampUp = smooth01(u / 0.24);
    const rampDown = smooth01((1 - u) / 0.24);
    const factor = Math.min(rampUp, rampDown);
    const y = 0.14 + factor * 7.26;
    return { y, gradeType: y > 0.65 ? 'elevated' : 'surface' };
  }

  // 2. Grand Sky Adventure Suspension Bridge Crossing (climbs smoothly up to 36.5m Peak over 3 Oceans!)
  if (t >= SKY_BRIDGE_START_T && t <= SKY_BRIDGE_END_T) {
    const pos = sampleRawXZ(t);
    const deckY = sampleAdventureBridgeDeckY(pos.x);
    const span = Math.max(1e-5, SKY_BRIDGE_END_T - SKY_BRIDGE_START_T);
    const u = (t - SKY_BRIDGE_START_T) / span;
    const edgeBlend = Math.min(smooth01(u / 0.045), smooth01((1 - u) / 0.045));
    const y = 0.14 + (deckY - 0.14 + 0.08) * edgeBlend;
    return { y, gradeType: y > 0.85 ? 'sky_bridge' : 'surface' };
  }

  // 2b. Joined Sakura Horikawa Canal & Expanded Sakura Grand Tunnel Corridor (smoothly rides flush on canal deckY + 0.32m!)
  if (t >= SAKURA_CANAL_START_T && t <= SAKURA_CANAL_END_T) {
    const span = Math.max(1e-5, SAKURA_CANAL_END_T - SAKURA_CANAL_START_T);
    const u = (t - SAKURA_CANAL_START_T) / span;
    const rampUp = smooth01(u / 0.16);
    const rampDown = smooth01((1 - u) / 0.16);
    const factor = Math.min(rampUp, rampDown);
    const targetRailY = DEFAULT_CANAL_CONFIG.deckY + 0.32;
    const y = 0.14 + factor * (targetRailY - 0.14);
    return { y, gradeType: 'surface' };
  }

  // 3. Real-Life Underground Metro Subway Tunnel (-7.2m beneath western corridor between Thar Desert & Iceland Halt)
  if (t >= SUBWAY_START_T && t <= SUBWAY_END_T) {
    const span = SUBWAY_END_T - SUBWAY_START_T;
    const u = (t - SUBWAY_START_T) / span;
    const rampDown = smooth01(u / 0.22);
    const rampUp = smooth01((1 - u) / 0.22);
    const factor = Math.min(rampDown, rampUp);
    const y = 0.14 - factor * 7.34;
    return { y, gradeType: y < -0.45 ? 'subway_tunnel' : 'surface' };
  }

  return { y: 0.14, gradeType: 'surface' };
}

export function getCombinedRailSectionT(
  section: 'surface' | 'elevated' | 'sky_bridge' | 'subway'
): number {
  if (section === 'elevated') {
    return wrapT(ELEVATED_START_T + (ELEVATED_END_T - ELEVATED_START_T) * 0.14);
  }
  if (section === 'sky_bridge') {
    return wrapT(SKY_BRIDGE_START_T + (SKY_BRIDGE_END_T - SKY_BRIDGE_START_T) * 0.38);
  }
  if (section === 'subway') {
    return wrapT(SUBWAY_START_T + (SUBWAY_END_T - SUBWAY_START_T) * 0.14);
  }
  return STATIONS[0]?.splineT ?? 0;
}

export function getSubwayTunnelPlatformT(): number {
  return wrapT((SUBWAY_START_T + SUBWAY_END_T) * 0.5);
}

export function getSkyBridgeRailRange(): { startT: number; endT: number } {
  return { startT: SKY_BRIDGE_START_T, endT: SKY_BRIDGE_END_T };
}

export function sampleRailway(tNormalized: number): SplinePoint {
  const t = wrapT(tNormalized);
  const targetLen = t * totalLength;

  let lo = 0;
  let hi = TABLE_SIZE;
  while (lo < hi - 1) {
    const mid = (lo + hi) >> 1;
    if (rawSamples[mid].arcLen <= targetLen) lo = mid;
    else hi = mid;
  }

  const a = rawSamples[lo];
  const b = rawSamples[hi];
  const span = Math.max(1e-6, b.arcLen - a.arcLen);
  const f = (targetLen - a.arcLen) / span;
  const x = a.x + (b.x - a.x) * f;
  const z = a.z + (b.z - a.z) * f;

  const idxNext = (lo + 2) % TABLE_SIZE;
  const idxPrev = (lo - 2 + TABLE_SIZE) % TABLE_SIZE;
  const dx = rawSamples[idxNext].x - rawSamples[idxPrev].x;
  const dz = rawSamples[idxNext].z - rawSamples[idxPrev].z;
  const len = Math.max(1e-6, Math.hypot(dx, dz));
  const tx = dx / len;
  const tz = dz / len;

  const grade = getRailwayGradeProfile(t);
  const dtStep = 0.0018;
  const yAhead = getRailwayGradeProfile(t + dtStep).y;
  const yBehind = getRailwayGradeProfile(t - dtStep).y;
  const ds = Math.max(0.5, 2 * dtStep * totalLength);
  const pitch = Math.atan2(yAhead - yBehind, ds);

  return {
    x,
    y: grade.y,
    z,
    tx,
    tz,
    angle: Math.atan2(tx, tz),
    pitch,
    gradeType: grade.gradeType,
  };
}

export function findClosestSplineT(targetX: number, targetZ: number): number {
  let bestIdx = 0;
  let bestDistSq = Infinity;
  for (let i = 0; i < TABLE_SIZE; i++) {
    const p = rawSamples[i];
    const dSq = (p.x - targetX) ** 2 + (p.z - targetZ) ** 2;
    if (dSq < bestDistSq) {
      bestDistSq = dSq;
      bestIdx = i;
    }
  }
  return rawSamples[bestIdx].arcLen / totalLength;
}

function makeStationStop(
  id: string,
  name: string,
  jpName: string,
  regionTag: string,
  approxX: number,
  approxZ: number,
  platformSide: 1 | -1,
  connectsToIceland = false,
  isDinosaurIsland = false
): StationStop {
  const splineT = findClosestSplineT(approxX, approxZ);
  const sample = sampleRailway(splineT);
  const nx = -sample.tz * platformSide;
  const nz = sample.tx * platformSide;
  const offset = 4.4;
  return {
    id,
    name,
    jpName,
    regionTag,
    connectsToIceland,
    isDinosaurIsland,
    splineT,
    platformSide,
    worldX: sample.x,
    worldZ: sample.z,
    platformX: sample.x + nx * offset,
    platformZ: sample.z + nz * offset,
    tangentAngle: sample.angle,
  };
}

export const STATIONS: StationStop[] = [
  makeStationStop(
    'sakuragawa_station',
    'ஷவீஷ் ஜெஷுருன் சா',
    'ஷவீஷ் ஜெஷுருன் சா நிலையம்',
    'Blossom Valley',
    0,
    9.6,
    1
  ),
  makeStationStop(
    'pachai_meadow_halt',
    'Pachai Meadow Halt',
    'பச்சை வயல் நிறுத்தம்',
    'Green Countryside',
    35.5,
    11.8,
    1
  ),
  makeStationStop(
    'exhibition_complex_station',
    'Universal Exhibition Complex',
    'உலக போக்குவரத்து கண்காட்சி',
    'Ocean Showroom · Hangar & Marina',
    EXHIBITION_STATION_POS.x,
    EXHIBITION_STATION_POS.z,
    1
  ),
  makeStationStop(
    'dinosaur_island_station',
    'SSJ Dinosaur Island',
    'டைனோசர் தீவு நிலையம்',
    'Sea Island · T-Rex Arena',
    DINOSAUR_STATION_APPROX.x,
    DINOSAUR_STATION_APPROX.z,
    1,
    false,
    true
  ),
  makeStationStop(
    'aomizu_lakeside',
    'Neelam Lakeside',
    'நீலம் ஏரி',
    'Lake & Campsite',
    56.5,
    -5.5,
    -1
  ),
  makeStationStop(
    'kaze_no_oka',
    'Thendral Malai Halt',
    'தென்றல் மலை',
    'Tunnel Foothills',
    -18,
    -56.2,
    -1
  ),
  makeStationStop(
    'panimalai_snow_station',
    'Panimalai Snow Summit',
    'பனிமலை சிகரம் நிலையம்',
    'Snow Area · AVS & Caves',
    SNOW_SUMMIT_RAIL_STATION_APPROX.x,
    SNOW_SUMMIT_RAIL_STATION_APPROX.z,
    -1,
    true
  ),
  makeStationStop(
    'thar_desert_station',
    'Thar Desert Oasis',
    'பாலைவன சோலை நிலையம்',
    'Golden Dunes & Pyramid',
    DESERT_TRAIN_STATION_APPROX.x,
    DESERT_TRAIN_STATION_APPROX.z,
    1
  ),
  makeStationStop(
    'sakura_canal_station',
    'Sakura Horikawa Canal',
    'சகுரா ஹோரிகாவா கால்வாய்',
    'Blossom Canal & Boats',
    SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x,
    SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z,
    1
  ),
  makeStationStop(
    'iceland_gateway',
    'Iceland Express Halt',
    'ஐஸ்லாந்து நுழைவு',
    'Iceland Glacier Transfer',
    -47.5,
    -18.0,
    1,
    true
  ),
].sort((a, b) => a.splineT - b.splineT);

// Dynamically anchor Elevated Sky Viaduct (between Pachai Meadow & Exhibition) and Underground Metro Subway Tunnel (between Sakura Horikawa Canal & Iceland Halt)
// so all 10 stations stay cleanly level at surface platform elevation y = 0.14m!
(function calibrateCombinedRailGrades() {
  const pachai = STATIONS.find((s) => s.id === 'pachai_meadow_halt');
  const exhibition = STATIONS.find((s) => s.id === 'exhibition_complex_station');
  if (pachai && exhibition && exhibition.splineT > pachai.splineT + 0.05) {
    const span = exhibition.splineT - pachai.splineT;
    ELEVATED_START_T = pachai.splineT + span * 0.14;
    ELEVATED_END_T = pachai.splineT + span * 0.68;
  }
  const sakuraCanal = STATIONS.find((s) => s.id === 'sakura_canal_station');
  const tharDesert = STATIONS.find((s) => s.id === 'thar_desert_station');
  const iceland = STATIONS.find((s) => s.id === 'iceland_gateway');
  if (sakuraCanal && tharDesert && iceland) {
    // Anchor Sakura Horikawa Canal & Joined Expanded Sakura Grand Tunnel corridor (z >= 208 through z <= 424 on East Bank)
    let sakFirstT = -1;
    let sakLastT = -1;
    for (let i = 0; i <= TABLE_SIZE; i++) {
      const tt = rawSamples[i].arcLen / totalLength;
      if (tt <= tharDesert.splineT || tt >= iceland.splineT) continue;
      const p = rawSamples[i];
      if (p.z >= 206 && p.x <= -66 && p.x >= -104) {
        if (sakFirstT < 0) sakFirstT = tt;
        sakLastT = tt;
      }
    }
    if (sakFirstT > 0 && sakLastT > sakFirstT) {
      SAKURA_CANAL_START_T = Math.max(tharDesert.splineT + 0.008, sakFirstT - 0.009);
      SAKURA_CANAL_END_T = Math.min(iceland.splineT - 0.06, sakLastT + 0.012);
    }
    const postSakuraStart = Math.max(sakuraCanal.splineT, SAKURA_CANAL_END_T + 0.012);
    if (iceland.splineT > postSakuraStart + 0.03) {
      const span = iceland.splineT - postSakuraStart;
      SUBWAY_START_T = postSakuraStart + span * 0.14;
      SUBWAY_END_T = postSakuraStart + span * 0.82;
    }
  }

  // Dynamically anchor Grand Sky Adventure Bridge span (East Entry 336 -> West Entry -76 at z = 62.35)
  const dino = STATIONS.find((s) => s.id === 'dinosaur_island_station');
  const lakeside = STATIONS.find((s) => s.id === 'aomizu_lakeside');
  if (dino && lakeside && lakeside.splineT > dino.splineT) {
    let firstT = -1;
    let lastT = -1;
    for (let i = 0; i <= TABLE_SIZE; i++) {
      const tt = rawSamples[i].arcLen / totalLength;
      if (tt <= dino.splineT || tt >= lakeside.splineT) continue;
      const p = rawSamples[i];
      if (
        p.x >= ADVENTURE_BRIDGE_START_X - 1.5 &&
        p.x <= ADVENTURE_BRIDGE_END_X + 1.5 &&
        Math.abs(p.z - ADVENTURE_BRIDGE_TRAIN_LANE_Z) < 3.6
      ) {
        if (firstT < 0) firstT = tt;
        lastT = tt;
      }
    }
    if (firstT > 0 && lastT > firstT) {
      SKY_BRIDGE_START_T = firstT;
      SKY_BRIDGE_END_T = lastT;
    }
  }
})();

export const CROSSING_POINT = sampleRailway(findClosestSplineT(-25, 9.4));

export const TRAIN_CRUISE_MPS = 18.5;
export const TRAIN_DRIVER_MAX_MPS = 26.5; // ~95 km/h top speed in manual Driver Mode
export const TRAIN_DRIVER_MAX_REVERSE_MPS = -9.0; // ~32 km/h gentle reverse
export const TRAIN_MAX_SPEED_T = TRAIN_CRUISE_MPS / RAILWAY_TOTAL_LENGTH;
export const STATION_DWELL_SECONDS = 12.0;
export const APPROACH_DISTANCE_M = 34.0;
export const APPROACH_DISTANCE_T = APPROACH_DISTANCE_M / RAILWAY_TOTAL_LENGTH;

/**
 * Returns all upcoming station indices in clockwise route order starting right after originIndex.
 */
export function getOrderedUpcomingStations(originIndex: number): number[] {
  const n = STATIONS.length;
  const list: number[] = [];
  for (let offset = 1; offset < n; offset++) {
    list.push((originIndex + offset) % n);
  }
  return list;
}

/**
 * Computes total forward track distance (meters) from station A to station B along the closed loop.
 */
export function getTrackDistanceBetweenStations(fromIndex: number, toIndex: number): number {
  if (fromIndex === toIndex) return RAILWAY_TOTAL_LENGTH;
  const dt = forwardDeltaT(STATIONS[fromIndex].splineT, STATIONS[toIndex].splineT);
  return dt * RAILWAY_TOTAL_LENGTH;
}

/**
 * Builds a validated, single-source-of-truth TrainRoutePlan from player-selected stops & destination.
 * - Intermediate stops AFTER the destination are automatically excluded.
 * - The destination is always included as the final entry of `selectedStopIndices`.
 */
export function createTrainRoutePlan(
  originStationIndex: number,
  chosenIntermediateIndices: number[],
  destinationIndex: number,
  currentTimeHours: number
): TrainRoutePlan {
  const orderedAll = getOrderedUpcomingStations(originStationIndex);
  const destPos = orderedAll.indexOf(destinationIndex);
  const validDestPos = destPos >= 0 ? destPos : orderedAll.length - 1;
  const validDestinationIndex = orderedAll[validDestPos];

  // Stations from origin -> destination along the loop (inclusive of destination)
  const allUpcomingIndices = orderedAll.slice(0, validDestPos + 1);
  const chosenSet = new Set(chosenIntermediateIndices);
  chosenSet.add(validDestinationIndex);

  const selectedStopIndices = allUpcomingIndices.filter((idx) => chosenSet.has(idx));
  const totalRouteMeters = getTrackDistanceBetweenStations(
    originStationIndex,
    validDestinationIndex
  );

  // Estimate travel minutes in-world (each intermediate stop adds gentle dwell time)
  const intermediateCount = Math.max(0, selectedStopIndices.length - 1);
  const travelSeconds = totalRouteMeters / (TRAIN_CRUISE_MPS * 0.84) + intermediateCount * (STATION_DWELL_SECONDS + 3.5);
  // Map real travel seconds to scenic timetable minutes (minimum +4 min, scaled smoothly)
  const timetableMinutes = Math.max(4, Math.round(travelSeconds * 0.45));
  const departureTimeHours = normalizeHours(currentTimeHours);
  const estimatedArrivalTimeHours = normalizeHours(currentTimeHours + timetableMinutes / 60);

  const includesIcelandTransfer = selectedStopIndices.some(
    (idx) => STATIONS[idx]?.connectsToIceland
  );

  return {
    id: `RT-${originStationIndex}-${validDestinationIndex}-${selectedStopIndices.join('')}-${Math.round(currentTimeHours * 100)}`,
    originStationIndex,
    selectedStopIndices,
    destinationIndex: validDestinationIndex,
    allUpcomingIndices,
    visitedStopIndices: [],
    skippedStopIndices: [],
    status: 'active',
    departureTimeHours,
    estimatedArrivalTimeHours,
    totalRouteMeters,
    remainingMeters: totalRouteMeters,
    includesIcelandTransfer,
  };
}

function computeBoardingStatus(
  phase: TrainState['phase'],
  doorOpen: number,
  dwellTimer: number,
  dwellHold: boolean
): TrainBoardingStatus {
  if (phase === 'approaching') return 'arriving';
  if (phase === 'departing') return 'departing';
  if (phase === 'stopped') {
    if (dwellHold) return 'waiting';
    if (doorOpen >= 0.35 && dwellTimer < STATION_DWELL_SECONDS - 2.2) return 'boarding';
    return 'departing';
  }
  return 'in_transit';
}

export function createInitialTrainState(): TrainState {
  const sakuragawaIdx = STATIONS.findIndex((s) => s.id === 'sakuragawa_station');
  const stopIdx = sakuragawaIdx >= 0 ? sakuragawaIdx : 0;
  const startT = wrapT(STATIONS[stopIdx].splineT - 0.008);
  const sample = sampleRailway(startT);

  return {
    trainName: DREAMLINE_TRAIN_NAME,
    trainNumber: DREAMLINE_TRAIN_NUMBER,
    t: startT,
    speed: TRAIN_MAX_SPEED_T * 0.36,
    speedKmh: Math.round(TRAIN_CRUISE_MPS * 0.36 * 3.6),
    phase: 'approaching',
    boardingStatus: 'arriving',
    doorOpen: 0,
    dwellTimer: 0,
    dwellHold: false,
    currentStationIndex: (stopIdx - 1 + STATIONS.length) % STATIONS.length,
    nextStationIndex: stopIdx,
    etaSeconds: 0.9,
    worldX: sample.x,
    worldZ: sample.z,
    heading: sample.angle,
    routePlan: null,
    lastPassedStationIndex: null,
    journeyProgress: 0,
    callTarget: null,
  };
}

/**
 * Dispatches the Dreamline Scenic Express directly to ANY point along the railway track
 * nearest to (playerX, playerZ)! If the train is far around the loop (> 150m away),
 * smartly brings it onto the approach (~92m behind) so the player watches it round the curve
 * and pull up smoothly within ~5 seconds anywhere on the track!
 */
export function callTrainToTrackPosition(
  state: TrainState,
  playerX: number,
  playerZ: number,
  label = 'Trackside Pickup'
): TrainState {
  const targetT = findClosestSplineT(playerX, playerZ);
  const targetSample = sampleRailway(targetT);
  let nextT = state.t;
  const currentFwdM = forwardDeltaT(state.t, targetT) * RAILWAY_TOTAL_LENGTH;

  if (currentFwdM > 155 || currentFwdM < 8) {
    const approachOffsetT = Math.min(0.08, 92 / RAILWAY_TOTAL_LENGTH);
    nextT = wrapT(targetT - approachOffsetT);
  }

  const startSample = sampleRailway(nextT);
  const distM = forwardDeltaT(nextT, targetT) * RAILWAY_TOTAL_LENGTH;
  const dispatchMps = TRAIN_CRUISE_MPS * 1.28;
  const speedT = dispatchMps / RAILWAY_TOTAL_LENGTH;

  return {
    ...state,
    t: nextT,
    speed: speedT,
    speedKmh: Math.round(dispatchMps * 3.6),
    phase: distM <= APPROACH_DISTANCE_M ? 'approaching' : 'cruising',
    boardingStatus: distM <= APPROACH_DISTANCE_M ? 'arriving' : 'in_transit',
    doorOpen: 0,
    dwellTimer: 0,
    dwellHold: false,
    worldX: startSample.x,
    worldZ: startSample.z,
    heading: startSample.angle,
    etaSeconds: distM / Math.max(4, dispatchMps),
    callTarget: {
      t: targetT,
      worldX: targetSample.x,
      worldZ: targetSample.z,
      label,
      arrived: false,
    },
  };
}

/**
 * Applies a player-confirmed route plan to the train state and prepares smooth departure.
 */
export function applyTrainRoutePlan(
  state: TrainState,
  routePlan: TrainRoutePlan
): TrainState {
  const firstSelectedStop = routePlan.selectedStopIndices[0] ?? routePlan.destinationIndex;
  const nextDwellTimer =
    state.phase === 'stopped' ? Math.max(state.dwellTimer, STATION_DWELL_SECONDS - 1.35) : state.dwellTimer;

  return {
    ...state,
    routePlan: {
      ...routePlan,
      visitedStopIndices: [...routePlan.visitedStopIndices],
      skippedStopIndices: [...routePlan.skippedStopIndices],
    },
    nextStationIndex: firstSelectedStop,
    dwellHold: false,
    dwellTimer: nextDwellTimer,
    lastPassedStationIndex: null,
    journeyProgress: 0,
    boardingStatus: computeBoardingStatus(state.phase, state.doorOpen, nextDwellTimer, false),
  };
}

function didPassSplineT(prevT: number, nextT: number, targetT: number): boolean {
  const step = forwardDeltaT(prevT, nextT);
  if (step <= 0 || step > 0.25) return false;
  const distToTarget = forwardDeltaT(prevT, targetT);
  return distToTarget > 1e-6 && distToTarget <= step + 1e-6;
}

export function stepTrainState(state: TrainState, dt: number): TrainState {
  const clampedDt = Math.min(Math.max(dt, 0), 0.1);
  let {
    t,
    speed,
    phase,
    doorOpen,
    dwellTimer,
    dwellHold,
    currentStationIndex,
    nextStationIndex,
    lastPassedStationIndex,
  } = state;

  let routePlan: TrainRoutePlan | null = state.routePlan
    ? {
        ...state.routePlan,
        selectedStopIndices: [...state.routePlan.selectedStopIndices],
        allUpcomingIndices: [...state.routePlan.allUpcomingIndices],
        visitedStopIndices: [...state.routePlan.visitedStopIndices],
        skippedStopIndices: [...state.routePlan.skippedStopIndices],
      }
    : null;

  const prevT = t;
  let callTarget = state.callTarget ? { ...state.callTarget } : null;

  // Priority: Live Trackside Train Call ("Come for me anywhere on the track!")
  if (callTarget) {
    if (callTarget.arrived) {
      speed = 0;
      phase = 'stopped';
      dwellHold = true;
      doorOpen = Math.min(1, doorOpen + clampedDt * 1.45);
      const sample = sampleRailway(t);
      return {
        ...state,
        t,
        speed: 0,
        speedKmh: 0,
        phase: 'stopped',
        boardingStatus: doorOpen >= 0.35 ? 'boarding' : 'waiting',
        doorOpen,
        dwellTimer: 0,
        dwellHold: true,
        etaSeconds: 0,
        worldX: sample.x,
        worldZ: sample.z,
        heading: sample.angle,
        callTarget,
      };
    }

    const distCallT = forwardDeltaT(t, callTarget.t);
    const distCallM = distCallT * RAILWAY_TOTAL_LENGTH;
    doorOpen = Math.max(0, doorOpen - clampedDt * 2.2);

    if (distCallM <= 0.65) {
      t = callTarget.t;
      speed = 0;
      phase = 'stopped';
      dwellHold = true;
      callTarget.arrived = true;
      doorOpen = Math.min(1, doorOpen + clampedDt * 1.5);
    } else if (distCallM <= APPROACH_DISTANCE_M) {
      phase = 'approaching';
      const desiredMps = Math.max(
        1.5,
        Math.sqrt(Math.max(0, distCallM) / APPROACH_DISTANCE_M) * (TRAIN_CRUISE_MPS * 1.25)
      );
      const desiredT = desiredMps / RAILWAY_TOTAL_LENGTH;
      speed = speed + (desiredT - speed) * Math.min(1, clampedDt * 5.0);
      const stepT = speed * clampedDt;
      if (stepT >= distCallT) {
        t = callTarget.t;
        speed = 0;
        phase = 'stopped';
        dwellHold = true;
        callTarget.arrived = true;
      } else {
        t = wrapT(t + stepT);
      }
    } else {
      phase = 'cruising';
      const desiredT = (TRAIN_CRUISE_MPS * 1.32) / RAILWAY_TOTAL_LENGTH;
      speed = speed + (desiredT - speed) * Math.min(1, clampedDt * 3.0);
      const stepT = speed * clampedDt;
      if (stepT >= distCallT) {
        t = callTarget.t;
        speed = 0;
        phase = 'stopped';
        dwellHold = true;
        callTarget.arrived = true;
      } else {
        t = wrapT(t + stepT);
      }
    }

    const sample = sampleRailway(t);
    const remM = forwardDeltaT(t, callTarget.t) * RAILWAY_TOTAL_LENGTH;
    const speedMps = speed * RAILWAY_TOTAL_LENGTH;
    return {
      ...state,
      t,
      speed,
      speedKmh: Math.round(speedMps * 3.6),
      phase,
      boardingStatus: callTarget.arrived
        ? doorOpen >= 0.35
          ? 'boarding'
          : 'waiting'
        : phase === 'approaching'
          ? 'arriving'
          : 'in_transit',
      doorOpen,
      dwellTimer: 0,
      dwellHold,
      etaSeconds: callTarget.arrived ? 0 : remM / Math.max(3.5, speedMps),
      worldX: sample.x,
      worldZ: sample.z,
      heading: sample.angle,
      callTarget,
    };
  }

  const nextStation = STATIONS[nextStationIndex] ?? STATIONS[0];
  const distToNextT = forwardDeltaT(t, nextStation.splineT);
  const distToNextM = distToNextT * RAILWAY_TOTAL_LENGTH;

  if (phase === 'stopped') {
    speed = 0;
    if (dwellHold) {
      // Hold patiently with doors open while the player selects stations on the route screen
      doorOpen = Math.min(1, doorOpen + clampedDt * 1.4);
    } else if (routePlan && routePlan.status === 'completed') {
      // At final destination: keep doors open comfortably until player exits or picks a new route
      doorOpen = Math.min(1, doorOpen + clampedDt * 1.3);
      dwellTimer = Math.min(STATION_DWELL_SECONDS * 0.5, dwellTimer + clampedDt);
    } else {
      dwellTimer += clampedDt;
      if (dwellTimer < STATION_DWELL_SECONDS - 1.5) {
        doorOpen = Math.min(1, doorOpen + clampedDt * 1.15);
      } else {
        doorOpen = Math.max(0, doorOpen - clampedDt * 1.15);
      }
      if (dwellTimer >= STATION_DWELL_SECONDS) {
        doorOpen = 0;
        dwellTimer = 0;
        phase = 'departing';

        if (routePlan && routePlan.status === 'active') {
          // Depart from currentStationIndex toward the NEXT unvisited player-selected stop
          const remainingStops = routePlan.selectedStopIndices.filter(
            (idx) => !routePlan!.visitedStopIndices.includes(idx) && idx !== currentStationIndex
          );
          if (remainingStops.length > 0) {
            nextStationIndex = remainingStops[0];
          } else {
            nextStationIndex = (currentStationIndex + 1) % STATIONS.length;
          }
        } else {
          currentStationIndex = nextStationIndex;
          nextStationIndex = (currentStationIndex + 1) % STATIONS.length;
        }
      }
    }
  } else if (phase === 'departing') {
    doorOpen = Math.max(0, doorOpen - clampedDt * 1.8);
    const accel = TRAIN_MAX_SPEED_T * 0.34;
    speed = Math.min(TRAIN_MAX_SPEED_T, speed + accel * clampedDt);
    t = wrapT(t + speed * clampedDt);
    if (distToNextT <= APPROACH_DISTANCE_T) {
      phase = 'approaching';
    } else if (speed >= TRAIN_MAX_SPEED_T * 0.96) {
      phase = 'cruising';
    }
  } else if (phase === 'cruising') {
    doorOpen = 0;
    speed = speed + (TRAIN_MAX_SPEED_T - speed) * Math.min(1, clampedDt * 2.2);
    t = wrapT(t + speed * clampedDt);
    if (distToNextT <= APPROACH_DISTANCE_T) {
      phase = 'approaching';
    }
  } else if (phase === 'approaching') {
    doorOpen = 0;
    const desiredMps = Math.max(
      1.3,
      Math.sqrt(Math.max(0, distToNextM) / APPROACH_DISTANCE_M) * TRAIN_CRUISE_MPS
    );
    const desiredT = desiredMps / RAILWAY_TOTAL_LENGTH;
    speed = speed + (desiredT - speed) * Math.min(1, clampedDt * 4.5);
    const stepT = speed * clampedDt;

    if (stepT >= distToNextT || distToNextM < 0.45) {
      t = nextStation.splineT;
      speed = 0;
      phase = 'stopped';
      dwellTimer = 0;
      currentStationIndex = nextStationIndex;

      if (routePlan && routePlan.status === 'active') {
        if (!routePlan.visitedStopIndices.includes(currentStationIndex)) {
          routePlan.visitedStopIndices.push(currentStationIndex);
        }
        if (currentStationIndex === routePlan.destinationIndex) {
          routePlan.status = 'completed';
          routePlan.remainingMeters = 0;
        }
      }
    } else {
      t = wrapT(t + stepT);
    }
  }

  // Record any unselected stations smoothly passed at cruising speed without stopping!
  if (routePlan && routePlan.status === 'active' && phase !== 'stopped') {
    for (const stIdx of routePlan.allUpcomingIndices) {
      if (
        !routePlan.selectedStopIndices.includes(stIdx) &&
        !routePlan.skippedStopIndices.includes(stIdx)
      ) {
        if (didPassSplineT(prevT, t, STATIONS[stIdx].splineT)) {
          routePlan.skippedStopIndices.push(stIdx);
          lastPassedStationIndex = stIdx;
        }
      }
    }
  }

  // Compute accurate journey progress for ticket + HUD synchronization
  let journeyProgress = state.journeyProgress;
  if (routePlan) {
    if (routePlan.status === 'completed') {
      journeyProgress = 1;
      routePlan.remainingMeters = 0;
    } else {
      const destT = STATIONS[routePlan.destinationIndex].splineT;
      const remMeters = forwardDeltaT(t, destT) * RAILWAY_TOTAL_LENGTH;
      // Avoid wrap spike at exact origin before leaving
      const clampedRem = Math.min(routePlan.totalRouteMeters, remMeters);
      routePlan.remainingMeters = clampedRem;
      journeyProgress =
        routePlan.totalRouteMeters > 1
          ? Math.max(0, Math.min(1, 1 - clampedRem / routePlan.totalRouteMeters))
          : 0;
    }
  } else {
    journeyProgress = 0;
  }

  const sample = sampleRailway(t);
  const finalNextDistM =
    forwardDeltaT(t, (STATIONS[nextStationIndex] ?? STATIONS[0]).splineT) * RAILWAY_TOTAL_LENGTH;
  const speedMps = speed * RAILWAY_TOTAL_LENGTH;
  const etaSeconds =
    phase === 'stopped'
      ? dwellHold || routePlan?.status === 'completed'
        ? 0
        : Math.max(0, STATION_DWELL_SECONDS - dwellTimer)
      : finalNextDistM / Math.max(2.5, speedMps > 1 ? speedMps : TRAIN_CRUISE_MPS * 0.65);

  const boardingStatus = computeBoardingStatus(phase, doorOpen, dwellTimer, dwellHold);

  return {
    trainName: state.trainName,
    trainNumber: state.trainNumber,
    t,
    speed,
    speedKmh: Math.round(speedMps * 3.6),
    phase,
    boardingStatus,
    doorOpen,
    dwellTimer,
    dwellHold,
    currentStationIndex,
    nextStationIndex,
    etaSeconds,
    worldX: sample.x,
    worldZ: sample.z,
    heading: sample.angle,
    routePlan,
    lastPassedStationIndex,
    journeyProgress,
  };
}

export function findNearbyStationIndex(playerX: number, playerZ: number, radius = 16.5): number | null {
  let bestIdx: number | null = null;
  let bestDist = radius;
  for (let i = 0; i < STATIONS.length; i++) {
    const st = STATIONS[i];
    const d = Math.hypot(playerX - st.platformX, playerZ - st.platformZ);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function canBoardTrain(
  train: TrainState,
  playerX: number,
  playerZ: number
): boolean {
  if (train.phase !== 'stopped' || train.doorOpen < 0.35) return false;
  const dist = Math.hypot(playerX - train.worldX, playerZ - train.worldZ);
  return dist < 14.5;
}

export function getDisembarkPosition(train: TrainState): { x: number; z: number; heading: number } {
  const station = STATIONS[train.currentStationIndex] ?? STATIONS[0];
  return {
    x: station.platformX,
    z: station.platformZ,
    heading: station.tangentAngle + Math.PI * 0.5 * station.platformSide,
  };
}

/**
 * Manual Train Driver Mode physics along the curved DREAMLINE railway loop.
 * Supports smooth forward throttle (up to ~95 km/h), gentle reverse, emergency brake,
 * automatic nearest-station tracking, and manual door control when stopped!
 */
export type TrainDriverNotch = -1 | 0 | 1 | 2 | 3;

export const TRAIN_DRIVER_NOTCH_MPS: Record<TrainDriverNotch, number> = {
  [-1]: -7.5, // Gentle Reverse (~27 km/h)
  [0]: 0,     // Full Stop
  [1]: 8.5,   // Slow Scenic (~31 km/h)
  [2]: 16.5,  // Smooth Cruise (~59 km/h)
  [3]: 24.5,  // Express (~88 km/h)
};

export function stepTrainManualDrive(
  state: TrainState,
  throttleInput: number, // -1 (reverse/brake) .. +1 (forward)
  brakePressed: boolean,
  doorsOpenRequested: boolean,
  dt: number,
  cruiseTargetMps: number | null = null
): TrainState {
  const cdt = Math.min(Math.max(dt, 0), 0.1);
  let speedMps = state.speed * RAILWAY_TOTAL_LENGTH;
  let doorOpen = state.doorOpen;

  if (brakePressed) {
    // Smooth, confident service brake
    const decel = 18.0 * cdt;
    if (Math.abs(speedMps) <= decel) speedMps = 0;
    else speedMps -= Math.sign(speedMps) * decel;
  } else if (Math.abs(throttleInput) > 0.04) {
    // Close doors automatically when applying throttle
    if (doorOpen > 0.05) {
      doorOpen = Math.max(0, doorOpen - cdt * 3.0);
    }
    const accelRate = throttleInput > 0 ? 12.5 : 13.5;
    speedMps += throttleInput * accelRate * cdt;
    speedMps = Math.max(TRAIN_DRIVER_MAX_REVERSE_MPS, Math.min(TRAIN_DRIVER_MAX_MPS, speedMps));
  } else if (cruiseTargetMps !== null) {
    // Effortless Driver Cruise-Notch Assist: smoothly glides to the chosen speed notch & holds steady!
    if (Math.abs(cruiseTargetMps) > 0.2 && doorOpen > 0.05) {
      doorOpen = Math.max(0, doorOpen - cdt * 3.0);
    }
    const diff = cruiseTargetMps - speedMps;
    const rate = (Math.abs(cruiseTargetMps) < 0.1 ? 14.0 : 9.5) * cdt;
    if (Math.abs(diff) <= rate) {
      speedMps = cruiseTargetMps;
    } else {
      speedMps += Math.sign(diff) * rate;
    }
  } else {
    // Gentle coast hold so the train doesn't abruptly stall between key taps
    const drag = 0.65 * cdt;
    if (Math.abs(speedMps) <= drag) speedMps = 0;
    else speedMps -= Math.sign(speedMps) * drag;
  }

  const speedT = speedMps / RAILWAY_TOTAL_LENGTH;
  const t = wrapT(state.t + speedT * cdt);
  const absMps = Math.abs(speedMps);

  // Doors can only stay open when nearly stationary
  if (absMps < 0.8 && doorsOpenRequested) {
    doorOpen = Math.min(1, doorOpen + cdt * 1.8);
  } else if (absMps >= 0.8 || !doorsOpenRequested) {
    doorOpen = Math.max(0, doorOpen - cdt * 2.0);
  }

  // Find closest station & next upcoming station along forward loop
  let nearestIdx = state.currentStationIndex;
  let nearestDistM = Infinity;
  let nextIdx = state.nextStationIndex;
  let bestForwardM = Infinity;
  for (let i = 0; i < STATIONS.length; i++) {
    const fwdM = forwardDeltaT(t, STATIONS[i].splineT) * RAILWAY_TOTAL_LENGTH;
    const bwdM = RAILWAY_TOTAL_LENGTH - fwdM;
    const minD = Math.min(fwdM, bwdM);
    if (minD < nearestDistM) {
      nearestDistM = minD;
      nearestIdx = i;
    }
    if (fwdM > 2.5 && fwdM < bestForwardM) {
      bestForwardM = fwdM;
      nextIdx = i;
    }
  }

  const phase: TrainState['phase'] =
    absMps < 0.45 ? 'stopped' : bestForwardM < APPROACH_DISTANCE_M ? 'approaching' : 'cruising';
  const boardingStatus: TrainBoardingStatus =
    phase === 'stopped' ? (doorOpen >= 0.35 ? 'boarding' : 'waiting') : 'in_transit';

  const sample = sampleRailway(t);
  const etaSeconds =
    phase === 'stopped' ? 0 : bestForwardM / Math.max(2.5, Math.max(absMps, TRAIN_CRUISE_MPS * 0.5));

  return {
    ...state,
    t,
    speed: speedT,
    speedKmh: Math.round(absMps * 3.6),
    phase,
    boardingStatus,
    doorOpen,
    dwellTimer: 0,
    dwellHold: true,
    currentStationIndex: nearestIdx,
    nextStationIndex: nextIdx,
    etaSeconds,
    worldX: sample.x,
    worldZ: sample.z,
    heading: sample.angle,
    callTarget: null,
  };
}
