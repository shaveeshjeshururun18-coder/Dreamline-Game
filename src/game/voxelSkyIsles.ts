/**
 * Vaanam Voxel Sky Isles — Floating 3D Voxel Archipelago & Interactive Block Builder
 *
 * Floating high above the southern-central turquoise ocean at (75, 345), Y = 34.0m:
 *  - 3 Floating Sky Islands with tapered rock undersides & sky waterfalls
 *  - Sea-level Sky Lift Pier at (75, 294) that teleports/lifts players up to Y = 34.0m
 *  - Interactive 1.5m-grid 3D Voxel Block Builder (8 curated PBR materials + 3 instant presets)
 *  - 4 Kinetic Emerald Jump Pads + 6 Golden Sky Glide Rings
 */

export const VOXEL_ISLES_CENTER = { x: 75, z: 345 } as const;
export const VOXEL_MAIN_Y = 34.0;
export const VOXEL_SIZE = 1.5;
export const MAX_PLAYER_VOXELS = 420;

export const VOXEL_ISLES_SPAWN = {
  x: VOXEL_ISLES_CENTER.x,
  y: VOXEL_MAIN_Y,
  z: VOXEL_ISLES_CENTER.z + 10.5,
} as const;

export const VOXEL_SKY_LIFT_PIER = {
  x: 75,
  y: 1.55,
  z: 294,
  halfX: 9.5,
  halfZ: 9.5,
} as const;

export type VoxelMaterialId =
  | 'grass'
  | 'sandstone'
  | 'glass'
  | 'gold'
  | 'crystal'
  | 'sakura_wood'
  | 'basalt'
  | 'water_cube';

export interface VoxelMaterialSpec {
  readonly id: VoxelMaterialId;
  readonly name: string;
  readonly colorHex: number;
  readonly cssHex: string;
  readonly roughness: number;
  readonly metalness: number;
  readonly emissiveHex?: number;
  readonly emissiveIntensity?: number;
  readonly opacity?: number;
}

export const VOXEL_PALETTE: readonly VoxelMaterialSpec[] = [
  { id: 'grass', name: 'Sky Turf', colorHex: 0x4ca968, cssHex: '#4CA968', roughness: 0.84, metalness: 0.02 },
  { id: 'sandstone', name: 'Temple Stone', colorHex: 0xd9be93, cssHex: '#D9BE93', roughness: 0.78, metalness: 0.05 },
  { id: 'sakura_wood', name: 'Sakura Timber', colorHex: 0x9c6244, cssHex: '#9C6244', roughness: 0.72, metalness: 0.06 },
  { id: 'basalt', name: 'Obsidian Slate', colorHex: 0x3b4254, cssHex: '#3B4254', roughness: 0.62, metalness: 0.18 },
  { id: 'gold', name: 'Sun Gold', colorHex: 0xeab308, cssHex: '#EAB308', roughness: 0.24, metalness: 0.85 },
  { id: 'crystal', name: 'Aether Crystal', colorHex: 0x38bdf8, cssHex: '#38BDF8', roughness: 0.18, metalness: 0.2, emissiveHex: 0x0ea5e9, emissiveIntensity: 0.75 },
  { id: 'glass', name: 'Sky Glass', colorHex: 0xcbeeff, cssHex: '#CBEEFF', roughness: 0.12, metalness: 0.1, opacity: 0.55 },
  { id: 'water_cube', name: 'Spring Cube', colorHex: 0x14b8a6, cssHex: '#14B8A6', roughness: 0.15, metalness: 0.08, opacity: 0.72 },
];

export interface VoxelBlock {
  readonly key: string;
  readonly gx: number;
  readonly gy: number;
  readonly gz: number;
  readonly materialId: VoxelMaterialId;
}

export interface FloatingVoxelIslandSpec {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly depth: number;
}

export const FLOATING_VOXEL_ISLANDS: readonly FloatingVoxelIslandSpec[] = [
  {
    id: 'vaanam_sanctuary',
    name: 'Vaanam Sanctuary Plaza',
    x: VOXEL_ISLES_CENTER.x,
    y: VOXEL_MAIN_Y,
    z: VOXEL_ISLES_CENTER.z,
    radius: 25,
    depth: 18,
  },
  {
    id: 'vaanam_emerald_temple',
    name: 'Emerald Temple Isle',
    x: VOXEL_ISLES_CENTER.x + 41,
    y: VOXEL_MAIN_Y + 2.5,
    z: VOXEL_ISLES_CENTER.z - 13,
    radius: 15,
    depth: 14,
  },
  {
    id: 'vaanam_cloud_spire',
    name: 'Cloud Spire Isle',
    x: VOXEL_ISLES_CENTER.x - 33,
    y: VOXEL_MAIN_Y + 4.0,
    z: VOXEL_ISLES_CENTER.z + 30,
    radius: 14,
    depth: 13,
  },
];

