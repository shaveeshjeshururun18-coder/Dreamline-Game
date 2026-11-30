/**
 * Sakuragawa Combined Sakura Tunnel-Channel ("சகுரா சுரங்கக் கால்வாய்" · 桜川トンネル運河)
 *
 * Pure parametric geometry, terrain carving, arched footbridge elevation,
 * swimmable waterway checks, and animated canal skiff sampling for the combined
 * Sakura Waterway Channel + Twin-Arch Sakura Grand Tunnel positioned directly
 * along the north front of Sakuragawa Main Station (x = -29..+28, z = 5.0),
 * unified with the main railway line (z = 9.6) on the West Grand Tunnel approach.
 */

export const SAKURA_CHANNEL_BOUNDS = {
  minX: -29.0,
  maxX: 28.0,
  centerZ: 5.0,
  waterHalfWidth: 1.75, // water spans z = 3.25..6.75 (3.5m clear Japanese canal)
  wallOuterHalfWidth: 2.35, // stone walls span z = 2.65..7.35 (leaves 2.25m clear to rail centerline z = 9.6)
  bedY: -1.15,
  waterY: -0.22,
  copingY: 0.48,
} as const;

export const SAKURA_CHANNEL_BRIDGE = {
  centerX: 0.0,
  halfWidthX: 3.2, // x = -3.2..+3.2 (6.4m grand Sakura pedestrian & vehicle bridge)
  minZ: 2.0,
  maxZ: 8.0,
  endY: 0.42,
  crownY: 1.08,
} as const;

/**
 * West Combined Twin-Arch Sakura Grand Tunnel uniting BOTH:
 * - North Vault: Sakura Waterway Canal Arch (z = 5.0)
 * - South Vault: Mainline Railway Arch (z = 9.6, 6.8m clear headroom for DL-402 Express)
 */
export const SAKURA_COMBINED_WEST_TUNNEL = {
  minX: -29.0,
  maxX: -15.0,
  canalCenterZ: 5.0,
  railCenterZ: 9.6,
  minZ: 2.2,
  maxZ: 12.6,
  innerHeightM: 6.8,
  roofThicknessM: 1.25,
} as const;

/**
 * East Sakura Canal Arch Tunnel framing the eastern canal portal clear of the
 * Sakuragawa overhead railway footbridge (x = 14.5).
 */
export const SAKURA_COMBINED_EAST_TUNNEL = {
  minX: 17.5,
  maxX: 28.0,
  centerZ: 5.0,
  minZ: 2.2,
  maxZ: 7.8,
  innerHeightM: 4.5,
  roofThicknessM: 0.95,
} as const;

export const SAKURA_TUNNEL_PORTAL_POS = {
  x: -14.2,
  z: 1.65,
} as const;

export interface SakuraChannelBoatPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  bobRoll: number;
  bobPitch: number;
  inTunnel: boolean;
}

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = clamp01((x - edge0) / (edge1 - edge0));
  return t * t * (3 - 2 * t);
}

/**
 * True if (x, z) lies on the central walkable arched Sakura Footbridge spanning the channel.
 */
export function isOnSakuraChannelBridge(x: number, z: number, pad = 0): boolean {
  return (
    Math.abs(x - SAKURA_CHANNEL_BRIDGE.centerX) <= SAKURA_CHANNEL_BRIDGE.halfWidthX + pad &&
    z >= SAKURA_CHANNEL_BRIDGE.minZ - pad &&
    z <= SAKURA_CHANNEL_BRIDGE.maxZ + pad
  );
}

/**
 * Walkable elevation on the central curved Sakura Arch Footbridge (returns null when off bridge).
 */
