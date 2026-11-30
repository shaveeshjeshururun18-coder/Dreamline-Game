/**
 * Direct walkable & drivable Suspension Causeway Bridge linking
 * Dinosaur Island (NE coast) straight across the turquoise channel to
 * Vana Wildlife Sanctuary Island (SW coast).
 *
 * Keeps both islands' ecosystems 100% separate (Dinosaurs ONLY on Dinosaur Island,
 * Normal Wildlife ONLY on Vana Wildlife Sanctuary Island) while letting explorers,
 * safari jeeps, bikes, cars, and AETHERIA V-01 cross effortlessly between them!
 *
 * Leaf module with zero imports so terrain.ts, dinosaurIsland.ts, and wildlifeIsland.ts
 * can all depend on it without circular initialization issues.
 */
const DINO_ISLAND_CX = 560;
const DINO_ISLAND_CZ = 195;
const WILDLIFE_ISLAND_CX = 725;
const WILDLIFE_ISLAND_CZ = -155;

const DX = WILDLIFE_ISLAND_CX - DINO_ISLAND_CX; // +165
const DZ = WILDLIFE_ISLAND_CZ - DINO_ISLAND_CZ; // -350
const CENTER_DIST = Math.hypot(DX, DZ); // ~386.94m
const DIR_X = DX / CENTER_DIST; // ~+0.4264
const DIR_Z = DZ / CENTER_DIST; // ~-0.9045
const PERP_X = -DIR_Z;
const PERP_Z = DIR_X;

const START_FROM_DINO_R = 198.0; // Inside Dinosaur Island NE shoreline
const END_FROM_WILDLIFE_R = 88.0; // Inside Vana Wildlife Island SW shoreline

export const DINO_WILDLIFE_BRIDGE = {
  startX: DINO_ISLAND_CX + DIR_X * START_FROM_DINO_R,
  startZ: DINO_ISLAND_CZ + DIR_Z * START_FROM_DINO_R,
  endX: WILDLIFE_ISLAND_CX - DIR_X * END_FROM_WILDLIFE_R,
  endZ: WILDLIFE_ISLAND_CZ - DIR_Z * END_FROM_WILDLIFE_R,
  dirX: DIR_X,
  dirZ: DIR_Z,
  perpX: PERP_X,
  perpZ: PERP_Z,
  length: CENTER_DIST - START_FROM_DINO_R - END_FROM_WILDLIFE_R, // ~100.9m
  halfWidth: 9.2, // Wide 18.4m two-lane road + twin elevated wooden pedestrian boardwalks
  shoreY: 2.35,
  crownY: 5.45,
  headingRad: Math.atan2(DIR_X, DIR_Z),
} as const;

export const DINO_WILDLIFE_BRIDGE_MIDPOINT = {
  x: (DINO_WILDLIFE_BRIDGE.startX + DINO_WILDLIFE_BRIDGE.endX) * 0.5,
  z: (DINO_WILDLIFE_BRIDGE.startZ + DINO_WILDLIFE_BRIDGE.endZ) * 0.5,
} as const;

/**
 * Projects world point (x, z) onto the Dino-to-Wildlife Connecting Bridge axis:
 * - `along`: distance in meters from Dinosaur Island landing (0..length)
 * - `across`: perpendicular signed offset from bridge centerline
 */
export function projectToDinoWildlifeBridge(x: number, z: number): {
  along: number;
  across: number;
  t: number;
} {
  const rx = x - DINO_WILDLIFE_BRIDGE.startX;
  const rz = z - DINO_WILDLIFE_BRIDGE.startZ;
  const along = rx * DINO_WILDLIFE_BRIDGE.dirX + rz * DINO_WILDLIFE_BRIDGE.dirZ;
  const across = rx * DINO_WILDLIFE_BRIDGE.perpX + rz * DINO_WILDLIFE_BRIDGE.perpZ;
  return {
    along,
    across,
    t: along / DINO_WILDLIFE_BRIDGE.length,
  };
}

export function isOnDinoWildlifeBridge(x: number, z: number, pad = 0): boolean {
  const { along, across } = projectToDinoWildlifeBridge(x, z);
  return (
    along >= -pad &&
    along <= DINO_WILDLIFE_BRIDGE.length + pad &&
    Math.abs(across) <= DINO_WILDLIFE_BRIDGE.halfWidth + pad
  );
}

/**
 * Returns smooth arched deck elevation for the Dino-to-Wildlife Connecting Bridge,
 * or null if (x, z) is outside the bridge footprint.
 */
export function dinoWildlifeBridgeHeightAt(x: number, z: number): number | null {
  const { along, across, t } = projectToDinoWildlifeBridge(x, z);
  if (
    along < -4.0 ||
    along > DINO_WILDLIFE_BRIDGE.length + 4.0 ||
    Math.abs(across) > DINO_WILDLIFE_BRIDGE.halfWidth
  ) {
    return null;
  }
  const u = Math.max(0, Math.min(1, t));
  const arch = Math.sin(u * Math.PI);
  return (
    DINO_WILDLIFE_BRIDGE.shoreY +
    arch * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY)
  );
}
