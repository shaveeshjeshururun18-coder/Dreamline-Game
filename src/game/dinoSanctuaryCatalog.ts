import {
  DINOSAUR_CRYSTAL_LAKE_CENTER,
  DINOSAUR_CRYSTAL_LAKE_RX,
  DINOSAUR_CRYSTAL_LAKE_RZ,
  DINOSAUR_ISLAND_CENTER,
  DINOSAUR_ISLAND_LAND_RADIUS,
  DINOSAUR_PERIMETER_WALL_RADIUS,
} from './dinosaurIsland';
import type { SeasonType, WeatherType } from './types';
import {
  buildSeasonalMigrationSummary,
  classifyDinosaurMigrationGroup,
  resolveDinoSeasonalHabitatTarget,
  type SeasonalMigrationSummary,
} from './seasonalMigration';

export type SanctuaryCategory = 'dino' | 'wildlife' | 'ocean';
export type SanctuaryDiet = 'herbivore' | 'carnivore';
export type SanctuaryDomain = 'land' | 'sky' | 'ocean';
export type SanctuaryGait = 'walk' | 'run' | 'swim' | 'soar';
export type DinoBehaviorState =
  | 'patrolling'
  | 'grazing'
  | 'stalking'
  | 'roaring'
  | 'chasing'
  | 'fleeing'
  | 'defending'
  | 'resting'
  | 'migrating';

export const PREHISTORIC_OCEAN_SPECIES_IDS = new Set<string>([
  'mosasaurus',
  'plesiosaur',
  'ichthyosaur',
  'megalodon',
  'dunkleosteus',
]);

export function isDinosaurIslandAllowedSpecies(
  specOrId: string | Pick<SanctuarySpeciesSpec, 'id' | 'category'>
): boolean {
  if (typeof specOrId === 'string') {
    const found = DINO_SANCTUARY_SPECIES.find((s) => s.id === specOrId);
    if (!found) return false;
    return found.category === 'dino' || PREHISTORIC_OCEAN_SPECIES_IDS.has(found.id);
  }
  return specOrId.category === 'dino' || PREHISTORIC_OCEAN_SPECIES_IDS.has(specOrId.id);
}

const APEX_CARNIVORE_IDS = new Set<string>([
  'trex',
  'kingtrex',
  'giga',
  'indominus',
  'spino',
  'allosaurus',
]);
const PACK_HUNTER_IDS = new Set<string>(['raptor', 'dilo', 'carno', 'baryonyx', 'babytrex']);
const ARMORED_DEFENDER_IDS = new Set<string>(['tricera', 'stego', 'ankylo', 'pachy', 'stygimoloch', 'therizino']);
const SAUROPOD_BROWSER_IDS = new Set<string>(['brachio', 'diplodocus']);

export interface SanctuaryPathPoint {
  x: number;
  z: number;
}

export interface SanctuaryMovementPathSpec {
  id: string;
  name: string;
  localWaypoints: readonly { lx: number; lz: number }[];
}

export interface SanctuarySpeciesSpec {
  id: string;
  speciesName: string;
  category: SanctuaryCategory;
  diet: SanctuaryDiet;
  domain: SanctuaryDomain;
  speed: number;
  scale: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  names: readonly string[];
  fact: string;
}

export interface SanctuaryCreatureInstance {
  id: string;
  speciesId: string;
  name: string;
  category: SanctuaryCategory;
  diet: SanctuaryDiet;
  domain: SanctuaryDomain;
  x: number;
  y: number;
  z: number;
  heading: number;
  targetX: number;
  targetZ: number;
  pathId: string;
  pathWaypoints: SanctuaryPathPoint[];
  waypointIndex: number;
  pathDirection: 1 | -1;
  gait: SanctuaryGait;
  gaitSpeedMultiplier: number;
  orbitCenterX: number;
  orbitCenterZ: number;
  orbitRadius: number;
  orbitAngle: number;
  orbitAltitude: number;
  swimDepth: number;
  speed: number;
  scale: number;
  phase: number;
  stateTimer: number;
  mood: string;
  happyBounce: number;
  roarTimer: number;
  eatingFoodId: string | null;
  moving: boolean;
  behaviorState?: DinoBehaviorState;
  headYaw?: number;
  neckPitch?: number;
  crouchFactor?: number;
  tailWhip?: number;
  migrationZoneName?: string;
}

export interface SanctuaryFoodItem {
  id: string;
  kind: 'leaves' | 'meat';
  x: number;
  z: number;
  remainingSec: number;
}

export interface SanctuaryBurstEvent {
  id: string;
  x: number;
  y: number;
  z: number;
  color: number;
  age: number;
  duration: number;
}

export interface DinoClearingSpec {
  id: string;
  name: string;
  localX: number;
  localZ: number;
  radius: number;
}

export interface ProceduralWaveState {
  enabled: boolean;
  waveNumber: number;
  nextWaveInSec: number;
  lastWaveClearingName: string | null;
  lastWavePredators: number;
  lastWaveHerbivores: number;
  totalWaveSpawns: number;
  waveJustTriggered: boolean;
  seed: number;
}

export interface DinoSanctuaryState {
  creatures: SanctuaryCreatureInstance[];
  foods: SanctuaryFoodItem[];
  bursts: SanctuaryBurstEvent[];
  selectedCreatureId: string | null;
  nextId: number;
  totalFed: number;
  totalPetted: number;
  lastMessage: string | null;
  wave: ProceduralWaveState;
}

export interface DinoSanctuaryCreatureSummary {
  id: string;
  speciesId: string;
  speciesName: string;
  name: string;
  category: SanctuaryCategory;
  diet: SanctuaryDiet;
  domain: SanctuaryDomain;
  mood: string;
  fact: string;
  distanceM: number;
}

export interface DinoSanctuaryWaveHudState {
  enabled: boolean;
  waveNumber: number;
  nextWaveInSec: number;
  predatorCount: number;
  herbivoreCount: number;
  lastWaveClearingName: string | null;
  totalWaveSpawns: number;
  filledClearings: number;
  totalClearings: number;
}

export interface DinoSanctuaryHudState {
  population: number;
  speciesCount: number;
  dinoCount: number;
  wildlifeCount: number;
  oceanCount: number;
  activeFoodCount: number;
  totalFed: number;
  totalPetted: number;
  selectedCreature: DinoSanctuaryCreatureSummary | null;
  nearestCreature: DinoSanctuaryCreatureSummary | null;
  wave: DinoSanctuaryWaveHudState;
  migration?: SeasonalMigrationSummary;
}

export const DINO_SANCTUARY_MAX_CREATURES = 148;
export const DINO_SANCTUARY_MAX_FOODS = 18;

/**
 * 8 named open clearings distributed across every quadrant of Dinosaur Island
 * so procedural animal waves continuously fill quiet clearings with diverse prehistoric fauna.
 */
export const DINOSAUR_ISLAND_CLEARINGS: readonly DinoClearingSpec[] = [
  { id: 'south_fern_glade', name: 'South Fern Glade', localX: 8, localZ: 132, radius: 46 },
  { id: 'emerald_riverbank', name: 'Emerald Riverbank Meadow', localX: -84, localZ: 74, radius: 46 },
  { id: 'west_raptor_valley', name: 'West Raptor Valley', localX: -126, localZ: -28, radius: 46 },
  { id: 'north_canopy_clearing', name: 'North Canopy Clearing', localX: -32, localZ: -134, radius: 46 },
  { id: 'crystal_lake_north', name: 'Crystal Lake North Shore', localX: 66, localZ: -112, radius: 46 },
  { id: 'east_sauropod_plains', name: 'East Sauropod Plains', localX: 132, localZ: -14, radius: 46 },
  { id: 'sunlit_acacia_ridge', name: 'Sunlit Acacia Ridge', localX: 112, localZ: 88, radius: 46 },
  { id: 'southwest_bamboo_terrace', name: 'Southwest Bamboo Terrace', localX: -78, localZ: 144, radius: 46 },
] as const;

/**
 * 8 curated multi-waypoint movement trajectories across Dinosaur Island so spawned animals
 * walk and run along natural, recognizable paths rather than remaining static.
 */
export const SANCTUARY_MOVEMENT_PATHS: readonly SanctuaryMovementPathSpec[] = [
  {
    id: 'south_herbivore_valley',
    name: 'South Primeval Herbivore Valley Trail',
    localWaypoints: [
      { lx: -46, lz: 156 },
      { lx: -18, lz: 132 },
      { lx: 22, lz: 126 },
      { lx: 42, lz: 152 },
      { lx: 0, lz: 162 },
    ],
  },
  {
    id: 'trex_canyon_paddock',
    name: 'T-Rex Canyon Paddock Patrol',
    localWaypoints: [
      { lx: 56, lz: 72 },
      { lx: 92, lz: 64 },
      { lx: 104, lz: 28 },
      { lx: 78, lz: 18 },
      { lx: 54, lz: 44 },
    ],
  },
  {
    id: 'emerald_riverbank_circuit',
    name: 'Emerald Riverbank Circuit',
    localWaypoints: [
      { lx: -56, lz: 102 },
      { lx: -108, lz: 84 },
      { lx: -114, lz: 42 },
      { lx: -72, lz: 38 },
      { lx: -48, lz: 72 },
    ],
  },
  {
    id: 'west_raptor_run',
    name: 'West Raptor Valley Run',
    localWaypoints: [
      { lx: -96, lz: 8 },
      { lx: -148, lz: -10 },
      { lx: -152, lz: -62 },
      { lx: -108, lz: -66 },
      { lx: -88, lz: -28 },
    ],
  },
  {
    id: 'north_falls_terrace',
    name: 'North Volcanic Falls Terrace',
    localWaypoints: [
      { lx: -74, lz: -116 },
      { lx: -42, lz: -162 },
      { lx: 12, lz: -158 },
      { lx: 22, lz: -112 },
      { lx: -28, lz: -104 },
    ],
  },
  {
    id: 'crystal_lake_shore_trail',
    name: 'Crystal Lake Shore Trail',
    localWaypoints: [
      { lx: 26, lz: -76 },
      { lx: 88, lz: -72 },
      { lx: 96, lz: -10 },
      { lx: 78, lz: 36 },
      { lx: 20, lz: 30 },
    ],
  },
  {
    id: 'east_sauropod_circuit',
    name: 'East Sauropod Plains Circuit',
    localWaypoints: [
      { lx: 102, lz: -54 },
      { lx: 158, lz: -36 },
      { lx: 162, lz: 28 },
      { lx: 118, lz: 52 },
      { lx: 96, lz: 6 },
    ],
  },
  {
    id: 'acacia_bamboo_ridge',
    name: 'Sunlit Acacia & Bamboo Trail',
    localWaypoints: [
      { lx: 72, lz: 76 },
      { lx: 128, lz: 88 },
      { lx: 106, lz: 134 },
      { lx: 58, lz: 128 },
      { lx: 46, lz: 96 },
    ],
  },
] as const;

const AGILE_RUNNER_SPECIES = new Set([
  'raptor',
  'gallimimus',
  'cheetah',
  'carno',
  'allosaurus',
  'dilo',
  'baryonyx',
  'tiger',
  'panther',
  'wolf',
  'ostrich',
  'kangaroo',
  'zebra',
  'deer',
  'fox',
  'babytrex',
  'indominus',
  'stygimoloch',
  'pachy',
]);

/**
 * Complete 75-species Dinosaur & Wildlife Sanctuary catalog (strictly ZERO snakes):
 * - 26 Land & Sky Dinosaurs
 * - 36 Land & Sky Wildlife
 * - 13 Ocean Wildlife & Prehistoric Water Dinosaurs
 */
