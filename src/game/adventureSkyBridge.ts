/**
 * Grand Sky Adventure Suspension Bridge (வானுயர சாகசப் பாலம்) — Pure Spatial Logic Module
 *
 * A colossal, 412-meter-long, high-altitude walkable & drivable suspension sky bridge
 * soaring up to 36.5m above Blossom Valley, Kadalkarai Coast, and the 3-Ocean Convergence
 * (Bay of Bengal, North Atlantic & Pacific Reef), terminating at the East Ocean Sky-Atoll.
 *
 * Completely decoupled from Three.js for deterministic walkability, vehicle driving,
 * collision bounds, and unit testing.
 */

export const ADVENTURE_BRIDGE_Z = 66.0;
export const ADVENTURE_BRIDGE_START_X = -76.0;
export const ADVENTURE_BRIDGE_END_X = 336.0;
export const ADVENTURE_BRIDGE_LENGTH = ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X; // 412m
export const ADVENTURE_BRIDGE_HALF_WIDTH = 6.2; // 12.4m wide multi-modal Train + Glass Skywalk + Bus deck
export const ADVENTURE_BRIDGE_TRAIN_LANE_Z = ADVENTURE_BRIDGE_Z - 3.65; // North Steel Railway Track Lane
export const ADVENTURE_BRIDGE_BUS_LANE_Z = ADVENTURE_BRIDGE_Z + 3.65; // South Bus & Roadway Highway Lane

export const ADVENTURE_BRIDGE_WEST_RAMP_END_X = -4.0; // 72m smooth climbing ramp
export const ADVENTURE_BRIDGE_EAST_RAMP_START_X = 264.0; // 72m smooth descending ramp
export const ADVENTURE_BRIDGE_SPAN_BASE_Y = 26.5;
export const ADVENTURE_BRIDGE_PEAK_Y = 36.5;
export const ADVENTURE_BRIDGE_MID_X = 130.0;

export const ADVENTURE_BRIDGE_TOWERS_X = [16.0, 130.0, 244.0] as const;
export const ADVENTURE_BRIDGE_TOWER_HEIGHTS = [58.0, 64.0, 58.0] as const;

export const ADVENTURE_BRIDGE_EAST_ATOLL = {
  x: 348.0,
  z: ADVENTURE_BRIDGE_Z,
  radius: 16.5,
  deckY: 1.4,
} as const;

export const ADVENTURE_BRIDGE_WEST_ENTRY = {
  x: -74.0,
  z: ADVENTURE_BRIDGE_Z,
} as const;

export const ADVENTURE_BRIDGE_SUMMIT_SPAWN = {
  x: 118.0,
  y: ADVENTURE_BRIDGE_PEAK_Y,
  z: ADVENTURE_BRIDGE_Z,
} as const;

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * Computes the continuous deck elevation Y (meters) at any world X along the 412m Sky Bridge.
 * - West ramp (-76..-4): climbs smoothly from y = 0.50m to 26.5m
 * - High suspension sky arch (-4..264): arches gracefully from 26.5m up to 36.5m peak at x = 130
 * - East ramp (264..336): descends smoothly from 26.5m down to 1.4m onto the East Ocean Sky-Atoll
 */
export function sampleAdventureBridgeDeckY(x: number): number {
  if (x <= ADVENTURE_BRIDGE_START_X) return 0.5;
  if (x >= ADVENTURE_BRIDGE_END_X) return ADVENTURE_BRIDGE_EAST_ATOLL.deckY;

  if (x < ADVENTURE_BRIDGE_WEST_RAMP_END_X) {
    const t = smoothstep(ADVENTURE_BRIDGE_START_X, ADVENTURE_BRIDGE_WEST_RAMP_END_X, x);
    return 0.5 + t * (ADVENTURE_BRIDGE_SPAN_BASE_Y - 0.5);
  }

  if (x > ADVENTURE_BRIDGE_EAST_RAMP_START_X) {
    const t = smoothstep(ADVENTURE_BRIDGE_EAST_RAMP_START_X, ADVENTURE_BRIDGE_END_X, x);
    return ADVENTURE_BRIDGE_SPAN_BASE_Y * (1 - t) + ADVENTURE_BRIDGE_EAST_ATOLL.deckY * t;
  }

  // Parabolic / sinusoidal high suspension arch over the 3-Ocean Convergence
  const spanLen = ADVENTURE_BRIDGE_EAST_RAMP_START_X - ADVENTURE_BRIDGE_WEST_RAMP_END_X;
  const u = (x - ADVENTURE_BRIDGE_WEST_RAMP_END_X) / spanLen; // 0..1
  const arch = Math.sin(u * Math.PI);
  return (
    ADVENTURE_BRIDGE_SPAN_BASE_Y +
    arch * (ADVENTURE_BRIDGE_PEAK_Y - ADVENTURE_BRIDGE_SPAN_BASE_Y)
  );
}

