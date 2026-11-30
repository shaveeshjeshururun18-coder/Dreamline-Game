/**
 * Living Vehicle Riders & Autonomous World Traffic — Pure Logic Module
 *
 * Zero Three.js imports so all auto-rider detection, seat layout math,
 * and roving multi-vehicle traffic kinematics are 100% deterministic & unit-tested.
 */

import { sampleBusRoad } from './vehicles';
import {
  ADVENTURE_BRIDGE_BUS_LANE_Z,
  ADVENTURE_BRIDGE_END_X,
  ADVENTURE_BRIDGE_START_X,
  sampleAdventureBridgeDeckY,
  sampleAdventureBridgeSlope,
} from './adventureSkyBridge';
import { DINOSAUR_ISLAND_CENTER } from './dinosaurIsland';
import { WILDLIFE_ISLAND_CENTER } from './wildlifeIsland';
import { CANAL_DISTRICT_ORIGIN } from './japaneseCanalDistrict';
import { groundHeightAt, walkableHeightAt, WATER_LEVEL } from './terrain';

export type AutoVehicleCategory =
  | 'car'
  | 'bus'
  | 'bicycle'
  | 'motorbike'
  | 'boat'
  | 'aircraft'
  | 'train';

export type RiderPosture =
  | 'driving'
  | 'cycling'
  | 'moto'
  | 'boating'
  | 'passenger'
  | 'standing_wave';

export interface AutoRiderSeatSpec {
  readonly id: string;
  readonly role: 'driver' | 'passenger';
  readonly posture: RiderPosture;
  readonly localX: number;
  readonly localY: number;
  readonly localZ: number;
  readonly facingYaw: number;
  readonly seed: number;
  readonly hasHelmet: boolean;
}

export interface AutoVehicleRiderPlan {
  readonly isVehicle: boolean;
  readonly category: AutoVehicleCategory;
  readonly seats: readonly AutoRiderSeatSpec[];
  readonly cruiseLoopRadiusM: number;
  readonly cruiseSpeedMps: number;
}

const VEHICLE_KEYWORDS: Array<{ category: AutoVehicleCategory; pattern: RegExp }> = [
  {
    category: 'bicycle',
    pattern: /\b(bicycle|bike|cycle|trike|tricycle|ebike|bmx|pedal)\b/i,
  },
  {
    category: 'motorbike',
    pattern: /\b(motorbike|motorcycle|scooter|vespa|chopper|moped|dirtbike|atv|quad)\b/i,
  },
  {
    category: 'boat',
    pattern: /\b(boat|yacht|ship|kayak|canoe|raft|catamaran|speedboat|ferry|jetski|submarine|sub|vessel|sailboat)\b/i,
  },
  {
    category: 'aircraft',
    pattern: /\b(plane|airplane|aircraft|jet|helicopter|heli|copter|glider|balloon|ufo|spaceship|starship|vtol|drone|flying\s*car)\b/i,
  },
  {
    category: 'bus',
    pattern: /\b(bus|coach|shuttle|tram|trolley|camper|rv|van|minibus)\b/i,
  },
  {
    category: 'train',
    pattern: /\b(train|locomotive|metro|monorail|railcar|express)\b/i,
  },
  {
    category: 'car',
    pattern: /\b(car|roadster|sedan|suv|jeep|truck|buggy|racer|f1|formula|kart|go-?kart|coupe|convertible|taxi|cab|rover|vehicle|hypercar|supercar|muscle|pickup|tractor|wagon|limo|drift)\b/i,
  },
];

/**
 * Detects whether a newly created 3D Blueprint or imported .GLB/.GLTF model represents a vehicle
 * so Dreamline can automatically place lively animated people riding/driving inside it.
 */
export function detectVehicleCategoryFromMetadata(
  name: string,
  description = '',
  prompt = ''
): { isVehicle: boolean; category: AutoVehicleCategory } {
  const combined = `${name} ${description} ${prompt}`
    .replace(/[_\-.]+/g, ' ')
    .trim();
  for (const rule of VEHICLE_KEYWORDS) {
    if (rule.pattern.test(combined)) {
      return { isVehicle: true, category: rule.category };
    }
  }
  return { isVehicle: false, category: 'car' };
}

/**
 * Deterministically computes driver & passenger seat coordinates inside ANY vehicle's
 * normalized local bounding box (bottom-center pivoted at y = 0).
 * Works automatically for newly created Creator Studio blueprints, imported .GLB models,
 * and future vehicles added anywhere in the universe!
 */
