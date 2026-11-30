import type { SeasonType, WeatherType } from './types';

const DINO_ISLAND_CX = 560;
const DINO_ISLAND_CZ = 195;
const WILDLIFE_ISLAND_CX = 725;
const WILDLIFE_ISLAND_CZ = -155;

export type MigrationGroupKey =
  | 'apex_carnivores'
  | 'pack_predators'
  | 'sauropod_herds'
  | 'armored_grazers'
  | 'aquatic_hunters';

export type WildlifeMigrationZoneId =
  | 'savanna_plains'
  | 'emerald_lagoon'
  | 'jungle_canopy'
  | 'highland_ridge';

export interface MigrationHabitatTarget {
  zoneId: string;
  zoneName: string;
  worldX: number;
  worldZ: number;
  radius: number;
  reason: string;
  speedMultiplier: number;
}

export interface SeasonalMigrationSummary {
  season: SeasonType;
  weather: WeatherType;
  active: boolean;
  headline: string;
  detail: string;
  primaryHerbivoreZone: string;
  primaryPredatorZone: string;
  weatherModifierLabel: string;
}

/**
 * Named ecological habitat zones on Vana Wildlife Sanctuary Island
 * between which real-world animal herds migrate as seasons and weather shift.
 */
export const WILDLIFE_MIGRATION_ZONES: Record<
  WildlifeMigrationZoneId,
  { id: WildlifeMigrationZoneId; name: string; localX: number; localZ: number; radius: number }
> = {
  savanna_plains: {
    id: 'savanna_plains',
    name: 'Golden Savanna Plains',
    localX: -48,
    localZ: 18,
    radius: 30,
  },
  emerald_lagoon: {
    id: 'emerald_lagoon',
    name: 'Emerald Watering Lagoon',
    localX: -8,
    localZ: -6,
    radius: 26,
  },
  jungle_canopy: {
    id: 'jungle_canopy',
    name: 'Sheltered Jungle Canopy',
    localX: 48,
    localZ: -20,
    radius: 28,
  },
  highland_ridge: {
    id: 'highland_ridge',
    name: 'Northern Highland Ridge',
    localX: 6,
    localZ: -52,
    radius: 24,
  },
};

const DINO_HABITAT_ANCHORS = [
  { id: 'raptor_cage', name: 'Velociraptor Enclosure Cage', localX: -122, localZ: -86, radius: 42 },
  { id: 'trex_paddock', name: 'T-Rex Apex Paddock', localX: 112, localZ: 88, radius: 46 },
  { id: 'herbivore_sanctuary', name: 'Herbivore Valley Sanctuary', localX: -36, localZ: 108, radius: 48 },
  { id: 'spino_lagoon', name: 'Spinosaurus & Lake Lagoon', localX: 118, localZ: -84, radius: 44 },
  { id: 'highland_predators', name: 'Northern Highland Predator Zone', localX: -12, localZ: -116, radius: 44 },
] as const;

const DINO_HABITAT_BY_ID = new Map(
  DINO_HABITAT_ANCHORS.map((enc) => [enc.id, enc])
);

const PACK_PREDATOR_IDS = new Set(['raptor', 'dilo', 'carno', 'allosaurus', 'babytrex']);
const AQUATIC_HUNTER_IDS = new Set(['spino', 'baryonyx', 'dimetrodon']);
const SAUROPOD_IDS = new Set(['brachio', 'diplodocus', 'para', 'corytho', 'gallimimus']);

function isRainOrStormWeather(weather: WeatherType): boolean {
  return (
    weather === 'rain' ||
    weather === 'heavy_rain' ||
    weather === 'thunderstorm' ||
    weather === 'ferocious_rain' ||
    weather === 'flood' ||
    weather === 'tsunami'
  );
}

export function classifyDinosaurMigrationGroup(
  speciesId: string,
  diet: 'herbivore' | 'carnivore'
): MigrationGroupKey {
  if (AQUATIC_HUNTER_IDS.has(speciesId)) return 'aquatic_hunters';
  if (diet === 'carnivore') {
    return PACK_PREDATOR_IDS.has(speciesId) ? 'pack_predators' : 'apex_carnivores';
  }
  return SAUROPOD_IDS.has(speciesId) ? 'sauropod_herds' : 'armored_grazers';
}

/**
 * Resolves the target Dinosaur Island habitat/paddock ('cage') for a dinosaur group
 * based on the live in-game season and weather conditions.
 */