export interface VoxelJumpPad {
  readonly id: string;
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly launchVy: number;
}

export const VOXEL_JUMP_PADS: readonly VoxelJumpPad[] = [
  {
    id: 'vpad_east',
    name: 'East Temple Sky Pad',
    x: VOXEL_ISLES_CENTER.x + 19,
    y: VOXEL_MAIN_Y,
    z: VOXEL_ISLES_CENTER.z - 6,
    radius: 2.8,
    launchVy: 16.4,
  },
  {
    id: 'vpad_west',
    name: 'Cloud Spire Jump Pad',
    x: VOXEL_ISLES_CENTER.x - 16,
    y: VOXEL_MAIN_Y,
    z: VOXEL_ISLES_CENTER.z + 15,
    radius: 2.8,
    launchVy: 16.8,
  },
  {
    id: 'vpad_temple_return',
    name: 'Sanctuary Return Pad',
    x: VOXEL_ISLES_CENTER.x + 31,
    y: VOXEL_MAIN_Y + 2.5,
    z: VOXEL_ISLES_CENTER.z - 9,
    radius: 2.8,
    launchVy: 15.2,
  },
  {
    id: 'vpad_spire_apex',
    name: 'Stratosphere Launch Pad',
    x: VOXEL_ISLES_CENTER.x - 33,
    y: VOXEL_MAIN_Y + 4.0,
    z: VOXEL_ISLES_CENTER.z + 30,
    radius: 3.0,
    launchVy: 20.0,
  },
];

export interface VoxelSkyRing {
  readonly id: string;
  readonly index: number;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly radius: number;
  readonly rotY: number;
}

export const VOXEL_SKY_RINGS: readonly VoxelSkyRing[] = [
  { id: 'ring_1', index: 0, x: VOXEL_ISLES_CENTER.x + 28, y: VOXEL_MAIN_Y + 7.0, z: VOXEL_ISLES_CENTER.z - 9, radius: 4.5, rotY: 0.32 },
  { id: 'ring_2', index: 1, x: VOXEL_ISLES_CENTER.x + 44, y: VOXEL_MAIN_Y + 12.0, z: VOXEL_ISLES_CENTER.z + 10, radius: 4.5, rotY: 1.1 },
  { id: 'ring_3', index: 2, x: VOXEL_ISLES_CENTER.x + 12, y: VOXEL_MAIN_Y + 15.0, z: VOXEL_ISLES_CENTER.z + 34, radius: 4.5, rotY: 2.0 },
  { id: 'ring_4', index: 3, x: VOXEL_ISLES_CENTER.x - 22, y: VOXEL_MAIN_Y + 11.5, z: VOXEL_ISLES_CENTER.z + 24, radius: 4.5, rotY: 2.6 },
  { id: 'ring_5', index: 4, x: VOXEL_ISLES_CENTER.x - 28, y: VOXEL_MAIN_Y + 13.0, z: VOXEL_ISLES_CENTER.z - 12, radius: 4.5, rotY: 0.6 },
  { id: 'ring_6', index: 5, x: VOXEL_ISLES_CENTER.x + 2, y: VOXEL_MAIN_Y + 17.5, z: VOXEL_ISLES_CENTER.z - 26, radius: 4.5, rotY: 1.55 },
];

export type VoxelPresetId = 'sky_pagoda' | 'crystal_bridge' | 'watchtower';

export interface VoxelSkyIslesHudState {
  onSkyIsles: boolean;
  nearSkyLiftPier: boolean;
  selectedMaterial: VoxelMaterialId;
  placedBlockCount: number;
  ringsCollected: number;
  totalRings: number;
  ringScore: number;
}

const VOXEL_STORAGE_KEY = 'dreamline_vaanam_voxels_v1';

export function makeVoxelKey(gx: number, gy: number, gz: number): string {
  return `${gx},${gy},${gz}`;
}

export function worldToVoxelGrid(wx: number, wy: number, wz: number): { gx: number; gy: number; gz: number } {
  return {
    gx: Math.round((wx - VOXEL_ISLES_CENTER.x) / VOXEL_SIZE),
    gy: Math.round((wy - VOXEL_MAIN_Y) / VOXEL_SIZE),
    gz: Math.round((wz - VOXEL_ISLES_CENTER.z) / VOXEL_SIZE),
  };
}

