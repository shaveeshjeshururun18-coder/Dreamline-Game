/**
 * Vega Grand Prix & Stunt Circuit Island — Expanded Pure Simulation, Track Geometry & Ongoing AI Races
 *
 * Expanded offshore motorsport island at (445, -175), radius 132m (>2x larger area!),
 * completely clear of Dreamline International Airport (215, -135), Dinosaur Island (560, 195),
 * and Vana Wildlife Sanctuary Island (725, -155).
 * Features:
 *  - Expanded sweeping FIA-style racing circuit (18.8m wide!) with banked corners & red/white curbs
 *  - 8 Live Ongoing AI Formula/GT Race Cars competing continuously 24/7 with dynamic overtaking & leaderboard
 *  - 6 Racing Checkpoints + Start/Finish Gantry + Pedestrian Overpass Bridge + Fan Festival Village
 *  - 4 Nitro Boost Pads + 3 Walkable/Drivable Stunt Launch Ramps + 2 Packed Cheering Grandstands
 */

export const GRAND_PRIX_CENTER = { x: 445, z: -175 } as const;
export const GRAND_PRIX_RADIUS = 132;
export const GRAND_PRIX_DECK_Y = 2.25;
export const GRAND_PRIX_TRACK_HALF_WIDTH = 9.4;

// Spawn on the expanded main Start/Finish straight facing east toward Turn 1 & the Start Gantry
export const GRAND_PRIX_SPAWN = {
  x: GRAND_PRIX_CENTER.x - 24,
  z: GRAND_PRIX_CENTER.z + 74,
} as const;

export const GRAND_PRIX_PIT_LANE_POS = {
  x: GRAND_PRIX_CENTER.x - 14,
  z: GRAND_PRIX_CENTER.z + 50,
} as const;

export const GRAND_PRIX_FAN_VILLAGE_POS = {
  x: GRAND_PRIX_CENTER.x + 24,
  z: GRAND_PRIX_CENTER.z + 18,
} as const;

export const GRAND_PRIX_NORTH_STAND_POS = {
  x: GRAND_PRIX_CENTER.x - 6,
  z: GRAND_PRIX_CENTER.z - 52,
} as const;

export interface GrandPrixTrackSample {
  x: number;
  y: number;
  z: number;
  tx: number;
  tz: number;
  nx: number;
  nz: number;
  heading: number;
  bankRad: number;
}

export interface GrandPrixCheckpoint {
  readonly index: number;
  readonly id: string;
  readonly name: string;
  readonly t: number;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly radius: number;
}

export interface GrandPrixBoostPad {
  readonly id: string;
  readonly name: string;
  readonly t: number;
  readonly x: number;
  readonly z: number;
  readonly heading: number;
  readonly radius: number;
  readonly strength: number;
}

export interface GrandPrixStuntRamp {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly z: number;
  readonly heading: number; // direction player travels up the ramp
  readonly length: number;
  readonly width: number;
  readonly height: number;
  readonly launchVy: number;
}

export interface GrandPrixAiRacerSpec {
  readonly id: string;
  readonly number: number;
  readonly driverName: string;
  readonly teamName: string;
  readonly primaryHex: number;
  readonly accentHex: number;
  readonly helmetHex: number;
  readonly baseLapSec: number; // ~16.5..19.2s per full expanded circuit lap
  readonly startT: number;
  readonly baseLaneOffset: number; // -5.8..+5.8m across track width
  readonly weaveAmp: number;
  readonly weaveFreq: number;
}

export interface GrandPrixAiRacerState {
  readonly id: string;
  readonly number: number;
  readonly driverName: string;
  readonly teamName: string;
  readonly primaryHex: number;
  readonly accentHex: number;
  readonly helmetHex: number;
  t: number; // 0..1 around circuit
  totalProgress: number; // cumulative laps + t for live standings!
  lap: number;
  laneOffset: number;
  x: number;
  y: number;
  z: number;
  heading: number;
  bankRad: number;
  speedKmh: number;
  wheelSpin: number;
  overtaking: boolean;
}