export function resolveDinoSeasonalHabitatTarget(
  group: MigrationGroupKey,
  season: SeasonType,
  weather: WeatherType
): MigrationHabitatTarget {
  const isStormOrRain = isRainOrStormWeather(weather);
  const isColdOrSnow = season === 'winter' || weather === 'snow';
  const isFoggy = weather === 'fog';

  let paddockId: (typeof DINO_HABITAT_ANCHORS)[number]['id'] = 'herbivore_sanctuary';
  let reason = 'Seasonal foraging migration';
  let speedMultiplier = 1.0;

  if (isStormOrRain) {
    speedMultiplier = 1.18;
    if (group === 'sauropod_herds' || group === 'armored_grazers') {
      paddockId = 'herbivore_sanctuary';
      reason = 'Sheltering in dense fern valley during rain';
    } else if (group === 'aquatic_hunters') {
      paddockId = 'spino_lagoon';
      reason = 'Thriving along rain-swollen lagoon channels';
    } else if (group === 'pack_predators') {
      paddockId = 'raptor_cage';
      reason = 'Taking cover near western ridge timber';
    } else {
      paddockId = 'highland_predators';
      reason = 'Seeking high basalt ground above storm runoff';
    }
  } else if (isColdOrSnow) {
    speedMultiplier = 0.92;
    if (group === 'sauropod_herds') {
      paddockId = 'spino_lagoon';
      reason = 'Winter migration to warm Crystal Lake basin';
    } else if (group === 'armored_grazers') {
      paddockId = 'herbivore_sanctuary';
      reason = 'Huddling in sheltered southern conifer meadows';
    } else if (group === 'pack_predators') {
      paddockId = 'trex_paddock';
      reason = 'Winter hunt near warm volcanic canyon vents';
    } else if (group === 'aquatic_hunters') {
      paddockId = 'spino_lagoon';
      reason = 'Warming in geothermal lagoon waters';
    } else {
      paddockId = 'trex_paddock';
      reason = 'Holding geothermal canyon territory in winter';
    }
  } else if (season === 'spring') {
    speedMultiplier = 1.08;
    if (group === 'sauropod_herds') {
      paddockId = 'herbivore_sanctuary';
      reason = 'Spring blossom grazing in Herbivore Valley';
    } else if (group === 'armored_grazers') {
      paddockId = 'spino_lagoon';
      reason = 'Spring watering migration to Crystal Lake shores';
    } else if (group === 'pack_predators') {
      paddockId = 'raptor_cage';
      reason = 'Spring scouting across West Raptor Ridge';
    } else if (group === 'aquatic_hunters') {
      paddockId = 'spino_lagoon';
      reason = 'Spring river fishing near Spinosaurus Lagoon';
    } else {
      paddockId = 'trex_paddock';
      reason = 'Spring territorial patrol in T-Rex Canyon';
    }
  } else if (season === 'summer') {
    speedMultiplier = 1.12;
    if (group === 'sauropod_herds') {
      paddockId = 'spino_lagoon';
      reason = 'Summer cooling migration to Crystal Lake & rivers';
    } else if (group === 'armored_grazers') {
      paddockId = 'raptor_cage';
      reason = 'Summer migration to shaded western river ferns';
    } else if (group === 'pack_predators') {
      paddockId = 'highland_predators';
      reason = 'Summer pursuit across northern basalt highlands';
    } else if (group === 'aquatic_hunters') {
      paddockId = 'spino_lagoon';
      reason = 'Basking along sun-drenched lagoon banks';
    } else {
      paddockId = 'trex_paddock';
      reason = 'Apex canyon patrol under summer sun';
    }
  } else {
    speedMultiplier = 1.15;
    if (group === 'sauropod_herds') {
      paddockId = 'highland_predators';
      reason = 'Autumn highland conifer migration';
    } else if (group === 'armored_grazers') {
      paddockId = 'herbivore_sanctuary';
      reason = 'Autumn migration to southern valley meadows';
    } else if (group === 'pack_predators') {
      paddockId = 'raptor_cage';
      reason = 'Autumn pack stalking along western river crossings';
    } else if (group === 'aquatic_hunters') {
      paddockId = 'trex_paddock';
      reason = 'Autumn river-bend patrol toward southern canyon';
    } else {
      paddockId = 'highland_predators';
      reason = 'Autumn apex trek to northern basalt ridge';
    }
  }

  if (isFoggy) {
    speedMultiplier *= 0.88;
  }

  const enc = DINO_HABITAT_BY_ID.get(paddockId) ?? DINO_HABITAT_ANCHORS[2];
  return {
    zoneId: enc.id,
    zoneName: enc.name,
    worldX: DINO_ISLAND_CX + enc.localX,
    worldZ: DINO_ISLAND_CZ + enc.localZ,
    radius: enc.radius + 14,
    reason,
    speedMultiplier,
  };
}

/**
 * Resolves the target Vana Wildlife Sanctuary Island habitat for a normal wildlife species
 * based on live in-game season and weather conditions.
 */