export const DINO_SANCTUARY_SPECIES: readonly SanctuarySpeciesSpec[] = [
  // =========================================================================
  // 26 LAND & SKY DINOSAURS
  // =========================================================================
  {
    id: 'trex',
    speciesName: 'Tyrannosaurus Rex',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.2,
    scale: 1.55,
    primaryColor: 0x3b6e3c,
    secondaryColor: 0x6ea05a,
    accentColor: 0xf4c430,
    names: ['Rexy', 'Titan', 'Fang', 'Chomper'],
    fact: 'Had the strongest bite force of any land animal in Earth history.',
  },
  {
    id: 'brachio',
    speciesName: 'Brachiosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.4,
    scale: 1.85,
    primaryColor: 0x5c7c68,
    secondaryColor: 0x99b898,
    accentColor: 0x3f5e4d,
    names: ['Leafy', 'Atlas', 'Skyneck', 'Tallboy'],
    fact: 'Its longer front legs let it browse treetops more than 12 meters high.',
  },
  {
    id: 'tricera',
    speciesName: 'Triceratops',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.5,
    scale: 1.45,
    primaryColor: 0x7c5a43,
    secondaryColor: 0xa67c52,
    accentColor: 0xeae2cc,
    names: ['Trike', 'Cera', 'Horny', 'Shield'],
    fact: 'Its massive bony frill protected its neck and signaled dominance.',
  },
  {
    id: 'ptero',
    speciesName: 'Pteranodon',
    category: 'dino',
    diet: 'carnivore',
    domain: 'sky',
    speed: 12.5,
    scale: 1.35,
    primaryColor: 0xb85c38,
    secondaryColor: 0xe09f6d,
    accentColor: 0xf6d55c,
    names: ['Skye', 'Soar', 'Aero', 'Zephyr'],
    fact: 'Glided effortlessly on ocean thermal currents with a 6-meter wingspan.',
  },
  {
    id: 'stego',
    speciesName: 'Stegosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.9,
    scale: 1.4,
    primaryColor: 0x4f7d5b,
    secondaryColor: 0xd9822b,
    accentColor: 0xf2d096,
    names: ['Spike', 'Steggy', 'Plates', 'Thag'],
    fact: 'Used four tail spikes called a thagomizer to ward off giant predators.',
  },
  {
    id: 'spino',
    speciesName: 'Spinosaurus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.0,
    scale: 1.75,
    primaryColor: 0x3b6070,
    secondaryColor: 0xc95f3c,
    accentColor: 0xf2c14e,
    names: ['Sailback', 'Spino', 'Riverking', 'Fin'],
    fact: 'Its towering 2-meter dorsal sail helped regulate body temperature and impress rivals.',
  },
  {
    id: 'ankylo',
    speciesName: 'Ankylosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.4,
    scale: 1.35,
    primaryColor: 0x6b6054,
    secondaryColor: 0x998a78,
    accentColor: 0xd4c3a3,
    names: ['Tank', 'Bumpy', 'Clubtail', 'Armour'],
    fact: 'Covered in fused bone armor plates and armed with a heavy tail club.',
  },
  {
    id: 'raptor',
    speciesName: 'Velociraptor',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 8.8,
    scale: 1.1,
    primaryColor: 0x7c482b,
    secondaryColor: 0xc47d43,
    accentColor: 0xf5b700,
    names: ['Blue', 'Echo', 'Delta', 'Clever'],
    fact: 'Agile pack hunter armed with razor-sharp curved sickle claws on each foot.',
  },
  {
    id: 'para',
    speciesName: 'Parasaurolophus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.2,
    scale: 1.4,
    primaryColor: 0x4b7f6e,
    secondaryColor: 0x8cc2a8,
    accentColor: 0xe36b3c,
    names: ['Trumpet', 'Echohorn', 'Para', 'Melody'],
    fact: 'Its hollow backward crest resonated like a brass horn to call its herd.',
  },
  {
    id: 'carno',
    speciesName: 'Carnotaurus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.4,
    scale: 1.45,
    primaryColor: 0x8c302c,
    secondaryColor: 0xbf5a47,
    accentColor: 0x261c1a,
    names: ['Toro', 'Blaze', 'Bullhorn', 'Dash'],
    fact: 'Known as the meat-eating bull for the thick horns jutting above its eyes.',
  },
  {
    id: 'babytrex',
    speciesName: 'Baby T-Rex',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.8,
    scale: 0.78,
    primaryColor: 0x568d4a,
    secondaryColor: 0x95c76d,
    accentColor: 0xf7d046,
    names: ['Pebble', 'Pip', 'Tiny', 'Junior'],
    fact: 'Juvenile tyrannosaurs were sleek, speedy sprinters before growing massive jaws.',
  },
  {
    id: 'giga',
    speciesName: 'Giganotosaurus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.4,
    scale: 1.75,
    primaryColor: 0x45564d,
    secondaryColor: 0x73897a,
    accentColor: 0xd88c3a,
    names: ['Giga', 'Colossus', 'Goliath', 'Rumble'],
    fact: 'One of the largest meat-eating dinosaurs to ever walk South America.',
  },
  {
    id: 'dilo',
    speciesName: 'Dilophosaurus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.2,
    scale: 1.15,
    primaryColor: 0x3b7a57,
    secondaryColor: 0xd94e4e,
    accentColor: 0xf2c94c,
    names: ['Crest', 'Frill', 'Sizzle', 'Dilo'],
    fact: 'Sported twin curved head crests that made it instantly recognizable.',
  },
  {
    id: 'iguanodon',
    speciesName: 'Iguanodon',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.0,
    scale: 1.35,
    primaryColor: 0x627c44,
    secondaryColor: 0xa6ba7b,
    accentColor: 0xded3b4,
    names: ['Aladar', 'Thumb', 'Iggy', 'Fern'],
    fact: 'Could walk on two legs or four and had sharp thumb spikes for defense.',
  },
  {
    id: 'kingtrex',
    speciesName: 'Alpha King T-Rex',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.6,
    scale: 1.95,
    primaryColor: 0x2a3d2e,
    secondaryColor: 0xc9962b,
    accentColor: 0xffd166,
    names: ['Sovereign', 'Rex Prime', 'Emperor', 'Monarch'],
    fact: 'The crowned apex guardian of Dinosaur Island with golden scar ridges.',
  },
  {
    id: 'indominus',
    speciesName: 'Indominus Rex',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.4,
    scale: 1.85,
    primaryColor: 0xdcded8,
    secondaryColor: 0xa9b1ad,
    accentColor: 0xd64045,
    names: ['Ghost', 'Indy', 'Ivory', 'Phantom'],
    fact: 'A formidable ivory-scaled predator with jagged dorsal quills and crimson eyes.',
  },
  {
    id: 'allosaurus',
    speciesName: 'Allosaurus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.9,
    scale: 1.48,
    primaryColor: 0x4e6078,
    secondaryColor: 0x8da0b8,
    accentColor: 0xe67e22,
    names: ['Al', 'Big Al', 'Ridge', 'Hunter'],
    fact: 'The top Jurassic hunter, featuring distinctive hornlets just ahead of its eyes.',
  },
  {
    id: 'baryonyx',
    speciesName: 'Baryonyx',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.2,
    scale: 1.4,
    primaryColor: 0x41645e,
    secondaryColor: 0x7ea69c,
    accentColor: 0xe2c792,
    names: ['Claw', 'Fisher', 'Barry', 'Marsh'],
    fact: 'Used its long crocodile-like snout and 30 cm thumb claws to catch fish.',
  },
  {
    id: 'therizino',
    speciesName: 'Therizinosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.4,
    scale: 1.55,
    primaryColor: 0x5c4738,
    secondaryColor: 0xb38d65,
    accentColor: 0xf4ead5,
    names: ['Scythe', 'Tickles', 'Theri', 'Blades'],
    fact: 'Grew meter-long scythe claws to pull down leafy branches, despite eating plants.',
  },
  {
    id: 'pachy',
    speciesName: 'Pachycephalosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.8,
    scale: 1.15,
    primaryColor: 0x806a52,
    secondaryColor: 0xc9b597,
    accentColor: 0xe38b29,
    names: ['Dome', 'Bonk', 'Pachy', 'Rammer'],
    fact: 'Its solid skull dome was up to 25 centimeters thick for head-butting contests.',
  },
  {
    id: 'diplodocus',
    speciesName: 'Diplodocus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.6,
    scale: 1.8,
    primaryColor: 0x617056,
    secondaryColor: 0x9cab88,
    accentColor: 0x45523c,
    names: ['Dippy', 'Whip', 'Longtail', 'Sway'],
    fact: 'Its whip-like tail could crack louder than a thunderclap to scare predators.',
  },
  {
    id: 'dimetrodon',
    speciesName: 'Dimetrodon',
    category: 'dino',
    diet: 'carnivore',
    domain: 'land',
    speed: 4.1,
    scale: 1.15,
    primaryColor: 0x6f4e37,
    secondaryColor: 0xc96a2b,
    accentColor: 0xf4d35e,
    names: ['Sunny', 'Sailor', 'Dimmy', 'Solar'],
    fact: 'Lived millions of years before true dinosaurs and warmed up with its tall back sail.',
  },
  {
    id: 'stygimoloch',
    speciesName: 'Stygimoloch',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 6.4,
    scale: 1.1,
    primaryColor: 0x8b4c39,
    secondaryColor: 0xd4966e,
    accentColor: 0xf0e4ce,
    names: ['Stiggy', 'Crown', 'Horned', 'Bash'],
    fact: 'Wore a dramatic crown of backward-pointing spikes behind its domed skull.',
  },
  {
    id: 'gallimimus',
    speciesName: 'Gallimimus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 9.2,
    scale: 1.2,
    primaryColor: 0xb58d52,
    secondaryColor: 0xe0c088,
    accentColor: 0x6e4b26,
    names: ['Sprint', 'Galli', 'Fleet', 'Dart'],
    fact: 'One of the fastest dinosaurs ever, sprinting in flocks like giant ostriches.',
  },
  {
    id: 'corytho',
    speciesName: 'Corythosaurus',
    category: 'dino',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.0,
    scale: 1.38,
    primaryColor: 0x5c8566,
    secondaryColor: 0xb7d19b,
    accentColor: 0xd45d42,
    names: ['Helmet', 'Cory', 'Chime', 'Cresta'],
    fact: 'Named helmet lizard for the rounded musical crest atop its head.',
  },
  {
    id: 'quetzal',
    speciesName: 'Quetzalcoatlus',
    category: 'dino',
    diet: 'carnivore',
    domain: 'sky',
    speed: 13.5,
    scale: 1.65,
    primaryColor: 0x456978,
    secondaryColor: 0x99bcc9,
    accentColor: 0xe86f38,
    names: ['Quetzal', 'Cloudking', 'Strato', 'Gale'],
    fact: 'The largest flying creature in history, towering as tall as a giraffe on the ground.',
  },

  // =========================================================================
  // 36 LAND & SKY WILDLIFE (ZERO SNAKES!)
  // =========================================================================
  {
    id: 'lion',
    speciesName: 'African Lion',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.4,
    scale: 1.15,
    primaryColor: 0xd4a259,
    secondaryColor: 0x6e4219,
    accentColor: 0xf2d49b,
    names: ['Simba', 'Leo', 'Mufasa', 'Saffron'],
    fact: 'A lion roar can echo across the open savanna for up to 8 kilometers.',
  },
  {
    id: 'tiger',
    speciesName: 'Bengal Tiger',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 6.8,
    scale: 1.18,
    primaryColor: 0xe37d2b,
    secondaryColor: 0x1e1e1e,
    accentColor: 0xf7f2e8,
    names: ['Raja', 'Shere', 'Stripe', 'Amber'],
    fact: 'Every tiger has a one-of-a-kind stripe pattern, even on its skin beneath the fur.',
  },
  {
    id: 'panther',
    speciesName: 'Black Panther',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.4,
    scale: 1.1,
    primaryColor: 0x1b1e24,
    secondaryColor: 0x2f3542,
    accentColor: 0x76e068,
    names: ['Bagheera', 'Shadow', 'Onyx', 'Noir'],
    fact: 'Silent night stalkers whose dark coats still show faint rosettes in bright sunlight.',
  },
  {
    id: 'elephant',
    speciesName: 'Savanna Elephant',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.9,
    scale: 1.65,
    primaryColor: 0x7d8287,
    secondaryColor: 0x5d6266,
    accentColor: 0xf2ead7,
    names: ['Dumbo', 'Tusk', 'Babar', 'Jumbo'],
    fact: 'Its flexible trunk holds over 40,000 muscles and can pick up a single blade of grass.',
  },
  {
    id: 'deer',
    speciesName: 'Forest Stag',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 6.6,
    scale: 1.05,
    primaryColor: 0x9c6b43,
    secondaryColor: 0xe6d3bc,
    accentColor: 0xd9c29c,
    names: ['Bambi', 'Aspen', 'Rowan', 'Hart'],
    fact: 'Stags shed and regrow a brand-new crown of majestic antlers every single year.',
  },
  {
    id: 'eagle',
    speciesName: 'Golden Eagle',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'sky',
    speed: 13.0,
    scale: 1.05,
    primaryColor: 0x5c3c24,
    secondaryColor: 0xd4a44a,
    accentColor: 0xf5c542,
    names: ['Aquila', 'Talon', 'Crest', 'Solaris'],
    fact: 'Can spot movement from 3 kilometers away and dive at over 240 km/h.',
  },
  {
    id: 'giraffe',
    speciesName: 'Reticulated Giraffe',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.8,
    scale: 1.55,
    primaryColor: 0xe6b85c,
    secondaryColor: 0x8a4d24,
    accentColor: 0xf5e3be,
    names: ['Stretch', 'Melman', 'Canopy', 'Sunny'],
    fact: 'Has the exact same seven neck vertebrae as humans—just much, much longer!',
  },
  {
    id: 'zebra',
    speciesName: 'Plains Zebra',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 6.9,
    scale: 1.12,
    primaryColor: 0xf4f4f2,
    secondaryColor: 0x1c1d20,
    accentColor: 0x3b3d42,
    names: ['Marty', 'Ziggy', 'Dazzle', 'Stripes'],
    fact: 'When zebras run together, their stripes create a dazzling optical illusion.',
  },
  {
    id: 'panda',
    speciesName: 'Giant Panda',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 3.6,
    scale: 1.1,
    primaryColor: 0xf5f5f5,
    secondaryColor: 0x1a1a1c,
    accentColor: 0x4f9d58,
    names: ['Bao', 'Po', 'Bamboo', 'Mochi'],
    fact: 'Spends up to 12 hours a day happily munching crisp bamboo shoots.',
  },
  {
    id: 'bear',
    speciesName: 'Grizzly Bear',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 5.5,
    scale: 1.32,
    primaryColor: 0x6b472d,
    secondaryColor: 0x4a2f1c,
    accentColor: 0x997355,
    names: ['Koda', 'Baloo', 'Bruno', 'Timber'],
    fact: 'Despite weighing over 350 kg, grizzlies can sprint faster than an Olympic runner.',
  },
  {
    id: 'wolf',
    speciesName: 'Timber Wolf',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.2,
    scale: 1.0,
    primaryColor: 0x7a8086,
    secondaryColor: 0xcdd2d6,
    accentColor: 0xf0c851,
    names: ['Luna', 'Ash', 'Fenrir', 'Storm'],
    fact: 'Wolves sing together in harmonies that unite their pack across miles of forest.',
  },
  {
    id: 'hippo',
    speciesName: 'River Hippopotamus',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.3,
    scale: 1.38,
    primaryColor: 0x6c6573,
    secondaryColor: 0x948c9c,
    accentColor: 0xe3a8b2,
    names: ['Gloria', 'Bubbles', 'River', 'Motto'],
    fact: 'Produces its own natural pink sunscreen to stay cool in bright tropical sun.',
  },
  {
    id: 'rhino',
    speciesName: 'Black Rhinoceros',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.1,
    scale: 1.4,
    primaryColor: 0x6e7175,
    secondaryColor: 0x4f5256,
    accentColor: 0xded9cc,
    names: ['Rocco', 'Bramble', 'Horn', 'Granite'],
    fact: 'Its dramatic horn is made of tightly packed keratin, the same material as hair.',
  },
  {
    id: 'fox',
    speciesName: 'Red Fox',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 7.1,
    scale: 0.85,
    primaryColor: 0xd95f24,
    secondaryColor: 0xf7f2ea,
    accentColor: 0x26201d,
    names: ['Rusty', 'Todd', 'Amber', 'Vixen'],
    fact: 'Uses Earth magnetic field like a built-in compass when leaping through tall grass.',
  },
  {
    id: 'gorilla',
    speciesName: 'Silverback Gorilla',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.8,
    scale: 1.25,
    primaryColor: 0x2a2d33,
    secondaryColor: 0xaab2bd,
    accentColor: 0x4a4f57,
    names: ['Kongo', 'Silver', 'Bantu', 'Atlas'],
    fact: 'Gentle forest giants that build a fresh leafy bed in the jungle every night.',
  },
  {
    id: 'cheetah',
    speciesName: 'Savanna Cheetah',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 9.8,
    scale: 1.05,
    primaryColor: 0xe5b757,
    secondaryColor: 0x241e18,
    accentColor: 0xf7e3b2,
    names: ['Flash', 'Dash', 'Blitz', 'Speckle'],
    fact: 'The fastest land mammal on Earth, accelerating from 0 to 100 km/h in 3 seconds.',
  },
  {
    id: 'kangaroo',
    speciesName: 'Red Kangaroo',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 7.2,
    scale: 1.08,
    primaryColor: 0xc26c43,
    secondaryColor: 0xebccb4,
    accentColor: 0x7d3f22,
    names: ['Boomer', 'Joey', 'Hopper', 'Roo'],
    fact: 'Can bound over 8 meters in a single effortless hop using springy tendons.',
  },
  {
    id: 'koala',
    speciesName: 'Eucalyptus Koala',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 2.6,
    scale: 0.78,
    primaryColor: 0x8f9499,
    secondaryColor: 0xe3e6e8,
    accentColor: 0x2b2e33,
    names: ['Binky', 'Euca', 'Fuzzy', 'Nappy'],
    fact: 'Has fingerprints almost indistinguishable from human fingerprints.',
  },
  {
    id: 'polarbear',
    speciesName: 'Arctic Polar Bear',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 5.4,
    scale: 1.38,
    primaryColor: 0xf2f5f7,
    secondaryColor: 0xd5dee6,
    accentColor: 0x1e2226,
    names: ['Nanook', 'Frost', 'Glacier', 'Yuki'],
    fact: 'Its fur is actually translucent and hollow, trapping sunlight for warmth.',
  },
  {
    id: 'penguin',
    speciesName: 'Emperor Penguin',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 3.5,
    scale: 0.82,
    primaryColor: 0x1c222b,
    secondaryColor: 0xf5f7fa,
    accentColor: 0xf5a623,
    names: ['Pingu', 'Waddles', 'Tux', 'Mumble'],
    fact: 'Can dive more than 500 meters underwater while holding its breath for 20 minutes.',
  },
  {
    id: 'monkey',
    speciesName: 'Capuchin Monkey',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 6.4,
    scale: 0.82,
    primaryColor: 0x734a28,
    secondaryColor: 0xe6c8a3,
    accentColor: 0x3b2413,
    names: ['Mango', 'Zippy', 'Bongo', 'Kiki'],
    fact: 'Clever tool users with a prehensile tail that works like a fifth hand.',
  },
  {
    id: 'chimp',
    speciesName: 'Woodland Chimpanzee',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.8,
    scale: 0.98,
    primaryColor: 0x302a26,
    secondaryColor: 0xc29e7e,
    accentColor: 0x4d433c,
    names: ['Charlie', 'Juno', 'Kip', 'Bobo'],
    fact: 'Highly social thinkers that laugh, play games, and solve complex puzzles.',
  },
  {
    id: 'sheep',
    speciesName: 'Meadow Sheep',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.4,
    scale: 0.9,
    primaryColor: 0xf5f2eb,
    secondaryColor: 0x3a3632,
    accentColor: 0xd9d2c5,
    names: ['Cloud', 'Woolly', 'Fluffy', 'Clover'],
    fact: 'Can recognize and remember more than 50 different faces for years.',
  },
  {
    id: 'goat',
    speciesName: 'Mountain Goat',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.4,
    scale: 0.92,
    primaryColor: 0xe8e4dc,
    secondaryColor: 0x6e6257,
    accentColor: 0x36312d,
    names: ['Billy', 'Crag', 'Summit', 'Nibble'],
    fact: 'Rubber-like hoof pads let it balance calmly on sheer rocky cliffs.',
  },
  {
    id: 'camel',
    speciesName: 'Desert Camel',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.9,
    scale: 1.32,
    primaryColor: 0xc99f68,
    secondaryColor: 0xa67c46,
    accentColor: 0xe8cba0,
    names: ['Sahara', 'Dune', 'Humphrey', 'Caravan'],
    fact: 'Stores rich energy reserves in its humps and can close its nostrils during sandstorms.',
  },
  {
    id: 'llama',
    speciesName: 'Highland Llama',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.0,
    scale: 1.08,
    primaryColor: 0xdfd3c3,
    secondaryColor: 0xa88a68,
    accentColor: 0x5c4a38,
    names: ['Kuzco', 'Andes', 'Pacha', 'Breeze'],
    fact: 'Communicates with its herd through soft musical humming sounds.',
  },
  {
    id: 'alpaca',
    speciesName: 'Fleece Alpaca',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.8,
    scale: 0.98,
    primaryColor: 0xd4a982,
    secondaryColor: 0xf2e2d2,
    accentColor: 0x6e513a,
    names: ['Puff', 'Caramel', 'Toffee', 'Lulu'],
    fact: 'Its hypoallergenic fleece is warmer than sheep wool and silky light.',
  },
  {
    id: 'buffalo',
    speciesName: 'Cape Buffalo',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.0,
    scale: 1.32,
    primaryColor: 0x332f2e,
    secondaryColor: 0x524c4a,
    accentColor: 0xd4c7b4,
    names: ['Thunder', 'Bos', 'Rumble', 'Chief'],
    fact: 'Herd members look out for each other and even vote on which direction to travel.',
  },
  {
    id: 'bison',
    speciesName: 'Plains Bison',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 5.2,
    scale: 1.38,
    primaryColor: 0x543825,
    secondaryColor: 0x332014,
    accentColor: 0x221d1a,
    names: ['Tatanka', 'Prairie', 'Shaggy', 'Tundra'],
    fact: 'Its thick woolly coat insulates so well that snow rests on its back without melting.',
  },
  {
    id: 'squirrel',
    speciesName: 'Red Squirrel',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 6.4,
    scale: 0.65,
    primaryColor: 0xb85328,
    secondaryColor: 0xf2dfc8,
    accentColor: 0x6e2d13,
    names: ['Acorn', 'Nutkin', 'Pip', 'Scamper'],
    fact: 'Accidentally plants thousands of new trees each year from forgotten buried acorns.',
  },
  {
    id: 'hedgehog',
    speciesName: 'Woodland Hedgehog',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 3.6,
    scale: 0.62,
    primaryColor: 0x735b49,
    secondaryColor: 0xd9c6b0,
    accentColor: 0x362a21,
    names: ['Sonic', 'Prickles', 'Bramble', 'Pebble'],
    fact: 'Carries around 5,000 tiny hollow spines and curls into a cozy armor ball if startled.',
  },
  {
    id: 'raccoon',
    speciesName: 'Bandit Raccoon',
    category: 'wildlife',
    diet: 'carnivore',
    domain: 'land',
    speed: 5.5,
    scale: 0.78,
    primaryColor: 0x787c82,
    secondaryColor: 0x202226,
    accentColor: 0xdfe3e8,
    names: ['Rocket', 'Meeko', 'Bandit', 'Rascal'],
    fact: 'Has ultra-sensitive front paws that become even sharper at feeling objects when wet.',
  },
  {
    id: 'sloth',
    speciesName: 'Canopy Sloth',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 2.0,
    scale: 0.85,
    primaryColor: 0x8a7965,
    secondaryColor: 0xd6cbb8,
    accentColor: 0x5c4f41,
    names: ['Flash', 'Sid', 'Snooze', 'Mossy'],
    fact: 'Moves peacefully in slow motion and is actually a surprisingly strong swimmer!',
  },
  {
    id: 'peacock',
    speciesName: 'Indian Peacock',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.8,
    scale: 0.92,
    primaryColor: 0x165b8a,
    secondaryColor: 0x1d9c6c,
    accentColor: 0xf2c94c,
    names: ['Prism', 'Indigo', 'Plume', 'Jewel'],
    fact: 'Its shimmering tail fan has microscopic crystal structures that reflect rainbow light.',
  },
  {
    id: 'flamingo',
    speciesName: 'Coral Flamingo',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 4.5,
    scale: 0.96,
    primaryColor: 0xf47a96,
    secondaryColor: 0xffb3c4,
    accentColor: 0x242022,
    names: ['Coral', 'Rosie', 'Blush', 'Pinky'],
    fact: 'Gets its bright coral-pink feathers from natural pigments in its lagoon diet.',
  },
  {
    id: 'ostrich',
    speciesName: 'Giant Ostrich',
    category: 'wildlife',
    diet: 'herbivore',
    domain: 'land',
    speed: 8.4,
    scale: 1.22,
    primaryColor: 0x222428,
    secondaryColor: 0xf2ece1,
    accentColor: 0xd9a189,
    names: ['Strider', 'Dash', 'Plume', 'Turbo'],
    fact: 'The tallest and fastest bird on Earth, covering 5 meters in a single stride.',
  },

  // =========================================================================
  // 13 OCEAN WILDLIFE & WATER DINOSAURS (ZERO SNAKES!)
  // =========================================================================
  {
    id: 'whale',
    speciesName: 'Blue Whale',
    category: 'ocean',
    diet: 'herbivore',
    domain: 'ocean',
    speed: 5.4,
    scale: 2.25,
    primaryColor: 0x2b5d8a,
    secondaryColor: 0x8bb6d9,
    accentColor: 0xd8ecf7,
    names: ['Azure', 'Deepblue', 'Leviathan', 'Tide'],
    fact: 'The largest animal ever known to live on Earth, singing songs heard across oceans.',
  },
  {
    id: 'orca',
    speciesName: 'Killer Whale',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 7.4,
    scale: 1.65,
    primaryColor: 0x161a20,
    secondaryColor: 0xf5f8fa,
    accentColor: 0x465261,
    names: ['Willy', 'Orca', 'Tilikum', 'Wave'],
    fact: 'Intelligent ocean dolphins that live in close-knit family pods with unique dialects.',
  },
  {
    id: 'dolphin',
    speciesName: 'Bottlenose Dolphin',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 8.6,
    scale: 1.15,
    primaryColor: 0x628ea8,
    secondaryColor: 0xcfe4f0,
    accentColor: 0x3b6078,
    names: ['Flipper', 'Echo', 'Splash', 'Marina'],
    fact: 'Each dolphin invents its own signature whistle name to greet friends.',
  },
  {
    id: 'shark',
    speciesName: 'Great White Shark',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 8.0,
    scale: 1.5,
    primaryColor: 0x5c6d7a,
    secondaryColor: 0xe6edf2,
    accentColor: 0x2f3b45,
    names: ['Bruce', 'Jaws', 'Riptide', 'Finley'],
    fact: 'Detects faint electrical pulses in the sea with special sensory pores on its snout.',
  },
  {
    id: 'seaturtle',
    speciesName: 'Green Sea Turtle',
    category: 'ocean',
    diet: 'herbivore',
    domain: 'ocean',
    speed: 4.5,
    scale: 1.05,
    primaryColor: 0x3f7a56,
    secondaryColor: 0x9ac288,
    accentColor: 0xd4c28e,
    names: ['Crush', 'Squirt', 'Shelly', 'Drift'],
    fact: 'Navigates thousands of miles across open ocean back to the exact beach where it hatched.',
  },
  {
    id: 'mantaray',
    speciesName: 'Giant Manta Ray',
    category: 'ocean',
    diet: 'herbivore',
    domain: 'ocean',
    speed: 6.2,
    scale: 1.45,
    primaryColor: 0x273545,
    secondaryColor: 0xdfeaf2,
    accentColor: 0x4d7ea8,
    names: ['Glide', 'Manta', 'Ray', 'Velvet'],
    fact: 'Soars through blue water like an underwater bird with a 7-meter fin span.',
  },
  {
    id: 'mosasaurus',
    speciesName: 'Mosasaurus',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 7.8,
    scale: 2.05,
    primaryColor: 0x2e5b5c,
    secondaryColor: 0x7cb0a8,
    accentColor: 0xd9e8d8,
    names: ['Mosa', 'Abyss', 'Kraken', 'Tidal'],
    fact: 'Colossal Cretaceous sea ruler that powered through ancient oceans with four flippers.',
  },
  {
    id: 'plesiosaur',
    speciesName: 'Plesiosaur',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 6.2,
    scale: 1.65,
    primaryColor: 0x3b6e8c,
    secondaryColor: 0x8cc2d9,
    accentColor: 0x26485e,
    names: ['Nessie', 'Plesi', 'Lagoon', 'Ripple'],
    fact: 'Swam using four wing-like flippers to glide smoothly while its long neck darted for fish.',
  },
  {
    id: 'megalodon',
    speciesName: 'Megalodon',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 7.6,
    scale: 2.15,
    primaryColor: 0x44515c,
    secondaryColor: 0xcad6e0,
    accentColor: 0x222a30,
    names: ['Meg', 'Titanfin', 'Apex', 'Depths'],
    fact: 'Prehistoric ocean giant whose triangular teeth grew bigger than a human hand.',
  },
  {
    id: 'ichthyosaur',
    speciesName: 'Ichthyosaur',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 8.8,
    scale: 1.35,
    primaryColor: 0x3b768f,
    secondaryColor: 0xaed4e6,
    accentColor: 0xf2d06b,
    names: ['Ichthy', 'Torpedo', 'Dart', 'Shimmer'],
    fact: 'Had the largest eyes of any known vertebrate to hunt effortlessly in deep twilight seas.',
  },
  {
    id: 'clownfish',
    speciesName: 'Reef Clownfish',
    category: 'ocean',
    diet: 'herbivore',
    domain: 'ocean',
    speed: 5.0,
    scale: 0.72,
    primaryColor: 0xff6b26,
    secondaryColor: 0xffffff,
    accentColor: 0x1a1a1a,
    names: ['Nemo', 'Marlin', 'Coral', 'Pip'],
    fact: 'Lives happily among stinging sea anemones thanks to a protective shimmering coat.',
  },
  {
    id: 'bluetang',
    speciesName: 'Regal Blue Tang',
    category: 'ocean',
    diet: 'herbivore',
    domain: 'ocean',
    speed: 5.5,
    scale: 0.75,
    primaryColor: 0x1c64d9,
    secondaryColor: 0x161a24,
    accentColor: 0xf7d02c,
    names: ['Dory', 'Cobalt', 'Sunnyfin', 'Reef'],
    fact: 'Keeps coral reefs sparkling healthy by grazing on marine algae all day long.',
  },
  {
    id: 'otter',
    speciesName: 'Sea Otter',
    category: 'ocean',
    diet: 'carnivore',
    domain: 'ocean',
    speed: 5.4,
    scale: 0.85,
    primaryColor: 0x6b4b35,
    secondaryColor: 0xc9ae93,
    accentColor: 0x2e2118,
    names: ['Pebble', 'Pascal', 'Kelp', 'Splash'],
    fact: 'Holds paws with friends while floating on its back so they do not drift apart.',
  },
] as const;

