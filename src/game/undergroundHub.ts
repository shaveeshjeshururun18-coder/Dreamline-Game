/**
 * Pure Logic & Subterranean Network Schematic for the Unified DREAMLINE Underground System.
 *
 * Powers the dedicated Underground System Control Page (UndergroundSystemModal.tsx) and
 * ensures smooth, frustration-free subterranean entry, mode switching, route guidance,
 * and portal exits (fixing the portal auto-eject trap and providing clean 2D schematic coordinates).
 */

import {
  UNDERGROUND_ROAD_PORTALS,
  UNDERGROUND_ROAD_SEGMENTS,
  type UndergroundPortalId,
  type UndergroundRoadPortal,
} from './undergroundRoad';

export type UndergroundTravelPresetId =
  | 'land_jeep'
  | 'land_batmobile'
  | 'land_bus'
  | 'land_bike'
  | 'land_walk'
  | 'rail_dl402'
  | 'air_aetheria'
  | 'air_heli'
  | 'air_vtol';

export interface UndergroundTravelPreset {
  id: UndergroundTravelPresetId;
  label: string;
  domain: 'land' | 'rail' | 'air';
  vehicleId: string;
  tagline: string;
}

export const UNDERGROUND_TRAVEL_PRESETS: readonly UndergroundTravelPreset[] = [
  {
    id: 'land_jeep',
    label: 'Safari Jeep 4×4',
    domain: 'land',
    vehicleId: 'safari_jeep',
    tagline: '2-Lane Illuminated Roadway',
  },
  {
    id: 'land_batmobile',
    label: 'Batmobile Turbo',
    domain: 'land',
    vehicleId: 'batmobile',
    tagline: 'High-Speed Subterranean Cruiser',
  },
  {
    id: 'land_bus',
    label: 'World Bus BUS-12',
    domain: 'land',
    vehicleId: 'bus',
    tagline: 'Passenger Coach + Riders',
  },
  {
    id: 'land_bike',
    label: '49cc Dirt Bike',
    domain: 'land',
    vehicleId: 'dirt_bike_49cc',
    tagline: 'Agile Tunnel Street Bike',
  },
  {
    id: 'land_walk',
    label: 'Walk Promenade',
    domain: 'land',
    vehicleId: 'none',
    tagline: 'Terrazzo Marble Walkway',
  },
  {
    id: 'rail_dl402',
    label: 'DL-402 Express Train',
    domain: 'rail',
    vehicleId: 'train',
    tagline: 'Central Steel Rail · 130 km/h',
  },
  {
    id: 'air_aetheria',
    label: 'AETHERIA V-01',
    domain: 'air',
    vehicleId: 'aetheria_v01',
    tagline: 'Hypercar & Vault Flight Mode',
  },
  {
    id: 'air_heli',
    label: 'Orange Helicopter',
    domain: 'air',
    vehicleId: 'orange_heli',
    tagline: '24m Overhead Air Corridor',
  },
  {
    id: 'air_vtol',
    label: 'Gold-Wood VTOL',
    domain: 'air',
    vehicleId: 'vtol_aircraft',
    tagline: 'Precision Vertical Flight',
  },
] as const;

export interface UndergroundJunctionNode {
  id: string;
  label: string;
  x: number;
  z: number;
  directionsText: string;
}

/** Major open-span subterranean rotundas where corridors meet cleanly with zero blocking walls */
export const UNDERGROUND_JUNCTIONS: readonly UndergroundJunctionNode[] = [
  {
    id: 'jct_central',
    label: 'Central Valley Rotunda',
    x: 18,
    z: 36,
    directionsText: '← THAR DESERT  ·  ↑ SNOW SUMMIT  ·  → COAST & AIRPORT  ·  ↓ VALLEY EXIT',
  },
  {
    id: 'jct_snow',
    label: 'Alpine Junction',
    x: -62,
    z: 36,
    directionsText: '← THAR DESERT  ·  ↑ PANIMALAI SNOW  ·  → CENTRAL & COAST',
  },
  {
    id: 'jct_west_corner',
    label: 'Thar Oasis Corner',
    x: -152,
    z: 36,
    directionsText: '↓ THAR DESERT EXIT  ·  → CENTRAL VALLEY & COAST',
  },
  {
    id: 'jct_coast',
    label: 'Coast & Airport Interchange',
    x: 112,
    z: 36,
    directionsText: '← CENTRAL VALLEY  ·  ↑ INTERNATIONAL AIRPORT  ·  → COAST EXIT',
  },
  {
    id: 'jct_airport_corner',
    label: 'Airport Terminal Bend',
    x: 112,
    z: -132,
    directionsText: '→ AIRPORT TERMINAL 1 EXIT  ·  ↓ COAST & CENTRAL VALLEY',
  },
] as const;

