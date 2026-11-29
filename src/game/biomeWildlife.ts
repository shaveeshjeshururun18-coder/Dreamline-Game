import {
  DINOSAUR_ISLAND_CENTER,
  DINOSAUR_CRYSTAL_LAKE_CENTER,
  SSJ_ISLAND_LANDMARKS,
} from './dinosaurIsland';
import { DESERT_OASIS_CENTER } from './desertOasis';
import { FROZEN_MIRROR_LAKE_CENTER, SNOW_VILLAGE_CENTER } from './frozenKingdom';
import { groundHeightAt, WATER_LEVEL } from './terrain';

export type BiomeWildlifeRegion = 'dinosaur_island' | 'snow' | 'desert';

export type NatureSceneryId =
  | 'sunlit_river_glade'
  | 'twilight_firefly_canopy'
  | 'golden_acacia_savanna'
  | 'tropical_rainforest_stream'
  | 'arctic_ice_floe_fjord'
  | 'golden_cactus_dunes';

export type ActivityPeriod = 'diurnal' | 'nocturnal' | 'both';

export type BiomeAnimalArchetype =
  | 'quadruped'
  | 'big_cat'
  | 'elephant'
  | 'mammoth'
  | 'hippo'
  | 'rhino'
  | 'giraffe'
  | 'zebra'
  | 'bear'
  | 'camel'
  | 'primate'
  | 'deer_antelope'
  | 'small_mammal'
  | 'porcupine'
  | 'bird_perched'
  | 'bird_soaring'
  | 'peacock'
  | 'hornbill'
  | 'owl'
  | 'bat'
  | 'penguin'
  | 'ostrich'
  | 'reptile_lizard'
  | 'crocodile'
  | 'frog'
  | 'seal'
  | 'whale';

export interface NatureScenerySpec {
  id: NatureSceneryId;
  region: BiomeWildlifeRegion;
  name: string;
  subtitle: string;
  centerX: number;
  centerZ: number;
  radius: number;
  activityFocus: ActivityPeriod;
  floraHighlights: readonly string[];
}

export interface BiomeWildlifeSpeciesSpec {
  id: string;
  name: string;
  scientificName: string;
  region: BiomeWildlifeRegion;
  sceneryId: NatureSceneryId;
  archetype: BiomeAnimalArchetype;
  activity: ActivityPeriod;
  count: number;
  anchorX: number;
  anchorZ: number;
  roamRadius: number;
  walkSpeed: number;
  scale: number;
  primaryColor: number;
  secondaryColor: number;
  accentColor: number;
  altitudeOffset?: number;
  inWater?: boolean;
}

export interface BiomeWildlifeActor {
  uid: string;
  speciesId: string;
  name: string;
  region: BiomeWildlifeRegion;
  sceneryId: NatureSceneryId;
  archetype: BiomeAnimalArchetype;
  activity: ActivityPeriod;
  x: number;
  y: number;
  z: number;
  homeX: number;
  homeZ: number;
  roamRadius: number;
  heading: number;
  speed: number;
  scale: number;
  phase: number;
  altitudeOffset: number;
  inWater: boolean;
  isActiveNow: boolean;
}

const IX = DINOSAUR_ISLAND_CENTER.x;
const IZ = DINOSAUR_ISLAND_CENTER.z;