export const DINO_SANCTUARY_SPECIES_MAP: ReadonlyMap<string, SanctuarySpeciesSpec> =
  new Map(DINO_SANCTUARY_SPECIES.map((s) => [s.id, s]));

export function getSanctuarySpeciesCounts(): {
  total: number;
  dino: number;
  wildlife: number;
  ocean: number;
} {
  let dino = 0;
  let wildlife = 0;
  let ocean = 0;
  for (const s of DINO_SANCTUARY_SPECIES) {
    if (s.category === 'dino') dino++;
    else if (s.category === 'wildlife') wildlife++;
    else ocean++;
  }
  return { total: DINO_SANCTUARY_SPECIES.length, dino, wildlife, ocean };
}

function deterministicHash(seed: number): number {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
}

/**
 * Checks whether a local (lx, lz) point on Dinosaur Island is clean walkable land
 * (outside Crystal Lake core and inside the island's perimeter ring).
 */
export function isSanctuaryLandPointClear(lx: number, lz: number): boolean {
  const distCenter = Math.hypot(lx, lz);
  if (distCenter > DINOSAUR_PERIMETER_WALL_RADIUS - 14) return false;
  // Avoid central T-Rex combat arena (radius ~26m around 0, 8)
  if (Math.hypot(lx, lz - 8) < 26) return false;
  // Avoid Crystal Lake basin
  const ldx = (lx - DINOSAUR_CRYSTAL_LAKE_CENTER.lx) / (DINOSAUR_CRYSTAL_LAKE_RX + 5);
  const ldz = (lz - DINOSAUR_CRYSTAL_LAKE_CENTER.lz) / (DINOSAUR_CRYSTAL_LAKE_RZ + 5);
  if (ldx * ldx + ldz * ldz < 1.0) return false;
  return true;
}

function clampLandPoint(wx: number, wz: number, seed: number): { x: number; z: number } {
  let lx = wx - DINOSAUR_ISLAND_CENTER.x;
  let lz = wz - DINOSAUR_ISLAND_CENTER.z;
  // Allow the lush South Grand Gate Promenade (|lx| <= 54, lz up to 225) so animals greet explorers immediately on arrival!
  const inSouthPromenade = Math.abs(lx) <= 54 && lz >= 170;
  const maxR = inSouthPromenade ? DINOSAUR_ISLAND_LAND_RADIUS - 8 : DINOSAUR_PERIMETER_WALL_RADIUS - 14;
  const r = Math.hypot(lx, lz);
  if (r > maxR && r > 0.001) {
    lx = (lx / r) * maxR;
    lz = (lz / r) * maxR;
  }
  // Push gently out of Crystal Lake if inside
  const ldx = lx - DINOSAUR_CRYSTAL_LAKE_CENTER.lx;
  const ldz = lz - DINOSAUR_CRYSTAL_LAKE_CENTER.lz;
  const rx = DINOSAUR_CRYSTAL_LAKE_RX + 6;
  const rz = DINOSAUR_CRYSTAL_LAKE_RZ + 6;
  const lakeNorm = (ldx * ldx) / (rx * rx) + (ldz * ldz) / (rz * rz);
  if (lakeNorm < 1.0) {
    const ang = Math.atan2(ldz, ldx) || seed * 2.1;
    lx = DINOSAUR_CRYSTAL_LAKE_CENTER.lx + Math.cos(ang) * (rx + 4);
    lz = DINOSAUR_CRYSTAL_LAKE_CENTER.lz + Math.sin(ang) * (rz + 4);
  }
  // Push gently out of center T-Rex arena if inside
  const adx = lx;
  const adz = lz - 8;
  const ad = Math.hypot(adx, adz);
  if (ad < 22) {
    const ang = ad > 0.01 ? Math.atan2(adz, adx) : seed * 1.7;
    lx = Math.cos(ang) * 26;
    lz = 8 + Math.sin(ang) * 26;
  }
  // Re-clamp outer radius
  const finalMaxR = Math.abs(lx) <= 54 && lz >= 170 ? DINOSAUR_ISLAND_LAND_RADIUS - 8 : DINOSAUR_PERIMETER_WALL_RADIUS - 14;
  const r2 = Math.hypot(lx, lz);
  if (r2 > finalMaxR && r2 > 0.001) {
    lx = (lx / r2) * finalMaxR;
    lz = (lz / r2) * finalMaxR;
  }
  return {
    x: DINOSAUR_ISLAND_CENTER.x + lx,
    z: DINOSAUR_ISLAND_CENTER.z + lz,
  };
}

const CRYSTAL_LAKE_OCEAN_SPECIES = new Set([
  'plesiosaur',
  'ichthyosaur',
  'mantaray',
  'clownfish',
  'bluetang',
  'otter',
]);

// Isla Nublar-inspired ecological zones:
// - ZERO animals crammed inside the South Gate doorway (lz > 170 stays open wild forest!)
// - Peaceful herbivore herds roam the sunlit South/SW/East valleys
// - Apex carnivores (T-Rex, Raptors, Spinosaurus, Big Cats) hold separate territories & paddocks
const WELCOME_SHOWCASE_SPOTS: Readonly<Record<string, { lx: number; lz: number }>> = {
  // South & Southwest Primeval Herbivore Forest Valleys (calm grazers emerging from mountain forest)
  brachio: { lx: -34, lz: 152 },
  tricera: { lx: 26, lz: 146 },
  giraffe: { lx: -56, lz: 132 },
  zebra: { lx: 40, lz: 132 },
  deer: { lx: -16, lz: 122 },
  elephant: { lx: -76, lz: 104 },
  stego: { lx: 116, lz: -18 },
  // Central-East T-Rex Canyon Paddock (separated behind high-voltage electric paddock fence!)
  trex: { lx: 66, lz: 54 },
  kingtrex: { lx: 90, lz: 40 },
  babytrex: { lx: 74, lz: 66 },
  // West Raptor Forest & Predator Ridge (separated western carnivore jungle)
  raptor: { lx: -126, lz: -28 },
  indominus: { lx: -138, lz: -66 },
  tiger: { lx: -116, lz: 18 },
  panther: { lx: -134, lz: 48 },
  // Crystal Lake & River Lagoon
  spino: { lx: 88, lz: -54 },
  flamingo: { lx: 78, lz: -14 },
  // North-West & North Highland Slopes (behind Visitor Rotunda)
  panda: { lx: -68, lz: -132 },
  polarbear: { lx: -112, lz: -116 },
  penguin: { lx: -42, lz: -152 },
  fox: { lx: -24, lz: -140 },
  // South-West Emerald Riverbank & Forest
  gorilla: { lx: -94, lz: 64 },
  peacock: { lx: -42, lz: 92 },
  // South-East & East Savanna Foothills
  lion: { lx: 118, lz: 84 },
  kangaroo: { lx: 132, lz: 32 },
};

