import { DINOSAUR_ISLAND_CENTER } from './dinosaurIsland';

export type DinoTourVehicleId = 'tour_train' | 'tour_bus' | 'tour_car';

export interface DinoPaddockEnclosureSpec {
  id: string;
  name: string;
  subtitle: string;
  style: 'steel_cage' | 'electric_paddock' | 'timber_sanctuary' | 'lagoon_enclosure' | 'rock_reserve';
  localX: number;
  localZ: number;
  radius: number;
  accentHex: string;
  speciesList: readonly string[];
}

export interface DinoTourStopSpec {
  id: string;
  order: number; // 1..8
  loopT: number; // 0..1 around the Grand Island Tourism Circuit
  name: string;
  shortName: string;
  localX: number;
  localZ: number;
  guideNarration: string;
  highlightZone: string;
}

export interface DinoTourVehicleRuntime {
  id: DinoTourVehicleId;
  label: string;
  shortLabel: string;
  loopT: number; // 0..1 around loop
  speedTPerSec: number;
  x: number;
  z: number;
  heading: number;
  speedKmh: number;
  currentStopIndex: number; // 0..7
  nextStopIndex: number; // 0..7
  distanceToNextStopM: number;
  dwellingSec: number;
  // Articulated trailing coach positions (for the 3-car Jurassic Express Tour Train)
  coachPos: Array<{ x: number; z: number; heading: number }>;
}

export interface DinoIslandTourState {
  vehicles: Record<DinoTourVehicleId, DinoTourVehicleRuntime>;
  ridingVehicleId: DinoTourVehicleId | null;
  slowScenicExplore: boolean;
  guideNarrationEnabled: boolean;
  activeGuideText: string;
  activeStopOrder: number;
  activeStopName: string;
  nextStopName: string;
  nextStopDistanceM: number;
}

export interface DinoIslandTourHudState {
  ridingVehicleId: DinoTourVehicleId | null;
  ridingVehicleLabel: string | null;
  slowScenicExplore: boolean;
  guideNarrationEnabled: boolean;
  activeGuideText: string;
  activeStopOrder: number;
  totalStops: number;
  activeStopName: string;
  nextStopName: string;
  nextStopDistanceM: number;
  vehicles: Array<{
    id: DinoTourVehicleId;
    label: string;
    shortLabel: string;
    stopName: string;
    speedKmh: number;
  }>;
}

/**
 * 5 Distinct Animal Paddock Enclosures & Security Cages spread across ALL quadrants of Dinosaur Island
 * so different species live in dedicated habitats rather than clustering together.
 */
export const DINO_PADDOCK_ENCLOSURES: readonly DinoPaddockEnclosureSpec[] = [
  {
    id: 'raptor_cage',
    name: 'VELOCIRAPTOR SECURITY CAGE',
    subtitle: 'Reinforced Steel Containment & Viewing Catwalk',
    style: 'steel_cage',
    localX: -124,
    localZ: -26,
    radius: 22,
    accentHex: '#38BDF8',
    speciesList: ['Velociraptor', 'Dilophosaurus', 'Dimetrodon'],
  },
  {
    id: 'trex_paddock',
    name: 'T-REX CANYON PADDOCK',
    subtitle: 'High-Voltage Perimeter & Cantilevered Glass Overlook',
    style: 'electric_paddock',
    localX: 64,
    localZ: 52,
    radius: 27,
    accentHex: '#F59E0B',
    speciesList: ['Tyrannosaurus Rex', 'Alpha King T-Rex', 'Indominus Rex', 'Giganotosaurus'],
  },
  {
    id: 'herbivore_sanctuary',
    name: 'HERBIVORE VALLEY SANCTUARY',
    subtitle: 'Open Timber-Cable Grazing Reserve & Fern Meadows',
    style: 'timber_sanctuary',
    localX: -54,
    localZ: 118,
    radius: 29,
    accentHex: '#4ADE80',
    speciesList: ['Brachiosaurus', 'Triceratops', 'Parasaurolophus', 'Diplodocus', 'Iguanodon'],
  },
  {
    id: 'spino_lagoon',
    name: 'SPINOSAURUS LAGOON ENCLOSURE',
    subtitle: 'Waterfront River & Crystal Lake Semi-Aquatic Habitat',
    style: 'lagoon_enclosure',
    localX: 88,
    localZ: -56,
    radius: 24,
    accentHex: '#2DD4BF',
    speciesList: ['Spinosaurus', 'Baryonyx', 'Stegosaurus', 'Ankylosaurus'],
  },
  {
    id: 'highland_predators',
    name: 'HIGHLAND CARNIVORE RESERVE',
    subtitle: 'Volcanic Basalt Enclosure & Northern Canyon Overlook',
    style: 'rock_reserve',
    localX: -102,
    localZ: -98,
    radius: 24,
    accentHex: '#FB923C',
    speciesList: ['Allosaurus', 'Carnotaurus', 'Therizinosaurus', 'Pachycephalosaurus'],
  },
] as const;