// ============================================================================
// 6 DISTINCT NATURE SCENERIES (4 ON DINOSAUR ISLAND + 1 SNOW + 1 DESERT)
// ============================================================================
export const NATURE_SCENERY_ZONES: readonly NatureScenerySpec[] = [
  {
    id: 'sunlit_river_glade',
    region: 'dinosaur_island',
    name: 'Sunlit River Glade & Banyan Canopy',
    subtitle: 'Diurnal river ecosystem with banyan trees, mossy boulders, tigers, deer, peacocks & sloth bears',
    centerX: IX - 68,
    centerZ: IZ + 24,
    radius: 44,
    activityFocus: 'diurnal',
    floraHighlights: ['Spreading Banyan Canopy', 'Riverbank Reed beds', 'Flowering Stream Shrubs'],
  },
  {
    id: 'twilight_firefly_canopy',
    region: 'dinosaur_island',
    name: 'Twilight Firefly Canopy & Stream Grove',
    subtitle: 'Nocturnal woodland ecosystem with owls, fruit bats, crested porcupines, slender loris & civets',
    centerX: IX - 32,
    centerZ: IZ - 38,
    radius: 38,
    activityFocus: 'nocturnal',
    floraHighlights: ['Hollow Ancient Fig Trunk', 'Bioluminescent Firefly Ferns', 'Mossy Stream Logs'],
  },
  {
    id: 'golden_acacia_savanna',
    region: 'dinosaur_island',
    name: 'Golden Acacia Savanna & Kopje Outcrop',
    subtitle: 'Dry grassland & flat-top acacia ridge with Asiatic lions, cheetahs, blackbuck & savanna baboons',
    centerX: IX - 108,
    centerZ: IZ + 54,
    radius: 42,
    activityFocus: 'diurnal',
    floraHighlights: ['Flat-Top Umbrella Acacias', 'Golden Savanna Tussocks', 'Granite Kopje Outcrops'],
  },
  {
    id: 'tropical_rainforest_stream',
    region: 'dinosaur_island',
    name: 'Emerald Rainforest Stream & Hornbill Grove',
    subtitle: 'Dense tropical jungle around Crystal Lake with Asian elephants, great hornbills & Nilgiri langurs',
    centerX: IX + DINOSAUR_CRYSTAL_LAKE_CENTER.lx + 24,
    centerZ: IZ + DINOSAUR_CRYSTAL_LAKE_CENTER.lz - 12,
    radius: 46,
    activityFocus: 'both',
    floraHighlights: ['Giant Taro Elephant-Ear Palms', 'Cascading Jungle Vines', 'Emerald Stream Ferns'],
  },
  {
    id: 'arctic_ice_floe_fjord',
    region: 'snow',
    name: 'Arctic Ice Floe Fjord & Glacial Mirror Lake',
    subtitle: 'Snowy alpine sanctuary with polar bears, basking harp seals, surfacing whales, reindeer & arctic foxes',
    centerX: FROZEN_MIRROR_LAKE_CENTER.x,
    centerZ: FROZEN_MIRROR_LAKE_CENTER.z,
    radius: 56,
    activityFocus: 'both',
    floraHighlights: ['Floating Glacial Ice Floes', 'Snow-Capped Alpine Pines', 'Frost Crystal Ridges'],
  },
  {
    id: 'golden_cactus_dunes',
    region: 'desert',
    name: 'Golden Thar Cactus Dunes & Camel Caravan Trail',
    subtitle: 'Sunlit sand dunes & saguaro cactus garden with camel caravans, spiny-tailed lizards, fennec foxes & gazelles',
    centerX: DESERT_OASIS_CENTER.x - 18,
    centerZ: DESERT_OASIS_CENTER.z + 22,
    radius: 64,
    activityFocus: 'both',
    floraHighlights: ['Ribbed Saguaro Cacti', 'Prickly-Pear Cactus Clusters', 'Desert Agave & Date Palms'],
  },
] as const;