export interface GrandPrixOngoingRaceHud {
  readonly activeCarCount: number;
  readonly currentRaceLap: number;
  readonly leaderName: string;
  readonly leaderNumber: number;
  readonly leaderTeam: string;
  readonly runnerUpName: string;
  readonly topSpeedKmh: number;
  readonly cheeringCrowdCount: number;
  readonly statusHeadline: string;
}

export interface GrandPrixRaceState {
  onIsland: boolean;
  raceActive: boolean;
  lapCount: number;
  currentLapSec: number;
  lastLapSec: number | null;
  bestLapSec: number | null;
  nextCheckpointIndex: number; // 0..5
  totalCheckpoints: number;
  topSpeedKmh: number;
  boostActive: boolean;
  boostTimer: number;
  stuntScore: number;
  comboCount: number;
  bannerText: string | null;
  ongoingRace?: GrandPrixOngoingRaceHud;
}

export const GRAND_PRIX_AI_RACERS: readonly GrandPrixAiRacerSpec[] = [
  {
    id: 'gp_ai_1',
    number: 1,
    driverName: 'A. Rossi',
    teamName: 'Scuderia Vega',
    primaryHex: 0xdc2626,
    accentHex: 0xfef08a,
    helmetHex: 0xf8fafc,
    baseLapSec: 16.4,
    startT: 0.27,
    baseLaneOffset: -3.2,
    weaveAmp: 2.3,
    weaveFreq: 0.72,
  },
  {
    id: 'gp_ai_2',
    number: 7,
    driverName: 'K. Sato',
    teamName: 'Cobalt Apex GP',
    primaryHex: 0x0284c7,
    accentHex: 0x38bdf8,
    helmetHex: 0xfacc15,
    baseLapSec: 16.6,
    startT: 0.21,
    baseLaneOffset: 2.8,
    weaveAmp: 2.5,
    weaveFreq: 0.81,
  },
  {
    id: 'gp_ai_3',
    number: 4,
    driverName: 'L. Vance',
    teamName: 'Solar Papaya',
    primaryHex: 0xf97316,
    accentHex: 0x111827,
    helmetHex: 0x38bdf8,
    baseLapSec: 16.9,
    startT: 0.14,
    baseLaneOffset: -1.4,
    weaveAmp: 2.8,
    weaveFreq: 0.67,
  },
  {
    id: 'gp_ai_4',
    number: 14,
    driverName: 'M. Silva',
    teamName: 'Emerald Racing',
    primaryHex: 0x059669,
    accentHex: 0xa3e635,
    helmetHex: 0xfef08a,
    baseLapSec: 17.2,
    startT: 0.04,
    baseLaneOffset: 3.6,
    weaveAmp: 2.1,
    weaveFreq: 0.76,
  },
  {
    id: 'gp_ai_5',
    number: 44,
    driverName: 'D. Mercer',
    teamName: 'Obsidian Arrow',
    primaryHex: 0x1e293b,
    accentHex: 0x2dd4bf,
    helmetHex: 0x2dd4bf,
    baseLapSec: 16.7,
    startT: 0.89,
    baseLaneOffset: -4.1,
    weaveAmp: 2.6,
    weaveFreq: 0.88,
  },
  {
    id: 'gp_ai_6',
    number: 21,
    driverName: 'R. Nair',
    teamName: 'Vega Hyperion',
    primaryHex: 0x7c3aed,
    accentHex: 0xf472b6,
    helmetHex: 0xf472b6,
    baseLapSec: 17.4,
    startT: 0.76,
    baseLaneOffset: 1.5,
    weaveAmp: 2.4,
    weaveFreq: 0.64,
  },
  {
    id: 'gp_ai_7',
    number: 88,
    driverName: 'E. Lindqvist',
    teamName: 'Nordic Pearl GT',
    primaryHex: 0xe2e8f0,
    accentHex: 0xef4444,
    helmetHex: 0xef4444,
    baseLapSec: 17.8,
    startT: 0.61,
    baseLaneOffset: -2.4,
    weaveAmp: 2.2,
    weaveFreq: 0.71,
  },
  {
    id: 'gp_ai_8',
    number: 33,
    driverName: 'V. Moreau',
    teamName: 'Crimson Bull GP',
    primaryHex: 0x1d4ed8,
    accentHex: 0xfacc15,
    helmetHex: 0xf97316,
    baseLapSec: 16.5,
    startT: 0.45,
    baseLaneOffset: 3.9,
    weaveAmp: 2.7,
    weaveFreq: 0.79,
  },
] as const;