const HEAVY_STRIDE_SPECIES = new Set([
  'brachio',
  'diplodocus',
  'tricera',
  'stego',
  'anky',
  'elephant',
  'rhino',
  'hippo',
  'trex',
  'kingtrex',
  'spino',
  'indominus',
  'therizino',
]);

const HERBIVORE_CLEARING_INDICES = [0, 1, 3, 5, 7] as const;
const CARNIVORE_CLEARING_INDICES = [2, 4, 6] as const;

function buildLocalLoopTrajectory(
  centerX: number,
  centerZ: number,
  spec: SanctuarySpeciesSpec,
  seed: number,
  nearPlayer: boolean
): { pathId: string; waypoints: SanctuaryPathPoint[] } {
  const isRunner = AGILE_RUNNER_SPECIES.has(spec.id);
  const count = isRunner ? 6 : 5;
  const baseRadius = nearPlayer
    ? isRunner
      ? 18
      : 13
    : isRunner
    ? 28
    : 20;
  const h1 = deterministicHash(seed * 5.13 + 1.7);
  const h2 = deterministicHash(seed * 9.31 + 4.1);
  const rotOffset = h1 * Math.PI * 2;
  const elongation = 0.72 + h2 * 0.56;
  const waypoints: SanctuaryPathPoint[] = [];

  for (let i = 0; i < count; i++) {
    const t = (i / count) * Math.PI * 2 + rotOffset;
    const radialJitter = 0.8 + deterministicHash(seed * 11.7 + i * 3.1) * 0.42;
    const rx = baseRadius * radialJitter;
    const rz = baseRadius * elongation * radialJitter;
    const wx = centerX + Math.cos(t) * rx;
    const wz = centerZ + Math.sin(t) * rz;
    waypoints.push(clampLandPoint(wx, wz, seed + i * 17));
  }

  return {
    pathId: nearPlayer ? 'local_patrol_loop' : 'clearing_circuit',
    waypoints,
  };
}

function buildDefinedLandTrajectory(
  pos: { x: number; z: number },
  spec: SanctuarySpeciesSpec,
  numericId: number,
  indexHint: number,
  nearPlayer: boolean
): { pathId: string; waypoints: SanctuaryPathPoint[]; startIndex: number } {
  if (nearPlayer) {
    const local = buildLocalLoopTrajectory(pos.x, pos.z, spec, numericId, true);
    return { pathId: local.pathId, waypoints: local.waypoints, startIndex: 0 };
  }

  // Assign every showcase & clearing creature either its nearest curated scenic island trail
  // (slightly offset per creature so herds fan out organically) or a localized clearing patrol loop!
  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;
  let bestPath = SANCTUARY_MOVEMENT_PATHS[indexHint % SANCTUARY_MOVEMENT_PATHS.length];
  let bestDist = Infinity;
  let bestWpIdx = 0;

  for (const path of SANCTUARY_MOVEMENT_PATHS) {
    for (let wi = 0; wi < path.localWaypoints.length; wi++) {
      const wp = path.localWaypoints[wi];
      const d = Math.hypot(ix + wp.lx - pos.x, iz + wp.lz - pos.z);
      if (d < bestDist) {
        bestDist = d;
        bestPath = path;
        bestWpIdx = wi;
      }
    }
  }

  // If creature is close to a curated scenic path, follow that defined trajectory with slight personal lane offset
  if (bestDist < 54) {
    const laneAngle = deterministicHash(numericId * 4.71) * Math.PI * 2;
    const laneOffset = 3.0 + deterministicHash(numericId * 8.19) * 5.5;
    const ox = Math.cos(laneAngle) * laneOffset;
    const oz = Math.sin(laneAngle) * laneOffset;
    const waypoints = bestPath.localWaypoints.map((wp, wi) =>
      clampLandPoint(ix + wp.lx + ox, iz + wp.lz + oz, numericId + wi * 13)
    );
    const nextIdx = (bestWpIdx + 1) % waypoints.length;
    return { pathId: bestPath.id, waypoints, startIndex: nextIdx };
  }

  const local = buildLocalLoopTrajectory(pos.x, pos.z, spec, numericId, false);
  return { pathId: local.pathId, waypoints: local.waypoints, startIndex: 0 };
}

function buildCreatureInstance(
  spec: SanctuarySpeciesSpec,
  numericId: number,
  indexHint: number,
  nearX?: number,
  nearZ?: number
): SanctuaryCreatureInstance {
  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;
  const h1 = deterministicHash(numericId * 3.17 + indexHint);
  const h2 = deterministicHash(numericId * 7.43 + indexHint * 1.9);
  const name = spec.names[numericId % spec.names.length] ?? spec.speciesName;
  const pathDirection: 1 | -1 = numericId % 2 === 0 ? 1 : -1;

  if (spec.domain === 'sky') {
    const angle = indexHint * 2.09 + 0.4;
    const radius = nearX !== undefined ? 28 + h2 * 18 : 38 + (indexHint % 3) * 14;
    const altitude = 15 + (indexHint % 3) * 4.2 + h1 * 2.5;
    // Center sky orbits over the South Grand Avenue & central sanctuary so Pterosaurs & Eagles are always visible overhead!
    const centerX = nearX ?? ix + (indexHint - 1) * 18;
    const centerZ = nearZ ?? iz + 155 - indexHint * 35;
    const x = centerX + Math.cos(angle) * radius;
    const z = centerZ + Math.sin(angle) * radius;
    const skyWaypoints: SanctuaryPathPoint[] = Array.from({ length: 6 }, (_, i) => {
      const a = angle + (i / 6) * Math.PI * 2;
      return { x: centerX + Math.cos(a) * radius, z: centerZ + Math.sin(a) * radius };
    });
    return {
      id: `sanc_${numericId}`,
      speciesId: spec.id,
      name,
      category: spec.category,
      diet: spec.diet,
      domain: 'sky',
      x,
      y: altitude,
      z,
      heading: angle + Math.PI * 0.5,
      targetX: skyWaypoints[1].x,
      targetZ: skyWaypoints[1].z,
      pathId: 'sky_thermal_loop',
      pathWaypoints: skyWaypoints,
      waypointIndex: 1,
      pathDirection,
      gait: 'soar',
      gaitSpeedMultiplier: 1.0,
      orbitCenterX: centerX,
      orbitCenterZ: centerZ,
      orbitRadius: radius,
      orbitAngle: angle,
      orbitAltitude: altitude,
      swimDepth: 0,
      speed: spec.speed,
      scale: spec.scale,
      phase: h1 * Math.PI * 2,
      stateTimer: 4 + h2 * 6,
      mood: 'Soaring High',
      happyBounce: nearX !== undefined ? 0.85 : 0,
      roarTimer: 0,
      eatingFoodId: null,
      moving: true,
    };
  }

  if (spec.domain === 'ocean') {
    const lakeCenterX = ix + DINOSAUR_CRYSTAL_LAKE_CENTER.lx;
    const lakeCenterZ = iz + DINOSAUR_CRYSTAL_LAKE_CENTER.lz;
    // South Marina Cove is right beside Explorer Spawn (560, 424) & Marina Pier (537, 440) -> immediately visible on arrival!
    const southCoveCenterX = ix - 6;
    const southCoveCenterZ = iz + 266;

    const nearLake =
      nearX !== undefined &&
      nearZ !== undefined &&
      Math.hypot(nearX - lakeCenterX, nearZ - lakeCenterZ) < 110;
    const inCrystalLake =
      nearX !== undefined
        ? nearLake || (CRYSTAL_LAKE_OCEAN_SPECIES.has(spec.id) && (nearZ ?? iz) < iz + 165)
        : CRYSTAL_LAKE_OCEAN_SPECIES.has(spec.id);

    const orbitCenterX = inCrystalLake ? lakeCenterX : southCoveCenterX;
    const orbitCenterZ = inCrystalLake ? lakeCenterZ : southCoveCenterZ;
    const orbitRadius = inCrystalLake
      ? 9 + (indexHint % 4) * 3.8 + h1 * 3.5
      : 14 + (indexHint % 5) * 4.2 + h1 * 4.5;
    const angle = indexHint * 0.92 + h2 * 1.4;
    const swimSurfaceLift = spec.scale > 1.7 ? 0.45 : 0.32;

    const x = orbitCenterX + Math.cos(angle) * orbitRadius;
    const z = orbitCenterZ + Math.sin(angle) * orbitRadius;
    const waterWaypoints: SanctuaryPathPoint[] = Array.from({ length: 6 }, (_, i) => {
      const a = angle + (i / 6) * Math.PI * 2;
      return { x: orbitCenterX + Math.cos(a) * orbitRadius, z: orbitCenterZ + Math.sin(a) * orbitRadius };
    });
    return {
      id: `sanc_${numericId}`,
      speciesId: spec.id,
      name,
      category: spec.category,
      diet: spec.diet,
      domain: 'ocean',
      x,
      y: swimSurfaceLift,
      z,
      heading: angle + Math.PI * 0.5,
      targetX: waterWaypoints[1].x,
      targetZ: waterWaypoints[1].z,
      pathId: inCrystalLake ? 'crystal_lake_swim_loop' : 'south_cove_swim_loop',
      pathWaypoints: waterWaypoints,
      waypointIndex: 1,
      pathDirection,
      gait: 'swim',
      gaitSpeedMultiplier: 1.0,
      orbitCenterX,
      orbitCenterZ,
      orbitRadius,
      orbitAngle: angle,
      orbitAltitude: 0,
      swimDepth: swimSurfaceLift,
      speed: spec.speed,
      scale: spec.scale,
      phase: h1 * Math.PI * 2,
      stateTimer: 5 + h2 * 6,
      mood: 'Swimming',
      happyBounce: nearX !== undefined ? 0.85 : 0,
      roarTimer: 0,
      eatingFoodId: null,
      moving: true,
    };
  }

  // Land creature:
  // 1) If explicitly spawned near the explorer or a wave clearing, place right there on a live patrol loop!
  // 2) On initial island population, place showcase species along the South Promenade & Grand Avenue,
  //    and distribute all remaining species across ALL 8 clearings on defined multi-waypoint walk/run trajectories!
  let rawX: number;
  let rawZ: number;
  if (nearX !== undefined && nearZ !== undefined) {
    const offsetAng = h1 * Math.PI * 2;
    const offsetDist = 4.5 + h2 * 5.0;
    rawX = nearX + Math.cos(offsetAng) * offsetDist;
    rawZ = nearZ + Math.sin(offsetAng) * offsetDist;
  } else {
    const showcase = WELCOME_SHOWCASE_SPOTS[spec.id];
    if (showcase) {
      rawX = ix + showcase.lx;
      rawZ = iz + showcase.lz;
    } else {
      const clearingPool =
        spec.diet === 'carnivore' ? CARNIVORE_CLEARING_INDICES : HERBIVORE_CLEARING_INDICES;
      const clearing =
        DINOSAUR_ISLAND_CLEARINGS[clearingPool[indexHint % clearingPool.length]] ??
        DINOSAUR_ISLAND_CLEARINGS[indexHint % DINOSAUR_ISLAND_CLEARINGS.length];
      const ang = indexHint * 2.3999632 + h1 * 1.1;
      const dist = 8 + h2 * Math.min(34, clearing.radius * 0.72);
      rawX = ix + clearing.localX + Math.cos(ang) * dist;
      rawZ = iz + clearing.localZ + Math.sin(ang) * dist;
    }
  }
  const pos = clampLandPoint(rawX, rawZ, numericId);
  const trajectory = buildDefinedLandTrajectory(
    pos,
    spec,
    numericId,
    indexHint,
    nearX !== undefined
  );
  const firstTarget = trajectory.waypoints[trajectory.startIndex] ?? pos;
  const isHeavy = HEAVY_STRIDE_SPECIES.has(spec.id);
  const isAgile = AGILE_RUNNER_SPECIES.has(spec.id);
  const startsRunning = isAgile && !isHeavy && h2 > 0.25;
  const gait: SanctuaryGait = startsRunning ? 'run' : 'walk';
  const gaitSpeedMultiplier = startsRunning ? 1.12 : isHeavy ? 0.46 : isAgile ? 0.76 : 0.62;

  return {
    id: `sanc_${numericId}`,
    speciesId: spec.id,
    name,
    category: spec.category,
    diet: spec.diet,
    domain: 'land',
    x: pos.x,
    y: 0,
    z: pos.z,
    heading: Math.atan2(firstTarget.x - pos.x, firstTarget.z - pos.z),
    targetX: firstTarget.x,
    targetZ: firstTarget.z,
    pathId: trajectory.pathId,
    pathWaypoints: trajectory.waypoints,
    waypointIndex: trajectory.startIndex,
    pathDirection,
    gait,
    gaitSpeedMultiplier,
    orbitCenterX: ix,
    orbitCenterZ: iz,
    orbitRadius: 0,
    orbitAngle: 0,
    orbitAltitude: 0,
    swimDepth: 0,
    speed: spec.speed,
    scale: spec.scale,
    phase: h1 * Math.PI * 2,
    stateTimer: 4.5 + h2 * 5.0,
    mood: startsRunning ? 'Running Trail' : 'Walking Path',
    happyBounce: nearX !== undefined ? 0.85 : 0,
    roarTimer: 0,
    eatingFoodId: null,
    moving: true,
    behaviorState: spec.diet === 'carnivore' ? 'patrolling' : 'grazing',
    headYaw: 0,
    neckPitch: 0,
    crouchFactor: 0,
    tailWhip: 0,
  };
}

export interface UniformWildlifeSpawnOptions {
  /** Minimum natural distance (in meters) between any two land animals (default 24m). */
  minDistanceM?: number;
  /** Number of iterative repulsion/relaxation passes (default 18). */
  iterations?: number;
  /** Outer island land radius margin inside perimeter fence. */
  maxRadiusM?: number;
}

/**
 * Re-calculates the spawn positions of wildlife & dinosaur species across Dinosaur Island
 * using deterministic iterative minimum-distance relaxation (Lloyd/Poisson repulsion) so
 * every land animal maintains a uniform, natural-looking distance from its neighbors rather
 * than clustering in groups — while respecting Crystal Lake, rivers, gate approaches, and
 * ecological predator/herbivore habitats.
 */