// ============================================================================
// DINOSAUR ISLAND WILDLIFE SPECIES (21 SPECIES ACROSS 4 NATURE SCENERIES — ZERO SNAKES!)
// ============================================================================
export const DINOSAUR_ISLAND_WILDLIFE_SPECIES: readonly BiomeWildlifeSpeciesSpec[] = [
  // --- Scenery 1: Sunlit River Glade & Banyan Canopy (Fig. 12.2 Left) ---
  {
    id: 'dino_peacock',
    name: 'Indian Peacock',
    scientificName: 'Pavo cristatus',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'peacock',
    activity: 'diurnal',
    count: 3,
    anchorX: IX - 64,
    anchorZ: IZ + 26,
    roamRadius: 14,
    walkSpeed: 1.5,
    scale: 1.15,
    primaryColor: 0x1d4ed8,
    secondaryColor: 0x10b981,
    accentColor: 0xfacc15,
  },
  {
    id: 'dino_spotted_deer',
    name: 'Spotted Chital Deer',
    scientificName: 'Axis axis',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'deer_antelope',
    activity: 'diurnal',
    count: 4,
    anchorX: IX - 56,
    anchorZ: IZ + 20,
    roamRadius: 18,
    walkSpeed: 2.3,
    scale: 1.15,
    primaryColor: 0xc27838,
    secondaryColor: 0xfef3c7,
    accentColor: 0x78350f,
  },
  {
    id: 'dino_bengal_tiger',
    name: 'Royal Bengal Tiger',
    scientificName: 'Panthera tigris tigris',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'big_cat',
    activity: 'both',
    count: 2,
    anchorX: IX - 46,
    anchorZ: IZ + 12,
    roamRadius: 16,
    walkSpeed: 2.1,
    scale: 1.25,
    primaryColor: 0xea580c,
    secondaryColor: 0x1c1917,
    accentColor: 0xfafaf9,
  },
  {
    id: 'dino_leopard',
    name: 'Indian Spotted Leopard',
    scientificName: 'Panthera pardus fusca',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'big_cat',
    activity: 'both',
    count: 2,
    anchorX: IX - 74,
    anchorZ: IZ + 16,
    roamRadius: 15,
    walkSpeed: 2.4,
    scale: 1.1,
    primaryColor: 0xd97706,
    secondaryColor: 0x292524,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_sloth_bear',
    name: 'Indian Sloth Bear',
    scientificName: 'Melursus ursinus',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'bear',
    activity: 'both',
    count: 2,
    anchorX: IX - 52,
    anchorZ: IZ + 30,
    roamRadius: 14,
    walkSpeed: 1.7,
    scale: 1.2,
    primaryColor: 0x1f2937,
    secondaryColor: 0x111827,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_gray_langur',
    name: 'Hanuman Gray Langur',
    scientificName: 'Semnopithecus entellus',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'primate',
    activity: 'diurnal',
    count: 3,
    anchorX: IX - 58,
    anchorZ: IZ + 8,
    roamRadius: 14,
    walkSpeed: 2.2,
    scale: 1.05,
    primaryColor: 0x9ca3af,
    secondaryColor: 0x374151,
    accentColor: 0xe5e7eb,
  },
  {
    id: 'dino_wild_rabbit',
    name: 'Indian Wild Hare',
    scientificName: 'Lepus nigricollis',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'small_mammal',
    activity: 'both',
    count: 3,
    anchorX: IX - 44,
    anchorZ: IZ + 24,
    roamRadius: 12,
    walkSpeed: 2.5,
    scale: 0.95,
    primaryColor: 0xa89078,
    secondaryColor: 0xf5f5f4,
    accentColor: 0x57534e,
  },
  {
    id: 'dino_forest_eagle',
    name: 'Crested Forest Eagle',
    scientificName: 'Nisaetus cirrhatus',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'bird_soaring',
    activity: 'diurnal',
    count: 2,
    anchorX: IX - 55,
    anchorZ: IZ + 18,
    roamRadius: 28,
    walkSpeed: 3.4,
    scale: 1.2,
    primaryColor: 0x451a03,
    secondaryColor: 0x78350f,
    accentColor: 0xfacc15,
    altitudeOffset: 16.0,
  },
  {
    id: 'dino_golden_oriole',
    name: 'Golden Oriole & River Kingfisher',
    scientificName: 'Oriolus kundoo',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'bird_perched',
    activity: 'diurnal',
    count: 4,
    anchorX: IX - 48,
    anchorZ: IZ + 28,
    roamRadius: 14,
    walkSpeed: 2.0,
    scale: 0.9,
    primaryColor: 0xfacc15,
    secondaryColor: 0x0284c7,
    accentColor: 0x1e293b,
  },

  // --- Scenery 2: Twilight Firefly Canopy & Stream Grove (Fig. 12.2 Right — ZERO SNAKES!) ---
  {
    id: 'dino_spotted_owl',
    name: 'Mottled Wood Owl',
    scientificName: 'Strix ocellata',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'owl',
    activity: 'nocturnal',
    count: 3,
    anchorX: IX - 28,
    anchorZ: IZ - 36,
    roamRadius: 12,
    walkSpeed: 1.4,
    scale: 1.1,
    primaryColor: 0x78553a,
    secondaryColor: 0xd6c5b3,
    accentColor: 0xfbbf24,
  },
  {
    id: 'dino_fruit_bat',
    name: 'Indian Flying Fox (Fruit Bat)',
    scientificName: 'Pteropus medius',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'bat',
    activity: 'nocturnal',
    count: 4,
    anchorX: IX - 32,
    anchorZ: IZ - 42,
    roamRadius: 22,
    walkSpeed: 3.6,
    scale: 1.05,
    primaryColor: 0x312e81,
    secondaryColor: 0x1e1b4b,
    accentColor: 0xf59e0b,
    altitudeOffset: 11.5,
  },
  {
    id: 'dino_crested_porcupine',
    name: 'Indian Crested Porcupine',
    scientificName: 'Hystrix indica',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'porcupine',
    activity: 'nocturnal',
    count: 3,
    anchorX: IX - 24,
    anchorZ: IZ - 32,
    roamRadius: 12,
    walkSpeed: 1.5,
    scale: 1.1,
    primaryColor: 0x27272a,
    secondaryColor: 0xfafaf9,
    accentColor: 0x71717a,
  },
  {
    id: 'dino_slender_loris',
    name: 'Gray Slender Loris',
    scientificName: 'Loris lydekkerianus',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'primate',
    activity: 'nocturnal',
    count: 2,
    anchorX: IX - 18,
    anchorZ: IZ - 40,
    roamRadius: 10,
    walkSpeed: 1.2,
    scale: 0.95,
    primaryColor: 0x8b6f4e,
    secondaryColor: 0xe7d5c0,
    accentColor: 0xf59e0b,
  },
  {
    id: 'dino_indian_civet',
    name: 'Small Indian Civet',
    scientificName: 'Viverricula indica',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'small_mammal',
    activity: 'nocturnal',
    count: 2,
    anchorX: IX - 26,
    anchorZ: IZ - 26,
    roamRadius: 14,
    walkSpeed: 2.0,
    scale: 1.05,
    primaryColor: 0x857462,
    secondaryColor: 0x27241d,
    accentColor: 0xe7e5e4,
  },
  {
    id: 'dino_mugger_crocodile',
    name: 'Mugger Stream Crocodile',
    scientificName: 'Crocodylus palustris',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'crocodile',
    activity: 'both',
    count: 2,
    anchorX: IX - 12,
    anchorZ: IZ - 28,
    roamRadius: 12,
    walkSpeed: 1.2,
    scale: 1.25,
    primaryColor: 0x365314,
    secondaryColor: 0x1a2e05,
    accentColor: 0xfacc15,
  },
  {
    id: 'dino_tree_frog',
    name: 'Golden Gliding Tree Frog',
    scientificName: 'Rhacophorus malabaricus',
    region: 'dinosaur_island',
    sceneryId: 'twilight_firefly_canopy',
    archetype: 'frog',
    activity: 'both',
    count: 3,
    anchorX: IX - 20,
    anchorZ: IZ - 24,
    roamRadius: 9,
    walkSpeed: 1.4,
    scale: 0.95,
    primaryColor: 0x65a30d,
    secondaryColor: 0xfacc15,
    accentColor: 0xef4444,
  },

  // --- Scenery 3: Golden Acacia Savanna & Kopje Outcrop (Chapter 12 Bottom-Left) ---
  {
    id: 'dino_asiatic_lion',
    name: 'Asiatic Pride Lion',
    scientificName: 'Panthera leo persica',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'big_cat',
    activity: 'both',
    count: 3,
    anchorX: IX - 110,
    anchorZ: IZ + 50,
    roamRadius: 18,
    walkSpeed: 2.1,
    scale: 1.28,
    primaryColor: 0xd99b43,
    secondaryColor: 0x5c3415,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_cheetah',
    name: 'Savanna Spotted Cheetah',
    scientificName: 'Acinonyx jubatus',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'big_cat',
    activity: 'diurnal',
    count: 2,
    anchorX: IX - 96,
    anchorZ: IZ + 60,
    roamRadius: 20,
    walkSpeed: 3.1,
    scale: 1.12,
    primaryColor: 0xf59e0b,
    secondaryColor: 0x1c1917,
    accentColor: 0xfef9c3,
  },
  {
    id: 'dino_blackbuck',
    name: 'Spiral-Horned Blackbuck Antelope',
    scientificName: 'Antilope cervicapra',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'deer_antelope',
    activity: 'diurnal',
    count: 4,
    anchorX: IX - 116,
    anchorZ: IZ + 64,
    roamRadius: 18,
    walkSpeed: 2.6,
    scale: 1.12,
    primaryColor: 0x443325,
    secondaryColor: 0xfafaf9,
    accentColor: 0x1c1917,
  },

  // --- Scenery 4: Emerald Rainforest Stream & Hornbill Grove (Chapter 12 Bottom-Right) ---
  {
    id: 'dino_asian_elephant',
    name: 'Rainforest Asian Elephant',
    scientificName: 'Elephas maximus',
    region: 'dinosaur_island',
    sceneryId: 'tropical_rainforest_stream',
    archetype: 'elephant',
    activity: 'both',
    count: 3,
    anchorX: IX + 56,
    anchorZ: IZ - 32,
    roamRadius: 18,
    walkSpeed: 1.7,
    scale: 1.35,
    primaryColor: 0x57534e,
    secondaryColor: 0x44403c,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_great_hornbill',
    name: 'Great Indian Hornbill',
    scientificName: 'Buceros bicornis',
    region: 'dinosaur_island',
    sceneryId: 'tropical_rainforest_stream',
    archetype: 'hornbill',
    activity: 'diurnal',
    count: 3,
    anchorX: IX + 66,
    anchorZ: IZ - 26,
    roamRadius: 16,
    walkSpeed: 2.2,
    scale: 1.15,
    primaryColor: 0x18181b,
    secondaryColor: 0xfacc15,
    accentColor: 0xfafaf9,
  },
  {
    id: 'dino_nilgiri_langur',
    name: 'Nilgiri Crested Langur',
    scientificName: 'Semnopithecus johnii',
    region: 'dinosaur_island',
    sceneryId: 'tropical_rainforest_stream',
    archetype: 'primate',
    activity: 'diurnal',
    count: 3,
    anchorX: IX + 50,
    anchorZ: IZ - 20,
    roamRadius: 14,
    walkSpeed: 2.0,
    scale: 1.1,
    primaryColor: 0x1c1917,
    secondaryColor: 0xe7d5c0,
    accentColor: 0xd97706,
  },

  // --- South Grand Gate & River Entrance Megafauna Greeting Herd (Visible immediately on entering Dinosaur Island!) ---
  {
    id: 'dino_river_hippopotamus',
    name: 'River Giant Hippopotamus',
    scientificName: 'Hippopotamus amphibius',
    region: 'dinosaur_island',
    sceneryId: 'sunlit_river_glade',
    archetype: 'hippo',
    activity: 'both',
    count: 4,
    anchorX: IX - 18,
    anchorZ: IZ + 162,
    roamRadius: 22,
    walkSpeed: 2.6,
    scale: 1.55,
    primaryColor: 0x52525b,
    secondaryColor: 0x71717a,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_greater_rhinoceros',
    name: 'Armored Greater Rhinoceros',
    scientificName: 'Rhinoceros unicornis',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'rhino',
    activity: 'both',
    count: 4,
    anchorX: IX + 24,
    anchorZ: IZ + 156,
    roamRadius: 24,
    walkSpeed: 3.1,
    scale: 1.62,
    primaryColor: 0x64748b,
    secondaryColor: 0x475569,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_entrance_lion_pride',
    name: 'Savanna Golden Lion Pride',
    scientificName: 'Panthera leo',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'big_cat',
    activity: 'both',
    count: 4,
    anchorX: IX - 26,
    anchorZ: IZ + 178,
    roamRadius: 24,
    walkSpeed: 3.4,
    scale: 1.42,
    primaryColor: 0xd99b43,
    secondaryColor: 0x5c3415,
    accentColor: 0xfef3c7,
  },
  {
    id: 'dino_reticulated_giraffe',
    name: 'Towering Reticulated Giraffe',
    scientificName: 'Giraffa camelopardalis',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'giraffe',
    activity: 'diurnal',
    count: 3,
    anchorX: IX + 34,
    anchorZ: IZ + 132,
    roamRadius: 26,
    walkSpeed: 2.8,
    scale: 1.65,
    primaryColor: 0xeab308,
    secondaryColor: 0x78350f,
    accentColor: 0xfef9c3,
  },
  {
    id: 'dino_plains_zebra',
    name: 'Striped Plains Zebra Herd',
    scientificName: 'Equus quagga',
    region: 'dinosaur_island',
    sceneryId: 'golden_acacia_savanna',
    archetype: 'zebra',
    activity: 'diurnal',
    count: 5,
    anchorX: IX - 36,
    anchorZ: IZ + 134,
    roamRadius: 26,
    walkSpeed: 3.8,
    scale: 1.32,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x18181b,
    accentColor: 0x3f3f46,
  },
  {
    id: 'dino_entrance_elephant_herd',
    name: 'Grand Avenue Tusker Elephant',
    scientificName: 'Loxodonta africana',
    region: 'dinosaur_island',
    sceneryId: 'tropical_rainforest_stream',
    archetype: 'elephant',
    activity: 'both',
    count: 3,
    anchorX: IX + 14,
    anchorZ: IZ + 122,
    roamRadius: 22,
    walkSpeed: 2.5,
    scale: 1.68,
    primaryColor: 0x57534e,
    secondaryColor: 0x44403c,
    accentColor: 0xfef3c7,
  },
] as const;

