/**
 * Japanese Railway + Waterway Canal Environment ("Sakura Horikawa Canal District")
 *
 * Pure parametric geometry math, cross-section decomposition, terrain grading,
 * collision bounds, inspection camera presets, and automated integrity audit.
 *
 * Coordinate convention:
 *  - District origin: CANAL_DISTRICT_ORIGIN = { x: -95, z: 315 }
 *  - Canal long axis: world +Z (localZ in [-canalLength/2, +canalLength/2])
 *  - Transverse axis: world +X (West town/bank = -X, Canal = 0, East rail/station = +X)
 *  - Elevation axis: world +Y (deckY = 5.4m keeps canal bed/water cleanly above global ocean)
 *
 * NOTE: Dimensions below are documented visual-ratio estimates (not surveyed civil drawings)
 * and are exposed as validated, runtime-tunable parameters via CanalDistrictConfig.
 */

export const CANAL_DISTRICT_ORIGIN = { x: -95, z: 315 } as const;

export interface CanalDistrictConfig {
  /** Total canal corridor length along +Z (meters). Estimated ratio anchor. */
  canalLength: number;
  /** Gentle lateral S-curve amplitude in X (meters). 0 = perfectly straight. */
  curveAmplitude: number;
  /** Upper embankment / street formation elevation (meters). */
  deckY: number;
  /** Water surface width between inner wall faces at waterline (meters). */
  waterWidth: number;
  /** Retaining wall vertical height from canal bed to wall top (meters). */
  wallHeight: number;
  /** Horizontal inward-to-outward batter (slope offset) from toe to top (meters). */
  wallBatter: number;
  /** Solid masonry wall structural thickness at top (meters). */
  wallThickness: number;
  /** Top stone coping width (meters). */
  copingWidth: number;
  /** Top stone coping height (meters). */
  copingHeight: number;
  /** Water depth above canal bed (meters). */
  waterDepth: number;
  /** Lateral offset from canal centreline to parallel rail centreline (+X bank, meters). */
  trackOffsetX: number;
  /** Track gauge between rail centres (meters, 1.067m = Japanese Cape Gauge). */
  trackGauge: number;
  /** Longitudinal spacing between sleepers/ties (meters). */
  sleeperSpacing: number;
  /** Lateral offset from track centreline to station platform inner edge (meters). */
  platformClearanceX: number;
  /** Station platform width (meters). */
  platformWidth: number;
  /** Station platform height above track formation deckY (meters). */
  platformHeight: number;
  /** Local Z position of the transverse bridge crossing (meters). */
  crossingLocalZ: number;
  /** Longitudinal deck width of the transverse bridge (meters). */
  crossingDeckWidth: number;
  /** Local Z position of the far arched masonry portal (meters). */
  archPortalLocalZ: number;
  /** Arched passage longitudinal barrel depth (meters). */
  archDepth: number;
  /** Arched opening clear crown height above water surface (meters). */
  archCrownAboveWater: number;
}

export const DEFAULT_CANAL_CONFIG: Readonly<CanalDistrictConfig> = {
  canalLength: 220,
  curveAmplitude: 3.4,
  deckY: 5.4,
  waterWidth: 7.4,
  wallHeight: 4.1,
  wallBatter: 0.55,
  wallThickness: 1.15,
  copingWidth: 1.32,
  copingHeight: 0.24,
  waterDepth: 1.5,
  trackOffsetX: 9.6,
  trackGauge: 1.067,
  sleeperSpacing: 0.68,
  platformClearanceX: 1.72,
  platformWidth: 4.8,
  platformHeight: 1.08,
  crossingLocalZ: -16,
  crossingDeckWidth: 6.4,
  archPortalLocalZ: 96,
  archDepth: 8.5,
  archCrownAboveWater: 3.45,
};

export const SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX = { x: -85, z: 295 } as const;
export const SAKURA_CANAL_BUS_STOP_APPROX = { x: -112, z: 278 } as const;

export type CanalInspectionCameraId =
  | 'player'
  | 'elevated_oblique'
  | 'water_level'
  | 'trackside'
  | 'bridge_arch'
  | 'top_down';