const BEST_LAP_STORAGE_KEY = 'dreamline_vega_gp_best_lap_v1';

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

/**
 * Expanded parametric sweeping GP circuit in world coordinates centered at GRAND_PRIX_CENTER.
 * Smooth closed loop (C2 continuous) spanning ~560m with a fast wide southern straight,
 * sweeping eastern banking, technical northern S-chicane, and ocean hairpin.
 */
export function sampleGrandPrixTrack(tRaw: number): GrandPrixTrackSample {
  const t = ((tRaw % 1) + 1) % 1;
  const a = t * Math.PI * 2;
  const eps = 0.002;

  const evalPos = (ang: number): { lx: number; lz: number; elev: number } => {
    const lx = 94 * Math.cos(ang) + 12 * Math.sin(2 * ang);
    const lz = 76 * Math.sin(ang) + 13 * Math.cos(2 * ang) - 7 * Math.sin(3 * ang);
    const elev =
      GRAND_PRIX_DECK_Y +
      0.12 +
      Math.max(0, Math.sin(ang - Math.PI * 0.65)) * 1.95;
    return { lx, lz, elev };
  };

  const p0 = evalPos(a);
  const pNext = evalPos(a + eps * Math.PI * 2);
  const pPrev = evalPos(a - eps * Math.PI * 2);

  const dx = pNext.lx - pPrev.lx;
  const dz = pNext.lz - pPrev.lz;
  const len = Math.hypot(dx, dz) || 1;
  const tx = dx / len;
  const tz = dz / len;
  // Right-hand outward normal
  const nx = -tz;
  const nz = tx;

  // Curvature estimate for subtle visual banking on corners
  const ddx = pNext.lx - 2 * p0.lx + pPrev.lx;
  const ddz = pNext.lz - 2 * p0.lz + pPrev.lz;
  const cross = tx * ddz - tz * ddx;
  const bankRad = Math.max(-0.15, Math.min(0.15, cross * 15));

  return {
    x: GRAND_PRIX_CENTER.x + p0.lx,
    y: p0.elev,
    z: GRAND_PRIX_CENTER.z + p0.lz,
    tx,
    tz,
    nx,
    nz,
    heading: Math.atan2(tx, tz),
    bankRad,
  };
}

export const GRAND_PRIX_CHECKPOINTS: readonly GrandPrixCheckpoint[] = [
  { index: 0, id: 'gp_cp_0', name: 'Start / Finish Gantry', t: 0.25 },
  { index: 1, id: 'gp_cp_1', name: 'Turn 1 · Ocean Hairpin', t: 0.42 },
  { index: 2, id: 'gp_cp_2', name: 'Turn 2 · Apex Chicane', t: 0.58 },
  { index: 3, id: 'gp_cp_3', name: 'North Overlook Crest', t: 0.75 },
  { index: 4, id: 'gp_cp_4', name: 'East Sweeper Bend', t: 0.90 },
  { index: 5, id: 'gp_cp_5', name: 'Final Straight Entry', t: 0.08 },
].map((cp) => {
  const s = sampleGrandPrixTrack(cp.t);
  return {
    ...cp,
    x: s.x,
    z: s.z,
    heading: s.heading,
    radius: 13.5,
  };
});

export const GRAND_PRIX_BOOST_PADS: readonly GrandPrixBoostPad[] = [
  { id: 'gp_boost_1', name: 'Main Straight Nitro', t: 0.20, strength: 1.75 },
  { id: 'gp_boost_2', name: 'West Apex Boost', t: 0.49, strength: 1.68 },
  { id: 'gp_boost_3', name: 'North Crest Nitro', t: 0.72, strength: 1.82 },
  { id: 'gp_boost_4', name: 'East Sweeper Nitro', t: 0.96, strength: 1.78 },
].map((bp) => {
  const s = sampleGrandPrixTrack(bp.t);
  return {
    ...bp,
    x: s.x,
    z: s.z,
    heading: s.heading,
    radius: 6.8,
  };
});