export function voxelGridToWorld(gx: number, gy: number, gz: number): { x: number; y: number; z: number } {
  return {
    x: VOXEL_ISLES_CENTER.x + gx * VOXEL_SIZE,
    y: VOXEL_MAIN_Y + gy * VOXEL_SIZE + VOXEL_SIZE * 0.5,
    z: VOXEL_ISLES_CENTER.z + gz * VOXEL_SIZE,
  };
}

export function isOnVoxelSkyLiftPier(x: number, z: number, margin = 0): boolean {
  return (
    Math.abs(x - VOXEL_SKY_LIFT_PIER.x) <= VOXEL_SKY_LIFT_PIER.halfX + margin &&
    Math.abs(z - VOXEL_SKY_LIFT_PIER.z) <= VOXEL_SKY_LIFT_PIER.halfZ + margin
  );
}

export function isOnFloatingVoxelIsles(x: number, y: number, z: number): boolean {
  if (y < VOXEL_MAIN_Y - 12) return false;
  for (const isl of FLOATING_VOXEL_ISLANDS) {
    if (Math.hypot(x - isl.x, z - isl.z) <= isl.radius + 14) {
      return true;
    }
  }
  return Math.hypot(x - VOXEL_ISLES_CENTER.x, z - VOXEL_ISLES_CENTER.z) <= 68;
}

/**
 * Returns walkable floor Y on the floating voxel islands, player-placed voxel blocks,
 * or the sea-level Sky Lift Pier.
 */
export function getVoxelSkyFloorHeight(
  x: number,
  z: number,
  currentY: number,
  playerBlocks: readonly VoxelBlock[] = []
): number | null {
  // Check sea-level Sky Lift Pier when near surface
  if (currentY < 10 && isOnVoxelSkyLiftPier(x, z, 0.25)) {
    return VOXEL_SKY_LIFT_PIER.y;
  }

  // Only engage sky-island floors when the actor is elevated above Y = 22m
  if (currentY < 22) return null;

  let bestFloor: number | null = null;

  for (const isl of FLOATING_VOXEL_ISLANDS) {
    if (Math.hypot(x - isl.x, z - isl.z) <= isl.radius + 0.4) {
      if (bestFloor === null || isl.y > bestFloor) {
        bestFloor = isl.y;
      }
    }
  }

  // Walkable player-placed voxel blocks (if player is near/above top of block)
  const half = VOXEL_SIZE * 0.55;
  for (let i = 0; i < playerBlocks.length; i++) {
    const b = playerBlocks[i];
    const wp = voxelGridToWorld(b.gx, b.gy, b.gz);
    if (Math.abs(x - wp.x) <= half && Math.abs(z - wp.z) <= half) {
      const topY = wp.y + VOXEL_SIZE * 0.5;
      if (topY <= currentY + 1.85) {
        if (bestFloor === null || topY > bestFloor) {
          bestFloor = topY;
        }
      }
    }
  }

  return bestFloor;
}

export function findActiveVoxelJumpPad(x: number, y: number, z: number): VoxelJumpPad | null {
  for (const pad of VOXEL_JUMP_PADS) {
    if (Math.abs(y - pad.y) <= 2.2 && Math.hypot(x - pad.x, z - pad.z) <= pad.radius) {
      return pad;
    }
  }
  return null;
}

export function placeVoxelInFront(
  blocks: VoxelBlock[],
  playerX: number,
  playerY: number,
  playerZ: number,
  heading: number,
  materialId: VoxelMaterialId
): { blocks: VoxelBlock[]; placed: VoxelBlock | null } {
  if (blocks.length >= MAX_PLAYER_VOXELS) {
    return { blocks, placed: null };
  }
  const targetX = playerX + Math.sin(heading) * 3.0;
  const targetZ = playerZ + Math.cos(heading) * 3.0;
  const baseGrid = worldToVoxelGrid(targetX, playerY, targetZ);

  // Stack upward if a block already occupies that cell
  let gy = Math.max(-2, Math.min(24, baseGrid.gy));
  const occupied = new Set(blocks.map((b) => b.key));
  while (occupied.has(makeVoxelKey(baseGrid.gx, gy, baseGrid.gz)) && gy < 24) {
    gy += 1;
  }
  const key = makeVoxelKey(baseGrid.gx, gy, baseGrid.gz);
  if (occupied.has(key)) {
    return { blocks, placed: null };
  }
  const placed: VoxelBlock = {
    key,
    gx: baseGrid.gx,
    gy,
    gz: baseGrid.gz,
    materialId,
  };
  return { blocks: [...blocks, placed], placed };
}