export function recalculateUniformWildlifeSpawns(
  creatures: readonly SanctuaryCreatureInstance[],
  options: UniformWildlifeSpawnOptions = {}
): SanctuaryCreatureInstance[] {
  const minDistanceM = Math.max(12, options.minDistanceM ?? 24.0);
  const iterations = Math.max(4, Math.min(40, Math.round(options.iterations ?? 18)));
  const maxRadiusM = options.maxRadiusM ?? DINOSAUR_PERIMETER_WALL_RADIUS - 18;
  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;

  // Clone array so input stays immutable
  const result: SanctuaryCreatureInstance[] = creatures.map((c) => ({ ...c }));
  const landIndices: number[] = [];
  for (let i = 0; i < result.length; i++) {
    if (result[i].domain === 'land') {
      landIndices.push(i);
    }
  }
  if (landIndices.length <= 1) return result;

  // Keep positions clean: outside Crystal Lake, outside central arena, outside West/South gate mouths, inside perimeter
  const projectValidLand = (wx: number, wz: number, seedIdx: number): { x: number; z: number } => {
    let lx = wx - ix;
    let lz = wz - iz;

    // Avoid crowding right inside the South Grand Gate mouth (|lx| < 22, lz > 164)
    if (Math.abs(lx) < 22 && lz > 164) {
      lx = lx >= 0 ? 28 : -28;
    }
    // Avoid crowding right inside the West Front Promenade & Railway Gate mouth (lx < -150, lz in [-85, -18])
    if (lx < -150 && lz > -85 && lz < -18) {
      lz = lz < -50 ? -92 : -12;
    }

    // Push outside Crystal Lake basin
    const ldx = lx - DINOSAUR_CRYSTAL_LAKE_CENTER.lx;
    const ldz = lz - DINOSAUR_CRYSTAL_LAKE_CENTER.lz;
    const rx = DINOSAUR_CRYSTAL_LAKE_RX + 8;
    const rz = DINOSAUR_CRYSTAL_LAKE_RZ + 8;
    if ((ldx * ldx) / (rx * rx) + (ldz * ldz) / (rz * rz) < 1.0) {
      const ang = Math.atan2(ldz, ldx) || seedIdx * 1.93;
      lx = DINOSAUR_CRYSTAL_LAKE_CENTER.lx + Math.cos(ang) * (rx + 4);
      lz = DINOSAUR_CRYSTAL_LAKE_CENTER.lz + Math.sin(ang) * (rz + 4);
    }

    // Push outside central 26m arena core so isSanctuaryLandPointClear is strictly satisfied
    const adx = lx;
    const adz = lz - 8;
    const ad = Math.hypot(adx, adz);
    if (ad < 27) {
      const ang = ad > 0.05 ? Math.atan2(adz, adx) : seedIdx * 2.3999632;
      lx = Math.cos(ang) * 28.5;
      lz = 8 + Math.sin(ang) * 28.5;
    }

    // Clamp cleanly inside island perimeter ring
    const r = Math.hypot(lx, lz);
    if (r > maxRadiusM && r > 0.001) {
      lx = (lx / r) * maxRadiusM;
      lz = (lz / r) * maxRadiusM;
    }

    return { x: ix + lx, z: iz + lz };
  };

  // Ecological paddock/habitat anchors so signature species stay in their themed enclosures/territories
  // while STILL maintaining uniform spacing across every quadrant of the island
  const habitatAnchor = (speciesId: string, a: number): { x: number; z: number; weight: number } => {
    if (speciesId === 'raptor' || speciesId === 'dilopho' || speciesId === 'panther') {
      const ang = (a * 1.9) % (Math.PI * 2);
      return { x: ix - 124 + Math.cos(ang) * 16, z: iz - 26 + Math.sin(ang) * 16, weight: 0.24 };
    }
    if (speciesId === 'trex' || speciesId === 'indominus' || speciesId === 'giga') {
      const ang = (a * 2.1) % (Math.PI * 2);
      return { x: ix + 68 + Math.cos(ang) * 18, z: iz + 52 + Math.sin(ang) * 18, weight: 0.24 };
    }
    if (speciesId === 'brachio' || speciesId === 'triceratops' || speciesId === 'para') {
      const ang = (a * 1.7) % (Math.PI * 2);
      return { x: ix - 48 + Math.cos(ang) * 24, z: iz + 118 + Math.sin(ang) * 20, weight: 0.22 };
    }
    if (speciesId === 'spino' || speciesId === 'baryonyx' || speciesId === 'croc') {
      const ang = (a * 2.3) % (Math.PI * 2);
      return { x: ix + 88 + Math.cos(ang) * 18, z: iz - 64 + Math.sin(ang) * 18, weight: 0.22 };
    }
    if (speciesId === 'allo' || speciesId === 'carno' || speciesId === 'lion' || speciesId === 'tiger') {
      const ang = (a * 2.0) % (Math.PI * 2);
      return { x: ix - 14 + Math.cos(ang) * 22, z: iz - 108 + Math.sin(ang) * 20, weight: 0.18 };
    }
    // General wildlife: even Fibonacci-disk coverage so every quadrant and valley feels naturally populated
    const targetAngle = a * 2.399963229728653;
    const targetRadius = 38 + Math.sqrt((a + 0.5) / landIndices.length) * (maxRadiusM - 44);
    return {
      x: ix + Math.cos(targetAngle) * targetRadius,
      z: iz + Math.sin(targetAngle) * targetRadius,
      weight: 0.08,
    };
  };

  // Seed initial jittered golden-angle ring separation for any tightly overlapped pairs
  const xs = landIndices.map((idx) => result[idx].x);
  const zs = landIndices.map((idx) => result[idx].z);
  const dispX = new Float64Array(landIndices.length);
  const dispZ = new Float64Array(landIndices.length);

  for (let iter = 0; iter < iterations; iter++) {
    dispX.fill(0);
    dispZ.fill(0);
    // Smooth cooling schedule for stable convergence without boundary bounce
    const stepScale = 0.65 - (iter / iterations) * 0.22;

    for (let a = 0; a < landIndices.length; a++) {
      for (let b = a + 1; b < landIndices.length; b++) {
        let dx = xs[a] - xs[b];
        let dz = zs[a] - zs[b];
        let dist = Math.hypot(dx, dz);
        if (dist < minDistanceM) {
          if (dist < 0.001) {
            const ang = (a * 2.3999632 + b * 1.17) % (Math.PI * 2);
            dx = Math.cos(ang);
            dz = Math.sin(ang);
            dist = 1.0;
          }
          const overlap = (minDistanceM - dist) * 0.55 * stepScale;
          const nx = dx / dist;
          const nz = dz / dist;
          dispX[a] += nx * overlap;
          dispZ[a] += nz * overlap;
          dispX[b] -= nx * overlap;
          dispZ[b] -= nz * overlap;
        }
      }
    }

    // Apply repulsion plus ecological habitat / Fibonacci-disk uniformity pull
    for (let a = 0; a < landIndices.length; a++) {
      const anchor = habitatAnchor(result[landIndices[a]].speciesId, a);
      const pull = iter < 6 ? anchor.weight : anchor.weight * 0.55;
      const nx = xs[a] + dispX[a] + (anchor.x - xs[a]) * pull;
      const nz = zs[a] + dispZ[a] + (anchor.z - zs[a]) * pull;
      const clamped = projectValidLand(nx, nz, a + 1);
      xs[a] = clamped.x;
      zs[a] = clamped.z;
    }
  }

  // Final pure-repulsion polish pass (no anchor pull) so animals near lake/perimeter edges never stack
  const polishMin = Math.max(12, minDistanceM * 0.78);
  for (let pass = 0; pass < 6; pass++) {
    dispX.fill(0);
    dispZ.fill(0);
    let hadClosePair = false;
    for (let a = 0; a < landIndices.length; a++) {
      for (let b = a + 1; b < landIndices.length; b++) {
        let dx = xs[a] - xs[b];
        let dz = zs[a] - zs[b];
        let dist = Math.hypot(dx, dz);
        if (dist < polishMin) {
          hadClosePair = true;
          if (dist < 0.05) {
            const ang = (a * 2.3999632 + b * 1.17 + pass * 0.7) % (Math.PI * 2);
            dx = Math.cos(ang);
            dz = Math.sin(ang);
            dist = 1.0;
          }
          const push = (polishMin - dist) * 0.56;
          const nx = dx / dist;
          const nz = dz / dist;
          dispX[a] += nx * push;
          dispZ[a] += nz * push;
          dispX[b] -= nx * push;
          dispZ[b] -= nz * push;
        }
      }
    }
    if (!hadClosePair) break;
    for (let a = 0; a < landIndices.length; a++) {
      if (dispX[a] === 0 && dispZ[a] === 0) continue;
      const clamped = projectValidLand(xs[a] + dispX[a], zs[a] + dispZ[a], a + 31 + pass);
      xs[a] = clamped.x;
      zs[a] = clamped.z;
    }
  }

  // Write recalculated uniform positions & refresh local roaming waypoints around each new spawn!
  for (let a = 0; a < landIndices.length; a++) {
    const idx = landIndices[a];
    const c = result[idx];
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(c.speciesId);
    const nx = xs[a];
    const nz = zs[a];
    const loopR = spec && HEAVY_STRIDE_SPECIES.has(spec.id) ? 14 : 18;
    const waypoints: SanctuaryPathPoint[] = [];
    for (let k = 0; k < 5; k++) {
      const ang = (k / 5) * Math.PI * 2 + (a % 7) * 0.45;
      const wp = projectValidLand(
        nx + Math.cos(ang) * loopR,
        nz + Math.sin(ang) * loopR,
        a * 7 + k
      );
      waypoints.push(wp);
    }
    const target = waypoints[0] ?? { x: nx, z: nz };
    result[idx] = {
      ...c,
      x: nx,
      z: nz,
      targetX: target.x,
      targetZ: target.z,
      pathWaypoints: waypoints,
      waypointIndex: 0,
      heading: Math.atan2(target.x - nx, target.z - nz),
    };
  }

  return result;
}

/**
 * Re-spaces all currently active land wildlife & dinosaurs uniformly across Dinosaur Island.
 */
export function rebalanceSanctuaryWildlifeSpacing(
  state: DinoSanctuaryState,
  options: UniformWildlifeSpawnOptions = {}
): DinoSanctuaryState {
  const spaced = recalculateUniformWildlifeSpawns(state.creatures, options);
  return {
    ...state,
    creatures: spaced,
    lastMessage: `Re-spaced ${spaced.length} wildlife & dinosaurs uniformly across every zone of Dinosaur Island!`,
  };
}

/**
 * Populates Dinosaur Island with STRICTLY Dinosaurs & Prehistoric Marine Reptiles
 * (ALL 26 Dinosaur species + 5 Prehistoric Ocean species, ZERO modern wildlife & ZERO snakes!),
 * including extra grazing herd pairs & patrolling dinosaurs uniformly spaced across every zone.
 */
export function createInitialDinoSanctuaryState(): DinoSanctuaryState {
  const rawCreatures: SanctuaryCreatureInstance[] = [];
  let nextId = 1;
  let landIndex = 0;
  let skyIndex = 0;
  let oceanIndex = 0;

  const allowedSpecs = DINO_SANCTUARY_SPECIES.filter((s) => isDinosaurIslandAllowedSpecies(s));
  for (const spec of allowedSpecs) {
    const idx =
      spec.domain === 'land'
        ? landIndex++
        : spec.domain === 'sky'
        ? skyIndex++
        : oceanIndex++;
    rawCreatures.push(buildCreatureInstance(spec, nextId++, idx));
  }

  // Add natural prehistoric herd companions for iconic land dinosaurs so all 8 clearings & 5 cages thrive!
  const herdCompanionIds = [
    'tricera',
    'brachio',
    'stego',
    'para',
    'gallimimus',
    'ankylo',
    'iguanodon',
    'diplodocus',
    'corytho',
    'pachy',
    'raptor',
    'allosaurus',
    'carno',
    'spino',
    'dilo',
  ];
  for (const sid of herdCompanionIds) {
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(sid);
    if (!spec || !isDinosaurIslandAllowedSpecies(spec)) continue;
    rawCreatures.push(buildCreatureInstance(spec, nextId++, landIndex++));
  }

  const creatures = recalculateUniformWildlifeSpawns(rawCreatures, {
    minDistanceM: 24.0,
    iterations: 20,
  });

  // Guarantee EVERY ONE of the 8 DINOSAUR_ISLAND_CLEARINGS starts populated with pure prehistoric dinosaurs
  const coverage = getClearingDensityReport(creatures);
  const clearingDinoPool = ['tricera', 'brachio', 'stego', 'para', 'raptor', 'allosaurus', 'ankylo', 'iguanodon'];
  let fillIdx = 0;
  for (const entry of coverage.perClearing) {
    if (entry.count === 0) {
      const sid = clearingDinoPool[fillIdx % clearingDinoPool.length];
      fillIdx++;
      const spec = DINO_SANCTUARY_SPECIES_MAP.get(sid);
      if (spec && isDinosaurIslandAllowedSpecies(spec)) {
        creatures.push(
          buildCreatureInstance(spec, nextId++, landIndex++, entry.worldX, entry.worldZ)
        );
      }
    }
  }

  return {
    creatures,
    foods: [],
    bursts: [],
    selectedCreatureId: null,
    nextId,
    totalFed: 0,
    totalPetted: 0,
    lastMessage: null,
    wave: {
      enabled: true,
      waveNumber: 1,
      nextWaveInSec: 12,
      lastWaveClearingName: 'South Fern Glade',
      lastWavePredators: 0,
      lastWaveHerbivores: 0,
      totalWaveSpawns: 0,
      waveJustTriggered: false,
      seed: 20261128,
    },
  };
}

export function findSanctuaryCreatureBySpecies(
  state: DinoSanctuaryState,
  speciesId: string
): SanctuaryCreatureInstance | null {
  return state.creatures.find((c) => c.speciesId === speciesId) ?? null;
}

export function resetDinoSanctuary(): DinoSanctuaryState {
  const fresh = createInitialDinoSanctuaryState();
  fresh.lastMessage = 'Dinosaur Island restored with pure prehistoric dinosaurs walking & migrating naturally!';
  return fresh;
}

/**
 * Instantly refreshes and repopulates Dinosaur Island with strictly prehistoric dinosaurs
 * (zero modern wildlife) along active movement trajectories & clearings.
 */
export function refreshSanctuaryPopulation(
  state: DinoSanctuaryState,
  explorerX?: number,
  explorerZ?: number
): DinoSanctuaryState {
  // Strip any stray non-dinosaur entries and ensure every allowed prehistoric species exists
  let nextCreatures = state.creatures.filter((c) => {
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(c.speciesId);
    return spec ? isDinosaurIslandAllowedSpecies(spec) : false;
  });
  const existingSpecies = new Set(nextCreatures.map((c) => c.speciesId));
  let nextId = state.nextId;
  const newBursts: SanctuaryBurstEvent[] = [];

  // 1. Restore any missing prehistoric dinosaur species onto defined trajectories
  let restoreIdx = 0;
  for (const spec of DINO_SANCTUARY_SPECIES) {
    if (!isDinosaurIslandAllowedSpecies(spec)) continue;
    if (!existingSpecies.has(spec.id)) {
      const created = buildCreatureInstance(spec, nextId, restoreIdx++);
      nextCreatures.push(created);
      nextId++;
    }
  }

  // 2. Determine active focal spot on Dinosaur Island (near explorer if on island, otherwise West Front Plaza!)
  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;
  const explorerOnIsland =
    explorerX !== undefined &&
    explorerZ !== undefined &&
    Math.hypot(explorerX - ix, explorerZ - iz) <= DINOSAUR_ISLAND_LAND_RADIUS + 35;

  const focusX = explorerOnIsland && explorerX !== undefined ? explorerX : ix - 140;
  const focusZ = explorerOnIsland && explorerZ !== undefined ? explorerZ : iz + 12;

  // 3. Spawn a vibrant immediate burst of strictly prehistoric dinosaurs!
  const refreshPredators = ['raptor', 'trex', 'spino', 'allosaurus', 'carno', 'dilo', 'giga', 'baryonyx'];
  const refreshHerbivores = ['tricera', 'brachio', 'stego', 'ankylo', 'iguanodon', 'diplodocus', 'gallimimus', 'para'];
  const refreshSky = ['ptero', 'quetzal'];
  let seed = state.wave.seed + nextId * 13 + 7;

  const spawnLocal = (speciesId: string, ringRadius: number, burstColor: number, preferRun: boolean) => {
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(speciesId);
    if (!spec || !isDinosaurIslandAllowedSpecies(spec)) return;
    const rAng = nextWaveRand(seed);
    seed = rAng.nextSeed;
    const rDist = nextWaveRand(seed);
    seed = rDist.nextSeed;
    const ang = rAng.value * Math.PI * 2;
    const dist = ringRadius * (0.55 + rDist.value * 0.55);
    const created = buildCreatureInstance(
      spec,
      nextId,
      nextId,
      focusX + Math.cos(ang) * dist,
      focusZ + Math.sin(ang) * dist
    );
    if (created.domain === 'land') {
      created.gait = preferRun ? 'run' : 'walk';
      created.gaitSpeedMultiplier = preferRun ? 1.35 : 0.85;
      created.mood = preferRun ? 'Stalking Trail' : 'Foraging Herd';
      created.behaviorState = spec.diet === 'carnivore' ? 'stalking' : 'grazing';
      created.moving = true;
    }
    created.happyBounce = 0.9;
    nextCreatures.push(created);
    newBursts.push({
      id: `burst_${nextId}`,
      x: created.x,
      y: created.domain === 'sky' ? created.y : 2.3,
      z: created.z,
      color: burstColor,
      age: 0,
      duration: 1.25,
    });
    nextId++;
  };

  const waveOffset = state.wave.waveNumber;
  for (let i = 0; i < 3; i++) {
    const id = refreshPredators[(waveOffset * 3 + i) % refreshPredators.length];
    spawnLocal(id, 22, 0xff7052, i !== 1);
  }
  for (let i = 0; i < 4; i++) {
    const id = refreshHerbivores[(waveOffset * 4 + i) % refreshHerbivores.length];
    spawnLocal(id, 24, 0x52d67a, i === 2);
  }
  spawnLocal(refreshSky[waveOffset % refreshSky.length], 28, 0x5cc8ff, false);

  // 4. Trim gracefully if above max budget while preserving unique prehistoric species & nearby creatures
  if (nextCreatures.length > DINO_SANCTUARY_MAX_CREATURES) {
    const excess = nextCreatures.length - DINO_SANCTUARY_MAX_CREATURES;
    const speciesCounts = new Map<string, number>();
    for (const c of nextCreatures) {
      speciesCounts.set(c.speciesId, (speciesCounts.get(c.speciesId) ?? 0) + 1);
    }
    const candidates = nextCreatures
      .map((c) => ({
        c,
        isDuplicate: (speciesCounts.get(c.speciesId) ?? 0) > 1,
        dist: Math.hypot(c.x - focusX, c.z - focusZ),
      }))
      .filter((item) => item.c.id !== state.selectedCreatureId && item.dist > 36)
      .sort((a, b) => {
        if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? -1 : 1;
        return b.dist - a.dist;
      });
    const removeIds = new Set<string>();
    for (let i = 0; i < candidates.length && removeIds.size < excess; i++) {
      const cand = candidates[i];
      const count = speciesCounts.get(cand.c.speciesId) ?? 1;
      if (count > 1) {
        speciesCounts.set(cand.c.speciesId, count - 1);
        removeIds.add(cand.c.id);
      }
    }
    nextCreatures = nextCreatures.filter((c) => !removeIds.has(c.id));
  }

  return {
    ...state,
    creatures: nextCreatures,
    bursts: [...state.bursts.slice(-10), ...newBursts].slice(-20),
    nextId,
    lastMessage: `Dinosaur herds refreshed! ${nextCreatures.length} prehistoric dinosaurs roaming & migrating.`,
    wave: {
      ...state.wave,
      waveNumber: state.wave.waveNumber + 1,
      nextWaveInSec: 16,
      lastWavePredators: 3,
      lastWaveHerbivores: 4,
      totalWaveSpawns: state.wave.totalWaveSpawns + 8,
      waveJustTriggered: true,
      seed,
    },
  };
}