export function computeAutoRiderPlanForVehicle(
  sizeX: number,
  sizeY: number,
  sizeZ: number,
  name: string,
  description = '',
  prompt = '',
  forceVehicle = false
): AutoVehicleRiderPlan {
  const detected = detectVehicleCategoryFromMetadata(name, description, prompt);
  const isVehicle = forceVehicle || detected.isVehicle;
  const category = detected.category;

  if (!isVehicle) {
    return {
      isVehicle: false,
      category: 'car',
      seats: [],
      cruiseLoopRadiusM: 0,
      cruiseSpeedMps: 0,
    };
  }

  const w = Math.max(0.8, sizeX);
  const h = Math.max(0.8, sizeY);
  const l = Math.max(1.2, sizeZ);
  let hash = 17;
  for (let i = 0; i < name.length; i++) {
    hash = (hash * 31 + name.charCodeAt(i)) >>> 0;
  }

  const seatY =
    category === 'bicycle' || category === 'motorbike'
      ? Math.min(h * 0.54, 0.92)
      : category === 'boat'
        ? Math.min(h * 0.42, 0.68)
        : Math.min(h * 0.48, 1.05);

  const seats: AutoRiderSeatSpec[] = [];

  if (category === 'bicycle') {
    seats.push({
      id: 'rider_0',
      role: 'driver',
      posture: 'cycling',
      localX: 0,
      localY: seatY,
      localZ: -l * 0.08,
      facingYaw: 0,
      seed: hash + 1,
      hasHelmet: true,
    });
  } else if (category === 'motorbike') {
    seats.push({
      id: 'rider_0',
      role: 'driver',
      posture: 'moto',
      localX: 0,
      localY: seatY,
      localZ: 0.05,
      facingYaw: 0,
      seed: hash + 2,
      hasHelmet: true,
    });
    if (l >= 2.0) {
      seats.push({
        id: 'rider_1',
        role: 'passenger',
        posture: 'moto',
        localX: 0,
        localY: seatY + 0.04,
        localZ: -Math.min(0.65, l * 0.24),
        facingYaw: 0,
        seed: hash + 7,
        hasHelmet: true,
      });
    }
  } else if (category === 'bus' || category === 'train') {
    seats.push({
      id: 'driver_0',
      role: 'driver',
      posture: 'driving',
      localX: -Math.min(0.55, w * 0.24),
      localY: seatY,
      localZ: l * 0.34,
      facingYaw: 0,
      seed: hash + 3,
      hasHelmet: false,
    });
    const rows = Math.max(2, Math.min(4, Math.floor(l / 2.1)));
    let idx = 1;
    for (let r = 0; r < rows; r++) {
      const rz = l * 0.14 - r * (l * 0.2);
      for (const side of [-1, 1]) {
        seats.push({
          id: `pass_${idx}`,
          role: 'passenger',
          posture: 'passenger',
          localX: side * Math.min(0.68, w * 0.28),
          localY: seatY,
          localZ: rz,
          facingYaw: 0,
          seed: hash + idx * 13,
          hasHelmet: false,
        });
        idx++;
      }
    }
  } else if (category === 'boat') {
    seats.push({
      id: 'captain_0',
      role: 'driver',
      posture: 'boating',
      localX: 0,
      localY: seatY,
      localZ: -l * 0.14,
      facingYaw: 0,
      seed: hash + 4,
      hasHelmet: false,
    });
    seats.push({
      id: 'guest_1',
      role: 'passenger',
      posture: 'standing_wave',
      localX: Math.min(0.42, w * 0.18),
      localY: seatY,
      localZ: l * 0.22,
      facingYaw: 0,
      seed: hash + 19,
      hasHelmet: false,
    });
  } else {
    // Car, Jeep, SUV, Roadster, Buggy, Aircraft
    const sideOff = w >= 1.5 ? Math.min(0.52, w * 0.24) : 0;
    seats.push({
      id: 'driver_0',
      role: 'driver',
      posture: 'driving',
      localX: -sideOff,
      localY: seatY,
      localZ: l * 0.06,
      facingYaw: 0,
      seed: hash + 5,
      hasHelmet: /racer|formula|f1|kart|buggy|jet|heli/i.test(name),
    });
    if (w >= 1.55) {
      seats.push({
        id: 'passenger_1',
        role: 'passenger',
        posture: 'passenger',
        localX: sideOff,
        localY: seatY,
        localZ: l * 0.04,
        facingYaw: 0,
        seed: hash + 17,
        hasHelmet: false,
      });
    }
    if (l >= 3.9 && w >= 1.65) {
      seats.push({
        id: 'passenger_2',
        role: 'passenger',
        posture: 'passenger',
        localX: -sideOff * 0.9,
        localY: seatY,
        localZ: -l * 0.2,
        facingYaw: 0,
        seed: hash + 29,
        hasHelmet: false,
      });
    }
  }

  const cruiseSpeedMps =
    category === 'bicycle'
      ? 4.2
      : category === 'boat'
        ? 5.2
        : category === 'motorbike'
          ? 7.8
          : category === 'bus' || category === 'train'
            ? 6.4
            : 7.2;

  return {
    isVehicle: true,
    category,
    seats,
    cruiseLoopRadiusM: category === 'boat' ? 8.0 : 10.5,
    cruiseSpeedMps,
  };
}