export interface CanalInspectionCameraPreset {
  readonly id: CanalInspectionCameraId;
  readonly label: string;
  readonly shortLabel: string;
  readonly description: string;
}

export const CANAL_INSPECTION_CAMERAS: readonly CanalInspectionCameraPreset[] = [
  {
    id: 'player',
    label: 'Free Explore',
    shortLabel: 'Explore',
    description: 'Walk the embankments, cross the bridge, visit Horikawa Station, or swim the canal.',
  },
  {
    id: 'elevated_oblique',
    label: 'Elevated 3/4',
    shortLabel: 'Elevated',
    description: 'High oblique establishing view of the canal, retaining walls, parallel rail, bridge, and far arch.',
  },
  {
    id: 'water_level',
    label: 'Water Level',
    shortLabel: 'Waterline',
    description: 'Low corridor angle skimming the reflective blue-green canal water toward the crossing and arch.',
  },
  {
    id: 'trackside',
    label: 'Trackside',
    shortLabel: 'Trackside',
    description: 'Eye-level railway perspective showing twin rails, sleepers, overhead catenary, train, and platform.',
  },
  {
    id: 'bridge_arch',
    label: 'Bridge & Arch',
    shortLabel: 'Bridge/Arch',
    description: 'Structural view highlighting bridge abutments, parapets, and the masonry arched canal portal.',
  },
  {
    id: 'top_down',
    label: 'Top-Down Plan',
    shortLabel: 'Top-Down',
    description: 'High overhead site plan verifying canal-railway parallelism and crossing alignment.',
  },
];