// Strictly prehistoric dinosaurs ONLY on Dinosaur Island!
const PROCEDURAL_PREDATOR_POOL: readonly string[] = [
  'raptor',
  'allosaurus',
  'carno',
  'baryonyx',
  'dilo',
  'spino',
  'giga',
  'trex',
  'babytrex',
  'indominus',
  'kingtrex',
  'dimetrodon',
];

const PROCEDURAL_HERBIVORE_POOL: readonly string[] = [
  'tricera',
  'stego',
  'ankylo',
  'para',
  'iguanodon',
  'brachio',
  'diplodocus',
  'therizino',
  'pachy',
  'stygimoloch',
  'gallimimus',
  'corytho',
];

const PROCEDURAL_SKY_OCEAN_POOL: readonly string[] = [
  'ptero',
  'quetzal',
  'mosasaurus',
  'plesiosaur',
  'ichthyosaur',
  'megalodon',
  'dunkleosteus',
];

function nextWaveRand(seed: number): { value: number; nextSeed: number } {
  const nextSeed = (seed * 1664525 + 1013904223) >>> 0;
  return { value: nextSeed / 4294967296, nextSeed };
}

/**
 * Counts how many live land creatures occupy each of Dinosaur Island's 8 clearings.
 */
export function getClearingDensityReport(
  creatures: readonly SanctuaryCreatureInstance[]
): {
  perClearing: { clearing: DinoClearingSpec; count: number; worldX: number; worldZ: number }[];
  filled: number;
  total: number;
} {
  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;
  const perClearing = DINOSAUR_ISLAND_CLEARINGS.map((clearing) => {
    const worldX = ix + clearing.localX;
    const worldZ = iz + clearing.localZ;
    const rSq = clearing.radius * clearing.radius;
    let count = 0;
    for (const c of creatures) {
      if (c.domain !== 'land') continue;
      const dx = c.x - worldX;
      const dz = c.z - worldZ;
      if (dx * dx + dz * dz <= rSq) {
        count++;
      }
    }
    return { clearing, count, worldX, worldZ };
  });
  let filled = 0;
  for (const entry of perClearing) {
    if (entry.count > 0) filled++;
  }
  return { perClearing, filled, total: perClearing.length };
}

export function countLandFaunaNear(
  creatures: readonly SanctuaryCreatureInstance[],
  x: number,
  z: number,
  radius = 50
): number {
  const rSq = radius * radius;
  let count = 0;
  for (const c of creatures) {
    if (c.domain !== 'land') continue;
    const dx = c.x - x;
    const dz = c.z - z;
    if (dx * dx + dz * dz <= rSq) {
      count++;
    }
  }
  return count;
}

export function setProceduralWavesEnabled(
  state: DinoSanctuaryState,
  enabled: boolean
): DinoSanctuaryState {
  return {
    ...state,
    wave: {
      ...state.wave,
      enabled,
      nextWaveInSec: enabled ? Math.min(state.wave.nextWaveInSec, 6) : state.wave.nextWaveInSec,
      waveJustTriggered: false,
    },
    lastMessage: enabled
      ? 'Procedural Dinosaur Waves ON — clearings will stay dynamically populated!'
      : 'Procedural Dinosaur Waves paused.',
  };
}

/**
 * Dynamically spawns a mixed procedural wave of diverse predators and herbivores
 * into the sparsest clearing (or a quiet clearing near the explorer so no area ever feels empty).
 */
export function triggerProceduralAnimalWave(
  state: DinoSanctuaryState,
  explorerX?: number,
  explorerZ?: number,
  preferredClearingId?: string
): DinoSanctuaryState {
  const report = getClearingDensityReport(state.creatures);
  let targetX: number;
  let targetZ: number;
  let targetLabel: string;

  const preferred = preferredClearingId
    ? report.perClearing.find((e) => e.clearing.id === preferredClearingId) ?? null
    : null;

  if (preferred) {
    targetX = preferred.worldX;
    targetZ = preferred.worldZ;
    targetLabel = preferred.clearing.name;
  } else {
    // Check if the explorer is currently in a quiet/empty zone on Dinosaur Island
    const explorerLocalDist =
      explorerX !== undefined && explorerZ !== undefined
        ? Math.hypot(explorerX - DINOSAUR_ISLAND_CENTER.x, explorerZ - DINOSAUR_ISLAND_CENTER.z)
        : Infinity;
    const explorerOnLand = explorerLocalDist <= DINOSAUR_PERIMETER_WALL_RADIUS - 12;
    const nearExplorerCount =
      explorerOnLand && explorerX !== undefined && explorerZ !== undefined
        ? countLandFaunaNear(state.creatures, explorerX, explorerZ, 50)
        : 99;

    // Find sparsest clearing across the island (tie-break toward clearings closer to explorer)
    let sparsest = report.perClearing[0];
    let bestScore = Infinity;
    for (const entry of report.perClearing) {
      const distExplorer =
        explorerX !== undefined && explorerZ !== undefined
          ? Math.hypot(entry.worldX - explorerX, entry.worldZ - explorerZ)
          : 0;
      // Strongly prefer empty or sparse clearings, with gentle proximity pull toward the explorer
      const score = entry.count * 24 + distExplorer * 0.14;
      if (score < bestScore) {
        bestScore = score;
        sparsest = entry;
      }
    }

    if (explorerOnLand && nearExplorerCount < 4 && explorerX !== undefined && explorerZ !== undefined) {
      // Spawn into an open clearing ring ~24m around the explorer so their area immediately comes alive!
      const r0 = nextWaveRand(state.wave.seed + state.nextId);
      const ang = r0.value * Math.PI * 2;
      const clamped = clampLandPoint(
        explorerX + Math.cos(ang) * 24,
        explorerZ + Math.sin(ang) * 24,
        state.nextId
      );
      targetX = clamped.x;
      targetZ = clamped.z;
      // Label with the nearest named clearing
      let nearestClearing = report.perClearing[0];
      let bestDist = Infinity;
      for (const entry of report.perClearing) {
        const d = Math.hypot(entry.worldX - targetX, entry.worldZ - targetZ);
        if (d < bestDist) {
          bestDist = d;
          nearestClearing = entry;
        }
      }
      targetLabel = nearestClearing.clearing.name;
    } else {
      targetX = sparsest.worldX;
      targetZ = sparsest.worldZ;
      targetLabel = sparsest.clearing.name;
    }
  }

  let seed = state.wave.seed;
  let nextId = state.nextId;
  const waveNumber = state.wave.waveNumber + 1;
  const spawned: SanctuaryCreatureInstance[] = [];
  const newBursts: SanctuaryBurstEvent[] = [];
  const pickedSpecies = new Set<string>();

  const pickFromPool = (pool: readonly string[], preferPrehistoric: boolean): SanctuarySpeciesSpec => {
    // 78% bias toward prehistoric dinosaurs so Dinosaur Island always feels authentically prehistoric
    for (let attempt = 0; attempt < 8; attempt++) {
      const r1 = nextWaveRand(seed);
      seed = r1.nextSeed;
      const maxIndex =
        preferPrehistoric && r1.value < 0.78
          ? Math.min(pool.length, 12)
          : pool.length;
      const r2 = nextWaveRand(seed);
      seed = r2.nextSeed;
      const candidateId = pool[Math.floor(r2.value * maxIndex) % pool.length];
      if (!pickedSpecies.has(candidateId)) {
        const spec = DINO_SANCTUARY_SPECIES_MAP.get(candidateId);
        if (spec) {
          pickedSpecies.add(candidateId);
          return spec;
        }
      }
    }
    const fallback = DINO_SANCTUARY_SPECIES_MAP.get(pool[0])!;
    pickedSpecies.add(fallback.id);
    return fallback;
  };

  // Spawn 2 Predators + 3 Herbivores (balanced living ecosystem per wave!)
  const predatorCount = 2;
  const herbivoreCount = 3;

  for (let p = 0; p < predatorCount; p++) {
    const spec = pickFromPool(PROCEDURAL_PREDATOR_POOL, true);
    const rAng = nextWaveRand(seed);
    seed = rAng.nextSeed;
    const rDist = nextWaveRand(seed);
    seed = rDist.nextSeed;
    const ang = rAng.value * Math.PI * 2;
    const dist = 8 + rDist.value * 18;
    const c = buildCreatureInstance(
      spec,
      nextId,
      nextId,
      targetX + Math.cos(ang) * dist,
      targetZ + Math.sin(ang) * dist
    );
    c.mood = 'Prowling Wave';
    c.roarTimer = 1.2;
    spawned.push(c);
    newBursts.push({
      id: `burst_${nextId}`,
      x: c.x,
      y: 2.3,
      z: c.z,
      color: 0xff7052,
      age: 0,
      duration: 1.2,
    });
    nextId++;
  }

  for (let h = 0; h < herbivoreCount; h++) {
    const spec = pickFromPool(PROCEDURAL_HERBIVORE_POOL, true);
    const rAng = nextWaveRand(seed);
    seed = rAng.nextSeed;
    const rDist = nextWaveRand(seed);
    seed = rDist.nextSeed;
    const ang = rAng.value * Math.PI * 2;
    const dist = 6 + rDist.value * 20;
    const c = buildCreatureInstance(
      spec,
      nextId,
      nextId,
      targetX + Math.cos(ang) * dist,
      targetZ + Math.sin(ang) * dist
    );
    c.mood = 'Grazing Herd';
    spawned.push(c);
    newBursts.push({
      id: `burst_${nextId}`,
      x: c.x,
      y: 2.0,
      z: c.z,
      color: 0x52d67a,
      age: 0,
      duration: 1.1,
    });
    nextId++;
  }

  // Every 2nd wave also adds 1 soaring pterosaur or marine reptile for vertical/coastal drama!
  if (waveNumber % 2 === 0) {
    const skySeaSpec = pickFromPool(PROCEDURAL_SKY_OCEAN_POOL, true);
    const c = buildCreatureInstance(skySeaSpec, nextId, nextId, targetX, targetZ);
    spawned.push(c);
    nextId++;
  }

  // Merge and smoothly recycle oldest distant duplicates when over budget
  let nextCreatures = [...state.creatures, ...spawned];
  if (nextCreatures.length > DINO_SANCTUARY_MAX_CREATURES) {
    const excess = nextCreatures.length - DINO_SANCTUARY_MAX_CREATURES;
    const speciesCounts = new Map<string, number>();
    for (const c of nextCreatures) {
      speciesCounts.set(c.speciesId, (speciesCounts.get(c.speciesId) ?? 0) + 1);
    }
    const refX = explorerX ?? targetX;
    const refZ = explorerZ ?? targetZ;
    // Candidate list for graceful retirement: prefer duplicate species furthest from the explorer, never selected
    const candidates = nextCreatures
      .map((c, index) => ({
        c,
        index,
        isDuplicate: (speciesCounts.get(c.speciesId) ?? 0) > 1,
        dist: Math.hypot(c.x - refX, c.z - refZ),
      }))
      .filter((item) => item.c.id !== state.selectedCreatureId && item.index < state.creatures.length)
      .sort((a, b) => {
        if (a.isDuplicate !== b.isDuplicate) return a.isDuplicate ? -1 : 1;
        return b.dist - a.dist;
      });

    const removeIds = new Set<string>();
    for (let i = 0; i < candidates.length && removeIds.size < excess; i++) {
      const cand = candidates[i];
      const remainingOfSpecies = speciesCounts.get(cand.c.speciesId) ?? 1;
      if (remainingOfSpecies > 1) {
        speciesCounts.set(cand.c.speciesId, remainingOfSpecies - 1);
      }
      removeIds.add(cand.c.id);
    }
    nextCreatures = nextCreatures.filter((c) => !removeIds.has(c.id));
  }

  const rDelay = nextWaveRand(seed);
  seed = rDelay.nextSeed;
  const nextWaveInSec = 16 + Math.round(rDelay.value * 8);

  return {
    ...state,
    creatures: nextCreatures,
    bursts: [...state.bursts.slice(-12), ...newBursts].slice(-20),
    nextId,
    lastMessage: `Wave #${waveNumber} · ${predatorCount} Predators & ${herbivoreCount} Herbivores arrived in ${targetLabel}!`,
    wave: {
      enabled: state.wave.enabled,
      waveNumber,
      nextWaveInSec,
      lastWaveClearingName: targetLabel,
      lastWavePredators: predatorCount,
      lastWaveHerbivores: herbivoreCount,
      totalWaveSpawns: state.wave.totalWaveSpawns + spawned.length,
      waveJustTriggered: true,
      seed,
    },
  };
}

export function spawnSanctuaryCreature(
  state: DinoSanctuaryState,
  speciesId: string,
  nearX?: number,
  nearZ?: number
): DinoSanctuaryState {
  const spec = DINO_SANCTUARY_SPECIES_MAP.get(speciesId);
  if (!spec || !isDinosaurIslandAllowedSpecies(spec)) return state;

  const numericId = state.nextId;
  const created = buildCreatureInstance(spec, numericId, numericId, nearX, nearZ);
  let nextCreatures = [...state.creatures, created];
  // Cap smoothly if over budget by trimming oldest duplicate spawned beyond initial 75
  if (nextCreatures.length > DINO_SANCTUARY_MAX_CREATURES) {
    nextCreatures = nextCreatures.slice(nextCreatures.length - DINO_SANCTUARY_MAX_CREATURES);
  }

  const burst: SanctuaryBurstEvent = {
    id: `burst_${numericId}`,
    x: created.x,
    y: created.domain === 'sky' ? created.y : 2.2,
    z: created.z,
    color: spec.accentColor,
    age: 0,
    duration: 1.2,
  };

  return {
    ...state,
    creatures: nextCreatures,
    bursts: [...state.bursts.slice(-14), burst],
    selectedCreatureId: created.id,
    nextId: numericId + 1,
    lastMessage: `Spawned ${created.name} the ${spec.speciesName}!`,
  };
}