// ============================================================================
// ROVING WORLD NPC-RIDDEN VEHICLES (16 LIVELY VEHICLES ACROSS THE UNIVERSE)
// ============================================================================

export type LivingTrafficKind =
  | 'bicycle'
  | 'motorbike'
  | 'compact_car'
  | 'taxi_sedan'
  | 'safari_cruiser'
  | 'kayak_boat'
  | 'underground_sedan';

export type LivingTrafficRouteKind =
  | 'bus_highway'
  | 'sky_bridge_shuttle'
  | 'local_orbit'
  | 'water_orbit'
  | 'dino_ranger_loop'
  | 'underground_boulevard';

export interface LivingTrafficSpec {
  readonly id: string;
  readonly label: string;
  readonly kind: LivingTrafficKind;
  readonly route: LivingTrafficRouteKind;
  readonly bodyHex: number;
  readonly accentHex: number;
  readonly riderCount: number;
  readonly riderSeeds: readonly number[];
  readonly speedMps: number;
  readonly initialPhase: number; // 0..1 along route
  readonly laneOffsetM: number; // lateral lane offset
  readonly direction: 1 | -1;
  readonly centerX?: number;
  readonly centerZ?: number;
  readonly radiusX?: number;
  readonly radiusZ?: number;
}

export interface LivingTrafficRuntime {
  readonly id: string;
  readonly kind: LivingTrafficKind;
  readonly label: string;
  readonly riderCount: number;
  t: number; // 0..1 loop progress
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  wheelSpin: number;
  pedalPhase: number;
  speedKmh: number;
  inUndergroundRoad: boolean;
}