export function resolveWildlifeSeasonalZone(
  speciesId: string,
  season: SeasonType,
  weather: WeatherType
): MigrationHabitatTarget {
  const isStormOrRain = isRainOrStormWeather(weather);
  const isColdOrSnow = season === 'winter' || weather === 'snow';
  const isPredator =
    speciesId === 'african_lion' ||
    speciesId === 'bengal_tiger' ||
    speciesId === 'black_panther' ||
    speciesId === 'timber_wolf' ||
    speciesId === 'grizzly_bear';
  const isAquatic = speciesId === 'nile_crocodile' || speciesId === 'pink_flamingo';

  let zoneId: WildlifeMigrationZoneId = 'savanna_plains';
  let reason = 'Seasonal safari migration';
  let speedMultiplier = 1.0;

  if (isAquatic) {
    zoneId = 'emerald_lagoon';
    reason = 'Gathering around Emerald Watering Lagoon';
  } else if (isStormOrRain) {
    zoneId = 'jungle_canopy';
    reason = 'Seeking dense canopy shelter from rain';
    speedMultiplier = 1.16;
  } else if (isColdOrSnow) {
    zoneId = isPredator ? 'highland_ridge' : 'jungle_canopy';
    reason = isPredator
      ? 'Winter stalking along sheltered northern ridge'
      : 'Winter herd shelter inside warm jungle glades';
    speedMultiplier = 0.92;
  } else if (season === 'summer') {
    zoneId = isPredator ? 'savanna_plains' : 'emerald_lagoon';
    reason = isPredator
      ? 'Summer savanna pride patrol'
      : 'Summer herd migration to Emerald Watering Lagoon';
    speedMultiplier = 1.12;
  } else if (season === 'autumn') {
    zoneId = isPredator ? 'jungle_canopy' : 'savanna_plains';
    reason = isPredator
      ? 'Autumn stealth prowl along jungle fringe'
      : 'Autumn grazing trek across golden savanna grass';
    speedMultiplier = 1.1;
  } else {
    zoneId = 'savanna_plains';
    reason = 'Spring blossom savanna grazing & watering migration';
    speedMultiplier = 1.06;
  }

  const z = WILDLIFE_MIGRATION_ZONES[zoneId];
  return {
    zoneId: z.id,
    zoneName: z.name,
    worldX: WILDLIFE_ISLAND_CX + z.localX,
    worldZ: WILDLIFE_ISLAND_CZ + z.localZ,
    radius: z.radius,
    reason,
    speedMultiplier,
  };
}

/**
 * Produces a concise human-readable HUD telemetry summary of active seasonal migrations
 * across both Dinosaur Island and Vana Wildlife Sanctuary Island.
 */
export function buildSeasonalMigrationSummary(
  season: SeasonType,
  weather: WeatherType,
  scope: 'dinosaur_island' | 'wildlife_island' = 'dinosaur_island'
): SeasonalMigrationSummary {
  const weatherLabels: Record<WeatherType, string> = {
    clear: 'Clear Skies',
    breeze: 'Gentle Breeze',
    cloudy: 'Overcast Drift',
    fog: 'Misty Cautious Trek',
    rain: 'Monsoon Rain Shelter',
    heavy_rain: 'Heavy Rain Refuge',
    thunderstorm: 'Storm Refuge Shift',
    ferocious_rain: 'Cyclone Shelter Trek',
    flood: 'High-Ground Migration',
    tsunami: 'Highland Evacuation',
    snow: 'Winter Snow Drift',
  };

  if (scope === 'wildlife_island') {
    const herb = resolveWildlifeSeasonalZone('savanna_elephant', season, weather);
    const pred = resolveWildlifeSeasonalZone('african_lion', season, weather);
    const seasonTitle = season.charAt(0).toUpperCase() + season.slice(1);
    return {
      season,
      weather,
      active: true,
      headline: `${seasonTitle} Wildlife Migration`,
      detail: `Herds moving to ${herb.zoneName}; predators patrolling ${pred.zoneName}.`,
      primaryHerbivoreZone: herb.zoneName,
      primaryPredatorZone: pred.zoneName,
      weatherModifierLabel: weatherLabels[weather],
    };
  }

  const herb = resolveDinoSeasonalHabitatTarget('sauropod_herds', season, weather);
  const pred = resolveDinoSeasonalHabitatTarget('pack_predators', season, weather);
  const seasonTitle = season.charAt(0).toUpperCase() + season.slice(1);
  return {
    season,
    weather,
    active: true,
    headline: `${seasonTitle} Dinosaur Migration`,
    detail: `Sauropods shifting toward ${herb.zoneName}; raptors & carnivores tracking ${pred.zoneName}.`,
    primaryHerbivoreZone: herb.zoneName,
    primaryPredatorZone: pred.zoneName,
    weatherModifierLabel: weatherLabels[weather],
  };
}