export function dropSanctuaryFood(
  state: DinoSanctuaryState,
  kind: 'leaves' | 'meat',
  x: number,
  z: number
): DinoSanctuaryState {
  const pos = clampLandPoint(x, z, state.nextId);
  const foodId = `food_${state.nextId}`;
  const food: SanctuaryFoodItem = {
    id: foodId,
    kind,
    x: pos.x,
    z: pos.z,
    remainingSec: 45,
  };
  const nextFoods = [...state.foods, food].slice(-DINO_SANCTUARY_MAX_FOODS);
  return {
    ...state,
    foods: nextFoods,
    nextId: state.nextId + 1,
    lastMessage:
      kind === 'leaves'
        ? 'Dropped fresh Leaf Bundle — nearby herbivores are heading over!'
        : 'Dropped Prime Meat — nearby carnivores caught the scent!',
  };
}

export function findNearestSanctuaryCreature(
  state: DinoSanctuaryState,
  refX: number,
  refZ: number
): SanctuaryCreatureInstance | null {
  let best: SanctuaryCreatureInstance | null = null;
  let bestDistSq = Infinity;
  for (const c of state.creatures) {
    const dx = c.x - refX;
    const dz = c.z - refZ;
    const d2 = dx * dx + dz * dz;
    if (d2 < bestDistSq) {
      bestDistSq = d2;
      best = c;
    }
  }
  return best;
}

export function inspectNearestSanctuaryCreature(
  state: DinoSanctuaryState,
  refX: number,
  refZ: number
): DinoSanctuaryState {
  const nearest = findNearestSanctuaryCreature(state, refX, refZ);
  if (!nearest) return state;
  const spec = DINO_SANCTUARY_SPECIES_MAP.get(nearest.speciesId);
  return {
    ...state,
    selectedCreatureId: nearest.id,
    lastMessage: spec
      ? `Inspecting ${nearest.name} (${spec.speciesName}) — ${nearest.mood}`
      : null,
  };
}

export function selectSanctuaryCreature(
  state: DinoSanctuaryState,
  creatureId: string | null
): DinoSanctuaryState {
  return {
    ...state,
    selectedCreatureId: creatureId,
  };
}

export function petSanctuaryCreature(
  state: DinoSanctuaryState,
  refX: number,
  refZ: number,
  creatureId?: string
): DinoSanctuaryState {
  const targetId =
    creatureId ??
    state.selectedCreatureId ??
    findNearestSanctuaryCreature(state, refX, refZ)?.id ??
    null;
  if (!targetId) return state;

  let petted: SanctuaryCreatureInstance | null = null;
  const nextCreatures = state.creatures.map((c) => {
    if (c.id !== targetId) return c;
    petted = {
      ...c,
      happyBounce: 1.0,
      mood: 'Loved & Happy',
      stateTimer: 4.5,
      roarTimer: 1.2,
    };
    return petted;
  });

  if (!petted) return state;
  const target: SanctuaryCreatureInstance = petted;
  const spec = DINO_SANCTUARY_SPECIES_MAP.get(target.speciesId);
  const burst: SanctuaryBurstEvent = {
    id: `burst_${state.nextId}`,
    x: target.x,
    y: target.domain === 'sky' ? target.y : 2.6,
    z: target.z,
    color: 0xff6b9d,
    age: 0,
    duration: 1.35,
  };

  return {
    ...state,
    creatures: nextCreatures,
    bursts: [...state.bursts.slice(-14), burst],
    selectedCreatureId: target.id,
    nextId: state.nextId + 1,
    totalPetted: state.totalPetted + 1,
    lastMessage: `You petted ${target.name} the ${spec?.speciesName ?? target.speciesId}!`,
  };
}

export function feedSelectedSanctuaryCreature(
  state: DinoSanctuaryState,
  refX: number,
  refZ: number,
  creatureId?: string
): DinoSanctuaryState {
  const targetId =
    creatureId ??
    state.selectedCreatureId ??
    findNearestSanctuaryCreature(state, refX, refZ)?.id ??
    null;
  const target = targetId
    ? state.creatures.find((c) => c.id === targetId) ?? null
    : null;
  if (!target) return state;

  const kind: 'leaves' | 'meat' = target.diet === 'herbivore' ? 'leaves' : 'meat';
  if (target.domain !== 'land') {
    // Sky/ocean creatures get an instant happy treat toss!
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(target.speciesId);
    const nextCreatures = state.creatures.map((c) =>
      c.id === target.id
        ? { ...c, happyBounce: 1.0, mood: 'Yummy!', stateTimer: 4.0 }
        : c
    );
    const burst: SanctuaryBurstEvent = {
      id: `burst_${state.nextId}`,
      x: target.x,
      y: target.domain === 'sky' ? target.y : 1.5,
      z: target.z,
      color: kind === 'leaves' ? 0x52d67a : 0xff7052,
      age: 0,
      duration: 1.3,
    };
    return {
      ...state,
      creatures: nextCreatures,
      bursts: [...state.bursts.slice(-14), burst],
      nextId: state.nextId + 1,
      totalFed: state.totalFed + 1,
      lastMessage: `Tossed ${kind === 'leaves' ? 'fresh leaves' : 'a tasty treat'} to ${target.name} (${spec?.speciesName ?? target.speciesId})!`,
    };
  }

  return dropSanctuaryFood(
    state,
    kind,
    target.x + Math.sin(target.heading) * 3.5,
    target.z + Math.cos(target.heading) * 3.5
  );
}

/**
 * Steps all Dinosaur Island prehistoric dinosaurs & marine reptiles with:
 * - Seasonal & weather habitat migrations between dinosaur paddocks/cages
 * - Authentic species-accurate predator stalking, crouching, territorial roars, curved flanking arcs
 * - Realistic herbivore grazing, armored defensive stances, agile herd fleeing & canopy browsing
 * - Smooth natural momentum turning, head-turn gaze tracking & tail balance kinematics
 */