export const LIVING_TRAFFIC_FLEET: readonly LivingTrafficSpec[] = [
  // --- 4 LIVELY CYCLISTS RIDING BICYCLES ---
  {
    id: 'npc_bike_blossom',
    label: 'Blossom Valley Cyclist',
    kind: 'bicycle',
    route: 'local_orbit',
    bodyHex: 0x0ea5e9,
    accentHex: 0xf8fafc,
    riderCount: 1,
    riderSeeds: [101],
    speedMps: 4.8,
    initialPhase: 0.08,
    laneOffsetM: 0,
    direction: 1,
    centerX: -14,
    centerZ: 18,
    radiusX: 28,
    radiusZ: 22,
  },
  {
    id: 'npc_bike_village',
    label: 'Nila Gramam Cyclist',
    kind: 'bicycle',
    route: 'local_orbit',
    bodyHex: 0xf43f5e,
    accentHex: 0xfef08a,
    riderCount: 1,
    riderSeeds: [109],
    speedMps: 4.5,
    initialPhase: 0.35,
    laneOffsetM: 0,
    direction: -1,
    centerX: -54,
    centerZ: 88,
    radiusX: 24,
    radiusZ: 18,
  },
  {
    id: 'npc_bike_sakura',
    label: 'Sakura Canal Cyclist',
    kind: 'bicycle',
    route: 'local_orbit',
    bodyHex: 0xec4899,
    accentHex: 0xffffff,
    riderCount: 1,
    riderSeeds: [117],
    speedMps: 4.4,
    initialPhase: 0.52,
    laneOffsetM: 0,
    direction: 1,
    centerX: CANAL_DISTRICT_ORIGIN.x - 17,
    centerZ: CANAL_DISTRICT_ORIGIN.z,
    radiusX: 4.2,
    radiusZ: 58,
  },
  {
    id: 'npc_bike_wildlife',
    label: 'Vana Wildlife Trail Cyclist',
    kind: 'bicycle',
    route: 'local_orbit',
    bodyHex: 0x10b981,
    accentHex: 0xfde047,
    riderCount: 1,
    riderSeeds: [125],
    speedMps: 4.9,
    initialPhase: 0.72,
    laneOffsetM: 0,
    direction: 1,
    centerX: WILDLIFE_ISLAND_CENTER.x - 16,
    centerZ: WILDLIFE_ISLAND_CENTER.z + 12,
    radiusX: 30,
    radiusZ: 24,
  },

  // --- 3 MOTORBIKE / SCOOTER RIDERS ---
  {
    id: 'npc_moto_countryside',
    label: 'Countryside Scooter Rider',
    kind: 'motorbike',
    route: 'bus_highway',
    bodyHex: 0xf59e0b,
    accentHex: 0x1e293b,
    riderCount: 2,
    riderSeeds: [201, 202],
    speedMps: 11.8,
    initialPhase: 0.16,
    laneOffsetM: 1.55,
    direction: 1,
  },
  {
    id: 'npc_moto_skybridge',
    label: 'Grand Sky Bridge Motorbiker',
    kind: 'motorbike',
    route: 'sky_bridge_shuttle',
    bodyHex: 0xef4444,
    accentHex: 0xf8fafc,
    riderCount: 1,
    riderSeeds: [211],
    speedMps: 14.2,
    initialPhase: 0.22,
    laneOffsetM: -1.1,
    direction: 1,
  },
  {
    id: 'npc_moto_coast',
    label: 'Coastal Cafe Cruiser Bike',
    kind: 'motorbike',
    route: 'bus_highway',
    bodyHex: 0x14b8a6,
    accentHex: 0xfef3c7,
    riderCount: 1,
    riderSeeds: [219],
    speedMps: 12.6,
    initialPhase: 0.64,
    laneOffsetM: -1.55,
    direction: -1,
  },

  // --- 4 CARS / SUVS / TAXIS WITH DRIVERS & PASSENGERS ---
  {
    id: 'npc_car_taxi_1',
    label: 'Dreamline City Taxi',
    kind: 'taxi_sedan',
    route: 'bus_highway',
    bodyHex: 0xfacc15,
    accentHex: 0x111827,
    riderCount: 3,
    riderSeeds: [301, 302, 303],
    speedMps: 12.2,
    initialPhase: 0.04,
    laneOffsetM: 1.45,
    direction: 1,
  },
  {
    id: 'npc_car_compact_blue',
    label: 'Sapphire Touring Hatchback',
    kind: 'compact_car',
    route: 'bus_highway',
    bodyHex: 0x2563eb,
    accentHex: 0xe2e8f0,
    riderCount: 2,
    riderSeeds: [311, 312],
    speedMps: 11.4,
    initialPhase: 0.42,
    laneOffsetM: -1.45,
    direction: -1,
  },
  {
    id: 'npc_car_compact_coral',
    label: 'Coral Coastal Convertible',
    kind: 'compact_car',
    route: 'bus_highway',
    bodyHex: 0xf97316,
    accentHex: 0xfff7ed,
    riderCount: 2,
    riderSeeds: [321, 322],
    speedMps: 12.8,
    initialPhase: 0.78,
    laneOffsetM: 1.45,
    direction: 1,
  },
  {
    id: 'npc_car_skybridge_suv',
    label: 'Sky Bridge Panorama SUV',
    kind: 'compact_car',
    route: 'sky_bridge_shuttle',
    bodyHex: 0x8b5cf6,
    accentHex: 0xf5f3ff,
    riderCount: 3,
    riderSeeds: [331, 332, 333],
    speedMps: 13.5,
    initialPhase: 0.68,
    laneOffsetM: 0.6,
    direction: -1,
  },

  // --- 3 BOATS / KAYAKS WITH PADDLERS & PASSENGERS ---
  {
    id: 'npc_boat_lake',
    label: 'Neelam Lake Leisure Boat',
    kind: 'kayak_boat',
    route: 'water_orbit',
    bodyHex: 0xd97706,
    accentHex: 0xfef3c7,
    riderCount: 2,
    riderSeeds: [401, 402],
    speedMps: 4.2,
    initialPhase: 0.15,
    laneOffsetM: 0,
    direction: 1,
    centerX: 118,
    centerZ: -52,
    radiusX: 20,
    radiusZ: 15,
  },
  {
    id: 'npc_boat_harbour',
    label: 'Kadalkarai Bay Cruiser',
    kind: 'kayak_boat',
    route: 'water_orbit',
    bodyHex: 0x0284c7,
    accentHex: 0xffffff,
    riderCount: 2,
    riderSeeds: [411, 412],
    speedMps: 5.8,
    initialPhase: 0.48,
    laneOffsetM: 0,
    direction: -1,
    centerX: 192,
    centerZ: 122,
    radiusX: 34,
    radiusZ: 26,
  },
  {
    id: 'npc_boat_strait',
    label: 'Dino-Wildlife Strait Boat',
    kind: 'kayak_boat',
    route: 'water_orbit',
    bodyHex: 0x0d9488,
    accentHex: 0xfde68a,
    riderCount: 2,
    riderSeeds: [421, 422],
    speedMps: 5.5,
    initialPhase: 0.8,
    laneOffsetM: 0,
    direction: 1,
    centerX: 612,
    centerZ: 18,
    radiusX: 28,
    radiusZ: 22,
  },

  // --- 1 DINOSAUR ISLAND PARK RANGER JEEP WITH 2 RANGERS ---
  {
    id: 'npc_dino_ranger_jeep',
    label: 'Dinosaur Island Park Ranger Patrol',
    kind: 'safari_cruiser',
    route: 'dino_ranger_loop',
    bodyHex: 0x4d7c0f,
    accentHex: 0xfacc15,
    riderCount: 2,
    riderSeeds: [501, 502],
    speedMps: 9.2,
    initialPhase: 0.25,
    laneOffsetM: 0,
    direction: 1,
  },

  // --- 1 LUXURY UNDERGROUND BOULEVARD TOURING SEDAN ---
  {
    id: 'npc_underground_cruiser',
    label: 'Underground Boulevard Luxury Cruiser',
    kind: 'underground_sedan',
    route: 'underground_boulevard',
    bodyHex: 0xe2e8f0,
    accentHex: 0x38bdf8,
    riderCount: 3,
    riderSeeds: [601, 602, 603],
    speedMps: 16.5,
    initialPhase: 0.12,
    laneOffsetM: 3.4,
    direction: 1,
  },
] as const;