// ============================================================================
// SNOW BIOME WILDLIFE SPECIES (10 ARCTIC/ALPINE & ICE-AGE SPECIES — ZERO SNAKES!)
// Positioned across both Panimalai Iceland (-84, -74), Frozen Lake (-102, -58),
// AVS Snow Residence (-158, -140), and Frozen Mirror Lake (-196, -162)!
// ============================================================================
export const SNOW_BIOME_WILDLIFE_SPECIES: readonly BiomeWildlifeSpeciesSpec[] = [
  {
    id: 'snow_polar_bear',
    name: 'Arctic Polar Bear & Cub',
    scientificName: 'Ursus maritimus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'bear',
    activity: 'both',
    count: 3,
    anchorX: FROZEN_MIRROR_LAKE_CENTER.x - 10,
    anchorZ: FROZEN_MIRROR_LAKE_CENTER.z + 6,
    roamRadius: 16,
    walkSpeed: 2.4,
    scale: 1.48,
    primaryColor: 0xf8fafc,
    secondaryColor: 0xe2e8f0,
    accentColor: 0x0f172a,
  },
  {
    id: 'snow_panimalai_polar_bear',
    name: 'Panimalai Glacier Polar Bear',
    scientificName: 'Ursus maritimus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'bear',
    activity: 'both',
    count: 3,
    anchorX: -88,
    anchorZ: -64,
    roamRadius: 18,
    walkSpeed: 2.5,
    scale: 1.52,
    primaryColor: 0xffffff,
    secondaryColor: 0xe2e8f0,
    accentColor: 0x0f172a,
  },
  {
    id: 'snow_woolly_mammoth',
    name: 'Colossal Ice-Age Woolly Mammoth',
    scientificName: 'Mammuthus primigenius',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'mammoth',
    activity: 'both',
    count: 3,
    anchorX: -96,
    anchorZ: -78,
    roamRadius: 22,
    walkSpeed: 2.2,
    scale: 1.75,
    primaryColor: 0x5c3a21,
    secondaryColor: 0x3f2614,
    accentColor: 0xfef3c7,
  },
  {
    id: 'snow_woolly_rhino',
    name: 'Glacial Woolly Rhinoceros',
    scientificName: 'Coelodonta antiquitatis',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'rhino',
    activity: 'both',
    count: 3,
    anchorX: -148,
    anchorZ: -154,
    roamRadius: 20,
    walkSpeed: 2.7,
    scale: 1.55,
    primaryColor: 0x6b4c35,
    secondaryColor: 0x4a3322,
    accentColor: 0xfef3c7,
  },
  {
    id: 'snow_arctic_seal',
    name: 'Ice-Floe Harp Seal',
    scientificName: 'Pagophilus groenlandicus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'seal',
    activity: 'diurnal',
    count: 4,
    anchorX: FROZEN_MIRROR_LAKE_CENTER.x + 8,
    anchorZ: FROZEN_MIRROR_LAKE_CENTER.z - 4,
    roamRadius: 14,
    walkSpeed: 1.8,
    scale: 1.25,
    primaryColor: 0x94a3b8,
    secondaryColor: 0xcbd5e1,
    accentColor: 0x0f172a,
  },
  {
    id: 'snow_emperor_penguin',
    name: 'Antarctic & Alpine Emperor Penguin Colony',
    scientificName: 'Aptenodytes forsteri',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'penguin',
    activity: 'both',
    count: 6,
    anchorX: -100,
    anchorZ: -58,
    roamRadius: 16,
    walkSpeed: 2.3,
    scale: 1.22,
    primaryColor: 0x0f172a,
    secondaryColor: 0xf8fafc,
    accentColor: 0xf59e0b,
  },
  {
    id: 'snow_arctic_whale',
    name: 'Arctic Bowhead Whale',
    scientificName: 'Balaena mysticetus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'whale',
    activity: 'both',
    count: 2,
    anchorX: FROZEN_MIRROR_LAKE_CENTER.x + 14,
    anchorZ: FROZEN_MIRROR_LAKE_CENTER.z - 12,
    roamRadius: 14,
    walkSpeed: 2.0,
    scale: 1.55,
    primaryColor: 0x1e293b,
    secondaryColor: 0xf1f5f9,
    accentColor: 0x38bdf8,
    inWater: true,
  },
  {
    id: 'snow_reindeer',
    name: 'Alpine Snow Caribou (Reindeer) Herd',
    scientificName: 'Rangifer tarandus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'deer_antelope',
    activity: 'both',
    count: 5,
    anchorX: SNOW_VILLAGE_CENTER.x + 10,
    anchorZ: SNOW_VILLAGE_CENTER.z - 12,
    roamRadius: 22,
    walkSpeed: 3.2,
    scale: 1.35,
    primaryColor: 0x856d57,
    secondaryColor: 0xf1f5f9,
    accentColor: 0x451a03,
  },
  {
    id: 'snow_arctic_wolf',
    name: 'White Tundra Wolf Pack',
    scientificName: 'Canis lupus arctos',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'big_cat',
    activity: 'both',
    count: 4,
    anchorX: -116,
    anchorZ: -96,
    roamRadius: 22,
    walkSpeed: 3.6,
    scale: 1.24,
    primaryColor: 0xe2e8f0,
    secondaryColor: 0x94a3b8,
    accentColor: 0xfacc15,
  },
  {
    id: 'snow_arctic_fox',
    name: 'White Arctic Snow Fox',
    scientificName: 'Vulpes lagopus',
    region: 'snow',
    sceneryId: 'arctic_ice_floe_fjord',
    archetype: 'small_mammal',
    activity: 'both',
    count: 4,
    anchorX: FROZEN_MIRROR_LAKE_CENTER.x - 18,
    anchorZ: FROZEN_MIRROR_LAKE_CENTER.z - 14,
    roamRadius: 18,
    walkSpeed: 3.3,
    scale: 1.15,
    primaryColor: 0xffffff,
    secondaryColor: 0xe2e8f0,
    accentColor: 0x1e293b,
  },
] as const;