export const GRAND_PRIX_STUNT_RAMPS: readonly GrandPrixStuntRamp[] = [
  {
    id: 'gp_ramp_infield_east',
    name: 'Vega Mega Stunt Ramp',
    x: GRAND_PRIX_CENTER.x + 26,
    z: GRAND_PRIX_CENTER.z - 8,
    heading: Math.PI * 0.5,
    length: 18,
    width: 8.0,
    height: 4.8,
    launchVy: 14.4,
  },
  {
    id: 'gp_ramp_infield_west',
    name: 'Drift Arena Twin Kicker',
    x: GRAND_PRIX_CENTER.x - 32,
    z: GRAND_PRIX_CENTER.z - 10,
    heading: -Math.PI * 0.5,
    length: 16,
    width: 7.6,
    height: 4.2,
    launchVy: 13.2,
  },
  {
    id: 'gp_ramp_north_jump',
    name: 'Ocean Overlook Sky Ramp',
    x: GRAND_PRIX_CENTER.x + 4,
    z: GRAND_PRIX_CENTER.z - 36,
    heading: 0,
    length: 15,
    width: 7.2,
    height: 3.8,
    launchVy: 12.8,
  },
];

export function isInsideGrandPrixIsland(x: number, z: number, margin = 0): boolean {
  const lx = (x - GRAND_PRIX_CENTER.x) / (GRAND_PRIX_RADIUS + margin);
  const lz = (z - GRAND_PRIX_CENTER.z) / (GRAND_PRIX_RADIUS * 0.88 + margin);
  return lx * lx + lz * lz <= 1.0;
}

export function applyGrandPrixTerrainHeight(x: number, z: number, baseH: number): number {
  const lx = x - GRAND_PRIX_CENTER.x;
  const lz = z - GRAND_PRIX_CENTER.z;
  const normD = Math.hypot(lx / GRAND_PRIX_RADIUS, lz / (GRAND_PRIX_RADIUS * 0.88));
  if (normD > 1.16) return baseH;

  const mask = 1 - smoothstep(0.92, 1.15, normD);
  const infieldRoll = Math.sin(lx * 0.04) * Math.cos(lz * 0.04) * 0.14;
  const targetH = GRAND_PRIX_DECK_Y + infieldRoll;
  return baseH * (1 - mask) + targetH * mask;
}

/**
 * Evaluates walkable/drivable ramp surface height and whether the actor reached the launch lip.
 */
export function evaluateGrandPrixRamps(
  x: number,
  z: number
): { floorY: number | null; onLaunchLip: boolean; ramp: GrandPrixStuntRamp | null } {
  for (const ramp of GRAND_PRIX_STUNT_RAMPS) {
    const dx = x - ramp.x;
    const dz = z - ramp.z;
    const cosH = Math.cos(ramp.heading);
    const sinH = Math.sin(ramp.heading);
    const localFwd = dx * sinH + dz * cosH;
    const localSide = dx * cosH - dz * sinH;
    const halfL = ramp.length * 0.5;
    const halfW = ramp.width * 0.5;

    if (Math.abs(localSide) <= halfW + 0.45 && localFwd >= -halfL - 0.3 && localFwd <= halfL + 0.8) {
      const frac = Math.max(0, Math.min(1, (localFwd + halfL) / ramp.length));
      const rise = Math.pow(frac, 1.25) * ramp.height;
      const floorY = GRAND_PRIX_DECK_Y + rise;
      const onLaunchLip = frac >= 0.84;
      return { floorY, onLaunchLip, ramp };
    }
  }
  return { floorY: null, onLaunchLip: false, ramp: null };
}

export function findActiveGrandPrixBoostPad(x: number, z: number): GrandPrixBoostPad | null {
  for (const pad of GRAND_PRIX_BOOST_PADS) {
    if (Math.hypot(x - pad.x, z - pad.z) <= pad.radius) {
      return pad;
    }
  }
  return null;
}