/**
 * Returns the deck slope angle (radians, positive = climbing east) at world X.
 */
export function sampleAdventureBridgeSlope(x: number): number {
  const eps = 0.5;
  const dy = sampleAdventureBridgeDeckY(x + eps) - sampleAdventureBridgeDeckY(x - eps);
  return Math.atan2(dy, 2 * eps);
}

/**
 * True if (x, z) lies on the East Ocean Sky-Atoll circular landing terrace at the eastern end of the bridge.
 */
export function isOnAdventureBridgeEastAtoll(x: number, z: number, pad = 0): boolean {
  return (
    Math.hypot(x - ADVENTURE_BRIDGE_EAST_ATOLL.x, z - ADVENTURE_BRIDGE_EAST_ATOLL.z) <=
    ADVENTURE_BRIDGE_EAST_ATOLL.radius + pad
  );
}

/**
 * True if (x, z) lies on one of the two cantilevered Glass Sky-Lookout Balconies at mid-span (x = 130).
 */
export function isOnAdventureBridgeLookout(x: number, z: number): boolean {
  const dx = x - ADVENTURE_BRIDGE_MID_X;
  const absDz = Math.abs(z - ADVENTURE_BRIDGE_Z);
  if (absDz < ADVENTURE_BRIDGE_HALF_WIDTH - 0.2 || absDz > ADVENTURE_BRIDGE_HALF_WIDTH + 5.2) {
    return false;
  }
  const relZ = absDz - (ADVENTURE_BRIDGE_HALF_WIDTH - 0.4);
  return (dx * dx) / (11.5 * 11.5) + (relZ * relZ) / (5.6 * 5.6) <= 1.0;
}

/**
 * True if (x, z) is within the 2D footprint of the bridge deck or cantilevered glass lookouts.
 */
export function isInsideAdventureBridgeFootprint(x: number, z: number, padWidth = 0.35): boolean {
  if (isOnAdventureBridgeEastAtoll(x, z, padWidth)) return true;
  if (isOnAdventureBridgeLookout(x, z)) return true;
  return (
    x >= ADVENTURE_BRIDGE_START_X - 2.0 &&
    x <= ADVENTURE_BRIDGE_END_X + 2.0 &&
    Math.abs(z - ADVENTURE_BRIDGE_Z) <= ADVENTURE_BRIDGE_HALF_WIDTH + padWidth
  );
}

/**
 * Floor-aware walkable & drivable height for the Grand Sky Adventure Suspension Bridge.
 * - On the East Ocean Sky-Atoll: always returns dry island terrace height (1.4m).
 * - Near the West ground entry ramp (where deck is close to ground): engages seamlessly from ground.
 * - On the elevated main sky span & glass lookouts: engages when currentY >= deckY - 3.8m so players
 *   walking/driving up the ramps or landing from above ride smoothly across at 36.5m while boats,
 *   swimmers, trains, and cars underneath pass freely below!
 */