// ============================================================================
// DESERT BIOME WILDLIFE SPECIES (8 GOLDEN THAR & SAHARA SPECIES — ZERO SNAKES!)
// Widely spread across the entire Thar Golden Desert expanse (x: -345..-172, z: 56..224)
// so every dune ridge, oasis rim, pyramid trail & outer desert plain feels alive & spacious!
// ============================================================================
export const DESERT_BIOME_WILDLIFE_SPECIES: readonly BiomeWildlifeSpeciesSpec[] = [
  {
    id: 'desert_camel_caravan',
    name: 'Golden Thar Dromedary Camel Caravan',
    scientificName: 'Camelus dromedarius',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'camel',
    activity: 'both',
    count: 5,
    anchorX: -186,
    anchorZ: 74,
    roamRadius: 28,
    walkSpeed: 2.6,
    scale: 1.52,
    primaryColor: 0xd99b4e,
    secondaryColor: 0xb47632,
    accentColor: 0x78350f,
  },
  {
    id: 'desert_pyramid_camels',
    name: 'Pyramid Dune Camel Herd',
    scientificName: 'Camelus dromedarius',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'camel',
    activity: 'both',
    count: 3,
    anchorX: -318,
    anchorZ: 134,
    roamRadius: 28,
    walkSpeed: 2.5,
    scale: 1.48,
    primaryColor: 0xc88a3e,
    secondaryColor: 0x9c6224,
    accentColor: 0x78350f,
  },
  {
    id: 'desert_arabian_oryx',
    name: 'Long-Horned Desert Oryx Antelope',
    scientificName: 'Oryx leucoryx',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'deer_antelope',
    activity: 'both',
    count: 4,
    anchorX: -188,
    anchorZ: 168,
    roamRadius: 28,
    walkSpeed: 3.4,
    scale: 1.38,
    primaryColor: 0xf8fafc,
    secondaryColor: 0x27272a,
    accentColor: 0x18181b,
  },
  {
    id: 'desert_ostrich_flock',
    name: 'Running Desert Ostrich Flock',
    scientificName: 'Struthio camelus',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'ostrich',
    activity: 'diurnal',
    count: 4,
    anchorX: -262,
    anchorZ: 72,
    roamRadius: 30,
    walkSpeed: 4.1,
    scale: 1.45,
    primaryColor: 0x1c1917,
    secondaryColor: 0xfafaf9,
    accentColor: 0xfbbf24,
  },
  {
    id: 'desert_spiny_lizard',
    name: 'Spiny-Tailed Desert Monitor Lizard',
    scientificName: 'Saara hardwickii',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'reptile_lizard',
    activity: 'diurnal',
    count: 4,
    anchorX: -282,
    anchorZ: 158,
    roamRadius: 20,
    walkSpeed: 2.6,
    scale: 1.25,
    primaryColor: 0xc29353,
    secondaryColor: 0x855c28,
    accentColor: 0xfef08a,
  },
  {
    id: 'desert_fennec_fox',
    name: 'Desert Fennec Sand Fox',
    scientificName: 'Vulpes zerda',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'small_mammal',
    activity: 'both',
    count: 4,
    anchorX: -232,
    anchorZ: 90,
    roamRadius: 22,
    walkSpeed: 3.5,
    scale: 1.18,
    primaryColor: 0xf3d5a5,
    secondaryColor: 0xd6a562,
    accentColor: 0x1c1917,
  },
  {
    id: 'desert_chinkara_gazelle',
    name: 'Thar Chinkara Desert Gazelle Herd',
    scientificName: 'Gazella bennettii',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'deer_antelope',
    activity: 'both',
    count: 5,
    anchorX: -302,
    anchorZ: 206,
    roamRadius: 30,
    walkSpeed: 3.7,
    scale: 1.32,
    primaryColor: 0xc88d51,
    secondaryColor: 0xfef3c7,
    accentColor: 0x292524,
  },
  {
    id: 'desert_meerkat_mob',
    name: 'Desert Dune Meerkat Sentinel Mob',
    scientificName: 'Suricata suricatta',
    region: 'desert',
    sceneryId: 'golden_cactus_dunes',
    archetype: 'small_mammal',
    activity: 'diurnal',
    count: 5,
    anchorX: -230,
    anchorZ: 202,
    roamRadius: 18,
    walkSpeed: 3.2,
    scale: 1.12,
    primaryColor: 0xd4a373,
    secondaryColor: 0x7f5539,
    accentColor: 0x1c1917,
  },
] as const;