/**
 * Computes a safe spawn position INSIDE the open tunnel corridor away from the exit portal trigger,
 * preventing the old bug where entering a portal and standing still for 2.6s immediately ejected you!
 */
export function computeSafeUndergroundSpawn(portal: UndergroundRoadPortal): {
  x: number;
  z: number;
  heading: number;
} {
  // Advance 10m inward along undergroundHeading so player sits squarely inside the illuminated boulevard
  const inwardOffset = portal.id === 'central_valley' ? 11.5 : 10.5;
  return {
    x: portal.undergroundX + Math.sin(portal.undergroundHeading) * inwardOffset,
    z: portal.undergroundZ + Math.cos(portal.undergroundHeading) * inwardOffset,
    heading: portal.undergroundHeading,
  };
}

/**
 * Checks whether a point (wx, wz) on segment `ownSegId`'s side wall falls inside ANY other
 * corridor's open cavern footprint (used by the 3D builder to carve wide open rotundas at all T-junctions & corners).
 */
export function isPointInsideOtherUndergroundSegment(
  wx: number,
  wz: number,
  ownSegId: string,
  extraClearance = 0.6
): boolean {
  for (let i = 0; i < UNDERGROUND_ROAD_SEGMENTS.length; i++) {
    const other = UNDERGROUND_ROAD_SEGMENTS[i];
    if (other.id === ownSegId) continue;
    const dx = other.x1 - other.x0;
    const dz = other.z1 - other.z0;
    const segLen = Math.hypot(dx, dz);
    if (segLen < 1e-4) continue;
    const ux = dx / segLen;
    const uz = dz / segLen;
    const relX = wx - other.x0;
    const relZ = wz - other.z0;
    // Longitudinal projection along the other corridor's centerline
    const proj = relX * ux + relZ * uz;
    // Perpendicular distance from the other corridor's centerline
    const perp = Math.abs(relX * -uz + relZ * ux);
    const hw = other.halfWidth - 0.15 + extraClearance;
    // Require point to lie strictly within the other corridor's open interior span
    // (never expanding past a T-junction endpoint into the opposite wall!)
    if (perp <= hw && proj >= 0.5 && proj <= segLen - 0.5) {
      return true;
    }
  }
  return false;
}

/**
 * Maps world (x, z) inside the Underground Boulevard network to clean 2D SVG viewport coordinates (0..400, 0..280)
 * for the interactive Underground System Page schematic map.
 */
export function projectUndergroundToSvg(x: number, z: number): { sx: number; sy: number } {
  // Network spans x: [-175..195] (370m), z: [-155..140] (295m)
  const sx = 24 + ((x + 175) / 370) * 352;
  const sy = 22 + ((z + 155) / 295) * 236;
  return {
    sx: Math.max(12, Math.min(388, Number(sx.toFixed(1)))),
    sy: Math.max(12, Math.min(268, Number(sy.toFixed(1)))),
  };
}

export interface UndergroundPortalDistance {
  portal: UndergroundRoadPortal;
  distanceM: number;
  svgPos: { sx: number; sy: number };
}

export function getUndergroundPortalDistances(
  px: number,
  pz: number
): UndergroundPortalDistance[] {
  return UNDERGROUND_ROAD_PORTALS.map((portal) => ({
    portal,
    distanceM: Math.round(Math.hypot(px - portal.undergroundX, pz - portal.undergroundZ)),
    svgPos: projectUndergroundToSvg(portal.undergroundX, portal.undergroundZ),
  })).sort((a, b) => a.distanceM - b.distanceM);
}

export function getPortalShortName(id: UndergroundPortalId): string {
  switch (id) {
    case 'central_valley':
      return 'Blossom Valley';
    case 'sky_bridge_coast':
      return 'Coast & Sky Bridge';
    case 'thar_desert':
      return 'Thar Desert';
    case 'snow_summit':
      return 'Snow Summit';
    case 'airport_terminal':
      return 'Airport T1';
  }
}