/**
 * 10-Stop Grand Island Tourism Circuit (~1,180m continuous sightseeing loop)
 * touring the City-Facing West Front Promenade & Bridges, Western Tributary River,
 * Amber Fossil Pavilion, all 5 Dinosaur Cages, Emerald River Bridges, Geothermal Geyser Pool,
 * Crystal Lake, Dino-to-Wildlife Connecting Bridge Overlook, Visitor Rotunda & Falls!
 */
export const DINO_TOUR_STOPS: readonly DinoTourStopSpec[] = [
  {
    id: 'tour_west_front',
    order: 1,
    loopT: 0.0,
    name: 'West Front Promenade & City Bridge',
    shortName: 'West Front',
    localX: -168,
    localZ: -52,
    highlightZone: 'Grand Entrance Plaza & Fountain Court',
    guideNarration:
      'Welcome aboard Riding & Exploring the Dinosaur Island! Departing West Front Promenade across the city approach bridge and Welcome Fountain.',
  },
  {
    id: 'tour_raptor_cage',
    order: 2,
    loopT: 0.1,
    name: 'Western River Bridges & Raptor Cage',
    shortName: 'Raptor Cage',
    localX: -144,
    localZ: 10,
    highlightZone: '3 Lantern-Lit Western River Bridges & Raptor Containment',
    guideNarration:
      'Gliding slowly over the lantern-lit Western Tributary River bridges right beside the reinforced steel Velociraptor Security Cage!',
  },
  {
    id: 'tour_amber_pavilion',
    order: 3,
    loopT: 0.2,
    name: 'Amber Fossil Pavilion & Fern Arch',
    shortName: 'Amber Pavilion',
    localX: -116,
    localZ: 88,
    highlightZone: 'Prehistoric Amber Monolith & River Viewing Deck',
    guideNarration:
      'Arriving at the glowing Amber Fossil Pavilion and Prehistoric Fern Archway — look out across the river observation deck!',
  },
  {
    id: 'tour_herbivore_valley',
    order: 4,
    loopT: 0.3,
    name: 'Herbivore Valley Sanctuary',
    shortName: 'Herbivore Valley',
    localX: -54,
    localZ: 146,
    highlightZone: 'Brachiosaurus, Triceratops & Diplodocus Meadows',
    guideNarration:
      'Entering Herbivore Valley Sanctuary! Watch towering Brachiosaurus browse the canopy while Triceratops and Stegosaurus graze nearby.',
  },
  {
    id: 'tour_south_gate',
    order: 5,
    loopT: 0.4,
    name: 'South Forest Gate & Emerald River Bridge',
    shortName: 'Emerald Bridge',
    localX: 28,
    localZ: 156,
    highlightZone: 'Primeval Forest Trail & Timber River Bridge',
    guideNarration:
      'Crossing the sunlit Emerald River timber bridge beside the monumental South Forest Gate and lush riverbanks.',
  },
  {
    id: 'tour_trex_paddock',
    order: 6,
    loopT: 0.5,
    name: 'T-Rex Canyon Electric Paddock',
    shortName: 'T-Rex Paddock',
    localX: 112,
    localZ: 66,
    highlightZone: 'Apex Predator Observation Deck',
    guideNarration:
      'Slowing down at T-Rex Canyon Electric Paddock! Watch Rexy and Giganotosaurus prowl and roar across the volcanic canyon floor.',
  },
  {
    id: 'tour_geyser_springs',
    order: 7,
    loopT: 0.6,
    name: 'Geothermal Geyser Springs & Overlook',
    shortName: 'Geyser Springs',
    localX: 132,
    localZ: 4,
    highlightZone: 'Steaming Turquoise Mineral Pool & River Deck',
    guideNarration:
      'Passing the steaming Geothermal Geyser Springs — turquoise volcanic pools framed by prehistoric palms and brass telescopes.',
  },
  {
    id: 'tour_spino_lagoon',
    order: 8,
    loopT: 0.7,
    name: 'Crystal Lake & Spinosaurus Lagoon',
    shortName: 'Spino Lagoon',
    localX: 118,
    localZ: -74,
    highlightZone: 'Turquoise Lake & Dino-to-Wildlife Bridge Overlook',
    guideNarration:
      'Cruising past Crystal Lake and Spinosaurus Lagoon — to the northeast spans the Suspension Causeway Bridge to Vana Wildlife Sanctuary Island!',
  },
  {
    id: 'tour_visitor_rotunda',
    order: 9,
    loopT: 0.8,
    name: 'Visitor Rotunda & Volcanic Waterfall',
    shortName: 'Rotunda & Falls',
    localX: 0,
    localZ: -136,
    highlightZone: 'T-Rex Fossil Atrium, Lab & 28m Waterfall',
    guideNarration:
      'Passing the Jurassic Visitor Rotunda, Fossil Atrium, North Water Bridge, and roaring 28-meter Northern Volcanic Waterfall.',
  },
  {
    id: 'tour_highland_reserve',
    order: 10,
    loopT: 0.9,
    name: 'Highland Carnivore Reserve',
    shortName: 'Highland Reserve',
    localX: -124,
    localZ: -124,
    highlightZone: 'Allosaurus & Carnotaurus Basalt Overlook',
    guideNarration:
      'Rounding the Highland Carnivore Reserve — home to Allosaurus and Carnotaurus before completing our scenic circuit to West Front!',
  },
] as const;