export const ALL_BIOME_WILDLIFE_SPECIES: readonly BiomeWildlifeSpeciesSpec[] = [
  ...DINOSAUR_ISLAND_WILDLIFE_SPECIES,
  ...SNOW_BIOME_WILDLIFE_SPECIES,
  ...DESERT_BIOME_WILDLIFE_SPECIES,
] as const;

/**
 * Classifies whether a species is actively moving/foraging at a given hour of the day
 * (matching Fig. 12.2: diurnal active during day, nocturnal active during night, both active 24h).
 */
export function isSpeciesActiveAtHour(activity: ActivityPeriod, timeHours: number): boolean {
  const isNight = timeHours < 6.0 || timeHours >= 18.5;
  if (activity === 'both') return true;
  if (activity === 'nocturnal') return isNight;
  return !isNight;
}

/**
 * Creates initial deterministic wildlife actors for a specific biome region.
 */
export function createBiomeWildlifeActors(
  region: BiomeWildlifeRegion,
  timeHours = 10.5
): BiomeWildlifeActor[] {
  const specs = ALL_BIOME_WILDLIFE_SPECIES.filter((s) => s.region === region);
  const actors: BiomeWildlifeActor[] = [];

  for (let sIdx = 0; sIdx < specs.length; sIdx++) {
    const spec = specs[sIdx];
    for (let i = 0; i < spec.count; i++) {
      const angle = (i / Math.max(1, spec.count)) * Math.PI * 2 + sIdx * 0.73;
      const dist = spec.archetype === 'camel'
        ? i * 4.8 // Caravan formation for desert camels!
        : (0.35 + (i % 3) * 0.25) * spec.roamRadius;
      const x = spec.anchorX + Math.cos(angle) * dist;
      const z = spec.anchorZ + Math.sin(angle) * dist;
      const baseGroundY = groundHeightAt(x, z);
      const y = spec.inWater
        ? Math.max(WATER_LEVEL + 0.1, baseGroundY + 0.12)
        : Math.max(WATER_LEVEL + 0.12, baseGroundY) + (spec.altitudeOffset ?? 0);

      actors.push({
        uid: `${spec.id}_${i}`,
        speciesId: spec.id,
        name: spec.name,
        region: spec.region,
        sceneryId: spec.sceneryId,
        archetype: spec.archetype,
        activity: spec.activity,
        x,
        y,
        z,
        homeX: spec.anchorX,
        homeZ: spec.anchorZ,
        roamRadius: spec.roamRadius,
        heading: angle + Math.PI * 0.5,
        speed: spec.walkSpeed,
        scale: spec.scale * (i === 1 && spec.count >= 2 ? 0.78 : 1.0), // Include juvenile/cub scale on 2nd animal!
        phase: sIdx * 1.37 + i * 2.09,
        altitudeOffset: spec.altitudeOffset ?? 0,
        inWater: Boolean(spec.inWater),
        isActiveNow: isSpeciesActiveAtHour(spec.activity, timeHours),
      });
    }
  }
  return actors;
}

