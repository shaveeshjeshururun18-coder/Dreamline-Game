/**
 * Tri-Modal Underground Path Network (பூமிக்கடி போக்குவரத்து பாதை)
 *
 * A colossal, fully-traversable 28m-wide × 24m-tall illuminated subterranean corridor
 * spanning y = -28.0m (floor) to y = -4.0m (vault ceiling), supporting ALL:
 * - Land vehicles (cars, jeeps, dirt bike, bus, camper, Batmobile, AETHERIA V-01, bicycle, hoverboard) & walkers
 * - Rail vehicles (Dreamline Express Train on a dedicated central steel rail spine connecting all 5 portals)
 * - Air vehicles (Airliner, Orange Helicopter, Sky Explorer, Gold/Wood VTOL, flying AETHERIA V-01) in the overhead Air Corridor
 * while strictly blocking water vessels (boats, ships, jet skis, submarines).
 */

export const UNDERGROUND_ROAD_FLOOR_Y = -28.0;
export const UNDERGROUND_ROAD_CEILING_Y = -4.0;
export const UNDERGROUND_ROAD_HALF_WIDTH = 14.0;

export type UndergroundPortalId =
  | 'central_valley'
  | 'sky_bridge_coast'
  | 'thar_desert'
  | 'snow_summit'
  | 'airport_terminal';

export type UndergroundVehicleDomain = 'land' | 'rail' | 'air' | 'blocked';

export interface UndergroundRoadSegment {
  id: string;
  label: string;
  x0: number;
  z0: number;
  x1: number;
  z1: number;
  halfWidth: number;
}

export interface UndergroundRoadPortal {
  id: UndergroundPortalId;
  name: string;
  tamilName: string;
  regionLabel: string;
  /** Surface entrance/exit point right outside the tri-modal portal gateway */
  surfaceX: number;
  surfaceZ: number;
  surfaceHeading: number;
  /** Underground junction point inside the tunnel right beneath the portal */
  undergroundX: number;
  undergroundZ: number;
  undergroundHeading: number;
}

export interface UndergroundRailState {
  x: number;
  z: number;
  heading: number;
  speed: number;
  speedKmh: number;
  rearX: number;
  rearZ: number;
  rearHeading: number;
  activeSegmentId: string;
  /** Trail of recent centerline positions for smooth 2-car articulation around 90-degree junctions */
  trail: Array<{ x: number; z: number; heading: number }>;
}