/**
 * Smooth closed Catmull-Rom spline sampling for the Grand 8-Stop Island Tourism Loop.
 * Returns world coordinates (x, z), local offsets (lx, lz), and forward heading (rad).
 */
export function sampleDinoIslandTourLoop(t: number): {
  x: number;
  z: number;
  lx: number;
  lz: number;
  heading: number;
} {
  const n = DINO_TOUR_STOPS.length;
  const wrapped = ((t % 1) + 1) % 1;
  const scaled = wrapped * n;
  const idx = Math.floor(scaled) % n;
  const u = scaled - Math.floor(scaled);
  const u2 = u * u;
  const u3 = u2 * u;

  const p0 = DINO_TOUR_STOPS[(idx - 1 + n) % n];
  const p1 = DINO_TOUR_STOPS[idx];
  const p2 = DINO_TOUR_STOPS[(idx + 1) % n];
  const p3 = DINO_TOUR_STOPS[(idx + 2) % n];

  const catmull = (v0: number, v1: number, v2: number, v3: number) =>
    0.5 *
    (2 * v1 +
      (-v0 + v2) * u +
      (2 * v0 - 5 * v1 + 4 * v2 - v3) * u2 +
      (-v0 + 3 * v1 - 3 * v2 + v3) * u3);

  const catmullDeriv = (v0: number, v1: number, v2: number, v3: number) =>
    0.5 *
    ((-v0 + v2) +
      2 * (2 * v0 - 5 * v1 + 4 * v2 - v3) * u +
      3 * (-v0 + 3 * v1 - 3 * v2 + v3) * u2);

  const lx = catmull(p0.localX, p1.localX, p2.localX, p3.localX);
  const lz = catmull(p0.localZ, p1.localZ, p2.localZ, p3.localZ);
  const tx = catmullDeriv(p0.localX, p1.localX, p2.localX, p3.localX);
  const tz = catmullDeriv(p0.localZ, p1.localZ, p2.localZ, p3.localZ);

  return {
    x: DINOSAUR_ISLAND_CENTER.x + lx,
    z: DINOSAUR_ISLAND_CENTER.z + lz,
    lx,
    lz,
    heading: Math.atan2(tx, tz),
  };
}

