/**
 * Pure simulation logic for the Joined & Expanded Sakura Grand Tunnel
 * and Multi-Style Simultaneous Express Trains:
 * - Indian Style: Vande Bharat / Rajdhani Express (Saffron, Pearl White & Royal Navy)
 * - Maglev Style: L0-Series Maglev Aero Bullet (Pearl White, Cobalt & Glowing Cyan Levitation Coils)
 * - Japanese Style: E5 Sakura Shinkansen Bullet (Emerald Teal, Snow White & Sakura Pink)
 *
 * All 3 trains operate simultaneously across the dual-track Joined Sakura Canal &
 * Expanded Sakura Grand Tunnel alongside our World Train DL-402, guaranteeing at least
 * 2 iconic trains are actively crossing & passing each other at all times.
 */

export type SakuraExpressStyle =
  | 'indian_express'
  | 'maglev_express'
  | 'japanese_shinkansen';

export interface SakuraExpressTrainSpec {
  id: string;
  name: string;
  shortLabel: string;
  style: SakuraExpressStyle;
  /** Track lane: 0 = Westbound/Northbound Canal Track (shared w/ DL-402 corridor), 1 = East Parallel Express & Maglev Track */
  trackLane: 0 | 1;
  /** Lateral offset in meters added to base trackOffsetN */
  extraTrackOffsetN: number;
  /** Hover elevation above rail head (Maglev floats 0.24m over glowing cyan coils!) */
  hoverHeightM: number;
  /** Cruise speed in m/s */
  cruiseSpeedMps: number;
  /** Initial localZ along the 220m Sakura Canal corridor (-110..+110) */
  initialLocalZ: number;
  /** Initial direction along localZ (+1 = northbound into Joined Sakura Tunnel, -1 = southbound) */
  initialDir: 1 | -1;
  /** Dwell duration at Horikawa Station platform (seconds) */
  stationDwellSec: number;
  /** Number of articulated cars */
  carCount: number;
}

export interface SakuraExpressTrainState {
  id: string;
  name: string;
  shortLabel: string;
  style: SakuraExpressStyle;
  trackLane: 0 | 1;
  extraTrackOffsetN: number;
  hoverHeightM: number;
  localZ: number;
  dir: 1 | -1;
  speedMps: number;
  speedKmh: number;
  dwellTimer: number;
  inJoinedTunnel: boolean;
  status: string;
}

export interface SakuraMultiTrainsSummary {
  activeCount: number;
  movingCount: number;
  inTunnelCount: number;
  fastestKmh: number;
  activeStyleLabels: string[];
  statusHeadline: string;
}

/**
 * Joined & Expanded Sakura Grand Tunnel coordinates in Canal Local-Z frame.
 * Joins the canal waterway arch seamlessly with BOTH Track 1 (DL-402 + Shinkansen/Indian)
 * and Track 2 (Parallel Maglev & Express Track) with open pass-through portals on both ends!
 */
export const SAKURA_JOINED_TUNNEL = {
  startLocalZ: 48,
  endLocalZ: 108,
  lengthM: 60,
  track2ExtraOffsetN: 4.5,
  tunnelInnerHeightM: 7.4,
  stationStopLocalZ: 12,
} as const;

export const SAKURA_EXPRESS_TRAIN_SPECS: readonly SakuraExpressTrainSpec[] = [
  {
    id: 'sakura_indian_express',
    name: 'Vande Bharat Indian Express',
    shortLabel: 'Indian Express',
    style: 'indian_express',
    trackLane: 0,
    extraTrackOffsetN: 0.0,
    hoverHeightM: 0.0,
    cruiseSpeedMps: 14.5,
    initialLocalZ: 62, // Starts entering the Joined Sakura Tunnel heading North (+Z)
    initialDir: 1,
    stationDwellSec: 2.6,
    carCount: 3,
  },
  {
    id: 'sakura_maglev_aero',
    name: 'L0 Maglev Bullet Express',
    shortLabel: 'Maglev',
    style: 'maglev_express',
    trackLane: 1,
    extraTrackOffsetN: SAKURA_JOINED_TUNNEL.track2ExtraOffsetN,
    hoverHeightM: 0.24,
    cruiseSpeedMps: 21.5,
    initialLocalZ: 88, // Starts gliding South (-Z) through the Joined Sakura Tunnel at the same time!
    initialDir: -1,
    stationDwellSec: 1.4,
    carCount: 3,
  },
  {
    id: 'sakura_japanese_shinkansen',
    name: 'E5 Sakura Shinkansen',
    shortLabel: 'Shinkansen',
    style: 'japanese_shinkansen',
    trackLane: 1,
    extraTrackOffsetN: SAKURA_JOINED_TUNNEL.track2ExtraOffsetN,
    hoverHeightM: 0.0,
    cruiseSpeedMps: 18.0,
    initialLocalZ: -44, // Approaching Horikawa Canal Station heading North (+Z) toward Joined Tunnel!
    initialDir: 1,
    stationDwellSec: 2.2,
    carCount: 3,
  },
] as const;

export function isLocalZInsideJoinedSakuraTunnel(localZ: number): boolean {
  return (
    localZ >= SAKURA_JOINED_TUNNEL.startLocalZ &&
    localZ <= SAKURA_JOINED_TUNNEL.endLocalZ
  );
}