export const UNDERGROUND_ROAD_SEGMENTS: readonly UndergroundRoadSegment[] = [
  // Main 276m East-West Subterranean Spine (Thar Desert West <-> Blossom Valley Center <-> Coast/Bridge East)
  {
    id: 'spine_east_west',
    label: 'Central Trans-World Underground Spine',
    x0: -158,
    z0: 36,
    x1: 118,
    z1: 36,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
  // South-West Desert Expressway Spur -> Thar Desert Oasis
  {
    id: 'spur_thar_desert',
    label: 'Thar Desert Underground Tunnel',
    x0: -152,
    z0: 36,
    x1: -152,
    z1: 118,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
  // North Alpine Expressway Spur -> Panimalai Snow Summit
  {
    id: 'spur_snow_summit',
    label: 'Panimalai Snow Underground Tunnel',
    x0: -62,
    z0: -124,
    x1: -62,
    z1: 36,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
  // North-East Airport Expressway Spur -> International Airport Terminal 1
  {
    id: 'spur_airport_north',
    label: 'Airport North Underground Tunnel',
    x0: 112,
    z0: -136,
    x1: 112,
    z1: 36,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
  {
    id: 'spur_airport_east',
    label: 'Airport Terminal Underground Approach',
    x0: 112,
    z0: -132,
    x1: 170,
    z1: -132,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
  // Central Blossom Valley Portal Spur
  {
    id: 'spur_central_portal',
    label: 'Blossom Valley Underground Portal Chamber',
    x0: 18,
    z0: 36,
    x1: 18,
    z1: 56,
    halfWidth: UNDERGROUND_ROAD_HALF_WIDTH,
  },
] as const;

export const UNDERGROUND_ROAD_PORTALS: readonly UndergroundRoadPortal[] = [
  {
    id: 'central_valley',
    name: 'Blossom Valley Tunnel Portal',
    tamilName: 'மலர் பள்ளத்தாக்கு சுரங்க நுழைவு',
    regionLabel: 'Blossom Valley · Central Hub',
    surfaceX: 18,
    surfaceZ: 54,
    surfaceHeading: 0,
    undergroundX: 18,
    undergroundZ: 48,
    undergroundHeading: Math.PI,
  },
  {
    id: 'sky_bridge_coast',
    name: 'Coast & Sky Bridge Tunnel Portal',
    tamilName: 'கடற்கரை & வானுயர பால சுரங்கம்',
    regionLabel: 'Kadalkarai Coast · Bridge East',
    surfaceX: 124,
    surfaceZ: 36,
    surfaceHeading: Math.PI * 0.5,
    undergroundX: 112,
    undergroundZ: 36,
    undergroundHeading: -Math.PI * 0.5,
  },
  {
    id: 'thar_desert',
    name: 'Thar Desert Oasis Tunnel Portal',
    tamilName: 'தார் பாலைவன சுரங்க நுழைவு',
    regionLabel: 'Thar Golden Desert Oasis',
    surfaceX: -152,
    surfaceZ: 122,
    surfaceHeading: 0,
    undergroundX: -152,
    undergroundZ: 110,
    undergroundHeading: Math.PI,
  },
  {
    id: 'snow_summit',
    name: 'Panimalai Snow Tunnel Portal',
    tamilName: 'பனிமலை சுரங்க நுழைவு',
    regionLabel: 'Panimalai Snow Summit',
    surfaceX: -62,
    surfaceZ: -128,
    surfaceHeading: Math.PI,
    undergroundX: -62,
    undergroundZ: -116,
    undergroundHeading: 0,
  },
  {
    id: 'airport_terminal',
    name: 'International Airport Tunnel Portal',
    tamilName: 'விமான நிலைய சுரங்க நுழைவு',
    regionLabel: 'International Airport Terminal 1',
    surfaceX: 174,
    surfaceZ: -132,
    surfaceHeading: Math.PI * 0.5,
    undergroundX: 162,
    undergroundZ: -132,
    undergroundHeading: -Math.PI * 0.5,
  },
] as const;

/** Water vessels (boats, ships, jet skis, submarine) are strictly disallowed inside the Underground Path. */
export const WATER_BLOCKED_VEHICLE_IDS = new Set<string>([
  'boat',
  'submarine',
  'jetski_sport',
  'jetski_perf',
  'kadalkarai_submarine',
  'sovereign_ship',
  'bamboo_catamaran',
  'tribal_outrigger',
  'coastal_boat',
  'lake_boat',
  'ssj_expedition_boat',
]);

const WATER_VEHICLE_PATTERN = /(boat|ship|jetski|jet_ski|submarine|yacht|ferry|catamaran|outrigger|vessel)/i;

const RAIL_VEHICLE_IDS = new Set<string>([
  'train',
  'dreamline_express',
  'rail',
  'subway_train',
  'metro_train',
]);

const AIR_VEHICLE_IDS = new Set<string>([
  'airliner',
  'sky_explorer',
  'orange_heli',
  'vtol_aircraft',
  'aetheria_v01',
  'hover_glider',
  'sky_taxi',
]);

const AIR_VEHICLE_PATTERN = /(airliner|heli|helicopter|vtol|aircraft|plane|jet_pack|glider|sky_explorer)/i;

/**
 * Returns true for ANY land, rail, or air vehicle (cars, jeeps, bikes, bus, camper, Batmobile,
 * AETHERIA V-01, Dreamline Express train, Airliner, Helicopter, Sky Explorer, VTOL, hover glider)
 * or on-foot ('none'), and false for ANY water vehicle.
 */
export function isVehicleAllowedInUndergroundRoad(vehicleId: string): boolean {
  const normalized = vehicleId.trim().toLowerCase();
  if (WATER_BLOCKED_VEHICLE_IDS.has(normalized)) return false;
  if (WATER_VEHICLE_PATTERN.test(normalized)) return false;
  return true;
}

/**
 * Classifies any vehicle into its Underground Path travel domain:
 * - 'land': 2-lane subterranean asphalt highway
 * - 'rail': central electrified steel rail spine
 * - 'air': overhead illuminated aerial flight corridor
 * - 'blocked': water vessels (disallowed)
 */
export function getUndergroundVehicleDomain(vehicleId: string): UndergroundVehicleDomain {
  const normalized = vehicleId.trim().toLowerCase();
  if (!isVehicleAllowedInUndergroundRoad(normalized)) return 'blocked';
  if (RAIL_VEHICLE_IDS.has(normalized) || normalized.includes('train')) return 'rail';
  if (AIR_VEHICLE_IDS.has(normalized) || AIR_VEHICLE_PATTERN.test(normalized)) return 'air';
  return 'land';
}

function pointToSegmentDistSq(
  px: number,
  pz: number,
  x0: number,
  z0: number,
  x1: number,
  z1: number
): { distSq: number; cx: number; cz: number } {
  const dx = x1 - x0;
  const dz = z1 - z0;
  const lenSq = dx * dx + dz * dz;
  const t = lenSq > 1e-6 ? Math.max(0, Math.min(1, ((px - x0) * dx + (pz - z0) * dz) / lenSq)) : 0;
  const cx = x0 + dx * t;
  const cz = z0 + dz * t;
  return { distSq: (px - cx) ** 2 + (pz - cz) ** 2, cx, cz };
}

/**
 * True if (x, z) lies inside the traversable cavern footprint of the Underground Path Network.
 */
export function isInsideUndergroundRoad(x: number, z: number, wallInset = 0.85): boolean {
  for (let i = 0; i < UNDERGROUND_ROAD_SEGMENTS.length; i++) {
    const seg = UNDERGROUND_ROAD_SEGMENTS[i];
    const hw = Math.max(1.2, seg.halfWidth - wallInset);
    const minX = Math.min(seg.x0, seg.x1) - hw;
    const maxX = Math.max(seg.x0, seg.x1) + hw;
    const minZ = Math.min(seg.z0, seg.z1) - hw;
    const maxZ = Math.max(seg.z0, seg.z1) + hw;
    if (x >= minX && x <= maxX && z >= minZ && z <= maxZ) {
      return true;
    }
  }
  return false;
}

/**
 * Smoothly clamps any driving vehicle or walking player inside the illuminated cavern concrete walls.
 */
export function clampToUndergroundRoad(
  x: number,
  z: number,
  wallInset = 1.35
): { x: number; z: number; clamped: boolean } {
  if (isInsideUndergroundRoad(x, z, wallInset)) {
    return { x, z, clamped: false };
  }

  let bestDistSq = Infinity;
  let bestX = x;
  let bestZ = z;
  for (let i = 0; i < UNDERGROUND_ROAD_SEGMENTS.length; i++) {
    const seg = UNDERGROUND_ROAD_SEGMENTS[i];
    const hw = Math.max(1.2, seg.halfWidth - wallInset);
    const { distSq, cx, cz } = pointToSegmentDistSq(x, z, seg.x0, seg.z0, seg.x1, seg.z1);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      const dx = x - cx;
      const dz = z - cz;
      const d = Math.hypot(dx, dz);
      if (d > hw && d > 1e-6) {
        bestX = cx + (dx / d) * hw;
        bestZ = cz + (dz / d) * hw;
      } else {
        bestX = x;
        bestZ = z;
      }
    }
  }
  return { x: bestX, z: bestZ, clamped: true };
}

/**
 * Clamps any flying aircraft (Airliner, Helicopter, VTOL, Sky Explorer, flying AETHERIA V-01, Hover Glider)
 * cleanly within both the horizontal cavern walls and the vertical [floor, ceiling] flight envelope.
 */
export function clampAirVehicleToUndergroundPath(
  x: number,
  y: number,
  z: number,
  wallInset = 2.8,
  floorClearance = 1.2,
  ceilingClearance = 2.8
): { x: number; y: number; z: number; clampedHoriz: boolean; clampedVert: boolean } {
  const horiz = clampToUndergroundRoad(x, z, wallInset);
  const minY = UNDERGROUND_ROAD_FLOOR_Y + floorClearance;
  const maxY = UNDERGROUND_ROAD_CEILING_Y - ceilingClearance;
  const clampedY = Math.max(minY, Math.min(maxY, y));
  return {
    x: horiz.x,
    y: clampedY,
    z: horiz.z,
    clampedHoriz: horiz.clamped,
    clampedVert: Math.abs(clampedY - y) > 1e-5,
  };
}

// ============================================================================
// UNDERGROUND STEEL RAIL TRACK GRAPH & TRAIN KINEMATICS
// ============================================================================

interface UndergroundRailNode {
  id: string;
  x: number;
  z: number;
}

interface UndergroundRailEdge {
  a: string;
  b: string;
  segmentId: string;
}

const RAIL_NODES: readonly UndergroundRailNode[] = [
  { id: 'n_west', x: -152, z: 36 },
  { id: 'n_thar', x: -152, z: 112 },
  { id: 'n_snow_jct', x: -62, z: 36 },
  { id: 'n_snow', x: -62, z: -118 },
  { id: 'n_central_jct', x: 18, z: 36 },
  { id: 'n_central', x: 18, z: 50 },
  { id: 'n_coast', x: 112, z: 36 },
  { id: 'n_air_jct', x: 112, z: -132 },
  { id: 'n_airport', x: 164, z: -132 },
] as const;

const RAIL_EDGES: readonly UndergroundRailEdge[] = [
  { a: 'n_west', b: 'n_snow_jct', segmentId: 'spine_east_west' },
  { a: 'n_snow_jct', b: 'n_central_jct', segmentId: 'spine_east_west' },
  { a: 'n_central_jct', b: 'n_coast', segmentId: 'spine_east_west' },
  { a: 'n_west', b: 'n_thar', segmentId: 'spur_thar_desert' },
  { a: 'n_snow_jct', b: 'n_snow', segmentId: 'spur_snow_summit' },
  { a: 'n_central_jct', b: 'n_central', segmentId: 'spur_central_portal' },
  { a: 'n_coast', b: 'n_air_jct', segmentId: 'spur_airport_north' },
  { a: 'n_air_jct', b: 'n_airport', segmentId: 'spur_airport_east' },
] as const;

const NODE_BY_ID = new Map<string, UndergroundRailNode>(RAIL_NODES.map((n) => [n.id, n]));

function normalizeAngle(rad: number): number {
  let a = rad;
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

function snapHeadingToCardinal(rad: number): number {
  const candidates = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
  let best = candidates[0];
  let bestDiff = Infinity;
  for (const c of candidates) {
    const diff = Math.abs(normalizeAngle(rad - c));
    if (diff < bestDiff) {
      bestDiff = diff;
      best = c;
    }
  }
  return best;
}

function getAvailableRailDirectionsAt(x: number, z: number, probeDist = 4.0): number[] {
  const dirs = [0, Math.PI * 0.5, Math.PI, -Math.PI * 0.5];
  const valid: number[] = [];
  for (const dir of dirs) {
    const px = x + Math.sin(dir) * probeDist;
    const pz = z + Math.cos(dir) * probeDist;
    // Check if (px, pz) lies closely on any rail edge centerline
    let onTrack = false;
    for (const e of RAIL_EDGES) {
      const na = NODE_BY_ID.get(e.a)!;
      const nb = NODE_BY_ID.get(e.b)!;
      const { distSq } = pointToSegmentDistSq(px, pz, na.x, na.z, nb.x, nb.z);
      if (distSq <= 1.25 * 1.25) {
        onTrack = true;
        break;
      }
    }
    if (onTrack) valid.push(dir);
  }
  return valid;
}

function snapToNearestRailCenterline(
  x: number,
  z: number
): { x: number; z: number; segmentId: string } {
  let bestDistSq = Infinity;
  let bestX = x;
  let bestZ = z;
  let bestSeg = 'spine_east_west';
  for (const e of RAIL_EDGES) {
    const na = NODE_BY_ID.get(e.a)!;
    const nb = NODE_BY_ID.get(e.b)!;
    const { distSq, cx, cz } = pointToSegmentDistSq(x, z, na.x, na.z, nb.x, nb.z);
    if (distSq < bestDistSq) {
      bestDistSq = distSq;
      bestX = cx;
      bestZ = cz;
      bestSeg = e.segmentId;
    }
  }
  return { x: bestX, z: bestZ, segmentId: bestSeg };
}

/**
 * Initializes the Dreamline Express Train on the underground steel rail spine at the specified portal.
 */
export function createUndergroundRailState(portalId: UndergroundPortalId): UndergroundRailState {
  const portal = getUndergroundPortalById(portalId);
  const heading = snapHeadingToCardinal(portal.undergroundHeading);
  const snapped = snapToNearestRailCenterline(portal.undergroundX, portal.undergroundZ);
  const carSpacing = 13.5;
  const rearX = snapped.x - Math.sin(heading) * carSpacing;
  const rearZ = snapped.z - Math.cos(heading) * carSpacing;
  const trail: Array<{ x: number; z: number; heading: number }> = [];
  for (let i = 10; i >= 0; i--) {
    const d = (i / 10) * carSpacing;
    trail.push({
      x: snapped.x - Math.sin(heading) * d,
      z: snapped.z - Math.cos(heading) * d,
      heading,
    });
  }
  return {
    x: snapped.x,
    z: snapped.z,
    heading,
    speed: 0,
    speedKmh: 0,
    rearX,
    rearZ,
    rearHeading: heading,
    activeSegmentId: snapped.segmentId,
    trail,
  };
}

/**
 * Advances the Dreamline Express Train along the interconnected underground steel rail network.
 * - `throttleInput` (-1..1): forward/reverse power (or notch target speed when `cruiseTargetMps` is set)
 * - `steerInput` (-1..1, +1 = right, -1 = left): picks branch directions smoothly at T-junctions & corners!
 */
export function stepUndergroundRail(
  state: UndergroundRailState,
  throttleInput: number,
  steerInput: number,
  brake: boolean,
  dt: number,
  cruiseTargetMps: number | null = null
): UndergroundRailState {
  const safeDt = Math.max(0.001, Math.min(0.06, dt));
  const maxForwardMps = 36.0; // ~130 km/h subterranean express
  const maxReverseMps = -16.0;

  let speed = state.speed;
  if (brake) {
    const decel = 26.0 * safeDt;
    if (Math.abs(speed) <= decel) speed = 0;
    else speed -= Math.sign(speed) * decel;
  } else if (Math.abs(throttleInput) > 0.05) {
    const accel = throttleInput > 0 ? 15.0 : 12.0;
    speed = Math.max(maxReverseMps, Math.min(maxForwardMps, speed + throttleInput * accel * safeDt));
  } else if (cruiseTargetMps !== null) {
    const clampedTarget = Math.max(maxReverseMps, Math.min(maxForwardMps, cruiseTargetMps));
    const diff = clampedTarget - speed;
    const step = Math.sign(diff) * Math.min(Math.abs(diff), 13.5 * safeDt);
    speed += step;
  } else {
    // Gentle rolling friction when coasting
    speed *= Math.max(0, 1 - safeDt * 0.45);
    if (Math.abs(speed) < 0.08) speed = 0;
  }

  let x = state.x;
  let z = state.z;
  let heading = snapHeadingToCardinal(state.heading);

  const travelDir = speed >= 0 ? heading : normalizeAngle(heading + Math.PI);
  const moveStep = Math.abs(speed) * safeDt;

  if (moveStep > 1e-5) {
    // Check if near any rail junction node to evaluate steering turns or mandatory 90-degree corners
    let nearNode: UndergroundRailNode | null = null;
    let nearNodeDist = Infinity;
    for (const node of RAIL_NODES) {
      const d = Math.hypot(x - node.x, z - node.z);
      if (d < nearNodeDist) {
        nearNodeDist = d;
        nearNode = node;
      }
    }

    if (nearNode && nearNodeDist <= Math.max(1.8, moveStep * 1.45)) {
      const dirs = getAvailableRailDirectionsAt(nearNode.x, nearNode.z, 3.5);
      const reverseDir = normalizeAngle(travelDir + Math.PI);
      const forwardOptions = dirs.filter((d) => Math.abs(normalizeAngle(d - reverseDir)) > 0.4);
      const canGoStraight = forwardOptions.some(
        (d) => Math.abs(normalizeAngle(d - travelDir)) < 0.3
      );

      // Desired turn direction if player steers Left (-1 -> +PI/2 in yaw) or Right (+1 -> -PI/2 in yaw)
      let chosenTravelDir = travelDir;
      if (Math.abs(steerInput) > 0.25) {
        const turnTarget = normalizeAngle(travelDir + (steerInput > 0 ? -Math.PI * 0.5 : Math.PI * 0.5));
        const matchTurn = forwardOptions.find(
          (d) => Math.abs(normalizeAngle(d - turnTarget)) < 0.35
        );
        if (matchTurn !== undefined) {
          chosenTravelDir = matchTurn;
        }
      } else if (!canGoStraight && forwardOptions.length > 0) {
        // Automatic 90-degree corner turn (e.g. Thar corner (-152,36) or Airport corner (112,-132))
        chosenTravelDir = forwardOptions[0];
      }

      if (Math.abs(normalizeAngle(chosenTravelDir - travelDir)) > 0.3) {
        x = nearNode.x;
        z = nearNode.z;
        heading = speed >= 0 ? chosenTravelDir : normalizeAngle(chosenTravelDir + Math.PI);
      }
    }

    const activeTravelDir = speed >= 0 ? heading : normalizeAngle(heading + Math.PI);
    const candX = x + Math.sin(activeTravelDir) * moveStep;
    const candZ = z + Math.cos(activeTravelDir) * moveStep;
    const snapped = snapToNearestRailCenterline(candX, candZ);
    const movedDist = Math.hypot(snapped.x - x, snapped.z - z);
    if (movedDist < moveStep * 0.2) {
      // Reached end buffer of a portal spur — smoothly stop
      speed = 0;
    } else {
      x = snapped.x;
      z = snapped.z;
    }
  }

  const finalSnap = snapToNearestRailCenterline(x, z);
  x = finalSnap.x;
  z = finalSnap.z;

  // Maintain short polyline trail so rear car articulates smoothly behind lead car
  const trail = state.trail.slice();
  const last = trail[trail.length - 1];
  if (!last || Math.hypot(x - last.x, z - last.z) >= 0.85) {
    trail.push({ x, z, heading });
    if (trail.length > 36) trail.shift();
  }

  const carSpacing = 13.5;
  let rearX = x - Math.sin(heading) * carSpacing;
  let rearZ = z - Math.cos(heading) * carSpacing;
  let rearHeading = heading;
  let accDist = 0;
  let prevX = x;
  let prevZ = z;
  for (let i = trail.length - 1; i >= 0; i--) {
    const pt = trail[i];
    const segLen = Math.hypot(prevX - pt.x, prevZ - pt.z);
    if (accDist + segLen >= carSpacing && segLen > 1e-4) {
      const rem = carSpacing - accDist;
      const frac = rem / segLen;
      rearX = prevX + (pt.x - prevX) * frac;
      rearZ = prevZ + (pt.z - prevZ) * frac;
      rearHeading = Math.atan2(prevX - pt.x, prevZ - pt.z);
      break;
    }
    accDist += segLen;
    prevX = pt.x;
    prevZ = pt.z;
  }

  return {
    x,
    z,
    heading,
    speed,
    speedKmh: Math.round(Math.abs(speed) * 3.6),
    rearX,
    rearZ,
    rearHeading,
    activeSegmentId: finalSnap.segmentId,
    trail,
  };
}

export function getUndergroundPortalById(id: UndergroundPortalId): UndergroundRoadPortal {
  return (
    UNDERGROUND_ROAD_PORTALS.find((p) => p.id === id) ?? UNDERGROUND_ROAD_PORTALS[0]
  );
}

export function getNearestUndergroundPortal(x: number, z: number): UndergroundRoadPortal {
  let best = UNDERGROUND_ROAD_PORTALS[0];
  let bestD = Infinity;
  for (const p of UNDERGROUND_ROAD_PORTALS) {
    const d = Math.hypot(x - p.surfaceX, z - p.surfaceZ);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

export function findPortalNearSurfacePosition(
  x: number,
  z: number,
  radius = 6.2
): UndergroundRoadPortal | null {
  let best: UndergroundRoadPortal | null = null;
  let bestD = radius;
  for (const p of UNDERGROUND_ROAD_PORTALS) {
    const d = Math.hypot(x - p.surfaceX, z - p.surfaceZ);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}

/**
 * 3D surface entry portal detection supporting ground vehicles, rail trains, AND low-flying aircraft
 * swooping into any of the 5 monumental Tri-Modal Underground Path portals!
 */
export function findPortalNearSurface3D(
  x: number,
  y: number,
  z: number,
  horizRadius = 9.2,
  maxAboveSurface = 18.0,
  surfaceHeightFn?: (px: number, pz: number) => number
): UndergroundRoadPortal | null {
  let best: UndergroundRoadPortal | null = null;
  let bestD = horizRadius;
  for (const p of UNDERGROUND_ROAD_PORTALS) {
    const d = Math.hypot(x - p.surfaceX, z - p.surfaceZ);
    if (d < bestD) {
      const groundY = surfaceHeightFn ? Math.max(0.2, surfaceHeightFn(p.surfaceX, p.surfaceZ)) : 0.2;
      if (y <= groundY + maxAboveSurface && y >= groundY - 4.0) {
        bestD = d;
        best = p;
      }
    }
  }
  return best;
}

export function findPortalNearUndergroundExit(
  x: number,
  z: number,
  radius = 6.8
): UndergroundRoadPortal | null {
  let best: UndergroundRoadPortal | null = null;
  let bestD = radius;
  for (const p of UNDERGROUND_ROAD_PORTALS) {
    const d = Math.hypot(x - p.undergroundX, z - p.undergroundZ);
    if (d < bestD) {
      bestD = d;
      best = p;
    }
  }
  return best;
}