export function createInitialGrandPrixAiRacers(): GrandPrixAiRacerState[] {
  return GRAND_PRIX_AI_RACERS.map((spec) => {
    const sample = sampleGrandPrixTrack(spec.startT);
    return {
      id: spec.id,
      number: spec.number,
      driverName: spec.driverName,
      teamName: spec.teamName,
      primaryHex: spec.primaryHex,
      accentHex: spec.accentHex,
      helmetHex: spec.helmetHex,
      t: spec.startT,
      totalProgress: 1 + spec.startT,
      lap: 1,
      laneOffset: spec.baseLaneOffset,
      x: sample.x + sample.nx * spec.baseLaneOffset,
      y: sample.y + 0.16,
      z: sample.z + sample.nz * spec.baseLaneOffset,
      heading: sample.heading,
      bankRad: sample.bankRad,
      speedKmh: Math.round((560 / spec.baseLapSec) * 3.6),
      wheelSpin: 0,
      overtaking: false,
    };
  });
}

/**
 * Advances all 8 ongoing AI Grand Prix race cars continuously 24/7 with corner braking,
 * straightaway DRS surges, smooth overtaking lane weaves, and live leaderboard telemetry!
 */
export function stepGrandPrixAiRacers(
  racers: GrandPrixAiRacerState[],
  dt: number,
  elapsed: number
): GrandPrixOngoingRaceHud {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  let topSpeed = 0;

  for (let i = 0; i < racers.length && i < GRAND_PRIX_AI_RACERS.length; i++) {
    const spec = GRAND_PRIX_AI_RACERS[i];
    const r = racers[i];

    // Dynamic race pace: DRS speed boost on straights, realistic corner modulation & pack battles
    const sampleBefore = sampleGrandPrixTrack(r.t);
    const cornerSlow = Math.min(0.22, Math.abs(sampleBefore.bankRad) * 1.45);
    const slipstreamWave = 1 + Math.sin(elapsed * 0.55 + i * 1.35) * 0.085;
    const effectiveLapSec = spec.baseLapSec / (slipstreamWave * (1 - cornerSlow));
    const dtLap = safeDt / Math.max(8, effectiveLapSec);

    r.t = (r.t + dtLap) % 1;
    r.totalProgress += dtLap;
    r.lap = Math.max(1, Math.floor(r.totalProgress));

    // Smooth racing line weaving & overtaking avoidance
    const targetLane =
      spec.baseLaneOffset +
      Math.sin(elapsed * spec.weaveFreq + i * 2.1) * spec.weaveAmp;
    const clampedLane = Math.max(-5.9, Math.min(5.9, targetLane));
    const laneDelta = clampedLane - r.laneOffset;
    r.laneOffset += laneDelta * Math.min(1, safeDt * 3.2);
    r.overtaking = Math.abs(laneDelta) > 0.65 || slipstreamWave > 1.04;

    const sample = sampleGrandPrixTrack(r.t);
    const bankLift = Math.sin(sample.bankRad) * r.laneOffset * 0.35;
    r.x = sample.x + sample.nx * r.laneOffset;
    r.z = sample.z + sample.nz * r.laneOffset;
    r.y = sample.y + bankLift + 0.16;
    r.heading = sample.heading + Math.max(-0.14, Math.min(0.14, laneDelta * 0.04));
    r.bankRad = sample.bankRad;

    const speedMps = 560 / Math.max(8, effectiveLapSec);
    r.speedKmh = Math.round(speedMps * 3.6);
    if (r.speedKmh > topSpeed) topSpeed = r.speedKmh;
    r.wheelSpin += (speedMps / 0.34) * safeDt;
  }

  // Sort copy for live leader & runner-up standings
  const ranked = [...racers].sort((a, b) => b.totalProgress - a.totalProgress);
  const leader = ranked[0];
  const second = ranked[1] ?? leader;

  return {
    activeCarCount: racers.length,
    currentRaceLap: leader ? leader.lap : 1,
    leaderName: leader ? leader.driverName : 'A. Rossi',
    leaderNumber: leader ? leader.number : 1,
    leaderTeam: leader ? leader.teamName : 'Scuderia Vega',
    runnerUpName: second ? second.driverName : 'K. Sato',
    topSpeedKmh: Math.max(185, topSpeed),
    cheeringCrowdCount: 108,
    statusHeadline: leader
      ? `LIVE VEGA GP · Lap ${leader.lap} · P1 #${leader.number} ${leader.driverName} vs ${second.driverName}`
      : 'LIVE VEGA GP · Ongoing Race',
  };
}