/**
 * Steps a biome's wildlife actors forward in time with smooth, zero-GC orbital/caravan paths
 * and day/night activity transitions.
 */
export function stepBiomeWildlifeActors(
  actors: BiomeWildlifeActor[],
  elapsed: number,
  timeHours = 12.0
): void {
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    const active = isSpeciesActiveAtHour(a.activity, timeHours);
    a.isActiveNow = active;

    // Animals run and roam actively across organic figure-8 / curved trails (no stiff slow circles!)
    const speedFactor = active ? 1.0 : 0.52;
    const angularRate = (a.speed * 0.24 * speedFactor) / Math.max(6, a.roamRadius * 0.42);
    const orbitAngle = elapsed * angularRate + a.phase;

    if (a.archetype === 'camel') {
      // Single-file camel caravan trekking smoothly along a figure-8 dune ridge loop
      const caravanT = elapsed * 0.24 + a.phase * 0.35;
      const nx = a.homeX + Math.cos(caravanT) * a.roamRadius;
      const nz = a.homeZ + Math.sin(caravanT * 0.5) * (a.roamRadius * 0.6);
      const dx = nx - a.x;
      const dz = nz - a.z;
      if (dx * dx + dz * dz > 1e-5) {
        a.heading = Math.atan2(dx, dz);
      }
      a.x = nx;
      a.z = nz;
      a.y = Math.max(WATER_LEVEL + 0.15, groundHeightAt(nx, nz));
      continue;
    }

    const r = a.roamRadius * (0.55 + 0.35 * Math.sin(elapsed * 0.45 + a.phase));
    const nx = a.homeX + Math.cos(orbitAngle) * r;
    const nz = a.homeZ + Math.sin(orbitAngle) * r + Math.sin(orbitAngle * 2.0) * (a.roamRadius * 0.22);
    const tangentX = -Math.sin(orbitAngle) * r;
    const tangentZ = Math.cos(orbitAngle) * r + Math.cos(orbitAngle * 2.0) * 2.0 * (a.roamRadius * 0.22);
    a.heading = Math.atan2(tangentX, tangentZ);
    a.x = nx;
    a.z = nz;

    const gY = groundHeightAt(nx, nz);
    if (a.altitudeOffset > 0) {
      a.y = Math.max(WATER_LEVEL + 1.0, gY) + a.altitudeOffset + Math.sin(elapsed * 1.6 + a.phase) * 1.2;
    } else if (a.inWater) {
      a.y = Math.max(WATER_LEVEL + 0.08, gY + 0.08) + Math.sin(elapsed * 1.8 + a.phase) * 0.16;
    } else {
      a.y = Math.max(WATER_LEVEL + 0.12, gY);
    }
  }
}