export function sakuraChannelBridgeHeightAt(x: number, z: number): number | null {
  if (!isOnSakuraChannelBridge(x, z)) return null;
  const span = SAKURA_CHANNEL_BRIDGE.maxZ - SAKURA_CHANNEL_BRIDGE.minZ;
  const t = clamp01((z - SAKURA_CHANNEL_BRIDGE.minZ) / span);
  const arch = Math.sin(t * Math.PI);
  return SAKURA_CHANNEL_BRIDGE.endY + (SAKURA_CHANNEL_BRIDGE.crownY - SAKURA_CHANNEL_BRIDGE.endY) * arch;
}

/**
 * True if (x, z) is inside the Sakuragawa Station Sakura Canal water trough (excluding the arched bridge).
 */
export function isInSakuraStationChannelWater(x: number, z: number): boolean {
  if (isOnSakuraChannelBridge(x, z, 0.05)) return false;
  return (
    x >= SAKURA_CHANNEL_BOUNDS.minX &&
    x <= SAKURA_CHANNEL_BOUNDS.maxX &&
    Math.abs(z - SAKURA_CHANNEL_BOUNDS.centerZ) <= SAKURA_CHANNEL_BOUNDS.waterHalfWidth
  );
}

/**
 * Carves the sunken masonry canal channel cleanly into the Sakuragawa Station front terrain
 * while leaving the north promenade (z <= 2.35) and railway roadbed (z >= 7.65) untouched.
 */
export function applySakuraChannelTerrainHeight(x: number, z: number, baseH: number): number {
  const b = SAKURA_CHANNEL_BOUNDS;
  if (x < b.minX - 2.0 || x > b.maxX + 2.0) return baseH;
  const dz = Math.abs(z - b.centerZ);
  if (dz > b.wallOuterHalfWidth + 0.65) return baseH;

  // Longitudinal fade only outside tunnel mouths
  const xFadeLeft = smoothstep(b.minX - 1.8, b.minX + 0.4, x);
  const xFadeRight = 1 - smoothstep(b.maxX - 0.4, b.maxX + 1.8, x);
  const xFactor = xFadeLeft * xFadeRight;
  if (xFactor <= 0.001) return baseH;

  // Steep stone-bank drop into canal bed
  const bankFactor = 1 - smoothstep(b.waterHalfWidth - 0.12, b.wallOuterHalfWidth - 0.05, dz);
  const blend = xFactor * bankFactor;
  if (blend <= 0.001) return baseH;

  return baseH * (1 - blend) + b.bedY * blend;
}

/**
 * Deterministic animation for the traditional Japanese Sakura Canal Skiff boat gliding
 * continuously along the entire channel through BOTH tunnel portals and beneath the bridge.
 */
export function sampleSakuraChannelBoat(elapsed: number): SakuraChannelBoatPose {
  const minX = SAKURA_CHANNEL_BOUNDS.minX + 3.0;
  const maxX = SAKURA_CHANNEL_BOUNDS.maxX - 3.0;
  const span = maxX - minX;
  const period = 36.0;
  const cycle = ((elapsed / period) % 1 + 1) % 1;
  // Smooth ping-pong with gentle turnaround slowdown inside each tunnel mouth
  const wave = 0.5 - 0.5 * Math.cos(cycle * Math.PI * 2);
  const x = minX + wave * span;
  const dirSign = Math.sin(cycle * Math.PI * 2) >= 0 ? 1 : -1;
  const heading = dirSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
  const z = SAKURA_CHANNEL_BOUNDS.centerZ + Math.sin(elapsed * 0.7) * 0.14;
  const y = SAKURA_CHANNEL_BOUNDS.waterY + 0.08 + Math.sin(elapsed * 2.2) * 0.025;
  const inTunnel =
    x <= SAKURA_COMBINED_WEST_TUNNEL.maxX || x >= SAKURA_COMBINED_EAST_TUNNEL.minX;

  return {
    x,
    y,
    z,
    heading,
    bobRoll: Math.sin(elapsed * 1.9) * 0.035,
    bobPitch: Math.cos(elapsed * 1.5) * 0.02,
    inTunnel,
  };
}