export interface CanalDistrictHudState {
  inDistrict: boolean;
  inCanalWater: boolean;
  activeCamera: CanalInspectionCameraId;
  trainSpeedKmh: number;
  trainStatus: string;
  config: CanalDistrictConfig;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Validates and clamps any partial or full CanalDistrictConfig so geometry
 * never produces negative thickness, zero-length spans, or water spilling over walls.
 */
export function validateCanalConfig(
  input?: Partial<CanalDistrictConfig> | null
): CanalDistrictConfig {
  const base = DEFAULT_CANAL_CONFIG;
  const src = input ?? {};
  const canalLength = clamp(Number(src.canalLength ?? base.canalLength), 90, 240);
  const wallHeight = clamp(Number(src.wallHeight ?? base.wallHeight), 2.6, 6.2);
  const waterWidth = clamp(Number(src.waterWidth ?? base.waterWidth), 4.6, 13.0);
  const wallBatter = clamp(Number(src.wallBatter ?? base.wallBatter), 0.0, 1.35);
  const wallThickness = clamp(Number(src.wallThickness ?? base.wallThickness), 0.65, 2.4);
  const copingWidth = Math.max(
    wallThickness + 0.08,
    clamp(Number(src.copingWidth ?? base.copingWidth), 0.8, 2.8)
  );
  const copingHeight = clamp(Number(src.copingHeight ?? base.copingHeight), 0.14, 0.45);
  // Water depth must stay comfortably below top of retaining wall
  const maxWaterDepth = Math.max(0.7, wallHeight - 1.25);
  const waterDepth = clamp(Number(src.waterDepth ?? base.waterDepth), 0.55, maxWaterDepth);

  // Track offset must clear the East retaining wall + safety walkway
  const minTrackOffset = waterWidth * 0.5 + wallBatter + wallThickness + 3.2;
  const trackOffsetX = Math.max(
    minTrackOffset,
    clamp(Number(src.trackOffsetX ?? base.trackOffsetX), 7.5, 18.0)
  );

  const halfLen = canalLength * 0.5;
  const crossingLocalZ = clamp(
    Number(src.crossingLocalZ ?? base.crossingLocalZ),
    -halfLen + 18,
    halfLen - 28
  );
  const archPortalLocalZ = clamp(
    Number(src.archPortalLocalZ ?? base.archPortalLocalZ),
    crossingLocalZ + 24,
    halfLen - 6
  );

  return {
    canalLength,
    curveAmplitude: clamp(Number(src.curveAmplitude ?? base.curveAmplitude), 0, 8.0),
    deckY: clamp(Number(src.deckY ?? base.deckY), 4.2, 7.5),
    waterWidth,
    wallHeight,
    wallBatter,
    wallThickness,
    copingWidth,
    copingHeight,
    waterDepth,
    trackOffsetX,
    trackGauge: clamp(Number(src.trackGauge ?? base.trackGauge), 0.9, 1.6),
    sleeperSpacing: clamp(Number(src.sleeperSpacing ?? base.sleeperSpacing), 0.48, 1.0),
    platformClearanceX: clamp(Number(src.platformClearanceX ?? base.platformClearanceX), 1.45, 2.4),
    platformWidth: clamp(Number(src.platformWidth ?? base.platformWidth), 3.2, 7.5),
    platformHeight: clamp(Number(src.platformHeight ?? base.platformHeight), 0.8, 1.4),
    crossingLocalZ,
    crossingDeckWidth: clamp(Number(src.crossingDeckWidth ?? base.crossingDeckWidth), 4.2, 9.5),
    archPortalLocalZ,
    archDepth: clamp(Number(src.archDepth ?? base.archDepth), 5.0, 14.0),
    archCrownAboveWater: clamp(
      Number(src.archCrownAboveWater ?? base.archCrownAboveWater),
      2.4,
      5.2
    ),
  };
}

export interface CanalCenterlineSample {
  readonly localZ: number;
  readonly x: number;
  readonly z: number;
  readonly tx: number;
  readonly tz: number;
  readonly nx: number; // +X (East / railway bank) unit normal
  readonly nz: number;
  readonly heading: number;
}

/**
 * Samples the continuous C2 canal centreline along localZ.
 * Straight through the station/crossing and far arch portal, with a subtle
 * organic S-bend in the middle stretch for realistic Japanese urban river charm.
 */
export function sampleCanalCenterline(
  localZ: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): CanalCenterlineSample {
  const halfLen = cfg.canalLength * 0.5;
  const evalLocalX = (lz: number): number => {
    const u = clamp((lz + halfLen) / cfg.canalLength, 0, 1);
    // Keep southern approach & far arch portal straight so portal & crossing align cleanly
    const env = smoothstep(0.08, 0.28, u) * (1 - smoothstep(0.72, 0.9, u));
    return Math.sin((u - 0.15) * Math.PI * 1.4) * cfg.curveAmplitude * env;
  };

  const eps = 0.25;
  const lx0 = evalLocalX(localZ);
  const lxPrev = evalLocalX(localZ - eps);
  const lxNext = evalLocalX(localZ + eps);

  const dx = lxNext - lxPrev;
  const dz = eps * 2;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;
  // Right-hand (+X / East) transverse normal perpendicular to +Z tangent
  const nx = tz;
  const nz = -tx;

  return {
    localZ,
    x: CANAL_DISTRICT_ORIGIN.x + lx0,
    z: CANAL_DISTRICT_ORIGIN.z + localZ,
    tx,
    tz,
    nx,
    nz,
    heading: Math.atan2(tx, tz),
  };
}

const _spawnCenter = sampleCanalCenterline(-34, DEFAULT_CANAL_CONFIG);
export const CANAL_DISTRICT_SPAWN = {
  x: _spawnCenter.x - _spawnCenter.nx * 7.6,
  y: DEFAULT_CANAL_CONFIG.deckY,
  z: _spawnCenter.z - _spawnCenter.nz * 7.6,
} as const;

export interface CanalCrossSection {
  readonly center: CanalCenterlineSample;
  readonly bedY: number;
  readonly waterSurfaceY: number;
  readonly wallTopY: number;
  readonly copingTopY: number;
  /** Half-width of inner wall at canal bed toe (narrower due to batter). */
  readonly innerToeHalfW: number;
  /** Half-width of inner wall at waterline. */
  readonly innerWaterHalfW: number;
  /** Half-width of inner wall at top edge (wider due to batter). */
  readonly innerTopHalfW: number;
  /** Water mesh half-width (inset by 0.04m from battered wall face for zero Z-fighting). */
  readonly waterMeshHalfW: number;
  /** Outer back face of retaining wall at top. */
  readonly outerTopHalfW: number;
  /** Parallel railway track centre offset along +normal. */
  readonly trackOffsetN: number;
  /** Inner and outer platform offsets along +normal. */
  readonly platformInnerN: number;
  readonly platformOuterN: number;
}

export function sampleCanalCrossSection(
  localZ: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): CanalCrossSection {
  const center = sampleCanalCenterline(localZ, cfg);
  const bedY = cfg.deckY - cfg.wallHeight;
  const waterSurfaceY = bedY + cfg.waterDepth;
  const wallTopY = cfg.deckY;
  const copingTopY = cfg.deckY + cfg.copingHeight;

  // Linear batter from bed toe to top edge, calibrated so waterline width equals cfg.waterWidth
  const waterFrac = clamp(cfg.waterDepth / cfg.wallHeight, 0.05, 0.9);
  const innerWaterHalfW = cfg.waterWidth * 0.5;
  const innerToeHalfW = Math.max(1.2, innerWaterHalfW - cfg.wallBatter * waterFrac);
  const innerTopHalfW = innerToeHalfW + cfg.wallBatter;
  const waterMeshHalfW = Math.max(0.8, innerWaterHalfW - 0.04);
  const outerTopHalfW = innerTopHalfW + cfg.wallThickness;

  const trackOffsetN = cfg.trackOffsetX;
  const platformInnerN = trackOffsetN + cfg.platformClearanceX;
  const platformOuterN = platformInnerN + cfg.platformWidth;

  return {
    center,
    bedY,
    waterSurfaceY,
    wallTopY,
    copingTopY,
    innerToeHalfW,
    innerWaterHalfW,
    innerTopHalfW,
    waterMeshHalfW,
    outerTopHalfW,
    trackOffsetN,
    platformInnerN,
    platformOuterN,
  };
}

/**
 * Projects world (x, z) into local canal coordinates (localZ, signedLateralN).
 * signedLateralN < 0 is West (town bank), > 0 is East (rail/station bank).
 */
export function worldToCanalLocal(
  x: number,
  z: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): { localZ: number; lateralN: number; sample: CanalCenterlineSample } {
  const localZ = z - CANAL_DISTRICT_ORIGIN.z;
  const sample = sampleCanalCenterline(localZ, cfg);
  const dx = x - sample.x;
  const dz = z - sample.z;
  const lateralN = dx * sample.nx + dz * sample.nz;
  return { localZ, lateralN, sample };
}

export function isInsideCanalDistrict(
  x: number,
  z: number,
  margin = 0,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): boolean {
  const halfLen = cfg.canalLength * 0.5 + 16 + margin;
  const localZ = z - CANAL_DISTRICT_ORIGIN.z;
  if (Math.abs(localZ) > halfLen) return false;
  const sample = sampleCanalCenterline(localZ, cfg);
  const lateral = (x - sample.x) * sample.nx + (z - sample.z) * sample.nz;
  return lateral >= -(36 + margin) && lateral <= 40 + margin;
}

/**
 * Grades the world heightmap into a clean Japanese urban plateau at cfg.deckY
 * while carving the open-top recessed canal trough down to bedY between the retaining walls.
 */
export function applyCanalDistrictTerrainHeight(
  x: number,
  z: number,
  baseHeight: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): number {
  const halfLen = cfg.canalLength * 0.5;
  const localZ = z - CANAL_DISTRICT_ORIGIN.z;
  const zOuter = halfLen + 26;
  if (Math.abs(localZ) > zOuter) return baseHeight;

  const sample = sampleCanalCenterline(localZ, cfg);
  const lateral = (x - sample.x) * sample.nx + (z - sample.z) * sample.nz;
  if (lateral < -50 || lateral > 54) return baseHeight;

  // Smooth plateau blend from surrounding ocean/coast up to deckY
  const zMask = 1 - smoothstep(halfLen + 8, zOuter, Math.abs(localZ));
  const xMask =
    lateral < 0
      ? 1 - smoothstep(32, 50, -lateral)
      : 1 - smoothstep(36, 54, lateral);
  const plateauBlend = zMask * xMask;
  if (plateauBlend <= 0.001) return baseHeight;

  let targetH = cfg.deckY;

  // Carve a wide recessed basin strictly BELOW our engineered canal bed & retaining wall
  // footings so coarse global terrain mesh triangles can NEVER poke through the stone masonry walls!
  // Our high-resolution paved promenades & embankments cover [-36m .. +40m] cleanly at cfg.deckY.
  if (Math.abs(localZ) <= halfLen + 6) {
    const cs = sampleCanalCrossSection(localZ, cfg);
    const absN = Math.abs(lateral);
    const basinInner = cs.outerTopHalfW + 10.0;
    const basinOuter = cs.outerTopHalfW + 18.0;
    if (absN <= basinOuter) {
      const basinT = smoothstep(basinInner, basinOuter, absN);
      const recessedY = cs.bedY - 0.65;
      targetH = recessedY + (cfg.deckY - recessedY) * basinT;
    }
  }

  return baseHeight * (1 - plateauBlend) + targetH * plateauBlend;
}

/**
 * Returns authoritative walkable surface Y inside the Sakura Canal District:
 * - Transverse Bridge Deck (gently cambered over the canal)
 * - Station Platform (elevated along East rail corridor)
 * - Canal embankments & recessed Canal Bed
 */
export function getCanalDistrictFloorHeight(
  x: number,
  z: number,
  currentY: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): number | null {
  if (!isInsideCanalDistrict(x, z, 2, cfg)) return null;
  const { localZ, lateralN } = worldToCanalLocal(x, z, cfg);
  const halfLen = cfg.canalLength * 0.5;
  if (Math.abs(localZ) > halfLen + 6) return null;

  const cs = sampleCanalCrossSection(localZ, cfg);

  // 1. Transverse Bridge Crossing deck spanning across the canal
  const halfBridgeZ = cfg.crossingDeckWidth * 0.5;
  const bridgeSpanHalfX = cs.outerTopHalfW + 2.6;
  if (
    Math.abs(localZ - cfg.crossingLocalZ) <= halfBridgeZ &&
    Math.abs(lateralN) <= bridgeSpanHalfX &&
    currentY >= cfg.deckY - 1.5
  ) {
    const camber = Math.cos((lateralN / bridgeSpanHalfX) * Math.PI * 0.5) * 0.36;
    return cfg.deckY + 0.14 + Math.max(0, camber);
  }

  // 2. Station Platform (Horikawa Station on the East bank, localZ in [-10, +34])
  if (
    localZ >= -10 &&
    localZ <= 34 &&
    lateralN >= cs.platformInnerN &&
    lateralN <= cs.platformOuterN
  ) {
    // Gentle access ramp at south end (-10..-5)
    if (localZ < -5) {
      const rampT = (localZ + 10) / 5;
      return cfg.deckY + cfg.platformHeight * rampT;
    }
    return cfg.deckY + cfg.platformHeight;
  }

  // 3. Inside open canal channel -> canal bed (player swims at waterSurfaceY when in water)
  if (Math.abs(lateralN) < cs.innerTopHalfW - 0.1) {
    return cs.bedY;
  }

  // 4. Retaining wall top coping / embankment streets
  return cfg.deckY;
}

export function isInCanalWater(
  x: number,
  y: number,
  z: number,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): { inWater: boolean; waterSurfaceY: number; bedY: number } {
  const halfLen = cfg.canalLength * 0.5;
  const localZ = z - CANAL_DISTRICT_ORIGIN.z;
  if (Math.abs(localZ) > halfLen) {
    return { inWater: false, waterSurfaceY: cfg.deckY - cfg.wallHeight + cfg.waterDepth, bedY: 0 };
  }
  const { lateralN } = worldToCanalLocal(x, z, cfg);
  const cs = sampleCanalCrossSection(localZ, cfg);
  const inChannel = Math.abs(lateralN) < cs.innerWaterHalfW - 0.15;
  const inWater = inChannel && y <= cs.waterSurfaceY + 0.25;
  return { inWater, waterSurfaceY: cs.waterSurfaceY, bedY: cs.bedY };
}

/**
 * Simple horizontal collision clamp keeping players inside canal walls when swimming
 * and preventing clipping through the far arch abutment walls.
 */
export function resolveCanalWallCollision(
  x: number,
  y: number,
  z: number,
  actorRadius = 0.42,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): { x: number; z: number } {
  if (!isInsideCanalDistrict(x, z, 0, cfg)) return { x, z };
  const { localZ, lateralN, sample } = worldToCanalLocal(x, z, cfg);
  const halfLen = cfg.canalLength * 0.5;
  if (Math.abs(localZ) > halfLen + 2) return { x, z };

  const cs = sampleCanalCrossSection(localZ, cfg);

  // If actor is down inside the canal channel, clamp strictly inside inner wall faces
  if (y < cfg.deckY - 0.85) {
    const maxN = Math.max(0.5, cs.innerWaterHalfW - actorRadius - 0.12);
    let clampedN = lateralN;
    if (lateralN > maxN) clampedN = maxN;
    if (lateralN < -maxN) clampedN = -maxN;

    // Stop actor before the solid dark end of the far arch passage
    const maxZ = cfg.archPortalLocalZ + cfg.archDepth - 1.2;
    const clampedZ = Math.min(localZ, maxZ);

    if (clampedN !== lateralN || clampedZ !== localZ) {
      const s2 = sampleCanalCenterline(clampedZ, cfg);
      return {
        x: s2.x + s2.nx * clampedN,
        z: s2.z + s2.nz * clampedN,
      };
    }
  }

  return { x, z };
}

/**
 * Computes exact world-space camera position and look-at target for each
 * PDF Section 7 inspection angle, dynamically adapting to any CanalDistrictConfig.
 */
export function getCanalInspectionCameraPose(
  camId: CanalInspectionCameraId,
  cfg: CanalDistrictConfig = DEFAULT_CANAL_CONFIG
): { pos: { x: number; y: number; z: number }; target: { x: number; y: number; z: number } } | null {
  if (camId === 'player') return null;

  const sMid = sampleCanalCenterline(8, cfg);
  const sBridge = sampleCanalCenterline(cfg.crossingLocalZ, cfg);
  const sArch = sampleCanalCenterline(cfg.archPortalLocalZ, cfg);
  const waterY = cfg.deckY - cfg.wallHeight + cfg.waterDepth;

  switch (camId) {
    case 'elevated_oblique': {
      const sStart = sampleCanalCenterline(-48, cfg);
      return {
        pos: {
          x: sStart.x - sStart.nx * 10.6,
          y: cfg.deckY + 11.4,
          z: sStart.z - 4,
        },
        target: {
          x: sMid.x + sMid.nx * 2.2,
          y: cfg.deckY - 0.2,
          z: sMid.z + 18,
        },
      };
    }
    case 'water_level': {
      const sCam = sampleCanalCenterline(-44, cfg);
      return {
        pos: {
          x: sCam.x + sCam.nx * 0.4,
          y: waterY + 1.55,
          z: sCam.z,
        },
        target: {
          x: sArch.x,
          y: waterY + 1.4,
          z: sArch.z,
        },
      };
    }
    case 'trackside': {
      const sCam = sampleCanalCenterline(-19, cfg);
      const sLook = sampleCanalCenterline(26, cfg);
      return {
        pos: {
          x: sCam.x + sCam.nx * (cfg.trackOffsetX - 1.45),
          y: cfg.deckY + 2.4,
          z: sCam.z,
        },
        target: {
          x: sLook.x + sLook.nx * (cfg.trackOffsetX + 0.85),
          y: cfg.deckY + 1.85,
          z: sLook.z,
        },
      };
    }
    case 'bridge_arch': {
      const sCam = sampleCanalCenterline(cfg.crossingLocalZ + 22, cfg);
      return {
        pos: {
          x: sCam.x + sCam.nx * 1.45,
          y: cfg.deckY + 1.9,
          z: sCam.z,
        },
        target: {
          x: sArch.x,
          y: waterY + 1.65,
          z: sArch.z,
        },
      };
    }
    case 'top_down': {
      return {
        pos: {
          x: sBridge.x + 2,
          y: cfg.deckY + 86,
          z: sMid.z - 4,
        },
        target: {
          x: sMid.x + 2,
          y: cfg.deckY,
          z: sMid.z,
        },
      };
    }
  }
}

export interface CanalIntegrityAuditResult {
  readonly passed: boolean;
  readonly maxSegmentAngleDeg: number;
  readonly waterStrictlyContained: boolean;
  readonly minWallWaterClearanceM: number;
  readonly railToWallClearanceM: number;
  readonly platformClearanceM: number;
  readonly bridgeSpanCoversCanal: boolean;
  readonly archAlignedWithWaterway: boolean;
  readonly issues: string[];
}

/**
 * Automated geometry & alignment validation suite (PDF Section 8).
 */
export function runCanalIntegrityAudit(
  cfgInput: Partial<CanalDistrictConfig> = DEFAULT_CANAL_CONFIG
): CanalIntegrityAuditResult {
  const cfg = validateCanalConfig(cfgInput);
  const issues: string[] = [];
  const halfLen = cfg.canalLength * 0.5;
  const steps = 64;

  let maxAngleDeg = 0;
  let minWallWaterClearanceM = Infinity;
  let waterStrictlyContained = true;
  let railToWallClearanceM = Infinity;
  let prevHeading: number | null = null;

  for (let i = 0; i <= steps; i++) {
    const lz = -halfLen + (i / steps) * cfg.canalLength;
    const cs = sampleCanalCrossSection(lz, cfg);

    if (prevHeading !== null) {
      const dAng = Math.abs(cs.center.heading - prevHeading) * (180 / Math.PI);
      if (dAng > maxAngleDeg) maxAngleDeg = dAng;
    }
    prevHeading = cs.center.heading;

    const wallClearance = cs.innerWaterHalfW - cs.waterMeshHalfW;
    if (wallClearance < minWallWaterClearanceM) minWallWaterClearanceM = wallClearance;
    if (wallClearance <= 0 || cs.waterSurfaceY >= cs.wallTopY - 0.5) {
      waterStrictlyContained = false;
    }

    const railInnerEdge = cs.trackOffsetN - cfg.trackGauge * 0.5 - 0.6;
    const railWallGap = railInnerEdge - cs.outerTopHalfW;
    if (railWallGap < railToWallClearanceM) railToWallClearanceM = railWallGap;
  }

  if (maxAngleDeg > 6.5) {
    issues.push(`Spline curvature kink detected (${maxAngleDeg.toFixed(2)}° > 6.5°).`);
  }
  if (!waterStrictlyContained) {
    issues.push('Water surface exceeds inner wall boundary or rises too close to coping.');
  }
  if (railToWallClearanceM < 0.8) {
    issues.push(`Railway clearance from East retaining wall too tight (${railToWallClearanceM.toFixed(2)}m).`);
  }

  const csBridge = sampleCanalCrossSection(cfg.crossingLocalZ, cfg);
  const bridgeSpanHalfX = csBridge.outerTopHalfW + 2.6;
  const bridgeSpanCoversCanal = bridgeSpanHalfX > csBridge.outerTopHalfW + 1.0;
  if (!bridgeSpanCoversCanal) {
    issues.push('Bridge deck does not reach both bank landings.');
  }

  const csArch = sampleCanalCrossSection(cfg.archPortalLocalZ, cfg);
  const archAlignedWithWaterway =
    Math.abs(csArch.center.heading) < 0.25 && cfg.archCrownAboveWater >= 2.2;
  if (!archAlignedWithWaterway) {
    issues.push('Arched portal is not cleanly aligned with the waterway corridor.');
  }

  const platformClearanceM = cfg.platformClearanceX - cfg.trackGauge * 0.5;
  if (platformClearanceM < 0.85) {
    issues.push(`Platform edge clips train dynamic envelope (${platformClearanceM.toFixed(2)}m).`);
  }

  return {
    passed: issues.length === 0,
    maxSegmentAngleDeg: maxAngleDeg,
    waterStrictlyContained,
    minWallWaterClearanceM,
    railToWallClearanceM,
    platformClearanceM,
    bridgeSpanCoversCanal,
    archAlignedWithWaterway,
    issues,
  };
}