export function createInitialSakuraMultiTrainStates(): SakuraExpressTrainState[] {
  return SAKURA_EXPRESS_TRAIN_SPECS.map((spec) => {
    const inTunnel = isLocalZInsideJoinedSakuraTunnel(spec.initialLocalZ);
    return {
      id: spec.id,
      name: spec.name,
      shortLabel: spec.shortLabel,
      style: spec.style,
      trackLane: spec.trackLane,
      extraTrackOffsetN: spec.extraTrackOffsetN,
      hoverHeightM: spec.hoverHeightM,
      localZ: spec.initialLocalZ,
      dir: spec.initialDir,
      speedMps: spec.cruiseSpeedMps * 0.85,
      speedKmh: Math.round(spec.cruiseSpeedMps * 0.85 * 3.6),
      dwellTimer: 0,
      inJoinedTunnel: inTunnel,
      status: inTunnel ? `${spec.shortLabel} in Joined Tunnel` : `${spec.shortLabel} Cruising`,
    };
  });
}

/**
 * Advances all 3 multi-style express trains smoothly along the dual-track Sakura Canal &
 * Joined Expanded Sakura Tunnel corridor, maintaining safe separation on shared lanes
 * so 2+ trains are ALWAYS actively running simultaneously.
 */
export function stepSakuraMultiTrains(
  states: SakuraExpressTrainState[],
  dt: number,
  canalLength = 220
): SakuraMultiTrainsSummary {
  const safeDt = Math.max(0.001, Math.min(0.1, dt));
  const halfLen = canalLength * 0.5;
  const minZ = -halfLen + 10;
  const maxZ = halfLen - 6;
  const stopZ = SAKURA_JOINED_TUNNEL.stationStopLocalZ;

  let movingCount = 0;
  let inTunnelCount = 0;
  let fastestKmh = 0;

  for (let i = 0; i < states.length; i++) {
    const tr = states[i];
    const spec = SAKURA_EXPRESS_TRAIN_SPECS[i] ?? SAKURA_EXPRESS_TRAIN_SPECS[0];

    // Prevent same-track overlap: gently separate trains sharing trackLane 1
    let laneThrottleScale = 1.0;
    for (let j = 0; j < states.length; j++) {
      if (i === j) continue;
      const other = states[j];
      if (other.trackLane !== tr.trackLane) continue;
      const ahead = (other.localZ - tr.localZ) * tr.dir;
      if (ahead > 0 && ahead < 44) {
        if (other.dir === tr.dir) {
          laneThrottleScale = Math.min(laneThrottleScale, 0.35);
        } else {
          // Opposite directions on Track 1: flip cleanly at tunnel portal if too close
          if (ahead < 28) {
            tr.dir = tr.dir > 0 ? -1 : 1;
          }
        }
      }
    }

    if (tr.dwellTimer > 0) {
      tr.dwellTimer = Math.max(0, tr.dwellTimer - safeDt);
      tr.speedMps = 0;
      tr.status = `${tr.shortLabel} Boarding`;
    } else {
      const distToStop = Math.abs(tr.localZ - stopZ);
      const approachingStop =
        spec.style !== 'maglev_express' &&
        ((tr.dir > 0 && tr.localZ < stopZ && distToStop < 16) ||
          (tr.dir < 0 && tr.localZ > stopZ && distToStop < 16));

      const targetSpeed =
        (approachingStop
          ? Math.max(2.2, (distToStop / 16) * spec.cruiseSpeedMps)
          : spec.cruiseSpeedMps) * laneThrottleScale;

      tr.speedMps += (targetSpeed - tr.speedMps) * Math.min(1, safeDt * 3.0);

      const prevZ = tr.localZ;
      tr.localZ += tr.dir * tr.speedMps * safeDt;

      // Brief smooth station stop for Indian Express & Shinkansen (Maglev blasts express through!)
      if (
        spec.style !== 'maglev_express' &&
        ((tr.dir > 0 && prevZ < stopZ && tr.localZ >= stopZ) ||
          (tr.dir < 0 && prevZ > stopZ && tr.localZ <= stopZ))
      ) {
        tr.localZ = stopZ;
        tr.speedMps = 0;
        tr.dwellTimer = spec.stationDwellSec;
      }

      if (tr.localZ >= maxZ) {
        tr.localZ = maxZ;
        tr.dir = -1;
      } else if (tr.localZ <= minZ) {
        tr.localZ = minZ;
        tr.dir = 1;
      }
    }

    tr.speedKmh = Math.round(Math.abs(tr.speedMps) * 3.6);
    tr.inJoinedTunnel = isLocalZInsideJoinedSakuraTunnel(tr.localZ);
    if (tr.dwellTimer <= 0 && tr.speedMps > 0.5) {
      movingCount += 1;
      tr.status = tr.inJoinedTunnel
        ? `${tr.shortLabel} in Joined Tunnel`
        : `${tr.shortLabel} (${tr.dir > 0 ? 'North' : 'South'})`;
    }
    if (tr.inJoinedTunnel) inTunnelCount += 1;
    if (tr.speedKmh > fastestKmh) fastestKmh = tr.speedKmh;
  }

  return {
    activeCount: states.length,
    movingCount,
    inTunnelCount,
    fastestKmh,
    activeStyleLabels: states.map((s) => s.shortLabel),
    statusHeadline: `${movingCount} Live Trains · Indian Express · Maglev · Shinkansen + DL-402`,
  };
}