export function removeVoxelInFront(
  blocks: VoxelBlock[],
  playerX: number,
  playerY: number,
  playerZ: number,
  heading: number
): { blocks: VoxelBlock[]; removed: VoxelBlock | null } {
  if (blocks.length === 0) return { blocks, removed: null };
  const aimX = playerX + Math.sin(heading) * 3.0;
  const aimZ = playerZ + Math.cos(heading) * 3.0;

  let bestIdx = -1;
  let bestDist = 4.2;
  for (let i = 0; i < blocks.length; i++) {
    const wp = voxelGridToWorld(blocks[i].gx, blocks[i].gy, blocks[i].gz);
    const d = Math.hypot(wp.x - aimX, wp.y - (playerY + 0.8), wp.z - aimZ);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  if (bestIdx < 0) return { blocks, removed: null };
  const removed = blocks[bestIdx];
  return {
    blocks: blocks.filter((_, idx) => idx !== bestIdx),
    removed,
  };
}

export function buildVoxelPreset(
  existing: VoxelBlock[],
  presetId: VoxelPresetId,
  anchorX: number,
  anchorY: number,
  anchorZ: number
): VoxelBlock[] {
  const origin = worldToVoxelGrid(anchorX, Math.max(VOXEL_MAIN_Y, anchorY), anchorZ);
  const byKey = new Map<string, VoxelBlock>();
  for (const b of existing) byKey.set(b.key, b);

  const add = (dx: number, dy: number, dz: number, materialId: VoxelMaterialId) => {
    if (byKey.size >= MAX_PLAYER_VOXELS) return;
    const gx = origin.gx + dx;
    const gy = Math.max(-2, Math.min(24, origin.gy + dy));
    const gz = origin.gz + dz;
    const key = makeVoxelKey(gx, gy, gz);
    byKey.set(key, { key, gx, gy, gz, materialId });
  };

  if (presetId === 'sky_pagoda') {
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        add(dx, 0, dz, 'sandstone');
      }
    }
    for (const [cx, cz] of [[-2, -2], [2, -2], [-2, 2], [2, 2]]) {
      add(cx, 1, cz, 'sakura_wood');
      add(cx, 2, cz, 'sakura_wood');
    }
    for (let dx = -2; dx <= 2; dx++) {
      for (let dz = -2; dz <= 2; dz++) {
        add(dx, 3, dz, Math.abs(dx) === 2 || Math.abs(dz) === 2 ? 'gold' : 'sakura_wood');
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        add(dx, 4, dz, 'gold');
      }
    }
    add(0, 5, 0, 'crystal');
  } else if (presetId === 'crystal_bridge') {
    for (let i = 1; i <= 10; i++) {
      const archY = Math.round(Math.sin((i / 11) * Math.PI) * 2);
      add(i, archY, -1, 'crystal');
      add(i, archY, 0, 'glass');
      add(i, archY, 1, 'crystal');
    }
  } else if (presetId === 'watchtower') {
    for (let y = 0; y < 5; y++) {
      for (const [cx, cz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
        add(cx, y, cz, 'basalt');
      }
    }
    for (let dx = -1; dx <= 1; dx++) {
      for (let dz = -1; dz <= 1; dz++) {
        add(dx, 5, dz, 'sandstone');
      }
    }
    add(0, 6, 0, 'crystal');
    add(0, 7, 0, 'gold');
  }

  return Array.from(byKey.values());
}

export function createStarterVoxelBlocks(): VoxelBlock[] {
  return buildVoxelPreset(
    [],
    'sky_pagoda',
    VOXEL_ISLES_CENTER.x - 10,
    VOXEL_MAIN_Y,
    VOXEL_ISLES_CENTER.z - 8
  );
}

export function loadSavedVoxelBlocks(): VoxelBlock[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return createStarterVoxelBlocks();
    }
    const raw = window.localStorage.getItem(VOXEL_STORAGE_KEY);
    if (!raw) return createStarterVoxelBlocks();
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return createStarterVoxelBlocks();
    const validIds = new Set(VOXEL_PALETTE.map((m) => m.id));
    return parsed
      .filter(
        (b): b is VoxelBlock =>
          b &&
          typeof b.gx === 'number' &&
          typeof b.gy === 'number' &&
          typeof b.gz === 'number' &&
          validIds.has(b.materialId)
      )
      .slice(0, MAX_PLAYER_VOXELS)
      .map((b) => ({
        key: makeVoxelKey(b.gx, b.gy, b.gz),
        gx: b.gx,
        gy: b.gy,
        gz: b.gz,
        materialId: b.materialId,
      }));
  } catch {
    return createStarterVoxelBlocks();
  }
}

export function saveVoxelBlocks(blocks: readonly VoxelBlock[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VOXEL_STORAGE_KEY, JSON.stringify(blocks.slice(0, MAX_PLAYER_VOXELS)));
  } catch {
    // ignore storage errors
  }
}