export function stepDinoSanctuaryState(
  state: DinoSanctuaryState,
  dt: number,
  elapsed: number,
  explorerX?: number,
  explorerZ?: number,
  onIsland = false,
  season: SeasonType = 'spring',
  weather: WeatherType = 'clear'
): DinoSanctuaryState {
  const safeDt = Math.min(0.1, Math.max(0, dt));
  if (safeDt <= 0) return state;

  const consumedFoodIds = new Set<string>();
  const newBursts: SanctuaryBurstEvent[] = [];
  let fedIncrement = 0;
  let nextId = state.nextId;

  const foodsByDiet = {
    herbivore: state.foods.filter((f) => f.kind === 'leaves'),
    carnivore: state.foods.filter((f) => f.kind === 'meat'),
  };

  // Pre-collect land carnivore positions so nearby herbivores naturally react (defend or flee!)
  const landCarnivores: { id: string; x: number; z: number }[] = [];
  const landHerbivores: { id: string; x: number; z: number }[] = [];
  for (const cr of state.creatures) {
    if (cr.domain !== 'land') continue;
    if (cr.diet === 'carnivore') landCarnivores.push({ id: cr.id, x: cr.x, z: cr.z });
    else landHerbivores.push({ id: cr.id, x: cr.x, z: cr.z });
  }

  const normalizeAngle = (a: number): number => {
    let out = a;
    while (out > Math.PI) out -= Math.PI * 2;
    while (out < -Math.PI) out += Math.PI * 2;
    return out;
  };

  const nextCreatures = state.creatures.map((c, idx) => {
    const happyBounce = Math.max(0, c.happyBounce - safeDt * 1.15);
    const roarTimer = Math.max(0, c.roarTimer - safeDt);

    if (c.domain === 'sky') {
      const angVel = (c.speed / Math.max(25, c.orbitRadius)) * 0.85;
      const orbitAngle = c.orbitAngle + angVel * safeDt;
      const swayR = c.orbitRadius * (0.9 + 0.14 * Math.sin(elapsed * 0.35 + c.phase));
      const x = c.orbitCenterX + Math.cos(orbitAngle) * swayR;
      const z = c.orbitCenterZ + Math.sin(orbitAngle) * swayR;
      const y = c.orbitAltitude + Math.sin(elapsed * 0.9 + c.phase) * 3.2;
      const dx = x - c.x;
      const dz = z - c.z;
      const heading =
        dx * dx + dz * dz > 1e-6 ? Math.atan2(dx, dz) : c.heading;
      const stateTimer = c.stateTimer - safeDt;
      const mood = happyBounce > 0.1 ? c.mood : 'Soaring Thermal';
      return {
        ...c,
        x,
        y,
        z,
        heading,
        orbitAngle,
        happyBounce,
        roarTimer,
        stateTimer: stateTimer > 0 ? stateTimer : 6,
        mood,
        moving: true,
        behaviorState: 'patrolling' as DinoBehaviorState,
      };
    }

    if (c.domain === 'ocean') {
      const angVel = (c.speed / Math.max(12, c.orbitRadius)) * 0.9;
      const orbitAngle = c.orbitAngle + angVel * safeDt;
      const waveR = c.orbitRadius + Math.sin(elapsed * 0.55 + c.phase) * 5.5;
      const x = c.orbitCenterX + Math.cos(orbitAngle) * waveR;
      const z = c.orbitCenterZ + Math.sin(orbitAngle) * waveR;
      const y = c.swimDepth + Math.sin(elapsed * 1.6 + c.phase) * 0.32;
      const dx = x - c.x;
      const dz = z - c.z;
      const heading =
        dx * dx + dz * dz > 1e-6 ? Math.atan2(dx, dz) : c.heading;
      const mood = happyBounce > 0.1 ? c.mood : 'Cruising Lagoon';
      return {
        ...c,
        x,
        y,
        z,
        heading,
        orbitAngle,
        happyBounce,
        roarTimer,
        mood,
        moving: true,
        behaviorState: 'patrolling' as DinoBehaviorState,
      };
    }

    // 1. Land creatures: check for matching dropped food within 75m first!
    const matchingFoods = foodsByDiet[c.diet];
    let nearestFood: SanctuaryFoodItem | null = null;
    let nearestFoodDistSq = 75 * 75;
    for (const f of matchingFoods) {
      if (consumedFoodIds.has(f.id)) continue;
      const fdx = f.x - c.x;
      const fdz = f.z - c.z;
      const d2 = fdx * fdx + fdz * fdz;
      if (d2 < nearestFoodDistSq) {
        nearestFoodDistSq = d2;
        nearestFood = f;
      }
    }

    if (nearestFood) {
      const dist = Math.sqrt(nearestFoodDistSq);
      if (dist < 2.6) {
        consumedFoodIds.add(nearestFood.id);
        fedIncrement++;
        newBursts.push({
          id: `burst_${nextId++}`,
          x: nearestFood.x,
          y: 2.2,
          z: nearestFood.z,
          color: nearestFood.kind === 'leaves' ? 0x52d67a : 0xff7052,
          age: 0,
          duration: 1.35,
        });
        return {
          ...c,
          mood: 'Yummy!',
          happyBounce: 1.0,
          roarTimer: 1.0,
          stateTimer: 3.8,
          eatingFoodId: null,
          moving: false,
          behaviorState: 'grazing' as DinoBehaviorState,
          neckPitch: 0.42,
          crouchFactor: 0.12,
        };
      }
      const stepDist = Math.min(dist, c.speed * 1.45 * safeDt);
      const dirX = (nearestFood.x - c.x) / Math.max(0.001, dist);
      const dirZ = (nearestFood.z - c.z) / Math.max(0.001, dist);
      const nextX = c.x + dirX * stepDist;
      const nextZ = c.z + dirZ * stepDist;
      const desiredHeading = Math.atan2(dirX, dirZ);
      return {
        ...c,
        x: nextX,
        z: nextZ,
        heading: desiredHeading,
        targetX: nearestFood.x,
        targetZ: nearestFood.z,
        gait: 'run' as SanctuaryGait,
        gaitSpeedMultiplier: 1.45,
        mood: 'Hungry!',
        happyBounce,
        roarTimer,
        eatingFoodId: nearestFood.id,
        moving: true,
        behaviorState: 'chasing' as DinoBehaviorState,
        headYaw: 0,
        neckPitch: 0.14,
        crouchFactor: 0.18,
      };
    }

    // 2. Seasonal & weather habitat migration resolution across Dinosaur Island's 5 paddocks!
    const migrationGroup = classifyDinosaurMigrationGroup(c.speciesId, c.diet);
    const migrationTarget = resolveDinoSeasonalHabitatTarget(migrationGroup, season, weather);
    const distToMigration = Math.hypot(migrationTarget.worldX - c.x, migrationTarget.worldZ - c.z);
    const isMigratingToHabitat = distToMigration > migrationTarget.radius * 0.92;

    const isHeavy = HEAVY_STRIDE_SPECIES.has(c.speciesId);
    const isAgile = AGILE_RUNNER_SPECIES.has(c.speciesId);
    const isApexPredator = APEX_CARNIVORE_IDS.has(c.speciesId);
    const isPackHunter = PACK_HUNTER_IDS.has(c.speciesId);
    const isArmoredDefender = ARMORED_DEFENDER_IDS.has(c.speciesId);
    const isSauropod = SAUROPOD_BROWSER_IDS.has(c.speciesId);

    // 3. Reactive real-dinosaur awareness: explorer proximity & nearby predator/prey encounters
    const hasExplorer = onIsland && explorerX !== undefined && explorerZ !== undefined;
    const expDx = hasExplorer ? explorerX! - c.x : 9999;
    const expDz = hasExplorer ? explorerZ! - c.z : 9999;
    const expDist = hasExplorer ? Math.hypot(expDx, expDz) : 9999;

    let nearestPredDist = 9999;
    let nearestPredX = c.x;
    let nearestPredZ = c.z;
    if (c.diet === 'herbivore') {
      for (const p of landCarnivores) {
        const d = Math.hypot(p.x - c.x, p.z - c.z);
        if (d < nearestPredDist) {
          nearestPredDist = d;
          nearestPredX = p.x;
          nearestPredZ = p.z;
        }
      }
    }

    let nearestPreyDist = 9999;
    let nearestPreyX = c.x;
    let nearestPreyZ = c.z;
    if (c.diet === 'carnivore') {
      for (const h of landHerbivores) {
        const d = Math.hypot(h.x - c.x, h.z - c.z);
        if (d < nearestPreyDist) {
          nearestPreyDist = d;
          nearestPreyX = h.x;
          nearestPreyZ = h.z;
        }
      }
    }

    let stateTimer = c.stateTimer - safeDt;
    let waypointIndex = c.waypointIndex;
    let targetX = c.targetX;
    let targetZ = c.targetZ;
    let mood = c.mood;
    let moving = c.moving;
    let nextRoar = roarTimer;
    let gait: SanctuaryGait = c.gait === 'run' ? 'run' : 'walk';
    let gaitSpeedMultiplier = c.gaitSpeedMultiplier || (gait === 'run' ? 1.25 : 0.72);
    let behaviorState: DinoBehaviorState = c.behaviorState ?? 'patrolling';
    let desiredHeadYaw = 0;
    let desiredNeckPitch = 0;
    let desiredCrouch = 0;
    let desiredTailWhip = 0;

    // A. Authentic Dinosaur Reactions!
    if (c.diet === 'carnivore' && expDist < 36) {
      const angleToExp = Math.atan2(expDx, expDz);
      desiredHeadYaw = Math.max(-0.68, Math.min(0.68, normalizeAngle(angleToExp - c.heading)));
      if (isApexPredator && expDist < 22) {
        // Apex T-Rex / Spino / Giga: territorial threat display + seismic roar while keeping respectful viewing distance (~11m)
        behaviorState = 'roaring';
        moving = expDist > 13.5;
        gait = 'walk';
        gaitSpeedMultiplier = 0.56;
        targetX = explorerX! - (expDx / Math.max(1, expDist)) * 11.5;
        targetZ = explorerZ! - (expDz / Math.max(1, expDist)) * 11.5;
        mood = 'Territorial Roar!';
        if (nextRoar <= 0.05) nextRoar = 2.1;
        desiredNeckPitch = -0.34;
        desiredCrouch = 0.24;
        desiredTailWhip = 0.95;
      } else if (isPackHunter && expDist < 28) {
        // Velociraptor / Dilophosaurus / Carnotaurus: low stalking crouch + curved flanking orbit!
        behaviorState = 'stalking';
        moving = true;
        gait = expDist > 18 ? 'run' : 'walk';
        gaitSpeedMultiplier = expDist > 18 ? 1.15 : 0.68;
        const flankSide = idx % 2 === 0 ? 1 : -1;
        const flankAng = Math.atan2(-expDz, -expDx) + flankSide * 1.18;
        const desiredOrbitR = 13.5;
        targetX = explorerX! + Math.cos(flankAng) * desiredOrbitR;
        targetZ = explorerZ! + Math.sin(flankAng) * desiredOrbitR;
        mood = 'Flanking & Stalking';
        desiredCrouch = 0.58;
        desiredNeckPitch = 0.22;
        desiredTailWhip = 0.72;
      } else {
        // Curious predator locks gaze & slowly stalks closer
        behaviorState = 'stalking';
        moving = true;
        gait = 'walk';
        gaitSpeedMultiplier = 0.62;
        const flankAng = Math.atan2(-expDz, -expDx) + (idx % 2 === 0 ? 0.55 : -0.55);
        targetX = explorerX! + Math.cos(flankAng) * 16;
        targetZ = explorerZ! + Math.sin(flankAng) * 16;
        mood = 'Tracking Scent';
        desiredCrouch = 0.34;
        desiredNeckPitch = 0.12;
        desiredTailWhip = 0.45;
      }
    } else if (c.diet === 'carnivore' && nearestPreyDist < 34 && nearestPreyDist > 9.5) {
      // Natural predator-prey stalking across the island (curved ambush approach)
      const pDx = nearestPreyX - c.x;
      const pDz = nearestPreyZ - c.z;
      const angleToPrey = Math.atan2(pDx, pDz);
      desiredHeadYaw = Math.max(-0.6, Math.min(0.6, normalizeAngle(angleToPrey - c.heading)));
      const inPounceRange = nearestPreyDist < 19;
      behaviorState = inPounceRange ? 'chasing' : 'stalking';
      moving = true;
      gait = inPounceRange ? 'run' : 'walk';
      gaitSpeedMultiplier = inPounceRange ? (isPackHunter ? 1.38 : 1.05) : 0.55;
      const curveAng = Math.atan2(pDz, pDx) + (idx % 2 === 0 ? 0.28 : -0.28);
      targetX = c.x + Math.cos(curveAng) * 16;
      targetZ = c.z + Math.sin(curveAng) * 16;
      mood = inPounceRange ? 'Hunting Burst' : 'Crouched Stalk';
      desiredCrouch = inPounceRange ? 0.35 : 0.62;
      desiredNeckPitch = 0.16;
      desiredTailWhip = inPounceRange ? 0.85 : 0.45;
    } else if (c.diet === 'herbivore' && (nearestPredDist < 26 || (expDist < 15 && !isSauropod))) {
      // Real herbivore instincts: armored dinosaurs hold ground & defend, agile runners flee in curved arcs!
      const threatX = nearestPredDist < 26 ? nearestPredX : explorerX!;
      const threatZ = nearestPredDist < 26 ? nearestPredZ : explorerZ!;
      const tDx = threatX - c.x;
      const tDz = threatZ - c.z;
      const tDist = Math.max(1, Math.hypot(tDx, tDz));

      if (isArmoredDefender) {
        // Triceratops / Stegosaurus / Ankylosaurus: face threat boldly, lower horns/plates, whip tail!
        behaviorState = 'defending';
        moving = false;
        gait = 'walk';
        gaitSpeedMultiplier = 0.3;
        targetX = threatX;
        targetZ = threatZ;
        mood = 'Defensive Stance!';
        desiredHeadYaw = Math.max(-0.45, Math.min(0.45, normalizeAngle(Math.atan2(tDx, tDz) - c.heading)));
        desiredNeckPitch = 0.34;
        desiredCrouch = 0.22;
        desiredTailWhip = 1.0;
        if (nextRoar <= 0.05 && nearestPredDist < 20) nextRoar = 1.3;
      } else {
        // Gallimimus / Parasaurolophus / Iguanodon: alert curved herd sprint away from predator
        behaviorState = 'fleeing';
        moving = true;
        gait = 'run';
        gaitSpeedMultiplier = isAgile ? 1.48 : 1.18;
        const fleeAng = Math.atan2(-tDz, -tDx) + Math.sin(elapsed * 0.7 + c.phase) * 0.42;
        targetX = c.x + Math.cos(fleeAng) * 28;
        targetZ = c.z + Math.sin(fleeAng) * 28;
        mood = 'Alert Herd Dash!';
        desiredNeckPitch = -0.14;
        desiredTailWhip = 0.65;
      }
    } else if (isMigratingToHabitat) {
      // Seasonal migration journey between paddocks/cages!
      behaviorState = 'migrating';
      moving = true;
      gait = 'walk';
      gaitSpeedMultiplier = isHeavy ? 0.56 : isAgile ? 0.88 : 0.74;
      const swayAng = Math.atan2(migrationTarget.worldZ - c.z, migrationTarget.worldX - c.x) +
        Math.sin(elapsed * 0.35 + c.phase) * 0.24;
      const stepLook = Math.min(distToMigration, 28);
      targetX = c.x + Math.cos(swayAng) * stepLook;
      targetZ = c.z + Math.sin(swayAng) * stepLook;
      mood = `Migrating → ${migrationTarget.zoneName}`;
      desiredNeckPitch = isSauropod ? -0.18 : 0.04;
      desiredTailWhip = 0.25;
    } else {
      // Normal local habitat roaming, grazing, drinking & resting inside seasonal paddock
      const hasPath = c.pathWaypoints.length >= 2;
      if (hasPath) {
        const activeWp = c.pathWaypoints[waypointIndex % c.pathWaypoints.length];
        // Gently blend local path waypoint toward seasonal paddock center so herds stay naturally centered there!
        targetX = activeWp.x * 0.55 + migrationTarget.worldX * 0.45;
        targetZ = activeWp.z * 0.55 + migrationTarget.worldZ * 0.45;
      } else {
        targetX = migrationTarget.worldX;
        targetZ = migrationTarget.worldZ;
      }

      const toTx = targetX - c.x;
      const toTz = targetZ - c.z;
      const distTarget = Math.hypot(toTx, toTz);

      if (!moving && stateTimer <= 0) {
        moving = true;
        stateTimer = 6.5;
      }

      if (moving && distTarget < 3.6 && hasPath) {
        const len = c.pathWaypoints.length;
        waypointIndex = (waypointIndex + c.pathDirection + len) % len;
        const h = deterministicHash(idx * 17.3 + waypointIndex * 5.9 + Math.floor(elapsed) * 0.41);
        const distLake = Math.hypot(
          c.x - (DINOSAUR_ISLAND_CENTER.x + DINOSAUR_CRYSTAL_LAKE_CENTER.lx),
          c.z - (DINOSAUR_ISLAND_CENTER.z + DINOSAUR_CRYSTAL_LAKE_CENTER.lz)
        );

        if (h < 0.34) {
          moving = false;
          gait = 'walk';
          gaitSpeedMultiplier = isHeavy ? 0.44 : 0.56;
          stateTimer = 4.2 + h * 11.5;
          if (c.diet === 'carnivore') {
            behaviorState = h < 0.14 ? 'resting' : 'stalking';
            mood = h < 0.14 ? 'Resting in Shade' : 'Surveying Territory';
            if (h < 0.12) nextRoar = 1.6;
          } else if (distLake < DINOSAUR_CRYSTAL_LAKE_RX + 30) {
            behaviorState = 'grazing';
            mood = 'Drinking by Lake';
          } else {
            behaviorState = 'grazing';
            mood = isSauropod ? 'Canopy Browsing' : 'Grazing Ferns';
          }
        } else {
          const shouldRun = isAgile && !isHeavy ? h > 0.8 : false;
          gait = shouldRun ? 'run' : 'walk';
          gaitSpeedMultiplier = shouldRun ? 1.2 : isHeavy ? 0.46 : isAgile ? 0.74 : 0.6;
          stateTimer = 6.2 + h * 5.5;
          behaviorState = c.diet === 'carnivore' ? 'patrolling' : 'grazing';
          mood =
            c.diet === 'carnivore'
              ? 'Prowling Paddock'
              : isHeavy
              ? 'Heavy Herd Stride'
              : 'Foraging Trail';
        }
      } else if (moving && stateTimer <= 0) {
        const h = deterministicHash(idx * 23.1 + Math.floor(elapsed * 1.5) * 0.67);
        const shouldRun = isAgile && !isHeavy ? h > 0.82 : false;
        gait = shouldRun ? 'run' : 'walk';
        gaitSpeedMultiplier = shouldRun ? 1.18 : isHeavy ? 0.46 : isAgile ? 0.72 : 0.58;
        stateTimer = 6.5 + h * 5.5;
        behaviorState = c.diet === 'carnivore' ? 'patrolling' : 'grazing';
        mood = isHeavy ? 'Heavy Herd Stride' : 'Foraging Trail';
      }

      if (!moving) {
        if (behaviorState === 'grazing') {
          desiredNeckPitch = isSauropod
            ? -0.22 + Math.sin(elapsed * 1.3 + c.phase) * 0.25
            : 0.42 + Math.sin(elapsed * 2.1 + c.phase) * 0.14;
          desiredHeadYaw = Math.sin(elapsed * 0.85 + c.phase) * 0.28;
        } else if (behaviorState === 'resting') {
          desiredCrouch = 0.42;
          desiredNeckPitch = 0.18;
        } else {
          desiredHeadYaw = Math.sin(elapsed * 1.1 + c.phase) * 0.48;
        }
      } else {
        desiredHeadYaw = Math.sin(elapsed * 0.9 + c.phase) * 0.16;
        desiredNeckPitch = isSauropod ? -0.14 : 0.04;
      }
    }

    let nextX = c.x;
    let nextZ = c.z;
    let heading = c.heading;

    const moveDx = targetX - c.x;
    const moveDz = targetZ - c.z;
    const moveDist = Math.hypot(moveDx, moveDz);

    if (moveDist > 0.15) {
      const desiredHeading = Math.atan2(moveDx, moveDz);
      const diff = normalizeAngle(desiredHeading - heading);
      const turnRate = isHeavy ? 1.35 : behaviorState === 'stalking' ? 2.4 : gait === 'run' ? 3.4 : 2.15;
      heading += diff * Math.min(1, safeDt * turnRate);

      if (moving) {
        // Momentum-aligned stepping along actual body heading (no sideways crab-sliding!)
        const alignSlow = Math.max(0.45, Math.cos(Math.min(Math.PI * 0.5, Math.abs(diff))));
        const step = Math.min(moveDist, c.speed * gaitSpeedMultiplier * alignSlow * safeDt);
        const candX = c.x + Math.sin(heading) * step;
        const candZ = c.z + Math.cos(heading) * step;
        const candidate = clampLandPoint(candX, candZ, idx);
        nextX = candidate.x;
        nextZ = candidate.z;
      }
    }

    const lerpRate = Math.min(1, safeDt * 4.5);
    const headYaw = (c.headYaw ?? 0) + (desiredHeadYaw - (c.headYaw ?? 0)) * lerpRate;
    const neckPitch = (c.neckPitch ?? 0) + (desiredNeckPitch - (c.neckPitch ?? 0)) * lerpRate;
    const crouchFactor = (c.crouchFactor ?? 0) + (desiredCrouch - (c.crouchFactor ?? 0)) * lerpRate;
    const tailWhip = (c.tailWhip ?? 0) + (desiredTailWhip - (c.tailWhip ?? 0)) * lerpRate;

    return {
      ...c,
      x: nextX,
      z: nextZ,
      heading,
      targetX,
      targetZ,
      waypointIndex,
      gait,
      gaitSpeedMultiplier,
      stateTimer,
      mood: happyBounce > 0.15 ? c.mood : mood,
      happyBounce,
      roarTimer: nextRoar,
      eatingFoodId: null,
      moving,
      behaviorState,
      headYaw,
      neckPitch,
      crouchFactor,
      tailWhip,
      migrationZoneName: migrationTarget.zoneName,
    };
  });

  const nextFoods = state.foods
    .filter((f) => !consumedFoodIds.has(f.id))
    .map((f) => ({ ...f, remainingSec: f.remainingSec - safeDt }))
    .filter((f) => f.remainingSec > 0);

  const nextBursts = [
    ...state.bursts
      .map((b) => ({ ...b, age: b.age + safeDt }))
      .filter((b) => b.age < b.duration),
    ...newBursts,
  ].slice(-20);

  let nextState: DinoSanctuaryState = {
    ...state,
    creatures: nextCreatures,
    foods: nextFoods,
    bursts: nextBursts,
    nextId,
    totalFed: state.totalFed + fedIncrement,
    wave: {
      ...state.wave,
      waveJustTriggered: false,
    },
  };

  // Real-Time Procedural Animal Wave Director: keep every Dinosaur Island clearing alive!
  if (nextState.wave.enabled && onIsland) {
    let nextWaveInSec = nextState.wave.nextWaveInSec - safeDt;
    // If the explorer steps into a quiet zone (< 4 nearby land animals) or any clearing is empty, accelerate replenishment!
    if (explorerX !== undefined && explorerZ !== undefined) {
      const nearbyCount = countLandFaunaNear(nextState.creatures, explorerX, explorerZ, 50);
      if (nearbyCount < 4) {
        nextWaveInSec = Math.min(nextWaveInSec, 2.2);
      }
    }
    const coverage = getClearingDensityReport(nextState.creatures);
    if (coverage.filled < coverage.total) {
      nextWaveInSec = Math.min(nextWaveInSec, 3.5);
    }

    if (nextWaveInSec <= 0) {
      nextState = triggerProceduralAnimalWave(nextState, explorerX, explorerZ);
    } else {
      nextState = {
        ...nextState,
        wave: {
          ...nextState.wave,
          nextWaveInSec,
        },
      };
    }
  }

  return nextState;
}

function summarizeCreature(
  c: SanctuaryCreatureInstance,
  refX: number,
  refZ: number
): DinoSanctuaryCreatureSummary {
  const spec = DINO_SANCTUARY_SPECIES_MAP.get(c.speciesId);
  return {
    id: c.id,
    speciesId: c.speciesId,
    speciesName: spec?.speciesName ?? c.speciesId,
    name: c.name,
    category: c.category,
    diet: c.diet,
    domain: c.domain,
    mood: c.mood,
    fact: spec?.fact ?? '',
    distanceM: Math.round(Math.hypot(c.x - refX, c.z - refZ)),
  };
}

export function extractDinoSanctuaryHud(
  state: DinoSanctuaryState,
  refX: number,
  refZ: number,
  season: SeasonType = 'spring',
  weather: WeatherType = 'clear'
): DinoSanctuaryHudState {
  let dinoCount = 0;
  let wildlifeCount = 0;
  let oceanCount = 0;
  let predatorCount = 0;
  let herbivoreCount = 0;
  let selected: SanctuaryCreatureInstance | null = null;
  let nearest: SanctuaryCreatureInstance | null = null;
  let nearestDistSq = Infinity;

  for (const c of state.creatures) {
    if (c.category === 'dino') dinoCount++;
    else if (c.category === 'wildlife') wildlifeCount++;
    else oceanCount++;

    if (c.diet === 'carnivore') predatorCount++;
    else herbivoreCount++;

    if (c.id === state.selectedCreatureId) {
      selected = c;
    }
    const dx = c.x - refX;
    const dz = c.z - refZ;
    const d2 = dx * dx + dz * dz;
    if (d2 < nearestDistSq) {
      nearestDistSq = d2;
      nearest = c;
    }
  }

  const coverage = getClearingDensityReport(state.creatures);
  const allowedSpeciesCount = DINO_SANCTUARY_SPECIES.filter((s) => isDinosaurIslandAllowedSpecies(s)).length;

  return {
    population: state.creatures.length,
    speciesCount: allowedSpeciesCount,
    dinoCount,
    wildlifeCount,
    oceanCount,
    activeFoodCount: state.foods.length,
    totalFed: state.totalFed,
    totalPetted: state.totalPetted,
    selectedCreature: selected ? summarizeCreature(selected, refX, refZ) : null,
    nearestCreature: nearest ? summarizeCreature(nearest, refX, refZ) : null,
    wave: {
      enabled: state.wave.enabled,
      waveNumber: state.wave.waveNumber,
      nextWaveInSec: Math.max(0, Math.ceil(state.wave.nextWaveInSec)),
      predatorCount,
      herbivoreCount,
      lastWaveClearingName: state.wave.lastWaveClearingName,
      totalWaveSpawns: state.wave.totalWaveSpawns,
      filledClearings: coverage.filled,
      totalClearings: coverage.total,
    },
    migration: buildSeasonalMigrationSummary(season, weather, 'dinosaur_island'),
  };
}