/**
 * Estimates total perimeter arc length (in meters) of the Grand Island Tourism Circuit.
 */
export function computeDinoTourLoopLengthM(samples = 160): number {
  let total = 0;
  let prev = sampleDinoIslandTourLoop(0);
  for (let i = 1; i <= samples; i++) {
    const curr = sampleDinoIslandTourLoop(i / samples);
    total += Math.hypot(curr.x - prev.x, curr.z - prev.z);
    prev = curr;
  }
  return total;
}

const LOOP_LENGTH_APPROX_M = computeDinoTourLoopLengthM(120);

function buildVehicleRuntime(
  id: DinoTourVehicleId,
  label: string,
  shortLabel: string,
  initialT: number,
  speedMps: number
): DinoTourVehicleRuntime {
  const pose = sampleDinoIslandTourLoop(initialT);
  const n = DINO_TOUR_STOPS.length;
  const currentStopIndex = Math.round(initialT * n) % n;
  const nextStopIndex = (currentStopIndex + 1) % n;
  const nextStop = DINO_TOUR_STOPS[nextStopIndex];
  const distNext = Math.round(
    Math.hypot(
      pose.x - (DINOSAUR_ISLAND_CENTER.x + nextStop.localX),
      pose.z - (DINOSAUR_ISLAND_CENTER.z + nextStop.localZ)
    )
  );

  const coachPos: Array<{ x: number; z: number; heading: number }> = [];
  if (id === 'tour_train') {
    const coachSpacingT = 8.4 / LOOP_LENGTH_APPROX_M;
    for (let c = 1; c <= 2; c++) {
      const cp = sampleDinoIslandTourLoop(initialT - coachSpacingT * c);
      coachPos.push({ x: cp.x, z: cp.z, heading: cp.heading });
    }
  }

  return {
    id,
    label,
    shortLabel,
    loopT: ((initialT % 1) + 1) % 1,
    speedTPerSec: speedMps / LOOP_LENGTH_APPROX_M,
    x: pose.x,
    z: pose.z,
    heading: pose.heading,
    speedKmh: Math.round(speedMps * 3.6),
    currentStopIndex,
    nextStopIndex,
    distanceToNextStopM: distNext,
    dwellingSec: 0,
    coachPos,
  };
}

export function createInitialDinoIslandTourState(): DinoIslandTourState {
  // Stagger all 3 sightseeing vehicles evenly around the 1 km circuit:
  // - Jurassic Express Tour Train starts right at Stop 1 (West Front Promenade!)
  // - Panoramic Double-Decker Safari Tour Bus starts near Stop 4 (South Gate / Herbivore Valley)
  // - Classic Striped Guided Safari Tour Car starts near Stop 6 (Crystal Lake / T-Rex Canyon)
  const vehicles: Record<DinoTourVehicleId, DinoTourVehicleRuntime> = {
    tour_train: buildVehicleRuntime(
      'tour_train',
      'Jurassic Express Tour Train',
      'Tour Train',
      0.015,
      11.5
    ),
    tour_bus: buildVehicleRuntime(
      'tour_bus',
      'Panoramic Safari Tour Bus',
      'Tour Bus',
      0.34,
      10.2
    ),
    tour_car: buildVehicleRuntime(
      'tour_car',
      'Guided Safari Tour Car',
      'Tour Car',
      0.67,
      13.4
    ),
  };

  const stop0 = DINO_TOUR_STOPS[0];
  const stop1 = DINO_TOUR_STOPS[1];
  return {
    vehicles,
    ridingVehicleId: null,
    slowScenicExplore: false,
    guideNarrationEnabled: true,
    activeGuideText: stop0.guideNarration,
    activeStopOrder: stop0.order,
    activeStopName: stop0.name,
    nextStopName: stop1.shortName,
    nextStopDistanceM: vehicles.tour_train.distanceToNextStopM,
  };
}

