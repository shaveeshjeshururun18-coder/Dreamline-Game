import { z } from 'zod';
import type {
  BoyOutfitId,
  DayCyclePreference,
  GameSettings,
  GraphicsQuality,
  HomeDecorStyle,
  PostcardRecord,
  RegionId,
  SaveData,
  SeasonType,
  SizeMode,
  TimePeriod,
  TransportMode,
  WeatherType,
} from './types';

export const CURRENT_SAVE_SCHEMA_VERSION = 2;

export const DEFAULT_GAME_SETTINGS: GameSettings = {
  graphicsQuality: 'high',
  resolutionScale: 1.0,
  mouseSensitivity: 1.0,
  cameraSensitivity: 1.0,
  soundVolume: 0.72,
  musicVolume: 0.55,
  muted: false,
  brightness: 1.05,
  dayCycleMode: 'slow',
};

const GRAPHICS_QUALITIES = ['low', 'medium', 'high', 'ultra'] as const satisfies readonly GraphicsQuality[];
const DAY_CYCLE_MODES = ['dynamic', 'slow', 'frozen'] as const satisfies readonly DayCyclePreference[];
const WEATHER_TYPES = [
  'clear',
  'breeze',
  'cloudy',
  'fog',
  'rain',
  'heavy_rain',
  'thunderstorm',
  'ferocious_rain',
  'flood',
  'tsunami',
  'snow',
] as const satisfies readonly WeatherType[];
const TRANSPORT_MODES = ['walk', 'bicycle', 'skateboard'] as const satisfies readonly TransportMode[];
const SEASON_TYPES = ['spring', 'summer', 'autumn', 'winter'] as const satisfies readonly SeasonType[];
const SIZE_MODES = ['auto', 'giant', 'small'] as const satisfies readonly SizeMode[];
const REGION_IDS = [
  'coastal',
  'snow',
  'sakura',
  'countryside',
  'lake_camp',
  'desert',
  'airport',
] as const satisfies readonly RegionId[];
const TIME_PERIODS = [
  'morning',
  'afternoon',
  'golden',
  'sunset',
  'evening',
  'night',
] as const satisfies readonly TimePeriod[];
const BOY_OUTFITS = [
  'navy_jacket',
  'coastal_tee',
  'winter_parka',
  'igloo_man',
  'alan_grant',
] as const satisfies readonly BoyOutfitId[];
const HOME_DECOR_STYLES = [
  'warm_wood',
  'coastal_breeze',
  'botanical',
] as const satisfies readonly HomeDecorStyle[];

function clampNumber(value: unknown, min: number, max: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.max(min, Math.min(max, value));
}

function finiteNumberSchema(min: number, max: number, fallback: number) {
  return z.preprocess((v) => clampNumber(v, min, max, fallback), z.number().finite().min(min).max(max));
}

export const GameSettingsSchema = z.object({
  graphicsQuality: z.enum(GRAPHICS_QUALITIES).catch(DEFAULT_GAME_SETTINGS.graphicsQuality),
  resolutionScale: finiteNumberSchema(0.6, 1.0, DEFAULT_GAME_SETTINGS.resolutionScale),
  mouseSensitivity: finiteNumberSchema(0.3, 2.0, DEFAULT_GAME_SETTINGS.mouseSensitivity),
  cameraSensitivity: finiteNumberSchema(0.3, 2.0, DEFAULT_GAME_SETTINGS.cameraSensitivity),
  soundVolume: finiteNumberSchema(0, 1, DEFAULT_GAME_SETTINGS.soundVolume),
  musicVolume: finiteNumberSchema(0, 1, DEFAULT_GAME_SETTINGS.musicVolume),
  muted: z.boolean().catch(DEFAULT_GAME_SETTINGS.muted),
  brightness: finiteNumberSchema(0.75, 1.35, DEFAULT_GAME_SETTINGS.brightness),
  dayCycleMode: z.enum(DAY_CYCLE_MODES).catch(DEFAULT_GAME_SETTINGS.dayCycleMode),
});

const CampingStateSchema = z.object({
  tentPitched: z.boolean().catch(false),
  fireLit: z.boolean().catch(false),
  mealsCooked: finiteNumberSchema(0, 100000, 0),
  nightsCamped: finiteNumberSchema(0, 100000, 0),
});

const HomeStateSchema = z.object({
  outfit: z.enum(BOY_OUTFITS).catch('navy_jacket'),
  decorStyle: z.enum(HOME_DECOR_STYLES).catch('warm_wood'),
  fairyLightsOn: z.boolean().catch(true),
  mealsPrepared: finiteNumberSchema(0, 100000, 0),
});

const CompanionMemorySchema = z.object({
  visitedRegions: z
    .array(z.enum(REGION_IDS))
    .max(32)
    .catch([]),
  trainRides: finiteNumberSchema(0, 100000, 0),
  busRides: finiteNumberSchema(0, 100000, 0),
  boatRides: finiteNumberSchema(0, 100000, 0),
  campingNights: finiteNumberSchema(0, 100000, 0),
  homeVisits: finiteNumberSchema(0, 100000, 0),
  snowSculpturesBuilt: finiteNumberSchema(0, 100000, 0).optional(),
  memoriesLog: z.array(z.string().max(240)).max(80).catch([]),
  spokenIds: z.array(z.string().max(120)).max(240).catch([]),
});