export function loadGrandPrixBestLap(): number | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(BEST_LAP_STORAGE_KEY);
    if (!raw) return null;
    const num = Number(raw);
    return Number.isFinite(num) && num > 2 && num < 3600 ? num : null;
  } catch {
    return null;
  }
}

export function saveGrandPrixBestLap(seconds: number): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(BEST_LAP_STORAGE_KEY, seconds.toFixed(2));
  } catch {
    // ignore storage errors
  }
}

export function createInitialGrandPrixRaceState(): GrandPrixRaceState {
  return {
    onIsland: false,
    raceActive: false,
    lapCount: 0,
    currentLapSec: 0,
    lastLapSec: null,
    bestLapSec: loadGrandPrixBestLap(),
    nextCheckpointIndex: 0,
    totalCheckpoints: GRAND_PRIX_CHECKPOINTS.length,
    topSpeedKmh: 0,
    boostActive: false,
    boostTimer: 0,
    stuntScore: 0,
    comboCount: 0,
    bannerText: null,
  };
}

export function stepGrandPrixRace(
  prev: GrandPrixRaceState,
  x: number,
  z: number,
  speedKmh: number,
  dt: number,
  stuntMeta: {
    boostActive: boolean;
    boostTimer: number;
    stuntScore: number;
    comboCount: number;
    bannerText: string | null;
  },
  ongoingRace?: GrandPrixOngoingRaceHud
): { state: GrandPrixRaceState; passedCheckpoint: boolean; completedLap: boolean; newBestLap: boolean } {
  const onIsland = isInsideGrandPrixIsland(x, z, 14);
  let raceActive = prev.raceActive;
  let lapCount = prev.lapCount;
  let currentLapSec = prev.currentLapSec;
  let lastLapSec = prev.lastLapSec;
  let bestLapSec = prev.bestLapSec;
  let nextCheckpointIndex = prev.nextCheckpointIndex;
  let topSpeedKmh = onIsland ? Math.max(prev.topSpeedKmh, Math.round(speedKmh)) : prev.topSpeedKmh;

  let passedCheckpoint = false;
  let completedLap = false;
  let newBestLap = false;

  if (onIsland) {
    if (raceActive) {
      currentLapSec += Math.min(dt, 0.05);
    }
    const targetCp = GRAND_PRIX_CHECKPOINTS[nextCheckpointIndex];
    if (targetCp && Math.hypot(x - targetCp.x, z - targetCp.z) <= targetCp.radius) {
      passedCheckpoint = true;
      if (nextCheckpointIndex === 0) {
        if (!raceActive) {
          raceActive = true;
          currentLapSec = 0;
          nextCheckpointIndex = 1;
        } else {
          completedLap = true;
          lapCount += 1;
          lastLapSec = Number(currentLapSec.toFixed(2));
          if (bestLapSec === null || lastLapSec < bestLapSec) {
            bestLapSec = lastLapSec;
            newBestLap = true;
            saveGrandPrixBestLap(bestLapSec);
          }
          currentLapSec = 0;
          nextCheckpointIndex = 1;
        }
      } else {
        nextCheckpointIndex = (nextCheckpointIndex + 1) % GRAND_PRIX_CHECKPOINTS.length;
      }
    }
  } else if (raceActive) {
    raceActive = false;
    currentLapSec = 0;
    nextCheckpointIndex = 0;
  }

  return {
    state: {
      onIsland,
      raceActive,
      lapCount,
      currentLapSec,
      lastLapSec,
      bestLapSec,
      nextCheckpointIndex,
      totalCheckpoints: GRAND_PRIX_CHECKPOINTS.length,
      topSpeedKmh,
      boostActive: stuntMeta.boostActive,
      boostTimer: stuntMeta.boostTimer,
      stuntScore: stuntMeta.stuntScore,
      comboCount: stuntMeta.comboCount,
      bannerText: stuntMeta.bannerText,
      ongoingRace: ongoingRace ?? prev.ongoingRace,
    },
    passedCheckpoint,
    completedLap,
    newBestLap,
  };
}