export function createInitialLivingTrafficStates(): LivingTrafficRuntime[] {
  return LIVING_TRAFFIC_FLEET.map((spec) => {
    const state: LivingTrafficRuntime = {
      id: spec.id,
      kind: spec.kind,
      label: spec.label,
      riderCount: spec.riderCount,
      t: spec.initialPhase,
      x: 0,
      y: 0,
      z: 0,
      heading: 0,
      pitch: 0,
      wheelSpin: 0,
      pedalPhase: spec.initialPhase * Math.PI * 2,
      speedKmh: Math.round(spec.speedMps * 3.6),
      inUndergroundRoad: spec.route === 'underground_boulevard',
    };
    evaluateLivingTrafficPose(spec, state, 0);
    return state;
  });
}

function evaluateLivingTrafficPose(
  spec: LivingTrafficSpec,
  out: LivingTrafficRuntime,
  elapsed: number
): void {
  const t = ((out.t % 1) + 1) % 1;

  if (spec.route === 'bus_highway') {
    const s = sampleBusRoad(t);
    const nx = -s.tz;
    const nz = s.tx;
    out.x = s.x + nx * spec.laneOffsetM;
    out.z = s.z + nz * spec.laneOffsetM;
    const gh = walkableHeightAt(out.x, out.z);
    out.y = Math.max(0.44, gh) + 0.04;
    out.heading = spec.direction === 1 ? s.angle : s.angle + Math.PI;
    out.pitch = 0;
    return;
  }

  if (spec.route === 'sky_bridge_shuttle') {
    const minX = ADVENTURE_BRIDGE_START_X + 12;
    const maxX = ADVENTURE_BRIDGE_END_X - 12;
    const theta = t * Math.PI * 2;
    const frac = 0.5 - 0.5 * Math.cos(theta);
    const dir = Math.sin(theta) >= 0 ? 1 : -1;
    out.x = minX + frac * (maxX - minX);
    out.z = ADVENTURE_BRIDGE_BUS_LANE_Z + spec.laneOffsetM;
    out.y = sampleAdventureBridgeDeckY(out.x) + 0.04;
    out.heading = dir === 1 ? Math.PI * 0.5 : -Math.PI * 0.5;
    out.pitch = -sampleAdventureBridgeSlope(out.x) * dir;
    return;
  }

  if (spec.route === 'water_orbit') {
    const cx = spec.centerX ?? 120;
    const cz = spec.centerZ ?? -50;
    const rx = spec.radiusX ?? 20;
    const rz = spec.radiusZ ?? 15;
    const a = t * Math.PI * 2 * spec.direction;
    out.x = cx + Math.cos(a) * rx;
    out.z = cz + Math.sin(a) * rz;
    const dx = -Math.sin(a) * rx * spec.direction;
    const dz = Math.cos(a) * rz * spec.direction;
    out.heading = Math.atan2(dx, dz);
    out.y = WATER_LEVEL + 0.08 + Math.sin(elapsed * 2.2 + spec.initialPhase * 8) * 0.05;
    out.pitch = Math.cos(elapsed * 1.9 + spec.initialPhase * 6) * 0.03;
    return;
  }

  if (spec.route === 'dino_ranger_loop') {
    const a = t * Math.PI * 2;
    const rx = 136;
    const rz = 122;
    out.x = DINOSAUR_ISLAND_CENTER.x + Math.cos(a) * rx;
    out.z = DINOSAUR_ISLAND_CENTER.z + Math.sin(a) * rz;
    const dx = -Math.sin(a) * rx;
    const dz = Math.cos(a) * rz;
    out.heading = Math.atan2(dx, dz);
    out.y = Math.max(WATER_LEVEL + 0.4, groundHeightAt(out.x, out.z)) + 0.04;
    out.pitch = 0;
    return;
  }

  if (spec.route === 'underground_boulevard') {
    // Cruises smoothly back and forth along the luxury subterranean boulevard (-250..250m)
    const theta = t * Math.PI * 2;
    const zVal = Math.sin(theta) * 235;
    const dir = Math.cos(theta) >= 0 ? 1 : -1;
    out.x = dir * Math.abs(spec.laneOffsetM);
    out.z = zVal;
    out.y = -27.95;
    out.heading = dir === 1 ? 0 : Math.PI;
    out.pitch = 0;
    return;
  }

  // Default: local scenic orbit (bicycles in towns, canal, wildlife island)
  const cx = spec.centerX ?? 0;
  const cz = spec.centerZ ?? 0;
  const rx = spec.radiusX ?? 24;
  const rz = spec.radiusZ ?? 20;
  const a = t * Math.PI * 2 * spec.direction;
  out.x = cx + Math.cos(a) * rx;
  out.z = cz + Math.sin(a) * rz;
  const dx = -Math.sin(a) * rx * spec.direction;
  const dz = Math.cos(a) * rz * spec.direction;
  out.heading = Math.atan2(dx, dz);
  out.y = Math.max(0.2, walkableHeightAt(out.x, out.z)) + 0.03;
  out.pitch = 0;
}