export function boardDinoTourVehicle(
  state: DinoIslandTourState,
  vehicleId: DinoTourVehicleId,
  slowScenic = false
): DinoIslandTourState {
  const v = state.vehicles[vehicleId];
  const stop = DINO_TOUR_STOPS[v.currentStopIndex] ?? DINO_TOUR_STOPS[0];
  const next = DINO_TOUR_STOPS[v.nextStopIndex] ?? DINO_TOUR_STOPS[1];
  return {
    ...state,
    ridingVehicleId: vehicleId,
    slowScenicExplore: slowScenic,
    guideNarrationEnabled: true,
    activeGuideText: stop.guideNarration,
    activeStopOrder: stop.order,
    activeStopName: stop.name,
    nextStopName: next.shortName,
    nextStopDistanceM: v.distanceToNextStopM,
  };
}

/**
 * Starts the relaxing slow sightseeing mode "Riding and Exploring the Dinosaur Island" (~15 km/h)
 * aboard the Jurassic Express Tour Train so explorers can slowly take in all rivers, bridges, cages & landmarks!
 */
export function startRidingExploringDinoIsland(
  state: DinoIslandTourState
): DinoIslandTourState {
  return boardDinoTourVehicle(state, 'tour_train', true);
}

export function exitDinoTourVehicle(state: DinoIslandTourState): DinoIslandTourState {
  if (!state.ridingVehicleId && !state.slowScenicExplore) return state;
  return {
    ...state,
    ridingVehicleId: null,
    slowScenicExplore: false,
  };
}

export function toggleDinoTourGuideNarration(state: DinoIslandTourState): DinoIslandTourState {
  return {
    ...state,
    guideNarrationEnabled: !state.guideNarrationEnabled,
  };
}

/**
 * Advances all 3 live guided sightseeing vehicles (Tour Train, Tour Bus, Tour Car)
 * continuously around the 10-stop Dinosaur Island Tourism Circuit and updates live guide narration.
 */