const DigitalTrainTicketSchema = z.object({
  ticketId: z.string().min(1).max(80),
  routePlanId: z.string().min(1).max(80),
  operatorName: z.string().max(120),
  trainName: z.string().max(120),
  trainNumber: z.string().max(40),
  ticketClass: z.string().max(60),
  carriageNumber: z.string().max(40),
  seatNumber: z.string().max(40),
  travelDate: z.string().max(60),
  departureTime: z.string().max(40),
  estimatedArrivalTime: z.string().max(40),
  originStationIndex: z.number().int().min(0).max(64),
  originStationId: z.string().max(80),
  originName: z.string().max(120),
  originTamilName: z.string().max(120),
  destinationStationIndex: z.number().int().min(0).max(64),
  destinationStationId: z.string().max(80),
  destinationName: z.string().max(120),
  destinationTamilName: z.string().max(120),
  selectedStopIndices: z.array(z.number().int().min(0).max(64)).max(64),
  intermediateStopIndices: z.array(z.number().int().min(0).max(64)).max(64),
  intermediateStopNames: z.array(z.string().max(120)).max(64),
  skippedStopIndices: z.array(z.number().int().min(0).max(64)).max(64),
  allUpcomingIndices: z.array(z.number().int().min(0).max(64)).max(64),
  includesIcelandTransfer: z.boolean(),
  qrSeed: z.string().max(120),
  issuedAt: z.number().finite(),
});

const SaveDataCoreSchema = z.object({
  version: z.number().int().min(1).max(99).catch(1),
  playerX: z.number().finite().min(-5000).max(5000),
  playerZ: z.number().finite().min(-5000).max(5000),
  playerHeading: z.preprocess(
    (v) => (typeof v === 'number' && Number.isFinite(v) ? v : 0),
    z.number().finite()
  ),
  timeHours: z.preprocess((v) => {
    if (typeof v !== 'number' || !Number.isFinite(v)) return 9.5;
    const mod = ((v % 24) + 24) % 24;
    return mod;
  }, z.number().finite().min(0).max(24)),
  weather: z.enum(WEATHER_TYPES).catch('clear'),
  transportMode: z.enum(TRANSPORT_MODES).optional().catch('walk'),
  discoveredSpotIds: z
    .array(z.string().min(1).max(120))
    .max(256)
    .catch([]),
  camping: CampingStateSchema.optional().catch(undefined),
  home: HomeStateSchema.optional().catch(undefined),
  companionMemory: CompanionMemorySchema.optional().catch(undefined),
  activeTicket: DigitalTrainTicketSchema.nullable().optional().catch(null),
  greetedIglooMan: z.boolean().optional().catch(false),
  stayGiantThroughout: z.boolean().optional().catch(false),
  sizeMode: z.enum(SIZE_MODES).optional().catch('auto'),
  season: z.enum(SEASON_TYPES).optional().catch('spring'),
  savedAt: z.preprocess(
    (v) => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : Date.now()),
    z.number().finite()
  ),
});

export const PostcardRecordSchema = z.object({
  id: z.string().min(1).max(120),
  dataUrl: z.string().min(10).max(2_500_000),
  locationName: z.string().max(140).catch('Dreamline'),
  jpName: z.string().max(140).catch(''),
  timeLabel: z.string().max(40).catch('09:00'),
  period: z.enum(TIME_PERIODS).catch('morning'),
  weather: z.enum(WEATHER_TYPES).catch('clear'),
  capturedAt: z.preprocess(
    (v) => (typeof v === 'number' && Number.isFinite(v) ? v : Date.now()),
    z.number().finite()
  ),
});

export function parseAndSanitizeSettings(raw: unknown): GameSettings {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_GAME_SETTINGS };
  }
  const result = GameSettingsSchema.safeParse({
    ...DEFAULT_GAME_SETTINGS,
    ...(raw as Record<string, unknown>),
  });
  return result.success ? result.data : { ...DEFAULT_GAME_SETTINGS };
}

/**
 * Validates and migrates legacy v1 or current v2 journey saves into a guaranteed-safe SaveData object.
 * Returns null only if essential spatial coordinates (playerX/playerZ) are missing or non-finite.
 */
export function parseAndMigrateSaveData(raw: unknown): SaveData | null {
  if (!raw || typeof raw !== 'object') return null;
  const candidate = raw as Record<string, unknown>;
  if (
    typeof candidate.playerX !== 'number' ||
    !Number.isFinite(candidate.playerX) ||
    typeof candidate.playerZ !== 'number' ||
    !Number.isFinite(candidate.playerZ)
  ) {
    return null;
  }

  const parsed = SaveDataCoreSchema.safeParse(candidate);
  if (!parsed.success) return null;

  const data = parsed.data;
  // Backward-compatible v1 -> v2 migration: deduplicate discoveredSpotIds & stamp schema v2
  const uniqueSpots = Array.from(new Set(data.discoveredSpotIds));

  return {
    ...data,
    version: CURRENT_SAVE_SCHEMA_VERSION,
    discoveredSpotIds: uniqueSpots,
    transportMode: data.transportMode ?? 'walk',
    sizeMode: data.sizeMode ?? (data.stayGiantThroughout ? 'giant' : 'auto'),
    season: data.season ?? 'spring',
  };
}

export function parseAndSanitizePostcards(raw: unknown): PostcardRecord[] {
  if (!Array.isArray(raw)) return [];
  const valid: PostcardRecord[] = [];
  for (let i = 0; i < raw.length && valid.length < 12; i++) {
    const res = PostcardRecordSchema.safeParse(raw[i]);
    if (res.success) {
      valid.push(res.data);
    }
  }
  return valid;
}