/**
 * Advances all 16 roving NPC-ridden vehicles across the world deterministically.
 */
export function stepLivingTrafficFleet(
  states: LivingTrafficRuntime[],
  dt: number,
  elapsed: number
): void {
  const safeDt = Math.min(Math.max(dt, 0), 0.1);
  for (let i = 0; i < states.length && i < LIVING_TRAFFIC_FLEET.length; i++) {
    const spec = LIVING_TRAFFIC_FLEET[i];
    const st = states[i];

    let routeLenM = 180;
    if (spec.route === 'bus_highway') routeLenM = 1320;
    else if (spec.route === 'sky_bridge_shuttle') routeLenM = 776;
    else if (spec.route === 'dino_ranger_loop') routeLenM = 810;
    else if (spec.route === 'underground_boulevard') routeLenM = 940;
    else {
      const rx = spec.radiusX ?? 22;
      const rz = spec.radiusZ ?? 18;
      routeLenM = Math.max(60, Math.PI * 2 * Math.hypot(rx, rz) * 0.707);
    }

    const dtLoop = (spec.speedMps * safeDt) / routeLenM;
    st.t = (((st.t + dtLoop * (spec.route === 'bus_highway' ? spec.direction : 1)) % 1) + 1) % 1;
    st.wheelSpin += (spec.speedMps / 0.36) * safeDt;
    st.pedalPhase += safeDt * (spec.kind === 'bicycle' ? 7.5 : 4.2);
    evaluateLivingTrafficPose(spec, st, elapsed);
  }
}