export function stepDinoIslandTourState(
  state: DinoIslandTourState,
  dt: number,
  explorerX?: number,
  explorerZ?: number
): DinoIslandTourState {
  const cdt = Math.min(Math.max(dt, 0), 0.1);
  const n = DINO_TOUR_STOPS.length;
  const coachSpacingT = 8.4 / LOOP_LENGTH_APPROX_M;

  const updatedVehicles = {} as Record<DinoTourVehicleId, DinoTourVehicleRuntime>;
  const ids: DinoTourVehicleId[] = ['tour_train', 'tour_bus', 'tour_car'];

  for (const id of ids) {
    const prev = state.vehicles[id];
    let dwellingSec = prev.dwellingSec;
    let nextLoopT = prev.loopT;
    const isSlowScenicRide = state.slowScenicExplore && state.ridingVehicleId === id;
    const paceFactor = isSlowScenicRide ? 0.36 : 1.0; // ~15 km/h slow relaxing sightseeing pace!
    const effSpeedTPerSec = prev.speedTPerSec * paceFactor;
    let speedKmh = Math.round(effSpeedTPerSec * LOOP_LENGTH_APPROX_M * 3.6);

    if (dwellingSec > 0) {
      dwellingSec = Math.max(0, dwellingSec - cdt);
      speedKmh = 0;
    } else {
      const prevStopSlot = Math.floor(prev.loopT * n);
      nextLoopT = (prev.loopT + effSpeedTPerSec * cdt) % 1;
      const newStopSlot = Math.floor(nextLoopT * n);
      if (newStopSlot !== prevStopSlot) {
        // Longer relaxing sightseeing stop (3.6s) in Slow Scenic Exploration mode!
        dwellingSec = isSlowScenicRide ? 3.6 : 2.2;
      }
    }

    const pose = sampleDinoIslandTourLoop(nextLoopT);
    const currentStopIndex = Math.floor(((nextLoopT * n) + 0.35) % n);
    const nextStopIndex = (Math.floor(nextLoopT * n) + 1) % n;
    const nextStop = DINO_TOUR_STOPS[nextStopIndex];
    const distNext = Math.round(
      Math.hypot(
        pose.x - (DINOSAUR_ISLAND_CENTER.x + nextStop.localX),
        pose.z - (DINOSAUR_ISLAND_CENTER.z + nextStop.localZ)
      )
    );

    const coachPos: Array<{ x: number; z: number; heading: number }> = [];
    if (id === 'tour_train') {
      for (let c = 1; c <= 2; c++) {
        const cp = sampleDinoIslandTourLoop(nextLoopT - coachSpacingT * c);
        coachPos.push({ x: cp.x, z: cp.z, heading: cp.heading });
      }
    }

    updatedVehicles[id] = {
      ...prev,
      loopT: nextLoopT,
      x: pose.x,
      z: pose.z,
      heading: pose.heading,
      speedKmh,
      currentStopIndex,
      nextStopIndex,
      distanceToNextStopM: distNext,
      dwellingSec,
      coachPos,
    };
  }

  // Determine active Tourism Guide stop narration (from boarded vehicle, or nearest stop to explorer)
  let activeStopIndex = 0;
  let nextStopIndex = 1;
  let nextStopDistanceM = 120;

  if (state.ridingVehicleId) {
    const rv = updatedVehicles[state.ridingVehicleId];
    activeStopIndex = rv.currentStopIndex;
    nextStopIndex = rv.nextStopIndex;
    nextStopDistanceM = rv.distanceToNextStopM;
  } else if (explorerX !== undefined && explorerZ !== undefined) {
    let bestDist = Infinity;
    for (let i = 0; i < DINO_TOUR_STOPS.length; i++) {
      const s = DINO_TOUR_STOPS[i];
      const d = Math.hypot(
        explorerX - (DINOSAUR_ISLAND_CENTER.x + s.localX),
        explorerZ - (DINOSAUR_ISLAND_CENTER.z + s.localZ)
      );
      if (d < bestDist) {
        bestDist = d;
        activeStopIndex = i;
      }
    }
    nextStopIndex = (activeStopIndex + 1) % n;
    const ns = DINO_TOUR_STOPS[nextStopIndex];
    nextStopDistanceM = Math.round(
      Math.hypot(
        explorerX - (DINOSAUR_ISLAND_CENTER.x + ns.localX),
        explorerZ - (DINOSAUR_ISLAND_CENTER.z + ns.localZ)
      )
    );
  } else {
    activeStopIndex = updatedVehicles.tour_train.currentStopIndex;
    nextStopIndex = updatedVehicles.tour_train.nextStopIndex;
    nextStopDistanceM = updatedVehicles.tour_train.distanceToNextStopM;
  }

  const activeStop = DINO_TOUR_STOPS[activeStopIndex] ?? DINO_TOUR_STOPS[0];
  const nextStop = DINO_TOUR_STOPS[nextStopIndex] ?? DINO_TOUR_STOPS[1];

  return {
    ...state,
    vehicles: updatedVehicles,
    activeGuideText: activeStop.guideNarration,
    activeStopOrder: activeStop.order,
    activeStopName: activeStop.name,
    nextStopName: nextStop.shortName,
    nextStopDistanceM,
  };
}

export function extractDinoIslandTourHud(state: DinoIslandTourState): DinoIslandTourHudState {
  const ids: DinoTourVehicleId[] = ['tour_train', 'tour_bus', 'tour_car'];
  const riding = state.ridingVehicleId ? state.vehicles[state.ridingVehicleId] : null;
  return {
    ridingVehicleId: state.ridingVehicleId,
    ridingVehicleLabel: state.slowScenicExplore
      ? 'Riding & Exploring Dinosaur Island (Slow Scenic)'
      : riding
      ? riding.label
      : null,
    slowScenicExplore: state.slowScenicExplore,
    guideNarrationEnabled: state.guideNarrationEnabled,
    activeGuideText: state.activeGuideText,
    activeStopOrder: state.activeStopOrder,
    totalStops: DINO_TOUR_STOPS.length,
    activeStopName: state.activeStopName,
    nextStopName: state.nextStopName,
    nextStopDistanceM: state.nextStopDistanceM,
    vehicles: ids.map((id) => {
      const v = state.vehicles[id];
      const stop = DINO_TOUR_STOPS[v.currentStopIndex] ?? DINO_TOUR_STOPS[0];
      return {
        id: v.id,
        label: v.label,
        shortLabel: v.shortLabel,
        stopName: stop.shortName,
        speedKmh: v.speedKmh,
      };
    }),
  };
}