export function getAdventureBridgeFloorHeight(
  x: number,
  z: number,
  currentY: number
): number | null {
  if (isOnAdventureBridgeEastAtoll(x, z, 0.2)) {
    const deckY =
      x <= ADVENTURE_BRIDGE_END_X && Math.abs(z - ADVENTURE_BRIDGE_Z) <= ADVENTURE_BRIDGE_HALF_WIDTH + 0.35
        ? Math.max(ADVENTURE_BRIDGE_EAST_ATOLL.deckY, sampleAdventureBridgeDeckY(x))
        : ADVENTURE_BRIDGE_EAST_ATOLL.deckY;
    if (currentY >= deckY - 4.2 || currentY <= ADVENTURE_BRIDGE_EAST_ATOLL.deckY + 2.5) {
      return deckY;
    }
  }

  const onDeck =
    x >= ADVENTURE_BRIDGE_START_X - 2.0 &&
    x <= ADVENTURE_BRIDGE_END_X + 2.0 &&
    Math.abs(z - ADVENTURE_BRIDGE_Z) <= ADVENTURE_BRIDGE_HALF_WIDTH + 0.35;
  const onLookout = isOnAdventureBridgeLookout(x, z);

  if (!onDeck && !onLookout) return null;

  const deckY = onLookout
    ? sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_MID_X)
    : sampleAdventureBridgeDeckY(x);

  // Seamless ramp entry engagement near both grounded ends & generous climb tolerance for fast bikes/cars
  const nearGroundedRamp = deckY <= 5.5;
  if (nearGroundedRamp || currentY >= deckY - 5.2) {
    return deckY;
  }

  return null;
}

/**
 * True when a walker, bicycle, motorbike, or car at (x, z, currentY) is riding on the elevated
 * Grand Sky Adventure Suspension Bridge or East Ocean Sky-Atoll (and therefore safely above ocean water).
 */
export function isOnElevatedAdventureBridge(
  x: number,
  z: number,
  currentY: number
): boolean {
  return getAdventureBridgeFloorHeight(x, z, currentY + 1.4) !== null;
}

export interface BridgeTransitPose {
  x: number;
  y: number;
  z: number;
  slope: number;
  heading: number;
  speedMps: number;
  direction: 1 | -1;
}

/**
 * Computes a smooth back-and-forth shuttle coordinate along [minX, maxX] with gentle station deceleration.
 */
function sampleShuttle1D(
  time: number,
  periodSec: number,
  phaseOffset: number,
  minX: number,
  maxX: number
): { x: number; vx: number; direction: 1 | -1 } {
  const omega = (Math.PI * 2) / periodSec;
  const theta = time * omega + phaseOffset;
  const s = 0.5 - 0.5 * Math.cos(theta); // 0..1 smoothly easing at both ends
  const x = minX + s * (maxX - minX);
  const dsDt = 0.5 * Math.sin(theta) * omega;
  const vx = dsDt * (maxX - minX);
  const direction: 1 | -1 = vx >= 0 ? 1 : -1;
  return { x, vx, direction };
}

/**
 * Pure deterministic pose for the 3-Car Sky Bridge Express Train gliding across the North Railway Track
 * from the Blossom Valley West Entry (-62) over the 36.5m arch peak to the East Ocean Sky-Atoll (322).
 * Pass carOffsetM = -10.8, 0, +10.8 for rear, middle, and lead carriages so each car tilts independently!
 */
export function sampleBridgeExpressTrain(time: number, carOffsetM = 0): BridgeTransitPose {
  const { x: centerX, vx, direction } = sampleShuttle1D(time, 44.0, 0.35, -56.0, 316.0);
  const carX = Math.max(
    ADVENTURE_BRIDGE_START_X + 4.0,
    Math.min(ADVENTURE_BRIDGE_END_X - 4.0, centerX + carOffsetM * direction)
  );
  const y = sampleAdventureBridgeDeckY(carX);
  const slope = sampleAdventureBridgeSlope(carX);
  return {
    x: carX,
    y,
    z: ADVENTURE_BRIDGE_TRAIN_LANE_Z,
    slope,
    heading: direction === 1 ? Math.PI * 0.5 : -Math.PI * 0.5,
    speedMps: Math.abs(vx),
    direction,
  };
}

/**
 * Pure deterministic pose for the Dreamline Sky Bridge Panoramic Express Bus gliding across
 * the South Roadway Lane (z = 69.65), staggered out of phase with the Sky Train so they
 * dramatically pass each other high above the 3 Oceans!
 */
export function sampleBridgeExpressBus(time: number): BridgeTransitPose {
  const { x, vx, direction } = sampleShuttle1D(time, 38.0, Math.PI + 0.65, -66.0, 326.0);
  const y = sampleAdventureBridgeDeckY(x);
  const slope = sampleAdventureBridgeSlope(x);
  return {
    x,
    y,
    z: ADVENTURE_BRIDGE_BUS_LANE_Z,
    slope,
    heading: direction === 1 ? Math.PI * 0.5 : -Math.PI * 0.5,
    speedMps: Math.abs(vx),
    direction,
  };
}

