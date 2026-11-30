import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import {
  computeDynamicBloomStrength,
  resolveGraphicsProfile,
  type GraphicsQualityProfile,
} from '../game/graphicsQuality';
import {
  ChunkStreamScheduler,
  WorldSpatialIndex,
} from '../game/worldSpatialEngine';
import {
  computeTerrainChunkBuffers,
  type TerrainChunkRequest,
  type TerrainChunkResult,
} from '../workers/terrainChunkWorker';
import { BvhWorldRaycaster } from './bvhSpatialRaycast';
import {
  buildSakuraTunnelChannelWorld,
  type SakuraTunnelChannelWorld,
} from './sakuraTunnelChannelWorld';
import {
  cancelSnowmanTaxi as cancelSnowmanTaxiLogic,
  createInitialSnowmanTaxiState,
  dispatchSnowmanTaxi as dispatchSnowmanTaxiLogic,
  stepSnowmanTaxi,
  triggerInstantCycleJetSkiMorph as triggerInstantCycleJetSkiMorphLogic,
  type DispatchSnowmanTaxiParams,
  type SnowmanTaxiState,
} from '../game/snowmanTaxi';
import { buildSnowmanTaxiWorld3D, type SnowmanTaxiWorld3D } from './snowmanTaxiWorld';
import {
  createInitialJetSkiState,
  createInitialSafariJeepState,
  createInitialVtolAircraftState,
  cycleCameraPerspective as cycleCameraPerspectiveLogic,
  stepJetSki,
  stepSafariJeep,
  stepVtolAircraft,
  type CameraPerspectiveMode,
  type JetSkiState,
  type SafariJeepState,
  type VtolAircraftState,
} from '../game/expeditionVehicles';
import {
  createExpeditionVehiclesWorld,
  type ExpeditionVehiclesWorld,
} from './expeditionVehicles3D';
import {
  createInitialDirtBikeState,
  stepDirtBike,
  type DirtBike49ccState,
} from '../game/dirtBike';
import {
  computeLookToFlyVerticalRate,
  createInitialHoverGliderState,
  stepHoverGlider,
  type HoverGliderState,
} from '../game/hoverGlider';
import {
  createInitialWildlifeEcosystem,
  findWildlifeInViewfinder,
  getWildlifeSpeciesById,
  stepWildlifeEcosystem,
  WILDLIFE_SPECIES_CATALOG,
  type WildlifeActorState,
  type WildlifeSpeciesId,
  type WildlifeViewfinderTarget,
} from '../game/wildlifeEcosystem';
import {
  createWildlifeEcosystemWorld,
  type WildlifeEcosystemWorld,
} from './wildlifeEcosystem3D';
import type {
  BoatId,
  BoatState,
  BoyOutfitId,
  CamperState,
  CampingState,
  CompanionMemory,
  CompanionState,
  DigitalTrainTicket,
  FrostyEmote,
  GameMode,
  GameSettings,
  HomeDecorStyle,
  HomeState,
  HudSnapshot,
  IcelandState,
  InspectContent,
  InteractableItem,
  RegionId,
  SaveData,
  SeasonType,
  SizeMode,
  TrainViewMode,
  TransportMode,
  VehicleKind,
  WeatherType,
} from '../game/types';
import { getAvatarMeta, isValidBoyOutfitId } from '../game/avatars';
import {
  COAST_CENTER,
  ENCHANTED_FOREST_CENTER,
  getLocationAt,
  getRegionAt,
  groundHeightAt,
  HOME_CENTER,
  isOceanAt,
  isSwimmableWaterAt,
  isWaterAt,
  LAKE_CENTER,
  REGION_LABELS,
  registerActiveCanalConfigForTerrain,
  registerActiveVoxelBlocksForFloor,
  resolvePlayerCollision,
  SCENIC_SPOTS,
  walkableHeightAt,
  walkableHeightWithFloor,
  WATER_LEVEL,
  WATERFALL_CENTER,
  WILDLIFE_FOREST_SANCTUARY_CENTER,
  type AabbCollider,
} from '../game/terrain';
import {
  computeUnderwaterAtmosphere,
  createMarineLifeActors,
  OCEAN_REEF_ZONES,
  stepMarineLifeActors,
  type MarineCreatureActor,
  type UnderwaterAtmosphere,
} from '../game/underwaterOcean';
import {
  buildUnderwaterOceanWorld3D,
  type UnderwaterOceanWorld3D,
} from './underwaterOcean3D';
import {
  applyTrainRoutePlan,
  callTrainToTrackPosition,
  canBoardTrain,
  createInitialTrainState,
  createTrainRoutePlan,
  CROSSING_POINT,
  findClosestSplineT,
  findNearbyStationIndex,
  getCombinedRailSectionT,
  getDisembarkPosition,
  RAILWAY_TOTAL_LENGTH,
  sampleRailway,
  STATIONS,
  stepTrainManualDrive,
  stepTrainState,
  TRAIN_DRIVER_NOTCH_MPS,
  type TrainDriverNotch,
} from '../game/railway';
import {
  formatHotkeyLetter,
  loadVehicleHotkeys,
  type SkyTaxiCraftId,
  type VehicleHotkeyMap,
} from '../game/vehicleHotkeys';
import {
  clampAirVehicleToUndergroundPath,
  clampToUndergroundRoad,
  createUndergroundRailState,
  findPortalNearSurface3D,
  findPortalNearUndergroundExit,
  getNearestUndergroundPortal,
  getUndergroundPortalById,
  getUndergroundVehicleDomain,
  isVehicleAllowedInUndergroundRoad,
  stepUndergroundRail,
  UNDERGROUND_ROAD_CEILING_Y,
  UNDERGROUND_ROAD_FLOOR_Y,
  type UndergroundPortalId,
  type UndergroundRailState,
} from '../game/undergroundRoad';
import {
  computeStationCrowdProfile,
  generateStationAnnouncement,
  type StationAnnouncement,
  type StationAnnouncementEventKind,
} from '../game/stationAnnouncements';
import {
  computeCatalogueSpawnPoint,
  getCatalogueVehicleById,
  type CatalogueVehicleId,
} from '../game/vehicleCatalogue';
import {
  computeEffectiveTemperatureC,
  getTemperatureDescriptor,
  MAX_TEMPERATURE_C,
  MIN_TEMPERATURE_C,
} from '../game/trainSteam';
import {
  createIcelandState,
  getScaleGameplayMetrics,
  GIANT_IGLOO_MAN_HEIGHT_M,
  GIANT_PLAYER_HEIGHT_M,
  ICELAND_ARRIVAL_POS,
  ICELAND_GIANT_SCALE,
  stepIcelandState,
} from '../game/iceland';
import {
  BUS_STOPS,
  canBoardBus,
  createInitialBoats,
  createInitialBusState,
  getBusDisembarkPosition,
  stepBoatState,
  stepBusManualDrive,
  stepBusState,
} from '../game/vehicles';
import {
  createInitialCamperState,
  getCamperExitPosition,
  stepCamperState,
} from '../game/camper';
import {
  createInitialCompanionMemory,
  createInitialCompanionState,
  pickContextualDialogue,
  recordCompanionMilestone,
  recordRegionVisit,
  stepCompanionFollow,
  triggerFrostyEmote,
} from '../game/companion';
import {
  computeSkyPalette,
  formatClockTime,
  getTimePeriod,
  normalizeHours,
  SEASON_LABELS,
  WEATHER_LABELS,
} from '../game/timeWeather';
import {
  createInitialPlayerLanternState,
  setPlayerLanternOverride,
  stepPlayerLantern,
  togglePlayerLantern,
  type PlayerLanternState,
} from '../game/playerLantern';
import { createPlayerLanternRig, type PlayerLanternRig } from './playerLantern3D';
import {
  accumulatePointerLockDelta,
  applyScreenOrbitInput,
  applyScreenZoomInput,
  createInitialPointerLockMouseBuffer,
  createInitialSmoothCameraState,
  createInitialSmoothLocomotionState,
  filterFrameDt,
  filterMovementInput,
  flushPointerLockDelta,
  stepSmoothCameraOrbit,
  stepSmoothCameraRig,
  stepSmoothLocomotionVisuals,
  syncSmoothCameraImmediate,
  syncSmoothCameraOrbitTargets,
  syncSmoothLocomotionImmediate,
  type PointerLockMouseBuffer,
  type SmoothCameraState,
  type SmoothLocomotionState,
} from '../game/smoothCameraMotion';
import {
  createInitialExtremeWeatherState,
  getEffectiveWaterLevel,
  getWeatherProfile,
  primeExtremeWeatherOnSelect,
  stepExtremeWeatherState,
  type ExtremeWeatherState,
} from '../game/extremeWeather';
import {
  combineMovementInput,
  beginScreenPointer,
  createInitialJumpState,
  createInitialScreenTouchState,
  endScreenPointer,
  getTouchMovePadVisual,
  moveScreenPointer,
  requestJump,
  stepJumpState,
  toggleNightModeHours,
  TRANSPORT_SPECS,
  type JumpState,
  type ScreenTouchState,
  type TouchMovePadVisual,
} from '../game/locomotion';
import { createProceduralTextures } from './textures';
import { createSkyAndWater } from './skyAndWater';
import { createWorldArchitecture } from './architecture';
import { createWorldNature } from './nature';
import { createExtremeWeather3D } from './extremeWeather3D';
import { createPassengerTrain } from './train';
import { createPlayerCharacter } from './player';
import { createCompanionRig } from './companionMesh';
import { buildPersonalHome } from './personalHome';
import { buildRegionsWorld } from './regionsWorld';
import { buildAdventureSkyBridgeWorld } from './adventureSkyBridgeWorld';
import { buildUndergroundRoadWorld } from './undergroundRoadWorld';
import {
  boardDinoTourVehicle,
  createInitialDinoIslandTourState,
  exitDinoTourVehicle,
  extractDinoIslandTourHud,
  startRidingExploringDinoIsland as startRidingExploringDinoIslandState,
  stepDinoIslandTourState,
  type DinoIslandTourState,
  type DinoTourVehicleId,
} from '../game/dinoIslandTour';
import { rebalanceSanctuaryWildlifeSpacing } from '../game/dinoSanctuaryCatalog';
import {
  ADVENTURE_BRIDGE_MID_X,
  ADVENTURE_BRIDGE_SUMMIT_SPAWN,
  ADVENTURE_BRIDGE_Z,
  getAdventureBridgeFloorHeight,
  isInsideAdventureBridgeFootprint,
} from '../game/adventureSkyBridge';
import {
  createInitialStuntPhysicsState,
  stepStuntPhysics,
  type StuntPhysicsState,
} from '../game/stuntPhysics';
import {
  createInitialGrandPrixRaceState,
  evaluateGrandPrixRamps,
  findActiveGrandPrixBoostPad,
  GRAND_PRIX_CENTER,
  GRAND_PRIX_CHECKPOINTS,
  GRAND_PRIX_DECK_Y,
  GRAND_PRIX_SPAWN,
  createInitialGrandPrixAiRacers,
  isInsideGrandPrixIsland,
  stepGrandPrixAiRacers,
  stepGrandPrixRace,
  type GrandPrixAiRacerState,
  type GrandPrixRaceState,
} from '../game/grandPrixIsland';
import {
  createInitialLivingTrafficStates,
  stepLivingTrafficFleet,
  type LivingTrafficRuntime,
} from '../game/livingVehicleRiders';
import {
  buildLivingTrafficWorld,
  type LivingTrafficWorldHandle,
} from './livingVehicleRiders3D';
import { computeSafeUndergroundSpawn } from '../game/undergroundHub';
import {
  buildVoxelPreset,
  createStarterVoxelBlocks,
  findActiveVoxelJumpPad,
  isOnFloatingVoxelIsles,
  isOnVoxelSkyLiftPier,
  loadSavedVoxelBlocks,
  placeVoxelInFront,
  removeVoxelInFront,
  saveVoxelBlocks,
  VOXEL_ISLES_CENTER,
  VOXEL_ISLES_SPAWN,
  VOXEL_MAIN_Y,
  VOXEL_SKY_LIFT_PIER,
  VOXEL_SKY_RINGS,
  type VoxelBlock,
  type VoxelMaterialId,
  type VoxelPresetId,
} from '../game/voxelSkyIsles';
import {
  CREATOR_WORKSHOP_POS,
  loadSavedCreatorBlueprints,
  saveCreatorBlueprints,
  type CreatorBlueprint,
  type SpawnedCreationSummary,
} from '../game/creatorStudio';
import { buildGrandPrixIslandWorld, type GrandPrixIslandWorldHandle } from './grandPrixIslandWorld';
import { buildVoxelSkyIslesWorld, type VoxelSkyIslesWorldHandle } from './voxelSkyIslesWorld';
import { buildCreatorStudioWorld, type CreatorStudioWorldHandle } from './creatorStudioWorld';
import {
  CANAL_DISTRICT_ORIGIN,
  CANAL_DISTRICT_SPAWN,
  DEFAULT_CANAL_CONFIG,
  getCanalInspectionCameraPose,
  isInCanalWater,
  isInsideCanalDistrict,
  resolveCanalWallCollision,
  sampleCanalCrossSection,
  worldToCanalLocal,
  type CanalDistrictConfig,
  type CanalInspectionCameraId,
} from '../game/japaneseCanalDistrict';
import {
  buildJapaneseCanalDistrictWorld,
  type JapaneseCanalDistrictWorldHandle,
} from './japaneseCanalDistrictWorld';
import {
  WILDLIFE_ISLAND_CENTER,
  WILDLIFE_ISLAND_LANDMARKS,
  createInitialWildlifeIslandHudState,
  createWildlifeIslandActors,
  stepWildlifeIslandActors,
  type WildlifeIslandActor,
  type WildlifeIslandHudState,
  type WildlifeIslandLandmarkId,
  type WildlifeIslandSpeciesId,
} from '../game/wildlifeIsland';
import {
  buildWildlifeIslandWorld,
  type WildlifeIslandWorldHandle,
} from './wildlifeIslandWorld';
import { buildVehiclesWorld } from './vehiclesWorld';
import {
  createInitialDinosaurIslandState,
  DINOSAUR_ARENA_CENTER,
  DINOSAUR_ISLAND_CENTER,
  DINOSAUR_NORTH_ARRIVAL_SPAWN,
  extractDinosaurIslandHud,
  fireDinosaurIslandAk47,
  getActiveArenaWallColliders,
  isOnDinosaurIsland,
  snapJurassicRoofDoorsForTime,
  spawnNextDinoWave,
  stepDinosaurIslandState,
  stepSafariCarState,
  toggleJurassicGate,
  toggleJurassicRoofDoor,
  type DinosaurIslandState,
} from '../game/dinosaurIsland';
import { computeNavigationState, type NavigationTarget } from '../game/navigation';
import {
  isMidnightFrontierOpen,
  MIDNIGHT_FRONTIER_DISCOVERIES,
  MIDNIGHT_FRONTIER_PORTAL_POS,
  MIDNIGHT_FRONTIER_VALLEY_RADIUS,
} from '../game/midnightFrontier';
import {
  createInitialBusDispatchState,
  requestMobileBusRide,
  stepDispatchedBus,
  type BusDispatchState,
  type BusRideDestination,
} from '../game/busHailing';
import {
  AVS_SNOW_HOUSE_CENTER,
  AVS_SNOW_HOUSE_ROT_Y,
  CAVE_ENTRANCES,
  CAVE_FLOOR_Y,
  getCaveChamberAt,
  getCaveFloorHeightAt,
  isPointInsideCaveWorld,
} from '../game/frozenKingdom';
import {
  EXHIBITION_HELIPAD_POS,
  EXHIBITION_ISLAND_CENTER,
  EXHIBITION_LAND_CIRCUIT_CENTER,
  EXHIBITION_PLAZA_SPAWN,
  getExhibitionSubzoneLabel,
  getExhibitionVehicleById,
  isInsideExhibitionIsland,
  type ExhibitionVehicleId,
} from '../game/exhibitionComplex';
import {
  boardSkyTaxi,
  cancelSkyTaxi,
  createInitialSkyTaxiState,
  requestMobileSkyTaxi,
  SKY_TAXI_STOPS,
  stepSkyTaxiState,
  type SkyTaxiDestination,
  type SkyTaxiState,
} from '../game/skyTaxi';
import { buildEnchantedForestWorld } from './enchantedForest';
import { buildDinosaurIslandWorld } from './dinosaurIslandWorld';
import {
  createInitialDinoSanctuaryState,
  DINO_SANCTUARY_SPECIES_MAP,
  dropSanctuaryFood,
  extractDinoSanctuaryHud,
  feedSelectedSanctuaryCreature,
  findSanctuaryCreatureBySpecies,
  inspectNearestSanctuaryCreature,
  petSanctuaryCreature,
  refreshSanctuaryPopulation,
  resetDinoSanctuary,
  selectSanctuaryCreature,
  setProceduralWavesEnabled,
  spawnSanctuaryCreature,
  stepDinoSanctuaryState,
  triggerProceduralAnimalWave,
  type DinoSanctuaryState,
} from '../game/dinoSanctuaryCatalog';
import { buildFirefliesWorld } from './firefliesWorld';
import {
  getOceanBiomeAt,
  OCEAN_BIOMES,
  type OceanBiomeId,
  type OceanThemeId,
} from '../game/gerstnerOcean';
import {
  computeOceanSurfaceClimateOverlay,
  createInitialDynamicClimateState,
  notifyManualWeatherPick,
  setDynamicClimateEnabled,
  stepDynamicClimate,
  type DynamicClimateState,
} from '../game/dynamicClimate';
import { buildWildlifeWorld } from './wildlifeWorld';
import { buildBirdFlockingWorld } from './birdFlockingWorld';
import { buildWorldPeople } from './people';
import { buildNavigationGuide3D } from './navigationGuide3D';
import { buildMidnightFrontierPortal } from './midnightFrontierPortal';
import { buildAvsSnowHouse } from './avsSnowHouse';
import { buildFrozenKingdomWorld } from './frozenKingdomWorld';
import { buildExhibitionComplexWorld } from './exhibitionComplexWorld';
import { createDesertOasisWorld } from './desertOasisWorld';
import {
  DESERT_BIOME_CENTER,
  DESERT_HELIPAD_POS,
  DESERT_OASIS_CENTER,
  DESERT_PYRAMID_CENTER,
} from '../game/desertOasis';
import {
  AVS_HELIPAD_POS,
  createInitialOrangeHeliState,
  createInitialSkyExplorerState,
  createOrangeHeliAtPad,
  createSkyExplorerAtHelipad,
  getOrangeHeliExitPosition,
  getSkyExplorerExitPosition,
  HOME_HELIPAD_POS,
  stepOrangeHeliState,
  stepSkyExplorerState,
  VEHICLE_GARAGE_CENTER,
  type OrangeHeliPadId,
  type OrangeHeliState,
  type SkyExplorerPadId,
  type SkyExplorerState,
} from '../game/skyExplorer';
import { buildSkyExplorerWorld } from './skyExplorerWorld';
import { buildOrangeHeliWorld, type OrangeHeliWorldSystem } from './orangeHeliWorld';
import { buildVehicleGarageWorld, type VehicleGarageWorldHandle } from './vehicleGarageWorld';
import { DreamlineAudio } from './audio';
import {
  computeHeroMovementMultipliers,
  createInitialHeroRuntimeState,
  cycleHeroOutfit,
  getHeroById,
  getHeroOutfitById,
  getHeroPowerOptions,
  type ActiveHeroRuntimeState,
  type HeroCharacterId,
  type HeroOutfitId,
} from '../game/heroCharacters';
import {
  createInitialBatmobileState,
  getBatmobileExitPosition,
  repairBatmobile,
  stepBatmobileState,
  type BatmobileState,
} from '../game/batmobile';
import {
  createInitialWebSwingState,
  findBestWebOrGrappleAnchor,
  releaseWebSwingWithSpin,
  startWebSwing,
  stepWebSwingPhysics,
  type MetroDestructionState,
  type WebSwingState,
} from '../game/metroCity';
import { createHeroCharacterRig } from './heroCharacters3D';
import { buildBatmobileWorld } from './batmobileWorld';
import {
  AETHERIA_FINISHES,
  adjustAetheriaTopSpeedState,
  createInitialAetheriaV01State,
  getAetheriaNextColorShiftSec,
  sampleAetheriaDynamicPaint,
  selectAetheriaFinishState,
  setAetheriaTopSpeedState,
  stepAetheriaV01,
  toggleAetheriaColorCycleState,
  toggleAetheriaDoorsState,
  toggleAetheriaFlightModeState,
  toggleAetheriaSubmarineModeState,
  toggleAetheriaUnlimitedSpeedState,
  type AetheriaFinishId,
  type AetheriaV01State,
} from '../game/aetheriaV01';
import { buildAetheriaV01World, type AetheriaV01World } from './aetheriaV013D';
import { createHeroVfxSystem3D, type HeroVfxRenderInput } from './heroVfx3D';
import {
  VAULT_CEILING_Y,
  VAULT_ELEVATOR_POS,
  VAULT_FLOOR_Y,
  VAULT_HATCH_WORLD,
  VAULT_HEIGHT,
  VAULT_HOME_OUTSIDE_STAND_POS,
  VAULT_SPAWN_POS,
  VAULT_SURFACE_DRIVE_EXIT,
  clampVaultPosition,
  createInitialHomeVaultState,
  getVaultCarSpec,
  getVaultMegaChamberDistanceM,
  isApproachingHouseTunnelExterior,
  isEnteringHouseSecretTunnelFromSurface,
  isExitingHouseSecretTunnelToSurface,
  isInsideMegaChamber,
  isNearSurfaceTunnelMouth,
  isPlayerInsidePersonalHome,
  startVaultElevatorAscent,
  startVaultElevatorDescent,
  stepGenericVehicleVaultTunnel,
  stepSecretHatchAnimation,
  stepVaultCarState,
  stepVaultElevator,
  toggleSecretVaultHatch,
  toggleVaultExitGate,
  vaultFloorYAt,
  type HomeVaultState,
  type VaultCarId,
} from '../game/homeUndergroundVault';
import {
  OCEAN_RESCUE_THRESHOLD_SECONDS,
  SUBMARINE_DOCK_POS,
  SUBMARINE_EXIT_POS,
  createInitialSnowmanRescueState,
  createInitialSubmarineState,
  setOceanSnowmanRescueEnabled,
  stepOceanSnowmanRescue,
  stepSubmarineState,
  stopOceanSnowmanRescue,
  type SnowmanRescueState,
  type SubmarineState,
} from '../game/oceanWorldSystems';
import {
  buildOceanServicesWorld3D,
  type OceanServicesWorld3D,
} from './oceanServicesWorld';
import {
  buildHomeUndergroundVault3D,
  type HomeUndergroundVault3D,
} from './homeUndergroundVault3D';
import {
  AIRPORT_CENTER,
  METRO_FLOOR_Y,
  METRO_SURFACE_ENTRANCES,
  PARACHUTE_TOWER_POS,
  clampUndergroundMetroPosition,
  createInitialAirlinerState,
  createInitialParachuteState,
  createInitialSubwayTrainState,
  getAirlinerExitPosition,
  getMetroStationById,
  getUndergroundMetroFloorY,
  isInsideAirport,
  stepAirlinerState,
  stepParachuteGlide,
  stepSubwayTrainState,
  type AirlinerState,
  type MetroStationId,
  type ParachuteState,
  type SubwayTrainState,
} from '../game/airportMetro';
import { buildAirportMetroWorld } from './airportMetroWorld';

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onInspect: (content: InspectContent) => void;
  onOpenExhibitionVehicle?: (vehicleId: ExhibitionVehicleId) => void;
  onModeChangeRequest: (mode: GameMode) => void;
  onTouchPadUpdate?: (pad: TouchMovePadVisual) => void;
  onWebglLost?: () => void;
}

// Pre-allocated scratch vectors (zero GC in render loop)
const _sunDir = new THREE.Vector3();
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _camCurrentLook = new THREE.Vector3(0, 2.2, 10);
const _seatPos = new THREE.Vector3();
const _seatLook = new THREE.Vector3();
const _extAnchor = new THREE.Vector3();
const _compTrainSeat = new THREE.Vector3();
const _tmpLightPos = new THREE.Vector3();
const _skyCol = new THREE.Color();
const _sunCol = new THREE.Color();

function detectSoftwareWebGL(): boolean {
  try {
    const probeCanvas = document.createElement('canvas');
    const gl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export class DreamlineEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private isSoftwareGl: boolean;
  private resizeObserver: ResizeObserver;

  private sunLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;
  private hemiLight: THREE.HemisphereLight;
  private fog: THREE.FogExp2;
  private composer: EffectComposer | null = null;
  private bloomPass: UnrealBloomPass | null = null;
  private composerRenderTarget: THREE.WebGLRenderTarget | null = null;
  private postProcessingEnabled = false;
  private targetShadowRefreshInterval = 1;
  private smoothCameraFov = 50;

  private textures: ReturnType<typeof createProceduralTextures>;
  private skyWater: ReturnType<typeof createSkyAndWater>;
  private architecture: ReturnType<typeof createWorldArchitecture>;
  private nature: ReturnType<typeof createWorldNature>;
  private extremeWeather3D: ReturnType<typeof createExtremeWeather3D>;
  private trainRig: ReturnType<typeof createPassengerTrain>;
  private playerRig: ReturnType<typeof createPlayerCharacter>;
  private companionRig: ReturnType<typeof createCompanionRig>;
  private personalHome: ReturnType<typeof buildPersonalHome>;
  private regionsWorld: ReturnType<typeof buildRegionsWorld>;
  private adventureSkyBridgeWorld: ReturnType<typeof buildAdventureSkyBridgeWorld>;
  private undergroundRoadWorld: ReturnType<typeof buildUndergroundRoadWorld>;
  private inUndergroundRoad = false;
  private undergroundPortalCooldown = 0;
  private undergroundExitArmed = false;
  private undergroundRailState: UndergroundRailState | null = null;
  private vehicleHotkeys: VehicleHotkeyMap = loadVehicleHotkeys();
  private prevTrainCallArrived = false;
  private vehiclesWorld: ReturnType<typeof buildVehiclesWorld>;
  private livingTrafficWorld: LivingTrafficWorldHandle;
  private livingTrafficStates: LivingTrafficRuntime[] = createInitialLivingTrafficStates();
  private enchantedForest: ReturnType<typeof buildEnchantedForestWorld>;
  private dinosaurIslandWorld: ReturnType<typeof buildDinosaurIslandWorld>;
  private firefliesWorld: ReturnType<typeof buildFirefliesWorld>;
  private wildlifeWorld: ReturnType<typeof buildWildlifeWorld>;
  private birdFlockingWorld: ReturnType<typeof buildBirdFlockingWorld>;
  private lastFlockCountAttr = -1;
  private lastFlockBirdsAttr = -1;
  private peopleSystem: ReturnType<typeof buildWorldPeople>;
  private navigationGuide: ReturnType<typeof buildNavigationGuide3D>;
  private midnightPortal: ReturnType<typeof buildMidnightFrontierPortal>;
  private avsSnowHouse: ReturnType<typeof buildAvsSnowHouse>;
  private frozenKingdom: ReturnType<typeof buildFrozenKingdomWorld>;
  private skyExplorerWorld: ReturnType<typeof buildSkyExplorerWorld>;
  private orangeHeliWorld: OrangeHeliWorldSystem;
  private vehicleGarageWorld: VehicleGarageWorldHandle;
  private skyTaxiWorld: ReturnType<typeof buildSkyExplorerWorld>;
  private exhibitionComplexWorld: ReturnType<typeof buildExhibitionComplexWorld>;
  private desertOasisWorld: ReturnType<typeof createDesertOasisWorld>;
  private heroRig: ReturnType<typeof createHeroCharacterRig>;
  private batmobileWorld: ReturnType<typeof buildBatmobileWorld>;
  private aetheriaV01World: AetheriaV01World;
  private heroVfxWorld: ReturnType<typeof createHeroVfxSystem3D>;
  private homeVaultWorld: HomeUndergroundVault3D;
  private airportMetroWorld: ReturnType<typeof buildAirportMetroWorld>;
  private oceanServicesWorld: OceanServicesWorld3D;
  private snowmanTaxiWorld: SnowmanTaxiWorld3D;
  private expeditionVehiclesWorld: ExpeditionVehiclesWorld;
  private wildlifeEcosystemWorld: WildlifeEcosystemWorld;
  private grandPrixIslandWorld: GrandPrixIslandWorldHandle;
  private voxelSkyIslesWorld: VoxelSkyIslesWorldHandle;
  private creatorStudioWorld: CreatorStudioWorldHandle;
  private japaneseCanalDistrictWorld: JapaneseCanalDistrictWorldHandle;
  private sakuraTunnelChannelWorld: SakuraTunnelChannelWorld;
  private wildlifeIslandWorld: WildlifeIslandWorldHandle;
  private readonly bvhRaycaster = new BvhWorldRaycaster();
  private readonly interactableSpatialIndex = new WorldSpatialIndex<InteractableItem>();
  private readonly chunkScheduler = new ChunkStreamScheduler({
    chunkSize: 128,
    nearRing: 1,
    midRing: 2,
    farRing: 3,
    maxCachedChunks: 64,
  });
  private terrainChunkWorker: Worker | null = null;
  private chunkWorkerReqSeq = 1;
  private readonly pendingChunkJobs = new Map<number, { key: string; lod: 'near' | 'mid' | 'far' }>();
  private lastChunkStreamCenter = '';
  private readonly _lightBudgetCandidates: Array<{
    light: THREE.PointLight | THREE.SpotLight;
    distSq: number;
    priority: number;
  }> = [];
  private readonly _nearbyCamColliders: AabbCollider[] = [];
  private readonly _camFocusVec = new THREE.Vector3();
  private readonly _camDesiredVec = new THREE.Vector3();
  private readonly _camClearanceVec = new THREE.Vector3();
  private wildlifeIslandActors: WildlifeIslandActor[] = createWildlifeIslandActors();
  private wildlifeIslandDiscovered = new Set<WildlifeIslandSpeciesId>();
  private wildlifeIslandHud: WildlifeIslandHudState = createInitialWildlifeIslandHudState();
  private canalConfig: CanalDistrictConfig = { ...DEFAULT_CANAL_CONFIG };
  private canalInspectionCamera: CanalInspectionCameraId = 'player';
  private canalTrainSpeedKmh = 28;
  private canalTrainStatus = 'Indian Express · Maglev · Shinkansen + DL-402';
  private stuntPhysicsState: StuntPhysicsState = createInitialStuntPhysicsState();
  private grandPrixAiRacers: GrandPrixAiRacerState[] = createInitialGrandPrixAiRacers();
  private grandPrixRaceState: GrandPrixRaceState = createInitialGrandPrixRaceState();
  private voxelBlocks: VoxelBlock[] = [];
  private voxelSelectedMaterial: VoxelMaterialId = 'sandstone';
  private voxelCollectedRings = new Set<string>();
  private voxelRingScore = 0;
  private desertCampfireLit = true;
  public audio: DreamlineAudio;

  // Expedition Flagship Vehicles (Safari Jeep, Gold/Wood VTOL, Sport Yellow Jet Ski, High-Perf Green Jet Ski),
  // 8-Perspective Camera System & 22-Species Living Wildlife Ecosystem
  private safariJeepState: SafariJeepState = createInitialSafariJeepState();
  private vtolState: VtolAircraftState = createInitialVtolAircraftState();
  private sportJetSkiState: JetSkiState = createInitialJetSkiState('sport_yellow');
  private perfJetSkiState: JetSkiState = createInitialJetSkiState('perf_green');
  private dirtBikeState: DirtBike49ccState = createInitialDirtBikeState();
  private dirtBikeManualRev = false;
  private dirtBikeManualWheelie = false;
  private bicycleManualWheelie = false;
  private bicycleWheelieAngle = 0;
  private hoverGliderState: HoverGliderState = createInitialHoverGliderState();
  private cameraPerspective: CameraPerspectiveMode = 'chase';
  private wildlifeActors: WildlifeActorState[] = createInitialWildlifeEcosystem();
  private wildlifeDiscoveredIds = new Set<WildlifeSpeciesId>(['sambar_deer', 'peacock']);
  private wildlifePhotographedIds = new Set<WildlifeSpeciesId>();
  private wildlifeViewfinderTarget: WildlifeViewfinderTarget | null = null;
  private vtolVerticalAscend = false;
  private vtolVerticalDescend = false;

  // 3D Heroes, Armoured Batmobile, Secret Underground Vault, Submarine, Snowman Rescue & Snowman Multi-Transport Taxi
  private heroState: ActiveHeroRuntimeState = createInitialHeroRuntimeState();
  private batmobileState: BatmobileState = createInitialBatmobileState();
  private aetheriaV01State: AetheriaV01State = createInitialAetheriaV01State();
  private aetheriaBoostActive = false;
  private dinoSanctuaryState: DinoSanctuaryState = createInitialDinoSanctuaryState();
  private dynamicClimateState: DynamicClimateState = createInitialDynamicClimateState();
  private readonly oceanSurfaceFogCol = new THREE.Color();
  private readonly oceanSurfaceSkyCol = new THREE.Color();
  private homeVaultState: HomeVaultState = createInitialHomeVaultState();
  private submarineState: SubmarineState = createInitialSubmarineState();
  private submarineDiveHold = 0; // -1 rise, 0 hold, +1 dive
  private snowmanTaxiState: SnowmanTaxiState = createInitialSnowmanTaxiState();
  private snowmanRescueState: SnowmanRescueState = createInitialSnowmanRescueState(
    (() => {
      try {
        const q = new URLSearchParams(window.location.search).get('oceanRescueSec');
        const parsed = q ? Number(q) : NaN;
        if (Number.isFinite(parsed) && parsed >= 1 && parsed <= 120) return parsed;
      } catch {
        // ignore non-browser env
      }
      return OCEAN_RESCUE_THRESHOLD_SECONDS;
    })()
  );
  private readonly emptyWebAnchorState: MetroDestructionState = {
    buildings: [],
    props: [],
    debris: [],
    dustClouds: [],
    traffic: [],
    totalDestructionScore: 0,
    destroyedBuildingsCount: 0,
    destroyedPropsCount: 0,
    nextDebrisId: 1,
    rngState: 1,
  };
  private webSwingState: WebSwingState = createInitialWebSwingState();
  // Underground Metro, Flyable DL-787 Airliner, Parachute & Midnight Portal auto-trigger
  private inUndergroundMetro = false;
  private metroStationId: MetroStationId = 'metro_central';
  private subwayState: SubwayTrainState = createInitialSubwayTrainState();
  private subwayRidingTo: string | null = null;
  private subwayRideTimer = 0;
  private subwayTargetStationId: MetroStationId | null = null;
  private airlinerState: AirlinerState = createInitialAirlinerState();
  private parachuteState: ParachuteState = createInitialParachuteState();
  private midnightPortalCooldown = 0;
  private activeBeamVfx: {
    fromX: number;
    fromY: number;
    fromZ: number;
    toX: number;
    toY: number;
    toZ: number;
    color: number;
    timer: number;
    maxTime: number;
  } | null = null;
  private activeShockwaveVfx: {
    x: number;
    y: number;
    z: number;
    maxRadius: number;
    timer: number;
    maxTime: number;
    color: number;
  } | null = null;

  private staticColliders: AabbCollider[] = [];
  private allColliders: AabbCollider[] = [];
  private allInteractables: InteractableItem[] = [];

  // New Systems: Suspension, Live Navigation, Mobile Bus Dispatch, Sky Explorer Taxi, Exhibition Complex, Underground Caves
  private suspended = false;
  private navTarget: NavigationTarget | null = null;
  private busDispatch: BusDispatchState = createInitialBusDispatchState();
  private skyTaxi: SkyTaxiState = createInitialSkyTaxiState();
  private prevMidnightOpen = false;
  private exhibitionInspectTargetId: ExhibitionVehicleId | null = null;
  private exhibitionTestVehicleId: ExhibitionVehicleId | null = null;
  private trainDriverMode = false;
  private trainManualDoors = false;
  private trainManualBrake = false;
  private busDriverMode = false;
  private busManualDoors = false;
  private inUndergroundCave = false;
  private lastCaveEntranceId: string = CAVE_ENTRANCES[0].id;
  private activeStationAnnouncement: StationAnnouncement | null = null;
  private stationAnnouncementTimer = 0;
  private ambientPaCooldown = 9;
  private announcementSeq = 1;
  private readonly sceneBgColor = new THREE.Color(0x8864a8);

  // Game & simulation state
  private mode: GameMode = 'title';
  private settings: GameSettings;
  private timeHours = 17.72; // Signature pink-lavender sunset
  private weather: WeatherType = 'clear';
  private extremeWeatherState: ExtremeWeatherState = createInitialExtremeWeatherState();
  private season: SeasonType = 'spring';
  private manualTemperatureC: number | null = null;
  private trainState = createInitialTrainState();
  private prevTrainPhase = this.trainState.phase;
  private prevPassedStationIndex: number | null = null;
  private activeTicket: DigitalTrainTicket | null = null;
  private busState = createInitialBusState();
  private boats: BoatState[] = createInitialBoats();
  private camperState: CamperState = createInitialCamperState();
  private dinosaurIslandState: DinosaurIslandState = createInitialDinosaurIslandState();
  private dinoIslandTourState: DinoIslandTourState = createInitialDinoIslandTourState();
  private skyExplorerState: SkyExplorerState = createInitialSkyExplorerState();
  private orangeHeliState: OrangeHeliState = createInitialOrangeHeliState();
  private skyAscendHeld = false;
  private skyDescendHeld = false;
  private boatFpvMode = false;

  // Camping, Personal Home, and Companion Frosty state
  private campingState: CampingState = {
    tentPitched: true,
    fireLit: true,
    mealsCooked: 0,
    nightsCamped: 0,
  };
  private homeState: HomeState = {
    outfit: 'navy_jacket',
    decorStyle: 'warm_wood',
    fairyLightsOn: true,
    mealsPrepared: 0,
  };
  private companionState: CompanionState = createInitialCompanionState(0.6, 0.85, 13.3);
  private companionMemory: CompanionMemory = createInitialCompanionMemory();
  private lastRegionId: RegionId = 'sakura';

  // Player state
  private playerX = 0.6;
  private playerY = 0.85;
  private playerZ = 13.3;
  private playerVx = 0;
  private playerVz = 0;
  private playerHeading = Math.PI * 0.88;
  private isSitting = false;
  private isSwimming = false;
  private swimDiveDepth = 0;
  private swimDiveHold: -1 | 0 | 1 = 0;
  private underwaterOceanWorld!: UnderwaterOceanWorld3D;
  private marineLifeActors: MarineCreatureActor[] = createMarineLifeActors();
  private underwaterAtmo: UnderwaterAtmosphere = computeUnderwaterAtmosphere(2, false, 0);
  private trainDriverNotch: TrainDriverNotch = 0;
  private trainCruiseActive = false;
  private jumpState: JumpState = createInitialJumpState();
  private sittingSpot: InteractableItem | null = null;
  private activeVehicle: VehicleKind = 'none';
  private activeBoatId: BoatId | null = null;
  private trainViewMode: TrainViewMode = 'window';
  private cabinWalkZ = -1.2;
  private cabinWalkX = 0;
  private transportMode: TransportMode = 'walk';
  private currentTurnRate = 0;
  private playerLanternRig!: PlayerLanternRig;
  private playerLanternState: PlayerLanternState = createInitialPlayerLanternState();

  // Iceland Giant Transformation state
  private icelandState: IcelandState = createIcelandState(0.6, 13.3, false, 'auto');
  private prevInIceland = false;

  // Camera orbit & Photo Mode state (critically damped smooth moving screen)
  private camYaw = 0.55;
  private camPitch = 0.14;
  private camDistance = 4.6;
  private lastCamYawSynced = 0.55;
  private lastCamPitchSynced = 0.14;
  private lastCamDistSynced = 4.6;
  private smoothCam: SmoothCameraState = createInitialSmoothCameraState(0.55, 0.14, 4.6, 52);
  private smoothLoco: SmoothLocomotionState = createInitialSmoothLocomotionState(0, 0);
  private smoothVisualY = 0;
  private smoothBankRad = 0;
  private smoothPitchLeanRad = 0;
  private smoothFlightSurge = 0;
  private lastMoveSpeed = 0;
  private lastIsSprinting = false;
  private filteredDt = 1 / 60;
  private photoFov = 48;
  private screenTouch: ScreenTouchState = createInitialScreenTouchState();
  private pointerLocked = false;
  private pointerLockBuffer: PointerLockMouseBuffer = createInitialPointerLockMouseBuffer();

  private get isDragging(): boolean {
    return this.pointerLocked || this.screenTouch.cameraPointerId !== null;
  }

  // Discovery & notices
  private discoveredSpots = new Set<string>(['spot_sakuragawa']);
  private recentNotice: string | null = null;
  private noticeTimer = 0;

  // Input state (keyboard + corner mobile joystick + full-screen touch movement)
  private keysHeld = new Set<string>();
  private joyRight = 0;
  private joyForward = 0;
  private fixedJoystickActive = false;
  private mobileSprint = false;

  // Loop & timing + adaptive anti-lag performance guard
  private frameId = 0;
  private lastFrameMs = 0;
  private elapsed = 0;
  private hudEmitTimer = 0;
  private lightBudgetTimer = 0;
  private shadowFrameCounter = 0;
  private avgFrameMs = 16.6;
  private smoothedFps = 60;
  private frameStepCounter = 0;
  private dprAdjustTimer = 0;
  private dynamicDprScale = 1.0;
  private adaptiveBloomSuppressed = false;
  private lastCameraFar = 640;
  private cachedQualityProfile: GraphicsQualityProfile | null = null;
  private sceneLocalLights: Array<THREE.PointLight | THREE.SpotLight> = [];
  private disposed = false;

  constructor(
    container: HTMLElement,
    initialSettings: GameSettings,
    callbacks: EngineCallbacks
  ) {
    this.container = container;
    this.settings = { ...initialSettings };
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareWebGL();

    const width = Math.max(container.clientWidth, window.innerWidth, 320);
    const height = Math.max(container.clientHeight, window.innerHeight, 240);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: this.isSoftwareGl,
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05 * this.settings.brightness;
    this.renderer.setSize(width, height);
    this.applyQualitySettings();
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';
    this.renderer.domElement.setAttribute('data-testid', 'dreamline-canvas');
    container.appendChild(this.renderer.domElement);

    // Scene, Studio RoomEnvironment PMREM & Atmospheric Fog
    this.scene = new THREE.Scene();
    this.scene.background = this.sceneBgColor;
    this.fog = new THREE.FogExp2(0xc98b9e, 0.0036);
    this.scene.fog = this.fog;

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = envTex;
    this.scene.environmentIntensity = 0.25;
    pmrem.dispose();

    // Camera (far = 2600 so the entire 1 KM Dinosaur Island, 360° perimeter wall & sky roof doors render cleanly!)
    this.camera = new THREE.PerspectiveCamera(50, width / height, 0.25, 2600);
    this.camera.position.set(11.8, 3.0, 12.6);
    this.camera.lookAt(-4.0, 2.2, 10.0);
    _camCurrentLook.set(-4.0, 2.2, 10.0);

    // Warm Key Sun Light + Cool/Warm Sky-Ground Hemisphere Light
    this.hemiLight = new THREE.HemisphereLight(0xb684b5, 0x52414f, 0.50);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xff9966, 1.15);
    this.sunLight.position.set(-60, 24, -75);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    this.sunLight.shadow.camera.near = 10;
    this.sunLight.shadow.camera.far = 210;
    const d = 58;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.02;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    // Subtle cool counter-directional Rim Light (kept soft so day & night never look overbright)
    this.rimLight = new THREE.DirectionalLight(0x93c5fd, 0.08);
    this.rimLight.position.set(55, 28, 65);
    this.scene.add(this.rimLight);

    // Selective UnrealBloomPass for High/Ultra night/twilight glow (half-float RT without 4x MSAA fill-rate penalty)
    if (!this.isSoftwareGl) {
      const rt = new THREE.WebGLRenderTarget(width, height, {
        type: THREE.HalfFloatType,
      });
      this.composerRenderTarget = rt;
      this.composer = new EffectComposer(this.renderer, rt);
      this.composer.addPass(new RenderPass(this.scene, this.camera));
      this.bloomPass = new UnrealBloomPass(new THREE.Vector2(width, height), 0.24, 0.42, 0.88);
      this.composer.addPass(this.bloomPass);
      this.composer.addPass(new OutputPass());
    }
    this.applyQualitySettings();

    // Build Procedural Assets & World Modules
    this.textures = createProceduralTextures(this.renderer);
    this.skyWater = createSkyAndWater(this.scene);
    this.architecture = createWorldArchitecture(this.scene, this.textures, this.isSoftwareGl);
    this.nature = createWorldNature(this.scene, this.isSoftwareGl, this.textures);
    this.applySeasonFoliage();
    this.extremeWeather3D = createExtremeWeather3D(this.scene, this.isSoftwareGl);
    this.trainRig = createPassengerTrain(this.scene, this.isSoftwareGl);
    this.playerRig = createPlayerCharacter(this.scene, this.textures, this.isSoftwareGl);

    // New 5-Region Expansion Modules: Frosty the Ice Companion, En Illam Home, 4 New Regions, Bus & Boats
    this.companionRig = createCompanionRig(this.textures);
    this.scene.add(this.companionRig.group);
    this.scene.add(this.companionRig.worldFxGroup);

    this.personalHome = buildPersonalHome(this.textures, this.isSoftwareGl);
    this.scene.add(this.personalHome.group);

    this.regionsWorld = buildRegionsWorld(this.textures);
    this.scene.add(this.regionsWorld.group);

    this.sakuraTunnelChannelWorld = buildSakuraTunnelChannelWorld(this.textures, this.isSoftwareGl);
    this.scene.add(this.sakuraTunnelChannelWorld.group);

    this.adventureSkyBridgeWorld = buildAdventureSkyBridgeWorld();
    this.scene.add(this.adventureSkyBridgeWorld.group);

    this.undergroundRoadWorld = buildUndergroundRoadWorld();
    this.scene.add(this.undergroundRoadWorld.surfacePortalsGroup);
    this.scene.add(this.undergroundRoadWorld.tunnelInteriorGroup);

    this.vehiclesWorld = buildVehiclesWorld(this.textures);
    this.scene.add(this.vehiclesWorld.group);

    this.enchantedForest = buildEnchantedForestWorld(this.isSoftwareGl);
    this.scene.add(this.enchantedForest.group);

    this.peopleSystem = buildWorldPeople(this.isSoftwareGl);
    this.scene.add(this.peopleSystem.group);

    this.dinosaurIslandWorld = buildDinosaurIslandWorld(this.isSoftwareGl);
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      0,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.scene.add(this.dinosaurIslandWorld.group);

    this.firefliesWorld = buildFirefliesWorld(720);
    this.scene.add(this.firefliesWorld.group);

    this.wildlifeWorld = buildWildlifeWorld();
    this.wildlifeWorld.group.visible = false;
    this.scene.add(this.wildlifeWorld.group);

    this.birdFlockingWorld = buildBirdFlockingWorld(this.playerX, this.playerZ, this.season);
    this.scene.add(this.birdFlockingWorld.group);
    const initialFlockStats = this.birdFlockingWorld.getStats();
    this.lastFlockCountAttr = initialFlockStats.activeFlocks;
    this.lastFlockBirdsAttr = initialFlockStats.activeBirds;
    this.container.dataset.flockCount = String(initialFlockStats.activeFlocks);
    this.container.dataset.flockBirds = String(initialFlockStats.activeBirds);

    this.navigationGuide = buildNavigationGuide3D();
    this.scene.add(this.navigationGuide.group);

    this.midnightPortal = buildMidnightFrontierPortal();
    this.scene.add(this.midnightPortal.group);

    this.avsSnowHouse = buildAvsSnowHouse();
    this.scene.add(this.avsSnowHouse.group);

    this.frozenKingdom = buildFrozenKingdomWorld(this.isSoftwareGl);
    this.scene.add(this.frozenKingdom.surfaceGroup);
    this.scene.add(this.frozenKingdom.caveGroup);

    this.skyExplorerWorld = buildSkyExplorerWorld(this.skyExplorerState);
    this.scene.add(this.skyExplorerWorld.group);

    this.orangeHeliWorld = buildOrangeHeliWorld(this.isSoftwareGl);
    this.orangeHeliWorld.sync(this.orangeHeliState, 0, false);
    this.scene.add(this.orangeHeliWorld.group);

    this.vehicleGarageWorld = buildVehicleGarageWorld(this.isSoftwareGl);
    this.scene.add(this.vehicleGarageWorld.group);

    // Dedicated SSJ Tropical Sky Explorer Air Taxi (scheduled aerial route + on-demand mobile pickup!)
    const initialTaxiCraft: SkyExplorerState = {
      ...createInitialSkyExplorerState(),
      x: this.skyTaxi.x,
      y: this.skyTaxi.y,
      z: this.skyTaxi.z,
      heading: this.skyTaxi.heading,
    };
    this.skyTaxiWorld = buildSkyExplorerWorld(initialTaxiCraft);
    // Keep only the primary craft on the Air Taxi (hide its second twin clone) and add an illuminated SKY TAXI beacon!
    if (this.skyTaxiWorld.group.children.length > 1) {
      this.skyTaxiWorld.group.children[1].visible = false;
    }
    const taxiBeaconCanvas = document.createElement('canvas');
    taxiBeaconCanvas.width = 256;
    taxiBeaconCanvas.height = 96;
    const tbCtx = taxiBeaconCanvas.getContext('2d');
    if (tbCtx) {
      tbCtx.fillStyle = '#0f172a';
      tbCtx.fillRect(0, 0, 256, 96);
      tbCtx.strokeStyle = '#38bdf8';
      tbCtx.lineWidth = 6;
      tbCtx.strokeRect(4, 4, 248, 88);
      tbCtx.fillStyle = '#fde047';
      tbCtx.font = 'bold 40px sans-serif';
      tbCtx.textAlign = 'center';
      tbCtx.textBaseline = 'middle';
      tbCtx.fillText('SKY TAXI', 128, 50);
    }
    const taxiBeaconTex = new THREE.CanvasTexture(taxiBeaconCanvas);
    taxiBeaconTex.colorSpace = THREE.SRGBColorSpace;
    const taxiBeaconMesh = new THREE.Mesh(
      new THREE.BoxGeometry(2.1, 0.62, 0.34),
      new THREE.MeshStandardMaterial({
        map: taxiBeaconTex,
        emissive: new THREE.Color(0xfacc15),
        emissiveIntensity: 0.55,
        roughness: 0.25,
      })
    );
    taxiBeaconMesh.position.set(0, 3.35, 0);
    if (this.skyTaxiWorld.group.children[0]) {
      this.skyTaxiWorld.group.children[0].add(taxiBeaconMesh);
    }
    this.scene.add(this.skyTaxiWorld.group);

    // Offshore Ocean Universal Transportation Exhibition & Experience Complex
    this.exhibitionComplexWorld = buildExhibitionComplexWorld(this.textures, this.isSoftwareGl);
    this.scene.add(this.exhibitionComplexWorld.group);

    // Western Expanse: Thar Golden Desert Oasis & Walkable Grand Sandstone Pyramid Ruins
    this.desertOasisWorld = createDesertOasisWorld(this.scene);

    // 3D Hero Rigs, Armoured Batmobile, Standalone Hero VFX & Secret Underground House Vault
    this.heroRig = createHeroCharacterRig(this.isSoftwareGl);
    this.heroRig.group.visible = false;
    this.scene.add(this.heroRig.group);

    this.batmobileWorld = buildBatmobileWorld(this.isSoftwareGl);
    this.batmobileWorld.update(this.batmobileState, 0, 0.8);
    this.batmobileWorld.group.visible = !this.batmobileState.inVault;
    this.scene.add(this.batmobileWorld.group);

    this.aetheriaV01World = buildAetheriaV01World(this.isSoftwareGl);
    this.aetheriaV01World.sync(this.aetheriaV01State, 0, 0.016, false);
    this.aetheriaV01World.group.visible = !this.aetheriaV01State.inVault;
    this.scene.add(this.aetheriaV01World.group);

    this.heroVfxWorld = createHeroVfxSystem3D();
    this.scene.add(this.heroVfxWorld.group);

    this.homeVaultWorld = buildHomeUndergroundVault3D(this.isSoftwareGl);
    this.scene.add(this.homeVaultWorld.chamberGroup);
    this.scene.add(this.homeVaultWorld.surfacePortalGroup);
    this.scene.add(this.homeVaultWorld.carsGroup);

    this.airportMetroWorld = buildAirportMetroWorld(this.isSoftwareGl);
    this.scene.add(this.airportMetroWorld.surfaceGroup);
    this.scene.add(this.airportMetroWorld.undergroundGroup);
    this.scene.add(this.airportMetroWorld.airlinerGroup);
    this.scene.add(this.airportMetroWorld.parachuteGroup);

    this.oceanServicesWorld = buildOceanServicesWorld3D(this.isSoftwareGl);
    this.scene.add(this.oceanServicesWorld.rootGroup);

    this.snowmanTaxiWorld = buildSnowmanTaxiWorld3D();
    this.scene.add(this.snowmanTaxiWorld.group);

    this.expeditionVehiclesWorld = createExpeditionVehiclesWorld(!this.isSoftwareGl);
    this.scene.add(this.expeditionVehiclesWorld.root);
    this.expeditionVehiclesWorld.update({
      dt: 0.016,
      elapsed: 0,
      jeep: this.safariJeepState,
      vtol: this.vtolState,
      sportJetSki: this.sportJetSkiState,
      perfJetSki: this.perfJetSkiState,
      dirtBike: this.dirtBikeState,
      dirtBikeOccupied: false,
      dirtBikeHideRider: false,
      hoverGlider: this.hoverGliderState,
      hoverGliderOccupied: false,
      hoverGliderHideRider: false,
    });

    this.wildlifeEcosystemWorld = createWildlifeEcosystemWorld(this.wildlifeActors, !this.isSoftwareGl);
    this.wildlifeEcosystemWorld.root.visible = false;
    this.scene.add(this.wildlifeEcosystemWorld.root);

    this.underwaterOceanWorld = buildUnderwaterOceanWorld3D();
    this.scene.add(this.underwaterOceanWorld.root);
    this.scene.add(this.underwaterOceanWorld.surfaceIceGroup);

    // Vega Grand Prix & Stunt Circuit Island, Vaanam Voxel Sky Isles & In-World 3D Creator Studio
    this.grandPrixIslandWorld = buildGrandPrixIslandWorld(this.isSoftwareGl);
    this.grandPrixIslandWorld.group.visible = false;
    this.scene.add(this.grandPrixIslandWorld.group);

    this.livingTrafficWorld = buildLivingTrafficWorld(this.isSoftwareGl);
    this.scene.add(this.livingTrafficWorld.group);

    this.voxelSkyIslesWorld = buildVoxelSkyIslesWorld(this.isSoftwareGl);
    this.voxelBlocks = loadSavedVoxelBlocks();
    registerActiveVoxelBlocksForFloor(this.voxelBlocks);
    this.voxelSkyIslesWorld.syncPlayerBlocks(this.voxelBlocks);
    this.voxelSkyIslesWorld.group.visible = false;
    this.scene.add(this.voxelSkyIslesWorld.group);

    this.creatorStudioWorld = buildCreatorStudioWorld(this.isSoftwareGl);
    for (const savedBp of loadSavedCreatorBlueprints()) {
      this.creatorStudioWorld.spawnBlueprint(savedBp);
    }
    this.scene.add(this.creatorStudioWorld.group);

    this.japaneseCanalDistrictWorld = buildJapaneseCanalDistrictWorld(
      this.isSoftwareGl,
      this.canalConfig
    );
    this.canalConfig = this.japaneseCanalDistrictWorld.getConfig();
    registerActiveCanalConfigForTerrain(this.canalConfig);
    this.japaneseCanalDistrictWorld.group.visible = false;
    this.scene.add(this.japaneseCanalDistrictWorld.group);

    this.wildlifeIslandWorld = buildWildlifeIslandWorld(
      this.wildlifeIslandActors,
      this.isSoftwareGl
    );
    this.wildlifeIslandWorld.group.visible = false;
    this.scene.add(this.wildlifeIslandWorld.group);

    this.playerLanternRig = createPlayerLanternRig(this.scene, this.isSoftwareGl);

    this.container.dataset.activeHero = 'none';
    this.container.dataset.batmobileActive = 'false';
    this.container.dataset.lanternOn = 'false';
    this.container.dataset.inHomeVault = 'false';
    this.container.dataset.vaultHatchOpen = 'false';
    this.container.dataset.vaultHeight = String(VAULT_HEIGHT);
    this.container.dataset.vaultGateOpen = 'false';
    this.container.dataset.activeVaultCar = 'none';
    this.container.dataset.submarineActive = 'false';
    this.container.dataset.submarineDepth = '0';
    this.container.dataset.oceanSwimSeconds = '0';
    this.container.dataset.snowmanRescuePhase = 'idle';
    this.container.dataset.snowmanTaxiPhase = 'idle';

    this.staticColliders = [
      ...this.architecture.colliders,
      ...this.personalHome.colliders,
      ...this.regionsWorld.colliders,
      ...this.sakuraTunnelChannelWorld.colliders,
      ...this.enchantedForest.colliders,
      ...this.exhibitionComplexWorld.colliders,
      ...this.desertOasisWorld.colliders,
      ...this.airportMetroWorld.colliders,
      ...this.oceanServicesWorld.colliders,
      ...this.vehicleGarageWorld.colliders,
    ];
    this.prevMidnightOpen = isMidnightFrontierOpen(this.timeHours);
    this.refreshDynamicColliders();
    this.allInteractables = [
      ...this.architecture.interactables,
      ...this.personalHome.interactables,
      ...this.regionsWorld.interactables,
      ...this.sakuraTunnelChannelWorld.interactables,
      ...this.vehiclesWorld.interactables,
      ...this.enchantedForest.interactables,
      ...this.peopleSystem.interactables,
      ...this.exhibitionComplexWorld.interactables,
      ...this.desertOasisWorld.interactables,
      ...this.airportMetroWorld.surfaceInteractables,
      ...this.oceanServicesWorld.interactables,
      this.skyExplorerWorld.interactable,
      this.orangeHeliWorld.interactable,
      this.vehicleGarageWorld.interactable,
      this.dinosaurIslandWorld.gateInteractable,
      this.dinosaurIslandWorld.northGateInteractable,
      {
        id: 'creator_workshop_plinth',
        kind: 'creator_workshop',
        label: 'Open 3D Creator Studio (AI + .GLB Import)',
        sublabel: 'Press E or K · Generate 3D worlds or upload .GLB models',
        x: CREATOR_WORKSHOP_POS.x,
        y: groundHeightAt(CREATOR_WORKSHOP_POS.x, CREATOR_WORKSHOP_POS.z) + 1.2,
        z: CREATOR_WORKSHOP_POS.z,
        radius: 6.2,
      },
      {
        id: 'vaanam_voxel_sky_lift',
        kind: 'voxel_sky_lift',
        label: 'Ascend Sky Lift to Vaanam Voxel Sky Isles (34m)',
        sublabel: 'Press E · Floating 3D Voxel Builder & Jump Pads',
        x: VOXEL_SKY_LIFT_PIER.x,
        y: VOXEL_SKY_LIFT_PIER.y + 1.2,
        z: VOXEL_SKY_LIFT_PIER.z,
        radius: 6.5,
      },
    ];

    // Build O(log N) RBush spatial index over all static world interactables
    this.interactableSpatialIndex.clear();
    this.interactableSpatialIndex.loadMany([
      ...this.allInteractables.map((item) => ({ x: item.x, z: item.z, radius: item.radius, data: item })),
      ...this.frozenKingdom.surfaceInteractables.map((item) => ({
        x: item.x,
        z: item.z,
        radius: item.radius,
        data: item,
      })),
    ]);

    // Build three-mesh-bvh spatial bounds trees for accelerated camera wall-clearance checks
    this.bvhRaycaster.registerObject(this.architecture.group, 12);
    this.bvhRaycaster.registerObject(this.personalHome.group, 12);
    this.bvhRaycaster.registerObject(this.sakuraTunnelChannelWorld.group, 12);
    this.container.dataset.bvhMeshes = String(this.bvhRaycaster.meshCount);
    this.container.dataset.sakuraChannel = 'combined';

    // Initialize Web Worker terrain chunk streaming scheduler (with graceful main-thread fallback)
    this.initTerrainChunkWorker();
    this.stepChunkStreaming();

    this.audio = new DreamlineAudio();
    this.audio.setVolumes(this.settings.soundVolume, this.settings.musicVolume, this.settings.muted);

    // Initial placement before first frame
    this.playerY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
    this.companionState = createInitialCompanionState(this.playerX, this.playerY, this.playerZ);
    this.playerRig.setOutfit(this.homeState.outfit);
    this.trainRig.update(this.trainState, 0, 0.9);
    this.vehiclesWorld.syncBus(this.busState, 0, 0.9);
    this.vehiclesWorld.syncBoats(this.boats, 0);
    this.playerRig.setPose({
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      heading: this.playerHeading,
      speed: 0,
      turnRate: 0,
      transportMode: this.transportMode,
      isSitting: false,
      visible: true,
      lanternStrength: 0.9,
      elapsed: 0,
      dt: 0.016,
    });
    this.companionRig.setPose(this.companionState, 0);

    // Collect all local PointLight nodes once and permanently disable SpotLights (NUM_SPOT_LIGHTS = 0)
    // Maintain an invariant count of exactly 2 visible PointLights so Three.js NEVER recompiles GLSL shaders during movement or vehicle selection!
    this.sceneLocalLights = [];
    this.scene.traverse((obj) => {
      if (obj instanceof THREE.SpotLight) {
        obj.visible = false;
      } else if (obj instanceof THREE.PointLight) {
        this.sceneLocalLights.push(obj);
      }
    });
    for (let i = 0; i < 2; i++) {
      const fallbackLight = new THREE.PointLight(0x000000, 0, 1);
      fallbackLight.userData = { isFallbackPadLight: true };
      this.scene.add(fallbackLight);
      this.sceneLocalLights.push(fallbackLight);
    }
    this.updateLocalLightBudget();

    if (!this.isSoftwareGl) {
      // Pre-compile all vehicle, rider, hero, dinosaur island, wildlife, and underground vault materials with the exact invariant light count (2 PointLights, 0 SpotLights)
      const prevHeroVis = this.heroRig.group.visible;
      const prevBatVis = this.batmobileWorld.group.visible;
      const prevVaultVis = this.homeVaultWorld.chamberGroup.visible;
      const prevDinoVis = this.dinosaurIslandWorld.group.visible;
      const prevWildVis = this.wildlifeEcosystemWorld.root.visible;
      this.heroRig.group.visible = true;
      this.batmobileWorld.group.visible = true;
      this.homeVaultWorld.chamberGroup.visible = true;
      this.dinosaurIslandWorld.group.visible = true;
      this.wildlifeEcosystemWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: 0,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: true,
        dirtBikeHideRider: false,
        hoverGlider: this.hoverGliderState,
        hoverGliderOccupied: true,
        hoverGliderHideRider: false,
      });
      this.updateLocalLightBudget();
      this.renderer.compile(this.scene, this.camera);
      this.heroRig.group.visible = prevHeroVis;
      this.batmobileWorld.group.visible = prevBatVis;
      this.homeVaultWorld.chamberGroup.visible = prevVaultVis;
      this.dinosaurIslandWorld.group.visible = prevDinoVis;
      this.wildlifeEcosystemWorld.root.visible = prevWildVis;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: 0,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: false,
        dirtBikeHideRider: false,
        hoverGlider: this.hoverGliderState,
        hoverGliderOccupied: false,
        hoverGliderHideRider: false,
      });
      this.updateLocalLightBudget();
    }
    this.container.dataset.smoothMotion = 'active';

    this.bindEvents();
    this.resizeObserver = new ResizeObserver(() => this.handleResize());
    this.resizeObserver.observe(this.container);

    this.lastFrameMs = performance.now();
    this.emitHudSnapshot();
    this.tick();
  }

  private initTerrainChunkWorker(): void {
    if (typeof Worker === 'undefined') return;
    try {
      const worker = new Worker(new URL('../workers/terrainChunkWorker.ts', import.meta.url), {
        type: 'module',
      });
      worker.onmessage = (ev: MessageEvent<TerrainChunkResult>) => {
        if (this.disposed) return;
        const job = this.pendingChunkJobs.get(ev.data.requestId);
        if (!job) return;
        this.pendingChunkJobs.delete(ev.data.requestId);
        this.chunkScheduler.markLoaded(job.key, job.lod);
        this.container.dataset.cachedChunks = String(this.chunkScheduler.getCachedCount());
      };
      worker.onerror = () => {
        this.terrainChunkWorker?.terminate();
        this.terrainChunkWorker = null;
      };
      this.terrainChunkWorker = worker;
    } catch {
      this.terrainChunkWorker = null;
    }
  }

  private stepChunkStreaming(): void {
    const coord = this.chunkScheduler.worldToChunk(this.playerX, this.playerZ);
    if (coord.key === this.lastChunkStreamCenter && this.chunkScheduler.getCachedCount() > 0) {
      return;
    }
    const schedule = this.chunkScheduler.update(this.playerX, this.playerZ);
    this.lastChunkStreamCenter = schedule.centerKey;
    this.container.dataset.chunkCenter = schedule.centerKey;
    this.container.dataset.activeChunks = String(schedule.activeChunks.size);

    // Drop cancelled in-flight job trackers
    if (schedule.toCancel.length > 0) {
      const cancelSet = new Set(schedule.toCancel);
      for (const [reqId, job] of this.pendingChunkJobs) {
        if (cancelSet.has(job.key)) this.pendingChunkJobs.delete(reqId);
      }
    }

    // Dispatch up to 4 nearest chunks per boundary crossing to keep main thread buttery smooth
    const maxDispatch = Math.min(4, schedule.toLoad.length);
    for (let i = 0; i < maxDispatch; i++) {
      const item = schedule.toLoad[i];
      const gridResolution = item.lod === 'near' ? 24 : item.lod === 'mid' ? 12 : 6;
      const reqId = this.chunkWorkerReqSeq++;
      const req: TerrainChunkRequest = {
        requestId: reqId,
        cx: item.cx,
        cz: item.cz,
        chunkSize: this.chunkScheduler.chunkSize,
        gridResolution,
        seed: 20260402,
      };
      if (this.terrainChunkWorker) {
        this.pendingChunkJobs.set(reqId, { key: item.key, lod: item.lod });
        this.terrainChunkWorker.postMessage(req);
      } else {
        computeTerrainChunkBuffers(req);
        this.chunkScheduler.markLoaded(item.key, item.lod);
      }
    }
    this.container.dataset.cachedChunks = String(this.chunkScheduler.getCachedCount());
  }

  private updateLocalLightBudget(): void {
    const lights = this.sceneLocalLights;
    if (lights.length === 0) return;

    // Keep an invariant count of exactly 2 visible PointLights so NUM_POINT_LIGHTS is locked at 2 across the entire session (zero shader recompilation!)
    const targetActive = 2;
    const candidates = this._lightBudgetCandidates;
    candidates.length = 0;

    for (let i = 0; i < lights.length; i++) {
      const light = lights[i];
      let ancestorVisible = true;
      let p = light.parent;
      while (p) {
        if (!p.visible) {
          ancestorVisible = false;
          break;
        }
        p = p.parent;
      }
      if (!ancestorVisible) {
        light.visible = false;
        continue;
      }

      if (Boolean(light.userData?.isFallbackPadLight) || light.intensity <= 0.02) {
        candidates.push({ light, distSq: 1e12 + i, priority: 3 });
        continue;
      }

      const isPlayerLantern = Boolean(light.userData?.isPlayerLantern);
      const isTrainLight = Boolean(light.userData?.isTrainLight);
      const lx = isPlayerLantern ? this.playerX : isTrainLight ? this.trainState.worldX : light.position.x;
      const lz = isPlayerLantern ? this.playerZ : isTrainLight ? this.trainState.worldZ : light.position.z;
      const dx = lx - this.playerX;
      const dz = lz - this.playerZ;
      const distSq = dx * dx + dz * dz;
      const maxRange = this.inUndergroundCave
        ? 135
        : isPlayerLantern
        ? 250
        : isTrainLight
        ? 195
        : Math.max((light.distance || 24) * 2.2, 54);
      const inRange = distSq <= maxRange * maxRange;
      const priority = !inRange ? 2 : isPlayerLantern ? 0 : 1;
      candidates.push({ light, distSq, priority });
    }

    candidates.sort((a, b) => (a.priority !== b.priority ? a.priority - b.priority : a.distSq - b.distSq));
    for (let i = 0; i < candidates.length; i++) {
      candidates[i].light.visible = i < targetActive;
    }
  }

  private applyQualitySettings(): void {
    const nativeDpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
    const profile = resolveGraphicsProfile({
      quality: this.settings.graphicsQuality,
      isSoftwareGl: this.isSoftwareGl,
      devicePixelRatio: nativeDpr,
      resolutionScale: this.settings.resolutionScale,
      dynamicDprScale: this.dynamicDprScale,
    });
    this.cachedQualityProfile = profile;
    const clampedDpr = Math.max(0.6, profile.pixelRatio);
    const prevDpr = this.renderer.getPixelRatio();
    if (Math.abs(prevDpr - clampedDpr) > 0.01) {
      this.renderer.setPixelRatio(clampedDpr);
    }
    this.renderer.shadowMap.enabled = profile.shadowsEnabled;
    this.renderer.shadowMap.type = profile.softShadows
      ? THREE.PCFSoftShadowMap
      : THREE.PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.shadowMap.needsUpdate = true;
    const lagShadowBump = this.avgFrameMs > 24 ? 2 : 0;
    this.targetShadowRefreshInterval = profile.shadowUpdateInterval + lagShadowBump;

    if (this.scene) {
      this.scene.environmentIntensity = profile.envIntensityBoost;
    }
    if (this.rimLight) {
      this.rimLight.intensity = profile.rimLightIntensity;
    }
    if (this.sunLight) {
      const targetShadowSize = profile.shadowMapSize;
      if (this.sunLight.shadow.mapSize.x !== targetShadowSize) {
        this.sunLight.shadow.mapSize.set(targetShadowSize, targetShadowSize);
        if (this.sunLight.shadow.map) {
          this.sunLight.shadow.map.dispose();
          this.sunLight.shadow.map = null;
        }
      }
      const d = profile.shadowFrustumHalf;
      this.sunLight.shadow.camera.left = -d;
      this.sunLight.shadow.camera.right = d;
      this.sunLight.shadow.camera.top = d;
      this.sunLight.shadow.camera.bottom = -d;
      this.sunLight.shadow.camera.updateProjectionMatrix();
    }

    this.postProcessingEnabled = Boolean(
      this.composer && profile.bloomEnabled && !this.adaptiveBloomSuppressed
    );
    if (this.composer && this.bloomPass) {
      if (Math.abs(prevDpr - clampedDpr) > 0.01) {
        this.composer.setPixelRatio(clampedDpr);
      }
      this.bloomPass.strength = profile.bloomBaseStrength;
      this.bloomPass.radius = profile.bloomRadius;
      this.bloomPass.threshold = profile.bloomThreshold;
    }
    this.renderer.toneMappingExposure = profile.toneMappingExposureBase * this.settings.brightness;
  }

  private renderSceneFrame(): void {
    const nightDarkness = this.timeHours < 6.4 || this.timeHours > 18.4 ? 1 : 0;
    const inInterior = this.homeVaultState.inVault || this.inUndergroundMetro || this.inUndergroundCave;
    // Only invoke multi-pass bloom composer at sunset/night or inside glowing underground chambers;
    // during bright daytime or under high GPU load render directly for maximum FPS throughput!
    if (
      this.postProcessingEnabled &&
      !this.adaptiveBloomSuppressed &&
      this.composer &&
      this.bloomPass &&
      this.cachedQualityProfile &&
      (nightDarkness > 0 || inInterior)
    ) {
      this.bloomPass.strength = computeDynamicBloomStrength(
        this.cachedQualityProfile,
        nightDarkness,
        inInterior
      );
      this.composer.render();
    } else {
      this.renderer.render(this.scene, this.camera);
    }
  }

  private handleResize(): void {
    if (this.disposed) return;
    const width = Math.max(this.container.clientWidth, window.innerWidth, 320);
    const height = Math.max(this.container.clientHeight, window.innerHeight, 240);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
    if (this.composer) {
      this.composer.setSize(width, height);
    }
    this.renderSceneFrame();
  }

  private renderImmediate(): void {
    if (this.disposed) return;
    this.lastFrameMs = performance.now();
    this.updateCamera(0.016, true);
    if (this.isSoftwareGl) {
      this.updateSimulation(0.001);
      this.renderSceneFrame();
    }
  }

  private speakCompanion(
    context: 'coastal' | 'snow' | 'sakura' | 'countryside' | 'lake_camp' | 'desert' | 'airport' | 'home' | 'igloo' | 'train' | 'bus' | 'boat' | 'campfire' | 'night' | 'general',
    force = false
  ): void {
    if (!force && this.companionState.cooldownTimer > 0) return;
    const line = pickContextualDialogue(context, this.companionMemory, force);
    if (!line) return;
    this.companionState.currentLine = line;
    this.companionState.lineTimer = 6.2;
    this.companionState.cooldownTimer = 14.0;
    this.emitHudSnapshot();
  }

  public chatWithCompanion(): void {
    this.audio.unlock();
    if (this.companionState.restingInIgloo) {
      this.speakCompanion('igloo', true);
      return;
    }
    this.companionState = triggerFrostyEmote(this.companionState, 'wave', 2.6);
    if (this.activeVehicle === 'train') this.speakCompanion('train', true);
    else if (this.activeVehicle === 'bus') this.speakCompanion('bus', true);
    else if (this.activeVehicle === 'boat') this.speakCompanion('boat', true);
    else if (Math.hypot(this.playerX - HOME_CENTER.x, this.playerZ - HOME_CENTER.z) < 16) {
      this.speakCompanion('home', true);
    } else if (getTimePeriod(this.timeHours) === 'night') {
      this.speakCompanion('night', true);
    } else {
      this.speakCompanion(getRegionAt(this.playerX, this.playerZ), true);
    }
  }

  public playFrostyEmote(emote: FrostyEmote): void {
    this.audio.unlock();
    this.companionState = triggerFrostyEmote(this.companionState, emote, 3.8);
    if (emote === 'snowball') {
      const fx = this.companionState.x + Math.sin(this.companionState.heading) * 0.85;
      const fz = this.companionState.z + Math.cos(this.companionState.heading) * 0.85;
      const fy = walkableHeightWithFloor(fx, fz, this.companionState.y);
      this.companionRig.spawnSnowSculpture(fx, fy, fz);
      recordCompanionMilestone(
        this.companionMemory,
        'sculpture',
        'Frosty sculpted a tiny sparkling snow buddy!'
      );
      this.showNotice('Frosty crafted a tiny sparkling snow sculpture!');
      this.speakCompanion('snow', true);
    } else if (emote === 'dance') {
      this.showNotice('Frosty is doing a joyful snow dance!');
    } else if (emote === 'wave') {
      this.showNotice('Frosty waves happily with icy mittens!');
    } else if (emote === 'happy_bounce') {
      this.showNotice('Frosty bounces with sparkling joy!');
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setOutfit(outfit: BoyOutfitId): void {
    this.homeState = { ...this.homeState, outfit };
    this.playerRig.setOutfit(outfit);
    const meta = getAvatarMeta(outfit);
    this.showNotice(`Now wearing ${meta.name}`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleIglooManForm(): void {
    this.audio.unlock();
    const next: BoyOutfitId =
      this.homeState.outfit === 'igloo_man' ? 'navy_jacket' : 'igloo_man';
    this.audio.playIcelandTransform(next === 'igloo_man');
    this.setOutfit(next);
  }

  public setHomeDecor(decorStyle: HomeDecorStyle): void {
    this.homeState = { ...this.homeState, decorStyle };
    this.showNotice(`Updated En Illam decor style`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleFairyLights(): void {
    this.homeState = { ...this.homeState, fairyLightsOn: !this.homeState.fairyLightsOn };
    this.showNotice(this.homeState.fairyLightsOn ? 'Warm balcony fairy lights ON' : 'Balcony fairy lights OFF');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public sleepUntil(targetHour: number, label: string): void {
    this.timeHours = normalizeHours(targetHour);
    this.showNotice(label);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cookAtHome(): void {
    this.homeState = { ...this.homeState, mealsPrepared: this.homeState.mealsPrepared + 1 };
    recordCompanionMilestone(this.companionMemory, 'home', 'Brewed warm Filter Kaapi together at En Illam.');
    this.showNotice('Brewed fresh Filter Kaapi & hot dosai in En Illam kitchen');
    this.speakCompanion('home', true);
    this.emitHudSnapshot();
  }

  public updateHomePostcardWall(dataUrl?: string): void {
    this.personalHome.updatePostcardDisplay(dataUrl);
  }

  private onKeyDown = (e: KeyboardEvent) => {
    const target = e.target as HTMLElement | null;
    if (target && (target.tagName === 'INPUT' || target.tagName === 'SELECT' || target.tagName === 'TEXTAREA')) {
      return;
    }

    const code = e.code;
    this.audio.unlock();
    if (this.mode === 'title') return;

    if (code === 'Escape') {
      if (this.pointerLocked) {
        this.exitPointerLock();
        return;
      }
      e.preventDefault();
      if (this.mode === 'playing') {
        this.callbacks.onModeChangeRequest('paused');
      } else {
        this.callbacks.onModeChangeRequest('playing');
      }
      return;
    }

    if (code === 'KeyP' && (this.mode === 'playing' || this.mode === 'mobile_phone')) {
      e.preventDefault();
      this.callbacks.onModeChangeRequest(this.mode === 'mobile_phone' ? 'playing' : 'mobile_phone');
      return;
    }

    if (code === 'KeyM' && (this.mode === 'playing' || this.mode === 'map')) {
      e.preventDefault();
      this.callbacks.onModeChangeRequest(this.mode === 'map' ? 'playing' : 'map');
      return;
    }

    if (code === 'KeyC' && (this.mode === 'playing' || this.mode === 'camera')) {
      // Allow holding C to dive underwater smoothly when swimming on foot!
      if (this.mode === 'playing' && this.isSwimming && this.activeVehicle === 'none') {
        e.preventDefault();
        return;
      }
      e.preventDefault();
      const isExpeditionRide =
        this.activeVehicle === 'safari_jeep' ||
        this.activeVehicle === 'vtol_aircraft' ||
        this.activeVehicle === 'jetski_sport' ||
        this.activeVehicle === 'jetski_perf' ||
        this.activeVehicle === 'dirt_bike_49cc' ||
        this.activeVehicle === 'hover_glider';
      if (this.mode === 'playing' && isExpeditionRide) {
        this.cycleCameraPerspective();
      } else if (this.mode === 'playing' && this.activeVehicle === 'none' && this.heroState.activeHeroId) {
        this.cycleActiveHeroOutfit();
      } else {
        this.callbacks.onModeChangeRequest(this.mode === 'camera' ? 'playing' : 'camera');
      }
      return;
    }

    if (code === 'KeyJ' && (this.mode === 'playing' || this.mode === 'journal')) {
      if (this.mode === 'playing' && this.dinosaurIslandState.onIsland) {
        e.preventDefault();
        this.toggleSafariCar();
        return;
      }
      e.preventDefault();
      this.callbacks.onModeChangeRequest(this.mode === 'journal' ? 'playing' : 'journal');
      return;
    }
    if (code === 'KeyU' && (this.mode === 'playing' || this.mode === 'hero_armory')) {
      e.preventDefault();
      this.callbacks.onModeChangeRequest(this.mode === 'hero_armory' ? 'playing' : 'hero_armory');
      return;
    }
    if (code === 'KeyK' && (this.mode === 'playing' || this.mode === 'creator_studio')) {
      e.preventDefault();
      this.callbacks.onModeChangeRequest(this.mode === 'creator_studio' ? 'playing' : 'creator_studio');
      return;
    }
    if (this.mode === 'playing' && isOnFloatingVoxelIsles(this.playerX, this.playerY, this.playerZ)) {
      if (code === 'KeyB' && !e.repeat) {
        e.preventDefault();
        this.placeVoxelBlock();
        return;
      }
      if (code === 'Backspace' && !e.repeat) {
        e.preventDefault();
        this.removeVoxelBlock();
        return;
      }
    }

    if (this.mode === 'playing') {
      if (
        code === 'ArrowUp' ||
        code === 'ArrowDown' ||
        code === 'ArrowLeft' ||
        code === 'ArrowRight'
      ) {
        e.preventDefault();
      }
      if (code === 'KeyF' && this.dinosaurIslandState.onIsland) {
        e.preventDefault();
        this.fireDinosaurAk47();
        return;
      }
      if (code === 'KeyQ' && this.activeVehicle === 'none' && this.heroState.activeHeroId && !this.isSwimming) {
        e.preventDefault();
        this.triggerHeroPrimaryPower();
        return;
      }
      if (
        code === 'KeyF' &&
        !this.dinosaurIslandState.onIsland &&
        this.activeVehicle === 'none' &&
        this.heroState.activeHeroId
      ) {
        e.preventDefault();
        this.toggleHeroFlightOrSpecial();
        return;
      }
      if (code === 'Space' && this.activeVehicle === 'none') {
        e.preventDefault();
        if (!e.repeat) {
          if (this.heroState.isWebSwinging && this.webSwingState.active) {
            // Insomniac Apex Web Release + 360° Acrobatic Mid-Air Spin/Flip!
            const rel = releaseWebSwingWithSpin(this.webSwingState, this.playerHeading);
            this.heroState.isWebSwinging = false;
            this.webSwingState.active = false;
            this.playerVx = rel.vx;
            this.playerVz = rel.vz;
            this.jumpState.isAirborne = true;
            this.jumpState.velocityY = rel.vy;
            this.heroState.airTrickKind = rel.trickKind;
            this.heroState.airTrickTimer = 0.85;
            this.heroState.airTrickAngle = 0;
            this.audio.playJump(rel.apexBonus ? 1.32 : 1.16);
            this.showNotice(
              rel.apexBonus
                ? `Apex Launch! ${rel.trickKind.replace('_', ' ').toUpperCase()}!`
                : `Web Spin Release · ${rel.trickKind.replace('_', ' ').toUpperCase()}!`
            );
          } else if (!this.heroState.isFlying) {
            this.triggerJump();
          }
        }
        return;
      }
      if (code === 'KeyX' && this.activeVehicle === 'none' && this.heroState.activeHeroId) {
        e.preventDefault();
        this.triggerHeroDodge();
        return;
      }
      if (code === 'KeyE') {
        e.preventDefault();
        this.triggerPrimaryInteract();
        return;
      }
      if (code === 'KeyH') {
        e.preventDefault();
        if (this.activeVehicle === 'train' && this.trainDriverMode) {
          this.soundTrainHorn();
        } else if (this.activeVehicle === 'bus' && this.busDriverMode) {
          this.soundBusHorn();
        } else if (this.activeVehicle === 'camper') {
          this.toggleCamperHazards();
        } else if (this.activeVehicle === 'batmobile') {
          this.toggleBatmobileLights();
        } else {
          this.chatWithCompanion();
        }
        return;
      }
      if (code === 'KeyO') {
        if (this.activeVehicle === 'train' && this.trainDriverMode) {
          e.preventDefault();
          this.toggleTrainManualDoors();
          return;
        }
        if (this.activeVehicle === 'bus' && this.busDriverMode) {
          e.preventDefault();
          this.toggleBusManualDoors();
          return;
        }
        if (this.activeVehicle === 'camper') {
          e.preventDefault();
          this.toggleCamperDoors();
          return;
        }
        if (this.activeVehicle === 'batmobile') {
          e.preventDefault();
          this.toggleBatmobileCanopy();
          return;
        }
        if (this.activeVehicle === 'aetheria_v01') {
          e.preventDefault();
          this.toggleAetheriaDoors();
          return;
        }
      }
      if (code === 'KeyC') {
        e.preventDefault();
        this.cycleCameraPerspective();
        return;
      }
      if (code === 'KeyF' && this.activeVehicle === 'aetheria_v01') {
        e.preventDefault();
        this.toggleAetheriaFlightMode();
        return;
      }
      if (this.activeVehicle === 'aetheria_v01') {
        if (code === 'KeyB') {
          e.preventDefault();
          this.toggleAetheriaSubmarineMode();
          return;
        }
        if (code === 'Equal' || code === 'NumpadAdd' || code === 'BracketRight') {
          e.preventDefault();
          const step = (this.aetheriaV01State.topSpeedKmh ?? 320) >= 1000 ? 250 : 100;
          this.adjustAetheriaTopSpeed(step);
          return;
        }
        if (code === 'Minus' || code === 'NumpadSubtract' || code === 'BracketLeft') {
          e.preventDefault();
          const step = (this.aetheriaV01State.topSpeedKmh ?? 320) > 1000 ? -250 : -100;
          this.adjustAetheriaTopSpeed(step);
          return;
        }
        if (code === 'KeyU') {
          e.preventDefault();
          this.toggleAetheriaUnlimitedSpeed();
          return;
        }
      }
      if (code === 'KeyF' && this.activeVehicle !== 'vtol_aircraft') {
        e.preventDefault();
        this.photographWildlifeInViewfinder();
        return;
      }
      if (code === 'KeyL' && this.activeVehicle === 'safari_jeep') {
        e.preventDefault();
        this.toggleSafariJeepLights();
        return;
      }
      if (code === 'KeyH' && this.activeVehicle === 'vtol_aircraft') {
        e.preventDefault();
        this.toggleVtolHoverMode();
        return;
      }
      if (code === 'KeyL' && this.activeVehicle === 'camper') {
        e.preventDefault();
        this.toggleCamperLights();
        return;
      }
      if (code === 'KeyL' && this.activeVehicle === 'batmobile') {
        e.preventDefault();
        this.toggleBatmobileLights();
        return;
      }
      if (code === 'KeyL' && this.activeVehicle === 'vault_car') {
        e.preventDefault();
        this.toggleVaultCarLights();
        return;
      }
      if (code === 'KeyL' && this.activeVehicle === 'submarine') {
        e.preventDefault();
        this.toggleSubmarineSearchlight();
        return;
      }
      if (code === 'KeyL') {
        e.preventDefault();
        this.togglePersonalLantern();
        return;
      }
      if (code === 'KeyG') {
        e.preventDefault();
        if (
          this.activeVehicle === 'none' &&
          !this.inUndergroundCave &&
          !this.inUndergroundMetro &&
          !this.homeVaultState.inVault
        ) {
          const gY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
          if (this.parachuteState.active || this.playerY > gY + 2.4) {
            this.toggleParachute();
            return;
          }
        }
        const regionNow = getRegionAt(this.playerX, this.playerZ);
        this.playFrostyEmote(regionNow === 'snow' ? 'snowball' : 'wave');
        return;
      }
      if (code === 'KeyV') {
        if (
          this.activeVehicle === 'train' ||
          this.activeVehicle === 'bus' ||
          this.activeVehicle === 'camper'
        ) {
          e.preventDefault();
          this.toggleTrainViewMode();
          return;
        }
        if (this.activeVehicle === 'batmobile') {
          e.preventDefault();
          this.cycleBatmobileCamera();
          return;
        }
        if (this.activeVehicle === 'aetheria_v01') {
          e.preventDefault();
          this.cameraPerspective = this.cameraPerspective === 'cockpit' ? 'chase' : 'cockpit';
          this.showNotice(
            this.cameraPerspective === 'cockpit'
              ? 'AETHERIA V-01 · Cockpit POV (Holographic HUD & Yoke)'
              : 'AETHERIA V-01 · Exterior Chase Camera'
          );
          this.emitHudSnapshot();
          return;
        }
        if (this.activeVehicle === 'none' && this.heroState.activeHeroId) {
          e.preventDefault();
          this.cycleActiveHeroOutfit();
          return;
        }
      }
      // User-configurable vehicle spawn hotkeys (K, B, or any assigned letter A-Z!)
      const customHotkeyVehicleId = this.vehicleHotkeys[code];
      if (customHotkeyVehicleId) {
        e.preventDefault();
        const entry = getCatalogueVehicleById(customHotkeyVehicleId);
        this.spawnCatalogueVehicle(customHotkeyVehicleId, true);
        if (!this.inUndergroundRoad || isVehicleAllowedInUndergroundRoad(customHotkeyVehicleId)) {
          this.showNotice(`Hotkey [${formatHotkeyLetter(code)}] -> Summoned ${entry.name}!`);
        }
        return;
      }
      if (code === 'KeyI') {
        e.preventDefault();
        if (!e.repeat) {
          this.toggleGiantSmall();
        }
        return;
      }
      if (code === 'KeyN') {
        e.preventDefault();
        if (this.dinosaurIslandState.onIsland) {
          this.spawnNextDinosaurWave();
        } else {
          this.toggleNightMode();
        }
        return;
      }
      if (code === 'Digit1') {
        e.preventDefault();
        this.setTransportMode('walk');
        return;
      }
      if (code === 'Digit2' || code === 'KeyB') {
        e.preventDefault();
        this.setTransportMode(this.transportMode === 'bicycle' ? 'walk' : 'bicycle');
        return;
      }
      if (code === 'Digit3' || code === 'KeyK') {
        e.preventDefault();
        if (code === 'KeyK' && this.dinosaurIslandState.onIsland) {
          this.fireDinosaurAk47();
          return;
        }
        this.setTransportMode(this.transportMode === 'skateboard' ? 'walk' : 'skateboard');
        return;
      }
      if (code === 'KeyR') {
        if (this.activeVehicle === 'camper') {
          e.preventDefault();
          this.toggleCamperRoof();
          return;
        }
        if (this.activeVehicle === 'batmobile') {
          e.preventDefault();
          this.repairBatmobileNow();
          return;
        }
        if (this.activeVehicle === 'none' && this.heroState.activeHeroId) {
          e.preventDefault();
          this.triggerHeroSecondaryPower();
          return;
        }
        if (this.transportMode === 'bicycle' && this.activeVehicle === 'none') {
          e.preventDefault();
          this.ringBicycleBell();
          return;
        }
      }
    }

    this.keysHeld.add(code);
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keysHeld.delete(e.code);
  };

  private requestCanvasPointerLock(): void {
    if (typeof document === 'undefined') return;
    if (this.mode !== 'playing' && this.mode !== 'camera') return;
    const dom = this.renderer.domElement as HTMLElement & {
      requestPointerLock?: (options?: { unadjustedMovement?: boolean }) => Promise<void> | void;
    };
    if (!dom || typeof dom.requestPointerLock !== 'function') return;
    if (document.pointerLockElement === dom) return;
    try {
      const maybePromise = dom.requestPointerLock({ unadjustedMovement: true });
      if (maybePromise && typeof (maybePromise as Promise<void>).catch === 'function') {
        (maybePromise as Promise<void>).catch(() => {
          try {
            dom.requestPointerLock?.();
          } catch {
            // Ignore iframe/browser security rejection and fall back to drag orbit
          }
        });
      }
    } catch {
      try {
        dom.requestPointerLock();
      } catch {
        // Ignore if pointer lock is disallowed
      }
    }
  }

  private exitPointerLock(): void {
    if (typeof document === 'undefined') return;
    const dom = this.renderer?.domElement;
    if (document.pointerLockElement === dom && typeof document.exitPointerLock === 'function') {
      try {
        document.exitPointerLock();
      } catch {
        // Ignore
      }
    }
    this.pointerLocked = false;
    this.pointerLockBuffer.accumDx = 0;
    this.pointerLockBuffer.accumDy = 0;
    this.pointerLockBuffer.eventCount = 0;
    if (this.container) {
      this.container.dataset.pointerLocked = 'false';
    }
  }

  private onPointerLockChange = () => {
    const dom = this.renderer?.domElement;
    const locked = typeof document !== 'undefined' && document.pointerLockElement === dom;
    this.pointerLocked = locked;
    this.pointerLockBuffer.accumDx = 0;
    this.pointerLockBuffer.accumDy = 0;
    this.pointerLockBuffer.eventCount = 0;
    if (this.container) {
      this.container.dataset.pointerLocked = locked ? 'true' : 'false';
    }
    if (locked) {
      this.showNotice('Mouse Look Locked · Move mouse to look around · Press Esc to show cursor');
    }
  };

  private onPointerDown = (e: PointerEvent) => {
    this.audio.unlock();
    if (this.mode !== 'playing' && this.mode !== 'camera' && this.mode !== 'exhibition_vehicle') return;
    if (e.pointerType === 'mouse' && e.button !== 0 && e.button !== 2) return;

    // On PC/Laptop mouse click directly on the 3D canvas: engage HTML5 Pointer Lock
    // so the cursor disappears and free mouse movement rotates the 3D screen smoothly!
    if (
      e.pointerType === 'mouse' &&
      e.button === 0 &&
      (this.mode === 'playing' || this.mode === 'camera') &&
      !this.pointerLocked
    ) {
      this.requestCanvasPointerLock();
    }

    const res = beginScreenPointer(this.screenTouch, {
      pointerId: e.pointerId,
      pointerType: e.pointerType,
      clientX: e.clientX,
      clientY: e.clientY,
      allowTouchMove: this.mode === 'playing',
      fixedJoystickActive: this.fixedJoystickActive,
    });
    this.screenTouch = res.state;
    if (res.role === 'move') {
      this.callbacks.onTouchPadUpdate?.(getTouchMovePadVisual(this.screenTouch));
    }
  };

  private onPointerMove = (e: PointerEvent) => {
    if (this.mode !== 'playing' && this.mode !== 'camera' && this.mode !== 'exhibition_vehicle') return;

    // 1. PC Free Mouse Look (HTML5 Pointer Lock active): buffer raw movementX / movementY deltas
    //    and consume once per animation frame inside updateCamera() to prevent 1000Hz polling stutter!
    if (
      this.pointerLocked &&
      (e.pointerType === 'mouse' || typeof document !== 'undefined' && document.pointerLockElement === this.renderer.domElement)
    ) {
      accumulatePointerLockDelta(this.pointerLockBuffer, e.movementX || 0, e.movementY || 0);
      return;
    }

    // 2. Touch / Click-and-Drag Orbit fallback (mobile & unlocked cursor)
    if (e.pointerId !== this.screenTouch.movePointerId && e.pointerId !== this.screenTouch.cameraPointerId) {
      return;
    }
    const res = moveScreenPointer(this.screenTouch, {
      pointerId: e.pointerId,
      clientX: e.clientX,
      clientY: e.clientY,
    });
    this.screenTouch = res.state;
    if (res.role === 'move') {
      this.callbacks.onTouchPadUpdate?.(getTouchMovePadVisual(this.screenTouch));
    } else if (res.role === 'camera') {
      const sens = 0.0052 * this.settings.mouseSensitivity * this.settings.cameraSensitivity;
      // Feed decoupled orbit targets + subtle release inertia so screen panning is critically damped & silky smooth
      const minPitch = this.isLookToFlyActive() ? -0.78 : -0.18;
      applyScreenOrbitInput(this.smoothCam, res.camDx, res.camDy, sens, minPitch, 1.05);
    }
  };

  private isLookToFlyActive(): boolean {
    return (
      (this.activeVehicle === 'none' && (this.heroState.isFlying || this.isSwimming)) ||
      this.activeVehicle === 'hover_glider' ||
      this.activeVehicle === 'vtol_aircraft' ||
      this.activeVehicle === 'orange_heli' ||
      this.activeVehicle === 'sky_explorer' ||
      this.activeVehicle === 'airliner'
    );
  }

  private onPointerUp = (e: PointerEvent) => {
    const wasMove = e.pointerId === this.screenTouch.movePointerId;
    if (!wasMove && e.pointerId !== this.screenTouch.cameraPointerId) return;
    this.screenTouch = endScreenPointer(this.screenTouch, e.pointerId);
    if (wasMove) {
      this.callbacks.onTouchPadUpdate?.(getTouchMovePadVisual(this.screenTouch));
    }
  };

  private onWheel = (e: WheelEvent) => {
    if (this.mode === 'playing') {
      applyScreenZoomInput(this.smoothCam, e.deltaY, 3.2, 12.5);
    } else if (this.mode === 'camera') {
      this.photoFov = THREE.MathUtils.clamp(this.photoFov + e.deltaY * 0.025, 24, 78);
    }
  };

  private onWindowBlur = () => {
    this.exitPointerLock();
    this.keysHeld.clear();
    this.joyRight = 0;
    this.joyForward = 0;
    this.fixedJoystickActive = false;
    this.mobileSprint = false;
    const hadTouchPad = this.screenTouch.active;
    this.screenTouch = createInitialScreenTouchState();
    if (hadTouchPad) {
      this.callbacks.onTouchPadUpdate?.(getTouchMovePadVisual(this.screenTouch));
    }
  };

  private onContextLost = (e: Event) => {
    e.preventDefault();
    this.callbacks.onWebglLost?.();
  };

  private bindEvents(): void {
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    window.addEventListener('blur', this.onWindowBlur);
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerlockchange', this.onPointerLockChange);
    }
    const dom = this.renderer.domElement;
    dom.addEventListener('pointerdown', this.onPointerDown);
    window.addEventListener('pointermove', this.onPointerMove);
    window.addEventListener('pointerup', this.onPointerUp);
    window.addEventListener('pointercancel', this.onPointerUp);
    dom.addEventListener('wheel', this.onWheel, { passive: true });
    dom.addEventListener('webglcontextlost', this.onContextLost);
  }

  public setMode(mode: GameMode): void {
    const prev = this.mode;
    this.mode = mode;
    if (mode !== 'playing' && mode !== 'camera') {
      this.exitPointerLock();
    }
    this.keysHeld.clear();
    this.joyRight = 0;
    this.joyForward = 0;
    this.fixedJoystickActive = false;
    this.mobileSprint = false;
    const hadTouchPad = this.screenTouch.active;
    this.screenTouch = createInitialScreenTouchState();
    if (hadTouchPad) {
      this.callbacks.onTouchPadUpdate?.(getTouchMovePadVisual(this.screenTouch));
    }
    this.audio.setPaused(mode === 'paused');

    if (prev === 'title' && mode === 'playing') {
      this.audio.unlock();
      this.camYaw = 0.55;
      this.camPitch = 0.14;
      this.camDistance = 4.6;
      this.snapThirdPersonCamera();
    }

    if (prev === 'route_select' && mode === 'playing') {
      // Release dwell hold when closing route selector
      this.trainState = { ...this.trainState, dwellHold: false };
    }

    if (mode !== 'camera') {
      const metrics = getScaleGameplayMetrics(
        this.icelandState.playerScale,
        this.isSitting,
        this.transportMode === 'bicycle'
      );
      this.camera.fov = 52 + metrics.cameraFovBonus;
      this.camera.updateProjectionMatrix();
    }

    this.emitHudSnapshot();
  }

  private snapThirdPersonCamera(): void {
    if (this.activeVehicle === 'submarine') {
      const sub = this.submarineState;
      const dist = 13.5;
      _camTargetLook.set(
        sub.x + Math.sin(sub.heading) * 3.5,
        sub.y + 0.8,
        sub.z + Math.cos(sub.heading) * 3.5
      );
      _camTargetPos.set(
        sub.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
        sub.y + Math.sin(this.camPitch) * dist + 3.6,
        sub.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
      );
      this.camera.position.copy(_camTargetPos);
      _camCurrentLook.copy(_camTargetLook);
      this.camera.lookAt(_camCurrentLook);
      syncSmoothCameraImmediate(this.smoothCam, {
        yaw: this.camYaw,
        pitch: this.camPitch,
        distance: dist,
        posX: _camTargetPos.x,
        posY: _camTargetPos.y,
        posZ: _camTargetPos.z,
        lookX: _camTargetLook.x,
        lookY: _camTargetLook.y,
        lookZ: _camTargetLook.z,
        anchorX: sub.x,
        anchorY: sub.y,
        anchorZ: sub.z,
        fov: this.camera.fov,
      });
      return;
    }

    const metrics = getScaleGameplayMetrics(
      this.icelandState.playerScale,
      this.isSitting,
      this.transportMode === 'bicycle'
    );
    const effDist = this.camDistance * metrics.cameraDistanceMultiplier;
    const focusY = this.playerY + metrics.cameraFocusHeight;
    const horiz = Math.cos(this.camPitch) * effDist;
    const rawDirX = Math.sin(this.camYaw) * horiz;
    const rawDirZ = Math.cos(this.camYaw) * horiz;
    const desiredX = this.playerX + rawDirX;
    const desiredZ = this.playerZ + rawDirZ;
    const groundAtCam = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y
      : this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : this.inUndergroundMetro
          ? getUndergroundMetroFloorY(desiredX, desiredZ)
          : this.inUndergroundCave
            ? getCaveFloorHeightAt(desiredX, desiredZ)
            : walkableHeightWithFloor(desiredX, desiredZ, this.playerY);
    const rawSafeY = Math.max(
      focusY + Math.sin(this.camPitch) * effDist + 0.35 * metrics.cameraDistanceMultiplier,
      groundAtCam + (this.homeVaultState.inVault || this.inUndergroundRoad ? 0.9 : metrics.cameraGroundClearance)
    );
    const safeY = this.homeVaultState.inVault
      ? Math.min(VAULT_CEILING_Y - 1.0, rawSafeY)
      : this.inUndergroundRoad
        ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.85, rawSafeY)
        : this.inUndergroundMetro
          ? Math.min(METRO_FLOOR_Y + 9.2, rawSafeY)
          : this.inUndergroundCave
            ? Math.min(CAVE_FLOOR_Y + 9.0, rawSafeY)
            : rawSafeY;
    this.camera.position.set(desiredX, safeY, desiredZ);
    _camCurrentLook.set(this.playerX, focusY, this.playerZ);
    this.camera.lookAt(_camCurrentLook);
    syncSmoothCameraImmediate(this.smoothCam, {
      yaw: this.camYaw,
      pitch: this.camPitch,
      distance: this.camDistance,
      posX: desiredX,
      posY: safeY,
      posZ: desiredZ,
      lookX: this.playerX,
      lookY: focusY,
      lookZ: this.playerZ,
      anchorX: this.playerX,
      anchorY: this.playerY,
      anchorZ: this.playerZ,
      fov: 52 + metrics.cameraFovBonus,
    });
    syncSmoothLocomotionImmediate(
      this.smoothLoco,
      this.playerX,
      this.playerY,
      this.playerZ,
      this.playerHeading
    );
    this.smoothVisualY = this.playerY;
    this.smoothBankRad = 0;
    this.smoothPitchLeanRad = 0;
    this.lastCamYawSynced = this.camYaw;
    this.lastCamPitchSynced = this.camPitch;
    this.lastCamDistSynced = this.camDistance;
  }

  public updateSettings(next: GameSettings): void {
    this.settings = { ...next };
    this.applyQualitySettings();
    this.audio.setVolumes(next.soundVolume, next.musicVolume, next.muted);
  }

  public setTimeHours(hours: number): void {
    this.timeHours = normalizeHours(hours);
    this.dinosaurIslandState = snapJurassicRoofDoorsForTime(this.dinosaurIslandState, this.timeHours);
    this.firefliesWorld.snapVisibility(this.timeHours, this.weather);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleNightMode(): void {
    this.audio.unlock();
    const res = toggleNightModeHours(this.timeHours);
    this.timeHours = res.hours;
    this.dinosaurIslandState = snapJurassicRoofDoorsForTime(this.dinosaurIslandState, this.timeHours);
    // Preserve player's explicit manual lantern OFF/ON choice; only auto-light if player hasn't manually toggled
    if (this.playerLanternState.manualOverride === null) {
      this.playerLanternState = setPlayerLanternOverride(this.playerLanternState, null);
    }
    this.firefliesWorld.snapVisibility(this.timeHours, this.weather);
    this.showNotice(
      res.isNight
        ? 'Night Mode · Starry Night (22:15) · Jurassic Sky Roof Doors CLOSING · Press L for Lantern'
        : 'Morning / Sunset Light (17:43) · Jurassic Sky Roof Doors OPENING'
    );
    if (res.isNight) this.speakCompanion('night');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setTransportMode(mode: TransportMode): void {
    this.audio.unlock();
    if (this.activeVehicle !== 'none') return;
    if (this.icelandState.isGiant && mode !== 'walk') {
      this.transportMode = 'walk';
      this.showNotice('Giant Form walks on foot · Turn off Stay Giant to ride Bicycle or Skateboard');
      this.emitHudSnapshot();
      return;
    }
    if (this.isSitting) {
      this.isSitting = false;
      this.sittingSpot = null;
    }
    this.transportMode = mode;
    const spec = TRANSPORT_SPECS[mode];
    if (mode === 'bicycle') {
      this.audio.playBicycleBell();
      this.showNotice(`Riding ${spec.label} (${spec.jpLabel}) · Press R for bell`);
    } else if (mode === 'skateboard') {
      this.audio.playSkatePush();
      this.showNotice(`Cruising on ${spec.label} (${spec.jpLabel})`);
    } else {
      this.showNotice(`Walking on Foot (${spec.jpLabel})`);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public ringBicycleBell(): void {
    this.audio.unlock();
    this.audio.playBicycleBell();
    this.showNotice('Chirin-chirin! ♪');
  }

  public setJoystickInput(right: number, forward: number, active?: boolean): void {
    this.audio.unlock();
    this.joyRight = THREE.MathUtils.clamp(right, -1, 1);
    this.joyForward = THREE.MathUtils.clamp(forward, -1, 1);
    this.fixedJoystickActive = active ?? Math.hypot(right, forward) > 0.01;
  }

  public setMobileSprint(active: boolean): void {
    this.mobileSprint = active;
  }

  public triggerJump(): void {
    this.audio.unlock();
    if (this.mode !== 'playing' || this.activeVehicle !== 'none') return;
    if (this.isSitting) {
      this.isSitting = false;
      this.sittingSpot = null;
    }
    this.jumpState = requestJump(this.jumpState);
  }

  public setOceanTheme(themeId: OceanThemeId): void {
    this.regionsWorld.setOceanTheme(themeId);
  }

  public setMultiOceanMode(enabled: boolean): void {
    this.regionsWorld.setMultiOceanMode(enabled);
  }

  public setAutoRainClimate(enabled: boolean): void {
    setDynamicClimateEnabled(this.dynamicClimateState, enabled);
    this.showNotice(
      enabled
        ? 'Auto Rain Climate ON · Natural rain showers & polar squalls will roll in periodically'
        : 'Auto Rain Climate OFF · Weather stays at your chosen preset'
    );
    this.emitHudSnapshot();
  }

  public stopSnowmanRescue(disableAuto = true): void {
    const wasRiding =
      this.snowmanRescueState.phase === 'boarding' ||
      this.snowmanRescueState.phase === 'transporting';
    this.snowmanRescueState = stopOceanSnowmanRescue(this.snowmanRescueState, disableAuto);
    this.container.dataset.snowmanRescuePhase = this.snowmanRescueState.phase;
    this.container.dataset.oceanSwimSeconds = '0.0';
    if (wasRiding && isOceanAt(this.playerX, this.playerZ)) {
      this.isSwimming = true;
      this.playerY = Math.max(WATER_LEVEL - 0.35, walkableHeightAt(this.playerX, this.playerZ));
    }
    this.audio.playDoorChime();
    this.showNotice(
      disableAuto
        ? 'Rescue Snowman Stopped · Auto ocean rescue disabled — swim & dive freely!'
        : 'Rescue Snowman Cancelled — continuing your ocean swim!'
    );
    this.emitHudSnapshot();
  }

  public setSnowmanRescueEnabled(enabled: boolean): void {
    if (!enabled) {
      this.stopSnowmanRescue(true);
      return;
    }
    this.snowmanRescueState = setOceanSnowmanRescueEnabled(this.snowmanRescueState, true);
    this.container.dataset.snowmanRescuePhase = this.snowmanRescueState.phase;
    this.audio.playDoorChime();
    this.showNotice('Rescue Snowman Enabled · Jet Ski Snowman will assist after 30s in open ocean');
    this.emitHudSnapshot();
  }

  public teleportToOceanBiome(biomeId: OceanBiomeId): void {
    const spec = OCEAN_BIOMES[biomeId];
    if (!spec) return;
    this.audio.unlock();
    this.regionsWorld.setMultiOceanMode(true);
    this.submarineState = {
      ...this.submarineState,
      x: spec.exploreX,
      y: WATER_LEVEL - 0.65,
      z: spec.exploreZ,
      heading: biomeId === 'arctic_ice_sea' ? 0.15 : biomeId === 'deep_trench' ? Math.PI * 0.45 : Math.PI * 0.3,
      speed: 0,
      pitch: 0,
      submerged: false,
      depth: 0.65,
      searchlightOn: true,
    };
    this.boardSubmarine();
    this.showNotice(
      `${spec.name} · ${spec.subtitle} — Press [Ctrl]/[X] to dive & explore underwater!`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setWeather(weather: WeatherType, isAuto = false): void {
    if (!isAuto) {
      this.audio.unlock();
      notifyManualWeatherPick(this.dynamicClimateState);
    }
    this.weather = weather;
    this.extremeWeatherState = primeExtremeWeatherOnSelect(
      this.extremeWeatherState,
      weather,
      this.playerX
    );
    if (this.extremeWeatherState.thunderTriggered) {
      this.audio.playThunderClap(this.extremeWeatherState.thunderIntensity);
    }
    if (this.extremeWeatherState.tsunamiRoarTriggered) {
      this.audio.playTsunamiRoar();
    }
    if (!isAuto) {
      const label = WEATHER_LABELS[weather];
      if (weather === 'flood') {
        this.showNotice(`Flood (${label.jp}) · Valley waters rising — swim across flooded streets!`);
      } else if (weather === 'tsunami') {
        this.showNotice(`Tsunami (${label.jp}) · Giant ocean wave wall surging across the coast & valley!`);
      } else if (weather === 'ferocious_rain') {
        this.showNotice(`Ferocious Rain (${label.jp}) · Intense monsoon storm with rapid lightning & thunder!`);
      } else if (weather === 'thunderstorm') {
        this.showNotice(`Thunder Rain (${label.jp}) · Heavy storm rain with forked lightning & rolling thunder!`);
      } else if (weather === 'heavy_rain') {
        this.showNotice(`Heavy Rain (${label.jp}) · Dense pouring rainfall across the valley!`);
      }
    }
    this.firefliesWorld.snapVisibility(this.timeHours, this.weather);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  private applySeasonFoliage() {
    const profile = this.nature.applySeason(this.season);
    this.container.dataset.season = this.season;
    this.container.dataset.foliageModel = profile.treeModelVariant;
    this.container.dataset.plantModel = profile.plantModelVariant;
    return profile;
  }

  public setSeason(season: SeasonType): void {
    this.season = season;
    const profile = this.applySeasonFoliage();
    const label = SEASON_LABELS[season];
    this.showNotice(
      `Season changed to ${label.name} (${label.tamil}) · ${profile.heroTreeLabel} & ${profile.plantLabel}`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setManualTemperatureC(tempC: number | null): void {
    if (tempC === null || !Number.isFinite(tempC)) {
      this.manualTemperatureC = null;
      const autoTemp = computeEffectiveTemperatureC(
        this.season,
        this.weather,
        this.timeHours,
        getRegionAt(this.trainState.worldX, this.trainState.worldZ),
        null
      );
      this.showNotice(`Air temperature set to Auto (${Math.round(autoTemp)}°C · ${getTemperatureDescriptor(autoTemp)})`);
    } else {
      const clamped = Math.round(THREE.MathUtils.clamp(tempC, MIN_TEMPERATURE_C, MAX_TEMPERATURE_C));
      this.manualTemperatureC = clamped;
      this.showNotice(`Air temperature set to ${clamped}°C (${getTemperatureDescriptor(clamped)})`);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setPhotoFov(fov: number): void {
    this.photoFov = THREE.MathUtils.clamp(fov, 24, 78);
  }

  public setSuspended(suspended: boolean): void {
    this.suspended = suspended;
    this.audio.setPaused(suspended || this.mode === 'paused');
    if (!suspended) {
      this.lastFrameMs = performance.now();
    }
  }

  public setNavigationTarget(target: NavigationTarget): void {
    this.audio.unlock();
    this.navTarget = { ...target };
    this.showNotice(`Live GPS Arrow active · Navigating to ${target.label}`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public clearNavigationTarget(): void {
    this.navTarget = null;
    this.navigationGuide.group.visible = false;
    this.emitHudSnapshot();
  }

  public setVehicleHotkeys(map: VehicleHotkeyMap): void {
    this.vehicleHotkeys = { ...map };
  }

  public callTrainToPlayer(): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    if (this.inUndergroundRoad) {
      this.exitUndergroundRoad();
    }
    const targetT = findClosestSplineT(this.playerX, this.playerZ);
    const trackPt = sampleRailway(targetT);
    const distFromTrack = Math.hypot(this.playerX - trackPt.x, this.playerZ - trackPt.z);
    const regionLabel =
      trackPt.gradeType === 'sky_bridge'
        ? 'Grand Sky Adventure Bridge'
        : trackPt.gradeType === 'elevated'
          ? 'Elevated Sky Viaduct'
          : trackPt.gradeType === 'subway_tunnel'
            ? 'Metro Subway Tunnel'
            : 'Nearest Railway Track';

    this.trainDriverMode = false;
    this.trainCruiseActive = false;
    this.prevTrainCallArrived = false;
    this.trainState = callTrainToTrackPosition(
      this.trainState,
      this.playerX,
      this.playerZ,
      regionLabel
    );
    if (distFromTrack > 14) {
      this.setNavigationTarget({
        id: 'called_train_pickup',
        label: `Train Pickup (${regionLabel})`,
        tamilLabel: 'ரயில் வருகை இடம்',
        x: trackPt.x,
        z: trackPt.z,
      });
    }
    this.audio.playDistantTrainHorn(0.92);
    this.audio.playStationChime();
    this.showNotice(
      `Dreamline Express DL-402 dispatched to your track (${regionLabel}) · Stopping right beside you!`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public enterUndergroundRoad(
    portalId?: UndergroundPortalId,
    destinationPortalId?: UndergroundPortalId
  ): void {
    this.audio.unlock();
    if (!isVehicleAllowedInUndergroundRoad(this.activeVehicle)) {
      this.showNotice(
        'Water vehicles cannot enter the Underground Path — use any Land, Rail, or Air vehicle!'
      );
      return;
    }
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    if (this.inUndergroundMetro || this.homeVaultState.inVault) {
      this.homeVaultState = { ...this.homeVaultState, inVault: false, elevatorPhase: 'idle' };
      this.inUndergroundMetro = false;
    }

    const portal = portalId
      ? getUndergroundPortalById(portalId)
      : getNearestUndergroundPortal(this.playerX, this.playerZ);

    this.inUndergroundRoad = true;
    this.undergroundPortalCooldown = 2.6;
    this.undergroundExitArmed = false;
    this.isSwimming = false;
    this.isSitting = false;

    const safeSpawn = computeSafeUndergroundSpawn(portal);
    const ux = safeSpawn.x;
    const uz = safeSpawn.z;
    const uy = UNDERGROUND_ROAD_FLOOR_Y;
    const uh = safeSpawn.heading;

    this.playerX = ux;
    this.playerY = uy;
    this.playerZ = uz;
    this.playerHeading = uh;
    this.playerVx = 0;
    this.playerVz = 0;

    // Seamlessly transition ANY Land, Rail, or Air vehicle into its Underground Path corridor!
    if (this.activeVehicle === 'train') {
      this.trainDriverMode = true;
      this.trainViewMode = 'exterior';
      this.undergroundRailState = createUndergroundRailState(portal.id);
      this.trainState = {
        ...this.trainState,
        worldX: this.undergroundRailState.x,
        worldZ: this.undergroundRailState.z,
        heading: this.undergroundRailState.heading,
        speed: 0,
        speedKmh: 0,
        phase: 'cruising',
        doorOpen: 0,
      };
      this.playerX = this.undergroundRailState.x;
      this.playerY = uy + 1.6;
      this.playerZ = this.undergroundRailState.z;
      this.playerHeading = this.undergroundRailState.heading;
      this.trainRig.group.visible = true;
    } else if (this.activeVehicle === 'airliner') {
      const airY = uy + 9.2;
      this.airlinerState = {
        ...this.airlinerState,
        x: ux,
        y: airY,
        z: uz,
        heading: uh,
        pitch: 0,
        roll: 0,
        speed: Math.min(28, Math.max(12, this.airlinerState.speed)),
        speedKmh: Math.round(Math.min(28, Math.max(12, this.airlinerState.speed)) * 3.6),
        altitudeM: airY - uy,
        onGround: false,
      };
      this.playerY = airY + 2.4;
      this.airportMetroWorld.airlinerGroup.visible = true;
    } else if (this.activeVehicle === 'sky_explorer') {
      const skyY = uy + 7.2;
      this.skyExplorerState = {
        ...this.skyExplorerState,
        x: ux,
        y: skyY,
        z: uz,
        heading: uh,
        forwardSpeed: 0,
        verticalSpeed: 0,
        pitch: 0,
        roll: 0,
        altitudeM: skyY - uy,
      };
      this.playerY = skyY;
      this.skyExplorerWorld.group.visible = true;
    } else if (this.activeVehicle === 'orange_heli') {
      const heliY = uy + 7.2;
      this.orangeHeliState = {
        ...this.orangeHeliState,
        x: ux,
        y: heliY,
        z: uz,
        heading: uh,
        forwardSpeed: 0,
        verticalSpeed: 0,
        pitch: 0,
        roll: 0,
        altitudeM: heliY - uy,
      };
      this.playerY = heliY;
      this.orangeHeliWorld.group.visible = true;
    } else if (this.activeVehicle === 'vtol_aircraft') {
      const vtolY = uy + 6.8;
      this.vtolState = {
        ...this.vtolState,
        x: ux,
        y: vtolY,
        z: uz,
        vx: 0,
        vy: 0,
        vz: 0,
        heading: uh,
        pitch: 0,
        roll: 0,
        aglM: vtolY - uy,
        onGround: false,
      };
      this.playerY = vtolY;
      this.expeditionVehiclesWorld.root.visible = true;
    } else if (this.activeVehicle === 'safari_jeep') {
      this.safariJeepState = { ...this.safariJeepState, x: ux, y: uy, z: uz, heading: uh, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'dirt_bike_49cc') {
      this.dirtBikeState = { ...this.dirtBikeState, x: ux, y: uy, z: uz, heading: uh, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'hover_glider') {
      this.hoverGliderState = { ...this.hoverGliderState, x: ux, y: uy + 1.2, z: uz, heading: uh, vx: 0, vz: 0, speed: 0 };
      this.playerY = uy + 1.2;
    } else if (this.activeVehicle === 'batmobile') {
      this.batmobileState = { ...this.batmobileState, x: ux, y: uy, z: uz, heading: uh, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'aetheria_v01') {
      const keepFlight = this.aetheriaV01State.mode === 'flight' || this.aetheriaV01State.flightMorph > 0.5;
      const aethY = keepFlight ? uy + 6.5 : uy;
      this.aetheriaV01State = {
        ...this.aetheriaV01State,
        x: ux,
        y: aethY,
        z: uz,
        heading: uh,
        speed: 0,
        speedKmh: 0,
        mode: keepFlight ? 'flight' : 'ground',
        flightMorph: keepFlight ? 1 : 0,
        doorsOpen: false,
        pitch: 0,
        roll: 0,
      };
      this.playerY = aethY + 0.85;
    } else if (this.activeVehicle === 'camper') {
      this.camperState = { ...this.camperState, x: ux, z: uz, heading: uh, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: { ...this.dinosaurIslandState.safariCar, x: ux, z: uz, heading: uh, speed: 0, speedKmh: 0 },
      };
    } else if (this.activeVehicle === 'bus') {
      this.busDriverMode = true;
      this.busState = { ...this.busState, worldX: ux, worldZ: uz, heading: uh, speed: 0, speedKmh: 0, phase: 'stopped' };
    }

    this.companionState.x = ux - 1.8;
    this.companionState.z = uz + 1.2;
    this.companionState.y = uy;

    this.setSurfaceGroupsVisible(false);
    this.undergroundRoadWorld.tunnelInteriorGroup.visible = true;
    this.sceneBgColor.setHex(0x0b1220);
    this.scene.background = this.sceneBgColor;
    this.fog.color.setHex(0x111a2c);
    this.fog.density = 0.0024;

    if (destinationPortalId) {
      const destPortal = getUndergroundPortalById(destinationPortalId);
      this.setNavigationTarget({
        id: `underground_exit_${destPortal.id}`,
        label: `Underground Exit: ${destPortal.regionLabel}`,
        tamilLabel: destPortal.tamilName,
        x: destPortal.undergroundX,
        z: destPortal.undergroundZ,
      });
    }

    // Immediately sync the active vehicle's 3D world mesh at y = -28m BEFORE first frame render!
    const hideExpRiderNow =
      this.cameraPerspective === 'cockpit' || this.cameraPerspective === 'first_person';
    if (
      this.activeVehicle === 'safari_jeep' ||
      this.activeVehicle === 'dirt_bike_49cc' ||
      this.activeVehicle === 'hover_glider' ||
      this.activeVehicle === 'vtol_aircraft'
    ) {
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: hideExpRiderNow,
        hoverGlider: this.hoverGliderState,
        hoverGliderOccupied: this.activeVehicle === 'hover_glider',
        hoverGliderHideRider: hideExpRiderNow,
      });
    } else if (this.activeVehicle === 'batmobile') {
      this.batmobileWorld.group.visible = true;
      this.batmobileWorld.update(this.batmobileState, this.elapsed, 0.95);
    } else if (this.activeVehicle === 'aetheria_v01') {
      this.aetheriaV01World.group.visible = true;
      this.aetheriaV01World.sync(this.aetheriaV01State, this.elapsed, 0.016, true);
    } else if (this.activeVehicle === 'train' && this.undergroundRailState) {
      this.trainRig.group.visible = true;
      this.trainRig.update(
        this.trainState,
        0.016,
        0.95,
        this.timeHours,
        this.weather,
        this.season,
        true,
        22,
        0x0b1220,
        this.renderer.getPixelRatio(),
        true,
        0.35,
        {
          leadX: this.undergroundRailState.x,
          leadY: UNDERGROUND_ROAD_FLOOR_Y,
          leadZ: this.undergroundRailState.z,
          leadHeading: this.undergroundRailState.heading,
          rearX: this.undergroundRailState.rearX,
          rearY: UNDERGROUND_ROAD_FLOOR_Y,
          rearZ: this.undergroundRailState.rearZ,
          rearHeading: this.undergroundRailState.rearHeading,
          speedMps: this.undergroundRailState.speed,
        }
      );
    }

    const domain = getUndergroundVehicleDomain(this.activeVehicle);
    const domainTag =
      domain === 'rail'
        ? 'Steel Rail Corridor (WASD to drive & switch junctions)'
        : domain === 'air'
          ? 'Aerial Flight Corridor (24m vault headroom)'
          : 'Subterranean Roadway';

    this.audio.playStationChime();
    this.showNotice(
      `Entered Underground Path at ${portal.regionLabel} · ${domainTag}`
    );
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  /**
   * One-click launcher from the dedicated Underground System Control Page:
   * Switches cleanly into any Land, Rail, Air, or Walk mode and enters the selected
   * Underground Boulevard portal safely facing straight down the open-junction avenue.
   */
  public launchUndergroundBoulevard(
    portalId: UndergroundPortalId = 'central_valley',
    destinationPortalId?: UndergroundPortalId,
    vehicleId?: string
  ): void {
    this.audio.unlock();
    if (vehicleId !== undefined) {
      const normalized = vehicleId.trim().toLowerCase();
      if (normalized === 'none' || normalized === 'walk') {
        this.activeVehicle = 'none';
        this.trainDriverMode = false;
        this.busDriverMode = false;
        this.undergroundRailState = null;
      } else if (normalized === 'train') {
        this.activeVehicle = 'train';
        this.trainDriverMode = true;
        this.busDriverMode = false;
      } else if (
        normalized === 'safari_jeep' ||
        normalized === 'batmobile' ||
        normalized === 'bus' ||
        normalized === 'dirt_bike_49cc' ||
        normalized === 'camper' ||
        normalized === 'aetheria_v01' ||
        normalized === 'orange_heli' ||
        normalized === 'vtol_aircraft' ||
        normalized === 'sky_explorer' ||
        normalized === 'airliner'
      ) {
        this.activeVehicle = normalized as VehicleKind;
        this.trainDriverMode = false;
        this.busDriverMode = normalized === 'bus';
        if (normalized === 'aetheria_v01') {
          this.aetheriaV01State = {
            ...this.aetheriaV01State,
            mode: 'flight',
            flightMorph: 1,
            doorsOpen: false,
            submerged: false,
            onWater: false,
          };
        }
      }
    }
    this.enterUndergroundRoad(portalId, destinationPortalId);
  }

  public exitUndergroundRoad(portalId?: UndergroundPortalId): void {
    if (!this.inUndergroundRoad) return;
    this.audio.unlock();
    const portal = portalId
      ? getUndergroundPortalById(portalId)
      : getNearestUndergroundPortal(this.playerX, this.playerZ);

    this.inUndergroundRoad = false;
    this.undergroundPortalCooldown = 2.8;
    this.undergroundRailState = null;
    this.undergroundRoadWorld.tunnelInteriorGroup.visible = false;
    this.setSurfaceGroupsVisible(true);
    this.scene.background = this.sceneBgColor;
    if (this.navTarget?.id.startsWith('underground_exit_')) {
      this.clearNavigationTarget();
    }

    const sx = portal.surfaceX + Math.sin(portal.surfaceHeading) * 9.5;
    const sz = portal.surfaceZ + Math.cos(portal.surfaceHeading) * 9.5;
    const sy = walkableHeightAt(sx, sz);

    this.playerX = sx;
    this.playerY = sy;
    this.playerZ = sz;
    this.playerHeading = portal.surfaceHeading;
    this.playerVx = 0;
    this.playerVz = 0;

    if (this.activeVehicle === 'train') {
      const surfaceT = findClosestSplineT(portal.surfaceX, portal.surfaceZ);
      const railPt = sampleRailway(surfaceT);
      this.trainState = {
        ...this.trainState,
        t: surfaceT,
        worldX: railPt.x,
        worldZ: railPt.z,
        heading: railPt.angle,
        speed: 0,
        speedKmh: 0,
      };
      this.playerX = railPt.x;
      this.playerY = railPt.y + 1.6;
      this.playerZ = railPt.z;
      this.playerHeading = railPt.angle;
    } else if (this.activeVehicle === 'airliner') {
      const emergeY = sy + 14.0;
      this.airlinerState = {
        ...this.airlinerState,
        x: sx,
        y: emergeY,
        z: sz,
        heading: portal.surfaceHeading,
        pitch: 0.08,
        roll: 0,
        altitudeM: 14.0,
        onGround: false,
      };
      this.playerY = emergeY + 2.4;
    } else if (this.activeVehicle === 'sky_explorer') {
      const emergeY = sy + 9.0;
      this.skyExplorerState = {
        ...this.skyExplorerState,
        x: sx,
        y: emergeY,
        z: sz,
        heading: portal.surfaceHeading,
        forwardSpeed: 0,
        verticalSpeed: 0,
        altitudeM: 9.0,
      };
      this.playerY = emergeY;
    } else if (this.activeVehicle === 'orange_heli') {
      const emergeY = sy + 9.0;
      this.orangeHeliState = {
        ...this.orangeHeliState,
        x: sx,
        y: emergeY,
        z: sz,
        heading: portal.surfaceHeading,
        forwardSpeed: 0,
        verticalSpeed: 0,
        altitudeM: 9.0,
      };
      this.playerY = emergeY;
    } else if (this.activeVehicle === 'vtol_aircraft') {
      const emergeY = sy + 8.5;
      this.vtolState = {
        ...this.vtolState,
        x: sx,
        y: emergeY,
        z: sz,
        vx: 0,
        vy: 0,
        vz: 0,
        heading: portal.surfaceHeading,
        aglM: 8.5,
        onGround: false,
      };
      this.playerY = emergeY;
    } else if (this.activeVehicle === 'safari_jeep') {
      this.safariJeepState = { ...this.safariJeepState, x: sx, y: sy, z: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'dirt_bike_49cc') {
      this.dirtBikeState = { ...this.dirtBikeState, x: sx, y: sy, z: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'hover_glider') {
      this.hoverGliderState = { ...this.hoverGliderState, x: sx, y: sy + 0.85, z: sz, heading: portal.surfaceHeading, vx: 0, vz: 0, speed: 0 };
      this.playerY = sy + 0.85;
    } else if (this.activeVehicle === 'batmobile') {
      this.batmobileState = { ...this.batmobileState, x: sx, y: sy, z: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'aetheria_v01') {
      const keepFlight = this.aetheriaV01State.mode === 'flight' || this.aetheriaV01State.flightMorph > 0.5;
      const emergeY = keepFlight ? sy + 7.5 : sy;
      this.aetheriaV01State = {
        ...this.aetheriaV01State,
        x: sx,
        y: emergeY,
        z: sz,
        heading: portal.surfaceHeading,
        speed: 0,
        speedKmh: 0,
        mode: keepFlight ? 'flight' : 'ground',
        flightMorph: keepFlight ? 1 : 0,
      };
      this.playerY = emergeY + 0.85;
    } else if (this.activeVehicle === 'camper') {
      this.camperState = { ...this.camperState, x: sx, z: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 };
    } else if (this.activeVehicle === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: { ...this.dinosaurIslandState.safariCar, x: sx, z: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 },
      };
    } else if (this.activeVehicle === 'bus') {
      this.busState = { ...this.busState, worldX: sx, worldZ: sz, heading: portal.surfaceHeading, speed: 0, speedKmh: 0 };
    }

    this.companionState.x = this.playerX - 1.6;
    this.companionState.z = this.playerZ + 1.2;
    this.companionState.y = walkableHeightAt(this.companionState.x, this.companionState.z);

    this.audio.playStationChime();
    this.showNotice(`Emerged from Underground Path at ${portal.regionLabel}!`);
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public callMobileBus(
    destination: BusRideDestination,
    vehicleId: CatalogueVehicleId = 'rural_bus'
  ): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    if (vehicleId !== 'rural_bus') {
      const entry = getCatalogueVehicleById(vehicleId);
      this.spawnCatalogueVehicle(vehicleId, true);
      if (this.inUndergroundRoad && !isVehicleAllowedInUndergroundRoad(vehicleId)) {
        return;
      }
      this.setNavigationTarget({
        id: `taxi_dest_${destination.id}`,
        label: destination.label,
        tamilLabel: destination.tamilLabel,
        x: destination.x,
        z: destination.z,
      });
      this.audio.playStationChime();
      this.showNotice(`Taxi Dispatched: ${entry.name} · Live GPS set to ${destination.label}!`);
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }
    if (this.inUndergroundRoad) {
      this.exitUndergroundRoad();
    }
    this.busDriverMode = false;
    this.busManualDoors = false;
    const res = requestMobileBusRide(
      this.playerX,
      this.playerZ,
      this.playerHeading,
      destination,
      this.busState
    );
    this.busState = res.bus;
    this.busDispatch = res.dispatch;
    this.audio.playStationChime();
    this.showNotice(res.dispatch.statusMessage);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cancelMobileBus(): void {
    this.busDispatch = createInitialBusDispatchState();
    this.showNotice('Mobile bus pickup cancelled');
    this.emitHudSnapshot();
  }

  public boardDispatchedBusNow(): void {
    this.audio.unlock();
    if (this.busDispatch.phase !== 'arrived_pickup' && this.busDispatch.phase !== 'en_route_pickup') {
      return;
    }
    if (this.busDispatch.phase === 'en_route_pickup') {
      // Bring bus right to pickup spot if user clicks instant board
      this.busState = {
        ...this.busState,
        worldX: this.busDispatch.pickupX,
        worldZ: this.busDispatch.pickupZ,
        phase: 'stopped',
        doorOpen: 1,
        speed: 0,
        speedKmh: 0,
      };
    }
    this.activeVehicle = 'bus';
    this.busDriverMode = false;
    this.trainViewMode = 'window';
    this.isSitting = false;
    this.busDispatch = {
      ...this.busDispatch,
      phase: 'driving_to_destination',
      statusMessage: `Driving you to ${this.busDispatch.destination?.label ?? 'Destination'}`,
    };
    this.audio.playDoorChime();
    this.showNotice(
      `Boarded Dreamline Bus · Heading straight to ${this.busDispatch.destination?.label ?? 'Destination'}`
    );
    this.speakCompanion('bus', true);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public callMobileSkyTaxi(
    destination: SkyTaxiDestination,
    aircraftId: SkyTaxiCraftId = 'sky_explorer'
  ): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    if (this.inUndergroundRoad) {
      this.exitUndergroundRoad();
    }
    if (aircraftId !== 'sky_explorer') {
      if (aircraftId === 'dl787_airliner') {
        this.boardAirliner(true);
      } else {
        this.spawnCatalogueVehicle(aircraftId, true);
      }
      const craftLabel =
        aircraftId === 'dl787_airliner'
          ? 'DL-787 Passenger Jet'
          : getCatalogueVehicleById(aircraftId).name;
      this.setNavigationTarget({
        id: `skytaxi_dest_${destination.id}`,
        label: destination.label,
        tamilLabel: destination.tamilLabel,
        x: destination.x,
        z: destination.z,
      });
      this.audio.playStationChime();
      this.showNotice(`Sky Taxi Ready: ${craftLabel} · Fly straight to ${destination.label}!`);
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }
    this.skyTaxi = requestMobileSkyTaxi(
      this.playerX,
      this.playerY,
      this.playerZ,
      destination,
      this.skyTaxi
    );
    this.audio.playStationChime();
    this.showNotice(this.skyTaxi.statusMessage);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cancelSkyTaxi(): void {
    if (this.skyTaxi.playerOnboard) {
      this.disembarkSkyTaxi();
    }
    this.skyTaxi = cancelSkyTaxi(this.skyTaxi);
    this.showNotice('Sky Explorer Taxi returned to scheduled aerial route');
    this.emitHudSnapshot();
  }

  public boardSkyTaxiNow(): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    if (this.skyTaxi.phase === 'en_route_pickup') {
      this.skyTaxi = {
        ...this.skyTaxi,
        x: this.skyTaxi.pickupX,
        y: this.skyTaxi.pickupY,
        z: this.skyTaxi.pickupZ,
        phase: 'arrived_pickup',
      };
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.boatFpvMode = false;
    this.transportMode = 'walk';
    if (this.icelandState.isGiant) {
      this.icelandState = {
        ...this.icelandState,
        sizeMode: 'small',
        stayGiantThroughout: false,
        playerScale: 1,
        targetScale: 1,
        isGiant: false,
        playerHeightMeters: 1.68,
      };
    }
    this.skyTaxi = boardSkyTaxi(this.skyTaxi);
    this.playerX = this.skyTaxi.x;
    this.playerY = this.skyTaxi.y;
    this.playerZ = this.skyTaxi.z;
    this.playerHeading = this.skyTaxi.heading;
    this.camYaw = this.skyTaxi.heading + Math.PI;
    this.camPitch = 0.24;
    this.audio.playStationChime();
    this.showNotice(this.skyTaxi.statusMessage);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  private disembarkSkyTaxi(): void {
    const dropX = this.skyTaxi.x + Math.cos(this.skyTaxi.heading) * 3.0;
    const dropZ = this.skyTaxi.z - Math.sin(this.skyTaxi.heading) * 3.0;
    const safeY = walkableHeightWithFloor(dropX, dropZ, this.skyTaxi.y);
    this.skyTaxi = {
      ...this.skyTaxi,
      playerOnboard: false,
      phase: 'patrol_cruising',
      destination: null,
      statusMessage: 'Sky Explorer Taxi resumed scheduled aerial route',
    };
    this.playerX = dropX;
    this.playerZ = dropZ;
    this.playerY = safeY;
    this.isSwimming = isSwimmableWaterAt(dropX, dropZ) && safeY <= WATER_LEVEL + 0.25;
    this.companionState.x = dropX - 1.4;
    this.companionState.z = dropZ + 0.8;
    this.companionState.y = this.isSwimming ? WATER_LEVEL + 0.04 : safeY;
    this.companionState.activity = 'idle';
    this.audio.playDoorChime();
    this.showNotice('Stepped off the SSJ Tropical Sky Explorer Air Taxi');
    this.snapThirdPersonCamera();
    this.emitHudSnapshot();
  }

  public focusExhibitionVehicle(id: ExhibitionVehicleId): void {
    this.exhibitionInspectTargetId = id;
    const entry = getExhibitionVehicleById(id);
    if (entry) {
      this.camYaw = entry.displayPos.heading + 0.65;
      this.camPitch = 0.22;
      this.showNotice(`Inspecting ${entry.name} · Drag mouse to orbit 360°`);
    }
    this.renderImmediate();
  }

  public clearExhibitionInspectFocus(): void {
    this.exhibitionInspectTargetId = null;
  }

  private placeExhibitionVehicleForTest(id: ExhibitionVehicleId, boardNow: boolean): void {
    const entry = getExhibitionVehicleById(id);
    if (!entry) return;
    if (this.exhibitionTestVehicleId && this.exhibitionTestVehicleId !== id) {
      this.exhibitionComplexWorld.setVehicleDisplayStatus(this.exhibitionTestVehicleId, true);
    }
    this.exhibitionTestVehicleId = id;
    this.exhibitionComplexWorld.setVehicleDisplayStatus(id, false);
    this.clearExhibitionInspectFocus();

    const cx = EXHIBITION_LAND_CIRCUIT_CENTER.x;
    const cz = EXHIBITION_LAND_CIRCUIT_CENTER.z;
    const hx = EXHIBITION_HELIPAD_POS.x;
    const hy = EXHIBITION_HELIPAD_POS.y;
    const hz = EXHIBITION_HELIPAD_POS.z;

    if (id === 'sky_explorer') {
      this.skyExplorerState = {
        ...createInitialSkyExplorerState(),
        x: hx,
        y: hy + 1.55,
        z: hz,
        heading: Math.PI * 0.5,
      };
      if (boardNow) {
        this.boardSkyExplorer();
      } else {
        this.teleportTo(hx - 4.5, hz, 'Exhibition Aviation Helipad · SSJ Sky Explorer Ready');
      }
      return;
    }

    if (id === 'olga_camper') {
      this.camperState = {
        ...this.camperState,
        x: cx,
        z: cz,
        heading: Math.PI * 0.5,
        speed: 0,
        speedKmh: 0,
      };
      if (boardNow) {
        this.boardCamperVan();
      } else {
        this.teleportTo(cx - 4.2, cz - 3.5, 'Exhibition Driving Track · Olga Camper Spawned');
      }
      return;
    }

    if (id === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: {
          ...this.dinosaurIslandState.safariCar,
          x: cx,
          z: cz,
          heading: Math.PI * 0.5,
          speed: 0,
          speedKmh: 0,
        },
      };
      if (boardNow) {
        this.toggleSafariCar();
      } else {
        this.teleportTo(cx - 4.2, cz - 3.5, 'Exhibition Driving Track · Safari 4x4 Spawned');
      }
      return;
    }

    if (id === 'rural_bus') {
      this.busState = {
        ...this.busState,
        worldX: cx,
        worldZ: cz,
        heading: Math.PI * 0.5,
        speed: 0,
        speedKmh: 0,
        phase: 'stopped',
        doorOpen: 1,
      };
      if (boardNow) {
        this.activeVehicle = 'bus';
        this.busDriverMode = true;
        this.trainViewMode = 'exterior';
        this.playerX = cx;
        this.playerZ = cz;
        this.playerY = walkableHeightAt(cx, cz) + 1.4;
        this.showNotice('Testing Dreamline Rural Bus on Exhibition Circuit · WASD to Drive · E to Exit');
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.teleportTo(cx - 5.2, cz - 4.0, 'Exhibition Driving Track · Rural Bus Ready');
      }
      return;
    }

    if (id === 'dreamline_train') {
      const exStationIdx = STATIONS.findIndex((s) => s.id === 'exhibition_complex_station');
      const targetIdx = exStationIdx >= 0 ? exStationIdx : 0;
      const st = STATIONS[targetIdx];
      this.trainState = {
        ...this.trainState,
        t: st.splineT,
        worldX: st.worldX,
        worldZ: st.worldZ,
        heading: st.tangentAngle,
        speed: 0,
        speedKmh: 0,
        phase: 'stopped',
        doorOpen: 1,
        currentStationIndex: targetIdx,
      };
      if (boardNow) {
        this.activeVehicle = 'train';
        this.trainDriverMode = true;
        this.trainViewMode = 'driver';
        this.showNotice('Driving Dreamline Scenic Express from Ocean Exhibition Station · W/S Throttle · E Exit');
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.teleportTo(st.platformX, st.platformZ, 'Ocean Exhibition Railway Station · Train Ready');
      }
      return;
    }

    if (id === 'commuter_bicycle' || id === 'cruiser_skateboard') {
      this.teleportTo(cx, cz, `Exhibition Driving Track · ${entry.name}`);
      this.setTransportMode(id === 'commuter_bicycle' ? 'bicycle' : 'skateboard');
      return;
    }

    // All 5 watercraft: Sovereign of the Tides, Bamboo Catamaran, Tribal Outrigger, Coastal Boat, Lake Boat
    const boatMap: Partial<Record<ExhibitionVehicleId, BoatId>> = {
      sovereign_ship: 'sovereign_ship',
      bamboo_catamaran: 'bamboo_catamaran',
      tribal_outrigger: 'tribal_outrigger',
      coastal_boat: 'coastal_boat',
      lake_boat: 'lake_boat',
    };
    const boatId = boatMap[id];
    if (boatId) {
      const bIdx = this.boats.findIndex((b) => b.id === boatId);
      if (bIdx >= 0) {
        if (this.boats[bIdx].waterZone === 'ocean') {
          this.boats[bIdx] = {
            ...this.boats[bIdx],
            x: 268,
            z: 240,
            heading: Math.PI * 0.5,
            speed: 0,
          };
        }
        if (boardNow) {
          this.boardBoatById(boatId);
        } else {
          this.teleportTo(256, 240, `Exhibition Marina Pier · ${entry.name} Ready to Sail`);
        }
      }
    }
  }

  public enterExhibitionVehicle(id: ExhibitionVehicleId): void {
    this.audio.unlock();
    this.placeExhibitionVehicleForTest(id, true);
  }

  public testExhibitionVehicle(id: ExhibitionVehicleId): void {
    this.audio.unlock();
    this.placeExhibitionVehicleForTest(id, true);
  }

  public spawnExhibitionVehicle(id: ExhibitionVehicleId): void {
    this.audio.unlock();
    this.placeExhibitionVehicleForTest(id, false);
  }

  public returnExhibitionVehicle(id: ExhibitionVehicleId): void {
    this.audio.unlock();
    this.exhibitionComplexWorld.setVehicleDisplayStatus(id, true);
    if (this.exhibitionTestVehicleId === id) {
      this.exhibitionTestVehicleId = null;
    }
    const entry = getExhibitionVehicleById(id);
    this.audio.playStationChime();
    this.showNotice(`Returned ${entry?.name ?? 'vehicle'} to its Exhibition Display Platform`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public returnFromExhibitionTest(): void {
    this.audio.unlock();
    if (this.exhibitionTestVehicleId) {
      this.exhibitionComplexWorld.setVehicleDisplayStatus(this.exhibitionTestVehicleId, true);
      this.exhibitionTestVehicleId = null;
    }
    this.teleportTo(
      EXHIBITION_PLAZA_SPAWN.x,
      EXHIBITION_PLAZA_SPAWN.z,
      'Universal Mobility Exhibition · Grand Entrance Plaza'
    );
  }

  /**
   * Instant Mobile Phone Vehicle Catalogue Spawner — summons any car, bus, bike,
   * skateboard, ship, boat, aircraft, or train on demand at any time!
   */
  public spawnCatalogueVehicle(vehicleId: CatalogueVehicleId, boardNow = true): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    if (this.inUndergroundRoad && !isVehicleAllowedInUndergroundRoad(vehicleId)) {
      this.showNotice(
        'Water vehicles are NOT allowed in the Underground Highway — spawn any car, jeep, bike, bus, or Batmobile!'
      );
      return;
    }
    const entry = getCatalogueVehicleById(vehicleId);
    const inVaultNow = this.homeVaultState.inVault;
    const rawSpawn = computeCatalogueSpawnPoint(
      vehicleId,
      this.playerX,
      this.playerZ,
      this.playerHeading
    );
    const spawn = this.inUndergroundRoad
      ? { ...rawSpawn, ...clampToUndergroundRoad(rawSpawn.x, rawSpawn.z, 1.8) }
      : rawSpawn;
    const exactFloorY = this.inUndergroundRoad
      ? UNDERGROUND_ROAD_FLOOR_Y
      : inVaultNow
        ? vaultFloorYAt(spawn.x, spawn.z)
        : walkableHeightWithFloor(spawn.x, spawn.z, this.playerY);

    if (vehicleId === 'commuter_bicycle' || vehicleId === 'cruiser_skateboard') {
      if (this.activeVehicle !== 'none') {
        this.activeVehicle = 'none';
        this.activeBoatId = null;
      }
      this.setTransportMode(vehicleId === 'commuter_bicycle' ? 'bicycle' : 'skateboard');
      this.audio.playBicycleBell();
      this.showNotice(`${entry.name} summoned! WASD / Joystick to ride`);
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }

    if (vehicleId === 'batmobile') {
      this.batmobileState = {
        ...this.batmobileState,
        x: spawn.x,
        y: exactFloorY,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        inVault: inVaultNow,
      };
      this.batmobileWorld.group.visible = true;
      if (boardNow) {
        this.boardBatmobile();
      } else {
        this.audio.playStationChime();
        this.showNotice('Armoured Batmobile summoned ahead! Press E beside it to drive');
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'aetheria_v01') {
      this.aetheriaV01State = {
        ...this.aetheriaV01State,
        x: spawn.x,
        y: exactFloorY,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        pitch: 0,
        roll: 0,
        mode: 'ground',
        flightMorph: 0,
        doorsOpen: !boardNow,
        powerOn: true,
        inVault: inVaultNow,
      };
      this.aetheriaV01World.group.visible = true;
      this.aetheriaV01World.sync(this.aetheriaV01State, this.elapsed, 0.016, boardNow);
      if (boardNow) {
        this.boardAetheriaV01();
      } else {
        this.audio.playStationChime();
        this.showNotice('AETHERIA V-01 Sky Hypercar summoned ahead! Press E beside it to drive or fly');
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'dirt_bike_49cc') {
      this.dirtBikeState = {
        ...this.dirtBikeState,
        x: spawn.x,
        y: exactFloorY,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        kickstandDown: !boardNow,
        engineRunning: true,
        rpm: 1850,
        inVault: inVaultNow,
      };
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: boardNow,
        dirtBikeHideRider: false,
      });
      if (boardNow) {
        this.boardExpeditionVehicle('dirt_bike_49cc');
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to ride`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'hover_glider') {
      this.hoverGliderState = {
        ...this.hoverGliderState,
        x: spawn.x,
        y: exactFloorY + 0.65,
        z: spawn.z,
        heading: spawn.heading,
        vx: 0,
        vy: 0,
        vz: 0,
        speed: 0,
        speedKmh: 0,
        pitch: 0,
        roll: 0,
        skidProgress: boardNow ? 0.25 : 1,
        onGround: !boardNow,
        inVault: inVaultNow,
      };
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: false,
        hoverGlider: this.hoverGliderState,
        hoverGliderOccupied: boardNow,
        hoverGliderHideRider: false,
      });
      if (boardNow) {
        this.boardExpeditionVehicle('hover_glider');
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to fly`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'safari_jeep') {
      this.safariJeepState = {
        ...this.safariJeepState,
        x: spawn.x,
        y: exactFloorY,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        inVault: inVaultNow,
      };
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: false,
      });
      if (boardNow) {
        this.boardExpeditionVehicle('safari_jeep');
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right ahead of you! Press E to drive`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'vtol_aircraft') {
      this.vtolState = {
        ...this.vtolState,
        x: spawn.x,
        y: exactFloorY,
        z: spawn.z,
        vx: 0,
        vy: 0,
        vz: 0,
        heading: spawn.heading,
        speedKmh: 0,
        aglM: 0,
        pitch: 0,
        roll: 0,
        onGround: true,
        inVault: inVaultNow,
      };
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: false,
      });
      if (boardNow) {
        this.boardExpeditionVehicle('vtol_aircraft');
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right beside you! Press E to fly`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'jetski_sport' || vehicleId === 'jetski_perf') {
      const surfaceY = inVaultNow ? exactFloorY + 0.14 : Math.max(WATER_LEVEL, exactFloorY);
      if (vehicleId === 'jetski_sport') {
        this.sportJetSkiState = {
          ...this.sportJetSkiState,
          x: spawn.x,
          y: surfaceY,
          z: spawn.z,
          heading: spawn.heading,
          speed: 0,
          speedKmh: 0,
          leanRoll: 0,
          inVault: inVaultNow,
        };
      } else {
        this.perfJetSkiState = {
          ...this.perfJetSkiState,
          x: spawn.x,
          y: surfaceY,
          z: spawn.z,
          heading: spawn.heading,
          speed: 0,
          speedKmh: 0,
          leanRoll: 0,
          inVault: inVaultNow,
        };
      }
      this.expeditionVehiclesWorld.root.visible = true;
      this.expeditionVehiclesWorld.update({
        dt: 0.016,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: false,
      });
      if (boardNow) {
        this.boardExpeditionVehicle(vehicleId);
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to ride`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'kadalkarai_submarine') {
      const inWaterNow = !inVaultNow && isWaterAt(spawn.x, spawn.z);
      const startDepth = boardNow && inWaterNow ? 3.5 : 0.0;
      const surfaceY = inWaterNow ? WATER_LEVEL - startDepth : exactFloorY;
      this.submarineState = {
        ...this.submarineState,
        x: spawn.x,
        y: surfaceY,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        depth: startDepth,
        submerged: boardNow && inWaterNow,
      };
      if (boardNow) {
        this.boardSubmarine();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to board`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'camper_van') {
      this.camperState = {
        ...this.camperState,
        x: spawn.x,
        z: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        inVault: inVaultNow,
      };
      this.enchantedForest.group.visible = true;
      this.enchantedForest.setCamperOnlyVisible(inVaultNow);
      this.enchantedForest.update(this.camperState, this.elapsed, 0.016, this.playerX, this.playerZ, 0.5);
      if (boardNow) {
        this.boardCamperVan();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to drive`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: {
          ...this.dinosaurIslandState.safariCar,
          x: spawn.x,
          z: spawn.z,
          heading: spawn.heading,
          speed: 0,
          speedKmh: 0,
          inVault: inVaultNow,
        },
      };
      this.dinosaurIslandWorld.group.visible = true;
      this.dinosaurIslandWorld.setSafariCarOnlyVisible(inVaultNow);
      this.dinosaurIslandWorld.update(
        this.dinosaurIslandState,
        this.elapsed,
        0.016,
        0.5,
        this.dinoSanctuaryState
      );
      if (boardNow) {
        this.activeVehicle = 'safari_car';
        this.activeBoatId = null;
        this.isSitting = false;
        this.isSwimming = false;
        this.playerX = spawn.x;
        this.playerZ = spawn.z;
        this.playerY = exactFloorY + 0.65;
        this.playerHeading = spawn.heading;
        this.audio.playStationChime();
        this.showNotice(`Driving ${entry.name}! WASD / Touch to drive · E to exit`);
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to drive`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'orange_heli') {
      const groundY = inVaultNow ? exactFloorY : Math.max(exactFloorY, WATER_LEVEL);
      this.orangeHeliState = {
        ...this.orangeHeliState,
        x: spawn.x,
        y: groundY + 0.05,
        z: spawn.z,
        heading: spawn.heading,
        forwardSpeed: 0,
        verticalSpeed: 0,
        yawRate: 0,
        roll: 0,
        pitch: 0,
        speedKmh: 0,
        altitudeM: 0,
        boostActive: false,
        inVault: inVaultNow,
      };
      this.orangeHeliWorld.group.visible = true;
      this.orangeHeliWorld.sync(this.orangeHeliState, this.elapsed, boardNow);
      if (boardNow) {
        this.boardOrangeHeli();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to fly`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'rural_bus') {
      this.busDispatch = createInitialBusDispatchState();
      this.busState = {
        ...this.busState,
        worldX: spawn.x,
        worldZ: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        phase: 'stopped',
        doorOpen: 1,
        inVault: inVaultNow,
      };
      this.vehiclesWorld.group.visible = true;
      this.vehiclesWorld.syncBus(this.busState, this.elapsed, 0.5);
      if (boardNow) {
        this.activeVehicle = 'bus';
        this.activeBoatId = null;
        this.busDriverMode = true;
        this.trainViewMode = 'exterior';
        this.isSitting = false;
        this.isSwimming = false;
        this.playerX = spawn.x;
        this.playerZ = spawn.z;
        this.playerY = exactFloorY + 1.4;
        this.playerHeading = spawn.heading;
        this.audio.playStationChime();
        this.showNotice(`Driving ${entry.name}! WASD to drive · Space brake · E to exit`);
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to board`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'sky_explorer') {
      this.skyExplorerState = {
        ...this.skyExplorerState,
        x: spawn.x,
        y: exactFloorY + 1.4,
        z: spawn.z,
        heading: spawn.heading,
        forwardSpeed: 0,
        verticalSpeed: 0,
        yawRate: 0,
        roll: 0,
        pitch: 0,
        speedKmh: 0,
        altitudeM: 1.4,
        boostActive: false,
        inVault: inVaultNow,
      };
      this.skyExplorerWorld.group.visible = true;
      this.skyExplorerWorld.sync(this.skyExplorerState, this.elapsed, boardNow);
      if (boardNow) {
        this.activeVehicle = 'sky_explorer';
        this.activeBoatId = null;
        this.isSitting = false;
        this.isSwimming = false;
        this.playerX = spawn.x;
        this.playerY = exactFloorY + 1.4;
        this.playerZ = spawn.z;
        this.playerHeading = spawn.heading;
        this.camYaw = spawn.heading + Math.PI;
        this.camPitch = 0.24;
        this.audio.playStationChime();
        this.showNotice(`Flying ${entry.name}! W/S Fly · A/D Turn · Space Ascend · Q Descend · E Exit`);
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to take off`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    if (vehicleId === 'dreamline_train') {
      const nearestIdx = findNearbyStationIndex(this.playerX, this.playerZ, 999) ?? 0;
      const st = STATIONS[nearestIdx];
      this.trainState = {
        ...this.trainState,
        t: st.splineT,
        worldX: spawn.x,
        worldZ: spawn.z,
        heading: spawn.heading,
        speed: 0,
        speedKmh: 0,
        phase: 'stopped',
        doorOpen: 1,
        currentStationIndex: nearestIdx,
      };
      this.trainRig.update(this.trainState, 0.016, 0.5);
      if (boardNow) {
        this.activeVehicle = 'train';
        this.activeBoatId = null;
        this.trainDriverMode = true;
        this.trainViewMode = 'driver';
        this.isSitting = false;
        this.isSwimming = false;
        this.playerX = spawn.x;
        this.playerZ = spawn.z;
        this.playerY = exactFloorY + 1.5;
        this.playerHeading = spawn.heading;
        this.trainRig.getDriverCabTransform(_seatPos, _seatLook);
        this.camera.position.copy(_seatPos);
        _camCurrentLook.copy(_seatLook);
        this.camera.lookAt(_camCurrentLook);
        this.triggerStationAnnouncement(nearestIdx, 'arrived');
        this.showNotice(`Driving ${entry.name}! W/S Throttle · Space Brake · E Exit`);
        this.renderImmediate();
        this.emitHudSnapshot();
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to board`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
      return;
    }

    // All Ships & Boats (including SSJ Expedition Cruiser) — spawn at exact player location!
    if (entry.boatId) {
      const bIdx = this.boats.findIndex((b) => b.id === entry.boatId);
      if (bIdx >= 0) {
        this.boats[bIdx] = {
          ...this.boats[bIdx],
          x: spawn.x,
          z: spawn.z,
          heading: spawn.heading,
          speed: 0,
          inVault: inVaultNow,
        };
        this.vehiclesWorld.group.visible = true;
        this.vehiclesWorld.syncBoats(this.boats, this.elapsed);
      }
      if (boardNow) {
        this.boardBoatById(entry.boatId);
      } else {
        this.audio.playStationChime();
        this.showNotice(`Spawned ${entry.name} right at your exact location! Press E to sail`);
        this.renderImmediate();
        this.emitHudSnapshot();
      }
    }
  }

  private triggerStationAnnouncement(
    stationIndex: number,
    eventKind: StationAnnouncementEventKind
  ): void {
    const nextIdx = this.trainState.nextStationIndex ?? (stationIndex + 1) % STATIONS.length;
    const announcement = generateStationAnnouncement({
      stationIndex,
      eventKind,
      timeHours: this.timeHours,
      weather: this.weather,
      nextStationIndex: nextIdx,
      seed: this.announcementSeq++,
    });
    this.activeStationAnnouncement = announcement;
    this.stationAnnouncementTimer = 7.8;
    this.audio.playStationAnnouncement(announcement);
  }

  public setTrainDriverMode(enabled: boolean): void {
    this.audio.unlock();
    if (this.activeVehicle !== 'train') return;
    this.trainDriverMode = enabled;
    this.trainManualBrake = false;
    if (enabled) {
      this.trainViewMode = 'driver';
      this.trainState = { ...this.trainState, dwellHold: false };
      // Start smoothly in Slow or Cruise notch if train was already moving so driving feels effortless!
      const currentMps = this.trainState.speed * RAILWAY_TOTAL_LENGTH;
      this.trainDriverNotch = currentMps > 12 ? 2 : currentMps > 3 ? 1 : 0;
      this.trainCruiseActive = true;
      this.audio.playDistantTrainHorn(0.85);
      this.showNotice('Easy Train Driver Mode ON · Tap Slow / Cruise / Fast or use W/S · Space Brake');
    } else {
      this.trainManualDoors = false;
      this.trainCruiseActive = false;
      this.trainDriverNotch = 0;
      if (this.trainViewMode === 'driver') {
        this.trainViewMode = 'window';
      }
      this.showNotice('Train Auto Pilot resumed · Relax by the panoramic window');
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setTrainDriverNotch(notch: TrainDriverNotch): void {
    this.audio.unlock();
    if (this.activeVehicle !== 'train') return;
    if (!this.trainDriverMode) {
      this.trainDriverMode = true;
      this.trainViewMode = 'driver';
    }
    this.trainDriverNotch = notch;
    this.trainCruiseActive = true;
    this.trainManualBrake = notch === 0;
    if (notch !== 0) {
      this.trainManualDoors = false;
    }
    const labels: Record<TrainDriverNotch, string> = {
      [-1]: 'Reverse (27 km/h)',
      [0]: 'Stop / Braking',
      [1]: 'Slow Scenic (31 km/h)',
      [2]: 'Smooth Cruise (59 km/h)',
      [3]: 'Express Fast (88 km/h)',
    };
    this.showNotice(`Train Throttle: ${labels[notch]}`);
    this.emitHudSnapshot();
  }

  public jumpTrainToSection(section: 'surface' | 'elevated' | 'sky_bridge' | 'subway'): void {
    this.audio.unlock();
    if (this.homeVaultState.inVault || this.inUndergroundCave || this.inUndergroundMetro || this.inUndergroundRoad) {
      this.homeVaultState = { ...this.homeVaultState, inVault: false, elevatorPhase: 'idle' };
      this.inUndergroundCave = false;
      this.inUndergroundMetro = false;
      this.inUndergroundRoad = false;
      this.undergroundRoadWorld.tunnelInteriorGroup.visible = false;
      this.scene.background = this.sceneBgColor;
      this.setSurfaceGroupsVisible(true);
    }
    const targetT = getCombinedRailSectionT(section);
    const sample = sampleRailway(targetT);
    const cruiseMps = section === 'subway' ? 14.5 : section === 'sky_bridge' ? 18.0 : 16.5;
    this.trainState = {
      ...this.trainState,
      t: targetT,
      speed: cruiseMps / RAILWAY_TOTAL_LENGTH,
      speedKmh: Math.round(cruiseMps * 3.6),
      phase: 'cruising',
      boardingStatus: 'in_transit',
      doorOpen: 0,
      worldX: sample.x,
      worldZ: sample.z,
      heading: sample.angle,
      callTarget: null,
    };
    this.activeVehicle = 'train';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.trainDriverMode = true;
    this.trainDriverNotch = 2;
    this.trainCruiseActive = true;
    this.trainManualBrake = false;
    if (this.trainViewMode !== 'driver' && this.trainViewMode !== 'exterior') {
      this.trainViewMode = 'driver';
    }
    this.playerX = sample.x;
    this.playerY = sample.y + 1.5;
    this.playerZ = sample.z;
    this.playerHeading = sample.angle;
    this.trainRig.update(this.trainState, 0.016, section === 'subway' ? 1.0 : 0.25);
    this.trainRig.getDriverCabTransform(_seatPos, _seatLook);
    this.camera.position.copy(_seatPos);
    _camCurrentLook.copy(_seatLook);
    this.camera.lookAt(_camCurrentLook);
    this.audio.playDistantTrainHorn(0.8);
    const sectionNames = {
      surface: 'Surface Countryside Mainline',
      elevated: 'Elevated Sky Viaduct (+7.4m Above Ground)',
      sky_bridge: 'Grand Sky Adventure Bridge (36.5m High Over 3 Oceans!)',
      subway: 'Underground Metro Subway Tunnel (-7.2m Below Ground)',
    };
    this.showNotice(`Dreamline Express on ${sectionNames[section]} · Cruise Engaged!`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setSwimDiveHold(delta: -1 | 0 | 1): void {
    this.swimDiveHold = delta;
  }

  public toggleTrainManualDoors(): void {
    if (this.activeVehicle !== 'train') return;
    this.trainManualDoors = !this.trainManualDoors;
    this.audio.playDoorChime();
    this.showNotice(this.trainManualDoors ? 'Train doors opening' : 'Train doors closing');
    this.emitHudSnapshot();
  }

  public soundTrainHorn(): void {
    this.audio.unlock();
    this.audio.playDistantTrainHorn(1.0);
    this.showNotice('Train Horn! Whoo-whoo! ♪');
  }

  public setTrainManualBrake(active: boolean): void {
    this.trainManualBrake = active;
  }

  public setBusDriverMode(enabled: boolean): void {
    this.audio.unlock();
    if (this.activeVehicle !== 'bus') return;
    this.busDriverMode = enabled;
    if (enabled) {
      this.busDispatch = createInitialBusDispatchState();
      this.trainViewMode = 'driver';
      this.audio.playStationChime();
      this.showNotice('Bus Driver Mode ON · WASD / Joystick to drive freely · Space Brake · Horn [H] · Doors [O]');
    } else {
      this.busManualDoors = false;
      if (this.trainViewMode === 'driver') {
        this.trainViewMode = 'window';
      }
      this.showNotice('Bus Auto Pilot resumed');
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleBusManualDoors(): void {
    if (this.activeVehicle !== 'bus') return;
    this.busManualDoors = !this.busManualDoors;
    this.audio.playDoorChime();
    this.showNotice(this.busManualDoors ? 'Bus door opened' : 'Bus door closed');
    this.emitHudSnapshot();
  }

  public soundBusHorn(): void {
    this.audio.unlock();
    this.audio.playStationChime();
    this.showNotice('Bus Horn! Honk-honk! ♪');
  }

  public enterUndergroundCave(entranceId?: string): void {
    this.audio.unlock();
    const entrance =
      CAVE_ENTRANCES.find((e) => e.id === entranceId) ?? CAVE_ENTRANCES[0];
    this.lastCaveEntranceId = entrance.id;
    this.inUndergroundCave = true;
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.boatFpvMode = false;
    this.transportMode = 'walk';
    // Always explore the glowing Underground Caves at crisp human scale (1.68m) so camera stays inside the crystal vaults!
    this.icelandState = {
      ...this.icelandState,
      inIceland: false,
      playerScale: 1.0,
      targetScale: 1.0,
      isGiant: false,
      transformProgress: 0,
      playerHeightMeters: 1.68,
    };
    this.playerX = entrance.caveX;
    this.playerZ = entrance.caveZ - 4.0;
    this.playerY = getCaveFloorHeightAt(this.playerX, this.playerZ);
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerHeading = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.14;
    this.camDistance = 5.4;

    // Place Frosty beside the player inside the glowing cavern
    this.companionState.x = this.playerX - 1.6;
    this.companionState.z = this.playerZ + 1.2;
    this.companionState.y = getCaveFloorHeightAt(this.companionState.x, this.companionState.z);
    this.companionState.activity = 'idle';

    // Hide surface sky/terrain and reveal the 6-area 3D Underground Cave World!
    this.skyWater.group.visible = false;
    this.nature.group.visible = false;
    this.architecture.group.visible = false;
    this.personalHome.group.visible = false;
    this.regionsWorld.group.visible = false;
    this.adventureSkyBridgeWorld.group.visible = false;
    this.avsSnowHouse.group.visible = false;
    this.frozenKingdom.surfaceGroup.visible = false;
    this.skyExplorerWorld.group.visible = false;
    this.orangeHeliWorld.group.visible = false;
    this.vehicleGarageWorld.group.visible = false;
    this.skyTaxiWorld.group.visible = false;
    this.exhibitionComplexWorld.group.visible = false;
    this.desertOasisWorld.group.visible = false;
    this.wildlifeWorld.group.visible = false;
    this.birdFlockingWorld.group.visible = false;
    this.batmobileWorld.group.visible = false;
    this.homeVaultWorld.chamberGroup.visible = false;
    this.homeVaultWorld.carsGroup.visible = false;
    this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
    this.container.dataset.inHomeVault = 'false';
    this.airportMetroWorld.surfaceGroup.visible = false;
    this.airportMetroWorld.undergroundGroup.visible = false;
    this.airportMetroWorld.airlinerGroup.visible = false;
    this.grandPrixIslandWorld.group.visible = false;
    this.voxelSkyIslesWorld.group.visible = false;
    this.creatorStudioWorld.group.visible = false;
    this.japaneseCanalDistrictWorld.group.visible = false;
    this.wildlifeIslandWorld.group.visible = false;
    this.inUndergroundMetro = false;
    this.frozenKingdom.caveGroup.visible = true;
    this.scene.background = new THREE.Color(0x0f2438);

    const area = getCaveChamberAt(this.playerX, this.playerZ);
    this.audio.playIcelandTransform(true);
    this.showNotice(`Entered ${area.name} (${area.tamilName}) · Explore all 6 glowing chambers freely!`);
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitUndergroundCave(entranceId?: string): void {
    if (!this.inUndergroundCave) return;
    this.audio.unlock();
    const entrance =
      CAVE_ENTRANCES.find((e) => e.id === (entranceId || this.lastCaveEntranceId)) ??
      CAVE_ENTRANCES[0];
    this.inUndergroundCave = false;

    this.setSurfaceGroupsVisible(true);
    this.frozenKingdom.caveGroup.visible = false;
    this.scene.background = this.sceneBgColor;

    this.playerX = entrance.surfaceX;
    this.playerZ = entrance.surfaceZ + 5.2;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerVx = 0;
    this.playerVz = 0;
    this.companionState.x = this.playerX - 1.5;
    this.companionState.z = this.playerZ + 1.0;
    this.companionState.y = walkableHeightAt(this.companionState.x, this.companionState.z);
    this.audio.playStationChime();
    this.showNotice(`Emerged into the Frozen Kingdom at ${entrance.name}`);
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  private setSurfaceGroupsVisible(visible: boolean): void {
    const inVault = this.homeVaultState.inVault;
    const inRoad = this.inUndergroundRoad;
    const hasExpeditionInVault =
      (inVault &&
        (Boolean(this.dirtBikeState.inVault) ||
          Boolean(this.hoverGliderState.inVault) ||
          Boolean(this.safariJeepState.inVault) ||
          Boolean(this.vtolState.inVault) ||
          Boolean(this.sportJetSkiState.inVault) ||
          Boolean(this.perfJetSkiState.inVault))) ||
      (inRoad &&
        (this.activeVehicle === 'safari_jeep' ||
          this.activeVehicle === 'dirt_bike_49cc' ||
          this.activeVehicle === 'hover_glider' ||
          this.activeVehicle === 'vtol_aircraft'));
    const hasCamperInVault = (inVault && Boolean(this.camperState.inVault)) || (inRoad && this.activeVehicle === 'camper');
    const hasSafariCarInVault =
      (inVault && Boolean(this.dinosaurIslandState.safariCar.inVault)) ||
      (inRoad && this.activeVehicle === 'safari_car');
    const hasBusOrBoatInVault =
      (inVault && (Boolean(this.busState.inVault) || this.boats.some((b) => b.inVault))) ||
      (inRoad && this.activeVehicle === 'bus');

    this.skyWater.group.visible = visible;
    this.nature.group.visible = visible;
    this.architecture.group.visible = visible;
    this.personalHome.group.visible = visible;
    this.regionsWorld.group.visible = visible;
    this.adventureSkyBridgeWorld.group.visible = visible;
    this.undergroundRoadWorld.surfacePortalsGroup.visible = visible;
    this.undergroundRoadWorld.tunnelInteriorGroup.visible = inRoad;
    this.livingTrafficWorld.group.visible = visible;
    this.avsSnowHouse.group.visible = visible;
    this.frozenKingdom.surfaceGroup.visible = visible;
    this.trainRig.group.visible = visible || (inRoad && this.activeVehicle === 'train');
    this.skyExplorerWorld.group.visible =
      visible ||
      (inVault && Boolean(this.skyExplorerState.inVault)) ||
      (inRoad && this.activeVehicle === 'sky_explorer');
    this.orangeHeliWorld.group.visible =
      visible ||
      (inVault && Boolean(this.orangeHeliState.inVault)) ||
      (inRoad && this.activeVehicle === 'orange_heli');
    this.vehicleGarageWorld.group.visible = visible;
    this.skyTaxiWorld.group.visible = visible;
    this.exhibitionComplexWorld.group.visible = visible;
    this.desertOasisWorld.group.visible = visible;
    this.wildlifeWorld.group.visible = false;
    this.birdFlockingWorld.group.visible = visible;
    this.batmobileWorld.group.visible =
      visible
        ? !this.batmobileState.inVault
        : (inVault && Boolean(this.batmobileState.inVault)) || (inRoad && this.activeVehicle === 'batmobile');
    this.aetheriaV01World.group.visible =
      visible
        ? !this.aetheriaV01State.inVault
        : (inVault && Boolean(this.aetheriaV01State.inVault)) || (inRoad && this.activeVehicle === 'aetheria_v01');
    this.homeVaultWorld.carsGroup.visible = visible || inVault;
    this.homeVaultWorld.surfacePortalGroup.visible = visible;
    this.airportMetroWorld.surfaceGroup.visible = visible;
    this.airportMetroWorld.airlinerGroup.visible =
      visible || (inRoad && this.activeVehicle === 'airliner');
    this.oceanServicesWorld.rootGroup.visible = visible;
    this.snowmanTaxiWorld.group.visible = visible && this.snowmanTaxiState.phase !== 'idle';
    this.expeditionVehiclesWorld.root.visible = visible || hasExpeditionInVault;
    this.vehiclesWorld.group.visible = visible || hasBusOrBoatInVault;
    this.enchantedForest.setCamperOnlyVisible(!visible && hasCamperInVault);
    this.enchantedForest.group.visible = visible || hasCamperInVault;
    this.dinosaurIslandWorld.setSafariCarOnlyVisible(!visible && hasSafariCarInVault);
    this.dinosaurIslandWorld.group.visible = visible || hasSafariCarInVault;
    this.wildlifeEcosystemWorld.root.visible = false;
    this.underwaterOceanWorld.root.visible = visible;
    this.underwaterOceanWorld.surfaceIceGroup.visible = visible;
    if (!visible) {
      this.grandPrixIslandWorld.group.visible = false;
      this.voxelSkyIslesWorld.group.visible = false;
      this.creatorStudioWorld.group.visible = false;
      this.japaneseCanalDistrictWorld.group.visible = false;
      this.wildlifeIslandWorld.group.visible = false;
    }
  }

  private applyVehicleVaultTransition(
    label: string,
    vehicleY: number,
    enteredVault: boolean,
    exitedToSurface: boolean
  ): void {
    if (this.homeVaultState.inVault) {
      const nearSurface = vehicleY > -9.5;
      this.setSurfaceGroupsVisible(nearSurface);
      this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);
    }
    if (exitedToSurface && this.homeVaultState.inVault) {
      this.homeVaultState = { ...this.homeVaultState, inVault: false };
      this.setSurfaceGroupsVisible(true);
      this.scene.background = this.sceneBgColor;
      this.container.dataset.inHomeVault = 'false';
      this.audio.playStationChime();
      this.showNotice(`Drove ${label} straight out of the Secret Tunnel into daylight!`);
      this.emitHudSnapshot();
    } else if (enteredVault && !this.homeVaultState.inVault) {
      this.homeVaultState = {
        ...this.homeVaultState,
        inVault: true,
        exitGateOpen: true,
        exitGateProgress: Math.max(this.homeVaultState.exitGateProgress, 1),
      };
      this.homeVaultWorld.chamberGroup.visible = true;
      this.container.dataset.inHomeVault = 'true';
      this.audio.playDoorChime();
      this.showNotice(`Drove ${label} straight down into the Secret Underground Tunnel!`);
      this.emitHudSnapshot();
    }
  }

  public boardExpeditionVehicle(
    kind:
      | 'safari_jeep'
      | 'vtol_aircraft'
      | 'jetski_sport'
      | 'jetski_perf'
      | 'dirt_bike_49cc'
      | 'hover_glider'
  ): void {
    this.audio.unlock();
    if (this.inUndergroundCave || this.inUndergroundMetro) {
      this.inUndergroundCave = false;
      this.inUndergroundMetro = false;
      if (!this.homeVaultState.inVault) {
        this.setSurfaceGroupsVisible(true);
      }
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.activeVehicle = kind;

    const inVaultNow = this.homeVaultState.inVault;
    const exactGroundY = inVaultNow
      ? vaultFloorYAt(this.playerX, this.playerZ)
      : walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
    const exactWaterOrGroundY = inVaultNow
      ? exactGroundY + 0.14
      : isWaterAt(this.playerX, this.playerZ)
      ? WATER_LEVEL + 0.14
      : exactGroundY + 0.14;

    if (kind === 'hover_glider') {
      const distToGlider = Math.hypot(
        this.playerX - this.hoverGliderState.x,
        this.playerZ - this.hoverGliderState.z
      );
      if (distToGlider > 8.0 || Boolean(this.hoverGliderState.inVault) !== inVaultNow) {
        this.hoverGliderState = {
          ...this.hoverGliderState,
          x: this.playerX,
          y: Math.max(exactGroundY, inVaultNow ? exactGroundY : WATER_LEVEL + 0.25) + 0.72,
          z: this.playerZ,
          heading: this.playerHeading,
          vx: 0,
          vy: 0,
          vz: 0,
          speed: 0,
          speedKmh: 0,
          pitch: 0,
          roll: 0,
          inVault: inVaultNow,
        };
      }
      this.playerX = this.hoverGliderState.x;
      this.playerY = this.hoverGliderState.y + 0.9;
      this.playerZ = this.hoverGliderState.z;
      this.playerHeading = this.hoverGliderState.heading;
      this.showNotice(
        'Flying Aero-Ti Hoverboard Glider · Look Up/Down + W to Climb & Dive (no buttons needed!) · Shift Twin-Jet Boost · C Camera'
      );
    } else if (kind === 'dirt_bike_49cc') {
      const distToBike = Math.hypot(
        this.playerX - this.dirtBikeState.x,
        this.playerZ - this.dirtBikeState.z
      );
      if (distToBike > 8.0 || Boolean(this.dirtBikeState.inVault) !== inVaultNow) {
        this.dirtBikeState = {
          ...this.dirtBikeState,
          x: this.playerX,
          y: exactGroundY,
          z: this.playerZ,
          heading: this.playerHeading,
          speed: 0,
          speedKmh: 0,
          steerAngle: 0,
          steerDeg: 0,
          inVault: inVaultNow,
        };
      }
      this.dirtBikeState.engineRunning = true;
      this.dirtBikeState.kickstandDown = false;
      this.playerX = this.dirtBikeState.x;
      this.playerY = this.dirtBikeState.y + 0.9;
      this.playerZ = this.dirtBikeState.z;
      this.playerHeading = this.dirtBikeState.heading;
      this.showNotice('Riding 49cc Petrol Dirt Bike (Orion Mini) · WASD Ride · Shift Powerband · Space Disc Brake · R Rev · C Handlebar POV');
    } else if (kind === 'safari_jeep') {
      const distToJeep = Math.hypot(
        this.playerX - this.safariJeepState.x,
        this.playerZ - this.safariJeepState.z
      );
      if (distToJeep > 8.0 || Boolean(this.safariJeepState.inVault) !== inVaultNow) {
        this.safariJeepState = {
          ...this.safariJeepState,
          x: this.playerX,
          y: exactGroundY,
          z: this.playerZ,
          heading: this.playerHeading,
          speed: 0,
          speedKmh: 0,
          steerAngle: 0,
          inVault: inVaultNow,
        };
      }
      this.playerX = this.safariJeepState.x;
      this.playerY = this.safariJeepState.y + 1.1;
      this.playerZ = this.safariJeepState.z;
      this.playerHeading = this.safariJeepState.heading;
      this.showNotice('Driving 4×4 Safari Jeep · WASD Drive · L Lights · C Camera');
    } else if (kind === 'vtol_aircraft') {
      const distToVtol = Math.hypot(
        this.playerX - this.vtolState.x,
        this.playerZ - this.vtolState.z
      );
      if (distToVtol > 8.0 || Boolean(this.vtolState.inVault) !== inVaultNow) {
        this.vtolState = {
          ...this.vtolState,
          x: this.playerX,
          y: exactGroundY + 0.4,
          z: this.playerZ,
          heading: this.playerHeading,
          vx: 0,
          vy: 0,
          vz: 0,
          speedKmh: 0,
          hoverMode: true,
          inVault: inVaultNow,
        };
      }
      this.playerX = this.vtolState.x;
      this.playerY = this.vtolState.y + 1.2;
      this.playerZ = this.vtolState.z;
      this.playerHeading = this.vtolState.heading;
      this.showNotice('Piloting Gold/Wood VTOL · Space Lift · Ctrl Descend · H Hover/Cruise · C Camera');
    } else if (kind === 'jetski_sport') {
      const distToSki = Math.hypot(
        this.playerX - this.sportJetSkiState.x,
        this.playerZ - this.sportJetSkiState.z
      );
      if (distToSki > 8.0 || Boolean(this.sportJetSkiState.inVault) !== inVaultNow) {
        this.sportJetSkiState = {
          ...this.sportJetSkiState,
          x: this.playerX,
          y: exactWaterOrGroundY,
          z: this.playerZ,
          heading: this.playerHeading,
          speed: 0,
          speedKmh: 0,
          inVault: inVaultNow,
        };
      }
      this.playerX = this.sportJetSkiState.x;
      this.playerY = this.sportJetSkiState.y + 0.6;
      this.playerZ = this.sportJetSkiState.z;
      this.playerHeading = this.sportJetSkiState.heading;
      this.showNotice('Riding Sport Jet Ski 310X (Yellow) · WASD Carve Waves · Shift Turbo · C Camera');
    } else {
      const distToPro = Math.hypot(
        this.playerX - this.perfJetSkiState.x,
        this.playerZ - this.perfJetSkiState.z
      );
      if (distToPro > 8.0 || Boolean(this.perfJetSkiState.inVault) !== inVaultNow) {
        this.perfJetSkiState = {
          ...this.perfJetSkiState,
          x: this.playerX,
          y: exactWaterOrGroundY,
          z: this.playerZ,
          heading: this.playerHeading,
          speed: 0,
          speedKmh: 0,
          inVault: inVaultNow,
        };
      }
      this.playerX = this.perfJetSkiState.x;
      this.playerY = this.perfJetSkiState.y + 0.6;
      this.playerZ = this.perfJetSkiState.z;
      this.playerHeading = this.perfJetSkiState.heading;
      this.showNotice('Riding Apex-K Pro Jet Ski (Green) · WASD Carve Waves · Shift Turbo · C Camera');
    }
    this.expeditionVehiclesWorld.root.visible = true;
    const hideExpeditionRider =
      this.cameraPerspective === 'cockpit' || this.cameraPerspective === 'first_person';
    this.expeditionVehiclesWorld.update({
      dt: 0.016,
      elapsed: this.elapsed,
      jeep: this.safariJeepState,
      vtol: this.vtolState,
      sportJetSki: this.sportJetSkiState,
      perfJetSki: this.perfJetSkiState,
      dirtBike: this.dirtBikeState,
      dirtBikeOccupied: kind === 'dirt_bike_49cc',
      dirtBikeHideRider: hideExpeditionRider,
      hoverGlider: this.hoverGliderState,
      hoverGliderOccupied: kind === 'hover_glider',
      hoverGliderHideRider: hideExpeditionRider,
    });
    this.camYaw = this.playerHeading + Math.PI;
    this.camPitch = kind === 'dirt_bike_49cc' || kind === 'hover_glider' ? 0.16 : 0.22;
    this.audio.playDoorChime();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setDirtBikeRev(active: boolean): void {
    this.dirtBikeManualRev = active;
    if (active) {
      this.dirtBikeState.engineRunning = true;
    }
  }

  public setDirtBikeWheelie(active: boolean): void {
    this.dirtBikeManualWheelie = active;
    if (active) {
      this.dirtBikeState.engineRunning = true;
      this.dirtBikeState.kickstandDown = false;
    }
  }

  public setBicycleWheelie(active: boolean): void {
    this.bicycleManualWheelie = active;
  }

  public toggleDirtBikeKickstand(): void {
    this.dirtBikeState.kickstandDown = !this.dirtBikeState.kickstandDown;
    if (this.dirtBikeState.kickstandDown) {
      this.dirtBikeState.speed = 0;
      this.dirtBikeState.speedKmh = 0;
    }
    this.showNotice(
      this.dirtBikeState.kickstandDown
        ? '49cc Dirt Bike Kickstand: DOWN'
        : '49cc Dirt Bike Kickstand: UP — Ready to Rip!'
    );
    this.emitHudSnapshot();
  }

  public exitExpeditionVehicle(): void {
    const v = this.activeVehicle;
    if (
      v !== 'safari_jeep' &&
      v !== 'vtol_aircraft' &&
      v !== 'jetski_sport' &&
      v !== 'jetski_perf' &&
      v !== 'dirt_bike_49cc' &&
      v !== 'hover_glider'
    ) {
      return;
    }
    this.activeVehicle = 'none';
    this.dirtBikeManualRev = false;
    this.dirtBikeManualWheelie = false;
    const exitFloor = (ex: number, ez: number) =>
      this.homeVaultState.inVault ? vaultFloorYAt(ex, ez) : walkableHeightAt(ex, ez);
    if (v === 'hover_glider') {
      this.hoverGliderState.vx = 0;
      this.hoverGliderState.vy = 0;
      this.hoverGliderState.vz = 0;
      this.hoverGliderState.speed = 0;
      this.hoverGliderState.speedKmh = 0;
      this.playerX = this.hoverGliderState.x + Math.cos(this.hoverGliderState.heading) * 1.5;
      this.playerZ = this.hoverGliderState.z - Math.sin(this.hoverGliderState.heading) * 1.5;
      this.playerY = this.homeVaultState.inVault
        ? vaultFloorYAt(this.playerX, this.playerZ)
        : Math.max(WATER_LEVEL + 0.1, walkableHeightAt(this.playerX, this.playerZ));
      this.isSwimming = !this.homeVaultState.inVault && isWaterAt(this.playerX, this.playerZ);
    } else if (v === 'dirt_bike_49cc') {
      this.dirtBikeState.kickstandDown = true;
      this.dirtBikeState.speed = 0;
      this.dirtBikeState.speedKmh = 0;
      this.playerX = this.dirtBikeState.x + Math.cos(this.dirtBikeState.heading) * 1.45;
      this.playerZ = this.dirtBikeState.z - Math.sin(this.dirtBikeState.heading) * 1.45;
      this.playerY = exitFloor(this.playerX, this.playerZ);
    } else if (v === 'safari_jeep') {
      this.playerX = this.safariJeepState.x - Math.cos(this.safariJeepState.heading) * 2.4;
      this.playerZ = this.safariJeepState.z + Math.sin(this.safariJeepState.heading) * 2.4;
      this.playerY = exitFloor(this.playerX, this.playerZ);
    } else if (v === 'vtol_aircraft') {
      this.playerX = this.vtolState.x - Math.cos(this.vtolState.heading) * 3.8;
      this.playerZ = this.vtolState.z + Math.sin(this.vtolState.heading) * 3.8;
      this.playerY = exitFloor(this.playerX, this.playerZ);
    } else {
      const ski = v === 'jetski_sport' ? this.sportJetSkiState : this.perfJetSkiState;
      this.playerX = ski.x - 1.8;
      this.playerZ = ski.z + 1.8;
      this.playerY = this.homeVaultState.inVault
        ? vaultFloorYAt(this.playerX, this.playerZ)
        : Math.max(WATER_LEVEL + 0.1, walkableHeightAt(this.playerX, this.playerZ));
      this.isSwimming = !this.homeVaultState.inVault && isWaterAt(this.playerX, this.playerZ);
    }
    this.audio.playDoorChime();
    this.showNotice('Exited vehicle · Exploring on foot');
    this.expeditionVehiclesWorld.update({
      dt: 0.016,
      elapsed: this.elapsed,
      jeep: this.safariJeepState,
      vtol: this.vtolState,
      sportJetSki: this.sportJetSkiState,
      perfJetSki: this.perfJetSkiState,
      dirtBike: this.dirtBikeState,
      dirtBikeOccupied: false,
      dirtBikeHideRider: false,
      hoverGlider: this.hoverGliderState,
      hoverGliderOccupied: false,
      hoverGliderHideRider: false,
    });
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleSafariJeepLights(): void {
    this.safariJeepState.headlightsOn = !this.safariJeepState.headlightsOn;
    this.safariJeepState.fogLampsOn = this.safariJeepState.headlightsOn;
    this.showNotice(
      this.safariJeepState.headlightsOn
        ? 'Safari Jeep Headlights & Fog Lamps ON'
        : 'Safari Jeep Lights OFF'
    );
    this.emitHudSnapshot();
  }

  public toggleVtolHoverMode(): void {
    this.vtolState.hoverMode = !this.vtolState.hoverMode;
    this.showNotice(
      this.vtolState.hoverMode
        ? 'VTOL Mode: Vertical Hover & Precision Landing'
        : 'VTOL Mode: Horizontal Forward Cruise Flight'
    );
    this.emitHudSnapshot();
  }

  public setVtolVerticalInput(ascend: boolean, descend: boolean): void {
    this.vtolVerticalAscend = ascend;
    this.vtolVerticalDescend = descend;
  }

  public setCameraPerspective(mode: CameraPerspectiveMode): void {
    this.cameraPerspective = mode;
    this.container.dataset.cameraPerspective = mode;
    const labelMap: Record<CameraPerspectiveMode, string> = {
      chase: 'Rear Chase Camera',
      first_person: 'First-Person Vehicle Camera',
      cockpit: 'Cockpit Interior View',
      free_roam: 'Free-Roam Orbit Camera',
      cinematic: 'Cinematic Tracking Camera',
      wildlife_obs: 'Wildlife Observation Lens',
      drone: 'Drone Aerial Survey Camera',
    };
    this.showNotice(`Camera: ${labelMap[mode]}`);
    const hideExpeditionRider = mode === 'cockpit' || mode === 'first_person';
    this.expeditionVehiclesWorld.update({
      dt: 0,
      elapsed: this.elapsed,
      jeep: this.safariJeepState,
      vtol: this.vtolState,
      sportJetSki: this.sportJetSkiState,
      perfJetSki: this.perfJetSkiState,
      dirtBike: this.dirtBikeState,
      dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
      dirtBikeHideRider: hideExpeditionRider,
      hoverGlider: this.hoverGliderState,
      hoverGliderOccupied: this.activeVehicle === 'hover_glider',
      hoverGliderHideRider: hideExpeditionRider,
    });
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cycleCameraPerspective(): void {
    const next = cycleCameraPerspectiveLogic(this.cameraPerspective);
    this.setCameraPerspective(next);
  }

  public photographWildlifeInViewfinder(): void {
    this.audio.unlock();
    this.audio.playShutter();
    const target = this.wildlifeViewfinderTarget;
    if (target) {
      this.wildlifeDiscoveredIds.add(target.speciesId);
      this.wildlifePhotographedIds.add(target.speciesId);
      this.audio.playWildlifeVocalisation(target.speciesId, 0.7);
      this.showNotice(
        `Photographed ${target.name} (${target.behavior.replace('_', ' ')}) · ${this.wildlifePhotographedIds.size}/${WILDLIFE_SPECIES_CATALOG.length} Species Logged`
      );
    } else {
      this.showNotice('Wildlife Photo Captured · Aim toward animals to log species in Field Guide');
    }
    this.emitHudSnapshot();
  }

  public observeWildlifeSpecies(speciesId: WildlifeSpeciesId, anchorX: number, anchorZ: number): void {
    const spec = getWildlifeSpeciesById(speciesId);
    const liveActor = this.wildlifeActors.find((a) => a.speciesId === speciesId);
    const tx = liveActor ? liveActor.x : anchorX;
    const tz = liveActor ? liveActor.z : anchorZ;
    // Place explorer on safe ground ~14m away facing the wildlife
    let px = tx - 12;
    let pz = tz + 10;
    if (isWaterAt(px, pz) || isOceanAt(px, pz)) {
      px = tx - 16;
      pz = tz - 12;
    }
    if (this.activeVehicle !== 'none') {
      this.activeVehicle = 'none';
    }
    this.homeVaultState = { ...this.homeVaultState, inVault: false, elevatorPhase: 'idle' };
    this.inUndergroundCave = false;
    this.inUndergroundMetro = false;
    this.setSurfaceGroupsVisible(true);
    this.playerX = px;
    this.playerZ = pz;
    this.playerY = Math.max(WATER_LEVEL + 0.15, walkableHeightAt(px, pz));
    this.playerHeading = Math.atan2(tx - px, tz - pz);
    this.camYaw = this.playerHeading + Math.PI;
    this.camPitch = 0.12;
    this.cameraPerspective = 'wildlife_obs';
    this.wildlifeDiscoveredIds.add(speciesId);
    this.audio.playWildlifeVocalisation(speciesId, 0.85);
    this.showNotice(`Observing ${spec.name} · Press [F] or Shutter to Photograph`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleHomeSecretVaultHatch(): void {
    this.audio.unlock();
    this.homeVaultState = toggleSecretVaultHatch(this.homeVaultState);
    if (this.homeVaultState.hatchUnlocked) {
      this.homeVaultState = { ...this.homeVaultState, exitGateOpen: true };
      this.homeVaultWorld.chamberGroup.visible = true;
    }
    this.container.dataset.vaultHatchOpen = String(this.homeVaultState.hatchUnlocked);
    this.audio.playDoorChime();
    this.showNotice(
      this.homeVaultState.hatchUnlocked
        ? 'Superhero House Secret Tunnel OPEN! Walk through the West Wall Door or Exterior Blast Doors — no teleporting!'
        : 'Superhero House Secret Tunnel Sealed.'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  /**
   * Opens or closes the real Superhero House Secret Tunnel blast doors & interior wall door from Mobile Phone
   * WITHOUT teleporting the player — watch the armored doors slide wide open right in front of you and walk/drive in!
   */
  public openHomeSecretTunnelFromPhone(): void {
    this.audio.unlock();
    const opening = !this.homeVaultState.hatchUnlocked;
    this.homeVaultState = {
      ...this.homeVaultState,
      hatchUnlocked: opening,
      exitGateOpen: opening ? true : this.homeVaultState.exitGateOpen,
    };
    if (opening) {
      this.homeVaultWorld.chamberGroup.visible = true;
    }
    this.container.dataset.vaultHatchOpen = String(this.homeVaultState.hatchUnlocked);
    this.audio.playDoorChime();
    this.showNotice(
      opening
        ? 'Opening Superhero House Secret Tunnel Doors! Watch them slide open and walk, fly, or drive inside!'
        : 'Closing Superhero House Secret Tunnel Doors.'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  /** Places player in En Illam front yard facing the Superhero House Secret Tunnel Portal beneath Pad B */
  public goOutsideSuperheroHouse(): void {
    this.audio.unlock();
    if (this.homeVaultState.inVault || this.homeVaultState.elevatorPhase !== 'idle') {
      this.homeVaultState = {
        ...this.homeVaultState,
        inVault: false,
        elevatorPhase: 'idle',
        activeVaultCarId: null,
      };
    }
    if (this.inUndergroundCave) {
      this.inUndergroundCave = false;
      this.frozenKingdom.caveGroup.visible = false;
    }
    if (this.inUndergroundMetro) {
      this.inUndergroundMetro = false;
      this.airportMetroWorld.undergroundGroup.visible = false;
    }
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.heroState.isFlying = false;
    this.setSurfaceGroupsVisible(true);
    this.scene.background = this.sceneBgColor;
    this.playerX = VAULT_HOME_OUTSIDE_STAND_POS.x;
    this.playerZ = VAULT_HOME_OUTSIDE_STAND_POS.z;
    this.playerY = walkableHeightWithFloor(this.playerX, this.playerZ, 0.2);
    this.playerHeading = VAULT_HOME_OUTSIDE_STAND_POS.heading;
    this.playerVx = 0;
    this.playerVz = 0;
    this.camYaw = 0;
    this.camPitch = 0.14;
    this.camDistance = 5.6;
    this.container.dataset.inHomeVault = 'false';
    this.snapThirdPersonCamera();
    this.showNotice('Outside En Illam Superhero House — open the Secret Tunnel with Mobile [P] and walk straight in!');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public enterHomeSecretVault(instantSkipElevator = false): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.inUndergroundCave = false;
      this.frozenKingdom.caveGroup.visible = false;
    }
    if (this.inUndergroundMetro) {
      this.inUndergroundMetro = false;
      this.airportMetroWorld.undergroundGroup.visible = false;
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.parachuteState = createInitialParachuteState();
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;

    this.homeVaultWorld.chamberGroup.visible = true;
    this.homeVaultWorld.carsGroup.visible = true;
    this.batmobileWorld.group.visible = Boolean(this.batmobileState.inVault);
    this.scene.background = new THREE.Color(0x0b1220);

    if (instantSkipElevator) {
      this.homeVaultState = {
        ...this.homeVaultState,
        hatchUnlocked: true,
        hatchOpenProgress: 1,
        inVault: true,
        elevatorPhase: 'idle',
        elevatorProgress: 1,
        elevatorY: VAULT_FLOOR_Y,
        activeVaultCarId: null,
      };
      this.setSurfaceGroupsVisible(false);
      this.playerX = VAULT_SPAWN_POS.x;
      this.playerY = VAULT_SPAWN_POS.y;
      this.playerZ = VAULT_SPAWN_POS.z;
      this.playerHeading = VAULT_SPAWN_POS.heading;
      this.container.dataset.inHomeVault = 'true';
    } else {
      // PHYSICAL HYDRAULIC ELEVATOR DESCENT — NO TELEPORT!
      this.homeVaultState = startVaultElevatorDescent(this.homeVaultState);
      this.setSurfaceGroupsVisible(false);
      this.playerX = VAULT_ELEVATOR_POS.x;
      this.playerY = this.homeVaultState.elevatorY;
      this.playerZ = VAULT_ELEVATOR_POS.z;
      this.playerHeading = Math.PI;
      this.container.dataset.inHomeVault = 'descending';
      this.showNotice('Hydraulic Elevator Descending 28m into the Secret Underground Base...');
    }

    this.playerVx = 0;
    this.playerVz = 0;
    this.camYaw = 0;
    this.camPitch = 0.22;
    this.camDistance = 5.4;

    this.companionState.x = VAULT_SPAWN_POS.x - 2.2;
    this.companionState.y = VAULT_FLOOR_Y;
    this.companionState.z = VAULT_SPAWN_POS.z + 0.8;
    this.companionState.activity = 'idle';

    this.container.dataset.vaultHatchOpen = 'true';
    this.container.dataset.activeVaultCar = 'none';

    this.homeVaultWorld.update({
      inVault: this.homeVaultState.inVault,
      elevatorPhase: this.homeVaultState.elevatorPhase,
      elevatorY: this.homeVaultState.elevatorY,
      activeHeroId: this.heroState.activeHeroId,
      cars: this.homeVaultState.cars,
      exitGateProgress: this.homeVaultState.exitGateProgress,
      elapsed: this.elapsed,
      dt: 0.016,
    });
    this.batmobileWorld.update(this.batmobileState, this.elapsed, 0.9);
    this.audio.playStationChime();
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitHomeSecretVault(): void {
    if (!this.homeVaultState.inVault && this.homeVaultState.elevatorPhase === 'idle') return;
    this.audio.unlock();
    // PHYSICAL HYDRAULIC ELEVATOR ASCENT back up into En Illam!
    this.activeVehicle = 'none';
    this.homeVaultState = {
      ...startVaultElevatorAscent(this.homeVaultState),
      activeVaultCarId: null,
    };
    this.playerX = VAULT_ELEVATOR_POS.x;
    this.playerY = this.homeVaultState.elevatorY;
    this.playerZ = VAULT_ELEVATOR_POS.z;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerHeading = Math.PI;
    this.container.dataset.inHomeVault = 'ascending';
    this.container.dataset.activeVaultCar = 'none';
    this.audio.playDoorChime();
    this.showNotice('Riding Hydraulic Elevator UP 28m back to En Illam Living Room...');
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public dispatchSnowmanTaxiToExactCoord(params: Omit<DispatchSnowmanTaxiParams, 'playerX' | 'playerZ'>): void {
    this.audio.unlock();
    if (this.homeVaultState.inVault) {
      this.showNotice('Take the elevator up or drive out the ramp tunnel first to board Snowman Taxi!');
      this.emitHudSnapshot();
      return;
    }
    this.snowmanTaxiState = dispatchSnowmanTaxiLogic(this.snowmanTaxiState, {
      ...params,
      playerX: this.playerX,
      playerZ: this.playerZ,
    });
    this.snowmanTaxiWorld.group.visible = true;
    this.container.dataset.snowmanTaxiPhase = this.snowmanTaxiState.phase;
    this.audio.playStationChime();
    this.showNotice(this.snowmanTaxiState.statusMessage);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public triggerSnowmanCycleJetSkiMorph(): void {
    this.audio.unlock();
    this.snowmanTaxiState = triggerInstantCycleJetSkiMorphLogic(this.snowmanTaxiState);
    this.audio.playIcelandTransform(true);
    this.showNotice(this.snowmanTaxiState.statusMessage);
    this.emitHudSnapshot();
  }

  public cancelSnowmanTaxi(): void {
    this.snowmanTaxiState = cancelSnowmanTaxiLogic(this.snowmanTaxiState);
    this.snowmanTaxiWorld.group.visible = false;
    this.container.dataset.snowmanTaxiPhase = 'idle';
    this.showNotice('Snowman Taxi cancelled.');
    this.emitHudSnapshot();
  }

  public boardVaultCar(carId: VaultCarId): void {
    const car = this.homeVaultState.cars.find((c) => c.id === carId);
    if (!car) return;
    this.audio.unlock();
    const spec = getVaultCarSpec(carId);
    this.activeVehicle = 'vault_car';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.homeVaultState = {
      ...this.homeVaultState,
      activeVaultCarId: carId,
    };
    this.playerX = car.x;
    this.playerY = car.y + 0.85;
    this.playerZ = car.z;
    this.playerHeading = car.heading;
    this.camYaw = car.heading + Math.PI;
    this.camPitch = 0.2;
    this.container.dataset.activeVaultCar = carId;
    this.audio.playRepulsorBlast();
    this.showNotice(
      `Driving ${spec.name}! WASD to drive · Shift Turbo Boost · Drive through East Exit Tunnel to hit the open road · [E] Exit`
    );
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitVaultCar(): void {
    if (this.activeVehicle !== 'vault_car' || !this.homeVaultState.activeVaultCarId) return;
    const car = this.homeVaultState.cars.find((c) => c.id === this.homeVaultState.activeVaultCarId);
    this.activeVehicle = 'none';
    this.homeVaultState = {
      ...this.homeVaultState,
      activeVaultCarId: null,
      cars: this.homeVaultState.cars.map((c) =>
        c.id === this.homeVaultState.activeVaultCarId
          ? { ...c, speed: 0, speedKmh: 0, boostActive: false }
          : c
      ),
    };
    if (car) {
      const sideX = car.x - Math.cos(car.heading) * 2.4;
      const sideZ = car.z + Math.sin(car.heading) * 2.4;
      if (car.inVault) {
        const clamped = clampVaultPosition(sideX, sideZ, 1.4);
        this.playerX = clamped.x;
        this.playerZ = clamped.z;
        this.playerY = VAULT_FLOOR_Y;
      } else {
        this.playerX = sideX;
        this.playerZ = sideZ;
        this.playerY = walkableHeightAt(sideX, sideZ);
      }
      this.companionState.x = this.playerX - 1.2;
      this.companionState.z = this.playerZ + 0.8;
      this.companionState.y = this.playerY;
      this.companionState.activity = 'idle';
    }
    this.container.dataset.activeVaultCar = 'none';
    this.audio.playDoorChime();
    this.showNotice('Parked Vault Car · Press [E] beside any car to drive again!');
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleVaultCarLights(): void {
    if (!this.homeVaultState.activeVaultCarId) return;
    const id = this.homeVaultState.activeVaultCarId;
    this.homeVaultState = {
      ...this.homeVaultState,
      cars: this.homeVaultState.cars.map((c) =>
        c.id === id ? { ...c, headlightsOn: !c.headlightsOn } : c
      ),
    };
    this.emitHudSnapshot();
  }

  public toggleVaultExitPassageGate(): void {
    this.audio.unlock();
    this.homeVaultState = toggleVaultExitGate(this.homeVaultState);
    this.container.dataset.vaultGateOpen = String(this.homeVaultState.exitGateOpen);
    this.audio.playDoorChime();
    this.showNotice(
      this.homeVaultState.exitGateOpen
        ? 'Outside Exit Passage Blast Gate OPENING! Drive or walk straight down the 94m tunnel to go outside!'
        : 'Outside Exit Passage Blast Gate Closing — Secret base perimeter sealed.'
    );
    this.emitHudSnapshot();
  }

  public boardSubmarine(): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.inUndergroundCave = false;
      this.frozenKingdom.caveGroup.visible = false;
      this.setSurfaceGroupsVisible(true);
    }
    if (this.inUndergroundMetro) {
      this.inUndergroundMetro = false;
      this.airportMetroWorld.undergroundGroup.visible = false;
      this.setSurfaceGroupsVisible(true);
    }
    if (this.homeVaultState.inVault) {
      this.exitHomeSecretVault();
    }
    this.activeVehicle = 'submarine';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.submarineDiveHold = 0;
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.playerX = this.submarineState.x;
    this.playerY = this.submarineState.y + 1.2;
    this.playerZ = this.submarineState.z;
    this.playerHeading = this.submarineState.heading;
    this.camYaw = this.submarineState.heading + Math.PI;
    this.camPitch = 0.22;
    this.container.dataset.submarineActive = 'true';
    this.audio.playStationChime();
    this.showNotice(
      'Piloting Kadalkarai Submarine! WASD to steer · [Ctrl]/[X] Dive Underwater · [Space] Surface · [E] Exit'
    );
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitSubmarine(): void {
    if (this.activeVehicle !== 'submarine') return;
    this.activeVehicle = 'none';
    this.submarineDiveHold = 0;
    const nearPier =
      Math.hypot(this.submarineState.x - SUBMARINE_DOCK_POS.x, this.submarineState.z - SUBMARINE_DOCK_POS.z) < 22;
    if (nearPier) {
      this.submarineState = createInitialSubmarineState();
      this.playerX = SUBMARINE_EXIT_POS.x;
      this.playerZ = SUBMARINE_EXIT_POS.z;
      this.playerY = walkableHeightAt(this.playerX, this.playerZ);
      this.isSwimming = false;
      this.showNotice('Docked Kadalkarai Submarine at the Submarine Service Pier!');
    } else {
      // Surface automatically & step out into the ocean beside the submarine
      this.submarineState = {
        ...this.submarineState,
        depth: 0,
        targetDepth: 0,
        y: -0.15,
        speed: 0,
        speedKmh: 0,
        submerged: false,
      };
      this.playerX = this.submarineState.x - Math.cos(this.submarineState.heading) * 3.2;
      this.playerZ = this.submarineState.z + Math.sin(this.submarineState.heading) * 3.2;
      this.isSwimming = isSwimmableWaterAt(this.playerX, this.playerZ);
      this.playerY = this.isSwimming
        ? WATER_LEVEL - 0.52 * this.icelandState.playerScale
        : walkableHeightAt(this.playerX, this.playerZ);
      this.showNotice('Surfaced & exited Submarine into Kadalkarai Ocean!');
    }
    this.companionState.x = this.playerX - 1.3;
    this.companionState.z = this.playerZ + 0.8;
    this.companionState.y = this.isSwimming ? WATER_LEVEL + 0.04 : this.playerY;
    this.companionState.activity = 'idle';
    this.container.dataset.submarineActive = 'false';
    this.container.dataset.submarineDepth = '0';
    this.audio.playBoatSplash();
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setSubmarineDiveHold(delta: -1 | 0 | 1): void {
    this.submarineDiveHold = delta;
  }

  public toggleSubmarineSearchlight(): void {
    this.submarineState = {
      ...this.submarineState,
      searchlightOn: !this.submarineState.searchlightOn,
    };
    this.emitHudSnapshot();
  }

  public returnFromSnowmanIsland(): void {
    this.audio.unlock();
    this.teleportTo(101.0, 58.0);
    this.showNotice('Snowman Jet Ski Express dropped you back at Kadalkarai Beach!');
  }

  public enterUndergroundMetro(stationId?: MetroStationId | string): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.inUndergroundCave = false;
      this.frozenKingdom.caveGroup.visible = false;
    }
    if (this.homeVaultState.inVault) {
      this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
      this.homeVaultWorld.chamberGroup.visible = false;
      this.container.dataset.inHomeVault = 'false';
    }
    const station = getMetroStationById(stationId);
    this.metroStationId = station.id;
    this.inUndergroundMetro = true;
    this.isSitting = false;
    this.isSwimming = false;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.parachuteState = createInitialParachuteState();
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.subwayState = createInitialSubwayTrainState();
    this.subwayRidingTo = null;
    this.subwayRideTimer = 0;

    this.setSurfaceGroupsVisible(false);
    this.airportMetroWorld.setUndergroundStationVisual(station.id);
    this.airportMetroWorld.undergroundGroup.visible = true;
    this.scene.background = new THREE.Color(0x0b1322);

    this.playerX = -2.2;
    this.playerZ = -1.4;
    this.playerY = METRO_FLOOR_Y;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerHeading = Math.PI - 0.22;
    this.camYaw = 0.24;
    this.camPitch = 0.14;
    this.camDistance = 4.8;

    this.companionState.x = -4.0;
    this.companionState.z = -0.6;
    this.companionState.y = METRO_FLOOR_Y;
    this.companionState.activity = 'idle';

    this.audio.playStationChime();
    this.showNotice(`Entered ${station.name} (Line M1 Underground) · Board the Subway or explore the Mezzanine!`);
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitUndergroundMetro(): void {
    if (!this.inUndergroundMetro) return;
    this.audio.unlock();
    const resolvedId = this.subwayTargetStationId ?? this.metroStationId;
    const station = getMetroStationById(resolvedId);
    this.metroStationId = station.id;
    this.subwayTargetStationId = null;
    this.inUndergroundMetro = false;
    this.subwayRidingTo = null;
    this.subwayRideTimer = 0;
    this.airportMetroWorld.undergroundGroup.visible = false;
    this.setSurfaceGroupsVisible(true);
    this.scene.background = this.sceneBgColor;

    this.playerX = station.surfaceX;
    this.playerZ = station.surfaceZ + 5.2;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerHeading = station.exitFacingAngle;
    this.camYaw = station.exitFacingAngle + Math.PI;
    this.camPitch = 0.15;

    this.companionState.x = this.playerX - 1.6;
    this.companionState.z = this.playerZ + 1.0;
    this.companionState.y = walkableHeightAt(this.companionState.x, this.companionState.z);
    this.audio.playStationChime();
    this.showNotice(`Exited Underground Metro to ${station.districtLabel}`);
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public rideUndergroundMetroTo(targetStationId?: MetroStationId): void {
    if (!this.inUndergroundMetro) {
      this.enterUndergroundMetro(targetStationId ?? 'metro_central');
      return;
    }
    this.audio.unlock();
    const ids = METRO_SURFACE_ENTRANCES.map((s) => s.id);
    const curIdx = ids.indexOf(this.metroStationId);
    const nextId =
      targetStationId && targetStationId !== this.metroStationId
        ? targetStationId
        : ids[(curIdx + 1) % ids.length];
    const target = getMetroStationById(nextId);
    this.metroStationId = target.id;
    this.subwayTargetStationId = target.id;
    this.subwayRidingTo = target.name;
    this.subwayRideTimer = 0.75;
    this.airportMetroWorld.setUndergroundStationVisual(target.id);
    this.subwayState = {
      ...this.subwayState,
      phase: 'departing',
      doorOpen: 0,
      statusLabel: `Express → ${target.name}`,
    };
    this.audio.playDoorChime();
    this.audio.playStationChime();
    this.showNotice(`M1 Underground Express arriving at ${target.name}!`);
    this.emitHudSnapshot();
  }

  public boardAirliner(teleportToAirport = false): void {
    this.audio.unlock();
    if (this.inUndergroundCave) this.exitUndergroundCave();
    if (this.inUndergroundMetro) this.exitUndergroundMetro();
    if (teleportToAirport) {
      this.airlinerState = createInitialAirlinerState();
    }
    this.activeVehicle = 'airliner';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.parachuteState = createInitialParachuteState();
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.playerX = this.airlinerState.x;
    this.playerY = this.airlinerState.y + 2.4;
    this.playerZ = this.airlinerState.z;
    this.playerHeading = this.airlinerState.heading;
    this.camYaw = this.airlinerState.heading + Math.PI;
    this.camPitch = 0.2;
    this.audio.playStationChime();
    this.showNotice(
      'Piloting DL-787 Dreamliner! Hold W + Shift to accelerate down Runway 09, Space to Take Off & Climb, G/Skydive to Parachute!'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitAirliner(withParachute = false): void {
    if (this.activeVehicle !== 'airliner') return;
    this.audio.unlock();
    const state = this.airlinerState;
    this.activeVehicle = 'none';
    if (withParachute || state.altitudeM >= 6) {
      this.playerX = state.x;
      this.playerZ = state.z;
      this.playerY = Math.max(walkableHeightAt(state.x, state.z) + 18, state.y);
      this.parachuteState = {
        ...createInitialParachuteState(),
        active: true,
        deployProgress: 0.2,
      };
      this.audio.playJump(0.95);
      this.showNotice('Skydiving from DL-787 Dreamliner! Parachute Deployed — Steer with WASD / Joystick');
    } else {
      const exit = getAirlinerExitPosition(state, walkableHeightAt);
      this.playerX = exit.x;
      this.playerY = exit.y;
      this.playerZ = exit.z;
      this.airlinerState = { ...state, speed: 0, speedKmh: 0, throttle: 0 };
      this.audio.playDoorChime();
      this.showNotice('Disembarked from DL-787 Dreamliner at the tarmac');
    }
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleParachute(): void {
    this.audio.unlock();
    if (this.inUndergroundCave || this.inUndergroundMetro) {
      this.showNotice('Parachute can only be deployed outdoors!');
      return;
    }
    if (this.activeVehicle === 'airliner') {
      this.exitAirliner(true);
      return;
    }
    if (this.activeVehicle !== 'none') return;

    if (this.parachuteState.active) {
      this.parachuteState = createInitialParachuteState();
      this.showNotice('Parachute folded');
      this.emitHudSnapshot();
      return;
    }

    const groundY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    if (this.playerY < groundY + 4.0) {
      // Give a clean test-jump boost into the air so Parachute testing works anywhere outside Metro City!
      this.playerY = groundY + 24.0;
    }
    this.parachuteState = {
      ...createInitialParachuteState(),
      active: true,
      deployProgress: 0.15,
    };
    this.audio.playJump(0.92);
    this.showNotice('3D Parachute Deployed! Steer with WASD / Joystick · Press [G] to fold');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public launchFromParachuteTower(): void {
    this.audio.unlock();
    if (this.inUndergroundCave) this.exitUndergroundCave();
    if (this.inUndergroundMetro) this.exitUndergroundMetro();
    this.activeVehicle = 'none';
    this.isSitting = false;
    this.isSwimming = false;
    this.heroState.isFlying = false;
    this.playerX = PARACHUTE_TOWER_POS.x + 2.5;
    this.playerZ = PARACHUTE_TOWER_POS.z + 2.5;
    this.playerY = PARACHUTE_TOWER_POS.deckY + 6.0;
    this.playerHeading = Math.PI * 0.25;
    this.camYaw = this.playerHeading + Math.PI;
    this.camPitch = 0.22;
    this.parachuteState = {
      ...createInitialParachuteState(),
      active: true,
      deployProgress: 0.2,
    };
    this.audio.playJump(0.95);
    this.showNotice('Launched from Airport Parachute Jump Test Tower (28m)! Glide over the Airport & Infinite Ocean!');
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public teleportToMidnightFrontier(forceNight = true): void {
    this.audio.unlock();
    if (forceNight && !isMidnightFrontierOpen(this.timeHours)) {
      this.timeHours = 22.5;
    }
    this.midnightPortalCooldown = 4.0;
    this.teleportTo(
      MIDNIGHT_FRONTIER_PORTAL_POS.x,
      MIDNIGHT_FRONTIER_PORTAL_POS.z + 7.5,
      'The Midnight Frontier Night Portal'
    );
    this.playerHeading = Math.PI;
    this.camYaw = 0;
    this.camPitch = 0.14;
    this.showNotice(
      'Arrived at The Midnight Frontier Glowing Portal! Walk straight into the glowing gate (or press E) to enter the game!'
    );
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public applyAiTrainRoute(
    selectedIntermediateIndices: number[],
    destinationIndex: number
  ): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave(this.lastCaveEntranceId);
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'train';
    this.trainDriverMode = false;
    this.trainViewMode = 'window';
    this.confirmTrainRoute(selectedIntermediateIndices, destinationIndex);
  }

  public toggleTrainViewMode(): void {
    if (this.activeVehicle === 'bus') {
      const order: TrainViewMode[] = ['window', 'driver', 'exterior'];
      const nextIdx = (order.indexOf(this.trainViewMode) + 1) % order.length;
      const nextView = order[nextIdx];
      this.trainViewMode = nextView;
      if (nextView === 'driver') {
        this.setBusDriverMode(true);
        return;
      }
    } else if (this.activeVehicle === 'camper') {
      const order: TrainViewMode[] = ['exterior', 'window', 'cabin'];
      const nextIdx = (order.indexOf(this.trainViewMode) + 1) % order.length;
      this.trainViewMode = order[nextIdx];
      const label =
        this.trainViewMode === 'exterior'
          ? 'Follow Exterior Cam'
          : this.trainViewMode === 'window'
          ? 'Driver Interior POV'
          : 'Cozy Camper Lounge View';
      this.showNotice(`Olga View: ${label}`);
    } else {
      const order: TrainViewMode[] = ['window', 'cabin', 'driver', 'exterior'];
      const nextIdx = (order.indexOf(this.trainViewMode) + 1) % order.length;
      const nextView = order[nextIdx];
      this.trainViewMode = nextView;
      if (nextView === 'driver') {
        this.setTrainDriverMode(true);
        return;
      }
      if (this.trainViewMode === 'cabin') {
        this.cabinWalkZ = -1.6;
        this.cabinWalkX = 0;
        this.camYaw = 0;
        this.camPitch = 0.04;
        this.showNotice('Cabin Walk Mode · Use W/S or Joystick to walk inside the train');
      }
    }
    this.emitHudSnapshot();
  }

  public setTrainViewMode(view: TrainViewMode): void {
    this.trainViewMode = view;
    if (this.activeVehicle === 'train') {
      if (view === 'driver') {
        this.setTrainDriverMode(true);
        return;
      }
      if (view === 'cabin') {
        this.cabinWalkZ = -1.6;
        this.cabinWalkX = 0;
        this.camYaw = 0;
        this.camPitch = 0.04;
      }
    } else if (this.activeVehicle === 'bus') {
      if (view === 'driver') {
        this.setBusDriverMode(true);
        return;
      }
    }
    this.emitHudSnapshot();
  }

  public openRouteSelection(): void {
    if (this.activeVehicle !== 'train') return;
    if (this.trainState.phase === 'stopped') {
      this.trainState = { ...this.trainState, dwellHold: true };
    }
    this.callbacks.onModeChangeRequest('route_select');
    this.emitHudSnapshot();
  }

  public confirmTrainRoute(
    selectedIntermediateIndices: number[],
    destinationIndex: number
  ): void {
    this.audio.unlock();
    const originIdx = this.trainState.currentStationIndex;
    const plan = createTrainRoutePlan(
      originIdx,
      selectedIntermediateIndices,
      destinationIndex,
      this.timeHours
    );
    this.trainState = applyTrainRoutePlan(this.trainState, plan);
    this.prevPassedStationIndex = null;
    this.activeTicket = null;
    this.audio.playDoorChime();

    const destName = STATIONS[destinationIndex]?.name ?? 'Destination';
    const stopCount = plan.selectedStopIndices.length;
    this.showNotice(
      `Route confirmed · ${stopCount} selected stop${stopCount === 1 ? '' : 's'} to ${destName}`
    );
    recordCompanionMilestone(
      this.companionMemory,
      'train',
      `Set a custom scenic train route to ${destName} with Frosty.`
    );
    this.callbacks.onModeChangeRequest('playing');
    this.emitHudSnapshot();
  }

  public setSizeMode(mode: SizeMode): void {
    this.audio.unlock();
    const targetGiant = mode === 'giant' || (mode === 'auto' && this.icelandState.inIceland);
    const targetScale = targetGiant ? ICELAND_GIANT_SCALE : 1.0;

    this.icelandState = {
      ...this.icelandState,
      sizeMode: mode,
      stayGiantThroughout: mode === 'giant',
      targetScale,
      // Instant crisp responsiveness when player explicitly chooses Giant or Small!
      playerScale: mode === 'auto' ? this.icelandState.playerScale : targetScale,
      isGiant: mode === 'auto' ? this.icelandState.isGiant : targetGiant,
      playerHeightMeters:
        mode === 'auto'
          ? this.icelandState.playerHeightMeters
          : Number((1.68 * targetScale).toFixed(2)),
    };

    if (mode === 'giant') {
      this.transportMode = 'walk';
      this.audio.playIcelandTransform(true);
      this.showNotice(
        `Giant Form ON (${GIANT_PLAYER_HEIGHT_M.toFixed(1)}m) · Staying Giant everywhere!`
      );
    } else if (mode === 'small') {
      this.audio.playIcelandTransform(false);
      this.showNotice(
        this.icelandState.inIceland
          ? 'Small Form (1.68m) in Panimalai Snow Peaks · Tap Giant anytime to grow!'
          : 'Small Form (1.68m) · Normal size everywhere'
      );
    } else {
      this.showNotice(
        this.icelandState.inIceland
          ? 'Auto Size · Giant Form active inside Panimalai Iceland'
          : 'Auto Size · Normal (1.68m) outside, Giant (23.5m) in Panimalai Iceland'
      );
    }
    this.snapThirdPersonCamera();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleGiantSmall(): void {
    // 1-click toggle between Giant (23.5m) and Small (1.68m) — works INSIDE Panimalai Snow Place & everywhere!
    if (this.icelandState.isGiant || this.icelandState.sizeMode === 'giant') {
      this.setSizeMode('small');
    } else {
      this.setSizeMode('giant');
    }
  }

  public setStayGiantThroughout(enabled: boolean): void {
    this.setSizeMode(enabled ? 'giant' : 'auto');
  }

  public toggleStayGiantThroughout(): void {
    this.toggleGiantSmall();
  }

  public setBoatFpvMode(fpv: boolean): void {
    this.boatFpvMode = fpv;
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setSkyVerticalInput(ascend: boolean, descend: boolean): void {
    this.skyAscendHeld = ascend;
    this.skyDescendHeld = descend;
  }

  public boardSkyExplorer(pad?: SkyExplorerPadId): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    if (pad) {
      this.skyExplorerState = createSkyExplorerAtHelipad(pad);
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'sky_explorer';
    this.activeBoatId = null;
    this.boatFpvMode = false;
    this.transportMode = 'walk';
    if (this.icelandState.isGiant) {
      this.icelandState = {
        ...this.icelandState,
        sizeMode: 'small',
        stayGiantThroughout: false,
        playerScale: 1,
        targetScale: 1,
        isGiant: false,
        playerHeightMeters: 1.68,
      };
    }
    const groundY = Math.max(walkableHeightAt(this.skyExplorerState.x, this.skyExplorerState.z), WATER_LEVEL);
    this.skyExplorerState = {
      ...this.skyExplorerState,
      y: Math.max(this.skyExplorerState.y, groundY + 4.8),
      forwardSpeed: 0,
      verticalSpeed: 0,
    };
    this.playerX = this.skyExplorerState.x;
    this.playerY = this.skyExplorerState.y;
    this.playerZ = this.skyExplorerState.z;
    this.playerHeading = this.skyExplorerState.heading;
    this.camYaw = this.skyExplorerState.heading + Math.PI;
    this.camPitch = 0.24;
    this.skyExplorerWorld.sync(this.skyExplorerState, this.elapsed, true);
    const dist = 11.2;
    this.camera.position.set(
      this.skyExplorerState.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
      Math.max(2.5, this.skyExplorerState.y + Math.sin(this.camPitch) * dist + 2.8),
      this.skyExplorerState.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
    );
    _camCurrentLook.set(this.skyExplorerState.x, this.skyExplorerState.y + 1.5, this.skyExplorerState.z);
    this.camera.lookAt(_camCurrentLook);
    this.audio.playStationChime();
    const padLabel =
      pad === 'avs'
        ? ' from AVS Snow Residence Helipad'
        : pad === 'home'
        ? ' from En Illam Rooftop Helipad'
        : '';
    this.showNotice(
      `Flying SSJ Tropical Sky Explorer${padLabel}! W/S Fly · A/D Turn · Space Ascend · Ctrl/Q Descend · Shift Boost · E Exit`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public boardOrangeHeli(pad?: OrangeHeliPadId): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    if (pad) {
      this.orangeHeliState = createOrangeHeliAtPad(pad);
    }
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'orange_heli';
    this.activeBoatId = null;
    this.boatFpvMode = false;
    this.transportMode = 'walk';
    if (this.icelandState.isGiant) {
      this.icelandState = {
        ...this.icelandState,
        sizeMode: 'small',
        stayGiantThroughout: false,
        playerScale: 1,
        targetScale: 1,
        isGiant: false,
        playerHeightMeters: 1.68,
      };
    }
    const groundY = this.homeVaultState.inVault
      ? vaultFloorYAt(this.orangeHeliState.x, this.orangeHeliState.z)
      : Math.max(walkableHeightAt(this.orangeHeliState.x, this.orangeHeliState.z), WATER_LEVEL);
    this.orangeHeliState = {
      ...this.orangeHeliState,
      y: this.homeVaultState.inVault ? Math.max(this.orangeHeliState.y, groundY + 0.5) : Math.max(this.orangeHeliState.y, groundY + 1.8),
      forwardSpeed: 0,
      verticalSpeed: 0,
      inVault: this.homeVaultState.inVault,
    };
    this.playerX = this.orangeHeliState.x;
    this.playerY = this.orangeHeliState.y;
    this.playerZ = this.orangeHeliState.z;
    this.playerHeading = this.orangeHeliState.heading;
    this.camYaw = this.orangeHeliState.heading + Math.PI;
    this.camPitch = 0.24;
    this.orangeHeliWorld.sync(this.orangeHeliState, this.elapsed, true);
    const dist = 12.2;
    this.camera.position.set(
      this.orangeHeliState.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
      this.homeVaultState.inVault
        ? Math.min(VAULT_CEILING_Y - 1.5, this.orangeHeliState.y + 3.2)
        : Math.max(2.5, this.orangeHeliState.y + Math.sin(this.camPitch) * dist + 3.0),
      this.orangeHeliState.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
    );
    _camCurrentLook.set(this.orangeHeliState.x, this.orangeHeliState.y + 1.8, this.orangeHeliState.z);
    this.camera.lookAt(_camCurrentLook);
    this.audio.playStationChime();
    this.showNotice(
      'Flying SSJ Orange Rescue Helicopter! W/S Fly · A/D Turn · Space Ascend · Q Descend · Shift Boost · E Exit'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public boardBoatById(boatId: BoatId): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    const boat = this.boats.find((b) => b.id === boatId);
    if (!boat) return;
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'boat';
    this.activeBoatId = boatId;
    this.boatFpvMode = false;
    this.transportMode = 'walk';
    if (this.icelandState.isGiant) {
      this.icelandState = {
        ...this.icelandState,
        sizeMode: 'small',
        stayGiantThroughout: false,
        playerScale: 1,
        targetScale: 1,
        isGiant: false,
        playerHeightMeters: 1.68,
      };
    }
    const boatY = this.homeVaultState.inVault
      ? vaultFloorYAt(boat.x, boat.z) + 0.55
      : Math.max(0.2, groundHeightAt(boat.x, boat.z) + 0.35);
    this.playerX = boat.x;
    this.playerZ = boat.z;
    this.playerY = boatY;
    this.playerHeading = boat.heading;
    this.camYaw = boat.heading + Math.PI;
    this.camPitch = 0.24;
    this.vehiclesWorld.syncBoats(this.boats, this.elapsed);
    const boatDist =
      boatId === 'sovereign_ship'
        ? 24.0
        : boatId === 'bamboo_catamaran' || boatId === 'tribal_outrigger'
        ? 11.2
        : 7.6;
    const lookY = this.homeVaultState.inVault
      ? boatY + 0.9
      : boatId === 'sovereign_ship'
      ? 4.2
      : 1.1;
    const camBaseY = this.homeVaultState.inVault
      ? boatY + 2.2
      : boatId === 'sovereign_ship'
      ? 4.6
      : 2.1;
    this.camera.position.set(
      boat.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * boatDist,
      this.homeVaultState.inVault ? Math.min(VAULT_CEILING_Y - 1.5, camBaseY) : Math.max(1.8, Math.sin(this.camPitch) * boatDist + camBaseY),
      boat.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * boatDist
    );
    _camCurrentLook.set(
      boat.x + Math.sin(boat.heading) * 1.4,
      lookY,
      boat.z + Math.cos(boat.heading) * 1.4
    );
    this.camera.lookAt(_camCurrentLook);
    this.audio.playBoatSplash();
    recordCompanionMilestone(
      this.companionMemory,
      'boat',
      `Sailed ${boat.name} with Frosty perched at the bow.`
    );
    this.showNotice(
      `Sailing ${boat.name} with Frosty · WASD / Joystick to steer · Toggle Bow POV or press E to disembark`
    );
    this.speakCompanion('boat', true);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public boardCamperVan(): void {
    this.audio.unlock();
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'camper';
    this.activeBoatId = null;
    this.transportMode = 'walk';
    this.trainViewMode = 'exterior';
    if (this.icelandState.isGiant) {
      this.icelandState = {
        ...this.icelandState,
        sizeMode: 'small',
        stayGiantThroughout: false,
        playerScale: 1,
        targetScale: 1,
        isGiant: false,
        playerHeightMeters: 1.68,
      };
    }
    this.camperState = { ...this.camperState, doorsOpen: false, inVault: this.homeVaultState.inVault };
    this.playerX = this.camperState.x;
    this.playerZ = this.camperState.z;
    this.playerY = (this.homeVaultState.inVault
      ? vaultFloorYAt(this.camperState.x, this.camperState.z)
      : walkableHeightAt(this.camperState.x, this.camperState.z)) + 0.65;
    this.playerHeading = this.camperState.heading;
    this.camYaw = this.camperState.heading + Math.PI;
    this.camPitch = 0.22;
    // Snap camera immediately behind Olga so the pastel camper van fills the frame right away
    const cy = (this.homeVaultState.inVault
      ? vaultFloorYAt(this.camperState.x, this.camperState.z)
      : walkableHeightAt(this.camperState.x, this.camperState.z)) + 1.55;
    const dist = 7.4;
    this.camera.position.set(
      this.camperState.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
      Math.max(cy + 0.6, cy + Math.sin(this.camPitch) * dist + 1.1),
      this.camperState.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
    );
    _camCurrentLook.set(this.camperState.x, cy, this.camperState.z);
    this.camera.lookAt(_camCurrentLook);
    this.audio.playDoorChime();
    recordCompanionMilestone(
      this.companionMemory,
      'camper',
      'Drove Olga the pastel pink vintage camper van through Mayavanam Enchanted Forest with Frosty!'
    );
    this.showNotice('Driving Olga — Pastel Camper Van · WASD / Joystick · Doors [O] · Roof [R] · Lights [L] · Exit [E]');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleCamperDoors(): void {
    this.camperState = { ...this.camperState, doorsOpen: !this.camperState.doorsOpen };
    this.audio.playDoorChime();
    this.showNotice(this.camperState.doorsOpen ? 'Olga Camper doors opened' : 'Olga Camper doors closed');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleCamperRoof(): void {
    this.camperState = { ...this.camperState, roofPopped: !this.camperState.roofPopped };
    this.showNotice(this.camperState.roofPopped ? 'Olga Pop-Top Roof raised' : 'Olga Pop-Top Roof lowered');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleCamperLights(): void {
    this.camperState = { ...this.camperState, headlightsOn: !this.camperState.headlightsOn };
    this.showNotice(this.camperState.headlightsOn ? 'Olga Headlights ON' : 'Olga Headlights OFF');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleCamperHazards(): void {
    this.camperState = { ...this.camperState, hazardsOn: !this.camperState.hazardsOn };
    this.showNotice(this.camperState.hazardsOn ? 'Olga Hazard blinkers ON' : 'Olga Hazard blinkers OFF');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  private refreshDynamicColliders(): void {
    this.allColliders = [
      ...this.staticColliders,
      ...getActiveArenaWallColliders(this.dinosaurIslandState),
      ...this.midnightPortal.getActiveColliders(this.timeHours),
    ];
  }

  // =========================================================================
  // ULTRA-REALISTIC 3D HEROES & ARMOURED BATMOBILE API
  // =========================================================================

  public selectHero(
    heroId: HeroCharacterId,
    outfitId?: HeroOutfitId | null,
    goToVault = false
  ): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    const spec = getHeroById(heroId);
    const resolvedOutfit = getHeroOutfitById(heroId, outfitId);
    this.heroRig.setHero(heroId, resolvedOutfit.id);
    this.heroState = {
      ...createInitialHeroRuntimeState(),
      activeHeroId: heroId,
      activeOutfitId: resolvedOutfit.id,
    };
    this.webSwingState = createInitialWebSwingState();
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.isSitting = false;
    this.transportMode = 'walk';
    this.container.dataset.activeHero = heroId;
    this.container.dataset.batmobileActive = 'false';

    if (goToVault && !this.homeVaultState.inVault) {
      this.enterHomeSecretVault();
    }

    this.audio.playStationChime();
    this.showNotice(
      `Equipped ${spec.name} (${resolvedOutfit.label}) · [Q] ${spec.primaryPower.label} · [R] ${spec.secondaryPower.label}`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public clearHero(): void {
    this.heroState = createInitialHeroRuntimeState();
    this.webSwingState = createInitialWebSwingState();
    this.heroRig.group.visible = false;
    this.container.dataset.activeHero = 'none';
    this.showNotice('Switched back to Classic Dreamline Traveler');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cycleActiveHeroOutfit(): void {
    if (!this.heroState.activeHeroId) return;
    const next = cycleHeroOutfit(this.heroState.activeHeroId, this.heroState.activeOutfitId);
    if (next.id === this.heroState.activeOutfitId) {
      this.showNotice(`${getHeroById(this.heroState.activeHeroId).name} uses a single signature suit.`);
      return;
    }
    this.heroState.activeOutfitId = next.id;
    this.heroRig.setHero(this.heroState.activeHeroId, next.id);
    this.audio.playTicketIssued();
    this.showNotice(`Switched Outfit: ${next.label}`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleHeroHelmet(): void {
    if (!this.heroState.activeHeroId) return;
    const spec = getHeroById(this.heroState.activeHeroId);
    if (!spec.mobility.hasHelmetToggle) return;
    this.heroState.helmetOpen = !this.heroState.helmetOpen;
    this.audio.playDoorChime();
    this.showNotice(
      this.heroState.helmetOpen ? 'Iron Man Faceplate Opened' : 'Iron Man Faceplate Sealed'
    );
    this.emitHudSnapshot();
  }

  public toggleHeroFlightOrSpecial(): void {
    if (!this.heroState.activeHeroId || this.activeVehicle !== 'none') return;
    const spec = getHeroById(this.heroState.activeHeroId);
    if (spec.mobility.canFly) {
      this.heroState.isFlying = !this.heroState.isFlying;
      this.heroState.flyVelY = this.heroState.isFlying ? 5.5 : 0;
      if (this.heroState.isFlying) {
        const minLiftY = this.homeVaultState.inVault ? this.playerY + 1.8 : Math.max(this.playerY + 2.2, 2.5);
        this.playerY = this.homeVaultState.inVault
          ? Math.min(VAULT_CEILING_Y - 2.4, minLiftY)
          : minLiftY;
        this.jumpState.isAirborne = false;
        this.jumpState.offsetY = 0;
        this.audio.playRepulsorBlast();
        this.showNotice(
          this.homeVaultState.inVault
            ? `${spec.name} Indoor Flight Engaged inside the 1 KM Superhero Mega-Chamber!`
            : `${spec.name} Flight Thrusters Engaged! Space = Ascend · Ctrl/X = Descend · Shift = Boost`
        );
      } else {
        this.showNotice(`${spec.name} Flight Disengaged — Descending`);
      }
      this.emitHudSnapshot();
      return;
    }
    if (spec.mobility.canWebSwing) {
      const anchor = findBestWebOrGrappleAnchor(
        this.emptyWebAnchorState,
        this.playerX,
        this.playerY,
        this.playerZ,
        this.playerHeading
      );
      this.activeBeamVfx = {
        fromX: this.playerX,
        fromY: this.playerY + 1.4,
        fromZ: this.playerZ,
        toX: anchor.x,
        toY: anchor.y,
        toZ: anchor.z,
        color: 0xf8fafc,
        timer: 0.35,
        maxTime: 0.35,
      };
      this.playerX = this.playerX * 0.35 + anchor.x * 0.65;
      this.playerZ = this.playerZ * 0.35 + anchor.z * 0.65;
      this.playerY = Math.max(this.playerY + 6, Math.min(anchor.y + 1.5, 48));
      this.jumpState.isAirborne = true;
      this.jumpState.velocityY = 11.5;
      this.heroState.attackAnimTimer = 0.45;
      this.audio.playWebShoot();
      this.showNotice('Spider-Man Web-Zip Launch!');
      this.emitHudSnapshot();
      return;
    }
    if (spec.mobility.canCapeGlide) {
      this.heroState.isGliding = !this.heroState.isGliding;
      if (this.heroState.isGliding && this.playerY < 4) {
        this.playerY += 9.5;
      }
      this.audio.playJump(0.85);
      this.showNotice(
        this.heroState.isGliding
          ? 'Batman Bat-Cape Glide Active! Steer across the valley'
          : 'Batman Cape Folded'
      );
      this.emitHudSnapshot();
      return;
    }
    this.cycleActiveHeroOutfit();
  }

  public selectHeroPowerOption(index: number): void {
    if (!this.heroState.activeHeroId) return;
    const opts = getHeroPowerOptions(this.heroState.activeHeroId);
    const safeIdx = ((index % opts.length) + opts.length) % opts.length;
    this.heroState.activePowerIndex = safeIdx;
    this.showNotice(`Power Selected: ${opts[safeIdx].label} — ${opts[safeIdx].description}`);
    this.emitHudSnapshot();
  }

  public cycleHeroPowerOption(): void {
    if (!this.heroState.activeHeroId) return;
    const opts = getHeroPowerOptions(this.heroState.activeHeroId);
    this.selectHeroPowerOption((this.heroState.activePowerIndex + 1) % opts.length);
  }

  public triggerHeroDodge(): void {
    if (!this.heroState.activeHeroId || this.activeVehicle !== 'none') return;
    if (this.heroState.dodgeTimer > 0.08) return;
    this.audio.unlock();
    const id = this.heroState.activeHeroId;
    const fwdX = Math.sin(this.playerHeading);
    const fwdZ = Math.cos(this.playerHeading);
    const rightX = Math.cos(this.playerHeading);
    const rightZ = -Math.sin(this.playerHeading);

    // Contextual directional dodge: dodge sideways if strafing, else acrobatic forward/evade burst!
    const strafe =
      (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight') ? 1 : 0) -
      (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft') ? 1 : 0);
    const dirX = strafe !== 0 ? rightX * strafe : fwdX;
    const dirZ = strafe !== 0 ? rightZ * strafe : fwdZ;

    const dashSpd = id === 'spider_man' ? 22.0 : id === 'iron_man_advanced' || id === 'superman' ? 25.0 : 16.5;
    this.playerVx = dirX * dashSpd;
    this.playerVz = dirZ * dashSpd;
    this.heroState.dodgeTimer = 0.48;
    this.heroState.dodgeKind =
      id === 'spider_man'
        ? 'spider_flip'
        : id === 'batman'
          ? 'cape_evade'
          : id === 'iron_man_classic' || id === 'iron_man_advanced' || id === 'superman'
            ? 'jet_dash'
            : 'combat_roll';

    if (id === 'spider_man') {
      this.heroState.spiderSenseActive = true;
      this.heroState.secondaryTimer = Math.max(this.heroState.secondaryTimer, 1.4);
      this.jumpState.isAirborne = true;
      this.jumpState.velocityY = Math.max(this.jumpState.velocityY, 6.2);
    }
    this.audio.playJump(id === 'spider_man' ? 1.28 : 1.08);
    this.showNotice(
      id === 'spider_man'
        ? 'Spider-Sense Acrobatic Dodge Flip!'
        : `${getHeroById(id).name} Evasive Dodge!`
    );
    this.emitHudSnapshot();
  }

  public toggleSpiderDive(): void {
    if (this.heroState.activeHeroId !== 'spider_man' || this.activeVehicle !== 'none') return;
    if (this.homeVaultState.inVault) return;
    this.audio.unlock();
    if (this.heroState.isWebSwinging) {
      // Release into high dive-slingshot arc!
      this.heroState.isWebSwinging = false;
      this.webSwingState.active = false;
      this.heroState.isDiving = true;
      this.jumpState.isAirborne = true;
      this.jumpState.velocityY = -12.5;
      this.playerY = Math.max(this.playerY, walkableHeightAt(this.playerX, this.playerZ) + 12.0);
      this.showNotice('Spider-Man Sky-Dive! Tap Web-Swing to convert dive into slingshot speed!');
    } else {
      this.heroState.isDiving = !this.heroState.isDiving;
      if (this.heroState.isDiving) {
        this.playerY = Math.max(this.playerY, walkableHeightAt(this.playerX, this.playerZ) + 16.0);
        this.jumpState.isAirborne = true;
        this.jumpState.velocityY = -11.0;
        this.showNotice('Spider-Man Sky-Dive Engaged! Press Swing [Q] near bottom for slingshot boost!');
      }
    }
    this.emitHudSnapshot();
  }

  public triggerHeroPrimaryPower(): void {
    if (!this.heroState.activeHeroId || this.activeVehicle !== 'none') return;
    if (this.heroState.powerCooldown > 0.05) return;
    this.audio.unlock();

    const spec = getHeroById(this.heroState.activeHeroId);
    const options = getHeroPowerOptions(this.heroState.activeHeroId);
    const chosenOpt = options[this.heroState.activePowerIndex % options.length] ?? options[0];
    const power = spec.primaryPower;
    this.heroState.powerCooldown = chosenOpt ? chosenOpt.cooldownSec : power.cooldownSec;
    this.heroState.attackAnimTimer = 0.55;

    const fwdX = Math.sin(this.playerHeading);
    const fwdZ = Math.cos(this.playerHeading);

    // Spider-Man selectable superpowers: Pendulum Swing, Web-Zip Launch, Web Cyclone 360°, Dive Slingshot!
    if (power.kind === 'web_swing') {
      if (this.homeVaultState.inVault && chosenOpt.mode !== 'web_cyclone') {
        this.showNotice('Web-Swinging opens up outdoors — step upstairs or exit the ramp tunnel first!');
        this.emitHudSnapshot();
        return;
      }
      if (chosenOpt.mode === 'dive_slingshot') {
        this.toggleSpiderDive();
        return;
      }
      if (chosenOpt.mode === 'web_cyclone') {
        this.heroState.airTrickKind = 'web_cyclone';
        this.heroState.airTrickTimer = 0.72;
        this.heroState.airTrickAngle = 0;
        this.activeShockwaveVfx = {
          x: this.playerX,
          y: this.playerY + 0.9,
          z: this.playerZ,
          maxRadius: chosenOpt.impactRadius,
          timer: 0.55,
          maxTime: 0.55,
          color: 0xe2e8f0,
        };
        this.audio.playWebShoot();
        this.showNotice('Spider-Man 360° Web Cyclone Shockwave!');
        this.emitHudSnapshot();
        return;
      }
      if (chosenOpt.mode === 'web_zip') {
        this.heroState.isWebSwinging = false;
        this.webSwingState.active = false;
        this.playerVx = fwdX * 32.0;
        this.playerVz = fwdZ * 32.0;
        this.jumpState.isAirborne = true;
        this.jumpState.velocityY = 12.5;
        this.heroState.airTrickKind = 'corkscrew_spin';
        this.heroState.airTrickTimer = 0.75;
        this.heroState.airTrickAngle = 0;
        this.audio.playWebShoot();
        this.showNotice('Spider-Man Point-Launch Web-Zip + Corkscrew Spin!');
        this.emitHudSnapshot();
        return;
      }
      if (this.heroState.isWebSwinging && this.webSwingState.active) {
        const rel = releaseWebSwingWithSpin(this.webSwingState, this.playerHeading);
        this.heroState.isWebSwinging = false;
        this.webSwingState.active = false;
        this.playerVx = rel.vx;
        this.playerVz = rel.vz;
        this.jumpState.isAirborne = true;
        this.jumpState.velocityY = rel.vy;
        this.heroState.airTrickKind = rel.trickKind;
        this.heroState.airTrickTimer = 0.85;
        this.heroState.airTrickAngle = 0;
        this.audio.playJump(rel.apexBonus ? 1.32 : 1.18);
        this.showNotice(
          rel.apexBonus
            ? `Apex Web Launch — ${rel.trickKind.replace('_', ' ').toUpperCase()}!`
            : `Web Spin Release — ${rel.trickKind.replace('_', ' ').toUpperCase()}!`
        );
      } else {
        const diveVy = this.heroState.isDiving ? -16.0 : this.jumpState.velocityY;
        this.heroState.isDiving = false;
        this.webSwingState = startWebSwing(
          this.emptyWebAnchorState,
          this.playerX,
          Math.max(this.playerY, walkableHeightAt(this.playerX, this.playerZ) + 5.2),
          this.playerZ,
          this.playerHeading,
          this.playerVx,
          this.playerVz,
          this.webSwingState.handSide,
          diveVy,
          this.heroState.swingComboCount
        );
        this.heroState.isWebSwinging = true;
        this.heroState.swingComboCount = this.webSwingState.comboCount;
        this.heroState.airTrickKind = 'none';
        this.heroState.airTrickTimer = 0;
        this.playerY = Math.max(this.playerY, walkableHeightAt(this.playerX, this.playerZ) + 5.6);
        this.audio.playWebShoot();
        this.showNotice(
          this.webSwingState.diveSlingshotBoost > 4
            ? `Dive-to-Swing Slingshot x${this.webSwingState.comboCount}!`
            : `Spider-Man Pendulum Swing x${this.webSwingState.comboCount} · Space/Q for 360° Spin Release!`
        );
      }
      this.emitHudSnapshot();
      return;
    }

    // Batman primary [Q]: Grapple Gun Zip to high ridge & Bat-Cape Glide!
    if (power.kind === 'grapple_zip') {
      if (this.homeVaultState.inVault) {
        this.showNotice('Step upstairs to launch Batman Grapple Gun outdoors!');
        this.emitHudSnapshot();
        return;
      }
      const anchor = findBestWebOrGrappleAnchor(
        this.emptyWebAnchorState,
        this.playerX,
        this.playerY,
        this.playerZ,
        this.playerHeading
      );
      const safeAnchorY = Math.max(anchor.y, walkableHeightAt(anchor.x, anchor.z) + 15);
      this.activeBeamVfx = {
        fromX: this.playerX,
        fromY: this.playerY + 1.4,
        fromZ: this.playerZ,
        toX: anchor.x,
        toY: safeAnchorY,
        toZ: anchor.z,
        color: 0x94a3b8,
        timer: 0.45,
        maxTime: 0.45,
      };
      this.playerX = anchor.x - fwdX * 1.4;
      this.playerZ = anchor.z - fwdZ * 1.4;
      this.playerY = safeAnchorY + 1.0;
      this.heroState.isGliding = true;
      this.audio.playWebShoot();
      this.showNotice('Batman Grapple Gun Zip → Bat-Cape Glide Engaged!');
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }

    // Combat Powers (Repulsor Blast, Unibeam, Seismic Slam, Bat Smash, Solar Blast) — works EVERYWHERE!
    const reach =
      power.kind === 'bat_smash'
        ? 4.2
        : power.kind === 'seismic_slam'
          ? 2.2
          : this.homeVaultState.inVault
            ? 12.0
            : 22.0;
    const impactX = this.playerX + fwdX * reach;
    const impactZ = this.playerZ + fwdZ * reach;
    const impactGroundY = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y
      : walkableHeightAt(impactX, impactZ);
    const impactY = Math.max(impactGroundY + 0.6, this.playerY + (power.kind === 'seismic_slam' ? 0.4 : 1.4));

    if (
      power.kind === 'repulsor_blast' ||
      power.kind === 'unibeam_barrage' ||
      power.kind === 'heat_slam'
    ) {
      this.activeBeamVfx = {
        fromX: this.playerX + fwdX * 0.6,
        fromY: this.playerY + 1.45,
        fromZ: this.playerZ + fwdZ * 0.6,
        toX: impactX,
        toY: impactY,
        toZ: impactZ,
        color:
          power.kind === 'heat_slam'
            ? 0xfef08a
            : power.kind === 'unibeam_barrage'
              ? 0x67e8f9
              : 0x38bdf8,
        timer: 0.42,
        maxTime: 0.42,
      };
      this.audio.playRepulsorBlast();
    } else if (power.kind === 'seismic_slam') {
      this.audio.playSeismicSlam();
    } else {
      this.audio.playBatSmash();
    }

    this.activeShockwaveVfx = {
      x: impactX,
      y: Math.max(impactGroundY + 0.25, this.playerY + 0.15),
      z: impactZ,
      maxRadius: power.impactRadius,
      timer: 0.6,
      maxTime: 0.6,
      color:
        power.kind === 'seismic_slam' || power.kind === 'heat_slam'
          ? 0xfbbf24
          : power.kind === 'bat_smash'
            ? 0xe2e8f0
            : 0x38bdf8,
    };

    this.showNotice(`${spec.name} unleashed ${power.label}!`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public triggerHeroSecondaryPower(): void {
    if (!this.heroState.activeHeroId || this.activeVehicle !== 'none') return;
    this.audio.unlock();
    const spec = getHeroById(this.heroState.activeHeroId);
    const sec = spec.secondaryPower;
    this.heroState.secondaryTimer = sec.durationSec;

    this.heroState.energyShieldActive =
      sec.kind === 'energy_shield' || sec.kind === 'heavy_defense' || sec.kind === 'solar_surge';
    this.heroState.detectiveVisionActive = sec.kind === 'detective_scan';
    this.heroState.spiderSenseActive = sec.kind === 'spider_sense';

    if (sec.kind === 'dodge_roll') {
      const fwdX = Math.sin(this.playerHeading);
      const fwdZ = Math.cos(this.playerHeading);
      this.playerVx = fwdX * 14;
      this.playerVz = fwdZ * 14;
      this.audio.playJump(1.15);
    } else {
      this.audio.playIcelandTransform(true);
    }
    this.showNotice(`${spec.name}: ${sec.label} Activated (${sec.durationSec.toFixed(0)}s)`);
    this.emitHudSnapshot();
  }

  public spawnAndDriveBatmobile(inHomeVault = false): void {
    this.audio.unlock();
    if (this.inUndergroundCave) {
      this.exitUndergroundCave();
    }
    if (inHomeVault && !this.homeVaultState.inVault) {
      this.enterHomeSecretVault();
    }
    if (this.homeVaultState.inVault) {
      this.batmobileState = {
        ...createInitialBatmobileState(),
        inVault: true,
      };
    } else {
      const aheadX = this.playerX + Math.sin(this.playerHeading) * 5.0;
      const aheadZ = this.playerZ + Math.cos(this.playerHeading) * 5.0;
      this.batmobileState = {
        ...this.batmobileState,
        x: aheadX,
        y: walkableHeightAt(aheadX, aheadZ),
        z: aheadZ,
        heading: this.playerHeading,
        speed: 0,
        speedKmh: 0,
        inVault: false,
      };
    }
    this.batmobileWorld.group.visible = true;
    this.boardBatmobile();
  }

  private boardBatmobile(): void {
    this.activeVehicle = 'batmobile';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.playerX = this.batmobileState.x;
    this.playerY = this.batmobileState.y + 0.85;
    this.playerZ = this.batmobileState.z;
    this.playerHeading = this.batmobileState.heading;
    this.camYaw = this.batmobileState.heading + Math.PI;
    this.camPitch = 0.22;
    this.container.dataset.batmobileActive = 'true';
    this.batmobileWorld.group.visible = true;
    this.batmobileWorld.update(this.batmobileState, this.elapsed, 0.85);
    const snapDist = 9.2;
    const snapLookX = this.batmobileState.x + Math.sin(this.batmobileState.heading) * 3.0;
    const snapLookY = this.batmobileState.y + 1.35;
    const snapLookZ = this.batmobileState.z + Math.cos(this.batmobileState.heading) * 3.0;
    _camCurrentLook.set(snapLookX, snapLookY, snapLookZ);
    const desiredCamY = this.batmobileState.y + 1.25 + Math.sin(this.camPitch) * snapDist + 1.9;
    this.camera.position.set(
      this.batmobileState.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * snapDist,
      this.batmobileState.inVault ? Math.min(VAULT_CEILING_Y - 1.0, desiredCamY) : desiredCamY,
      this.batmobileState.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * snapDist
    );
    this.camera.lookAt(_camCurrentLook);
    this.audio.playRepulsorBlast();
    this.showNotice(
      this.batmobileState.inVault
        ? 'Driving Armoured Batmobile in Secret Garage! Drive East Tunnel to exit outdoors · [O] Canopy · [E] Exit'
        : 'Driving Armoured Batmobile! WASD to drive · Shift Jet Afterburner · O Canopy · V Camera · E Exit'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitBatmobile(): void {
    if (this.activeVehicle !== 'batmobile') return;
    const exit = getBatmobileExitPosition(this.batmobileState);
    this.activeVehicle = 'none';
    this.batmobileState = {
      ...this.batmobileState,
      speed: 0,
      speedKmh: 0,
      boostActive: false,
      canopyOpen: true,
    };
    if (this.batmobileState.inVault) {
      const clamped = clampVaultPosition(exit.x, exit.z, 1.4);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;
      this.playerY = VAULT_FLOOR_Y;
    } else {
      this.playerX = exit.x;
      this.playerZ = exit.z;
      this.playerY = walkableHeightAt(exit.x, exit.z);
    }
    this.container.dataset.batmobileActive = 'false';
    this.audio.playDoorChime();
    this.showNotice('Exited Armoured Batmobile · Press E nearby to re-enter anytime');
    this.snapThirdPersonCamera();
    this.emitHudSnapshot();
  }

  public toggleBatmobileCanopy(): void {
    this.batmobileState = {
      ...this.batmobileState,
      canopyOpen: !this.batmobileState.canopyOpen,
    };
    this.audio.playDoorChime();
    this.showNotice(
      this.batmobileState.canopyOpen ? 'Batmobile Sliding Canopy Opened' : 'Batmobile Canopy Sealed'
    );
    this.emitHudSnapshot();
  }

  public toggleBatmobileLights(): void {
    this.batmobileState = {
      ...this.batmobileState,
      headlightsOn: !this.batmobileState.headlightsOn,
    };
    this.emitHudSnapshot();
  }

  private boardAetheriaV01(): void {
    this.activeVehicle = 'aetheria_v01';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.heroState.isFlying = false;
    this.heroState.isGliding = false;
    this.heroState.isWebSwinging = false;
    this.webSwingState.active = false;
    this.aetheriaV01State.powerOn = true;
    this.aetheriaV01State.doorsOpen = false;
    this.playerX = this.aetheriaV01State.x;
    this.playerY = this.aetheriaV01State.y + 0.85;
    this.playerZ = this.aetheriaV01State.z;
    this.playerHeading = this.aetheriaV01State.heading;
    this.camYaw = this.aetheriaV01State.heading + Math.PI;
    this.camPitch = 0.2;
    this.aetheriaV01World.group.visible = true;
    this.aetheriaV01World.sync(this.aetheriaV01State, this.elapsed, 0.016, true);
    const snapDist = 8.4;
    _camCurrentLook.set(
      this.aetheriaV01State.x + Math.sin(this.aetheriaV01State.heading) * 2.8,
      this.aetheriaV01State.y + 1.2,
      this.aetheriaV01State.z + Math.cos(this.aetheriaV01State.heading) * 2.8
    );
    const desiredCamY = this.aetheriaV01State.y + 1.15 + Math.sin(this.camPitch) * snapDist + 1.5;
    this.camera.position.set(
      this.aetheriaV01State.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * snapDist,
      this.aetheriaV01State.inVault ? Math.min(VAULT_CEILING_Y - 1.0, desiredCamY) : desiredCamY,
      this.aetheriaV01State.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * snapDist
    );
    this.camera.lookAt(_camCurrentLook);
    this.audio.playRepulsorBlast();
    this.showNotice(
      'AETHERIA V-01 Sky Hypercar · WASD Drive/Fly · [F] VTOL Flight Mode · [O] Dihedral Doors · [V] Cockpit · [E] Exit'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitAetheriaV01(): void {
    if (this.activeVehicle !== 'aetheria_v01') return;
    const s = this.aetheriaV01State;
    const rightX = Math.cos(s.heading);
    const rightZ = -Math.sin(s.heading);
    const exitX = s.x - rightX * 2.8;
    const exitZ = s.z - rightZ * 2.8;
    this.activeVehicle = 'none';
    this.aetheriaBoostActive = false;
    s.speed = 0;
    s.speedKmh = 0;
    if (s.mode === 'flight' || s.mode === 'transforming_to_flight') {
      s.mode = 'transforming_to_ground';
    } else {
      s.doorsOpen = true;
    }
    if (this.inUndergroundRoad) {
      const clamped = clampToUndergroundRoad(exitX, exitZ, 1.45);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;
      this.playerY = UNDERGROUND_ROAD_FLOOR_Y;
    } else if (s.inVault) {
      const clamped = clampVaultPosition(exitX, exitZ, 1.4);
      this.playerX = clamped.x;
      this.playerZ = clamped.z;
      this.playerY = VAULT_FLOOR_Y;
    } else {
      this.playerX = exitX;
      this.playerZ = exitZ;
      this.playerY = walkableHeightWithFloor(exitX, exitZ, s.y);
    }
    this.audio.playDoorChime();
    this.showNotice('Exited AETHERIA V-01 Sky Hypercar · Press E nearby to re-enter anytime');
    this.snapThirdPersonCamera();
    this.emitHudSnapshot();
  }

  public toggleAetheriaFlightMode(): void {
    const res = toggleAetheriaFlightModeState(
      this.aetheriaV01State,
      this.aetheriaV01State.inVault
    );
    if (res.changed) {
      this.audio.playRepulsorBlast();
    } else {
      this.audio.playDoorChime();
    }
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public toggleAetheriaSubmarineMode(): void {
    if (this.aetheriaV01State.inVault) {
      this.audio.playDoorChime();
      this.showNotice('Exit the Underground Vault into open ocean or lake water to engage Submarine Dive!');
      return;
    }
    const res = toggleAetheriaSubmarineModeState(this.aetheriaV01State);
    if (res.changed) {
      this.audio.playRepulsorBlast();
    } else {
      this.audio.playDoorChime();
    }
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public toggleAetheriaDoors(): void {
    const res = toggleAetheriaDoorsState(this.aetheriaV01State);
    this.audio.playDoorChime();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public setAetheriaFinish(finish: AetheriaFinishId): void {
    if (!AETHERIA_FINISHES[finish]) return;
    const res = selectAetheriaFinishState(this.aetheriaV01State, finish);
    this.aetheriaV01World.sync(
      this.aetheriaV01State,
      this.elapsed,
      0.016,
      this.activeVehicle === 'aetheria_v01'
    );
    this.audio.playDoorChime();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public toggleAetheriaColorCycle(): void {
    const res = toggleAetheriaColorCycleState(this.aetheriaV01State);
    this.aetheriaV01World.sync(
      this.aetheriaV01State,
      this.elapsed,
      0.016,
      this.activeVehicle === 'aetheria_v01'
    );
    this.audio.playDoorChime();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public setAetheriaTopSpeed(topSpeedKmh: number): void {
    const res = setAetheriaTopSpeedState(this.aetheriaV01State, topSpeedKmh);
    this.aetheriaV01World.sync(
      this.aetheriaV01State,
      this.elapsed,
      0.016,
      this.activeVehicle === 'aetheria_v01'
    );
    this.audio.playDoorChime();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public adjustAetheriaTopSpeed(deltaKmh: number): void {
    const res = adjustAetheriaTopSpeedState(this.aetheriaV01State, deltaKmh);
    this.aetheriaV01World.sync(
      this.aetheriaV01State,
      this.elapsed,
      0.016,
      this.activeVehicle === 'aetheria_v01'
    );
    this.audio.playDoorChime();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public toggleAetheriaUnlimitedSpeed(): void {
    const res = toggleAetheriaUnlimitedSpeedState(this.aetheriaV01State);
    this.aetheriaV01World.sync(
      this.aetheriaV01State,
      this.elapsed,
      0.016,
      this.activeVehicle === 'aetheria_v01'
    );
    this.audio.playRepulsorBlast();
    this.showNotice(res.message);
    this.emitHudSnapshot();
  }

  public togglePersonalLantern(): void {
    this.playerLanternState = togglePlayerLantern(this.playerLanternState);
    this.container.dataset.lanternOn = String(this.playerLanternState.isOn);
    this.audio.playDoorChime();
    this.showNotice(
      this.playerLanternState.isOn
        ? 'Personal Lantern Lit — Warm brass lantern glowing [L]'
        : 'Personal Lantern Extinguished [L]'
    );
    const lanternGroundY = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y
      : this.inUndergroundCave
        ? getCaveFloorHeightAt(this.playerX, this.playerZ)
        : this.inUndergroundMetro
          ? getUndergroundMetroFloorY(this.playerX, this.playerZ)
          : walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
    const stowed =
      this.activeVehicle === 'train' ||
      this.activeVehicle === 'bus' ||
      this.activeVehicle === 'camper' ||
      this.activeVehicle === 'batmobile' ||
      this.activeVehicle === 'vault_car' ||
      this.activeVehicle === 'airliner' ||
      this.activeVehicle === 'sky_explorer' ||
      this.activeVehicle === 'safari_car';
    this.playerLanternRig.update({
      x: this.playerX,
      y: this.smoothVisualY,
      z: this.playerZ,
      heading: this.playerHeading,
      scale: this.icelandState.playerScale,
      groundY: lanternGroundY,
      state: this.playerLanternState,
      isOnBike: this.transportMode === 'bicycle' && this.activeVehicle === 'none',
      isHeroActive: this.heroState.activeHeroId !== null,
      visible: !stowed && !this.isSitting,
      elapsed: this.elapsed,
    });
    this.updateLocalLightBudget();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public cycleBatmobileCamera(): void {
    const order: BatmobileState['cameraMode'][] = ['chase', 'cinematic', 'cockpit'];
    const idx = (order.indexOf(this.batmobileState.cameraMode) + 1) % order.length;
    this.batmobileState = { ...this.batmobileState, cameraMode: order[idx] };
    this.showNotice(`Batmobile Camera: ${order[idx].toUpperCase()}`);
    this.emitHudSnapshot();
  }

  public repairBatmobileNow(): void {
    this.batmobileState = repairBatmobile(this.batmobileState);
    this.audio.playTicketIssued();
    this.showNotice('Batmobile Nano-Armour Repaired to 100%!');
    this.emitHudSnapshot();
  }

  public fireDinosaurAk47(): void {
    this.audio.unlock();
    const isCar = this.activeVehicle === 'safari_car';
    const shooterX = isCar ? this.dinosaurIslandState.safariCar.x : this.playerX;
    const shooterY = isCar
      ? walkableHeightAt(shooterX, this.dinosaurIslandState.safariCar.z) + 1.85
      : this.playerY + 1.35;
    const shooterZ = isCar ? this.dinosaurIslandState.safariCar.z : this.playerZ;

    const result = fireDinosaurIslandAk47(
      this.dinosaurIslandState,
      shooterX,
      shooterY,
      shooterZ
    );
    this.dinosaurIslandState = result.state;
    if (result.fired) {
      this.audio.playAk47Burst(isCar);
      if (result.killedDino) {
        this.audio.playDinoRoar();
        this.showNotice(
          `T-Rex #${this.dinosaurIslandState.kills} defeated! Press Next Endless Dino Wave [N]`
        );
      } else {
        this.showNotice(this.dinosaurIslandState.statusLine);
      }
      this.renderImmediate();
      this.emitHudSnapshot();
    }
  }

  public toggleSafariCar(): void {
    this.audio.unlock();
    if (this.activeVehicle === 'safari_car') {
      const car = this.dinosaurIslandState.safariCar;
      this.activeVehicle = 'none';
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: { ...car, speed: 0, speedKmh: 0 },
      };
      this.playerX = car.x - Math.cos(car.heading) * 2.1;
      this.playerZ = car.z + Math.sin(car.heading) * 2.1;
      this.playerY = this.homeVaultState.inVault
        ? vaultFloorYAt(this.playerX, this.playerZ)
        : walkableHeightAt(this.playerX, this.playerZ);
      this.playerHeading = car.heading;
      this.companionState.x = this.playerX - 1.2;
      this.companionState.z = this.playerZ + 0.6;
      this.companionState.y = this.homeVaultState.inVault
        ? vaultFloorYAt(this.companionState.x, this.companionState.z)
        : walkableHeightAt(this.companionState.x, this.companionState.z);
      this.companionState.activity = 'idle';
      this.audio.playDoorChime();
      this.showNotice('Stepped out of Safari Car · Press E or J to drive again');
      this.snapThirdPersonCamera();
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }

    const car = this.dinosaurIslandState.safariCar;
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'safari_car';
    this.activeBoatId = null;
    this.transportMode = 'walk';
    this.playerX = car.x;
    this.playerZ = car.z;
    const baseCarY = this.homeVaultState.inVault
      ? vaultFloorYAt(car.x, car.z)
      : walkableHeightAt(car.x, car.z);
    this.playerY = baseCarY + 0.8;
    this.playerHeading = car.heading;
    this.camYaw = car.heading + Math.PI;
    this.camPitch = 0.24;
    const cy = baseCarY + 1.5;
    const dist = 7.6;
    const rawCamY = Math.max(cy + 0.8, cy + Math.sin(this.camPitch) * dist + 1.2);
    this.camera.position.set(
      car.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
      this.homeVaultState.inVault ? Math.min(VAULT_CEILING_Y - 1.0, rawCamY) : rawCamY,
      car.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
    );
    _camCurrentLook.set(car.x, cy, car.z);
    this.camera.lookAt(_camCurrentLook);
    this.audio.playDoorChime();
    this.showNotice('Driving Safari 4x4 Car · WASD / Joystick · Fire AK-47 [K/F] · Exit [E/J]');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public spawnNextDinosaurWave(): void {
    this.audio.unlock();
    const refX =
      this.activeVehicle === 'safari_car'
        ? this.dinosaurIslandState.safariCar.x
        : this.playerX;
    const refZ =
      this.activeVehicle === 'safari_car'
        ? this.dinosaurIslandState.safariCar.z
        : this.playerZ;
    this.dinosaurIslandState = spawnNextDinoWave(this.dinosaurIslandState, refX, refZ);
    this.dinoSanctuaryState = triggerProceduralAnimalWave(this.dinoSanctuaryState, refX, refZ);
    this.audio.playDinoRoar();
    this.showNotice(
      this.dinoSanctuaryState.lastMessage ?? this.dinosaurIslandState.statusLine
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleDinosaurRoofDoor(forceClosed?: boolean): void {
    this.audio.unlock();
    this.dinosaurIslandState = toggleJurassicRoofDoor(this.dinosaurIslandState, forceClosed);
    this.audio.playDoorChime();
    this.showNotice(this.dinosaurIslandState.statusLine);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  private getDinoSanctuaryRefPos(): { x: number; z: number; heading: number } {
    if (this.activeVehicle === 'safari_car') {
      return {
        x: this.dinosaurIslandState.safariCar.x,
        z: this.dinosaurIslandState.safariCar.z,
        heading: this.dinosaurIslandState.safariCar.heading,
      };
    }
    return { x: this.playerX, z: this.playerZ, heading: this.playerHeading };
  }

  public spawnDinoSanctuarySpecies(speciesId: string): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = spawnSanctuaryCreature(
      this.dinoSanctuaryState,
      speciesId,
      ref.x + Math.sin(ref.heading) * 6,
      ref.z + Math.cos(ref.heading) * 6
    );
    this.audio.playDoorChime();
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public dropDinoSanctuaryFood(kind: 'leaves' | 'meat'): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = dropSanctuaryFood(
      this.dinoSanctuaryState,
      kind,
      ref.x + Math.sin(ref.heading) * 5.5,
      ref.z + Math.cos(ref.heading) * 5.5
    );
    this.audio.playFootstep('grass');
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public petDinoSanctuaryCreature(creatureId?: string): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = petSanctuaryCreature(
      this.dinoSanctuaryState,
      ref.x,
      ref.z,
      creatureId
    );
    this.audio.playDoorChime();
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public feedDinoSanctuaryCreature(creatureId?: string): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = feedSelectedSanctuaryCreature(
      this.dinoSanctuaryState,
      ref.x,
      ref.z,
      creatureId
    );
    this.audio.playFootstep('grass');
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public inspectNearestDinoSanctuaryCreature(): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = inspectNearestSanctuaryCreature(
      this.dinoSanctuaryState,
      ref.x,
      ref.z
    );
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public selectDinoSanctuaryCreature(creatureId: string | null): void {
    this.dinoSanctuaryState = selectSanctuaryCreature(this.dinoSanctuaryState, creatureId);
    this.emitHudSnapshot();
  }

  public resetDinoSanctuaryWorld(): void {
    this.audio.unlock();
    this.dinoSanctuaryState = resetDinoSanctuary();
    this.audio.playDoorChime();
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public triggerDinoSanctuaryWave(): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = triggerProceduralAnimalWave(
      this.dinoSanctuaryState,
      ref.x,
      ref.z
    );
    this.audio.playDinoRoar();
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setDinoSanctuaryWavesEnabled(enabled: boolean): void {
    this.audio.unlock();
    this.dinoSanctuaryState = setProceduralWavesEnabled(this.dinoSanctuaryState, enabled);
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.emitHudSnapshot();
  }

  public refreshAnimalPopulation(): void {
    this.audio.unlock();
    const ref = this.getDinoSanctuaryRefPos();
    this.dinoSanctuaryState = refreshSanctuaryPopulation(
      this.dinoSanctuaryState,
      ref.x,
      ref.z
    );
    this.wildlifeActors = createInitialWildlifeEcosystem();
    this.audio.playStationChime();
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public toggleDinosaurGate(gateIndex?: 0 | 1 | 2 | 3): void {
    this.audio.unlock();
    this.dinosaurIslandState = toggleJurassicGate(this.dinosaurIslandState, gateIndex);
    this.audio.playStationChime();
    this.showNotice(this.dinosaurIslandState.statusLine);
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public goToNorthWaterBridge(): void {
    this.audio.unlock();
    const wx = DINOSAUR_NORTH_ARRIVAL_SPAWN.x;
    const wz = DINOSAUR_NORTH_ARRIVAL_SPAWN.z;
    const wy = walkableHeightWithFloor(wx, wz, 2.2);
    if (this.activeVehicle === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        onIsland: true,
        safariCar: {
          ...this.dinosaurIslandState.safariCar,
          x: wx,
          z: wz,
          heading: DINOSAUR_NORTH_ARRIVAL_SPAWN.heading,
          speed: 0,
          speedKmh: 0,
        },
      };
    } else {
      this.playerX = wx;
      this.playerZ = wz;
      this.playerY = wy;
      this.playerHeading = DINOSAUR_NORTH_ARRIVAL_SPAWN.heading;
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        onIsland: true,
      };
    }
    this.audio.playStationChime();
    this.showNotice('Arrived at North Grand Water Bridge — drive or walk right through the auto-opening North Gate!');
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public boardDinoIslandTour(vehicleId: DinoTourVehicleId): void {
    this.audio.unlock();
    this.dinoIslandTourState = boardDinoTourVehicle(this.dinoIslandTourState, vehicleId);
    const rv = this.dinoIslandTourState.vehicles[vehicleId];
    this.activeVehicle = 'dino_tour';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.inUndergroundCave = false;
    this.inUndergroundMetro = false;
    this.inUndergroundRoad = false;
    this.homeVaultState = { ...this.homeVaultState, inVault: false };
    this.playerX = rv.x;
    this.playerZ = rv.z;
    this.playerY = Math.max(WATER_LEVEL + 0.5, walkableHeightAt(rv.x, rv.z)) + 1.4;
    this.playerHeading = rv.heading;
    this.dinosaurIslandState = { ...this.dinosaurIslandState, onIsland: true };
    this.camYaw = rv.heading + Math.PI;
    this.camPitch = 0.22;
    this.camDistance = vehicleId === 'tour_train' ? 14.5 : vehicleId === 'tour_bus' ? 12.0 : 9.2;
    this.dinosaurIslandWorld.group.visible = true;
    this.dinosaurIslandWorld.setSafariCarOnlyVisible(false);
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState,
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this.dinoIslandTourState
    );
    this.audio.playStationChime();
    this.showNotice(
      `Boarded ${rv.label} · Stop ${this.dinoIslandTourState.activeStopOrder}/10: ${this.dinoIslandTourState.activeStopName}`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public startRidingExploringDinoIsland(): void {
    this.audio.unlock();
    this.dinoIslandTourState = startRidingExploringDinoIslandState(this.dinoIslandTourState);
    const rv = this.dinoIslandTourState.vehicles.tour_train;
    this.activeVehicle = 'dino_tour';
    this.activeBoatId = null;
    this.isSitting = false;
    this.isSwimming = false;
    this.inUndergroundCave = false;
    this.inUndergroundMetro = false;
    this.inUndergroundRoad = false;
    this.homeVaultState = { ...this.homeVaultState, inVault: false };
    this.playerX = rv.x;
    this.playerZ = rv.z;
    this.playerY = Math.max(WATER_LEVEL + 0.5, walkableHeightAt(rv.x, rv.z)) + 1.4;
    this.playerHeading = rv.heading;
    this.dinosaurIslandState = { ...this.dinosaurIslandState, onIsland: true };
    this.camYaw = rv.heading + Math.PI;
    this.camPitch = 0.2;
    this.camDistance = 14.5;
    this.dinosaurIslandWorld.group.visible = true;
    this.dinosaurIslandWorld.setSafariCarOnlyVisible(false);
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState,
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this.dinoIslandTourState
    );
    this.audio.playStationChime();
    this.showNotice(
      `Riding & Exploring Dinosaur Island (Slow Scenic Mode) · Stop ${this.dinoIslandTourState.activeStopOrder}/10: ${this.dinoIslandTourState.activeStopName}`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public exitDinoIslandTour(): void {
    const ridingId = this.dinoIslandTourState.ridingVehicleId;
    if (this.activeVehicle === 'dino_tour') {
      this.activeVehicle = 'none';
    }
    this.dinoIslandTourState = exitDinoTourVehicle(this.dinoIslandTourState);
    if (ridingId) {
      const rv = this.dinoIslandTourState.vehicles[ridingId];
      // Step safely off to the right side of the tour vehicle
      const sideX = rv.x + Math.cos(rv.heading) * 3.4;
      const sideZ = rv.z - Math.sin(rv.heading) * 3.4;
      this.playerX = sideX;
      this.playerZ = sideZ;
      this.playerY = Math.max(WATER_LEVEL + 0.2, walkableHeightAt(sideX, sideZ));
      this.showNotice(`Disembarked ${rv.label} — free to explore on foot!`);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public rebalanceDinoWildlifeSpacing(): void {
    this.audio.unlock();
    this.dinoSanctuaryState = rebalanceSanctuaryWildlifeSpacing(this.dinoSanctuaryState, {
      minDistanceM: 25.0,
      iterations: 22,
    });
    if (this.dinoSanctuaryState.lastMessage) {
      this.showNotice(this.dinoSanctuaryState.lastMessage);
    }
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState,
      this.camera.position.x,
      this.camera.position.y,
      this.camera.position.z,
      this.dinoIslandTourState
    );
    this.audio.playDoorChime();
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public visitDinoSanctuarySpecies(speciesId: string): void {
    this.audio.unlock();
    const spec = DINO_SANCTUARY_SPECIES_MAP.get(speciesId);
    if (!spec) return;
    let target = findSanctuaryCreatureBySpecies(this.dinoSanctuaryState, speciesId);
    if (!target) {
      const ref = this.getDinoSanctuaryRefPos();
      this.dinoSanctuaryState = spawnSanctuaryCreature(
        this.dinoSanctuaryState,
        speciesId,
        ref.x + Math.sin(ref.heading) * 8,
        ref.z + Math.cos(ref.heading) * 8
      );
      target = findSanctuaryCreatureBySpecies(this.dinoSanctuaryState, speciesId);
    }
    if (!target) return;

    this.dinoSanctuaryState = selectSanctuaryCreature(this.dinoSanctuaryState, target.id);

    // Move explorer right to a clear scenic viewing spot facing this animal on Dinosaur Island!
    let viewX = target.x;
    let viewZ = target.z;
    if (target.domain === 'ocean') {
      const ix = DINOSAUR_ISLAND_CENTER.x;
      const iz = DINOSAUR_ISLAND_CENTER.z;
      const inLake = Math.hypot(target.x - (ix + 34), target.z - (iz - 20)) < 55;
      if (inLake) {
        // Stand right on the dry western Crystal Lake shore overlooking the swimming animal
        viewX = ix - 10;
        viewZ = iz - 20;
      } else {
        // Stand right on the South Marina Pier / Promenade overlooking the South Cove!
        viewX = ix - 18;
        viewZ = iz + 236;
      }
    } else if (target.domain === 'land') {
      const dx = DINOSAUR_ISLAND_CENTER.x - target.x;
      const dz = DINOSAUR_ISLAND_CENTER.z - target.z;
      const len = Math.max(1, Math.hypot(dx, dz));
      const offset = spec.category === 'dino' ? 12.5 : 9.0;
      viewX = target.x + (dx / len) * offset;
      viewZ = target.z + (dz / len) * offset;
    } else {
      // Sky flyer: stand on dry ground slightly south so player looks straight up at it
      viewX = target.x;
      viewZ = Math.min(DINOSAUR_ISLAND_CENTER.z + 220, target.z + 18);
    }

    const facing = Math.atan2(target.x - viewX, target.z - viewZ);
    if (this.activeVehicle === 'safari_car') {
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: {
          ...this.dinosaurIslandState.safariCar,
          x: viewX,
          z: viewZ,
          heading: facing,
          speed: 0,
          speedKmh: 0,
          inVault: false,
        },
      };
      this.playerX = viewX;
      this.playerZ = viewZ;
      this.playerY = walkableHeightAt(viewX, viewZ) + 0.65;
      this.playerHeading = facing;
    } else {
      if (this.activeVehicle !== 'none') {
        this.activeVehicle = 'none';
        this.activeBoatId = null;
      }
      this.isSitting = false;
      this.isSwimming = false;
      this.playerX = viewX;
      this.playerZ = viewZ;
      this.playerY = walkableHeightAt(viewX, viewZ);
      this.playerHeading = facing;
    }
    this.camYaw = facing + Math.PI;
    this.camPitch = target.domain === 'sky' ? 0.34 : 0.1;
    this.camDistance = 9.5;
    this.dinosaurIslandWorld.group.visible = true;
    this.dinosaurIslandWorld.setSafariCarOnlyVisible(false);
    this.dinosaurIslandWorld.update(
      this.dinosaurIslandState,
      this.elapsed,
      0.016,
      0.5,
      this.dinoSanctuaryState
    );
    this.audio.playDoorChime();
    this.showNotice(`Visiting ${target.name} the ${spec.speciesName} (${target.mood})`);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public enterIcelandFromGateway(): void {
    this.audio.unlock();
    if (this.activeVehicle === 'train') {
      this.activeVehicle = 'none';
      this.trainState = { ...this.trainState, routePlan: null, dwellHold: false };
    }
    this.transportMode = 'walk';
    this.teleportTo(
      ICELAND_ARRIVAL_POS.x,
      ICELAND_ARRIVAL_POS.z,
      'Panimalai Iceland · Giant Region'
    );
    // Smoothly grow into colossal Giant Form right on arrival!
    this.icelandState = {
      ...this.icelandState,
      inIceland: true,
      targetScale: ICELAND_GIANT_SCALE,
    };
    this.audio.playIcelandTransform(true);
    this.showNotice(
      `Entered Panimalai Iceland! Growing into Giant Form (${GIANT_PLAYER_HEIGHT_M.toFixed(1)}m) beside Giant Igloo Man (${GIANT_IGLOO_MAN_HEIGHT_M.toFixed(1)}m)`
    );
    this.emitHudSnapshot();
  }

  public returnToIcelandExpressHalt(): void {
    this.audio.unlock();
    const halt = STATIONS.find((s) => s.id === 'iceland_gateway');
    const tx = halt ? halt.platformX : -50.8;
    const tz = halt ? halt.platformZ : -24.0;
    this.teleportTo(tx, tz, 'Iceland Express Halt · ஐஸ்லாந்து நுழைவு');
    if (this.icelandState.stayGiantThroughout) {
      this.showNotice(
        `Returned to Iceland Express Halt — Staying Giant (${GIANT_PLAYER_HEIGHT_M.toFixed(1)}m)`
      );
    } else {
      this.audio.playIcelandTransform(false);
      this.showNotice('Returned to Iceland Express Halt — Restoring normal human scale (1.68m)');
    }
    this.emitHudSnapshot();
  }

  public showNotice(text: string): void {
    this.recentNotice = text;
    this.noticeTimer = 4.2;
    this.emitHudSnapshot();
  }

  public resetJourney(): void {
    this.playerX = 0.6;
    this.playerZ = 13.3;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerHeading = Math.PI * 0.88;
    this.playerVx = 0;
    this.playerVz = 0;
    this.isSitting = false;
    this.isSwimming = false;
    this.jumpState = createInitialJumpState();
    this.sittingSpot = null;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.transportMode = 'walk';
    this.timeHours = 17.72;
    this.weather = 'clear';
    this.extremeWeatherState = createInitialExtremeWeatherState();
    this.season = 'spring';
    this.applySeasonFoliage();
    const resetFlockStats = this.birdFlockingWorld.reset(this.playerX, this.playerZ, this.season);
    this.lastFlockCountAttr = resetFlockStats.activeFlocks;
    this.lastFlockBirdsAttr = resetFlockStats.activeBirds;
    this.container.dataset.flockCount = String(resetFlockStats.activeFlocks);
    this.container.dataset.flockBirds = String(resetFlockStats.activeBirds);
    this.trainState = createInitialTrainState();
    this.prevPassedStationIndex = null;
    this.activeTicket = null;
    this.busState = createInitialBusState();
    this.boats = createInitialBoats();
    this.camperState = createInitialCamperState();
    this.campingState = { tentPitched: true, fireLit: true, mealsCooked: 0, nightsCamped: 0 };
    this.homeState = { outfit: 'navy_jacket', decorStyle: 'warm_wood', fairyLightsOn: true, mealsPrepared: 0 };
    this.playerRig.setOutfit(this.homeState.outfit);
    this.companionState = createInitialCompanionState(this.playerX, this.playerY, this.playerZ);
    this.companionMemory = createInitialCompanionMemory();
    this.icelandState = createIcelandState(this.playerX, this.playerZ, false, 'auto');
    this.prevInIceland = this.icelandState.inIceland;
    this.discoveredSpots = new Set(['spot_sakuragawa']);
    this.camYaw = 0.55;
    this.camPitch = 0.14;
    this.camDistance = 4.6;
    this.snapThirdPersonCamera();
    this.emitHudSnapshot();
  }

  public loadFromSave(save: SaveData): void {
    this.playerX = save.playerX;
    this.playerZ = save.playerZ;
    this.playerY = walkableHeightAt(this.playerX, this.playerZ);
    this.playerHeading = save.playerHeading;
    this.timeHours = normalizeHours(save.timeHours);
    this.weather = save.weather;
    this.season = save.season || 'spring';
    this.applySeasonFoliage();
    this.transportMode = save.transportMode || 'walk';
    this.isSitting = false;
    this.isSwimming = false;
    this.sittingSpot = null;
    this.activeVehicle = 'none';
    this.activeBoatId = null;
    this.activeTicket = null;
    this.discoveredSpots = new Set(save.discoveredSpotIds || ['spot_sakuragawa']);
    if (save.camping) this.campingState = { ...save.camping };
    if (save.home) {
      this.homeState = { ...save.home };
      this.playerRig.setOutfit(this.homeState.outfit);
    }
    if (save.companionMemory) this.companionMemory = { ...save.companionMemory };
    const savedSizeMode: SizeMode =
      save.sizeMode ?? (save.stayGiantThroughout ? 'giant' : 'auto');
    this.icelandState = createIcelandState(
      this.playerX,
      this.playerZ,
      Boolean(save.greetedIglooMan),
      savedSizeMode
    );
    this.prevInIceland = this.icelandState.inIceland;
    if (this.icelandState.isGiant) {
      this.transportMode = 'walk';
    }
    this.companionState = createInitialCompanionState(this.playerX, this.playerY, this.playerZ);
    this.snapThirdPersonCamera();
    this.emitHudSnapshot();
  }

  public exportSaveData(): SaveData {
    return {
      version: 3,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      timeHours: this.timeHours,
      weather: this.weather,
      season: this.season,
      transportMode: this.transportMode,
      discoveredSpotIds: Array.from(this.discoveredSpots),
      camping: { ...this.campingState },
      home: { ...this.homeState },
      companionMemory: { ...this.companionMemory },
      activeTicket: null,
      greetedIglooMan: this.icelandState.greetedIglooMan,
      stayGiantThroughout: this.icelandState.stayGiantThroughout,
      sizeMode: this.icelandState.sizeMode,
      savedAt: Date.now(),
    };
  }

  public teleportTo(x: number, z: number, label?: string): void {
    if (this.inUndergroundCave) {
      this.inUndergroundCave = false;
      this.setSurfaceGroupsVisible(true);
      this.frozenKingdom.caveGroup.visible = false;
      this.scene.background = this.sceneBgColor;
    }
    if (this.inUndergroundMetro) {
      this.inUndergroundMetro = false;
      this.airportMetroWorld.undergroundGroup.visible = false;
      this.setSurfaceGroupsVisible(true);
      this.scene.background = this.sceneBgColor;
    }
    if (this.homeVaultState.inVault) {
      this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
      this.homeVaultWorld.chamberGroup.visible = false;
      this.setSurfaceGroupsVisible(true);
      this.scene.background = this.sceneBgColor;
      this.container.dataset.inHomeVault = 'false';
      this.container.dataset.activeVaultCar = 'none';
    }
    this.parachuteState = createInitialParachuteState();
    this.isSitting = false;
    this.sittingSpot = null;
    this.activeVehicle = 'none';
    this.submarineDiveHold = 0;
    this.container.dataset.submarineActive = 'false';
    if (this.skyTaxi.playerOnboard) {
      this.skyTaxi = { ...this.skyTaxi, playerOnboard: false, phase: 'patrol_cruising' };
    }
    this.trainDriverMode = false;
    this.busDriverMode = false;
    this.activeBoatId = null;
    this.playerX = x;
    this.playerZ = z;
    const isSkyBridgeTeleport =
      isInsideAdventureBridgeFootprint(x, z) &&
      (Math.hypot(x - ADVENTURE_BRIDGE_SUMMIT_SPAWN.x, z - ADVENTURE_BRIDGE_SUMMIT_SPAWN.z) < 16 ||
        Boolean(label && label.toLowerCase().includes('bridge')));
    const isVoxelSkyTeleport =
      Math.hypot(x - VOXEL_ISLES_SPAWN.x, z - VOXEL_ISLES_SPAWN.z) < 28 ||
      Boolean(label && (label.toLowerCase().includes('voxel') || label.toLowerCase().includes('vaanam')));
    const bridgeDeckY = isSkyBridgeTeleport ? getAdventureBridgeFloorHeight(x, z, 42) : null;
    this.playerY = isVoxelSkyTeleport
      ? VOXEL_MAIN_Y
      : bridgeDeckY !== null
      ? bridgeDeckY
      : walkableHeightAt(x, z);
    this.smoothVisualY = this.playerY;
    this.isSwimming = false;
    this.playerVx = 0;
    this.playerVz = 0;
    this.playerRig.setPose({
      x: this.playerX,
      y: this.playerY,
      z: this.playerZ,
      heading: this.playerHeading,
      speed: 0,
      turnRate: 0,
      transportMode: this.transportMode,
      isSitting: false,
      visible: !this.heroState.activeHeroId,
      lanternStrength: 0,
      scale: this.icelandState.playerScale,
      elapsed: this.elapsed,
      dt: 0,
    });
    const tpFlockStats = this.birdFlockingWorld.onFocusTeleport(
      this.playerX,
      this.playerZ,
      this.timeHours,
      this.weather,
      this.season
    );
    this.lastFlockCountAttr = tpFlockStats.activeFlocks;
    this.lastFlockBirdsAttr = tpFlockStats.activeBirds;
    this.container.dataset.flockCount = String(tpFlockStats.activeFlocks);
    this.container.dataset.flockBirds = String(tpFlockStats.activeBirds);

    // Pick a clean scenic framing angle per region
    if (isInsideExhibitionIsland(x, z) || Math.hypot(x - EXHIBITION_ISLAND_CENTER.x, z - EXHIBITION_ISLAND_CENTER.z) < 62) {
      // Ocean Universal Transportation Exhibition Complex: look South-East directly at the Wayfort glass curtain-wall facade, rooftop sign & connected Aviation Hangar!
      this.camYaw = -2.58;
      this.playerHeading = 0.56;
      this.camDistance = 10.5;
      this.transportMode = 'walk';
    } else if (isOnDinosaurIsland(x, z)) {
      // Enormous Jurassic Park · SSJ Dinosaur Island: frame full 16m JURASSIC PARK sign, 4 roaring torches, colossal swinging doors & 75-species sanctuary!
      this.camYaw = 0.02;
      this.camPitch = 0.04;
      this.playerHeading = Math.PI;
      this.camDistance = 10.6;
      this.dinosaurIslandState = { ...this.dinosaurIslandState, onIsland: true };
      this.dinosaurIslandWorld.group.visible = true;
      this.dinosaurIslandWorld.setSafariCarOnlyVisible(false);
      this.dinosaurIslandWorld.update(
        this.dinosaurIslandState,
        this.elapsed,
        0.016,
        0.5,
        this.dinoSanctuaryState
      );
    } else if (Math.hypot(x - VEHICLE_GARAGE_CENTER.x, z - VEHICLE_GARAGE_CENTER.z) < 22) {
      // Dreamline Vehicle Spawning Garage: look North into the 3 open bays, marquee sign & illuminated spawn turntable pad!
      this.camYaw = 0.02;
      this.camPitch = 0.1;
      this.playerHeading = Math.PI;
      this.camDistance = 9.4;
    } else if (isInsideGrandPrixIsland(x, z, 8)) {
      // Vega Grand Prix & Stunt Circuit Island: frame Start/Finish Gantry, Grandstand & FIA circuit!
      this.camYaw = -Math.PI * 0.5 + 0.14;
      this.camPitch = 0.16;
      this.playerHeading = Math.PI * 0.5;
      this.camDistance = 10.4;
      this.grandPrixIslandWorld.group.visible = true;
      this.grandPrixIslandWorld.update(this.elapsed, this.grandPrixRaceState, this.grandPrixAiRacers);
    } else if (isVoxelSkyTeleport) {
      // Vaanam Voxel Sky Isles: frame floating sky sanctuary, pagoda, jump pads & golden sky rings!
      this.camYaw = 0.22;
      this.camPitch = 0.18;
      this.playerHeading = Math.PI;
      this.camDistance = 10.8;
      this.voxelSkyIslesWorld.group.visible = true;
      this.voxelSkyIslesWorld.update(this.elapsed, this.voxelCollectedRings);
    } else if (isInsideAirport(x, z)) {
      // Dreamline International Airport: frame all 3 illuminated Airport Aircraft Stands (Orange Heli, VTOL, Sky Explorer) cleanly!
      this.camYaw = 0.04;
      this.camPitch = 0.14;
      this.playerHeading = Math.PI;
      this.camDistance = 10.4;
    } else if (Math.hypot(x - AVS_SNOW_HOUSE_CENTER.x, z - AVS_SNOW_HOUSE_CENTER.z) < 32) {
      // AVS Snow Residence: frame the rotated front facade facing Frozen Mirror Lake & rooftop helipad cleanly!
      this.camYaw = AVS_SNOW_HOUSE_ROT_Y + 0.14;
      this.playerHeading = AVS_SNOW_HOUSE_ROT_Y + Math.PI;
      this.camDistance = 8.4;
      this.transportMode = 'walk';
    } else if (Math.hypot(x - MIDNIGHT_FRONTIER_PORTAL_POS.x, z - MIDNIGHT_FRONTIER_PORTAL_POS.z) < 38) {
      // In-World Midnight Frontier Valley: look across the glowing boundary beacons & Holloway Farmhouse
      this.camYaw = 0.18;
      this.playerHeading = Math.PI;
      this.camDistance = 7.2;
    } else if (Math.hypot(x - DESERT_PYRAMID_CENTER.x, z - DESERT_PYRAMID_CENTER.z) < 36) {
      // Thar Grand Pyramid Ruins: look North-Northwest through the Twin Obelisks into the Torch-Lit South Portal & 6-Tier Stepped Pyramid!
      this.camYaw = 0.24;
      this.playerHeading = Math.PI + 0.12;
      this.camDistance = 9.0;
      this.camPitch = 0.16;
      this.transportMode = 'walk';
    } else if (Math.hypot(x - DESERT_OASIS_CENTER.x, z - DESERT_OASIS_CENTER.z) < 42) {
      // Thar Golden Desert Oasis: frame the wooden jetty, Emerald Oasis Lagoon, Date Palms, Helipad & Grand Pyramid on the horizon!
      this.camYaw = 2.08;
      this.playerHeading = -1.06;
      this.camDistance = 7.4;
      this.camPitch = 0.16;
      this.transportMode = 'walk';
    } else if (Math.hypot(x - ENCHANTED_FOREST_CENTER.x, z - ENCHANTED_FOREST_CENTER.z) < 28) {
      // Mayavanam Enchanted Forest: frame Olga pastel pink camper van, waterfall lotus pond & wisteria canopy
      this.camYaw = 0.72;
      this.playerHeading = -2.38;
      this.camDistance = 5.8;
    } else if (x > 70 && z > 20) {
      // Kadalkarai Coast: look east-northeast toward turquoise ocean, harbour, lighthouse & offshore Dinosaur Island
      this.camYaw = -1.15;
      this.playerHeading = Math.PI * 0.45;
      this.camDistance = 5.4;
    } else if (x < -60 && z < -42) {
      // Panimalai Iceland: three-quarter framing so colossal Giant Player (23.5m) & Giant Igloo Man (18.0m) stand side-by-side!
      this.camYaw = -1.04;
      this.playerHeading = 2.57;
      this.camDistance = 5.6;
      this.transportMode = 'walk';
    } else if (Math.abs(x - HOME_CENTER.x) <= 6.2 && Math.abs(z - HOME_CENTER.z) <= 5.2) {
      // Inside En Illam Living Room: frame the floor-flush secret hatch & glowing secret button clearly
      this.camYaw = 0.08;
      this.camPitch = 0.24;
      this.playerHeading = Math.PI;
      this.camDistance = 2.75;
    } else if (Math.hypot(x - HOME_CENTER.x, z - (HOME_CENTER.z + 9.2)) < 12) {
      // En Illam Personal Home: stand on front garden path framing both floors, balcony, fairy lights & rooftop helipad
      this.camYaw = 0.14;
      this.playerHeading = Math.PI;
      this.camDistance = 7.4;
    } else if (z > 65 && x < 120) {
      // Pachai Vayal Waterfall: look south directly at cascading waterfall & splash pool
      this.camYaw = Math.PI;
      this.playerHeading = 0;
      this.camDistance = 5.6;
    } else if (x > 22 && z < 12) {
      // Neelam Lake & Camp: look east-northeast across campfire, pier & mirror lake
      this.camYaw = -1.05;
      this.playerHeading = Math.PI * 0.45;
      this.camDistance = 5.4;
    } else if (x < -30 && z < -25) {
      this.camYaw = -2.35;
      this.playerHeading = 0.78;
      this.camDistance = 5.0;
    } else {
      this.camYaw = 0.55;
      this.playerHeading = Math.PI * 0.88;
      this.camDistance = 4.8;
    }

    // Place Frosty cleanly beside the player's left shoulder (never blocking the camera)
    const sideAngle = this.playerHeading - Math.PI * 0.55;
    this.companionState.x = x + Math.sin(sideAngle) * 1.65;
    this.companionState.z = z + Math.cos(sideAngle) * 1.65;
    this.companionState.y = walkableHeightAt(this.companionState.x, this.companionState.z);
    this.companionState.heading = this.playerHeading;
    this.companionState.activity = 'idle';
    this.companionState.restingInIgloo = false;

    this.camPitch = 0.14;
    this.snapThirdPersonCamera();

    const region = getRegionAt(x, z);
    const regionLabel = REGION_LABELS[region];
    recordRegionVisit(this.companionMemory, region, `${regionLabel.name} (${regionLabel.tamil})`);

    if (region === 'snow') {
      // Frosty gets excited in Panimalai Snow Peaks and sculpts a cute tiny snow buddy!
      this.companionState = triggerFrostyEmote(this.companionState, 'snowball', 4.2);
      const sx = this.companionState.x + Math.sin(this.playerHeading) * 1.1;
      const sz = this.companionState.z + Math.cos(this.playerHeading) * 1.1;
      this.companionRig.spawnSnowSculpture(sx, walkableHeightAt(sx, sz), sz);
    } else if (region === 'sakura' || region === 'countryside') {
      this.companionState = triggerFrostyEmote(this.companionState, 'curious', 3.4);
    } else {
      this.companionState = triggerFrostyEmote(this.companionState, 'wave', 2.8);
    }

    if (label) {
      this.showNotice(`Arrived at ${label}`);
    }
    if (Math.hypot(x - HOME_CENTER.x, z - HOME_CENTER.z) < 16) {
      recordCompanionMilestone(this.companionMemory, 'home', 'Returned home together with Frosty to En Illam.');
      this.speakCompanion('home', true);
    } else {
      this.speakCompanion(region, true);
    }
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public capturePostcardDataUrl(): string {
    this.audio.playShutter();
    this.renderSceneFrame();
    const dataUrl = this.renderer.domElement.toDataURL('image/jpeg', 0.86);
    this.personalHome.updatePostcardDisplay(dataUrl);
    return dataUrl;
  }

  public triggerPrimaryInteract(): void {
    // 0. Exiting active Sky Explorer Air Taxi or Flagship Expedition Vehicles
    if (this.skyTaxi.playerOnboard) {
      this.disembarkSkyTaxi();
      return;
    }
    if (
      this.activeVehicle === 'safari_jeep' ||
      this.activeVehicle === 'vtol_aircraft' ||
      this.activeVehicle === 'jetski_sport' ||
      this.activeVehicle === 'jetski_perf' ||
      this.activeVehicle === 'dirt_bike_49cc' ||
      this.activeVehicle === 'hover_glider'
    ) {
      this.exitExpeditionVehicle();
      return;
    }

    // 1. Exiting active vehicles (Train, Bus, Boat)
    if (this.activeVehicle === 'train') {
      if (this.trainState.phase === 'stopped' || this.trainDriverMode) {
        const nearStation = findNearbyStationIndex(this.trainState.worldX, this.trainState.worldZ, 18);
        const exit =
          nearStation !== null
            ? getDisembarkPosition(this.trainState)
            : {
                x: this.trainState.worldX + Math.cos(this.trainState.heading) * 3.4,
                z: this.trainState.worldZ - Math.sin(this.trainState.heading) * 3.4,
                heading: this.trainState.heading,
              };
        this.activeVehicle = 'none';
        this.trainDriverMode = false;
        this.trainCruiseActive = false;
        this.trainDriverNotch = 0;
        this.trainManualDoors = false;
        this.trainState = { ...this.trainState, speed: 0, speedKmh: 0, dwellHold: false };
        if (this.trainState.routePlan?.status === 'completed') {
          this.trainState = { ...this.trainState, routePlan: null };
        }
        this.playerX = exit.x;
        this.playerZ = exit.z;
        this.playerY = walkableHeightAt(exit.x, exit.z);
        this.playerHeading = exit.heading;
        this.companionState.x = exit.x - 1.3;
        this.companionState.z = exit.z + 0.6;
        this.companionState.y = this.playerY;
        this.companionState.activity = 'idle';
        this.audio.playDoorChime();
        const station = STATIONS[this.trainState.currentStationIndex];
        this.showNotice(
          nearStation !== null
            ? `Stepped onto ${station?.name ?? 'the platform'}`
            : 'Stepped off the train safely'
        );
        this.emitHudSnapshot();
      } else {
        this.showNotice(
          this.trainDriverMode
            ? 'Brake to a stop [Space] before stepping out of the driver cab'
            : 'Wait for the next selected station stop to step off'
        );
      }
      return;
    }

    if (this.activeVehicle === 'bus') {
      if (this.busState.phase === 'stopped' || (this.busDriverMode && this.busState.speedKmh < 3)) {
        const useSideExit = this.busDriverMode || this.busDispatch.phase !== 'idle';
        const exit = useSideExit
          ? {
              x: this.busState.worldX + Math.cos(this.busState.heading) * 3.2,
              z: this.busState.worldZ - Math.sin(this.busState.heading) * 3.2,
              heading: this.busState.heading,
            }
          : getBusDisembarkPosition(this.busState);
        this.activeVehicle = 'none';
        this.busDriverMode = false;
        this.busManualDoors = false;
        this.playerX = exit.x;
        this.playerZ = exit.z;
        this.playerY = this.homeVaultState.inVault
          ? vaultFloorYAt(exit.x, exit.z)
          : walkableHeightAt(exit.x, exit.z);
        this.playerHeading = exit.heading;
        this.companionState.x = exit.x - 1.3;
        this.companionState.z = exit.z + 0.5;
        this.companionState.y = this.homeVaultState.inVault
          ? vaultFloorYAt(this.companionState.x, this.companionState.z)
          : this.playerY;
        this.companionState.activity = 'idle';
        const stop = BUS_STOPS[this.busState.currentStopIndex];
        this.showNotice(
          useSideExit
            ? 'Stepped off the Dreamline Bus'
            : `Stepped off at ${stop?.name ?? 'the bus stop'}`
        );
        this.emitHudSnapshot();
      } else {
        this.showNotice(
          this.busDriverMode
            ? 'Brake to a stop [Space] before stepping out of the bus'
            : 'Wait for the bus to stop before stepping off'
        );
      }
      return;
    }

    if (this.activeVehicle === 'boat' && this.activeBoatId) {
      const boat = this.boats.find((b) => b.id === this.activeBoatId);
      this.activeVehicle = 'none';
      this.activeBoatId = null;
      if (boat) {
        boat.speed = 0;
        const distToDock = Math.hypot(boat.x - boat.dockX, boat.z - boat.dockZ);
        const dockRadius = boat.id === 'sovereign_ship' ? 15.5 : 9.5;
        if (this.homeVaultState.inVault) {
          this.playerX = boat.x + Math.cos(boat.heading) * 2.4;
          this.playerZ = boat.z - Math.sin(boat.heading) * 2.4;
          this.isSwimming = false;
          this.playerY = vaultFloorYAt(this.playerX, this.playerZ);
          this.companionState.x = this.playerX - 1.3;
          this.companionState.z = this.playerZ + 0.8;
          this.companionState.y = vaultFloorYAt(this.companionState.x, this.companionState.z);
          this.companionState.activity = 'idle';
          this.audio.playDoorChime();
          this.showNotice(`Stepped out of ${boat.name} inside the Underground Mega-Chamber`);
        } else if (distToDock <= dockRadius) {
          // Near wooden dock: moor cleanly & step onto the dock
          this.playerX = boat.exitX;
          this.playerZ = boat.exitZ;
          this.playerY = walkableHeightAt(boat.exitX, boat.exitZ);
          this.isSwimming = false;
          boat.x = boat.dockX;
          boat.z = boat.dockZ;
          this.companionState.x = boat.exitX - 1.4;
          this.companionState.z = boat.exitZ + 0.7;
          this.companionState.y = this.playerY;
          this.companionState.activity = 'idle';
          this.audio.playBoatSplash();
          this.showNotice(`Moored ${boat.name} at the wooden dock`);
        } else {
          // Out on open water: hop gently into the water & swim right beside the boat!
          this.playerX = boat.x + Math.cos(boat.heading) * 2.2;
          this.playerZ = boat.z - Math.sin(boat.heading) * 2.2;
          this.isSwimming = isSwimmableWaterAt(this.playerX, this.playerZ);
          this.playerY = this.isSwimming
            ? WATER_LEVEL - 0.52 * this.icelandState.playerScale
            : walkableHeightAt(this.playerX, this.playerZ);
          this.companionState.x = this.playerX - 1.3;
          this.companionState.z = this.playerZ + 0.8;
          this.companionState.y = this.isSwimming ? WATER_LEVEL + 0.04 : this.playerY;
          this.companionState.activity = 'idle';
          this.audio.playBoatSplash();
          this.showNotice(`Splashed into the water beside ${boat.name} — Swim freely or press E to board again!`);
        }
      }
      this.snapThirdPersonCamera();
      this.emitHudSnapshot();
      return;
    }

    if (this.activeVehicle === 'camper') {
      const exit = getCamperExitPosition(this.camperState);
      this.activeVehicle = 'none';
      this.camperState = { ...this.camperState, speed: 0, speedKmh: 0, isBraking: false };
      this.playerX = exit.x;
      this.playerZ = exit.z;
      this.playerY = this.homeVaultState.inVault
        ? vaultFloorYAt(exit.x, exit.z)
        : walkableHeightAt(exit.x, exit.z);
      this.playerHeading = exit.heading;
      this.companionState.x = exit.x - 1.2;
      this.companionState.z = exit.z + 0.6;
      this.companionState.y = this.homeVaultState.inVault
        ? vaultFloorYAt(this.companionState.x, this.companionState.z)
        : walkableHeightAt(this.companionState.x, this.companionState.z);
      this.companionState.activity = 'idle';
      this.audio.playDoorChime();
      this.showNotice('Parked Olga Camper Van · Press E nearby to drive again anytime');
      this.snapThirdPersonCamera();
      this.emitHudSnapshot();
      return;
    }

    if (this.activeVehicle === 'batmobile') {
      this.exitBatmobile();
      return;
    }

    if (this.activeVehicle === 'aetheria_v01') {
      this.exitAetheriaV01();
      return;
    }

    if (this.activeVehicle === 'vault_car') {
      this.exitVaultCar();
      return;
    }

    if (this.activeVehicle === 'submarine') {
      this.exitSubmarine();
      return;
    }

    if (this.activeVehicle === 'safari_car') {
      this.toggleSafariCar();
      return;
    }

    if (this.activeVehicle === 'dino_tour') {
      this.exitDinoIslandTour();
      return;
    }

    if (this.activeVehicle === 'sky_explorer') {
      const exit = getSkyExplorerExitPosition(this.skyExplorerState);
      this.activeVehicle = 'none';
      this.skyAscendHeld = false;
      this.skyDescendHeld = false;
      this.skyExplorerState = {
        ...this.skyExplorerState,
        forwardSpeed: 0,
        verticalSpeed: 0,
        yawRate: 0,
        roll: 0,
        pitch: 0,
        speedKmh: 0,
        boostActive: false,
      };
      const inRoad = this.inUndergroundRoad;
      const inVault = this.homeVaultState.inVault;
      this.playerX = exit.x;
      this.playerY = inRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : inVault
        ? vaultFloorYAt(exit.x, exit.z)
        : exit.y;
      this.playerZ = exit.z;
      this.isSwimming =
        !inRoad &&
        !inVault &&
        isSwimmableWaterAt(exit.x, exit.z) &&
        exit.y <= WATER_LEVEL + 0.35;
      this.companionState.x = exit.x - 1.4;
      this.companionState.z = exit.z + 0.8;
      this.companionState.y = inRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : inVault
        ? vaultFloorYAt(this.companionState.x, this.companionState.z)
        : this.isSwimming
        ? WATER_LEVEL + 0.04
        : exit.y;
      this.companionState.activity = 'idle';
      this.audio.playDoorChime();
      this.showNotice('Landed SSJ Tropical Sky Explorer · Press E nearby to fly again anytime!');
      this.snapThirdPersonCamera();
      this.emitHudSnapshot();
      return;
    }

    if (this.activeVehicle === 'orange_heli') {
      const exit = getOrangeHeliExitPosition(this.orangeHeliState);
      this.activeVehicle = 'none';
      this.skyAscendHeld = false;
      this.skyDescendHeld = false;
      this.orangeHeliState = {
        ...this.orangeHeliState,
        forwardSpeed: 0,
        verticalSpeed: 0,
        yawRate: 0,
        roll: 0,
        pitch: 0,
        speedKmh: 0,
        boostActive: false,
      };
      const inRoad = this.inUndergroundRoad;
      const inVault = this.homeVaultState.inVault;
      this.playerX = exit.x;
      this.playerY = inRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : inVault
        ? vaultFloorYAt(exit.x, exit.z)
        : exit.y;
      this.playerZ = exit.z;
      this.isSwimming =
        !inRoad &&
        !inVault &&
        isSwimmableWaterAt(exit.x, exit.z) &&
        exit.y <= WATER_LEVEL + 0.35;
      this.companionState.x = exit.x - 1.4;
      this.companionState.z = exit.z + 0.8;
      this.companionState.y = inRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : inVault
        ? vaultFloorYAt(this.companionState.x, this.companionState.z)
        : this.isSwimming
        ? WATER_LEVEL + 0.04
        : exit.y;
      this.companionState.activity = 'idle';
      this.audio.playDoorChime();
      this.showNotice('Landed SSJ Orange Rescue Helicopter · Press E nearby to fly again anytime!');
      this.snapThirdPersonCamera();
      this.emitHudSnapshot();
      return;
    }

    if (this.activeVehicle === 'airliner') {
      this.exitAirliner(false);
      return;
    }

    if (this.isSitting) {
      this.isSitting = false;
      this.sittingSpot = null;
      this.companionState.activity = 'idle';
      this.showNotice('Stood up');
      this.emitHudSnapshot();
      return;
    }

    const prompt = this.findNearestInteractable();
    if (!prompt) return;

    if (prompt.kind === 'train_board') {
      this.activeVehicle = 'train';
      this.trainViewMode = 'window';
      this.cabinWalkZ = -1.2;
      this.cabinWalkX = 0;
      this.isSitting = false;
      this.trainState = { ...this.trainState, dwellHold: true, callTarget: null };
      this.prevTrainCallArrived = false;
      this.audio.playStationChime();
      this.audio.playDoorChime();
      recordCompanionMilestone(this.companionMemory, 'train', 'Boarded the Dreamline Scenic Express with Frosty.');
      this.showNotice('Boarded Dreamline Scenic Express — Select your stops or tap Sky Bridge 36.5m!');
      this.speakCompanion('train', true);
      this.callbacks.onModeChangeRequest('route_select');
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'iceland_transfer') {
      this.enterIcelandFromGateway();
      return;
    }

    if (prompt.kind === 'safari_car_drive') {
      this.toggleSafariCar();
      return;
    }

    if (prompt.kind === 'iceland_return') {
      this.returnToIcelandExpressHalt();
      return;
    }

    if (prompt.kind === 'giant_igloo_man') {
      this.regionsWorld.triggerIglooManWave();
      this.icelandState = { ...this.icelandState, greetedIglooMan: true };
      this.audio.playStationChime();
      recordCompanionMilestone(
        this.companionMemory,
        'sculpture',
        `Stood in Giant Form (${GIANT_PLAYER_HEIGHT_M.toFixed(1)}m) and waved to the colossal Giant Igloo Man (${GIANT_IGLOO_MAN_HEIGHT_M.toFixed(1)}m) in Panimalai Iceland!`
      );
      this.showNotice(
        `Giant Igloo Man (${GIANT_IGLOO_MAN_HEIGHT_M.toFixed(1)}m) waves warmly up at you (${this.icelandState.playerHeightMeters}m Giant Form)!`
      );
      this.speakCompanion('snow', true);
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'exhibition_vehicle' && prompt.metaId) {
      this.callbacks.onOpenExhibitionVehicle?.(prompt.metaId as ExhibitionVehicleId);
      return;
    }

    if (prompt.kind === 'sky_taxi_board') {
      this.boardSkyTaxiNow();
      return;
    }

    if (prompt.kind === 'midnight_frontier_door') {
      const opened = this.midnightPortal.toggleFarmhouseDoor();
      this.audio.playDoorChime();
      this.showNotice(
        opened
          ? 'Pushed open the Holloway Farmhouse door — step inside to inspect the oil lamp & radio'
          : 'Closed the Holloway Farmhouse door'
      );
      return;
    }

    if (prompt.kind === 'midnight_frontier_cellar') {
      const opened = this.midnightPortal.toggleCellarHatch();
      this.audio.playDoorChime();
      this.showNotice(
        opened
          ? 'Lifted the Subterranean Root Cellar Hatch — eerie cyan light spills upward!'
          : 'Closed the Subterranean Root Cellar Hatch'
      );
      return;
    }

    if (prompt.kind === 'midnight_frontier_discovery' && prompt.metaId) {
      const disc = MIDNIGHT_FRONTIER_DISCOVERIES.find((d) => d.id === prompt.metaId);
      if (disc) {
        this.callbacks.onInspect({
          kind: 'midnight_lore',
          title: disc.title,
          jpTitle: `The Midnight Frontier · ${disc.category}`,
          stationName: 'In-World Night Valley (-72, 86)',
          bodyText: disc.loreText,
        });
      }
      return;
    }

    if (prompt.kind === 'midnight_frontier_portal') {
      this.audio.playIcelandTransform(true);
      this.midnightPortalCooldown = 6.0;
      this.callbacks.onModeChangeRequest('midnight_frontier');
      return;
    }

    if (prompt.kind === 'metro_enter') {
      this.enterUndergroundMetro(prompt.metaId);
      return;
    }

    if (prompt.kind === 'metro_exit') {
      this.exitUndergroundMetro();
      return;
    }

    if (prompt.kind === 'metro_train_board') {
      this.rideUndergroundMetroTo();
      return;
    }

    if (prompt.kind === 'airliner_board') {
      this.boardAirliner(false);
      return;
    }

    if (prompt.kind === 'home_hero_hall' || prompt.kind === 'hero_hq_switch') {
      this.audio.playStationChime();
      this.callbacks.onModeChangeRequest('hero_armory');
      return;
    }

    if (prompt.kind === 'parachute_tower_launch') {
      this.launchFromParachuteTower();
      return;
    }

    if (prompt.kind === 'cave_enter') {
      this.enterUndergroundCave(prompt.metaId);
      return;
    }

    if (prompt.kind === 'cave_exit') {
      this.exitUndergroundCave(prompt.metaId);
      return;
    }

    if (prompt.kind === 'bus_board') {
      if (this.busDispatch.phase === 'arrived_pickup') {
        this.boardDispatchedBusNow();
        return;
      }
      this.activeVehicle = 'bus';
      this.busDriverMode = false;
      this.trainViewMode = 'window';
      this.isSitting = false;
      this.audio.playStationChime();
      recordCompanionMilestone(this.companionMemory, 'bus', 'Took the scenic rural bus with Frosty.');
      this.showNotice('Boarded the Dreamline Rural Bus with Frosty · Tap Driver anytime to take the wheel');
      this.speakCompanion('bus', true);
      this.emitHudSnapshot();
      return;
    }

    if (
      prompt.kind === 'boat_board' &&
      (prompt.metaId === 'lake_boat' ||
        prompt.metaId === 'coastal_boat' ||
        prompt.metaId === 'bamboo_catamaran' ||
        prompt.metaId === 'tribal_outrigger' ||
        prompt.metaId === 'sovereign_ship' ||
        prompt.metaId === 'ssj_expedition_boat')
    ) {
      this.boardBoatById(prompt.metaId);
      return;
    }

    if (prompt.kind === 'orange_heli_fly') {
      this.boardOrangeHeli();
      return;
    }

    if (prompt.kind === 'sky_explorer_fly') {
      if (prompt.id === 'desert_helipad_launch') {
        this.skyExplorerState = {
          ...this.skyExplorerState,
          x: DESERT_HELIPAD_POS.x,
          y: DESERT_HELIPAD_POS.y + 1.4,
          z: DESERT_HELIPAD_POS.z,
          heading: -Math.PI * 0.35,
          forwardSpeed: 0,
          verticalSpeed: 0,
          yawRate: 0,
          roll: 0,
          pitch: 0,
          speedKmh: 0,
          altitudeM: 1.4,
          boostActive: false,
        };
        this.skyExplorerWorld.sync(this.skyExplorerState, this.elapsed, true);
        this.activeVehicle = 'sky_explorer';
        this.activeBoatId = null;
        this.isSitting = false;
        this.isSwimming = false;
        this.playerX = DESERT_HELIPAD_POS.x;
        this.playerY = DESERT_HELIPAD_POS.y + 1.4;
        this.playerZ = DESERT_HELIPAD_POS.z;
        this.playerHeading = this.skyExplorerState.heading;
        this.camYaw = this.playerHeading + Math.PI;
        this.camPitch = 0.24;
        this.audio.playStationChime();
        this.showNotice('Launched SSJ Sky Explorer from Thar Desert Sky Pad! W/S Fly · Space Ascend · Q Descend · E Exit');
        this.renderImmediate();
        this.emitHudSnapshot();
        return;
      }
      const padId =
        prompt.metaId === 'avs' || prompt.metaId === 'home'
          ? (prompt.metaId as SkyExplorerPadId)
          : undefined;
      this.boardSkyExplorer(padId);
      return;
    }

    if (prompt.id === 'desert_pyramid_relic') {
      this.audio.playStationChime();
      this.showNotice('Solar Sun-Chariot Relic hums with ancient golden warmth inside the Torch-Lit Pyramid Chamber!');
      this.speakCompanion('desert', true);
      this.emitHudSnapshot();
      return;
    }

    if (prompt.id === 'desert_pyramid_portal_sign') {
      this.audio.playStationChime();
      this.showNotice('Ancient Inscription: Walk North into the South Portal for the Solar Relic Chamber, or climb the East Stairs to the 14.6m Sun Summit!');
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'camper_drive') {
      this.boardCamperVan();
      return;
    }

    if (prompt.kind === 'transit_board') {
      this.audio.unlock();
      this.callbacks.onModeChangeRequest('transit_map');
      return;
    }

    if (prompt.kind === 'npc_talk' && prompt.metaId) {
      this.audio.unlock();
      const greeted = this.peopleSystem.greetNpc(prompt.metaId);
      if (greeted) {
        this.showNotice(`${greeted.name}: "${greeted.line}"`);
      }
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'camp_tent') {
      this.campingState = { ...this.campingState, tentPitched: !this.campingState.tentPitched };
      this.showNotice(this.campingState.tentPitched ? 'Pitched lakeside camping tent' : 'Packed camping tent neatly');
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'camp_fire') {
      if (prompt.id === 'desert_oasis_campfire') {
        this.desertCampfireLit = !this.desertCampfireLit;
        this.desertOasisWorld.setCampfireLit(this.desertCampfireLit);
        if (this.desertCampfireLit) {
          this.audio.playCampfireIgnite();
          this.showNotice('Kindled the Thar Oasis Bedouin campfire beneath the date palms');
          this.speakCompanion('desert', true);
        } else {
          this.showNotice('Banked the desert campfire embers safely');
        }
        this.emitHudSnapshot();
        return;
      }
      const nextLit = !this.campingState.fireLit;
      this.campingState = { ...this.campingState, fireLit: nextLit };
      if (nextLit) {
        this.audio.playCampfireIgnite();
        this.showNotice('Lit a warm crackling lakeside campfire');
        this.speakCompanion('campfire', true);
      } else {
        this.showNotice('Extinguished campfire embers safely');
      }
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'camp_cook') {
      if (!this.campingState.fireLit) {
        this.campingState = { ...this.campingState, fireLit: true };
        this.audio.playCampfireIgnite();
      }
      this.campingState = { ...this.campingState, mealsCooked: this.campingState.mealsCooked + 1 };
      recordCompanionMilestone(this.companionMemory, 'camp', 'Cooked hot campfire supper by Neelam Lake with Frosty.');
      this.showNotice('Cooked warm spiced camp stew & tea beside Frosty');
      this.speakCompanion('campfire', true);
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'camp_sleep') {
      if (prompt.id === 'desert_bedouin_tent') {
        this.campingState = { ...this.campingState, nightsCamped: this.campingState.nightsCamped + 1 };
        recordCompanionMilestone(this.companionMemory, 'camp', 'Rested in the silk Bedouin Pavilion beneath Thar Desert stars with Frosty.');
        const targetHour = this.timeHours >= 19 || this.timeHours < 5 ? 6.5 : 21.5;
        this.sleepUntil(
          targetHour,
          targetHour > 12
            ? 'Starlit Desert Night (21:30) — Watch the pyramid torches glow beneath the cosmos!'
            : 'Golden Desert Sunrise (06:30) over Thar Oasis!'
        );
        return;
      }
      this.campingState = { ...this.campingState, nightsCamped: this.campingState.nightsCamped + 1 };
      recordCompanionMilestone(this.companionMemory, 'camp', 'Camped beneath the stars with Frosty beside Neelam Lake.');
      this.sleepUntil(6.5, 'Slept peacefully under the stars — Good morning (06:30)');
      return;
    }

    if (prompt.kind === 'home_bed') {
      recordCompanionMilestone(this.companionMemory, 'home', 'Rested peacefully upstairs at En Illam.');
      this.sleepUntil(6.5, 'Rested warmly in your En Illam bedroom — Sunrise (06:30)');
      return;
    }

    if (prompt.kind === 'home_kitchen') {
      this.cookAtHome();
      return;
    }

    if (prompt.kind === 'home_avatar_stand') {
      if (isValidBoyOutfitId(prompt.metaId)) {
        this.audio.unlock();
        if (prompt.metaId === 'igloo_man' || this.homeState.outfit === 'igloo_man') {
          this.audio.playIcelandTransform(prompt.metaId === 'igloo_man');
        }
        this.setOutfit(prompt.metaId);
      }
      return;
    }

    if (prompt.kind === 'home_wardrobe' || prompt.kind === 'home_decor') {
      this.callbacks.onModeChangeRequest('home_menu');
      return;
    }

    if (prompt.kind === 'home_vault_toggle') {
      this.toggleHomeSecretVaultHatch();
      return;
    }

    if (prompt.kind === 'home_vault_enter') {
      this.enterHomeSecretVault();
      return;
    }

    if (prompt.kind === 'home_vault_exit') {
      this.exitHomeSecretVault();
      return;
    }

    if (prompt.kind === 'vault_hero_pod' && prompt.metaId) {
      this.selectHero(prompt.metaId as HeroCharacterId);
      return;
    }

    if (prompt.kind === 'vault_car_drive' && prompt.metaId) {
      this.boardVaultCar(prompt.metaId as VaultCarId);
      return;
    }

    if (prompt.kind === 'vault_exit_gate') {
      this.toggleVaultExitPassageGate();
      return;
    }

    if (prompt.kind === 'submarine_board') {
      this.boardSubmarine();
      return;
    }

    if (prompt.kind === 'ocean_hero_console') {
      this.callbacks.onModeChangeRequest('hero_armory');
      return;
    }

    if (prompt.kind === 'snowman_island_return') {
      this.returnFromSnowmanIsland();
      return;
    }

    if (prompt.kind === 'batmobile_drive') {
      this.boardBatmobile();
      return;
    }

    if (prompt.kind === 'aetheria_v01_drive') {
      this.boardAetheriaV01();
      return;
    }

    if (prompt.kind === 'frosty_igloo') {
      const seat = this.personalHome.frostyIglooSeat;
      if (!this.companionState.restingInIgloo) {
        this.companionState.restingInIgloo = true;
        this.companionState.x = seat.x;
        this.companionState.y = seat.y;
        this.companionState.z = seat.z;
        this.companionState.heading = seat.heading;
        this.companionState.activity = 'sleeping';
        this.companionState.emote = 'sleeping';
        this.companionState.emoteTimer = 10;
        this.companionState.speed = 0;
        recordCompanionMilestone(this.companionMemory, 'home', 'Tucked Frosty into his cozy igloo bed at En Illam.');
        this.showNotice('Frosty curled up on his blue cushion under the snowflake lamp');
        this.speakCompanion('igloo', true);
      } else {
        this.companionState.restingInIgloo = false;
        this.companionState.activity = 'idle';
        this.companionState = triggerFrostyEmote(this.companionState, 'happy_bounce', 3.0);
        this.showNotice('Frosty woke up sparkly and ready to explore!');
        this.speakCompanion('igloo', true);
      }
      this.renderImmediate();
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'bench') {
      this.isSitting = true;
      this.sittingSpot = prompt;
      this.playerX = prompt.x;
      this.playerZ = prompt.z;
      this.playerY = prompt.y;
      if (prompt.facingAngle !== undefined) {
        this.playerHeading = prompt.facingAngle;
      }
      this.playerVx = 0;
      this.playerVz = 0;
      this.showNotice('Resting quietly with Frosty — press E or move to stand up');
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'hover_glider_ride') {
      this.boardExpeditionVehicle('hover_glider');
      return;
    }
    if (prompt.kind === 'dirt_bike_49cc_ride') {
      this.boardExpeditionVehicle('dirt_bike_49cc');
      return;
    }
    if (prompt.kind === 'safari_jeep_drive') {
      this.boardExpeditionVehicle('safari_jeep');
      return;
    }
    if (prompt.kind === 'vtol_aircraft_fly') {
      this.boardExpeditionVehicle('vtol_aircraft');
      return;
    }
    if (prompt.kind === 'jetski_sport_ride') {
      this.boardExpeditionVehicle('jetski_sport');
      return;
    }
    if (prompt.kind === 'jetski_perf_ride') {
      this.boardExpeditionVehicle('jetski_perf');
      return;
    }

    if (prompt.kind === 'jurassic_gate_toggle') {
      const explicitIdx = prompt.metaId === 'north_gate' ? 2 : undefined;
      this.dinosaurIslandState = toggleJurassicGate(this.dinosaurIslandState, explicitIdx);
      this.audio.playStationChime();
      this.showNotice(this.dinosaurIslandState.statusLine);
      this.emitHudSnapshot();
      return;
    }

    if (prompt.kind === 'vehicle_garage_console') {
      this.audio.playStationChime();
      this.callbacks.onModeChangeRequest('mobile_phone');
      this.showNotice('Dreamline Vehicle Spawning Garage Ready · Pick any car, jeep, boat or aircraft to spawn in the bay!');
      return;
    }

    if (prompt.kind === 'creator_workshop') {
      this.audio.playStationChime();
      this.callbacks.onModeChangeRequest('creator_studio');
      this.showNotice('3D Creator Studio Open · Generate AI 3D builds or import real .GLB/.GLTF models!');
      return;
    }

    if (prompt.kind === 'voxel_sky_lift') {
      this.teleportToVoxelSkyIsles();
      return;
    }

    if (prompt.kind === 'sakura_tunnel_portal') {
      this.audio.playStationChime();
      this.teleportToCanalDistrict();
      this.showNotice('Glided through the Combined Sakura Tunnel-Channel directly to Sakura Horikawa Canal District!');
      return;
    }

    if (prompt.kind === 'terrace_aircraft_lever') {
      this.audio.playStationChime();
      this.callbacks.onModeChangeRequest('mobile_phone');
      this.showNotice('External Sky-Terrace Launch Lever Active · Pick any of the 3 aircraft (Orange Heli, VTOL, Sky Explorer) to launch!');
      return;
    }

    if (prompt.kind === 'airport_aircraft_stand') {
      const standY = Math.max(walkableHeightAt(prompt.x, prompt.z), 0.65);
      if (prompt.metaId === 'orange_heli') {
        this.orangeHeliState = {
          ...this.orangeHeliState,
          x: prompt.x,
          y: standY + 1.4,
          z: prompt.z,
          heading: Math.PI * 0.5,
          forwardSpeed: 0,
          verticalSpeed: 0,
          onGround: false,
        };
        this.boardOrangeHeli();
        return;
      }
      if (prompt.metaId === 'vtol_aircraft') {
        this.vtolState = {
          ...this.vtolState,
          x: prompt.x,
          y: standY + 1.5,
          z: prompt.z,
          heading: Math.PI * 0.5,
          vx: 0,
          vy: 0,
          vz: 0,
        };
        this.boardExpeditionVehicle('vtol_aircraft');
        return;
      }
      this.skyExplorerState = {
        ...this.skyExplorerState,
        x: prompt.x,
        y: standY + 3.2,
        z: prompt.z,
        heading: Math.PI * 0.5,
        forwardSpeed: 0,
        verticalSpeed: 0,
      };
      this.boardSkyExplorer();
      return;
    }

    if (prompt.kind === 'station_door') {
      const opened = this.architecture.toggleStationDoor();
      this.showNotice(opened ? 'Opened ஷவீஷ் ஜெஷுருன் சா Waiting Room door' : 'Closed Waiting Room door');
      return;
    }

    if (prompt.kind === 'timetable' || prompt.kind === 'info_board' || prompt.kind === 'vending_machine') {
      this.callbacks.onInspect({
        kind: prompt.kind,
        title:
          prompt.kind === 'timetable'
            ? 'Dreamline Local Timetable'
            : prompt.kind === 'vending_machine'
            ? 'Countryside Refreshments'
            : 'ஷவீஷ் ஜெஷுருன் சா Station Guide',
        jpTitle:
          prompt.kind === 'timetable'
            ? 'கால அட்டவணை'
            : prompt.kind === 'vending_machine'
            ? 'குளிர்பான இயந்திரம்'
            : 'நிலைய வழிகாட்டி',
        stationName: prompt.sublabel || 'ஷவீஷ் ஜெஷுருன் சா',
      });
    }
  }

  private findNearestInteractable(): InteractableItem | null {
    if (this.activeVehicle !== 'none' || this.skyTaxi.playerOnboard) return null;

    // Inside the Secret Underground Superhero Vault & Car Garage beneath En Illam
    if (this.homeVaultState.inVault) {
      let bestVault: InteractableItem | null = null;
      let bestVaultD = Infinity;

      // Check proximity to each drivable vault car currently parked inside the underground garage
      for (const car of this.homeVaultState.cars) {
        if (!car.inVault) continue;
        const d = Math.hypot(this.playerX - car.x, this.playerZ - car.z);
        if (d <= 4.3 && d < bestVaultD) {
          bestVaultD = d;
          const spec = getVaultCarSpec(car.id);
          bestVault = {
            id: `vault_car_${car.id}`,
            kind: 'vault_car_drive',
            label: `Drive ${spec.name}`,
            sublabel: `${spec.subtitle} · Drive East Tunnel to exit outdoors`,
            x: car.x,
            y: VAULT_FLOOR_Y + 0.8,
            z: car.z,
            radius: 4.3,
            locationId: 'my_home',
            metaId: car.id,
          };
        }
      }

      // Check proximity to the Armoured Batmobile if parked inside Bay 4
      if (this.batmobileState.inVault) {
        const dBat = Math.hypot(
          this.playerX - this.batmobileState.x,
          this.playerZ - this.batmobileState.z
        );
        if (dBat <= 4.8 && dBat < bestVaultD) {
          bestVaultD = dBat;
          bestVault = {
            id: 'vault_batmobile_drive',
            kind: 'batmobile_drive',
            label: 'Drive The Tumbler Batmobile',
            sublabel: 'Secret Underground Garage Bay 4 · Jet Afterburner & East Exit Tunnel',
            x: this.batmobileState.x,
            y: VAULT_FLOOR_Y + 0.9,
            z: this.batmobileState.z,
            radius: 4.8,
            locationId: 'my_home',
          };
        }
      }

      // Check all 7 ready-to-wear Hero Costume Pods, Armory Console & Glass Elevator Up
      for (const item of this.homeVaultWorld.interactables) {
        const d = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
        if (d <= item.radius && d < bestVaultD) {
          bestVaultD = d;
          bestVault = item;
        }
      }
      return bestVault;
    }

    // Inside the 2-Level Underground Metro Station: check train boarding & surface exit prompts
    if (this.inUndergroundMetro) {
      let bestMetro: InteractableItem | null = null;
      let bestMetroD = Infinity;
      for (const item of this.airportMetroWorld.undergroundInteractables) {
        const d = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
        if (d <= item.radius && d < bestMetroD) {
          bestMetroD = d;
          bestMetro = item;
        }
      }
      return bestMetro;
    }

    // Inside the 6-Area Underground Cave World: check the 5 glowing cave exit portals
    if (this.inUndergroundCave) {
      let bestExit: InteractableItem | null = null;
      let bestExitD = Infinity;
      for (const item of this.frozenKingdom.caveExitInteractables) {
        const d = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
        if (d <= item.radius && d < bestExitD) {
          bestExitD = d;
          bestExit = item;
        }
      }
      return bestExit;
    }

    if (canBoardTrain(this.trainState, this.playerX, this.playerZ)) {
      const station = STATIONS[this.trainState.currentStationIndex];
      const arrivedForCall = Boolean(this.trainState.callTarget?.arrived);
      return {
        id: 'board_local_train',
        kind: 'train_board',
        label: `Board ${this.trainState.trainName} (${this.trainState.trainNumber})`,
        sublabel: arrivedForCall
          ? `Arrived for your pickup (${this.trainState.callTarget?.label}) · Press E to Board!`
          : station
            ? `${station.name} · Choose Stops, Driver Mode & Ticket`
            : 'Choose Stops & Driver Mode',
        x: this.trainState.worldX,
        y: sampleRailway(this.trainState.t).y + 1.5,
        z: this.trainState.worldZ,
        radius: 14.5,
      };
    }

    const canBoardDispatched =
      this.busDispatch.phase === 'arrived_pickup' &&
      Math.hypot(this.playerX - this.busState.worldX, this.playerZ - this.busState.worldZ) < 12.5;
    if (canBoardDispatched || canBoardBus(this.busState, this.playerX, this.playerZ)) {
      const stop = BUS_STOPS[this.busState.currentStopIndex];
      return {
        id: 'board_rural_bus',
        kind: 'bus_board',
        label: canBoardDispatched
          ? `Board Mobile Bus -> ${this.busDispatch.destination?.label ?? 'Destination'}`
          : 'Board Countryside Bus',
        sublabel: canBoardDispatched
          ? 'Your on-demand pickup bus is waiting!'
          : stop
          ? `${stop.name} · கிராமப் பேருந்து`
          : 'Rural Bus',
        x: this.busState.worldX,
        y: 1.5,
        z: this.busState.worldZ,
        radius: 12.5,
      };
    }

    // Board the SSJ Tropical Sky Explorer Air Taxi when docked at a helipad or waiting at pickup!
    const distSkyTaxi = Math.hypot(this.playerX - this.skyTaxi.x, this.playerZ - this.skyTaxi.z);
    if (
      (this.skyTaxi.phase === 'arrived_pickup' || this.skyTaxi.phase === 'patrol_docked') &&
      distSkyTaxi < 13.5 &&
      Math.abs(this.playerY - this.skyTaxi.y) < 9.0
    ) {
      const nextStop = SKY_TAXI_STOPS[this.skyTaxi.nextStopIndex];
      return {
        id: 'board_sky_taxi',
        kind: 'sky_taxi_board',
        label:
          this.skyTaxi.phase === 'arrived_pickup'
            ? `Board Sky Taxi -> ${this.skyTaxi.destination?.label ?? 'Destination'}`
            : 'Board SSJ Sky Explorer Air Taxi',
        sublabel:
          this.skyTaxi.phase === 'arrived_pickup'
            ? 'Your on-demand Air Taxi is hovering right here!'
            : `Scheduled Air Route · Next pad: ${nextStop?.name ?? 'Helipad'}`,
        x: this.skyTaxi.x,
        y: this.skyTaxi.y,
        z: this.skyTaxi.z,
        radius: 13.5,
      };
    }

    // Dual rooftop helipad quick-board prompts (Home Helipad & AVS Snow Residence Helipad)
    if (
      Math.hypot(this.playerX - HOME_HELIPAD_POS.x, this.playerZ - HOME_HELIPAD_POS.z) < 7.5 &&
      Math.abs(this.playerY - HOME_HELIPAD_POS.y) < 4.5
    ) {
      return {
        id: 'fly_sky_home_pad',
        kind: 'sky_explorer_fly',
        label: 'Fly SSJ Tropical Sky Explorer (Home Helipad)',
        sublabel: 'En Illam Rooftop Helipad · Hover & Fly Anywhere',
        x: HOME_HELIPAD_POS.x,
        y: HOME_HELIPAD_POS.y,
        z: HOME_HELIPAD_POS.z,
        radius: 7.5,
        metaId: 'home',
      };
    }
    if (
      Math.hypot(this.playerX - AVS_HELIPAD_POS.x, this.playerZ - AVS_HELIPAD_POS.z) < 8.0 &&
      Math.abs(this.playerY - AVS_HELIPAD_POS.y) < 4.8
    ) {
      return {
        id: 'fly_sky_avs_pad',
        kind: 'sky_explorer_fly',
        label: 'Fly SSJ Tropical Sky Explorer (AVS Helipad)',
        sublabel: 'AVS Snow Residence Rooftop Helipad · Hover & Fly Anywhere',
        x: AVS_HELIPAD_POS.x,
        y: AVS_HELIPAD_POS.y,
        z: AVS_HELIPAD_POS.z,
        radius: 8.0,
        metaId: 'avs',
      };
    }

    const safariCar = this.dinosaurIslandState.safariCar;
    if (Math.hypot(this.playerX - safariCar.x, this.playerZ - safariCar.z) <= 4.8) {
      return {
        id: 'safari_car_prompt',
        kind: 'safari_car_drive',
        label: 'Drive Safari 4x4 Car',
        sublabel: 'SSJ Dinosaur Island · Fire AK-47 While Driving',
        x: safariCar.x,
        y: walkableHeightAt(safariCar.x, safariCar.z) + 1.0,
        z: safariCar.z,
        radius: 4.8,
        locationId: 'dinosaur_island',
      };
    }

    // Surface-parked Vault Cars & Surface Batmobile re-boarding prompts
    for (const car of this.homeVaultState.cars) {
      if (car.inVault) continue;
      if (Math.hypot(this.playerX - car.x, this.playerZ - car.z) <= 4.3) {
        const spec = getVaultCarSpec(car.id);
        return {
          id: `surface_vault_car_${car.id}`,
          kind: 'vault_car_drive',
          label: `Drive ${spec.name}`,
          sublabel: 'Secret Underground Garage Fleet · Turbo Boost [Shift]',
          x: car.x,
          y: car.y + 0.8,
          z: car.z,
          radius: 4.3,
          metaId: car.id,
        };
      }
    }
    // Flagship Expedition Vehicles proximity boarding prompts (Aero-Ti Hoverboard Glider, 49cc Dirt Bike, Safari Jeep, VTOL Aircraft, Jet Skis)
    if (Math.hypot(this.playerX - this.hoverGliderState.x, this.playerZ - this.hoverGliderState.z) <= 3.6) {
      return {
        id: 'board_hover_glider',
        kind: 'hover_glider_ride',
        label: 'Fly Aero-Ti Hoverboard Glider',
        sublabel: 'Brushed Titanium Twin-Jet Glider · Look Up/Down + W to Fly · Press [E]',
        x: this.hoverGliderState.x,
        y: this.hoverGliderState.y + 0.85,
        z: this.hoverGliderState.z,
        radius: 3.6,
      };
    }
    if (Math.hypot(this.playerX - this.dirtBikeState.x, this.playerZ - this.dirtBikeState.z) <= 3.6) {
      return {
        id: 'board_dirt_bike_49cc',
        kind: 'dirt_bike_49cc_ride',
        label: 'Ride 49cc Petrol Dirt Bike (Orion Mini)',
        sublabel: '2-Stroke Motocross · Anodized USD Forks & Wave Disc Brakes · Press [E]',
        x: this.dirtBikeState.x,
        y: this.dirtBikeState.y + 0.9,
        z: this.dirtBikeState.z,
        radius: 3.6,
      };
    }
    if (Math.hypot(this.playerX - this.safariJeepState.x, this.playerZ - this.safariJeepState.z) <= 4.6) {
      return {
        id: 'board_safari_jeep',
        kind: 'safari_jeep_drive',
        label: 'Drive 4×4 Safari Jeep',
        sublabel: 'Open-Top Off-Road 4WD · Suspension & Terrain Grip · Press [E]',
        x: this.safariJeepState.x,
        y: this.safariJeepState.y + 1.0,
        z: this.safariJeepState.z,
        radius: 4.6,
      };
    }
    if (
      Math.hypot(this.playerX - this.vtolState.x, this.playerZ - this.vtolState.z) <= 5.4 &&
      Math.abs(this.playerY - this.vtolState.y) <= 3.6
    ) {
      return {
        id: 'board_vtol_aircraft',
        kind: 'vtol_aircraft_fly',
        label: 'Pilot Gold/Wood VTOL Aircraft',
        sublabel: 'Twin Circular Ducted Fans · Hover & Cruise Flight · Press [E]',
        x: this.vtolState.x,
        y: this.vtolState.y + 1.2,
        z: this.vtolState.z,
        radius: 5.4,
      };
    }
    if (Math.hypot(this.playerX - this.sportJetSkiState.x, this.playerZ - this.sportJetSkiState.z) <= 4.8) {
      return {
        id: 'board_jetski_sport',
        kind: 'jetski_sport_ride',
        label: 'Ride Sport Jet Ski 310X (Yellow)',
        sublabel: 'Two-Person Gloss Marine Watercraft · Press [E]',
        x: this.sportJetSkiState.x,
        y: this.sportJetSkiState.y + 0.6,
        z: this.sportJetSkiState.z,
        radius: 4.8,
      };
    }
    if (Math.hypot(this.playerX - this.perfJetSkiState.x, this.playerZ - this.perfJetSkiState.z) <= 4.8) {
      return {
        id: 'board_jetski_perf',
        kind: 'jetski_perf_ride',
        label: 'Ride Apex-K Pro Jet Ski (Green)',
        sublabel: 'High-Performance Carving Watercraft · Press [E]',
        x: this.perfJetSkiState.x,
        y: this.perfJetSkiState.y + 0.6,
        z: this.perfJetSkiState.z,
        radius: 4.8,
      };
    }

    if (
      !this.batmobileState.inVault &&
      Math.hypot(this.playerX - this.batmobileState.x, this.playerZ - this.batmobileState.z) <= 4.8
    ) {
      return {
        id: 'surface_batmobile_drive',
        kind: 'batmobile_drive',
        label: 'Drive The Tumbler Batmobile',
        sublabel: 'Armoured Jet Afterburner · Press [E] to Drive',
        x: this.batmobileState.x,
        y: this.batmobileState.y + 0.9,
        z: this.batmobileState.z,
        radius: 4.8,
      };
    }

    if (
      Boolean(this.aetheriaV01State.inVault) === this.homeVaultState.inVault &&
      Math.hypot(this.playerX - this.aetheriaV01State.x, this.playerZ - this.aetheriaV01State.z) <= 5.2
    ) {
      return {
        id: 'aetheria_v01_drive_prompt',
        kind: 'aetheria_v01_drive',
        label: 'Drive & Fly AETHERIA V-01 Sky Hypercar',
        sublabel: 'Ground Hypercar ↔ VTOL Flight [F] · Doors [O] · Press [E]',
        x: this.aetheriaV01State.x,
        y: this.aetheriaV01State.y + 1.0,
        z: this.aetheriaV01State.z,
        radius: 5.2,
      };
    }

    const scaleMetrics = getScaleGameplayMetrics(
      this.icelandState.playerScale,
      this.isSitting,
      this.transportMode === 'bicycle'
    );

    let best: InteractableItem | null = null;
    let bestDist = Infinity;
    const midnightItems = this.midnightPortal.getActiveInteractables(this.timeHours);
    const searchRadius = 18 + scaleMetrics.interactionRadiusBonus;
    const spatialHits = this.interactableSpatialIndex.queryRadius(
      this.playerX,
      this.playerZ,
      searchRadius
    );
    const evalCandidate = (item: InteractableItem) => {
      // Keep the secret floor hatch entrance hidden until the house button opens it!
      if (item.kind === 'home_vault_enter' && this.homeVaultState.hatchOpenProgress < 0.35) {
        return;
      }
      if (Math.abs(this.playerY - item.y) > 2.2 + scaleMetrics.interactionRadiusBonus * 0.35) return;
      const d = Math.hypot(this.playerX - item.x, this.playerZ - item.z);
      const effectiveRadius =
        item.kind === 'giant_igloo_man' || item.kind === 'iceland_return'
          ? item.radius + scaleMetrics.interactionRadiusBonus
          : item.radius + scaleMetrics.interactionRadiusBonus * 0.35;
      if (d <= effectiveRadius && d < bestDist) {
        bestDist = d;
        best = item;
      }
    };
    for (let i = 0; i < spatialHits.length; i++) {
      evalCandidate(spatialHits[i].data);
    }
    for (let i = 0; i < midnightItems.length; i++) {
      evalCandidate(midnightItems[i]);
    }
    return best;
  }

  private updateSimulation(dt: number): void {
    if (this.suspended) return;

    // 1. Dynamic day/night cycle
    if (this.mode !== 'paused') {
      if (this.settings.dayCycleMode === 'dynamic') {
        this.timeHours = normalizeHours(this.timeHours + dt * 0.045);
      } else if (this.settings.dayCycleMode === 'slow') {
        this.timeHours = normalizeHours(this.timeHours + dt * 0.012);
      }
    }

    // Gather player directional inputs early so Train & Bus Driver Modes can use them immediately
    let keyForward = 0;
    let keyRight = 0;
    if (this.mode === 'playing') {
      if (this.keysHeld.has('KeyW') || this.keysHeld.has('ArrowUp')) keyForward += 1;
      if (this.keysHeld.has('KeyS') || this.keysHeld.has('ArrowDown')) keyForward -= 1;
      if (this.keysHeld.has('KeyD') || this.keysHeld.has('ArrowRight')) keyRight += 1;
      if (this.keysHeld.has('KeyA') || this.keysHeld.has('ArrowLeft')) keyRight -= 1;
      if (this.keysHeld.has('KeyQ')) {
        this.smoothCam.targetYaw += dt * 1.45 * this.settings.cameraSensitivity;
        this.smoothCam.manualOrbitCooldown = 1.8;
      }
    }
    const combined = combineMovementInput(
      keyForward,
      keyRight,
      this.joyForward + this.screenTouch.forward,
      this.joyRight + this.screenTouch.right
    );
    const isSprinting =
      this.mobileSprint ||
      this.keysHeld.has('ShiftLeft') ||
      this.keysHeld.has('ShiftRight');

    // 2. Step Train & Rural Bus (Auto Pilot, Mobile Dispatch, or Manual Driver Mode)
    if (this.mode !== 'paused') {
      if (this.inUndergroundRoad && this.activeVehicle === 'train') {
        if (!this.undergroundRailState) {
          this.undergroundRailState = createUndergroundRailState(
            getNearestUndergroundPortal(this.playerX, this.playerZ).id
          );
        }
        const manualThrottle = this.mode === 'playing' ? combined.forward : 0;
        const manualSteer = this.mode === 'playing' ? combined.right : 0;
        if (Math.abs(manualThrottle) > 0.08) {
          this.trainCruiseActive = false;
          this.trainManualBrake = false;
        }
        const keyBrake = this.mode === 'playing' && this.keysHeld.has('Space');
        if (keyBrake) {
          this.trainDriverNotch = 0;
          this.trainCruiseActive = true;
        }
        const trainBrake = this.trainManualBrake || keyBrake;
        const cruiseTarget = this.trainCruiseActive
          ? TRAIN_DRIVER_NOTCH_MPS[this.trainDriverNotch]
          : null;
        this.undergroundRailState = stepUndergroundRail(
          this.undergroundRailState,
          manualThrottle,
          manualSteer,
          trainBrake,
          dt,
          cruiseTarget
        );
        this.trainState = {
          ...this.trainState,
          worldX: this.undergroundRailState.x,
          worldZ: this.undergroundRailState.z,
          heading: this.undergroundRailState.heading,
          speedKmh: this.undergroundRailState.speedKmh,
          phase: this.undergroundRailState.speedKmh > 1 ? 'cruising' : 'stopped',
          doorOpen: this.trainManualDoors && this.undergroundRailState.speedKmh < 2 ? 1 : 0,
        };
      } else if (this.activeVehicle === 'train' && this.trainDriverMode) {
        const manualThrottle = this.mode === 'playing' ? combined.forward : 0;
        if (Math.abs(manualThrottle) > 0.08) {
          this.trainCruiseActive = false;
          this.trainManualBrake = false;
        }
        const keyBrake = this.mode === 'playing' && this.keysHeld.has('Space');
        if (keyBrake) {
          this.trainDriverNotch = 0;
          this.trainCruiseActive = true;
        }
        const trainBrake = this.trainManualBrake || keyBrake;
        const cruiseTarget = this.trainCruiseActive
          ? TRAIN_DRIVER_NOTCH_MPS[this.trainDriverNotch]
          : null;
        this.trainState = stepTrainManualDrive(
          this.trainState,
          manualThrottle,
          trainBrake,
          this.trainManualDoors,
          dt,
          cruiseTarget
        );
      } else {
        this.trainState = stepTrainState(this.trainState, dt);
      }

      if (this.activeVehicle === 'bus' && this.busDriverMode) {
        const busBrake = this.mode === 'playing' && this.keysHeld.has('Space');
        const steppedBus = stepBusManualDrive(
          { ...this.busState, inVault: this.homeVaultState.inVault },
          this.mode === 'playing' ? combined.forward : 0,
          this.mode === 'playing' ? combined.right : 0,
          busBrake,
          this.busManualDoors,
          dt
        );
        const busTunnel = stepGenericVehicleVaultTunnel({
          x: steppedBus.worldX,
          z: steppedBus.worldZ,
          heading: steppedBus.heading,
          speed: steppedBus.speedKmh / 3.6 * (combined.forward < -0.05 ? -1 : 1),
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.85,
        });
        this.busState = {
          ...steppedBus,
          worldX: busTunnel.x,
          worldZ: busTunnel.z,
          inVault: busTunnel.inVault,
        };
        this.applyVehicleVaultTransition(
          'Dreamline Rural Bus',
          busTunnel.y,
          busTunnel.enteredVault,
          busTunnel.exitedToSurface
        );
      } else if (this.busDispatch.phase !== 'idle') {
        const dispStep = stepDispatchedBus(this.busState, this.busDispatch, dt);
        this.busState = dispStep.bus;
        this.busDispatch = dispStep.dispatch;
        if (dispStep.justArrivedForPickup) {
          this.audio.playStationChime();
          this.audio.playDoorChime();
          this.showNotice(this.busDispatch.statusMessage);
          this.emitHudSnapshot();
        }
        if (dispStep.justArrivedAtDropoff) {
          this.audio.playStationChime();
          this.audio.playDoorChime();
          if (this.activeVehicle === 'bus') {
            const dropX = this.busState.worldX + Math.cos(this.busState.heading) * 3.4;
            const dropZ = this.busState.worldZ - Math.sin(this.busState.heading) * 3.4;
            this.activeVehicle = 'none';
            this.playerX = dropX;
            this.playerZ = dropZ;
            this.playerY = walkableHeightAt(dropX, dropZ);
            this.playerHeading = this.busState.heading;
            this.companionState.x = dropX - 1.4;
            this.companionState.z = dropZ + 0.7;
            this.companionState.y = this.playerY;
            this.companionState.activity = 'idle';
            this.snapThirdPersonCamera();
          }
          this.showNotice(
            `Dropped off safely at ${this.busDispatch.destination?.label ?? 'your destination'}!`
          );
          this.emitHudSnapshot();
        }
      } else {
        this.busState = stepBusState(this.busState, dt);
      }

      // Step SSJ Tropical Sky Explorer Air Taxi (scheduled 5-pad aerial loop OR mobile on-demand pickup/dropoff!)
      const taxiStep = stepSkyTaxiState(this.skyTaxi, dt);
      this.skyTaxi = taxiStep.state;
      if (taxiStep.justArrivedPickup) {
        this.audio.playStationChime();
        this.showNotice(this.skyTaxi.statusMessage);
        this.emitHudSnapshot();
      }
      if (taxiStep.justArrivedDropoff) {
        this.audio.playStationChime();
        this.audio.playDoorChime();
        const destLabel = this.skyTaxi.destination?.label ?? 'your destination';
        const dropX = this.skyTaxi.x + Math.cos(this.skyTaxi.heading) * 3.0;
        const dropZ = this.skyTaxi.z - Math.sin(this.skyTaxi.heading) * 3.0;
        const dropY = walkableHeightWithFloor(dropX, dropZ, this.skyTaxi.y);
        this.playerX = dropX;
        this.playerZ = dropZ;
        this.playerY = dropY;
        this.companionState.x = dropX - 1.4;
        this.companionState.z = dropZ + 0.8;
        this.companionState.y = dropY;
        this.companionState.activity = 'idle';
        this.snapThirdPersonCamera();
        this.showNotice(`Sky Explorer Taxi landed safely at ${destLabel}!`);
        this.emitHudSnapshot();
      }

      // Refresh Midnight Frontier colliders whenever Night <-> Morning transitions!
      const midnightOpenNow = isMidnightFrontierOpen(this.timeHours);
      if (midnightOpenNow !== this.prevMidnightOpen) {
        this.prevMidnightOpen = midnightOpenNow;
        this.refreshDynamicColliders();
      }

      if (
        this.trainState.lastPassedStationIndex !== null &&
        this.trainState.lastPassedStationIndex !== this.prevPassedStationIndex
      ) {
        this.prevPassedStationIndex = this.trainState.lastPassedStationIndex;
        if (this.activeVehicle === 'train' && !this.trainDriverMode) {
          const skipped = STATIONS[this.trainState.lastPassedStationIndex];
          if (skipped) {
            this.showNotice(`Express pass-through: ${skipped.name} (skipped per your route)`);
          }
        }
      }

      if (this.trainState.phase !== this.prevTrainPhase) {
        const distToTrain = Math.hypot(
          this.playerX - this.trainState.worldX,
          this.playerZ - this.trainState.worldZ
        );
        if (this.trainState.phase === 'stopped' && (this.activeVehicle === 'train' || distToTrain < 48)) {
          this.triggerStationAnnouncement(this.trainState.currentStationIndex, 'arrived');
          this.audio.playDoorChime();
          if (this.activeVehicle === 'train' && !this.trainDriverMode) {
            const st = STATIONS[this.trainState.currentStationIndex];
            if (st) {
              const isFinal = this.trainState.routePlan?.destinationIndex === this.trainState.currentStationIndex;
              if (isFinal && st.connectsToIceland) {
                this.showNotice(`Arrived at ${st.name} · Exit or transfer into Panimalai Iceland!`);
              } else if (isFinal) {
                this.showNotice(`Arrived at final destination: ${st.name} (${st.jpName})`);
              } else {
                this.showNotice(`Selected stop: ${st.name} · Doors opening`);
              }
            }
          }
        } else if (this.trainState.phase === 'departing' && (this.activeVehicle === 'train' || distToTrain < 46)) {
          this.triggerStationAnnouncement(this.trainState.currentStationIndex, 'departing');
        } else if (this.trainState.phase === 'approaching' && (this.activeVehicle === 'train' || distToTrain < 95)) {
          this.audio.playDistantTrainHorn(Math.max(0.25, 1 - distToTrain / 110));
          if (this.activeVehicle === 'train' || distToTrain < 55) {
            this.triggerStationAnnouncement(this.trainState.nextStationIndex, 'approaching');
          }
        }
        this.prevTrainPhase = this.trainState.phase;
      }

      // Station PA timer & periodic regional ambient platform announcements while waiting near a station
      if (this.stationAnnouncementTimer > 0) {
        this.stationAnnouncementTimer = Math.max(0, this.stationAnnouncementTimer - dt);
        if (this.stationAnnouncementTimer <= 0) {
          this.activeStationAnnouncement = null;
        }
      }
      if (!this.inUndergroundCave && this.mode === 'playing') {
        const nearStIdx = findNearbyStationIndex(this.playerX, this.playerZ, 34);
        if (nearStIdx !== null && this.activeVehicle === 'none') {
          this.ambientPaCooldown -= dt;
          if (this.ambientPaCooldown <= 0 && !this.activeStationAnnouncement) {
            this.triggerStationAnnouncement(nearStIdx, 'ambient');
            this.ambientPaCooldown = 26;
          }
        } else {
          this.ambientPaCooldown = Math.min(this.ambientPaCooldown, 8);
        }
      }
    }

    // 3. Player, Boat & Vehicle Locomotion
    let moveSpeed = 0;
    this.currentTurnRate = 0;

    // 2B. Iceland Temporary Giant Player Transformation (disabled inside Underground Caves so camera stays inside caverns!)
    if (this.inUndergroundCave) {
      this.icelandState = {
        ...this.icelandState,
        inIceland: false,
        playerScale: 1.0,
        targetScale: 1.0,
        isGiant: false,
        transformProgress: 0,
        playerHeightMeters: 1.68,
      };
    } else {
      const effectiveScalePos =
        this.activeVehicle === 'none'
          ? { x: this.playerX, z: this.playerZ }
          : { x: 0, z: 10 }; // Riding vehicles outside Iceland stays normal scale
      this.icelandState = stepIcelandState(
        this.icelandState,
        effectiveScalePos.x,
        effectiveScalePos.z,
        dt
      );
      if (this.icelandState.inIceland !== this.prevInIceland) {
        this.prevInIceland = this.icelandState.inIceland;
        if (!this.icelandState.stayGiantThroughout) {
          if (this.icelandState.inIceland) {
            this.transportMode = 'walk';
            this.audio.playIcelandTransform(true);
            this.showNotice(
              `Entered Panimalai Iceland! Transforming into Giant Form (${GIANT_PLAYER_HEIGHT_M.toFixed(1)}m)`
            );
          } else {
            this.audio.playIcelandTransform(false);
            this.showNotice('Left Panimalai Iceland — Restoring normal scale (1.68m)');
          }
        }
      }
    }
    const scaleMetrics = getScaleGameplayMetrics(
      this.icelandState.playerScale,
      this.isSitting,
      this.transportMode === 'bicycle'
    );

    if (this.skyTaxi.playerOnboard) {
      this.isSwimming = false;
      this.playerX = this.skyTaxi.x;
      this.playerY = this.skyTaxi.y;
      this.playerZ = this.skyTaxi.z;
      this.playerHeading = this.skyTaxi.heading;
    } else if (this.mode === 'playing' && this.activeVehicle === 'none') {
      // Smoothly ramp raw WASD / joystick inputs so starts, stops, and diagonal turns feel silky & seamless
      const smoothMove = filterMovementInput(
        this.smoothLoco,
        combined.forward,
        combined.right,
        dt,
        this.heroState.isFlying
      );
      const hasMove = smoothMove.magnitude > 0.012 || combined.magnitude > 0.01;
      if (hasMove && this.isSitting) {
        this.isSitting = false;
        this.sittingSpot = null;
      }

      if (!this.isSitting) {
        const heroMul = computeHeroMovementMultipliers(this.heroState.activeHeroId);
        const heroSpec = this.heroState.activeHeroId
          ? getHeroById(this.heroState.activeHeroId)
          : null;

        // Tick hero ability timers
        if (this.heroState.powerCooldown > 0) {
          this.heroState.powerCooldown = Math.max(0, this.heroState.powerCooldown - dt);
        }
        if (this.heroState.attackAnimTimer > 0) {
          this.heroState.attackAnimTimer = Math.max(0, this.heroState.attackAnimTimer - dt);
        }
        if (this.heroState.secondaryTimer > 0) {
          this.heroState.secondaryTimer = Math.max(0, this.heroState.secondaryTimer - dt);
          if (this.heroState.secondaryTimer === 0) {
            this.heroState.energyShieldActive = false;
            this.heroState.detectiveVisionActive = false;
            this.heroState.spiderSenseActive = false;
          }
        }

        // Tick Hero Dodge & 360° Mid-Air Spin timers
        if (this.heroState.dodgeTimer > 0) {
          this.heroState.dodgeTimer = Math.max(0, this.heroState.dodgeTimer - dt);
          if (this.heroState.dodgeTimer <= 0) this.heroState.dodgeKind = 'none';
        }
        if (this.heroState.airTrickTimer > 0) {
          this.heroState.airTrickTimer = Math.max(0, this.heroState.airTrickTimer - dt);
          this.heroState.airTrickAngle += dt * Math.PI * 3.1;
          if (this.heroState.airTrickTimer <= 0) {
            this.heroState.airTrickKind = 'none';
            this.heroState.airTrickAngle = 0;
          }
        }
        // Step Physical Hydraulic Elevator ride DOWN / UP (NO instant teleporting!)
        if (this.homeVaultState.elevatorPhase !== 'idle') {
          const elStep = stepVaultElevator(this.homeVaultState, dt);
          this.homeVaultState = elStep.state;
          this.playerX = VAULT_ELEVATOR_POS.x;
          this.playerY = this.homeVaultState.elevatorY;
          this.playerZ = VAULT_ELEVATOR_POS.z;
          this.playerVx = 0;
          this.playerVz = 0;
          if (elStep.arrivedUnderground) {
            this.playerX = VAULT_SPAWN_POS.x;
            this.playerY = VAULT_SPAWN_POS.y;
            this.playerZ = VAULT_SPAWN_POS.z;
            this.playerHeading = VAULT_SPAWN_POS.heading;
            this.container.dataset.inHomeVault = 'true';
            this.audio.playStationChime();
            this.showNotice(
              'Arrived at 22m-Tall Secret Underground Base! Walk/drive up the 94m inclined ramp straight outside!'
            );
            this.emitHudSnapshot();
          } else if (elStep.arrivedSurface) {
            this.homeVaultWorld.chamberGroup.visible = false;
            this.setSurfaceGroupsVisible(true);
            this.scene.background = this.sceneBgColor;
            this.playerX = VAULT_HATCH_WORLD.x + 1.4;
            this.playerZ = VAULT_HATCH_WORLD.z;
            this.playerY = walkableHeightWithFloor(this.playerX, this.playerZ, 0.5);
            this.playerHeading = 0;
            this.container.dataset.inHomeVault = 'false';
            this.audio.playDoorChime();
            this.showNotice('Hydraulic Elevator arrived upstairs in En Illam Living Room!');
            this.snapThirdPersonCamera();
            this.emitHudSnapshot();
          }
        }
        // Branch 0: Deployable 3D Parachute Glide (works anywhere across the entire open world!)
        else if (
          this.parachuteState.active &&
          !this.inUndergroundCave &&
          !this.inUndergroundMetro &&
          !this.homeVaultState.inVault
        ) {
          this.isSwimming = false;
          const groundY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
          const pRes = stepParachuteGlide(
            this.parachuteState,
            this.playerX,
            this.playerY,
            this.playerZ,
            smoothMove.forward,
            smoothMove.right,
            this.camYaw,
            groundY,
            dt
          );
          this.playerX = pRes.x;
          this.playerY = pRes.y;
          this.playerZ = pRes.z;
          if (pRes.heading !== null) this.playerHeading = pRes.heading;
          this.parachuteState = pRes.state;
          moveSpeed = pRes.state.glideSpeed;
          if (pRes.landed) {
            this.audio.playLand(0.95);
            this.showNotice('Parachute Touchdown! Smooth landing!');
          }
        }
        // Branch A: Insomniac-Style Pendulum Spider-Man Web-Swinging + Auto-Re-Anchor Chain + Dynamic Speed FOV!
        else if (this.heroState.isWebSwinging && this.webSwingState.active) {
          const swingRes = stepWebSwingPhysics(
            this.webSwingState,
            this.playerX,
            this.playerY,
            this.playerZ,
            smoothMove.forward,
            smoothMove.right,
            this.camYaw,
            isSprinting,
            dt
          );
          const localMinY = Math.max(2.6, walkableHeightAt(swingRes.x, swingRes.z) + 2.6);
          this.playerX = swingRes.x;
          this.playerY = Math.max(localMinY, swingRes.y);
          this.playerZ = swingRes.z;
          this.playerHeading = swingRes.heading;
          this.webSwingState = swingRes.swing;
          this.playerVx = swingRes.swing.vx;
          this.playerVz = swingRes.swing.vz;
          this.heroState.flightSpeedKmh = Math.round(swingRes.speed * 3.6);
          moveSpeed = swingRes.speed;

          // Seamless Insomniac hand-swap auto-re-anchor when holding forward past the high apex!
          if (swingRes.shouldAutoReanchor && smoothMove.forward > 0.25) {
            this.webSwingState = startWebSwing(
              this.emptyWebAnchorState,
              this.playerX,
              this.playerY,
              this.playerZ,
              this.playerHeading,
              this.playerVx,
              this.playerVz,
              this.webSwingState.handSide,
              this.webSwingState.vy,
              this.heroState.swingComboCount
            );
            this.heroState.swingComboCount = this.webSwingState.comboCount;
            this.audio.playWebShoot();
          }
        }
        // Branch B: Long-Distance 3D Controlled Superhero Flight (Iron Man Classic / Advanced / Hulkbuster / Superman)
        else if (this.heroState.isFlying && heroSpec?.mobility.canFly) {
          this.isSwimming = false;
          const fwdX = -Math.sin(this.camYaw);
          const fwdZ = -Math.cos(this.camYaw);
          const rightX = Math.cos(this.camYaw);
          const rightZ = -Math.sin(this.camYaw);
          // Boosted long-distance supersonic superhero cruising speed!
          const flyCruise = (isSprinting ? 58.0 : 30.0) * heroMul.sprintSpeedMul;
          const targetVx = (fwdX * smoothMove.forward + rightX * smoothMove.right) * flyCruise;
          const targetVz = (fwdZ * smoothMove.forward + rightZ * smoothMove.right) * flyCruise;
          const flyRate = smoothMove.magnitude > 0.04 ? 5.6 : 4.2;
          const blend = 1 - Math.exp(-flyRate * dt);
          this.playerVx += (targetVx - this.playerVx) * blend;
          this.playerVz += (targetVz - this.playerVz) * blend;

          const ascend = this.keysHeld.has('Space') || this.skyAscendHeld;
          const descend =
            this.keysHeld.has('ControlLeft') ||
            this.keysHeld.has('ControlRight') ||
            this.keysHeld.has('KeyX') ||
            this.skyDescendHeld;
          const heroLookFly = computeLookToFlyVerticalRate(this.camPitch, smoothMove.forward, {
            neutralPitch: 0.14,
            deadzone: 0.08,
            maxClimbRate: isSprinting ? 30.0 : 21.0,
            maxDiveRate: isSprinting ? 28.0 : 19.0,
          });
          const targetVy = ascend
            ? 21.0
            : descend
            ? -18.5
            : heroLookFly.active
            ? heroLookFly.verticalRate
            : 0;
          const divingToLand = descend || heroLookFly.normalizedPitch < -0.35;
          this.heroState.flyVelY += (targetVy - this.heroState.flyVelY) * (1 - Math.exp(-5.8 * dt));

          let nextX = this.playerX + this.playerVx * dt;
          let nextZ = this.playerZ + this.playerVz * dt;
          if (this.homeVaultState.inVault) {
            const gateOpen = this.homeVaultState.exitGateProgress > 0.6;
            const houseOpen = this.homeVaultState.hatchOpenProgress > 0.45;
            const vRes = clampVaultPosition(nextX, nextZ, 1.35, gateOpen, houseOpen);
            this.playerX = vRes.x;
            this.playerZ = vRes.z;
            const floorY = vaultFloorYAt(this.playerX, this.playerZ);
            const maxY =
              this.playerY > -10.0 && this.playerZ > -36.0
                ? floorY + 3.8
                : VAULT_CEILING_Y - 2.2;
            this.playerY = Math.min(maxY, Math.max(floorY, this.playerY + this.heroState.flyVelY * dt));
            // Show outside daylight smoothly when flying up either exit ramp!
            const nearSurface = this.playerY > -9.5;
            this.setSurfaceGroupsVisible(nearSurface);
            this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);

            const houseExit = isExitingHouseSecretTunnelToSurface(
              this.playerX,
              this.playerZ,
              this.homeVaultState.hatchOpenProgress
            );
            if (houseExit) {
              this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
              this.setSurfaceGroupsVisible(true);
              this.scene.background = this.sceneBgColor;
              this.container.dataset.inHomeVault = 'false';
              this.audio.playStationChime();
              this.showNotice('Flew straight out of the Superhero House Secret Tunnel into open sky!');
              this.emitHudSnapshot();
            } else if (this.playerY <= floorY + 0.08 && divingToLand) {
              this.heroState.isFlying = false;
              this.heroState.flyVelY = 0;
              this.audio.playLand(heroSpec.mobility.heavyFootsteps ? 0.52 : 1.0);
            }
          } else {
            // Expanded 600m long-distance aerial flight corridor over the whole world & infinite ocean!
            const flyDist = Math.hypot(nextX, nextZ);
            if (flyDist > 600) {
              const s = 600 / flyDist;
              nextX *= s;
              nextZ *= s;
            }
            if (this.playerY < 18) {
              const resolved = resolvePlayerCollision(
                nextX,
                nextZ,
                this.playerX,
                this.playerZ,
                0.55,
                this.allColliders,
                this.playerY,
                true
              );
              this.playerX = resolved.x;
              this.playerZ = resolved.z;
            } else {
              this.playerX = nextX;
              this.playerZ = nextZ;
            }

            // Flying low straight through the open House Secret Tunnel Portal enters seamlessly!
            if (
              this.playerY < 4.4 &&
              isEnteringHouseSecretTunnelFromSurface(
                this.playerX,
                this.playerZ,
                this.homeVaultState.hatchOpenProgress
              )
            ) {
              this.homeVaultState = { ...this.homeVaultState, inVault: true };
              this.homeVaultWorld.chamberGroup.visible = true;
              this.container.dataset.inHomeVault = 'true';
              this.showNotice('Flew straight into the Superhero House Secret Tunnel → 1 KM Mega-Chamber!');
              this.emitHudSnapshot();
            }

            const floorY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
            this.playerY = Math.min(168, Math.max(floorY, this.playerY + this.heroState.flyVelY * dt));
            if (this.playerY <= floorY + 0.08 && divingToLand) {
              this.heroState.isFlying = false;
              this.heroState.flyVelY = 0;
              this.audio.playLand(heroSpec.mobility.heavyFootsteps ? 0.52 : 1.0);
            }
          }

          moveSpeed = Math.hypot(this.playerVx, this.playerVz);
          this.heroState.flightSpeedKmh = Math.round(moveSpeed * 3.6);
        }
        // Branch C: Standard Ground, Rooftop & Batman Cape Glide Locomotion
        else {
          const activeMode =
            this.icelandState.isGiant || this.isSwimming || this.heroState.activeHeroId
              ? 'walk'
              : this.transportMode;
          const spec = TRANSPORT_SPECS[activeMode];
          const swimSpeedFactor = this.isSwimming ? 0.72 : 1.0;
          const glideBonus = this.heroState.isGliding ? 1.85 : 1.0;
          const maxSpeed =
            (isSprinting ? spec.sprintSpeed * heroMul.sprintSpeedMul : spec.cruiseSpeed * heroMul.walkSpeedMul) *
            scaleMetrics.moveSpeedMultiplier *
            swimSpeedFactor *
            glideBonus;

          let targetVx = 0;
          let targetVz = 0;
          if (smoothMove.magnitude > 0.01) {
            const fwdX = -Math.sin(this.camYaw);
            const fwdZ = -Math.cos(this.camYaw);
            const rightX = Math.cos(this.camYaw);
            const rightZ = -Math.sin(this.camYaw);

            targetVx = (fwdX * smoothMove.forward + rightX * smoothMove.right) * maxSpeed;
            targetVz = (fwdZ * smoothMove.forward + rightZ * smoothMove.right) * maxSpeed;
          } else if (this.heroState.isGliding) {
            targetVx = Math.sin(this.playerHeading) * 11.5;
            targetVz = Math.cos(this.playerHeading) * 11.5;
          }

          const rate = smoothMove.magnitude > 0.01 ? spec.accel * 0.86 : spec.decel * 0.84;
          const blend = 1 - Math.exp(-rate * dt);
          this.playerVx += (targetVx - this.playerVx) * blend;
          this.playerVz += (targetVz - this.playerVz) * blend;

          const nextX = this.playerX + this.playerVx * dt;
          const nextZ = this.playerZ + this.playerVz * dt;
          if (this.homeVaultState.inVault) {
            const gateOpen = this.homeVaultState.exitGateProgress > 0.6;
            const houseOpen = this.homeVaultState.hatchOpenProgress > 0.45;
            const vRes = clampVaultPosition(nextX, nextZ, 1.15, gateOpen, houseOpen);
            this.playerX = vRes.x;
            this.playerZ = vRes.z;
            const rampY = vaultFloorYAt(this.playerX, this.playerZ);

            // Real seamless daylight visibility whenever climbing near the top of EITHER exit ramp!
            const nearSurface = rampY > -9.5;
            this.setSurfaceGroupsVisible(nearSurface);
            this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);

            // A. Real physical walk out through the open Superhero House Secret Tunnel Portal OR Interior Wall Door (ZERO teleport!)
            const houseExit = isExitingHouseSecretTunnelToSurface(
              this.playerX,
              this.playerZ,
              this.homeVaultState.hatchOpenProgress
            );
            if (houseExit) {
              this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
              this.setSurfaceGroupsVisible(true);
              this.scene.background = this.sceneBgColor;
              this.playerY = walkableHeightWithFloor(this.playerX, this.playerZ, rampY);
              this.container.dataset.inHomeVault = 'false';
              this.audio.playStationChime();
              this.showNotice(
                houseExit === 'living_room'
                  ? 'Walked straight through the Interior Secret Wall Door into En Illam Living Room!'
                  : 'Walked continuously up the Secret Tunnel straight out into your front yard!'
              );
              this.emitHudSnapshot();
            }
            // B. Real physical walk out through the open East Driving Ramp Crest (ZERO teleport!)
            else if (
              gateOpen &&
              this.playerX >= VAULT_SURFACE_DRIVE_EXIT.x - 0.5 &&
              Math.abs(this.playerZ) <= 5.6
            ) {
              this.homeVaultState = { ...this.homeVaultState, inVault: false, activeVaultCarId: null };
              this.setSurfaceGroupsVisible(true);
              this.scene.background = this.sceneBgColor;
              this.playerY = walkableHeightAt(this.playerX, this.playerZ);
              this.container.dataset.inHomeVault = 'false';
              this.audio.playStationChime();
              this.showNotice('Walked continuously up the 94m ramp straight out into daylight!');
              this.emitHudSnapshot();
            }
          } else if (this.inUndergroundMetro) {
            const mRes = clampUndergroundMetroPosition(nextX, nextZ, this.playerX, this.playerZ);
            this.playerX = mRes.x;
            this.playerZ = mRes.z;
          } else if (this.inUndergroundCave) {
            if (isPointInsideCaveWorld(nextX, nextZ)) {
              this.playerX = nextX;
              this.playerZ = nextZ;
            } else if (isPointInsideCaveWorld(nextX, this.playerZ)) {
              this.playerX = nextX;
            } else if (isPointInsideCaveWorld(this.playerX, nextZ)) {
              this.playerZ = nextZ;
            }
          } else {
            const resolved = resolvePlayerCollision(
              nextX,
              nextZ,
              this.playerX,
              this.playerZ,
              scaleMetrics.collisionRadius * (heroSpec?.mobility.heavyFootsteps ? 1.35 : 1.0),
              this.allColliders,
              this.playerY,
              true
            );
            this.playerX = resolved.x;
            this.playerZ = resolved.z;

            // Keep swimmer inside battered canal masonry walls when inside the sunken channel
            if (isInsideCanalDistrict(this.playerX, this.playerZ, 2, this.canalConfig)) {
              const wallClamped = resolveCanalWallCollision(
                this.playerX,
                this.playerY,
                this.playerZ,
                scaleMetrics.collisionRadius,
                this.canalConfig
              );
              this.playerX = wallClamped.x;
              this.playerZ = wallClamped.z;
            }

            // A. Real physical walk INTO the open Superhero House Secret Tunnel Portal (from outside yard OR En Illam Living Room — ZERO teleport!)
            if (
              isEnteringHouseSecretTunnelFromSurface(
                this.playerX,
                this.playerZ,
                this.homeVaultState.hatchOpenProgress
              )
            ) {
              this.homeVaultState = {
                ...this.homeVaultState,
                inVault: true,
              };
              this.homeVaultWorld.chamberGroup.visible = true;
              this.playerY = vaultFloorYAt(this.playerX, this.playerZ);
              this.container.dataset.inHomeVault = 'true';
              this.audio.playDoorChime();
              this.showNotice('Entering Superhero House Secret Tunnel! Walk down the ramp to the 1 KM Mega-Chamber!');
              this.emitHudSnapshot();
            }
            // B. Literal physical re-entry walking west into the East Surface Tunnel Portal Arch at (122, 0)!
            else if (isNearSurfaceTunnelMouth(this.playerX, this.playerZ) && this.playerVx < -0.5) {
              this.homeVaultState = {
                ...this.homeVaultState,
                inVault: true,
                exitGateOpen: true,
                exitGateProgress: 1,
              };
              this.homeVaultWorld.chamberGroup.visible = true;
              this.playerY = vaultFloorYAt(this.playerX, this.playerZ);
              this.container.dataset.inHomeVault = 'true';
              this.showNotice('Walking down the 94m inclined ramp into the Secret Underground Base!');
              this.emitHudSnapshot();
            }
          }

          const wasSwimming = this.isSwimming;
          const groundRefY = this.playerY - this.jumpState.offsetY;
          const groundY = this.homeVaultState.inVault
            ? vaultFloorYAt(this.playerX, this.playerZ)
            : this.inUndergroundMetro
              ? getUndergroundMetroFloorY(this.playerX, this.playerZ)
              : this.inUndergroundCave
                ? getCaveFloorHeightAt(this.playerX, this.playerZ)
                : walkableHeightWithFloor(this.playerX, this.playerZ, groundRefY);

          const effWaterLevel = getEffectiveWaterLevel(this.extremeWeatherState.floodLevel);
          const floodedHere =
            !this.inUndergroundCave &&
            !this.homeVaultState.inVault &&
            this.extremeWeatherState.floodLevel > WATER_LEVEL + 0.15 &&
            groundY < effWaterLevel - 0.14;
          const inCanalWaterHere =
            !this.inUndergroundCave &&
            !this.homeVaultState.inVault &&
            isInCanalWater(this.playerX, groundY, this.playerZ, this.canalConfig).inWater;
          const onWater =
            !this.inUndergroundCave &&
            !this.homeVaultState.inVault &&
            ((isSwimmableWaterAt(this.playerX, this.playerZ) && groundY < WATER_LEVEL - 0.12) ||
              floodedHere ||
              inCanalWaterHere);
          this.isSwimming = onWater;

          if (this.heroState.isGliding) {
            this.playerY = Math.max(groundY, this.playerY - 3.2 * dt);
            if (this.playerY <= groundY + 0.08) {
              this.heroState.isGliding = false;
              this.audio.playLand(0.95);
            }
          } else {
            const jumpStep = stepJumpState(this.jumpState, dt, {
              scale: this.icelandState.playerScale * Math.min(1.6, heroMul.jumpMul),
              transportMode: activeMode,
              canJump: this.mode === 'playing' && !this.isSitting,
            });
            this.jumpState = jumpStep.state;
            if (jumpStep.jumped) {
              this.audio.playJump(
                scaleMetrics.footstepPitchMultiplier * (heroSpec?.mobility.heavyFootsteps ? 0.55 : 1.0)
              );
            }
            if (jumpStep.landed) {
              if (onWater) {
                this.audio.playBoatSplash();
              } else {
                this.audio.playLand(
                  scaleMetrics.footstepPitchMultiplier * (heroSpec?.mobility.heavyFootsteps ? 0.5 : 1.0)
                );
              }
            }

            if (onWater) {
              this.transportMode = 'walk';
              const activeWaterLevel = inCanalWaterHere
                ? sampleCanalCrossSection(
                    worldToCanalLocal(this.playerX, this.playerZ).localZ,
                    this.canalConfig
                  ).waterSurfaceY
                : effWaterLevel;
              const waterSurfaceY = activeWaterLevel - 0.52 * this.icelandState.playerScale;
              const maxWaterDive = Math.min(
                18.5,
                Math.max(0, waterSurfaceY - (groundY + 0.85))
              );
              const diveKeyHeld =
                this.swimDiveHold === 1 ||
                this.keysHeld.has('KeyQ') ||
                this.keysHeld.has('KeyX') ||
                this.keysHeld.has('KeyC') ||
                this.keysHeld.has('ControlLeft') ||
                this.keysHeld.has('ControlRight');
              const surfaceKeyHeld =
                this.swimDiveHold === -1 ||
                this.keysHeld.has('Space') ||
                this.keysHeld.has('KeyE');
              const swimmingForward =
                combined.forward > 0.25 ||
                this.keysHeld.has('KeyW') ||
                this.keysHeld.has('ArrowUp');

              if (diveKeyHeld) {
                this.swimDiveDepth = Math.min(maxWaterDive, this.swimDiveDepth + 4.8 * dt);
              } else if (surfaceKeyHeld) {
                this.swimDiveDepth = Math.max(0, this.swimDiveDepth - 5.4 * dt);
              } else if (swimmingForward && this.camPitch > 0.36 && maxWaterDive > 0.4) {
                // Smooth look-down diving when swimming forward and pitching camera down!
                const diveRate = Math.min(4.2, (this.camPitch - 0.32) * 5.2);
                this.swimDiveDepth = Math.min(maxWaterDive, this.swimDiveDepth + diveRate * dt);
              } else if (swimmingForward && this.camPitch < -0.30 && this.swimDiveDepth > 0) {
                const riseRate = Math.min(4.8, (-this.camPitch - 0.26) * 5.6);
                this.swimDiveDepth = Math.max(0, this.swimDiveDepth - riseRate * dt);
              } else if (this.swimDiveDepth > maxWaterDive) {
                this.swimDiveDepth = maxWaterDive;
              }

              const minSwimY = groundY + 0.85;
              this.playerY = Math.max(
                minSwimY,
                waterSurfaceY - this.swimDiveDepth + (this.swimDiveDepth < 0.2 ? this.jumpState.offsetY : 0)
              );
              if (!wasSwimming) {
                this.audio.playBoatSplash();
                this.showNotice(
                  floodedHere
                    ? 'Swimming through Floodwater · Use WASD / Joystick to swim!'
                    : 'Swimming · Hold Q / X / C / Ctrl (or look down + W) to Dive Underwater · Space to Surface!'
                );
              }
            } else if (this.playerY > groundY + this.jumpState.offsetY + 0.35 && !this.jumpState.isAirborne) {
              this.swimDiveDepth = 0;
              // Smooth gravity drop off skyscrapers & high sky bridge
              this.playerY = Math.max(groundY, this.playerY - 18.0 * dt);
            } else {
              this.swimDiveDepth = 0;
              this.playerY = groundY + this.jumpState.offsetY;
            }
          }

          moveSpeed = Math.hypot(this.playerVx, this.playerVz);
          this.heroState.flightSpeedKmh = Math.round(moveSpeed * 3.6);
        }

        // Critically damped shortest-arc heading, smooth visual Y across stairs/curbs, and dynamic bank/lean for Player & Heroes!
        const hasHeadingTarget =
          this.parachuteState.active ||
          this.heroState.isWebSwinging ||
          moveSpeed > (this.heroState.isFlying ? 0.35 : 0.18);
        const desiredHeading =
          this.parachuteState.active || this.heroState.isWebSwinging
            ? this.playerHeading
            : moveSpeed > 0.18
              ? Math.atan2(this.playerVx, this.playerVz)
              : this.playerHeading;
        const turnSmooth = this.heroState.isFlying
          ? 0.115
          : this.transportMode === 'bicycle'
            ? 0.14
            : this.transportMode === 'skateboard'
              ? 0.115
              : 0.082;
        const locoVis = stepSmoothLocomotionVisuals(this.smoothLoco, {
          dt,
          physX: this.playerX,
          physY: this.playerY,
          physZ: this.playerZ,
          targetHeading: desiredHeading,
          hasHeadingTarget,
          speed: moveSpeed,
          verticalVel: this.heroState.isFlying ? this.heroState.flyVelY : this.jumpState.velocityY,
          isAirborne: this.jumpState.isAirborne,
          isFlying: this.heroState.isFlying,
          isGliding: this.heroState.isGliding,
          isWebSwinging: this.heroState.isWebSwinging,
          isHero: this.heroState.activeHeroId !== null,
          turnSmoothTime: turnSmooth,
        });
        this.playerHeading = locoVis.heading;
        this.currentTurnRate = locoVis.turnRate;
        this.smoothVisualY = locoVis.visualY;
        this.smoothBankRad = locoVis.bankRad;
        this.smoothPitchLeanRad = locoVis.pitchLeanRad;
        this.smoothFlightSurge = locoVis.flightSurgeBlend;
      } else {
        this.smoothVisualY = this.playerY;
      }
      this.lastMoveSpeed = moveSpeed;
      this.lastIsSprinting = isSprinting;
    } else if (this.activeVehicle === 'camper') {
      this.isSwimming = false;
      const braking = this.mode === 'playing' && this.keysHeld.has('Space');
      const steppedCamper = stepCamperState(
        { ...this.camperState, inVault: this.homeVaultState.inVault },
        this.mode === 'playing' ? combined.forward : 0,
        this.mode === 'playing' ? combined.right : 0,
        braking,
        this.homeVaultState.inVault ? [] : this.allColliders,
        dt
      );
      const camperTunnel = stepGenericVehicleVaultTunnel({
        x: steppedCamper.x,
        z: steppedCamper.z,
        heading: steppedCamper.heading,
        speed: steppedCamper.speed,
        inVault: this.homeVaultState.inVault,
        exitGateProgress: this.homeVaultState.exitGateProgress,
        hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
        margin: 1.75,
      });
      this.camperState = {
        ...steppedCamper,
        x: camperTunnel.x,
        z: camperTunnel.z,
        speed: camperTunnel.hitWall ? steppedCamper.speed * -0.18 : steppedCamper.speed,
        inVault: camperTunnel.inVault,
      };
      this.applyVehicleVaultTransition(
        'Olga Camper Van',
        camperTunnel.y,
        camperTunnel.enteredVault,
        camperTunnel.exitedToSurface
      );
      moveSpeed = Math.abs(this.camperState.speed);
      this.playerX = this.camperState.x;
      this.playerZ = this.camperState.z;
      this.playerY =
        (this.homeVaultState.inVault
          ? vaultFloorYAt(this.camperState.x, this.camperState.z)
          : walkableHeightAt(this.camperState.x, this.camperState.z)) + 0.65;
      this.playerHeading = this.camperState.heading;
    } else if (this.activeVehicle === 'safari_car') {
      this.isSwimming = false;
      const steppedCar = stepSafariCarState(
        { ...this.dinosaurIslandState.safariCar, inVault: this.homeVaultState.inVault },
        this.mode === 'playing' ? combined.forward : 0,
        this.mode === 'playing' ? combined.right : 0,
        isSprinting,
        this.dinosaurIslandState.wallsIntact,
        dt,
        this.homeVaultState.inVault ? undefined : isWaterAt
      );
      const carTunnel = stepGenericVehicleVaultTunnel({
        x: steppedCar.x,
        z: steppedCar.z,
        heading: steppedCar.heading,
        speed: steppedCar.speed,
        inVault: this.homeVaultState.inVault,
        exitGateProgress: this.homeVaultState.exitGateProgress,
        hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
        margin: 1.75,
      });
      const nextCar = {
        ...steppedCar,
        x: carTunnel.x,
        z: carTunnel.z,
        speed: carTunnel.hitWall ? steppedCar.speed * -0.18 : steppedCar.speed,
        inVault: carTunnel.inVault,
      };
      this.dinosaurIslandState = {
        ...this.dinosaurIslandState,
        safariCar: nextCar,
      };
      this.applyVehicleVaultTransition(
        'Jurassic Safari Cruiser',
        carTunnel.y,
        carTunnel.enteredVault,
        carTunnel.exitedToSurface
      );
      moveSpeed = Math.abs(nextCar.speed);
      this.playerX = nextCar.x;
      this.playerZ = nextCar.z;
      this.playerY =
        (this.homeVaultState.inVault
          ? vaultFloorYAt(nextCar.x, nextCar.z)
          : walkableHeightAt(nextCar.x, nextCar.z)) + 0.8;
      this.playerHeading = nextCar.heading;
    } else if (this.activeVehicle === 'boat' && this.activeBoatId) {
      this.isSwimming = false;
      const idx = this.boats.findIndex((b) => b.id === this.activeBoatId);
      if (idx >= 0) {
        const steppedBoat = stepBoatState(
          { ...this.boats[idx], inVault: this.homeVaultState.inVault },
          this.mode === 'playing' ? combined.forward : 0,
          this.mode === 'playing' ? combined.right : 0,
          isSprinting,
          dt
        );
        const boatTunnel = stepGenericVehicleVaultTunnel({
          x: steppedBoat.x,
          z: steppedBoat.z,
          heading: steppedBoat.heading,
          speed: steppedBoat.speed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.8,
        });
        this.boats[idx] = {
          ...steppedBoat,
          x: boatTunnel.x,
          z: boatTunnel.z,
          speed: boatTunnel.hitWall ? steppedBoat.speed * -0.18 : steppedBoat.speed,
          inVault: boatTunnel.inVault,
        };
        this.applyVehicleVaultTransition(
          steppedBoat.name,
          boatTunnel.y,
          boatTunnel.enteredVault,
          boatTunnel.exitedToSurface
        );
        const b = this.boats[idx];
        moveSpeed = Math.abs(b.speed);
        this.playerX = b.x;
        this.playerZ = b.z;
        this.playerY = this.homeVaultState.inVault
          ? vaultFloorYAt(b.x, b.z) + 0.55
          : Math.max(0.2, groundHeightAt(b.x, b.z) + 0.35);
        this.playerHeading = b.heading;
      }
    } else if (this.activeVehicle === 'train') {
      this.isSwimming = false;
      this.playerX = this.trainState.worldX;
      this.playerZ = this.trainState.worldZ;
      this.playerY = this.inUndergroundRoad ? UNDERGROUND_ROAD_FLOOR_Y + 1.6 : 1.6;
      this.playerHeading = this.trainState.heading;
      // Walk freely inside the passenger carriage aisle in Cabin Walk view!
      if (this.mode === 'playing' && this.trainViewMode === 'cabin') {
        const walkSpeed = 3.2;
        this.cabinWalkZ = THREE.MathUtils.clamp(
          this.cabinWalkZ + combined.forward * walkSpeed * dt,
          -4.6,
          4.6
        );
        this.cabinWalkX = THREE.MathUtils.clamp(
          this.cabinWalkX - combined.right * 1.4 * dt,
          -0.36,
          0.36
        );
      }
    } else if (this.activeVehicle === 'bus') {
      this.isSwimming = false;
      this.playerX = this.busState.worldX;
      this.playerZ = this.busState.worldZ;
      this.playerY =
        (this.inUndergroundRoad
          ? UNDERGROUND_ROAD_FLOOR_Y
          : this.homeVaultState.inVault
            ? vaultFloorYAt(this.busState.worldX, this.busState.worldZ)
            : walkableHeightAt(this.busState.worldX, this.busState.worldZ)) + 1.4;
      this.playerHeading = this.busState.heading;
    } else if (this.activeVehicle === 'sky_explorer') {
      this.isSwimming = false;
      const ascend =
        this.mode === 'playing' && (this.keysHeld.has('Space') || this.skyAscendHeld);
      const descend =
        this.mode === 'playing' &&
        (this.keysHeld.has('ControlLeft') ||
          this.keysHeld.has('ControlRight') ||
          this.keysHeld.has('KeyQ') ||
          this.skyDescendHeld);
      const steppedSky = stepSkyExplorerState(
        { ...this.skyExplorerState, inVault: this.homeVaultState.inVault },
        this.mode === 'playing' ? combined.forward : 0,
        this.mode === 'playing' ? combined.right : 0,
        ascend,
        descend,
        isSprinting,
        dt,
        this.inUndergroundRoad
          ? () => UNDERGROUND_ROAD_FLOOR_Y
          : this.homeVaultState.inVault
            ? vaultFloorYAt
            : undefined,
        this.inUndergroundRoad
          ? UNDERGROUND_ROAD_CEILING_Y - 2.6
          : this.homeVaultState.inVault
            ? VAULT_CEILING_Y - 2.4
            : undefined,
        this.camPitch
      );
      const skyTunnel =
        this.homeVaultState.inVault || steppedSky.y < 5.5
          ? stepGenericVehicleVaultTunnel({
              x: steppedSky.x,
              z: steppedSky.z,
              heading: steppedSky.heading,
              speed: steppedSky.forwardSpeed,
              inVault: this.homeVaultState.inVault,
              exitGateProgress: this.homeVaultState.exitGateProgress,
              hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
              margin: 1.85,
            })
          : null;
      this.skyExplorerState = skyTunnel
        ? {
            ...steppedSky,
            x: skyTunnel.x,
            z: skyTunnel.z,
            y: skyTunnel.enteredVault
              ? skyTunnel.y + 0.8
              : skyTunnel.inVault
              ? Math.max(skyTunnel.y + 0.65, Math.min(VAULT_CEILING_Y - 2.4, steppedSky.y))
              : steppedSky.y,
            inVault: skyTunnel.inVault,
          }
        : steppedSky;
      if (skyTunnel) {
        this.applyVehicleVaultTransition(
          'SSJ Tropical Sky Explorer',
          this.skyExplorerState.y,
          skyTunnel.enteredVault,
          skyTunnel.exitedToSurface
        );
      }
      moveSpeed = Math.abs(this.skyExplorerState.forwardSpeed);
      this.playerX = this.skyExplorerState.x;
      this.playerY = this.skyExplorerState.y;
      this.playerZ = this.skyExplorerState.z;
      this.playerHeading = this.skyExplorerState.heading;
    } else if (this.activeVehicle === 'orange_heli') {
      this.isSwimming = false;
      const ascend =
        this.mode === 'playing' && (this.keysHeld.has('Space') || this.skyAscendHeld);
      const descend =
        this.mode === 'playing' &&
        (this.keysHeld.has('ControlLeft') ||
          this.keysHeld.has('ControlRight') ||
          this.keysHeld.has('KeyQ') ||
          this.skyDescendHeld);
      const steppedHeli = stepOrangeHeliState(
        { ...this.orangeHeliState, inVault: this.homeVaultState.inVault },
        this.mode === 'playing' ? combined.forward : 0,
        this.mode === 'playing' ? combined.right : 0,
        ascend,
        descend,
        isSprinting,
        true,
        dt,
        this.inUndergroundRoad
          ? () => UNDERGROUND_ROAD_FLOOR_Y
          : this.homeVaultState.inVault
            ? vaultFloorYAt
            : undefined,
        this.inUndergroundRoad
          ? UNDERGROUND_ROAD_CEILING_Y - 2.8
          : this.homeVaultState.inVault
            ? VAULT_CEILING_Y - 2.8
            : undefined,
        this.camPitch
      );
      const heliTunnel =
        this.homeVaultState.inVault || steppedHeli.y < 5.5
          ? stepGenericVehicleVaultTunnel({
              x: steppedHeli.x,
              z: steppedHeli.z,
              heading: steppedHeli.heading,
              speed: steppedHeli.forwardSpeed,
              inVault: this.homeVaultState.inVault,
              exitGateProgress: this.homeVaultState.exitGateProgress,
              hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
              margin: 1.9,
            })
          : null;
      this.orangeHeliState = heliTunnel
        ? {
            ...steppedHeli,
            x: heliTunnel.x,
            z: heliTunnel.z,
            y: heliTunnel.enteredVault
              ? heliTunnel.y + 0.6
              : heliTunnel.inVault
              ? Math.max(heliTunnel.y + 0.1, Math.min(VAULT_CEILING_Y - 2.8, steppedHeli.y))
              : steppedHeli.y,
            inVault: heliTunnel.inVault,
          }
        : steppedHeli;
      if (heliTunnel) {
        this.applyVehicleVaultTransition(
          'SSJ Orange Rescue Helicopter',
          this.orangeHeliState.y,
          heliTunnel.enteredVault,
          heliTunnel.exitedToSurface
        );
      }
      moveSpeed = Math.abs(this.orangeHeliState.forwardSpeed);
      this.playerX = this.orangeHeliState.x;
      this.playerY = this.orangeHeliState.y;
      this.playerZ = this.orangeHeliState.z;
      this.playerHeading = this.orangeHeliState.heading;
    } else if (this.activeVehicle === 'dino_tour') {
      this.isSwimming = false;
      const ridingId = this.dinoIslandTourState.ridingVehicleId ?? 'tour_train';
      const rv = this.dinoIslandTourState.vehicles[ridingId];
      this.playerX = rv.x;
      this.playerZ = rv.z;
      this.playerY = Math.max(WATER_LEVEL + 0.4, walkableHeightAt(rv.x, rv.z)) + 1.35;
      this.playerHeading = rv.heading;
      moveSpeed = rv.speedKmh / 3.6;
    } else if (this.activeVehicle === 'batmobile') {
      this.isSwimming = false;
      const braking = this.mode === 'playing' && this.keysHeld.has('Space');
      const batStep = stepBatmobileState(
        this.batmobileState,
        this.mode === 'playing' ? combined.forward : 0,
        this.mode === 'playing' ? combined.right : 0,
        this.mode === 'playing' && isSprinting,
        braking,
        dt,
        this.homeVaultState.exitGateProgress,
        this.homeVaultState.hatchOpenProgress
      );
      this.batmobileState = batStep.state;
      moveSpeed = Math.abs(this.batmobileState.speed);
      this.playerX = this.batmobileState.x;
      this.playerY = this.batmobileState.y + 0.85;
      this.playerZ = this.batmobileState.z;
      this.playerHeading = this.batmobileState.heading;

      if (this.homeVaultState.inVault) {
        const nearSurface = this.batmobileState.y > -9.5;
        this.setSurfaceGroupsVisible(nearSurface);
        this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);
      }

      if (batStep.exitedToSurface && this.homeVaultState.inVault) {
        this.homeVaultState = { ...this.homeVaultState, inVault: false };
        this.setSurfaceGroupsVisible(true);
        this.batmobileWorld.group.visible = true;
        this.scene.background = this.sceneBgColor;
        this.container.dataset.inHomeVault = 'false';
        this.audio.playStationChime();
        this.showNotice('Drove The Tumbler Batmobile straight out of the Secret Tunnel into daylight!');
      } else if (batStep.enteredVault && !this.homeVaultState.inVault) {
        this.homeVaultState = { ...this.homeVaultState, inVault: true };
        this.homeVaultWorld.chamberGroup.visible = true;
        this.batmobileWorld.group.visible = true;
        this.container.dataset.inHomeVault = 'true';
        this.audio.playDoorChime();
        this.showNotice('Drove The Tumbler Batmobile straight into the Superhero House Secret Tunnel!');
      }
    } else if (this.activeVehicle === 'aetheria_v01') {
      this.isSwimming = false;
      const inFlightMode = this.aetheriaV01State.mode === 'flight';
      const inSubmarineMode = this.aetheriaV01State.mode === 'submarine';
      const in3DMode = inFlightMode || inSubmarineMode;
      const boostHeld = this.mode === 'playing' && isSprinting;
      this.aetheriaBoostActive = boostHeld;
      const ascendHeld =
        this.mode === 'playing' &&
        in3DMode &&
        (this.keysHeld.has('Space') || this.keysHeld.has('KeyR') || this.vtolVerticalAscend);
      const descendHeld =
        this.mode === 'playing' &&
        in3DMode &&
        (this.keysHeld.has('ControlLeft') ||
          this.keysHeld.has('ControlRight') ||
          this.keysHeld.has('KeyQ') ||
          this.vtolVerticalDescend);
      const braking = this.mode === 'playing' && !in3DMode && this.keysHeld.has('Space');
      const aethStep = stepAetheriaV01(
        this.aetheriaV01State,
        {
          forward: this.mode === 'playing' ? combined.forward : 0,
          turn: this.mode === 'playing' ? -combined.right : 0,
          ascend: ascendHeld,
          descend: descendHeld,
          boost: boostHeld,
          brake: braking,
          lookPitchRad: in3DMode ? this.camPitch : undefined,
        },
        dt,
        true,
        this.inUndergroundRoad,
        UNDERGROUND_ROAD_FLOOR_Y,
        UNDERGROUND_ROAD_CEILING_Y
      );
      moveSpeed = Math.abs(this.aetheriaV01State.speed);
      this.playerX = this.aetheriaV01State.x;
      this.playerY = this.aetheriaV01State.y + 0.85;
      this.playerZ = this.aetheriaV01State.z;
      this.playerHeading = this.aetheriaV01State.heading;

      if (this.homeVaultState.inVault) {
        const nearSurface = this.aetheriaV01State.y > -9.5;
        this.setSurfaceGroupsVisible(nearSurface);
        this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);
      }

      if (aethStep.exitedToSurface && this.homeVaultState.inVault) {
        this.homeVaultState = { ...this.homeVaultState, inVault: false };
        this.setSurfaceGroupsVisible(true);
        this.aetheriaV01World.group.visible = true;
        this.scene.background = this.sceneBgColor;
        this.container.dataset.inHomeVault = 'false';
        this.audio.playStationChime();
        this.showNotice('Drove AETHERIA V-01 out of the Secret Vault into open sky!');
      } else if (aethStep.enteredVault && !this.homeVaultState.inVault) {
        this.homeVaultState = { ...this.homeVaultState, inVault: true };
        this.homeVaultWorld.chamberGroup.visible = true;
        this.aetheriaV01World.group.visible = true;
        this.container.dataset.inHomeVault = 'true';
        this.audio.playDoorChime();
        this.showNotice('Drove AETHERIA V-01 into the Secret Underground Vault!');
      }
    } else if (this.activeVehicle === 'vault_car' && this.homeVaultState.activeVaultCarId) {
      this.isSwimming = false;
      const carIdx = this.homeVaultState.cars.findIndex(
        (c) => c.id === this.homeVaultState.activeVaultCarId
      );
      if (carIdx >= 0) {
        const braking = this.mode === 'playing' && this.keysHeld.has('Space');
        const stepRes = stepVaultCarState(
          this.homeVaultState.cars[carIdx],
          this.mode === 'playing' ? combined.forward : 0,
          this.mode === 'playing' ? combined.right : 0,
          this.mode === 'playing' && isSprinting,
          braking,
          dt,
          this.homeVaultState.exitGateProgress,
          this.homeVaultState.hatchOpenProgress
        );
        const nextCars = [...this.homeVaultState.cars];
        nextCars[carIdx] = stepRes.state;
        this.homeVaultState = { ...this.homeVaultState, cars: nextCars };
        moveSpeed = Math.abs(stepRes.state.speed);
        this.playerX = stepRes.state.x;
        this.playerY = stepRes.state.y + 0.85;
        this.playerZ = stepRes.state.z;
        this.playerHeading = stepRes.state.heading;

        if (this.homeVaultState.inVault) {
          const nearSurface = stepRes.state.y > -9.5;
          this.setSurfaceGroupsVisible(nearSurface);
          this.scene.background = nearSurface ? null : new THREE.Color(0x0b1220);
        }

        if (stepRes.exitedToSurface && this.homeVaultState.inVault) {
          this.homeVaultState = { ...this.homeVaultState, inVault: false };
          this.setSurfaceGroupsVisible(true);
          this.scene.background = this.sceneBgColor;
          this.container.dataset.inHomeVault = 'false';
          this.audio.playStationChime();
          const spec = getVaultCarSpec(stepRes.state.id);
          this.showNotice(`Drove ${spec.name} straight out of the Secret Tunnel into daylight!`);
        } else if (stepRes.enteredVault && !this.homeVaultState.inVault) {
          this.homeVaultState = { ...this.homeVaultState, inVault: true };
          this.homeVaultWorld.chamberGroup.visible = true;
          this.container.dataset.inHomeVault = 'true';
          this.audio.playDoorChime();
          const spec = getVaultCarSpec(stepRes.state.id);
          this.showNotice(`Drove ${spec.name} straight down into the Superhero House Secret Tunnel!`);
        }
      }
    } else if (this.activeVehicle === 'submarine') {
      this.isSwimming = false;
      const diveKey =
        this.keysHeld.has('ControlLeft') ||
        this.keysHeld.has('ControlRight') ||
        this.keysHeld.has('KeyX') ||
        this.keysHeld.has('KeyQ');
      const riseKey = this.keysHeld.has('Space');
      const diveDelta = this.submarineDiveHold !== 0 ? this.submarineDiveHold : diveKey ? 1 : riseKey ? -1 : 0;
      this.submarineState = stepSubmarineState(
        this.submarineState,
        {
          throttle: this.mode === 'playing' ? combined.forward : 0,
          steer: this.mode === 'playing' ? combined.right : 0,
          diveDelta: this.mode === 'playing' ? diveDelta : 0,
          boost: this.mode === 'playing' && isSprinting,
        },
        dt,
        isOceanAt
      );
      moveSpeed = Math.abs(this.submarineState.speed);
      this.playerX = this.submarineState.x;
      this.playerY = this.submarineState.y + 1.2;
      this.playerZ = this.submarineState.z;
      this.playerHeading = this.submarineState.heading;
      this.container.dataset.submarineDepth = this.submarineState.depth.toFixed(1);
    } else if (this.activeVehicle === 'airliner') {
      const ascend = this.keysHeld.has('Space') || this.skyAscendHeld;
      const descend =
        this.keysHeld.has('ControlLeft') ||
        this.keysHeld.has('ControlRight') ||
        this.keysHeld.has('KeyQ') ||
        this.keysHeld.has('KeyX') ||
        this.skyDescendHeld;
      this.airlinerState = stepAirlinerState(
        this.airlinerState,
        combined.forward,
        combined.right,
        ascend,
        descend,
        isSprinting,
        dt,
        this.inUndergroundRoad ? () => UNDERGROUND_ROAD_FLOOR_Y : walkableHeightAt,
        this.inUndergroundRoad ? UNDERGROUND_ROAD_CEILING_Y - 3.2 : 620,
        this.camPitch
      );
      this.playerX = this.airlinerState.x;
      this.playerY = this.airlinerState.y + 2.4;
      this.playerZ = this.airlinerState.z;
      this.playerHeading = this.airlinerState.heading;
      moveSpeed = Math.abs(this.airlinerState.speed);
    }

    // Step >1-Minute Ocean Water Snowman Jet Ski Rescue State Machine!
    const inOpenOceanSwim =
      this.mode === 'playing' &&
      this.activeVehicle === 'none' &&
      !this.inUndergroundCave &&
      !this.inUndergroundMetro &&
      !this.homeVaultState.inVault &&
      this.isSwimming &&
      isOceanAt(this.playerX, this.playerZ);

    const rescueOut = stepOceanSnowmanRescue(this.snowmanRescueState, {
      dt,
      inOceanWater: inOpenOceanSwim,
      playerX: this.playerX,
      playerZ: this.playerZ,
    });
    const prevRescuePhase = this.snowmanRescueState.phase;
    this.snowmanRescueState = rescueOut.state;
    if (this.snowmanRescueState.phase !== prevRescuePhase) {
      this.container.dataset.snowmanRescuePhase = this.snowmanRescueState.phase;
    }

    if (rescueOut.justTriggeredRescue) {
      this.audio.playStationChime();
      this.showNotice(
        'Over 30 seconds in ocean water! Rescue Snowman on a Jet Ski is speeding to save you and take you to Snowman Island!'
      );
      this.emitHudSnapshot();
    }
    if (rescueOut.overridePlayerPos) {
      this.playerX = rescueOut.overridePlayerPos.x;
      this.playerY = rescueOut.overridePlayerPos.y;
      this.playerZ = rescueOut.overridePlayerPos.z;
      this.playerHeading = rescueOut.overridePlayerPos.heading;
      this.playerVx = 0;
      this.playerVz = 0;
      this.isSwimming = false;
    }
    if (rescueOut.justArrivedAtIsland) {
      this.playerY = walkableHeightAt(this.playerX, this.playerZ);
      this.companionState.x = this.playerX - 1.6;
      this.companionState.z = this.playerZ + 1.2;
      this.companionState.y = this.playerY;
      this.companionState.activity = 'idle';
      this.audio.playStationChime();
      this.showNotice(
        'Rescued by the Snowman on Jet Ski! Welcome to the new Snowman Island!'
      );
      this.snapThirdPersonCamera();
      this.emitHudSnapshot();
    }

    // Step Snowman Multi-Transport Exact-Location Taxi Service (Cycle<->JetSki morph, Bus, Train, Sub, Aircraft, Combined!)
    if (this.snowmanTaxiState.phase !== 'idle') {
      const taxiOut = stepSnowmanTaxi(this.snowmanTaxiState, {
        dt,
        playerX: this.playerX,
        playerZ: this.playerZ,
      });
      this.snowmanTaxiState = taxiOut.state;
      this.container.dataset.snowmanTaxiPhase = this.snowmanTaxiState.phase;
      if (taxiOut.justMorphed) {
        this.audio.playIcelandTransform(true);
      }
      if (taxiOut.justPickedUp) {
        this.audio.playDoorChime();
        this.showNotice(this.snowmanTaxiState.statusMessage);
        this.emitHudSnapshot();
      }
      if (taxiOut.overridePlayerPos) {
        this.playerX = taxiOut.overridePlayerPos.x;
        this.playerY = taxiOut.overridePlayerPos.y;
        this.playerZ = taxiOut.overridePlayerPos.z;
        this.playerHeading = taxiOut.overridePlayerPos.heading;
        this.playerVx = 0;
        this.playerVz = 0;
        this.isSwimming = false;
        this.activeVehicle = 'none';
      }
      if (taxiOut.justArrived) {
        this.companionState.x = this.playerX - 1.8;
        this.companionState.z = this.playerZ + 1.4;
        this.companionState.y = Math.max(0.2, walkableHeightAt(this.companionState.x, this.companionState.z));
        this.audio.playStationChime();
        this.showNotice(this.snowmanTaxiState.statusMessage);
        this.snapThirdPersonCamera();
        this.emitHudSnapshot();
      }
    }
    this.snowmanTaxiWorld.update(this.snowmanTaxiState, this.elapsed, dt);

    // Step Flagship Expedition Vehicles (Safari Jeep, Gold/Wood VTOL, Sport & Pro Jet Skis) + Living 22-Species Wildlife Ecosystem
    if (this.mode !== 'paused') {
      const expInput = {
        forward: this.mode === 'playing' ? combined.forward : 0,
        turn: this.mode === 'playing' ? combined.right : 0,
        ascend:
          this.mode === 'playing' &&
          (this.vtolVerticalAscend || this.keysHeld.has('Space') || this.keysHeld.has('KeyR')),
        descend:
          this.mode === 'playing' &&
          (this.vtolVerticalDescend ||
            this.keysHeld.has('ControlLeft') ||
            this.keysHeld.has('ControlRight') ||
            this.keysHeld.has('KeyQ') ||
            this.keysHeld.has('KeyF')),
        brake: this.mode === 'playing' && this.keysHeld.has('Space'),
        boost: this.mode === 'playing' && isSprinting,
        cameraPitch: this.camPitch,
      };

      const jeepInVault = Boolean(this.safariJeepState.inVault);
      if (this.activeVehicle === 'safari_jeep' || Math.abs(this.safariJeepState.speed) > 0.02) {
        stepSafariJeep(
          this.safariJeepState,
          expInput,
          dt,
          this.weather,
          this.activeVehicle === 'safari_jeep',
          this.inUndergroundRoad && this.activeVehicle === 'safari_jeep'
            ? () => UNDERGROUND_ROAD_FLOOR_Y
            : jeepInVault
              ? vaultFloorYAt
              : undefined
        );
      }
      if (this.activeVehicle === 'safari_jeep' && !this.inUndergroundRoad) {
        const jeepTunnel = stepGenericVehicleVaultTunnel({
          x: this.safariJeepState.x,
          z: this.safariJeepState.z,
          heading: this.safariJeepState.heading,
          speed: this.safariJeepState.speed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.7,
        });
        this.safariJeepState.x = jeepTunnel.x;
        this.safariJeepState.z = jeepTunnel.z;
        this.safariJeepState.inVault = jeepTunnel.inVault;
        if (jeepTunnel.inVault) {
          this.safariJeepState.y = jeepTunnel.y;
        }
        if (jeepTunnel.hitWall) {
          this.safariJeepState.speed *= -0.18;
        }
        this.applyVehicleVaultTransition(
          '4×4 Safari Jeep',
          jeepTunnel.y,
          jeepTunnel.enteredVault,
          jeepTunnel.exitedToSurface
        );
      }

      const bikeInVault = Boolean(this.dirtBikeState.inVault);
      if (this.activeVehicle === 'dirt_bike_49cc' || Math.abs(this.dirtBikeState.speed) > 0.02 || !this.dirtBikeState.kickstandDown || this.dirtBikeState.wheelieAngle > 0.005) {
        const dirtBikeWheelieHeld =
          this.mode === 'playing' &&
          (this.dirtBikeManualWheelie ||
            this.keysHeld.has('Space') ||
            this.keysHeld.has('KeyQ') ||
            this.keysHeld.has('KeyF'));
        const dirtBikeBrakeHeld =
          this.mode === 'playing' &&
          (this.keysHeld.has('ControlLeft') || this.keysHeld.has('ControlRight'));
        stepDirtBike(
          this.dirtBikeState,
          {
            ...expInput,
            brake: dirtBikeBrakeHeld,
            rev: this.mode === 'playing' && (this.dirtBikeManualRev || this.keysHeld.has('KeyR')),
            wheelie: dirtBikeWheelieHeld,
          },
          dt,
          this.weather,
          this.activeVehicle === 'dirt_bike_49cc',
          this.elapsed,
          this.inUndergroundRoad && this.activeVehicle === 'dirt_bike_49cc'
            ? () => UNDERGROUND_ROAD_FLOOR_Y
            : bikeInVault
              ? vaultFloorYAt
              : undefined
        );
      }
      if (this.activeVehicle === 'dirt_bike_49cc' && !this.inUndergroundRoad) {
        const bikeTunnel = stepGenericVehicleVaultTunnel({
          x: this.dirtBikeState.x,
          z: this.dirtBikeState.z,
          heading: this.dirtBikeState.heading,
          speed: this.dirtBikeState.speed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.15,
        });
        this.dirtBikeState.x = bikeTunnel.x;
        this.dirtBikeState.z = bikeTunnel.z;
        this.dirtBikeState.inVault = bikeTunnel.inVault;
        if (bikeTunnel.inVault) {
          this.dirtBikeState.y = bikeTunnel.y;
        }
        if (bikeTunnel.hitWall) {
          this.dirtBikeState.speed *= -0.18;
        }
        this.applyVehicleVaultTransition(
          '49cc Petrol Dirt Bike',
          bikeTunnel.y,
          bikeTunnel.enteredVault,
          bikeTunnel.exitedToSurface
        );
      }

      const gliderInVault = Boolean(this.hoverGliderState.inVault);
      if (this.activeVehicle === 'hover_glider' || this.hoverGliderState.speed > 0.02 || !this.hoverGliderState.onGround) {
        stepHoverGlider(
          this.hoverGliderState,
          expInput,
          dt,
          this.elapsed,
          this.activeVehicle === 'hover_glider',
          this.inUndergroundRoad && this.activeVehicle === 'hover_glider'
            ? () => UNDERGROUND_ROAD_FLOOR_Y
            : gliderInVault
              ? vaultFloorYAt
              : undefined,
          this.inUndergroundRoad && this.activeVehicle === 'hover_glider'
            ? UNDERGROUND_ROAD_CEILING_Y - 2.0
            : gliderInVault
              ? VAULT_CEILING_Y - 2.0
              : undefined
        );
      }
      if (this.activeVehicle === 'hover_glider' && !this.inUndergroundRoad && (this.homeVaultState.inVault || this.hoverGliderState.y < 5.5)) {
        const gliderSpd = Math.hypot(this.hoverGliderState.vx, this.hoverGliderState.vz);
        const gliderVelHeading =
          gliderSpd > 0.2 ? Math.atan2(this.hoverGliderState.vx, this.hoverGliderState.vz) : this.hoverGliderState.heading;
        const gliderTunnel = stepGenericVehicleVaultTunnel({
          x: this.hoverGliderState.x,
          z: this.hoverGliderState.z,
          heading: gliderVelHeading,
          speed: gliderSpd,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.05,
        });
        this.hoverGliderState.x = gliderTunnel.x;
        this.hoverGliderState.z = gliderTunnel.z;
        this.hoverGliderState.inVault = gliderTunnel.inVault;
        if (gliderTunnel.enteredVault) {
          this.hoverGliderState.y = gliderTunnel.y + 0.72;
        } else if (gliderTunnel.inVault) {
          this.hoverGliderState.y = Math.max(
            gliderTunnel.y + 0.35,
            Math.min(VAULT_CEILING_Y - 2.0, this.hoverGliderState.y)
          );
        }
        this.applyVehicleVaultTransition(
          'Aero-Ti Hoverboard Glider',
          gliderTunnel.y,
          gliderTunnel.enteredVault,
          gliderTunnel.exitedToSurface
        );
      }

      const vtolInVault = Boolean(this.vtolState.inVault);
      if (this.activeVehicle === 'vtol_aircraft' || !this.vtolState.onGround || this.vtolState.speedKmh > 0.1) {
        stepVtolAircraft(
          this.vtolState,
          expInput,
          dt,
          this.elapsed,
          this.weather,
          this.activeVehicle === 'vtol_aircraft',
          this.inUndergroundRoad
            ? () => UNDERGROUND_ROAD_FLOOR_Y
            : vtolInVault
              ? vaultFloorYAt
              : undefined,
          this.inUndergroundRoad
            ? UNDERGROUND_ROAD_CEILING_Y - 2.8
            : vtolInVault
              ? VAULT_CEILING_Y - 2.6
              : undefined
        );
      }
      if (this.activeVehicle === 'vtol_aircraft' && (this.homeVaultState.inVault || this.vtolState.y < 5.5)) {
        const vtolSpeed = Math.hypot(this.vtolState.vx, this.vtolState.vz);
        const vtolVelHeading = vtolSpeed > 0.2 ? Math.atan2(this.vtolState.vx, this.vtolState.vz) : this.vtolState.heading;
        const vtolTunnel = stepGenericVehicleVaultTunnel({
          x: this.vtolState.x,
          z: this.vtolState.z,
          heading: vtolVelHeading,
          speed: vtolSpeed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.85,
        });
        this.vtolState.x = vtolTunnel.x;
        this.vtolState.z = vtolTunnel.z;
        this.vtolState.inVault = vtolTunnel.inVault;
        if (vtolTunnel.enteredVault) {
          this.vtolState.y = vtolTunnel.y + 0.6;
        } else if (vtolTunnel.inVault) {
          this.vtolState.y = Math.max(vtolTunnel.y, Math.min(VAULT_CEILING_Y - 2.6, this.vtolState.y));
        }
        this.applyVehicleVaultTransition(
          'Gold/Wood VTOL Aircraft',
          this.vtolState.y,
          vtolTunnel.enteredVault,
          vtolTunnel.exitedToSurface
        );
      }

      if (this.activeVehicle === 'jetski_sport' || Math.abs(this.sportJetSkiState.speed) > 0.02) {
        stepJetSki(
          this.sportJetSkiState,
          expInput,
          dt,
          this.elapsed,
          this.weather,
          this.activeVehicle === 'jetski_sport',
          this.sportJetSkiState.inVault ? vaultFloorYAt : undefined
        );
      }
      if (this.activeVehicle === 'jetski_sport') {
        const skiTunnel = stepGenericVehicleVaultTunnel({
          x: this.sportJetSkiState.x,
          z: this.sportJetSkiState.z,
          heading: this.sportJetSkiState.heading,
          speed: this.sportJetSkiState.speed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.3,
        });
        this.sportJetSkiState.x = skiTunnel.x;
        this.sportJetSkiState.z = skiTunnel.z;
        this.sportJetSkiState.inVault = skiTunnel.inVault;
        if (skiTunnel.inVault) {
          this.sportJetSkiState.y = skiTunnel.y + 0.14;
        }
        this.applyVehicleVaultTransition(
          'Sport Jet Ski 310X',
          skiTunnel.y,
          skiTunnel.enteredVault,
          skiTunnel.exitedToSurface
        );
      }

      if (this.activeVehicle === 'jetski_perf' || Math.abs(this.perfJetSkiState.speed) > 0.02) {
        stepJetSki(
          this.perfJetSkiState,
          expInput,
          dt,
          this.elapsed,
          this.weather,
          this.activeVehicle === 'jetski_perf',
          this.perfJetSkiState.inVault ? vaultFloorYAt : undefined
        );
      }
      if (this.activeVehicle === 'jetski_perf') {
        const skiTunnel = stepGenericVehicleVaultTunnel({
          x: this.perfJetSkiState.x,
          z: this.perfJetSkiState.z,
          heading: this.perfJetSkiState.heading,
          speed: this.perfJetSkiState.speed,
          inVault: this.homeVaultState.inVault,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          margin: 1.3,
        });
        this.perfJetSkiState.x = skiTunnel.x;
        this.perfJetSkiState.z = skiTunnel.z;
        this.perfJetSkiState.inVault = skiTunnel.inVault;
        if (skiTunnel.inVault) {
          this.perfJetSkiState.y = skiTunnel.y + 0.14;
        }
        this.applyVehicleVaultTransition(
          'Apex-K Pro Jet Ski',
          skiTunnel.y,
          skiTunnel.enteredVault,
          skiTunnel.exitedToSurface
        );
      }

      if (this.activeVehicle === 'hover_glider') {
        this.playerX = this.hoverGliderState.x;
        this.playerY = this.hoverGliderState.y + 0.9;
        this.playerZ = this.hoverGliderState.z;
        this.playerHeading = this.hoverGliderState.heading;
      } else if (this.activeVehicle === 'dirt_bike_49cc') {
        this.playerX = this.dirtBikeState.x;
        this.playerY = this.dirtBikeState.y + 0.9;
        this.playerZ = this.dirtBikeState.z;
        this.playerHeading = this.dirtBikeState.heading;
      } else if (this.activeVehicle === 'safari_jeep') {
        this.playerX = this.safariJeepState.x;
        this.playerY = this.safariJeepState.y + 1.05;
        this.playerZ = this.safariJeepState.z;
        this.playerHeading = this.safariJeepState.heading;
      } else if (this.activeVehicle === 'vtol_aircraft') {
        this.playerX = this.vtolState.x;
        this.playerY = this.vtolState.y + 1.15;
        this.playerZ = this.vtolState.z;
        this.playerHeading = this.vtolState.heading;
      } else if (this.activeVehicle === 'jetski_sport') {
        this.playerX = this.sportJetSkiState.x;
        this.playerY = this.sportJetSkiState.y + 0.55;
        this.playerZ = this.sportJetSkiState.z;
        this.playerHeading = this.sportJetSkiState.heading;
      } else if (this.activeVehicle === 'jetski_perf') {
        this.playerX = this.perfJetSkiState.x;
        this.playerY = this.perfJetSkiState.y + 0.55;
        this.playerZ = this.perfJetSkiState.z;
        this.playerHeading = this.perfJetSkiState.heading;
      }

      const hideExpeditionRider =
        this.cameraPerspective === 'cockpit' || this.cameraPerspective === 'first_person';
      this.expeditionVehiclesWorld.update({
        dt,
        elapsed: this.elapsed,
        jeep: this.safariJeepState,
        vtol: this.vtolState,
        sportJetSki: this.sportJetSkiState,
        perfJetSki: this.perfJetSkiState,
        dirtBike: this.dirtBikeState,
        dirtBikeOccupied: this.activeVehicle === 'dirt_bike_49cc',
        dirtBikeHideRider: hideExpeditionRider,
        hoverGlider: this.hoverGliderState,
        hoverGliderOccupied: this.activeVehicle === 'hover_glider',
        hoverGliderHideRider: hideExpeditionRider,
      });

      const activeVehicleSpeed =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.speedKmh
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.speedKmh
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.speedKmh
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.speedKmh
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.speedKmh
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.speedKmh
          : 0;

      // Wildlife disabled per user request to eliminate screen clutter & CPU/GPU draw-call overhead
      this.wildlifeEcosystemWorld.root.visible = false;
      this.wildlifeViewfinderTarget = null;

      // Dynamic Expedition Vehicle & Wildlife Spatial Web Audio
      const expAudioVehicle =
        this.activeVehicle === 'dirt_bike_49cc' ||
        this.activeVehicle === 'safari_jeep' ||
        this.activeVehicle === 'vtol_aircraft' ||
        this.activeVehicle === 'jetski_sport' ||
        this.activeVehicle === 'jetski_perf'
          ? this.activeVehicle
          : this.activeVehicle === 'hover_glider'
          ? 'vtol_aircraft'
          : 'none';
      const expThrottle =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.turbinePct / 100
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.throttle
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.throttle
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.throttle
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.throttle
          : Math.abs(expInput.forward);
      const expSurfaceInt =
        this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.dustIntensity
          : this.activeVehicle === 'safari_jeep'
          ? Math.max(this.safariJeepState.mudSplashIntensity, this.safariJeepState.dustIntensity)
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.sprayIntensity
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.sprayIntensity
          : 0;
      this.audio.updateExpeditionAudio({
        dt,
        vehicle: expAudioVehicle,
        speedKmh: activeVehicleSpeed,
        throttle: expThrottle,
        surfaceOrWaveIntensity: expSurfaceInt,
        nearestWildlifeSpecies: null,
        nearestWildlifeDistM: 999,
      });
    }

    // Step Live Underground Subway Train & Active Station Transit Timer
    if (this.inUndergroundMetro) {
      if (this.subwayRideTimer > 0) {
        this.subwayRideTimer -= dt;
        this.subwayState = {
          ...this.subwayState,
          trainX: Math.min(96, this.subwayState.trainX + 42 * dt),
        };
        if (this.subwayRideTimer <= 0 && this.subwayTargetStationId) {
          const arrived = getMetroStationById(this.subwayTargetStationId);
          this.metroStationId = arrived.id;
          this.subwayTargetStationId = null;
          this.subwayRidingTo = null;
          this.airportMetroWorld.setUndergroundStationVisual(arrived.id);
          this.subwayState = {
            ...createInitialSubwayTrainState(),
            trainX: 0,
            speed: 0,
            phase: 'stopped',
            doorOpen: 1,
            dwellTimer: 9.5,
            statusLabel: 'Arrived · Doors Open',
          };
          this.audio.playStationChime();
          this.showNotice(`Arrived at ${arrived.name}! Take the escalators up or click Exit to Surface`);
          this.emitHudSnapshot();
        }
      } else {
        this.subwayState = stepSubwayTrainState(this.subwayState, dt);
      }
    }

    // Auto walk-in Midnight Frontier Portal trigger at Night!
    if (this.midnightPortalCooldown > 0) {
      this.midnightPortalCooldown = Math.max(0, this.midnightPortalCooldown - dt);
    }
    if (
      this.mode === 'playing' &&
      !this.inUndergroundCave &&
      !this.inUndergroundMetro &&
      this.activeVehicle === 'none' &&
      isMidnightFrontierOpen(this.timeHours) &&
      this.midnightPortalCooldown <= 0
    ) {
      const distPortal = Math.hypot(
        this.playerX - MIDNIGHT_FRONTIER_PORTAL_POS.x,
        this.playerZ - MIDNIGHT_FRONTIER_PORTAL_POS.z
      );
      if (distPortal < 3.15) {
        this.midnightPortalCooldown = 6.0;
        this.audio.playIcelandTransform(true);
        this.callbacks.onModeChangeRequest('midnight_frontier');
      }
    }

    // 4. Region discovery & Scenic Spot discovery
    const currentRegion = getRegionAt(this.playerX, this.playerZ);
    if (this.mode === 'playing') {
      if (currentRegion !== this.lastRegionId) {
        this.lastRegionId = currentRegion;
        const rLabel = REGION_LABELS[currentRegion];
        const firstTime = recordRegionVisit(
          this.companionMemory,
          currentRegion,
          `${rLabel.name} (${rLabel.tamil})`
        );
        if (firstTime) {
          this.showNotice(`Entered ${rLabel.name} · ${rLabel.tamil}`);
        }
        this.speakCompanion(currentRegion);
      }

      for (const spot of SCENIC_SPOTS) {
        if (!this.discoveredSpots.has(spot.id)) {
          const d = Math.hypot(this.playerX - spot.x, this.playerZ - spot.z);
          if (d <= spot.radius) {
            this.discoveredSpots.add(spot.id);
            this.showNotice(`Scenic Discovery · ${spot.name} (${spot.jpName})`);
          }
        }
      }
    }

    if (this.noticeTimer > 0) {
      this.noticeTimer -= dt;
      if (this.noticeTimer <= 0) {
        this.recentNotice = null;
      }
    }

    // 5. Atmosphere, Dynamic Natural Rain Climate, Extreme Storm Simulation, Lighting, Sky, Architecture, Regions, Home, Vehicles
    if (this.mode === 'playing') {
      const playerInOcean = isOceanAt(this.playerX, this.playerZ);
      const playerOceanBiome = playerInOcean ? getOceanBiomeAt(this.playerX, this.playerZ).id : null;
      const climateStep = stepDynamicClimate(
        this.dynamicClimateState,
        dt,
        this.weather,
        playerInOcean,
        playerOceanBiome
      );
      if (climateStep.changed) {
        this.setWeather(climateStep.nextWeather, true);
        if (climateStep.notice) {
          this.showNotice(climateStep.notice);
        }
      }
    }
    this.extremeWeatherState = stepExtremeWeatherState(this.extremeWeatherState, this.weather, dt);
    if (this.extremeWeatherState.thunderTriggered && this.mode !== 'paused') {
      this.audio.playThunderClap(this.extremeWeatherState.thunderIntensity);
    }
    if (this.extremeWeatherState.tsunamiRoarTriggered && this.mode !== 'paused') {
      this.audio.playTsunamiRoar();
    }

    const palette = computeSkyPalette(this.timeHours, this.weather, this.season);
    const flash = this.extremeWeatherState.lightningFlash;
    const elev = palette.sunElevation;
    const az = palette.sunAzimuth;
    _sunDir.set(
      Math.cos(elev) * Math.sin(az),
      Math.sin(elev),
      Math.cos(elev) * Math.cos(az)
    ).normalize();

    this.sunLight.color.setRGB(
      Math.min(1, palette.sunColor.r + flash * 0.45),
      Math.min(1, palette.sunColor.g + flash * 0.52),
      Math.min(1, palette.sunColor.b + flash * 0.65)
    );
    this.sunLight.intensity = palette.sunIntensity + flash * 2.4;
    this.sunLight.position.set(
      this.playerX + _sunDir.x * 85,
      Math.max(12, _sunDir.y * 85),
      this.playerZ + _sunDir.z * 85
    );
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);

    // Automatically slide open the Superhero House Secret Tunnel exterior blast doors when approaching in ANY vehicle!
    if (
      !this.homeVaultState.hatchUnlocked &&
      isApproachingHouseTunnelExterior(this.playerX, this.playerZ)
    ) {
      this.homeVaultState = {
        ...this.homeVaultState,
        hatchUnlocked: true,
      };
    }

    // Step smooth sliding floor hatch & Secret Tunnel blast doors inside/beside En Illam
    this.homeVaultState = stepSecretHatchAnimation(this.homeVaultState, dt);

    if (this.homeVaultState.inVault) {
      const inMegaNow = isInsideMegaChamber(this.playerX, this.playerZ);
      this.sunLight.color.setHex(0xe2e8f0);
      this.sunLight.intensity = 1.45;
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x1e293b);
      this.hemiLight.intensity = 1.75;
      this.scene.environmentIntensity = 0.55;
      this.fog.color.setHex(0x0b1220);
      this.fog.density = inMegaNow ? 0.0014 : 0.0038;
    } else if (this.inUndergroundMetro) {
      this.sunLight.color.setHex(0xe0f2fe);
      this.sunLight.intensity = 1.25;
      this.hemiLight.color.setHex(0xbae6fd);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 1.55;
      this.scene.environmentIntensity = 0.45;
      this.fog.color.setHex(0x0b1322);
      this.fog.density = 0.0085;
    } else if (this.inUndergroundRoad) {
      // Crisp, warm architectural gallery lighting & dark slate cavern backdrop (zero surface sunset bleed!)
      this.sunLight.color.setHex(0xfffbeb);
      this.sunLight.intensity = 1.45;
      this.hemiLight.color.setHex(0xfff7ed);
      this.hemiLight.groundColor.setHex(0x334155);
      this.hemiLight.intensity = 1.65;
      this.scene.environmentIntensity = 0.45;
      this.sceneBgColor.setHex(0x0b1220);
      if (this.scene.background !== this.sceneBgColor) {
        this.scene.background = this.sceneBgColor;
      }
      this.skyWater.group.visible = false;
      this.fog.color.setHex(0x111a2c);
      this.fog.density = 0.0024;
    } else if (this.inUndergroundCave) {
      this.sunLight.color.setHex(0x88e6ff);
      this.sunLight.intensity = 1.15;
      this.hemiLight.color.setHex(0x74e0ff);
      this.hemiLight.groundColor.setHex(0x283e5e);
      this.hemiLight.intensity = 1.45;
      this.scene.environmentIntensity = 0.42;
      this.fog.color.setHex(0x0f253a);
      this.fog.density = 0.0052;
    } else {
      this.hemiLight.color.setRGB(
        Math.min(1, palette.hemiSky.r + flash * 0.4),
        Math.min(1, palette.hemiSky.g + flash * 0.48),
        Math.min(1, palette.hemiSky.b + flash * 0.62)
      );
      this.hemiLight.groundColor.setRGB(palette.hemiGround.r, palette.hemiGround.g, palette.hemiGround.b);
      this.hemiLight.intensity = palette.hemiIntensity + flash * 0.65;
      this.scene.environmentIntensity = Math.min(0.24, palette.environmentIntensity + flash * 0.14);

      const baseProfile =
        this.cachedQualityProfile ??
        resolveGraphicsProfile({
          quality: this.settings.graphicsQuality,
          isSoftwareGl: this.isSoftwareGl,
          devicePixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
          resolutionScale: this.settings.resolutionScale,
          dynamicDprScale: this.dynamicDprScale,
        });
      // Soften rim light & exposure cleanly at night so nighttime is calm & serene without glare
      this.rimLight.intensity = baseProfile.rimLightIntensity * (1 - palette.nightDarkness * 0.85);
      this.renderer.toneMappingExposure =
        baseProfile.toneMappingExposureBase *
        this.settings.brightness *
        (1 - palette.nightDarkness * 0.14);

      this.fog.color.setRGB(
        Math.min(1, palette.fogColor.r + flash * 0.2),
        Math.min(1, palette.fogColor.g + flash * 0.24),
        Math.min(1, palette.fogColor.b + flash * 0.32)
      );
      this.fog.density = palette.fogDensity;
    }

    _skyCol.setRGB(palette.horizon.r, palette.horizon.g, palette.horizon.b);
    _sunCol.setRGB(palette.sunColor.r, palette.sunColor.g, palette.sunColor.b);

    const trainDistToCrossing = Math.hypot(
      this.trainState.worldX - CROSSING_POINT.x,
      this.trainState.worldZ - CROSSING_POINT.z
    );
    const worldGlow = palette.worldLanternStrength;
    const trainGradeNow = sampleRailway(this.trainState.t).gradeType;
    const ridingTrainInSubwayTunnel =
      this.activeVehicle === 'train' && trainGradeNow === 'subway_tunnel';

    if (
      !this.inUndergroundCave &&
      !this.inUndergroundMetro &&
      !this.homeVaultState.inVault
    ) {
      // Underwater Ocean Atmosphere & Living 3-Ocean Marine Ecosystem (Coral Reef / Deep Trench / Arctic Ice Sea)
      const aetheriaSubmerged =
        !this.inUndergroundRoad &&
        this.activeVehicle === 'aetheria_v01' &&
        (this.aetheriaV01State.mode === 'submarine' || this.aetheriaV01State.submerged);
      const inOceanSurface = !this.inUndergroundRoad && isOceanAt(this.camera.position.x, this.camera.position.z);
      const inOceanZone =
        !this.inUndergroundRoad &&
        (inOceanSurface ||
          aetheriaSubmerged ||
          (this.isSwimming && this.swimDiveDepth > 0.22));
      this.underwaterAtmo = computeUnderwaterAtmosphere(
        this.camera.position.y,
        inOceanZone,
        palette.nightDarkness,
        WATER_LEVEL,
        this.camera.position.x,
        this.camera.position.z
      );
      const showMarineWorld =
        !this.inUndergroundRoad &&
        (inOceanZone ||
          this.underwaterAtmo.submerged ||
          this.activeVehicle === 'submarine' ||
          aetheriaSubmerged);
      this.underwaterOceanWorld.root.visible = showMarineWorld;
      const nearArcticSea = !this.inUndergroundRoad && this.playerX > 110 && this.playerZ < 120;
      this.underwaterOceanWorld.surfaceIceGroup.visible =
        !this.inUndergroundRoad && (nearArcticSea || this.playerY > 28);
      if (showMarineWorld) {
        if (this.mode !== 'paused') {
          const useAethSubPos = aetheriaSubmerged;
          stepMarineLifeActors(
            this.marineLifeActors,
            dt,
            this.elapsed,
            useAethSubPos ? this.aetheriaV01State.x : this.submarineState.x,
            useAethSubPos ? this.aetheriaV01State.y : this.submarineState.y,
            useAethSubPos ? this.aetheriaV01State.z : this.submarineState.z,
            this.activeVehicle === 'submarine' || useAethSubPos
          );
        }
        this.underwaterOceanWorld.update({
          elapsed: this.elapsed,
          dt,
          atmosphere: this.underwaterAtmo,
          actors: this.marineLifeActors,
          cameraX: this.camera.position.x,
          cameraY: this.camera.position.y,
          cameraZ: this.camera.position.z,
        });
      }

      if (this.inUndergroundRoad) {
        this.skyWater.group.visible = false;
        this.sceneBgColor.setHex(0x0b1220);
        if (this.scene.background !== this.sceneBgColor) {
          this.scene.background = this.sceneBgColor;
        }
        this.fog.color.setHex(0x111a2c);
        this.fog.density = 0.0024;
        this.audio.updateUnderwaterAmbience(0, 0, dt);
      } else if (this.underwaterAtmo.submerged) {
        this.skyWater.group.visible = false;
        this.sceneBgColor.setHex(this.underwaterAtmo.fogHex);
        this.fog.color.setHex(this.underwaterAtmo.fogHex);
        this.fog.density = this.underwaterAtmo.fogDensity;
        this.hemiLight.color.setHex(this.underwaterAtmo.ambientSkyHex);
        this.hemiLight.groundColor.setHex(this.underwaterAtmo.ambientGroundHex);
        this.hemiLight.intensity = 0.48 + this.underwaterAtmo.causticsStrength * 0.42;
        this.sunLight.intensity *= this.underwaterAtmo.sunIntensityScale;
        this.scene.environmentIntensity = 0.14;
        this.audio.updateUnderwaterAmbience(1.0, this.underwaterAtmo.depthM, dt);
      } else if (ridingTrainInSubwayTunnel) {
        this.skyWater.group.visible = false;
        this.sceneBgColor.setHex(0x0b1525);
        this.fog.color.setHex(0x0b1525);
        this.fog.density = 0.0085;
        this.hemiLight.color.setHex(0x7dd3fc);
        this.hemiLight.groundColor.setHex(0x1e293b);
        this.hemiLight.intensity = 0.65;
        this.sunLight.intensity = 0.12;
        this.scene.environmentIntensity = 0.12;
        this.audio.updateUnderwaterAmbience(0, 0, dt);
      } else {
        this.skyWater.group.visible = true;
        this.sceneBgColor.setRGB(palette.midSky.r, palette.midSky.g, palette.midSky.b);
        if (this.scene.background !== this.sceneBgColor) {
          this.scene.background = this.sceneBgColor;
        }
        if (inOceanSurface) {
          const oceanSurfaceOverlay = computeOceanSurfaceClimateOverlay(
            true,
            this.underwaterAtmo.biomeId,
            palette.nightDarkness
          );
          if (oceanSurfaceOverlay.blendStrength > 0.01) {
            this.oceanSurfaceFogCol.setHex(oceanSurfaceOverlay.fogTintHex);
            this.oceanSurfaceSkyCol.setHex(oceanSurfaceOverlay.skyTintHex);
            this.fog.color.lerp(this.oceanSurfaceFogCol, oceanSurfaceOverlay.blendStrength);
            this.fog.density *= oceanSurfaceOverlay.fogDensityMul;
            this.hemiLight.color.lerp(this.oceanSurfaceSkyCol, oceanSurfaceOverlay.blendStrength * 0.7);
            this.sunLight.intensity *= oceanSurfaceOverlay.sunIntensityMul;
          }
        }
        this.skyWater.update(
          this.elapsed,
          dt,
          palette,
          _sunDir,
          this.camera.position.x,
          this.camera.position.z,
          this.camera.far
        );
        this.audio.updateUnderwaterAmbience(0, 0, dt);
      }
      this.architecture.update({
        elapsed: this.elapsed,
        dt,
        timeHours: this.timeHours,
        lanternStrength: worldGlow,
        trainDistToCrossing,
      });
      this.nature.update(
        this.elapsed,
        dt,
        this.weather,
        palette.sunIntensity,
        currentRegion,
        this.playerX,
        this.playerZ,
        this.season
      );
      this.extremeWeather3D.update({
        elapsed: this.elapsed,
        dt,
        weather: this.weather,
        season: this.season,
        regionId: currentRegion,
        playerX: this.playerX,
        playerZ: this.playerZ,
        state: this.extremeWeatherState,
        sunDir: _sunDir,
        skyColor: _skyCol,
        fogColor: this.fog.color,
        fogDensity: this.fog.density,
      });

      const distToTrain = Math.hypot(
        this.playerX - this.trainState.worldX,
        this.playerZ - this.trainState.worldZ
      );
      const isNearOrRidingTrain =
        this.activeVehicle === 'train' || distToTrain < 78 || this.elapsed < 0.25;
      const isSteamVisible =
        this.activeVehicle === 'train' || distToTrain < 155 || this.elapsed < 0.25;
      const trainRegion = getRegionAt(this.trainState.worldX, this.trainState.worldZ);
      const trainTempC = computeEffectiveTemperatureC(
        this.season,
        this.weather,
        this.timeHours,
        trainRegion,
        this.manualTemperatureC
      );
      const undergroundTrainPose =
        this.inUndergroundRoad && this.activeVehicle === 'train' && this.undergroundRailState
          ? {
              leadX: this.undergroundRailState.x,
              leadY: UNDERGROUND_ROAD_FLOOR_Y,
              leadZ: this.undergroundRailState.z,
              leadHeading: this.undergroundRailState.heading,
              rearX: this.undergroundRailState.rearX,
              rearY: UNDERGROUND_ROAD_FLOOR_Y,
              rearZ: this.undergroundRailState.rearZ,
              rearHeading: this.undergroundRailState.rearHeading,
              speedMps: this.undergroundRailState.speed,
            }
          : null;
      this.trainRig.update(
        this.trainState,
        dt,
        palette.lanternStrength,
        this.timeHours,
        this.weather,
        this.season,
        isNearOrRidingTrain,
        trainTempC,
        _skyCol.getHex(),
        this.renderer.getPixelRatio(),
        isSteamVisible,
        palette.nightDarkness,
        undergroundTrainPose
      );

      const distToHome = Math.hypot(
        this.playerX - HOME_CENTER.x,
        this.playerZ - HOME_CENTER.z
      );
      this.personalHome.group.visible =
        !this.inUndergroundRoad &&
        (distToHome < 155 || this.heroState.isFlying || this.activeVehicle === 'airliner' || this.elapsed < 0.25);
      if (distToHome < 72 || this.elapsed < 0.25) {
        this.personalHome.applyHomeState(
          this.homeState,
          worldGlow,
          this.elapsed,
          this.homeVaultState.hatchOpenProgress
        );
      }

      // Emit real-time Kelvin V-wakes into the Gerstner Ocean Shader for moving boats, Jet Skis, submarine & swimmer
      for (let i = 0; i < this.boats.length; i++) {
        const boat = this.boats[i];
        if (boat.waterZone === 'ocean' && Math.abs(boat.speed) > 0.85) {
          this.regionsWorld.emitWatercraftWake(
            `boat_${boat.id}`,
            boat.x,
            boat.z,
            boat.heading,
            boat.speed,
            boat.id === 'sovereign_ship' ? 6.4 : 3.2,
            dt
          );
        }
      }
      if (Math.abs(this.sportJetSkiState.speed) > 0.85) {
        this.regionsWorld.emitWatercraftWake(
          'jetski_sport',
          this.sportJetSkiState.x,
          this.sportJetSkiState.z,
          this.sportJetSkiState.heading,
          this.sportJetSkiState.speed,
          2.2,
          dt
        );
      }
      if (Math.abs(this.perfJetSkiState.speed) > 0.85) {
        this.regionsWorld.emitWatercraftWake(
          'jetski_perf',
          this.perfJetSkiState.x,
          this.perfJetSkiState.z,
          this.perfJetSkiState.heading,
          this.perfJetSkiState.speed,
          2.3,
          dt
        );
      }
      if (this.submarineState.depth < 2.2 && Math.abs(this.submarineState.speed) > 0.85) {
        this.regionsWorld.emitWatercraftWake(
          'submarine',
          this.submarineState.x,
          this.submarineState.z,
          this.submarineState.heading,
          this.submarineState.speed,
          4.2,
          dt
        );
      }
      if (this.aetheriaV01State.onWater && Math.abs(this.aetheriaV01State.speed) > 0.85) {
        this.regionsWorld.emitWatercraftWake(
          'aetheria_v01',
          this.aetheriaV01State.x,
          this.aetheriaV01State.z,
          this.aetheriaV01State.heading,
          this.aetheriaV01State.speed,
          3.4,
          dt
        );
      }
      if (this.isSwimming && isOceanAt(this.playerX, this.playerZ)) {
        const swimSpd = Math.hypot(this.playerVx, this.playerVz);
        if (swimSpd > 0.9) {
          this.regionsWorld.emitWatercraftWake(
            'player_swim',
            this.playerX,
            this.playerZ,
            this.playerHeading,
            swimSpd,
            1.8,
            dt
          );
        }
      }

      this.regionsWorld.update(
        this.elapsed,
        dt,
        _sunDir,
        _skyCol,
        _sunCol,
        worldGlow,
        this.campingState,
        this.playerX,
        this.playerZ,
        this.weather
      );
      this.sakuraTunnelChannelWorld.update(dt, this.elapsed, worldGlow);
      this.stepChunkStreaming();
      const distToSkyBridge = Math.hypot(
        this.playerX - ADVENTURE_BRIDGE_MID_X,
        this.playerZ - ADVENTURE_BRIDGE_Z
      );
      const showSkyBridge =
        this.playerY > 22 ||
        this.heroState.isFlying ||
        this.activeVehicle === 'airliner' ||
        this.activeVehicle === 'sky_explorer' ||
        distToSkyBridge < 290 ||
        this.elapsed < 0.25;
      this.adventureSkyBridgeWorld.group.visible = showSkyBridge;
      if (showSkyBridge) {
        this.adventureSkyBridgeWorld.update(this.elapsed, worldGlow);
      }
      if (this.inUndergroundRoad || this.elapsed < 0.25 || this.frameStepCounter % 2 === 0) {
        this.undergroundRoadWorld.update(this.elapsed);
      }

      // Notify player immediately when their on-demand Trackside Train Call arrives anywhere on the track!
      if (this.trainState.callTarget?.arrived && !this.prevTrainCallArrived) {
        this.prevTrainCallArrived = true;
        this.audio.playStationChime();
        this.audio.playDoorChime();
        this.showNotice(
          `Dreamline Express DL-402 arrived at ${this.trainState.callTarget.label}! Press E to board`
        );
        this.emitHudSnapshot();
      }

      // Tri-Modal Underground Path (Land · Rail · Air) physics & seamless surface/underground portal transitions
      if (this.undergroundPortalCooldown > 0) {
        this.undergroundPortalCooldown = Math.max(0, this.undergroundPortalCooldown - dt);
      }
      if (this.inUndergroundRoad) {
        this.isSwimming = false;
        const domain = getUndergroundVehicleDomain(this.activeVehicle);
        if (this.activeVehicle === 'train' && this.undergroundRailState) {
          this.playerX = this.undergroundRailState.x;
          this.playerY = UNDERGROUND_ROAD_FLOOR_Y + 1.6;
          this.playerZ = this.undergroundRailState.z;
          this.playerHeading = this.undergroundRailState.heading;
        } else if (this.activeVehicle === 'airliner') {
          const ac = clampAirVehicleToUndergroundPath(
            this.airlinerState.x,
            this.airlinerState.y,
            this.airlinerState.z,
            3.6,
            1.6,
            3.2
          );
          this.airlinerState.x = ac.x;
          this.airlinerState.y = ac.y;
          this.airlinerState.z = ac.z;
          this.airlinerState.altitudeM = Math.max(0, ac.y - UNDERGROUND_ROAD_FLOOR_Y);
          this.playerX = ac.x;
          this.playerY = ac.y + 2.4;
          this.playerZ = ac.z;
        } else if (this.activeVehicle === 'sky_explorer') {
          const ac = clampAirVehicleToUndergroundPath(
            this.skyExplorerState.x,
            this.skyExplorerState.y,
            this.skyExplorerState.z,
            2.4,
            1.2,
            2.6
          );
          this.skyExplorerState.x = ac.x;
          this.skyExplorerState.y = ac.y;
          this.skyExplorerState.z = ac.z;
          this.skyExplorerState.altitudeM = Math.max(0, ac.y - UNDERGROUND_ROAD_FLOOR_Y);
          this.playerX = ac.x;
          this.playerY = ac.y;
          this.playerZ = ac.z;
        } else if (this.activeVehicle === 'orange_heli') {
          const ac = clampAirVehicleToUndergroundPath(
            this.orangeHeliState.x,
            this.orangeHeliState.y,
            this.orangeHeliState.z,
            2.6,
            1.2,
            2.8
          );
          this.orangeHeliState.x = ac.x;
          this.orangeHeliState.y = ac.y;
          this.orangeHeliState.z = ac.z;
          this.orangeHeliState.altitudeM = Math.max(0, ac.y - UNDERGROUND_ROAD_FLOOR_Y);
          this.playerX = ac.x;
          this.playerY = ac.y;
          this.playerZ = ac.z;
        } else if (this.activeVehicle === 'vtol_aircraft') {
          const ac = clampAirVehicleToUndergroundPath(
            this.vtolState.x,
            this.vtolState.y,
            this.vtolState.z,
            2.8,
            0.4,
            2.8
          );
          this.vtolState.x = ac.x;
          this.vtolState.y = ac.y;
          this.vtolState.z = ac.z;
          this.vtolState.aglM = Math.max(0, ac.y - UNDERGROUND_ROAD_FLOOR_Y);
          this.playerX = ac.x;
          this.playerY = ac.y;
          this.playerZ = ac.z;
        } else if (this.activeVehicle === 'aetheria_v01') {
          const isFlyingAeth =
            this.aetheriaV01State.mode === 'flight' ||
            this.aetheriaV01State.mode === 'transforming_to_flight' ||
            this.aetheriaV01State.mode === 'transforming_to_ground';
          const ac = clampAirVehicleToUndergroundPath(
            this.aetheriaV01State.x,
            isFlyingAeth ? this.aetheriaV01State.y : UNDERGROUND_ROAD_FLOOR_Y,
            this.aetheriaV01State.z,
            2.0,
            isFlyingAeth ? 0.6 : 0,
            2.6
          );
          this.aetheriaV01State.x = ac.x;
          this.aetheriaV01State.z = ac.z;
          this.aetheriaV01State.y = isFlyingAeth ? ac.y : UNDERGROUND_ROAD_FLOOR_Y;
          this.playerX = ac.x;
          this.playerY = this.aetheriaV01State.y + 0.85;
          this.playerZ = ac.z;
        } else if (this.activeVehicle === 'hover_glider') {
          const ac = clampAirVehicleToUndergroundPath(
            this.hoverGliderState.x,
            this.hoverGliderState.y,
            this.hoverGliderState.z,
            1.6,
            0.45,
            2.0
          );
          this.hoverGliderState.x = ac.x;
          this.hoverGliderState.y = ac.y;
          this.hoverGliderState.z = ac.z;
          this.playerX = ac.x;
          this.playerY = ac.y;
          this.playerZ = ac.z;
        } else {
          const clamped = clampToUndergroundRoad(this.playerX, this.playerZ, 1.45);
          this.playerX = clamped.x;
          this.playerZ = clamped.z;
          this.playerY = UNDERGROUND_ROAD_FLOOR_Y;
          if (this.activeVehicle === 'safari_jeep') {
            this.safariJeepState.x = clamped.x;
            this.safariJeepState.z = clamped.z;
            this.safariJeepState.y = UNDERGROUND_ROAD_FLOOR_Y;
          } else if (this.activeVehicle === 'dirt_bike_49cc') {
            this.dirtBikeState.x = clamped.x;
            this.dirtBikeState.z = clamped.z;
            this.dirtBikeState.y = UNDERGROUND_ROAD_FLOOR_Y;
          } else if (this.activeVehicle === 'batmobile') {
            this.batmobileState.x = clamped.x;
            this.batmobileState.z = clamped.z;
            this.batmobileState.y = UNDERGROUND_ROAD_FLOOR_Y;
          } else if (this.activeVehicle === 'camper') {
            this.camperState.x = clamped.x;
            this.camperState.z = clamped.z;
          } else if (this.activeVehicle === 'safari_car') {
            this.dinosaurIslandState.safariCar.x = clamped.x;
            this.dinosaurIslandState.safariCar.z = clamped.z;
          } else if (this.activeVehicle === 'bus') {
            this.busState.worldX = clamped.x;
            this.busState.worldZ = clamped.z;
          }
        }
        // Arm automatic portal exit ONLY once player moves > 9.5m clear of the entry portal arch,
        // preventing accidental auto-ejection while standing still or turning around at entry!
        const nearestExitCheck = findPortalNearUndergroundExit(this.playerX, this.playerZ, 9.5);
        if (!nearestExitCheck) {
          this.undergroundExitArmed = true;
        }
        if (this.undergroundPortalCooldown <= 0 && this.undergroundExitArmed) {
          const exitRadius = domain === 'air' ? 8.2 : domain === 'rail' ? 7.2 : 5.8;
          const exitPortal = findPortalNearUndergroundExit(this.playerX, this.playerZ, exitRadius);
          if (exitPortal) {
            this.exitUndergroundRoad(exitPortal.id);
          }
        }
      } else if (
        this.undergroundPortalCooldown <= 0 &&
        !this.homeVaultState.inVault &&
        !this.inUndergroundCave &&
        !this.inUndergroundMetro
      ) {
        const domain = getUndergroundVehicleDomain(this.activeVehicle);
        const isAir = domain === 'air';
        const isRail = domain === 'rail';
        const surfacePortal = findPortalNearSurface3D(
          this.playerX,
          this.playerY,
          this.playerZ,
          isAir ? 10.5 : isRail ? 9.5 : 6.4,
          isAir ? 19.0 : 5.5,
          walkableHeightAt
        );
        if (surfacePortal) {
          if (isVehicleAllowedInUndergroundRoad(this.activeVehicle)) {
            this.enterUndergroundRoad(surfacePortal.id);
          } else {
            this.undergroundPortalCooldown = 2.5;
            this.showNotice(
              'Water vehicles cannot enter the Underground Path — switch to any Land, Rail, or Air vehicle!'
            );
          }
        }
      }

      if (this.inUndergroundRoad) {
        this.sceneBgColor.setHex(0x0b1220);
        if (this.activeVehicle === 'bus') {
          this.vehiclesWorld.group.visible = true;
          this.vehiclesWorld.syncBus(this.busState, this.elapsed, 0.95);
          const surfaceBusY = walkableHeightWithFloor(
            this.busState.worldX,
            this.busState.worldZ,
            groundHeightAt(this.busState.worldX, this.busState.worldZ)
          );
          this.vehiclesWorld.group.position.y = UNDERGROUND_ROAD_FLOOR_Y - surfaceBusY;
        } else {
          this.vehiclesWorld.group.position.y = 0;
        }
        if (this.activeVehicle === 'camper') {
          this.enchantedForest.group.visible = true;
          this.enchantedForest.setCamperOnlyVisible(true);
          this.enchantedForest.update(this.camperState, this.elapsed, dt, this.playerX, this.playerZ, 0.95);
          this.enchantedForest.group.position.y =
            UNDERGROUND_ROAD_FLOOR_Y - groundHeightAt(this.camperState.x, this.camperState.z);
        } else {
          this.enchantedForest.group.position.y = 0;
        }
        if (this.activeVehicle === 'safari_car') {
          this.dinosaurIslandWorld.group.visible = true;
          this.dinosaurIslandWorld.setSafariCarOnlyVisible(true);
          this.dinosaurIslandWorld.update(this.dinosaurIslandState, this.elapsed, dt, 0.95);
          const surfaceCarY = Math.max(
            WATER_LEVEL + 0.15,
            groundHeightAt(this.dinosaurIslandState.safariCar.x, this.dinosaurIslandState.safariCar.z)
          );
          this.dinosaurIslandWorld.group.position.y = UNDERGROUND_ROAD_FLOOR_Y - surfaceCarY;
        } else {
          this.dinosaurIslandWorld.group.position.y = 0;
        }
      } else {
        if (this.vehiclesWorld.group.position.y !== 0) {
          this.vehiclesWorld.group.position.y = 0;
        }
        if (this.enchantedForest.group.position.y !== 0) {
          this.enchantedForest.group.position.y = 0;
        }
        if (this.dinosaurIslandWorld.group.position.y !== 0) {
          this.dinosaurIslandWorld.group.position.y = 0;
        }
        this.vehiclesWorld.syncBus(this.busState, this.elapsed, worldGlow);
        this.vehiclesWorld.syncBoats(this.boats, this.elapsed);

        const distToForest = Math.hypot(
          this.playerX - ENCHANTED_FOREST_CENTER.x,
          this.playerZ - ENCHANTED_FOREST_CENTER.z
        );
        const distToCamper = Math.hypot(
          this.playerX - this.camperState.x,
          this.playerZ - this.camperState.z
        );
        this.enchantedForest.group.visible =
          this.activeVehicle === 'camper' ||
          distToForest < 175 ||
          distToCamper < 110 ||
          this.heroState.isFlying ||
          this.elapsed < 0.25;
        if (
          this.activeVehicle === 'camper' ||
          distToForest < 155 ||
          distToCamper < 95 ||
          this.elapsed < 0.25
        ) {
          this.enchantedForest.update(
            this.camperState,
            this.elapsed,
            dt,
            this.playerX,
            this.playerZ,
            worldGlow
          );
        }

        const isFireflyWindow = this.timeHours <= 6.2 || this.timeHours >= 17.2;
        if (isFireflyWindow) {
          this.firefliesWorld.update(
            this.elapsed,
            dt,
            this.timeHours,
            this.weather,
            this.renderer.getPixelRatio()
          );
        } else {
          this.firefliesWorld.group.visible = false;
        }

        this.wildlifeWorld.group.visible = false;
        const throttleSecondary = this.avgFrameMs > 21 && this.frameStepCounter % 2 === 1;
        if (this.birdFlockingWorld.group.visible && !throttleSecondary) {
          const flockStats = this.birdFlockingWorld.update(
            this.elapsed,
            this.avgFrameMs > 21 ? dt * 2 : dt,
            this.timeHours,
            this.weather,
            this.season,
            this.playerX,
            this.playerZ
          );
          if (flockStats.activeFlocks !== this.lastFlockCountAttr) {
            this.lastFlockCountAttr = flockStats.activeFlocks;
            this.container.dataset.flockCount = String(flockStats.activeFlocks);
          }
          if (flockStats.activeBirds !== this.lastFlockBirdsAttr) {
            this.lastFlockBirdsAttr = flockStats.activeBirds;
            this.container.dataset.flockBirds = String(flockStats.activeBirds);
          }
        }
        if (!throttleSecondary) {
          this.peopleSystem.update(this.elapsed, this.avgFrameMs > 21 ? dt * 2 : dt, this.playerX, this.playerZ);
        }

        // Live 3D Navigation Guide
        if (this.navTarget) {
          const navState = computeNavigationState(
            this.playerX,
            this.playerZ,
            this.playerHeading,
            this.navTarget
          );
          if (navState.arrived) {
            const arrivedName = this.navTarget.label;
            this.navTarget = null;
            this.navigationGuide.update(this.playerX, this.playerY, this.playerZ, null, this.elapsed);
            this.audio.playStationChime();
            this.showNotice(`Arrived at ${arrivedName}!`);
          } else {
            this.navigationGuide.update(
              this.playerX,
              this.playerY,
              this.playerZ,
              this.navTarget,
              this.elapsed
            );
          }
        } else {
          this.navigationGuide.update(this.playerX, this.playerY, this.playerZ, null, this.elapsed);
        }

        this.midnightPortal.update(this.timeHours, this.elapsed);

        // Zone-based distance culling & distant update skipping for far biomes & offshore islands
        const isHighAltitude =
          this.heroState.isFlying ||
          this.activeVehicle === 'airliner' ||
          this.activeVehicle === 'sky_explorer';
        const distToAvs = Math.hypot(
          this.playerX - AVS_SNOW_HOUSE_CENTER.x,
          this.playerZ - AVS_SNOW_HOUSE_CENTER.z
        );
        this.avsSnowHouse.group.visible = isHighAltitude || distToAvs < 185;
        this.frozenKingdom.surfaceGroup.visible = isHighAltitude || distToAvs < 210;
        if (distToAvs < 165 || this.elapsed < 0.25) {
          this.avsSnowHouse.update(worldGlow);
        }
        if (distToAvs < 200 || this.elapsed < 0.25) {
          this.frozenKingdom.update(this.elapsed, worldGlow, false);
        }

        const distToAirport = Math.hypot(
          this.playerX - AIRPORT_CENTER.x,
          this.playerZ - AIRPORT_CENTER.z
        );
        const distToHeroStatues = Math.hypot(this.playerX - 277, this.playerZ - -279);
        const distToCentralMetro = Math.hypot(this.playerX - 16, this.playerZ - 22.8);
        this.airportMetroWorld.surfaceGroup.visible =
          isHighAltitude ||
          distToAirport < 230 ||
          distToHeroStatues < 230 ||
          distToCentralMetro < 150 ||
          this.elapsed < 0.25;

        const distToExhibition = Math.hypot(
          this.playerX - EXHIBITION_ISLAND_CENTER.x,
          this.playerZ - EXHIBITION_ISLAND_CENTER.z
        );
        this.exhibitionComplexWorld.group.visible = isHighAltitude || distToExhibition < 215;
        if (distToExhibition < 185 || this.elapsed < 0.25) {
          this.exhibitionComplexWorld.update(
            this.elapsed,
            worldGlow,
            this.playerX,
            this.playerZ
          );
        }

        const distToDesert = Math.hypot(
          this.playerX - DESERT_BIOME_CENTER.x,
          this.playerZ - DESERT_BIOME_CENTER.z
        );
        this.desertOasisWorld.group.visible = isHighAltitude || distToDesert < 225;
        if (distToDesert < 195 || this.elapsed < 0.25) {
          this.desertOasisWorld.update(
            this.elapsed,
            dt,
            worldGlow,
            this.playerX,
            this.playerZ
          );
        }

        // Animate Dreamline Vehicle Spawning Garage only when nearby
        const distToGarage = Math.hypot(
          this.playerX - VEHICLE_GARAGE_CENTER.x,
          this.playerZ - VEHICLE_GARAGE_CENTER.z
        );
        this.vehicleGarageWorld.group.visible = isHighAltitude || distToGarage < 175 || this.elapsed < 0.25;
        if (distToGarage < 145 || this.elapsed < 0.25) {
          this.vehicleGarageWorld.update(this.elapsed);
        }

        // Dynamic camera far plane: keep >= 1780m on surface so sky dome, clouds (1380-1520m) & mountain ring (1520-1680m) NEVER clip to black!
        // Distant islands remain explicitly distance-culled via .visible below for smooth FPS.
        const onDinoIslandNow = isOnDinosaurIsland(this.playerX, this.playerZ);
        const desiredFar = isHighAltitude ? 2600 : onDinoIslandNow ? 1850 : 1780;
        if (this.lastCameraFar !== desiredFar) {
          this.lastCameraFar = desiredFar;
          this.camera.far = desiredFar;
          this.camera.updateProjectionMatrix();
        }

        // Vega Grand Prix & Stunt Circuit Island (distance-culled) + Stunt Physics
        const distToGrandPrix = Math.hypot(
          this.playerX - GRAND_PRIX_CENTER.x,
          this.playerZ - GRAND_PRIX_CENTER.z
        );
        const showGrandPrix = isHighAltitude || distToGrandPrix < 310 || this.elapsed < 0.25;
        this.grandPrixIslandWorld.group.visible = showGrandPrix;

        // Vaanam Voxel Sky Isles (distance-culled)
        const distToVoxelIsles = Math.hypot(
          this.playerX - VOXEL_ISLES_CENTER.x,
          this.playerZ - VOXEL_ISLES_CENTER.z
        );
        const showVoxelIsles = isHighAltitude || distToVoxelIsles < 270 || this.elapsed < 0.25;
        this.voxelSkyIslesWorld.group.visible = showVoxelIsles;

        // In-World Creator Studio Workshop & User Creations (distance-culled)
        const distToCreator = Math.hypot(
          this.playerX - CREATOR_WORKSHOP_POS.x,
          this.playerZ - CREATOR_WORKSHOP_POS.z
        );
        const hasCreations = this.creatorStudioWorld.getSummaries().length > 0;
        const showCreatorStudio = isHighAltitude || hasCreations || distToCreator < 190 || this.elapsed < 0.25;
        this.creatorStudioWorld.group.visible = showCreatorStudio;
        if (showCreatorStudio) {
          this.creatorStudioWorld.update(dt, this.elapsed);
        }

        // Sakura Horikawa Japanese Railway + Waterway Canal District (distance-culled)
        const distToCanalDistrict = Math.hypot(
          this.playerX - CANAL_DISTRICT_ORIGIN.x,
          this.playerZ - CANAL_DISTRICT_ORIGIN.z
        );
        const showCanalDistrict = isHighAltitude || distToCanalDistrict < 350 || this.elapsed < 0.25;
        this.japaneseCanalDistrictWorld.group.visible = showCanalDistrict;
        if (showCanalDistrict && this.mode !== 'paused') {
          const canalNight =
            this.timeHours >= 18
              ? Math.min(1, (this.timeHours - 18) / 2.2)
              : this.timeHours <= 6
                ? Math.min(1, (6 - this.timeHours) / 2.2)
                : 0;
          const canalStep = this.japaneseCanalDistrictWorld.update(
            dt,
            this.elapsed,
            this.fog.color.getHex(),
            _sunDir,
            canalNight
          );
          this.canalTrainSpeedKmh = canalStep.trainSpeedKmh;
          this.canalTrainStatus = canalStep.trainStatus;
        }
        if (
          this.canalInspectionCamera !== 'player' &&
          !isInsideCanalDistrict(this.playerX, this.playerZ, 24, this.canalConfig)
        ) {
          this.canalInspectionCamera = 'player';
        }

        // Vana Wildlife Sanctuary Island (dedicated lively wildlife island, distance-culled at < 380m)
        const distToWildlifeIsland = Math.hypot(
          this.playerX - WILDLIFE_ISLAND_CENTER.x,
          this.playerZ - WILDLIFE_ISLAND_CENTER.z
        );
        const showWildlifeIsland = isHighAltitude || distToWildlifeIsland < 380 || this.elapsed < 0.25;
        this.wildlifeIslandWorld.group.visible = showWildlifeIsland;
        if (showWildlifeIsland && this.mode !== 'paused') {
          const wlNight = this.timeHours >= 18.8 || this.timeHours <= 5.4;
          const wlStep = stepWildlifeIslandActors(
            this.wildlifeIslandActors,
            this.wildlifeIslandDiscovered,
            this.playerX,
            this.playerZ,
            dt,
            this.elapsed,
            this.wildlifeIslandHud,
            this.season,
            this.weather
          );
          this.wildlifeIslandHud = wlStep.hud;
          if (wlStep.newlyDiscoveredSpecies) {
            this.showNotice(
              `Safari Sighting (${wlStep.hud.discoveredCount}/${wlStep.hud.totalSpecies}): ${wlStep.newlyDiscoveredSpecies.name} — ${wlStep.newlyDiscoveredSpecies.greetingAction}!`
            );
          }
          this.wildlifeIslandWorld.update(this.wildlifeIslandActors, this.elapsed, wlNight);
        } else if (this.wildlifeIslandHud.onIsland) {
          this.wildlifeIslandHud = { ...this.wildlifeIslandHud, onIsland: false };
        }

        // Step 3D Stunt Physics, Grand Prix Lap Timer & Voxel Sky Isles Jump Pads / Sky Rings
        if (this.mode !== 'paused' && (showGrandPrix || showVoxelIsles)) {
          const gpBoostPad = showGrandPrix ? findActiveGrandPrixBoostPad(this.playerX, this.playerZ) : null;
          const gpRampEval = showGrandPrix ? evaluateGrandPrixRamps(this.playerX, this.playerZ) : { floorY: null, onLaunchLip: false, ramp: null };
          const voxelPad = showVoxelIsles ? findActiveVoxelJumpPad(this.playerX, this.playerY, this.playerZ) : null;
          const actorSpeedKmh = Math.max(
            moveSpeed * 3.6,
            this.activeVehicle === 'batmobile' ? this.batmobileState.speedKmh : 0,
            this.activeVehicle === 'safari_jeep' ? this.safariJeepState.speedKmh : 0,
            this.activeVehicle === 'dirt_bike_49cc' ? this.dirtBikeState.speedKmh : 0,
            this.activeVehicle === 'aetheria_v01' ? this.aetheriaV01State.speedKmh : 0
          );

          const stuntRes = stepStuntPhysics(this.stuntPhysicsState, {
            dt,
            speedKmh: actorSpeedKmh,
            onBoostPad: gpBoostPad !== null,
            boostPadStrength: gpBoostPad?.strength,
            onLaunchRampLip: gpRampEval.onLaunchLip && actorSpeedKmh > 10,
            rampLaunchVy: gpRampEval.ramp?.launchVy,
            rampName: gpRampEval.ramp?.name,
            onJumpPad: voxelPad !== null,
            jumpPadVy: voxelPad?.launchVy,
            jumpPadName: voxelPad?.name,
          });
          this.stuntPhysicsState = stuntRes.state;

          if (stuntRes.triggeredBoost) {
            this.audio.playStationChime();
            if (this.stuntPhysicsState.activeStuntBanner) {
              this.showNotice(this.stuntPhysicsState.activeStuntBanner);
            }
          }
          if (stuntRes.triggeredLaunch || stuntRes.triggeredJumpPad) {
            this.audio.playJump(1.12);
            if (this.activeVehicle === 'none') {
              this.jumpState = {
                ...this.jumpState,
                isAirborne: true,
                velocityY: Math.max(this.jumpState.velocityY, stuntRes.launchVy),
                offsetY: Math.max(this.jumpState.offsetY, 0.3),
              };
            }
            if (this.stuntPhysicsState.activeStuntBanner) {
              this.showNotice(this.stuntPhysicsState.activeStuntBanner);
            }
          }
          if (stuntRes.landedStuntPoints > 0 && this.stuntPhysicsState.activeStuntBanner) {
            this.showNotice(this.stuntPhysicsState.activeStuntBanner);
          }

          // Apply smooth nitro boost surge when active on foot or in ground vehicles
          if (this.stuntPhysicsState.boostMultiplier > 1.02 && this.activeVehicle === 'none') {
            const extraPush = (this.stuntPhysicsState.boostMultiplier - 1) * 7.5 * dt;
            this.playerX += Math.sin(this.playerHeading) * extraPush;
            this.playerZ += Math.cos(this.playerHeading) * extraPush;
          }

          // Always step the 16 roving NPC-ridden Living Traffic vehicles & 24/7 Vega Grand Prix AI racers!
          stepLivingTrafficFleet(this.livingTrafficStates, dt, this.elapsed);
          this.livingTrafficWorld.update(
            this.livingTrafficStates,
            this.elapsed,
            this.inUndergroundRoad
          );

          const ongoingRace = stepGrandPrixAiRacers(
            this.grandPrixAiRacers,
            dt,
            this.elapsed
          );
          if (showGrandPrix) {
            const raceRes = stepGrandPrixRace(
              this.grandPrixRaceState,
              this.playerX,
              this.playerZ,
              actorSpeedKmh,
              dt,
              {
                boostActive: this.stuntPhysicsState.boostMultiplier > 1.05,
                boostTimer: this.stuntPhysicsState.boostTimer,
                stuntScore: this.stuntPhysicsState.totalStuntScore,
                comboCount: this.stuntPhysicsState.comboCount,
                bannerText: this.stuntPhysicsState.activeStuntBanner,
              },
              ongoingRace
            );
            this.grandPrixRaceState = raceRes.state;
            if (raceRes.completedLap) {
              this.audio.playStationChime();
              this.showNotice(
                raceRes.newBestLap
                  ? `NEW BEST LAP! ${raceRes.state.lastLapSec?.toFixed(2)}s at Vega Grand Prix!`
                  : `Lap ${raceRes.state.lapCount} Complete · ${raceRes.state.lastLapSec?.toFixed(2)}s`
              );
            } else if (raceRes.passedCheckpoint) {
              this.audio.playDoorChime();
            }
            this.grandPrixIslandWorld.update(
              this.elapsed,
              this.grandPrixRaceState,
              this.grandPrixAiRacers
            );
          } else {
            this.grandPrixRaceState = {
              ...this.grandPrixRaceState,
              ongoingRace,
            };
          }

          if (showVoxelIsles) {
            for (const ring of VOXEL_SKY_RINGS) {
              if (this.voxelCollectedRings.has(ring.id)) continue;
              const dRing = Math.hypot(this.playerX - ring.x, this.playerY + 1.0 - ring.y, this.playerZ - ring.z);
              if (dRing <= ring.radius + 1.2) {
                this.voxelCollectedRings.add(ring.id);
                this.voxelRingScore += 250;
                this.audio.playStationChime();
                this.showNotice(
                  `Sky Ring ${this.voxelCollectedRings.size}/${VOXEL_SKY_RINGS.length} Collected! (+250)`
                );
              }
            }
            this.voxelSkyIslesWorld.update(this.elapsed, this.voxelCollectedRings);
          }
        }

        // Step Offshore Enormous Jurassic Park · SSJ Dinosaur Island (tightened distance cull for high FPS!)
        const distToDino = Math.hypot(
          this.playerX - DINOSAUR_ISLAND_CENTER.x,
          this.playerZ - DINOSAUR_ISLAND_CENTER.z
        );
        const safariActive = this.activeVehicle === 'safari_car';
        const safariNearPlayer =
          Math.hypot(
            this.playerX - this.dinosaurIslandState.safariCar.x,
            this.playerZ - this.dinosaurIslandState.safariCar.z
          ) < 95;
        this.dinosaurIslandWorld.group.visible =
          onDinoIslandNow || safariActive || safariNearPlayer || isHighAltitude || distToDino < 365;
        if (onDinoIslandNow || safariActive || safariNearPlayer || distToDino < 345 || this.elapsed < 0.25) {
          if (this.mode !== 'paused') {
            const dinoStep = stepDinosaurIslandState(
              this.dinosaurIslandState,
              this.playerX,
              this.playerZ,
              onDinoIslandNow,
              dt,
              this.timeHours
            );
            this.dinosaurIslandState = dinoStep.state;
            if (dinoStep.events.dinoRoared) {
              this.audio.playDinoRoar();
            }
            if (dinoStep.events.trianglePlaceDiscovered) {
              const p = dinoStep.events.trianglePlaceDiscovered;
              this.showNotice(
                `Triangle Track ${p.order}/6 · ${p.name} — ${p.subtitle}`
              );
            }
            const sancRef = this.getDinoSanctuaryRefPos();
            this.dinoSanctuaryState = stepDinoSanctuaryState(
              this.dinoSanctuaryState,
              dt,
              this.elapsed,
              sancRef.x,
              sancRef.z,
              onDinoIslandNow,
              this.season,
              this.weather
            );
            this.dinoIslandTourState = stepDinoIslandTourState(
              this.dinoIslandTourState,
              dt,
              this.playerX,
              this.playerZ
            );
            if (this.dinoSanctuaryState.wave.waveJustTriggered && onDinoIslandNow) {
              if (this.dinoSanctuaryState.lastMessage) {
                this.showNotice(this.dinoSanctuaryState.lastMessage);
              }
            }
          }
          this.dinosaurIslandWorld.update(
            this.dinosaurIslandState,
            this.elapsed,
            dt,
            worldGlow,
            this.dinoSanctuaryState,
            this.camera.position.x,
            this.camera.position.y,
            this.camera.position.z,
            this.dinoIslandTourState
          );
        }
      }

    } else if (this.homeVaultState.inVault) {
      this.sceneBgColor.setHex(0x0b1220);
      // Keep ANY vehicle driven or spawned underground cleanly synced & visible!
      if (this.busState.inVault || this.activeVehicle === 'bus') {
        this.vehiclesWorld.group.visible = true;
        this.vehiclesWorld.syncBus(this.busState, this.elapsed, 0.95);
      }
      if (this.boats.some((b) => b.inVault) || this.activeVehicle === 'boat') {
        this.vehiclesWorld.group.visible = true;
        this.vehiclesWorld.syncBoats(this.boats, this.elapsed);
      }
      if (this.camperState.inVault || this.activeVehicle === 'camper') {
        this.enchantedForest.group.visible = true;
        this.enchantedForest.setCamperOnlyVisible(true);
        this.enchantedForest.update(this.camperState, this.elapsed, dt, this.playerX, this.playerZ, 0.95);
      }
      if (this.dinosaurIslandState.safariCar.inVault || this.activeVehicle === 'safari_car') {
        this.dinosaurIslandWorld.group.visible = true;
        this.dinosaurIslandWorld.setSafariCarOnlyVisible(true);
        this.dinosaurIslandWorld.update(this.dinosaurIslandState, this.elapsed, dt, 0.95);
      }
      if (this.skyExplorerState.inVault || this.activeVehicle === 'sky_explorer') {
        this.skyExplorerWorld.group.visible = true;
        this.skyExplorerWorld.sync(this.skyExplorerState, this.elapsed, this.activeVehicle === 'sky_explorer');
      }
      if (this.orangeHeliState.inVault || this.activeVehicle === 'orange_heli') {
        this.orangeHeliWorld.group.visible = true;
        this.orangeHeliWorld.sync(this.orangeHeliState, this.elapsed, this.activeVehicle === 'orange_heli');
      }
    } else if (this.inUndergroundMetro) {
      this.sceneBgColor.setHex(0x0b1322);
    } else {
      // Underground Cave fast path: deep cavern backdrop & cave glow motes
      this.sceneBgColor.setHex(0x0f253a);
      this.frozenKingdom.update(this.elapsed, palette.lanternStrength, true);
    }

    // Update Standalone Superhero VFX, Batmobile, and Secret Underground Vault + Cars (both underground & surface!)
    const heroVfx: HeroVfxRenderInput = {};
    if (this.heroState.isWebSwinging && this.webSwingState.active) {
      heroVfx.webLine = {
        fromX: this.playerX,
        fromY: this.playerY + 1.5,
        fromZ: this.playerZ,
        toX: this.webSwingState.anchorX,
        toY: this.webSwingState.anchorY,
        toZ: this.webSwingState.anchorZ,
        color: 0xf8fafc,
      };
    }
    if (this.activeBeamVfx) {
      this.activeBeamVfx.timer -= dt;
      if (this.activeBeamVfx.timer <= 0) {
        this.activeBeamVfx = null;
      } else {
        heroVfx.energyBeam = {
          fromX: this.activeBeamVfx.fromX,
          fromY: this.activeBeamVfx.fromY,
          fromZ: this.activeBeamVfx.fromZ,
          toX: this.activeBeamVfx.toX,
          toY: this.activeBeamVfx.toY,
          toZ: this.activeBeamVfx.toZ,
          color: this.activeBeamVfx.color,
          radius: 0.16 * (this.activeBeamVfx.timer / this.activeBeamVfx.maxTime) + 0.05,
        };
      }
    }
    if (this.activeShockwaveVfx) {
      this.activeShockwaveVfx.timer -= dt;
      if (this.activeShockwaveVfx.timer <= 0) {
        this.activeShockwaveVfx = null;
      } else {
        const p = 1 - this.activeShockwaveVfx.timer / this.activeShockwaveVfx.maxTime;
        heroVfx.shockwave = {
          x: this.activeShockwaveVfx.x,
          y: this.activeShockwaveVfx.y,
          z: this.activeShockwaveVfx.z,
          progress: p,
          color: this.activeShockwaveVfx.color,
        };
      }
    }
    this.heroVfxWorld.update(heroVfx);

    const hasSurfaceVaultCar = this.homeVaultState.cars.some((c) => !c.inVault);
    const nearEnIllamPortal =
      Math.hypot(this.playerX - HOME_CENTER.x, this.playerZ - HOME_CENTER.z) < 95;
    if (
      this.homeVaultState.inVault ||
      this.homeVaultState.elevatorPhase !== 'idle' ||
      hasSurfaceVaultCar ||
      nearEnIllamPortal ||
      this.homeVaultState.hatchUnlocked ||
      this.homeVaultState.hatchOpenProgress > 0.001 ||
      this.homeVaultState.exitGateProgress > 0.001 ||
      this.elapsed < 0.25
    ) {
      this.homeVaultWorld.update({
        inVault: this.homeVaultState.inVault,
        elevatorPhase: this.homeVaultState.elevatorPhase,
        elevatorY: this.homeVaultState.elevatorY,
        activeHeroId: this.heroState.activeHeroId,
        cars: this.homeVaultState.cars,
        exitGateProgress: this.homeVaultState.exitGateProgress,
        hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
        playerZ: this.playerZ,
        elapsed: this.elapsed,
        dt,
      });
    }
    const showBatmobileNow =
      !this.inUndergroundCave &&
      !this.inUndergroundMetro &&
      Boolean(this.batmobileState.inVault) === this.homeVaultState.inVault;
    this.batmobileWorld.group.visible = showBatmobileNow;
    if (showBatmobileNow) {
      this.batmobileWorld.update(
        this.batmobileState,
        this.elapsed,
        this.homeVaultState.inVault ? 0.95 : worldGlow
      );
    }

    if (this.activeVehicle !== 'aetheria_v01') {
      stepAetheriaV01(
        this.aetheriaV01State,
        {
          forward: 0,
          turn: 0,
          ascend: false,
          descend: false,
          boost: false,
          brake: true,
        },
        dt,
        false,
        false,
        UNDERGROUND_ROAD_FLOOR_Y
      );
    }
    const showAetheriaNow =
      !this.inUndergroundCave &&
      !this.inUndergroundMetro &&
      (this.inUndergroundRoad
        ? this.activeVehicle === 'aetheria_v01'
        : Boolean(this.aetheriaV01State.inVault) === this.homeVaultState.inVault);
    this.aetheriaV01World.group.visible = showAetheriaNow;
    if (showAetheriaNow) {
      this.aetheriaV01World.sync(
        this.aetheriaV01State,
        this.elapsed,
        dt,
        this.activeVehicle === 'aetheria_v01'
      );
    }

    // Update Underground Metro Station, Simultaneous Surface-to-Tunnel Subway, Airport, Airliner & Parachute (only when visible/active!)
    if (
      !this.inUndergroundCave &&
      !this.homeVaultState.inVault &&
      (this.airportMetroWorld.surfaceGroup.visible ||
        this.inUndergroundMetro ||
        this.activeVehicle === 'airliner' ||
        this.parachuteState.active ||
        this.elapsed < 0.25)
    ) {
      this.airportMetroWorld.update(
        this.elapsed,
        this.inUndergroundMetro ? 1.0 : worldGlow,
        this.inUndergroundMetro,
        this.subwayState,
        this.airlinerState,
        this.parachuteState,
        this.playerX,
        this.playerY,
        this.playerZ,
        this.playerHeading
      );
      if (this.inUndergroundRoad) {
        this.airportMetroWorld.airlinerGroup.visible = this.activeVehicle === 'airliner';
      }
    }

    // Update Kadalkarai Submarine Service, Ocean Superhero Suits Building, Snowman Island & Rescue Jet Ski (distance-culled!)
    if (!this.inUndergroundCave && !this.inUndergroundMetro && !this.homeVaultState.inVault) {
      const distToOceanServices = Math.hypot(this.playerX - 184, this.playerZ - 125);
      const showOceanServices =
        this.activeVehicle === 'submarine' ||
        this.snowmanRescueState.phase !== 'idle' ||
        this.heroState.isFlying ||
        this.activeVehicle === 'airliner' ||
        this.activeVehicle === 'sky_explorer' ||
        distToOceanServices < 285 ||
        this.elapsed < 0.25;
      this.oceanServicesWorld.rootGroup.visible = showOceanServices;
      if (showOceanServices) {
        this.oceanServicesWorld.update({
          elapsed: this.elapsed,
          dt,
          nightFactor: worldGlow,
          submarine: this.submarineState,
          rescue: this.snowmanRescueState,
          activeHeroId: this.heroState.activeHeroId,
          playerX: this.playerX,
          playerZ: this.playerZ,
        });
      }
    }

    // Re-evaluate <= 3 active nearest dynamic lights at 4Hz (slashes fragment shader cost!)
    this.lightBudgetTimer += dt;
    if (this.lightBudgetTimer >= 0.25) {
      this.lightBudgetTimer = 0;
      this.updateLocalLightBudget();
    }

    if (!this.inUndergroundCave && !this.inUndergroundMetro && !this.homeVaultState.inVault) {
      this.skyExplorerWorld.sync(
        this.skyExplorerState,
        this.elapsed,
        this.activeVehicle === 'sky_explorer'
      );
      if (this.activeVehicle !== 'orange_heli' && this.mode !== 'paused') {
        this.orangeHeliState = stepOrangeHeliState(
          this.orangeHeliState,
          0,
          0,
          false,
          false,
          false,
          false,
          dt
        );
      }
      this.orangeHeliWorld.sync(
        this.orangeHeliState,
        this.elapsed,
        this.activeVehicle === 'orange_heli'
      );
      this.skyTaxiWorld.sync(
        {
          name: 'SSJ Sky Explorer Taxi',
          tamilName: 'வான்வழி டாக்சி',
          x: this.skyTaxi.x,
          y: this.skyTaxi.y,
          z: this.skyTaxi.z,
          heading: this.skyTaxi.heading,
          forwardSpeed: this.skyTaxi.speedKmh / 3.6,
          verticalSpeed: 0,
          yawRate: 0,
          roll: 0,
          pitch: this.skyTaxi.speedKmh > 15 ? -0.06 : 0,
          speedKmh: this.skyTaxi.speedKmh,
          altitudeM: this.skyTaxi.altitudeM,
          boostActive: this.skyTaxi.phase === 'flying_to_destination',
        },
        this.elapsed + 1.1,
        this.skyTaxi.playerOnboard
      );
    }

    // 6. Update Player Pose & Permanent Ice Companion Frosty Pose!
    if (this.activeVehicle === 'camper') {
      const driverSeat = this.enchantedForest.getDriverSeatTransform();
      const compSeat = this.enchantedForest.getCompanionSeatTransform();
      this.playerRig.setPose({
        x: driverSeat.position.x,
        y: driverSeat.position.y,
        z: driverSeat.position.z,
        heading: driverSeat.heading,
        speed: moveSpeed,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: false,
        isInCamper: true,
        visible: this.trainViewMode === 'exterior',
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'bus';
      this.companionState.restingInIgloo = false;
      this.companionState.x = compSeat.position.x;
      this.companionState.y = compSeat.position.y;
      this.companionState.z = compSeat.position.z;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: compSeat.position,
        worldHeading: compSeat.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.activeVehicle === 'safari_car') {
      const car = this.dinosaurIslandState.safariCar;
      const carY = walkableHeightAt(car.x, car.z);
      this.playerRig.setPose({
        x: car.x - Math.cos(car.heading) * 0.42,
        y: carY + 0.65,
        z: car.z + Math.sin(car.heading) * 0.42,
        heading: car.heading,
        speed: moveSpeed,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        isInCamper: true,
        visible: true,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'bus';
      this.companionState.restingInIgloo = false;
      this.companionState.x = car.x + Math.cos(car.heading) * 0.45;
      this.companionState.y = carY + 0.92;
      this.companionState.z = car.z - Math.sin(car.heading) * 0.45;
      _compTrainSeat.set(this.companionState.x, this.companionState.y, this.companionState.z);
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: _compTrainSeat,
        worldHeading: car.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.skyTaxi.playerOnboard) {
      const dSeat = this.skyTaxiWorld.getDriverSeatTransform();
      const cSeat = this.skyTaxiWorld.getCompanionSeatTransform();
      this.playerRig.setPose({
        x: dSeat.position.x,
        y: dSeat.position.y,
        z: dSeat.position.z,
        heading: dSeat.heading,
        speed: 0,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        visible: true,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'boat';
      this.companionState.restingInIgloo = false;
      this.companionState.x = cSeat.position.x;
      this.companionState.y = cSeat.position.y;
      this.companionState.z = cSeat.position.z;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: cSeat.position,
        worldHeading: cSeat.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.activeVehicle === 'sky_explorer') {
      const dSeat = this.skyExplorerWorld.getDriverSeatTransform();
      const cSeat = this.skyExplorerWorld.getCompanionSeatTransform();
      this.playerRig.setPose({
        x: dSeat.position.x,
        y: dSeat.position.y,
        z: dSeat.position.z,
        heading: dSeat.heading,
        speed: 0,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        visible: true,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'boat';
      this.companionState.restingInIgloo = false;
      this.companionState.x = cSeat.position.x;
      this.companionState.y = cSeat.position.y;
      this.companionState.z = cSeat.position.z;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: cSeat.position,
        worldHeading: cSeat.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.activeVehicle === 'orange_heli') {
      const dSeat = this.orangeHeliWorld.getPilotSeatTransform();
      const cSeat = this.orangeHeliWorld.getCompanionSeatTransform();
      this.playerRig.setPose({
        x: dSeat.position.x,
        y: dSeat.position.y,
        z: dSeat.position.z,
        heading: dSeat.heading,
        speed: 0,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        visible: true,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'boat';
      this.companionState.restingInIgloo = false;
      this.companionState.x = cSeat.position.x;
      this.companionState.y = cSeat.position.y;
      this.companionState.z = cSeat.position.z;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: cSeat.position,
        worldHeading: cSeat.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.activeVehicle === 'boat' && this.activeBoatId) {
      const pSeat = this.vehiclesWorld.getBoatPlayerTransform(this.activeBoatId);
      const cBow = this.vehiclesWorld.getBoatCompanionBowTransform(this.activeBoatId);
      this.playerRig.setPose({
        x: pSeat.position.x,
        y: pSeat.position.y,
        z: pSeat.position.z,
        heading: pSeat.heading,
        speed: moveSpeed,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: false,
        isInBoat: true,
        visible: !this.boatFpvMode,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = 'boat';
      this.companionState.restingInIgloo = false;
      this.companionState.x = cBow.position.x;
      this.companionState.y = cBow.position.y;
      this.companionState.z = cBow.position.z;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        worldPos: cBow.position,
        worldHeading: cBow.heading,
        visible: true,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else if (this.activeVehicle === 'train' || this.activeVehicle === 'bus') {
      this.playerRig.setPose({
        x: this.playerX,
        y: this.playerY,
        z: this.playerZ,
        heading: this.playerHeading,
        speed: 0,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        visible: false,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.companionState.activity = this.activeVehicle === 'train' ? 'train' : 'bus';
      this.companionState.restingInIgloo = false;
      if (this.activeVehicle === 'bus') {
        const seat = this.vehiclesWorld.getBusCompanionSeatTransform();
        this.companionRig.setPose(this.companionState, this.elapsed, {
          worldPos: seat.position,
          worldHeading: seat.heading,
          visible: this.trainViewMode === 'exterior',
          lanternStrength: palette.lanternStrength,
          dt,
        });
      } else {
        const seatHeading = this.trainRig.getCompanionSeatTransform(_compTrainSeat);
        this.companionRig.setPose(this.companionState, this.elapsed, {
          worldPos: _compTrainSeat,
          worldHeading: seatHeading,
          visible: this.trainViewMode === 'cabin',
          lanternStrength: palette.lanternStrength,
          dt,
        });
      }
    } else if (
      this.activeVehicle === 'batmobile' ||
      this.activeVehicle === 'vault_car' ||
      this.activeVehicle === 'submarine' ||
      this.activeVehicle === 'safari_jeep' ||
      this.activeVehicle === 'vtol_aircraft' ||
      this.activeVehicle === 'jetski_sport' ||
      this.activeVehicle === 'jetski_perf' ||
      this.activeVehicle === 'dirt_bike_49cc' ||
      this.activeVehicle === 'hover_glider' ||
      this.activeVehicle === 'aetheria_v01'
    ) {
      this.playerRig.setPose({
        x: this.playerX,
        y: this.playerY,
        z: this.playerZ,
        heading: this.playerHeading,
        speed: 0,
        turnRate: 0,
        transportMode: 'walk',
        isSitting: true,
        visible: false,
        lanternStrength: palette.lanternStrength,
        elapsed: this.elapsed,
        dt,
      });
      this.heroRig.group.visible = false;
      this.companionState.activity = 'bus';
      this.companionState.restingInIgloo = false;
      this.companionState.x = this.playerX;
      this.companionState.y = this.playerY;
      this.companionState.z = this.playerZ;
      this.companionRig.setPose(this.companionState, this.elapsed, {
        visible: false,
        lanternStrength: palette.lanternStrength,
        dt,
      });
    } else {
      const hasActiveHero = this.heroState.activeHeroId !== null;
      const holdingLanternOnFoot =
        this.playerLanternState.isOn &&
        this.transportMode === 'walk' &&
        !this.isSitting &&
        !this.isSwimming &&
        !this.jumpState.isAirborne;
      const renderY = this.activeVehicle === 'none' ? this.smoothVisualY : this.playerY;
      const onBicycleNow =
        !this.icelandState.isGiant &&
        !this.isSwimming &&
        !this.isSitting &&
        this.transportMode === 'bicycle' &&
        this.activeVehicle === 'none';
      const bicycleWheelieHeld =
        onBicycleNow &&
        this.mode === 'playing' &&
        (this.bicycleManualWheelie || this.keysHeld.has('KeyQ') || this.keysHeld.has('KeyF'));
      if (bicycleWheelieHeld) {
        const targetBikeWheelie = 0.64 + Math.sin(this.elapsed * 5.0) * 0.032;
        this.bicycleWheelieAngle += (targetBikeWheelie - this.bicycleWheelieAngle) * Math.min(1, dt * 6.5);
      } else {
        this.bicycleWheelieAngle = Math.max(0, this.bicycleWheelieAngle - 3.2 * dt);
      }
      const { footstepTriggered, skatePushTriggered } = this.playerRig.setPose({
        x: this.playerX,
        y: renderY,
        z: this.playerZ,
        heading: this.playerHeading,
        speed: moveSpeed,
        turnRate: this.currentTurnRate,
        transportMode: this.icelandState.isGiant || this.isSwimming ? 'walk' : this.transportMode,
        isSitting: this.isSitting,
        isSwimming: this.isSwimming,
        isAirborne: this.jumpState.isAirborne,
        jumpVelocityY: this.jumpState.velocityY,
        jumpOffsetY: this.jumpState.offsetY,
        scale: this.icelandState.playerScale,
        visible: !hasActiveHero,
        lanternStrength: palette.lanternStrength,
        holdingLantern: holdingLanternOnFoot,
        wheelieAngle: this.bicycleWheelieAngle,
        elapsed: this.elapsed,
        dt,
      });

      this.heroRig.group.visible = hasActiveHero;
      if (hasActiveHero) {
        this.heroRig.group.position.set(this.playerX, renderY, this.playerZ);
        this.heroRig.group.rotation.y = this.playerHeading;
        this.heroRig.updatePose({
          elapsed: this.elapsed,
          speed: moveSpeed,
          isSprinting,
          isAirborne: this.jumpState.isAirborne,
          isFlying: this.heroState.isFlying,
          isGliding: this.heroState.isGliding,
          isWebSwinging: this.heroState.isWebSwinging,
          isDiving: this.heroState.isDiving,
          isSitting: this.isSitting,
          helmetOpen: this.heroState.helmetOpen,
          energyShieldActive: this.heroState.energyShieldActive,
          detectiveVisionActive: this.heroState.detectiveVisionActive,
          spiderSenseActive: this.heroState.spiderSenseActive,
          attackTimer: this.heroState.attackAnimTimer,
          webHandSide: this.webSwingState.handSide,
          swingAngleRad: this.webSwingState.swingAngleRad,
          airTrickKind: this.heroState.airTrickKind,
          airTrickAngle: this.heroState.airTrickAngle,
          dodgeTimer: this.heroState.dodgeTimer,
          dodgeKind: this.heroState.dodgeKind,
          dt,
          bankRad: this.smoothBankRad,
          pitchLeanRad: this.smoothPitchLeanRad,
          flightSurgeBlend: this.smoothFlightSurge,
        });
      }

      // Dynamic Insomniac Speed FOV Kick during high-speed Web-Swinging, Diving & Supersonic Flight!
      const targetFov = this.heroState.isWebSwinging
        ? Math.min(64, 51 + moveSpeed * 0.34)
        : this.heroState.isDiving
          ? 62
          : this.heroState.isFlying && moveSpeed > 20
            ? Math.min(62, 50 + (moveSpeed - 20) * 0.25)
            : 50;
      if (Math.abs(targetFov - this.smoothCameraFov) > 0.08) {
        this.smoothCameraFov += (targetFov - this.smoothCameraFov) * Math.min(1, dt * 5.2);
        this.camera.fov = this.smoothCameraFov;
        this.camera.updateProjectionMatrix();
      }

      if (
        footstepTriggered &&
        this.mode === 'playing' &&
        !this.isSwimming &&
        !this.jumpState.isAirborne &&
        !this.heroState.isFlying &&
        !this.heroState.isWebSwinging
      ) {
        const surface = this.playerY > 0.4 ? 'wood' : 'grass';
        const isHeavyHero =
          this.heroState.activeHeroId !== null &&
          getHeroById(this.heroState.activeHeroId).mobility.heavyFootsteps;
        this.audio.playFootstep(
          surface,
          scaleMetrics.footstepPitchMultiplier * (isHeavyHero ? 0.5 : 1.0)
        );
      }
      if (skatePushTriggered && this.mode === 'playing' && !this.isSwimming && !this.jumpState.isAirborne) {
        this.audio.playSkatePush();
      }

      // Companion Frosty smoothly follows, floats beside swimmer, sits beside player, or sleeps in his En Illam igloo corner
      const currentRegion = getRegionAt(this.playerX, this.playerZ);
      if (this.isSitting && this.sittingSpot && !this.companionState.restingInIgloo) {
        const sideX = this.sittingSpot.x + Math.cos(this.playerHeading) * 0.95;
        const sideZ = this.sittingSpot.z - Math.sin(this.playerHeading) * 0.95;
        this.companionState.x = sideX;
        this.companionState.y = this.sittingSpot.y;
        this.companionState.z = sideZ;
        this.companionState.heading = this.playerHeading;
        this.companionState.activity =
          this.sittingSpot.id === 'camp_log_seat' ? 'campfire' : 'sitting';
        this.companionState.speed = 0;
        if (this.companionState.lineTimer > 0) {
          this.companionState.lineTimer = Math.max(0, this.companionState.lineTimer - dt);
          if (this.companionState.lineTimer === 0) this.companionState.currentLine = null;
        }
      } else {
        const isObstacleBlocked = (cx: number, cz: number, cy: number) => {
          for (let i = 0; i < this.allColliders.length; i++) {
            const c = this.allColliders[i];
            if (c.minY !== undefined && cy < c.minY) continue;
            if (c.maxY !== undefined && cy > c.maxY) continue;
            if (cx > c.minX - 0.32 && cx < c.maxX + 0.32 && cz > c.minZ - 0.32 && cz < c.maxZ + 0.32) {
              return true;
            }
          }
          return false;
        };
        this.companionState = stepCompanionFollow(
          this.companionState,
          this.playerX,
          this.playerY,
          this.playerZ,
          this.playerHeading,
          moveSpeed,
          dt,
          (cx, cz) => {
            if (this.homeVaultState.inVault) {
              return VAULT_FLOOR_Y;
            }
            if (this.inUndergroundCave) {
              return getCaveFloorHeightAt(cx, cz);
            }
            if (this.inUndergroundMetro) {
              return getUndergroundMetroFloorY(cx, cz);
            }
            const effWater = getEffectiveWaterLevel(this.extremeWeatherState.floodLevel);
            const gY = walkableHeightWithFloor(cx, cz, this.playerY);
            if (isSwimmableWaterAt(cx, cz) || (this.extremeWeatherState.floodLevel > WATER_LEVEL + 0.15 && gY < effWater - 0.14)) {
              return effWater + 0.04 + Math.sin(this.elapsed * 2.4) * 0.04;
            }
            return gY;
          },
          this.isSwimming || this.inUndergroundCave || this.homeVaultState.inVault ? () => false : isWaterAt,
          currentRegion,
          this.inUndergroundCave || this.homeVaultState.inVault ? () => false : isObstacleBlocked
        );
      }
      this.companionRig.setPose(this.companionState, this.elapsed, {
        lanternStrength: palette.lanternStrength,
        dt,
      });
    }

    // 6B. Update Player's Personal Handheld Brass Explorer Lantern (auto-lights at dusk/night, toggleable via [L])
    const stowedInVehicle =
      this.activeVehicle === 'train' ||
      this.activeVehicle === 'bus' ||
      this.activeVehicle === 'camper' ||
      this.activeVehicle === 'batmobile' ||
      this.activeVehicle === 'vault_car' ||
      this.activeVehicle === 'airliner' ||
      this.activeVehicle === 'sky_explorer' ||
      this.activeVehicle === 'safari_car' ||
      this.activeVehicle === 'submarine';
    this.playerLanternState = stepPlayerLantern(this.playerLanternState, {
      dt,
      elapsed: this.elapsed,
      worldLanternStrength: palette.worldLanternStrength,
      nightDarkness: palette.nightDarkness,
      inDarkInterior: this.inUndergroundCave || this.inUndergroundMetro,
      playerSpeed: moveSpeed,
      turnRate: this.currentTurnRate,
      stowedInVehicle,
    });
    this.container.dataset.lanternOn = String(this.playerLanternState.isOn);
    const lanternGroundY = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y
      : this.inUndergroundCave
        ? getCaveFloorHeightAt(this.playerX, this.playerZ)
        : this.inUndergroundMetro
          ? getUndergroundMetroFloorY(this.playerX, this.playerZ)
          : walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
    this.playerLanternRig.update({
      x: this.playerX,
      y: this.activeVehicle === 'none' ? this.smoothVisualY : this.playerY,
      z: this.playerZ,
      heading: this.playerHeading,
      scale: this.icelandState.playerScale,
      groundY: lanternGroundY,
      state: this.playerLanternState,
      isOnBike: this.transportMode === 'bicycle' && this.activeVehicle === 'none',
      isHeroActive: this.heroState.activeHeroId !== null,
      visible: !stowedInVehicle && !this.isSitting,
      elapsed: this.elapsed,
    });

    // 7. Spatial Regional Audio
    const distToOcean = Math.max(0, 112 - this.playerX) + Math.max(0, 20 - this.playerZ);
    const distToWaterfall = Math.hypot(this.playerX - WATERFALL_CENTER.x, this.playerZ - WATERFALL_CENTER.z);
    const activeBoat = this.activeBoatId ? this.boats.find((b) => b.id === this.activeBoatId) : null;

    const stationCrowd = this.inUndergroundCave
      ? undefined
      : computeStationCrowdProfile(
          this.playerX,
          this.playerZ,
          this.timeHours,
          this.weather,
          this.trainState,
          this.activeVehicle === 'train'
        );

    this.audio.update({
      dt,
      period: getTimePeriod(this.timeHours),
      weather: this.weather,
      distToTrain: Math.hypot(this.playerX - this.trainState.worldX, this.playerZ - this.trainState.worldZ),
      trainSpeedKmh: this.trainState.speedKmh,
      isOnTrain: this.activeVehicle === 'train',
      distToLake: Math.hypot(this.playerX - LAKE_CENTER.x, this.playerZ - LAKE_CENTER.z),
      distToCrossing: Math.hypot(this.playerX - CROSSING_POINT.x, this.playerZ - CROSSING_POINT.z),
      trainDistToCrossing,
      distToOcean,
      distToWaterfall,
      boatSpeed: activeBoat ? activeBoat.speed : 0,
      stationCrowd,
    });

    // 8. Camera Choreography
    this.updateCamera(dt);
    if (this.inUndergroundRoad) {
      this.camera.position.y = Math.min(
        UNDERGROUND_ROAD_CEILING_Y - 0.72,
        Math.max(UNDERGROUND_ROAD_FLOOR_Y + 0.85, this.camera.position.y)
      );
    }
  }

  private updateCamera(dt: number, snap = false): void {
    // Sync any external direct assignments to camYaw/camPitch/camDistance (e.g. boarding vehicles/teleports)
    if (
      snap ||
      Math.abs(this.camYaw - this.lastCamYawSynced) > 1e-5 ||
      Math.abs(this.camPitch - this.lastCamPitchSynced) > 1e-5 ||
      Math.abs(this.camDistance - this.lastCamDistSynced) > 1e-5
    ) {
      syncSmoothCameraOrbitTargets(this.smoothCam, this.camYaw, this.camPitch, this.camDistance);
      if (snap) {
        this.smoothCam.yaw = this.camYaw;
        this.smoothCam.pitch = this.camPitch;
        this.smoothCam.distance = this.camDistance;
      }
    }

    // Consume buffered HTML5 Pointer Lock mouse look deltas once per frame
    const minPitch = this.isLookToFlyActive() ? -0.78 : -0.18;
    if (this.pointerLocked) {
      const sens = 0.0038 * this.settings.mouseSensitivity * this.settings.cameraSensitivity;
      flushPointerLockDelta(this.pointerLockBuffer, this.smoothCam, sens, minPitch, 1.05);
    }

    // Gentle auto-align behind moving hero/player when not manually dragging screen or mouse-locked
    const onFootOrHero = this.mode === 'playing' && this.activeVehicle === 'none' && !this.skyTaxi.playerOnboard;
    const autoFollowYaw =
      !this.pointerLocked && onFootOrHero && this.lastMoveSpeed > 1.8 && !this.isSitting
        ? this.playerHeading + Math.PI
        : null;
    const autoFollowStrength = this.heroState.isFlying || this.heroState.isWebSwinging ? 0.65 : 0.28;

    if (!snap) {
      stepSmoothCameraOrbit(this.smoothCam, {
        dt,
        isDragging: this.isDragging,
        autoFollowYaw,
        autoFollowStrength,
        minPitch,
        maxPitch: 1.05,
      });
    }
    this.camYaw = this.smoothCam.yaw;
    this.camPitch = this.smoothCam.pitch;
    this.camDistance = this.smoothCam.distance;
    this.lastCamYawSynced = this.camYaw;
    this.lastCamPitchSynced = this.camPitch;
    this.lastCamDistSynced = this.camDistance;

    const damp = snap ? 1 : 1 - Math.exp(-7.2 * dt);

    if (this.mode === 'title') {
      const swayZ = Math.sin(this.elapsed * 0.16) * 0.65;
      const swayY = Math.sin(this.elapsed * 0.22) * 0.14;
      _camTargetPos.set(11.8, 3.0 + swayY, 12.6 + swayZ);
      _camTargetLook.set(-4.0, 2.2, 10.0);
      this.camera.position.lerp(_camTargetPos, Math.min(1, dt * 1.8 + 0.08));
      _camCurrentLook.lerp(_camTargetLook, Math.min(1, dt * 2.0 + 0.08));
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (
      this.mode === 'playing' &&
      this.canalInspectionCamera !== 'player' &&
      isInsideCanalDistrict(this.playerX, this.playerZ, 24, this.canalConfig)
    ) {
      const pose = getCanalInspectionCameraPose(this.canalInspectionCamera, this.canalConfig);
      if (pose) {
        _camTargetPos.set(pose.pos.x, pose.pos.y, pose.pos.z);
        _camTargetLook.set(pose.target.x, pose.target.y, pose.target.z);
        if (snap) {
          this.camera.position.copy(_camTargetPos);
          _camCurrentLook.copy(_camTargetLook);
        } else {
          this.camera.position.lerp(_camTargetPos, damp);
          _camCurrentLook.lerp(_camTargetLook, damp);
        }
        this.camera.lookAt(_camCurrentLook);
        return;
      }
    }

    if (this.mode === 'exhibition_vehicle' && this.exhibitionInspectTargetId) {
      const entry = getExhibitionVehicleById(this.exhibitionInspectTargetId);
      if (entry) {
        if (!this.isDragging) {
          this.camYaw += dt * 0.28;
        }
        const orbitDist = entry.category === 'air' ? 9.5 : entry.id === 'sovereign_ship' ? 18.0 : 6.4;
        const focusY = entry.displayPos.y + (entry.id === 'sovereign_ship' ? 3.4 : 1.5);
        _camTargetLook.set(entry.displayPos.x, focusY, entry.displayPos.z);
        _camTargetPos.set(
          entry.displayPos.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * orbitDist,
          Math.max(entry.displayPos.y + 1.2, focusY + Math.sin(this.camPitch) * orbitDist + 1.1),
          entry.displayPos.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * orbitDist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_camTargetLook, damp);
        this.camera.lookAt(_camCurrentLook);
        return;
      }
    }

    if (this.skyTaxi.playerOnboard) {
      const anchor = this.skyTaxiWorld.getFollowAnchor();
      const skyDist = 11.8;
      const desiredYaw = this.skyTaxi.heading + Math.PI;
      if (!this.isDragging) {
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.0 * dt));
      }
      _camTargetLook.set(
        anchor.x + Math.sin(this.skyTaxi.heading) * 3.0,
        anchor.y + 0.4,
        anchor.z + Math.cos(this.skyTaxi.heading) * 3.0
      );
      _camTargetPos.set(
        anchor.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * skyDist,
        Math.max(2.5, anchor.y + Math.sin(this.camPitch) * skyDist + 2.5),
        anchor.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * skyDist
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.mode === 'camera') {
      const eyeY = this.activeVehicle === 'train' ? 2.18 : this.playerY + 1.68;
      if (this.activeVehicle === 'train') {
        this.trainRig.getWindowSeatTransform(_seatPos, _seatLook);
        this.camera.position.lerp(_seatPos, damp);
      } else if (this.activeVehicle === 'bus') {
        const seat = this.vehiclesWorld.getBusWindowSeatTransform();
        this.camera.position.lerp(seat.position, damp);
      } else {
        _camTargetPos.set(this.playerX, eyeY, this.playerZ);
        this.camera.position.lerp(_camTargetPos, damp);
      }
      const lookDist = 18;
      _camTargetLook.set(
        this.camera.position.x - Math.sin(this.camYaw) * Math.cos(this.camPitch) * lookDist,
        this.camera.position.y - Math.sin(this.camPitch) * lookDist,
        this.camera.position.z - Math.cos(this.camYaw) * Math.cos(this.camPitch) * lookDist
      );
      this.camera.lookAt(_camTargetLook);
      if (Math.abs(this.camera.fov - this.photoFov) > 0.1) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, this.photoFov, damp);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    // Multi-Perspective Expedition Camera System (8 perspectives: Chase, 1st-Person, Cockpit, Free-Roam, Cinematic, Wildlife Obs, Drone)
    const isExpeditionVeh =
      this.activeVehicle === 'hover_glider' ||
      this.activeVehicle === 'dirt_bike_49cc' ||
      this.activeVehicle === 'safari_jeep' ||
      this.activeVehicle === 'vtol_aircraft' ||
      this.activeVehicle === 'jetski_sport' ||
      this.activeVehicle === 'jetski_perf';
    if (isExpeditionVeh || this.cameraPerspective === 'drone' || this.cameraPerspective === 'wildlife_obs' || this.cameraPerspective === 'cinematic') {
      const vehX =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.x
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.x
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.x
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.x
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.x
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.x
          : this.playerX;
      const vehY =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.y
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.y
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.y
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.y
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.y
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.y
          : this.playerY;
      const vehZ =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.z
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.z
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.z
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.z
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.z
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.z
          : this.playerZ;
      const vehH =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.heading
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.heading
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.heading
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.heading
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.heading
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.heading
          : this.playerHeading;
      const vehSpd =
        this.activeVehicle === 'hover_glider'
          ? this.hoverGliderState.speedKmh
          : this.activeVehicle === 'dirt_bike_49cc'
          ? this.dirtBikeState.speedKmh
          : this.activeVehicle === 'safari_jeep'
          ? this.safariJeepState.speedKmh
          : this.activeVehicle === 'vtol_aircraft'
          ? this.vtolState.speedKmh
          : this.activeVehicle === 'jetski_sport'
          ? this.sportJetSkiState.speedKmh
          : this.activeVehicle === 'jetski_perf'
          ? this.perfJetSkiState.speedKmh
          : 0;

      const sinH = Math.sin(vehH);
      const cosH = Math.cos(vehH);
      let targetFov = 54 + Math.min(14, vehSpd * 0.12);

      if (this.cameraPerspective === 'cockpit' && isExpeditionVeh) {
        const seatFwd =
          this.activeVehicle === 'hover_glider'
            ? -0.05
            : this.activeVehicle === 'dirt_bike_49cc'
            ? -0.08
            : this.activeVehicle === 'vtol_aircraft'
            ? 1.1
            : this.activeVehicle === 'safari_jeep'
            ? -0.1
            : -0.15;
        const seatUp =
          this.activeVehicle === 'hover_glider'
            ? 1.52
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 1.54
            : this.activeVehicle === 'vtol_aircraft'
            ? 1.62
            : this.activeVehicle === 'safari_jeep'
            ? 1.72
            : 1.12;
        const seatRight = this.activeVehicle === 'safari_jeep' ? 0.36 : 0;
        _camTargetPos.set(
          vehX + sinH * seatFwd + cosH * seatRight,
          vehY + seatUp,
          vehZ + cosH * seatFwd - sinH * seatRight
        );
        const pitchAim =
          this.activeVehicle === 'hover_glider' || this.activeVehicle === 'vtol_aircraft'
            ? -Math.sin(this.camPitch - 0.16) * 8.0
            : 0;
        const lookDrop = this.activeVehicle === 'dirt_bike_49cc' ? 0.85 : 0.55;
        _camTargetLook.set(vehX + sinH * 14, vehY + seatUp - lookDrop + pitchAim, vehZ + cosH * 14);
        targetFov = this.activeVehicle === 'dirt_bike_49cc' || this.activeVehicle === 'hover_glider' ? 66 : 62;
      } else if (this.cameraPerspective === 'first_person' && isExpeditionVeh) {
        const hoodFwd =
          this.activeVehicle === 'hover_glider'
            ? 0.62
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 0.52
            : this.activeVehicle === 'vtol_aircraft'
            ? 2.4
            : this.activeVehicle === 'safari_jeep'
            ? 1.55
            : 1.05;
        const hoodUp =
          this.activeVehicle === 'hover_glider'
            ? 0.52
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 1.32
            : this.activeVehicle === 'vtol_aircraft'
            ? 1.48
            : this.activeVehicle === 'safari_jeep'
            ? 1.62
            : 0.96;
        const pitchAim =
          this.activeVehicle === 'hover_glider' || this.activeVehicle === 'vtol_aircraft'
            ? -Math.sin(this.camPitch - 0.16) * 12.0
            : 0;
        _camTargetPos.set(vehX + sinH * hoodFwd, vehY + hoodUp, vehZ + cosH * hoodFwd);
        _camTargetLook.set(vehX + sinH * 24, vehY + hoodUp - 0.25 + pitchAim, vehZ + cosH * 24);
        targetFov = 66;
      } else if (this.cameraPerspective === 'drone') {
        const orbitAng = this.isDragging ? this.camYaw : this.elapsed * 0.14 + vehH + Math.PI;
        _camTargetPos.set(
          vehX + Math.sin(orbitAng) * 26,
          vehY + 22,
          vehZ + Math.cos(orbitAng) * 26
        );
        _camTargetLook.set(vehX, vehY + 1.2, vehZ);
        targetFov = 50;
      } else if (this.cameraPerspective === 'cinematic') {
        const sweep = this.elapsed * 0.24;
        const rad =
          this.activeVehicle === 'vtol_aircraft'
            ? 14
            : this.activeVehicle === 'hover_glider'
            ? 3.85
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 5.2
            : 9.5;
        const angleOff =
          this.activeVehicle === 'hover_glider'
            ? vehH + 0.65 + Math.sin(sweep) * 0.55
            : vehH + Math.PI + Math.sin(sweep) * 0.95;
        _camTargetPos.set(
          vehX + Math.sin(angleOff) * rad,
          vehY +
            (this.activeVehicle === 'hover_glider'
              ? 1.35
              : this.activeVehicle === 'dirt_bike_49cc'
              ? 1.85
              : 3.6) +
            Math.sin(sweep * 1.4) * (this.activeVehicle === 'hover_glider' ? 0.35 : 1.1),
          vehZ + Math.cos(angleOff) * rad
        );
        _camTargetLook.set(
          vehX + sinH * (this.activeVehicle === 'hover_glider' ? 0.2 : 1.8),
          vehY + (this.activeVehicle === 'hover_glider' ? 0.45 : 0.95),
          vehZ + cosH * (this.activeVehicle === 'hover_glider' ? 0.2 : 1.8)
        );
        targetFov = 46;
      } else if (this.cameraPerspective === 'wildlife_obs') {
        const t = this.wildlifeViewfinderTarget;
        const eyeY = vehY + 2.1;
        _camTargetPos.set(
          vehX + Math.sin(this.camYaw) * 4.5,
          eyeY + 0.6,
          vehZ + Math.cos(this.camYaw) * 4.5
        );
        if (t) {
          _camTargetLook.set(t.x, t.y + 0.9, t.z);
          targetFov = 32; // Crisp wildlife telephoto zoom!
        } else {
          _camTargetLook.set(
            vehX - Math.sin(this.camYaw) * 22,
            eyeY,
            vehZ - Math.cos(this.camYaw) * 22
          );
          targetFov = 36;
        }
      } else if (this.cameraPerspective === 'free_roam') {
        const dist =
          this.activeVehicle === 'vtol_aircraft'
            ? 12.5
            : this.activeVehicle === 'hover_glider'
            ? 3.4
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 3.8
            : 8.2;
        _camTargetPos.set(
          vehX + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          Math.max(
            vehY + (this.activeVehicle === 'hover_glider' ? 0.15 : 0.6),
            vehY +
              Math.sin(this.camPitch) * dist +
              (this.activeVehicle === 'hover_glider'
                ? 0.72
                : this.activeVehicle === 'dirt_bike_49cc'
                ? 1.05
                : 2.2)
          ),
          vehZ + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        _camTargetLook.set(
          vehX,
          vehY + (this.activeVehicle === 'hover_glider' ? 0.45 : this.activeVehicle === 'dirt_bike_49cc' ? 0.82 : 1.35),
          vehZ
        );
        targetFov = 48;
      } else {
        // Default smooth Rear Chase Camera (with skyward/earthward Look-to-Fly pitch tracking for flying craft!)
        // When PC Pointer Lock mouse-look is active or user recently orbited manually, let the mouse freely steer the camera angle!
        if (!this.isDragging && this.smoothCam.manualOrbitCooldown <= 0.05) {
          const desiredYaw = vehH + Math.PI;
          if (snap) {
            this.camYaw = desiredYaw;
            this.smoothCam.yaw = desiredYaw;
            this.smoothCam.targetYaw = desiredYaw;
            this.lastCamYawSynced = desiredYaw;
          } else {
            let diff = desiredYaw - this.camYaw;
            while (diff > Math.PI) diff -= Math.PI * 2;
            while (diff < -Math.PI) diff += Math.PI * 2;
            this.camYaw += diff * (1 - Math.exp(-4.2 * dt));
          }
        } else if (snap) {
          const desiredYaw = vehH + Math.PI;
          this.camYaw = desiredYaw;
          this.smoothCam.yaw = desiredYaw;
          this.smoothCam.targetYaw = desiredYaw;
          this.lastCamYawSynced = desiredYaw;
        }
        const isFlyingExp = this.activeVehicle === 'hover_glider' || this.activeVehicle === 'vtol_aircraft';
        const chaseDist =
          this.activeVehicle === 'hover_glider'
            ? 4.1
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 3.85
            : this.activeVehicle === 'vtol_aircraft'
            ? 10.6
            : this.activeVehicle === 'safari_jeep'
            ? 6.6
            : 5.5;
        const chaseH =
          this.activeVehicle === 'hover_glider'
            ? 1.42
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 1.75
            : this.activeVehicle === 'vtol_aircraft'
            ? 3.1
            : this.activeVehicle === 'safari_jeep'
            ? 2.65
            : 2.05;
        const lookAhead =
          this.activeVehicle === 'hover_glider'
            ? 1.35
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 1.15
            : this.activeVehicle === 'vtol_aircraft'
            ? 2.2
            : this.activeVehicle === 'safari_jeep'
            ? 1.6
            : 1.8;
        const lookY =
          this.activeVehicle === 'hover_glider'
            ? 0.72
            : this.activeVehicle === 'dirt_bike_49cc'
            ? 0.85
            : this.activeVehicle === 'vtol_aircraft'
            ? 1.35
            : this.activeVehicle === 'safari_jeep'
            ? 1.15
            : 0.7;
        const camX = vehX + Math.sin(this.camYaw) * Math.cos(isFlyingExp ? this.camPitch * 0.65 : 0) * chaseDist;
        const camZ = vehZ + Math.cos(this.camYaw) * Math.cos(isFlyingExp ? this.camPitch * 0.65 : 0) * chaseDist;
        const camGroundFloor = this.inUndergroundRoad
          ? UNDERGROUND_ROAD_FLOOR_Y + 0.85
          : this.homeVaultState.inVault
            ? vaultFloorYAt(camX, camZ) + 0.85
            : Math.max(WATER_LEVEL + 0.75, walkableHeightAt(camX, camZ) + 0.75);
        const pitchVerticalOffset = isFlyingExp
          ? Math.sin(this.camPitch) * chaseDist * 0.78
          : Math.sin(this.camPitch) * 1.4;
        const rawChaseY = isFlyingExp
          ? Math.max(camGroundFloor, vehY + chaseH + pitchVerticalOffset)
          : this.inUndergroundRoad || this.homeVaultState.inVault
          ? Math.max(vehY + 0.95, vehY + chaseH + pitchVerticalOffset)
          : Math.max(WATER_LEVEL + 0.85, vehY + chaseH + pitchVerticalOffset);
        const vaultMaxCamY =
          vehY > VAULT_FLOOR_Y + 0.8 ? vehY + 3.1 : VAULT_CEILING_Y - 1.0;
        const pitchLookShift = isFlyingExp ? -Math.sin(this.camPitch - 0.16) * 2.2 : 0;
        _camTargetPos.set(
          camX,
          this.inUndergroundRoad
            ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.85, rawChaseY)
            : this.homeVaultState.inVault
              ? Math.min(vaultMaxCamY, rawChaseY)
              : rawChaseY,
          camZ
        );
        _camTargetLook.set(vehX + sinH * lookAhead, vehY + lookY + pitchLookShift, vehZ + cosH * lookAhead);
      }

      if (this.inUndergroundRoad) {
        _camTargetPos.y = Math.max(
          UNDERGROUND_ROAD_FLOOR_Y + 0.85,
          Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.85, _camTargetPos.y)
        );
      } else if (this.homeVaultState.inVault) {
        const vaultCeilCap =
          vehY > VAULT_FLOOR_Y + 0.8 ? vehY + 3.4 : VAULT_CEILING_Y - 1.0;
        _camTargetPos.y = Math.min(vaultCeilCap, _camTargetPos.y);
      }

      const camSmooth = snap ? 1 : 1 - Math.exp(-9.5 * dt);
      this.camera.position.lerp(_camTargetPos, camSmooth);
      _camCurrentLook.lerp(_camTargetLook, camSmooth);
      this.camera.lookAt(_camCurrentLook);
      if (Math.abs(this.camera.fov - targetFov) > 0.08) {
        this.camera.fov = THREE.MathUtils.lerp(this.camera.fov, targetFov, camSmooth);
        this.camera.updateProjectionMatrix();
      }
      return;
    }

    if (this.activeVehicle === 'train') {
      if (this.trainViewMode === 'window') {
        // Exact same clean, unobstructed scenic window framing as the Dreamline Bus!
        this.trainRig.getWindowSeatTransform(_seatPos, _seatLook);
        this.camera.position.lerp(_seatPos, 1 - Math.exp(-12 * dt));
        _camCurrentLook.lerp(_seatLook, 1 - Math.exp(-9 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else if (this.trainViewMode === 'driver') {
        this.trainRig.getDriverCabTransform(_seatPos, _seatLook);
        this.camera.position.lerp(_seatPos, 1 - Math.exp(-14 * dt));
        _camCurrentLook.lerp(_seatLook, 1 - Math.exp(-11 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else if (this.trainViewMode === 'cabin') {
        this.trainRig.getCabinWalkTransform(
          this.cabinWalkZ,
          this.cabinWalkX,
          this.camYaw,
          this.camPitch,
          _seatPos,
          _seatLook
        );
        this.camera.position.lerp(_seatPos, 1 - Math.exp(-12 * dt));
        _camCurrentLook.lerp(_seatLook, 1 - Math.exp(-10 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else {
        this.trainRig.getExteriorAnchor(_extAnchor);
        const dist = 14.5;
        const sampleGrade = sampleRailway(this.trainState.t).gradeType;
        const rawY = Math.max(_extAnchor.y + 0.6, _extAnchor.y + Math.sin(this.camPitch) * dist + 2.4);
        const clampedTrainCamY = this.inUndergroundRoad
          ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 1.2, rawY)
          : sampleGrade === 'subway_tunnel'
            ? Math.min(_extAnchor.y + 3.2, rawY)
            : rawY;
        _camTargetPos.set(
          _extAnchor.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          clampedTrainCamY,
          _extAnchor.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_extAnchor, damp);
        this.camera.lookAt(_camCurrentLook);
      }
      return;
    }

    if (this.activeVehicle === 'bus') {
      if (this.trainViewMode === 'window') {
        const seat = this.vehiclesWorld.getBusWindowSeatTransform();
        this.camera.position.lerp(seat.position, 1 - Math.exp(-12 * dt));
        _camCurrentLook.lerp(seat.lookAt, 1 - Math.exp(-9 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else if (this.trainViewMode === 'driver') {
        const cab = this.vehiclesWorld.getBusDriverCabTransform();
        this.camera.position.lerp(cab.position, 1 - Math.exp(-14 * dt));
        _camCurrentLook.lerp(cab.lookAt, 1 - Math.exp(-11 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else {
        const anchor = this.vehiclesWorld.getBusExteriorAnchor();
        if (this.busDriverMode && !this.isDragging && this.busState.speedKmh > 2) {
          const desiredYaw = this.busState.heading + Math.PI;
          let diff = desiredYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-2.8 * dt));
        }
        const dist = 11.5;
        const rawBusY = this.homeVaultState.inVault
          ? Math.max(anchor.y + 1.0, anchor.y + Math.sin(this.camPitch) * dist + 2.2)
          : Math.max(2.2, anchor.y + Math.sin(this.camPitch) * dist + 2.2);
        const busMaxY =
          anchor.y > VAULT_FLOOR_Y + 1.6 ? anchor.y + 3.1 : VAULT_CEILING_Y - 1.0;
        _camTargetPos.set(
          anchor.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          this.homeVaultState.inVault ? Math.min(busMaxY, rawBusY) : rawBusY,
          anchor.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(anchor, damp);
        this.camera.lookAt(_camCurrentLook);
      }
      return;
    }

    if (this.activeVehicle === 'camper') {
      if (this.trainViewMode === 'window' || this.trainViewMode === 'cabin') {
        const view = this.enchantedForest.getCamperViewTransform(this.trainViewMode);
        this.camera.position.lerp(view.position, 1 - Math.exp(-12 * dt));
        _camCurrentLook.lerp(view.lookAt, 1 - Math.exp(-10 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else {
        // Smooth behind-the-van follow camera with mouse orbit support!
        const cx = this.camperState.x;
        const cz = this.camperState.z;
        const baseY = this.homeVaultState.inVault
          ? vaultFloorYAt(cx, cz)
          : walkableHeightAt(cx, cz);
        const cy = baseY + 1.55;
        if (!this.isDragging && Math.abs(this.camperState.speed) > 0.6) {
          const desiredYaw = this.camperState.heading + Math.PI;
          let diff = desiredYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-2.6 * dt));
        }
        const dist = 7.4;
        const rawCamperY = Math.max(cy + 0.6, cy + Math.sin(this.camPitch) * dist + 1.1);
        const camperMaxY = baseY > VAULT_FLOOR_Y + 0.8 ? baseY + 3.2 : VAULT_CEILING_Y - 1.0;
        _camTargetLook.set(cx, cy, cz);
        _camTargetPos.set(
          cx + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          this.homeVaultState.inVault ? Math.min(camperMaxY, rawCamperY) : rawCamperY,
          cz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_camTargetLook, damp);
        this.camera.lookAt(_camCurrentLook);
      }
      return;
    }

    if (this.activeVehicle === 'batmobile') {
      const b = this.batmobileState;
      const by = b.y + 1.25;
      if (b.cameraMode === 'cockpit') {
        const fwdX = Math.sin(b.heading);
        const fwdZ = Math.cos(b.heading);
        _camTargetPos.set(b.x + fwdX * 0.25, b.y + 1.38, b.z + fwdZ * 0.25);
        _camTargetLook.set(b.x + fwdX * 18, b.y + 1.2, b.z + fwdZ * 18);
        this.camera.position.lerp(_camTargetPos, 1 - Math.exp(-14 * dt));
        _camCurrentLook.lerp(_camTargetLook, 1 - Math.exp(-12 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else {
        if (!this.isDragging && Math.abs(b.speed) > 0.8) {
          const desiredYaw = b.heading + Math.PI;
          let diff = desiredYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-3.4 * dt));
        }
        const dist = b.cameraMode === 'cinematic' ? 10.8 : 9.2 + (b.boostActive ? 1.5 : 0);
        const lift = b.cameraMode === 'cinematic' ? 2.8 : 1.9;
        _camTargetLook.set(
          b.x + Math.sin(b.heading) * 3.0,
          by + 0.12,
          b.z + Math.cos(b.heading) * 3.0
        );
        const desiredCamY = Math.max(b.y + 1.1, by + Math.sin(this.camPitch) * dist + lift);
        _camTargetPos.set(
          b.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          b.inVault ? Math.min(VAULT_CEILING_Y - 1.0, desiredCamY) : desiredCamY,
          b.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_camTargetLook, damp);
        this.camera.lookAt(_camCurrentLook);
      }
      return;
    }

    if (this.activeVehicle === 'aetheria_v01') {
      const s = this.aetheriaV01State;
      const isCockpit =
        this.cameraPerspective === 'cockpit' || this.cameraPerspective === 'first_person';
      const targetFov = isCockpit
        ? 62
        : 52 + s.flightMorph * 8 + (this.aetheriaBoostActive ? 6 : 0);
      this.smoothCameraFov += (targetFov - this.smoothCameraFov) * Math.min(1, dt * 4.5);
      if (Math.abs(this.camera.fov - this.smoothCameraFov) > 0.08) {
        this.camera.fov = this.smoothCameraFov;
        this.camera.updateProjectionMatrix();
      }
      if (isCockpit) {
        const view = this.aetheriaV01World.getCockpitViewTransform();
        this.camera.position.lerp(view.position, 1 - Math.exp(-16 * dt));
        _camCurrentLook.lerp(view.lookAt, 1 - Math.exp(-14 * dt));
        this.camera.lookAt(_camCurrentLook);
      } else {
        if (!this.isDragging && (Math.abs(s.speed) > 0.8 || s.flightMorph > 0.15)) {
          const desiredYaw = s.heading + Math.PI;
          let diff = desiredYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-3.6 * dt));
        }
        const dist = 8.4 + s.flightMorph * 3.4 + (this.aetheriaBoostActive ? 1.4 : 0);
        const lift = 1.65 + s.flightMorph * 1.1;
        const ay = s.y + 1.15;
        _camTargetLook.set(
          s.x + Math.sin(s.heading) * (3.0 + s.flightMorph * 2.5),
          ay + 0.15 - s.pitch * 3.0,
          s.z + Math.cos(s.heading) * (3.0 + s.flightMorph * 2.5)
        );
        const desiredCamY = Math.max(
          s.y + 0.9,
          ay + Math.sin(this.camPitch) * dist + lift
        );
        _camTargetPos.set(
          s.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          s.inVault
            ? Math.min(VAULT_CEILING_Y - 1.0, desiredCamY)
            : this.inUndergroundRoad
              ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.8, desiredCamY)
              : desiredCamY,
          s.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_camTargetLook, damp);
        this.camera.lookAt(_camCurrentLook);
      }
      return;
    }

    if (this.activeVehicle === 'dino_tour') {
      const ridingId = this.dinoIslandTourState.ridingVehicleId ?? 'tour_train';
      const rv = this.dinoIslandTourState.vehicles[ridingId];
      const ry = Math.max(WATER_LEVEL + 0.4, walkableHeightAt(rv.x, rv.z));
      if (!this.isDragging) {
        const desiredYaw = rv.heading + Math.PI;
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-2.6 * dt));
      }
      const dist = ridingId === 'tour_train' ? 14.5 : ridingId === 'tour_bus' ? 12.0 : 9.4;
      const lookY = ry + (ridingId === 'tour_bus' ? 3.2 : 2.3);
      _camTargetLook.set(
        rv.x + Math.sin(rv.heading) * 4.5,
        lookY,
        rv.z + Math.cos(rv.heading) * 4.5
      );
      _camTargetPos.set(
        rv.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
        Math.max(ry + 2.6, lookY + Math.sin(this.camPitch) * dist + 2.4),
        rv.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'vault_car' && this.homeVaultState.activeVaultCarId) {
      const car = this.homeVaultState.cars.find(
        (c) => c.id === this.homeVaultState.activeVaultCarId
      );
      if (car) {
        if (!this.isDragging && Math.abs(car.speed) > 0.6) {
          const desiredYaw = car.heading + Math.PI;
          let diff = desiredYaw - this.camYaw;
          while (diff > Math.PI) diff -= Math.PI * 2;
          while (diff < -Math.PI) diff += Math.PI * 2;
          this.camYaw += diff * (1 - Math.exp(-3.6 * dt));
        }
        const dist = 7.4 + (car.boostActive ? 1.25 : 0);
        const rawY = Math.max(car.y + 1.2, car.y + 1.5 + Math.sin(this.camPitch) * dist + 1.55);
        const clampedY = car.inVault ? Math.min(VAULT_CEILING_Y - 1.0, rawY) : rawY;
        _camTargetLook.set(
          car.x + Math.sin(car.heading) * 2.6,
          car.y + 1.2,
          car.z + Math.cos(car.heading) * 2.6
        );
        _camTargetPos.set(
          car.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist,
          clampedY,
          car.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist
        );
        this.camera.position.lerp(_camTargetPos, damp);
        _camCurrentLook.lerp(_camTargetLook, damp);
        this.camera.lookAt(_camCurrentLook);
        return;
      }
    }

    if (this.activeVehicle === 'submarine') {
      const sub = this.submarineState;
      if (!this.isDragging && Math.abs(sub.speed) > 0.6) {
        const desiredYaw = sub.heading + Math.PI;
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.0 * dt));
      }
      const dist = 13.5;
      _camTargetLook.set(
        sub.x + Math.sin(sub.heading) * 3.5,
        sub.y + 0.8,
        sub.z + Math.cos(sub.heading) * 3.5
      );
      const camX = sub.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
      const camZ = sub.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;
      const seabedFloorY = groundHeightAt(camX, camZ) + 1.45;
      const desiredSubCamY = Math.max(seabedFloorY, sub.y + Math.sin(this.camPitch) * dist + 3.4);
      _camTargetPos.set(camX, desiredSubCamY, camZ);
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.snowmanRescueState.phase === 'boarding' || this.snowmanRescueState.phase === 'transporting') {
      const rx = this.snowmanRescueState.jetSkiX;
      const rz = this.snowmanRescueState.jetSkiZ;
      const h = this.snowmanRescueState.jetSkiHeading;
      const desiredYaw = h + Math.PI;
      if (!this.isDragging) {
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.2 * dt));
      }
      const dist = 8.4;
      _camTargetLook.set(rx + Math.sin(h) * 2.5, 1.0, rz + Math.cos(h) * 2.5);
      _camTargetPos.set(
        rx + Math.sin(this.camYaw) * dist,
        3.2,
        rz + Math.cos(this.camYaw) * dist
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'safari_car') {
      const car = this.dinosaurIslandState.safariCar;
      const baseCarY = this.homeVaultState.inVault
        ? vaultFloorYAt(car.x, car.z)
        : walkableHeightAt(car.x, car.z);
      const cy = baseCarY + 1.5;
      if (!this.isDragging && Math.abs(car.speed) > 0.6) {
        const desiredYaw = car.heading + Math.PI;
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-2.8 * dt));
      }
      const dist = 6.6;
      let tx = car.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * dist;
      let ty = Math.max(cy + 1.25, cy + Math.sin(this.camPitch) * dist + 1.65);
      let tz = car.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * dist;

      // Prevent camera from clipping behind intact PAD-01N containment walls when driving inside arena
      if (!this.homeVaultState.inVault) {
        const acx = DINOSAUR_ARENA_CENTER.x;
        const acz = DINOSAUR_ARENA_CENTER.z;
        const ahs = 13.5;
        const insideArena =
          Math.abs(car.x - acx) < ahs - 0.5 && Math.abs(car.z - acz) < ahs - 0.5;
        if (insideArena) {
          const margin = 1.25;
          if (this.dinosaurIslandState.wallsIntact[0]) tx = Math.max(acx - ahs + margin, tx);
          if (this.dinosaurIslandState.wallsIntact[1]) tz = Math.max(acz - ahs + margin, tz);
          if (this.dinosaurIslandState.wallsIntact[2]) tx = Math.min(acx + ahs - margin, tx);
          if (this.dinosaurIslandState.wallsIntact[3]) tz = Math.min(acz + ahs - margin, tz);
          ty = Math.max(ty, cy + 2.1);
        }
      } else {
        const maxCamY = baseCarY > VAULT_FLOOR_Y + 0.8 ? baseCarY + 3.2 : VAULT_CEILING_Y - 1.0;
        ty = Math.min(maxCamY, ty);
      }

      _camTargetLook.set(car.x, cy + 0.25, car.z);
      _camTargetPos.set(tx, ty, tz);
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'airliner') {
      const a = this.airlinerState;
      const airDist = this.inUndergroundRoad ? 21.0 : 26.5 + (a.afterburner ? 3.5 : 0);
      const desiredYaw = a.heading + Math.PI;
      if (!this.isDragging) {
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.4 * dt));
      }
      const airCamX = a.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * airDist;
      const airCamZ = a.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * airDist;
      const airFloor = this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y + 1.4
        : Math.max(WATER_LEVEL + 1.8, walkableHeightAt(airCamX, airCamZ) + 1.8);
      _camTargetLook.set(
        a.x + Math.sin(a.heading) * 6.0,
        a.y + 3.2 - Math.sin(this.camPitch - 0.2) * 3.5,
        a.z + Math.cos(a.heading) * 6.0
      );
      const rawAirY = Math.max(airFloor, a.y + Math.sin(this.camPitch) * airDist + 4.8);
      _camTargetPos.set(
        airCamX,
        this.inUndergroundRoad ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 1.1, rawAirY) : rawAirY,
        airCamZ
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'sky_explorer') {
      const anchor = this.skyExplorerWorld.getFollowAnchor();
      const skyDist = 11.4;
      const desiredYaw = this.skyExplorerState.heading + Math.PI;
      if (!this.isDragging) {
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.4 * dt));
      }
      const skyCamX = anchor.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * skyDist;
      const skyCamZ = anchor.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * skyDist;
      const skyFloor = this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y + 0.9
        : this.homeVaultState.inVault
          ? vaultFloorYAt(skyCamX, skyCamZ) + 0.9
          : Math.max(WATER_LEVEL + 1.0, walkableHeightAt(skyCamX, skyCamZ) + 1.0);
      _camTargetLook.set(
        anchor.x + Math.sin(this.skyExplorerState.heading) * 3.0,
        anchor.y + 0.4 - Math.sin(this.camPitch - 0.22) * 2.6,
        anchor.z + Math.cos(this.skyExplorerState.heading) * 3.0
      );
      const rawSkyY = Math.max(skyFloor, anchor.y + Math.sin(this.camPitch) * skyDist + 2.2);
      const skyMaxY = anchor.y > VAULT_FLOOR_Y + 2.0 ? anchor.y + 3.2 : VAULT_CEILING_Y - 1.0;
      _camTargetPos.set(
        skyCamX,
        this.inUndergroundRoad
          ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.9, rawSkyY)
          : this.homeVaultState.inVault
            ? Math.min(skyMaxY, rawSkyY)
            : rawSkyY,
        skyCamZ
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'orange_heli') {
      const anchor = this.orangeHeliWorld.getFollowAnchor();
      const heliDist = 12.6;
      const desiredYaw = this.orangeHeliState.heading + Math.PI;
      if (!this.isDragging) {
        let diff = desiredYaw - this.camYaw;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.camYaw += diff * (1 - Math.exp(-3.4 * dt));
      }
      const heliCamX = anchor.x + Math.sin(this.camYaw) * Math.cos(this.camPitch) * heliDist;
      const heliCamZ = anchor.z + Math.cos(this.camYaw) * Math.cos(this.camPitch) * heliDist;
      const heliFloor = this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y + 1.0
        : this.homeVaultState.inVault
          ? vaultFloorYAt(heliCamX, heliCamZ) + 1.0
          : Math.max(WATER_LEVEL + 1.2, walkableHeightAt(heliCamX, heliCamZ) + 1.2);
      _camTargetLook.set(
        anchor.x + Math.sin(this.orangeHeliState.heading) * 3.0,
        anchor.y + 0.6 - Math.sin(this.camPitch - 0.22) * 2.8,
        anchor.z + Math.cos(this.orangeHeliState.heading) * 3.0
      );
      const rawHeliY = Math.max(heliFloor, anchor.y + Math.sin(this.camPitch) * heliDist + 2.6);
      const heliMaxY = anchor.y > VAULT_FLOOR_Y + 2.0 ? anchor.y + 3.2 : VAULT_CEILING_Y - 1.0;
      _camTargetPos.set(
        heliCamX,
        this.inUndergroundRoad
          ? Math.min(UNDERGROUND_ROAD_CEILING_Y - 0.9, rawHeliY)
          : this.homeVaultState.inVault
            ? Math.min(heliMaxY, rawHeliY)
            : rawHeliY,
        heliCamZ
      );
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    if (this.activeVehicle === 'boat' && this.activeBoatId) {
      if (this.boatFpvMode) {
        const fpv = this.vehiclesWorld.getBoatBowFpvTransform(this.activeBoatId);
        this.camera.position.lerp(fpv.position, 1 - Math.exp(-14 * dt));
        _camCurrentLook.lerp(fpv.lookAt, 1 - Math.exp(-14 * dt));
        this.camera.lookAt(_camCurrentLook);
        return;
      }
      const boat = this.boats.find((b) => b.id === this.activeBoatId);
      const bx = boat ? boat.x : this.playerX;
      const bz = boat ? boat.z : this.playerZ;
      const boatDist =
        this.activeBoatId === 'sovereign_ship'
          ? 24.0
          : this.activeBoatId === 'bamboo_catamaran' || this.activeBoatId === 'tribal_outrigger'
          ? 10.6
          : 7.4;
      if (this.homeVaultState.inVault) {
        const boatFloorY = vaultFloorYAt(bx, bz);
        const lookY = boatFloorY + (this.activeBoatId === 'sovereign_ship' ? 3.2 : 1.45);
        const rawBoatY = Math.max(
          boatFloorY + 1.2,
          boatFloorY + 2.0 + Math.sin(this.camPitch) * boatDist
        );
        const boatMaxY = boatFloorY > VAULT_FLOOR_Y + 0.8 ? boatFloorY + 3.2 : VAULT_CEILING_Y - 1.0;
        _camTargetLook.set(bx, lookY, bz);
        _camTargetPos.set(
          bx + Math.sin(this.camYaw) * Math.cos(this.camPitch) * boatDist,
          Math.min(boatMaxY, rawBoatY),
          bz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * boatDist
        );
      } else {
        _camTargetLook.set(bx, this.activeBoatId === 'sovereign_ship' ? 4.2 : 1.45, bz);
        _camTargetPos.set(
          bx + Math.sin(this.camYaw) * Math.cos(this.camPitch) * boatDist,
          Math.max(1.8, (this.activeBoatId === 'sovereign_ship' ? 4.6 : 1.85) + Math.sin(this.camPitch) * boatDist),
          bz + Math.cos(this.camYaw) * Math.cos(this.camPitch) * boatDist
        );
      }
      this.camera.position.lerp(_camTargetPos, damp);
      _camCurrentLook.lerp(_camTargetLook, damp);
      this.camera.lookAt(_camCurrentLook);
      return;
    }

    // Scale-aware, critically damped spring third-person follow camera for Player & Heroes!
    const metrics = getScaleGameplayMetrics(
      this.icelandState.playerScale,
      this.isSitting,
      this.transportMode === 'bicycle'
    );

    const vehicleDistBonus =
      !this.icelandState.isGiant && this.transportMode === 'bicycle'
        ? 0.85
        : !this.icelandState.isGiant && this.transportMode === 'skateboard'
        ? 0.45
        : 0;
    const inHomeInterior =
      Math.abs(this.playerX - HOME_CENTER.x) < 6.4 && Math.abs(this.playerZ - HOME_CENTER.z) < 5.4;
    const heroScaleBoost =
      this.heroState.activeHeroId
        ? Math.max(1, getHeroById(this.heroState.activeHeroId).mobility.scaleMultiplier * 0.96)
        : 1;
    const baseDist = inHomeInterior
      ? Math.min(this.camDistance, 3.3)
      : (this.camDistance + vehicleDistBonus) * heroScaleBoost;
    const effectiveDist = baseDist * metrics.cameraDistanceMultiplier;
    const camAnchorY = this.smoothVisualY - this.jumpState.offsetY * 0.56;
    const focusHeight = metrics.cameraFocusHeight * (heroScaleBoost > 1.1 ? 1.28 : 1);

    const horiz = Math.cos(this.camPitch) * effectiveDist;
    const rawDirX = Math.sin(this.camYaw) * horiz;
    const rawDirZ = Math.cos(this.camYaw) * horiz;

    // Pre-filtered 10-step AABB + three-mesh-bvh accelerated camera clearance (zero per-frame GC!)
    let desiredBoomScale = 1.0;
    if (!this.icelandState.isGiant && !this.homeVaultState.inVault) {
      const reach = Math.hypot(rawDirX, rawDirZ) + 2.0;
      const nearbyCamColliders = this._nearbyCamColliders;
      nearbyCamColliders.length = 0;
      for (let i = 0; i < this.allColliders.length; i++) {
        const c = this.allColliders[i];
        if (c.maxY !== undefined && this.playerY > c.maxY) continue;
        if (c.minY !== undefined && this.playerY + 1.5 < c.minY) continue;
        if (
          this.playerX + reach < c.minX - 0.5 ||
          this.playerX - reach > c.maxX + 0.5 ||
          this.playerZ + reach < c.minZ - 0.5 ||
          this.playerZ - reach > c.maxZ + 0.5
        ) {
          continue;
        }
        nearbyCamColliders.push(c);
      }
      if (nearbyCamColliders.length > 0) {
        const steps = 10;
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          const testX = this.playerX + rawDirX * f;
          const testZ = this.playerZ + rawDirZ * f;
          let hit = false;
          for (let i = 0; i < nearbyCamColliders.length; i++) {
            const c = nearbyCamColliders[i];
            if (testX > c.minX - 0.5 && testX < c.maxX + 0.5 && testZ > c.minZ - 0.5 && testZ < c.maxZ + 0.5) {
              hit = true;
              break;
            }
          }
          if (hit) {
            desiredBoomScale = Math.max(0.32, (s - 1) / steps);
            break;
          }
        }
      }

      // Secondary three-mesh-bvh precision wall-clearance probe for complex architecture/tunnels
      if (this.bvhRaycaster.meshCount > 0 && !this.inUndergroundRoad && !this.inUndergroundMetro && !this.inUndergroundCave) {
        const rawVertY = Math.sin(this.camPitch) * effectiveDist + 0.35 * metrics.cameraDistanceMultiplier;
        this._camFocusVec.set(this.playerX, camAnchorY + focusHeight, this.playerZ);
        this._camDesiredVec.set(
          this.playerX + rawDirX * desiredBoomScale,
          camAnchorY + focusHeight + rawVertY * desiredBoomScale,
          this.playerZ + rawDirZ * desiredBoomScale
        );
        const bvhHit = this.bvhRaycaster.raycastCameraClearance(
          this._camFocusVec,
          this._camDesiredVec,
          0.48,
          this._camClearanceVec
        );
        if (bvhHit) {
          const totalLen = this._camFocusVec.distanceTo(this._camDesiredVec);
          if (totalLen > 0.35) {
            const safeLen = this._camFocusVec.distanceTo(bvhHit);
            desiredBoomScale = Math.min(desiredBoomScale, Math.max(0.32, (safeLen / totalLen) * desiredBoomScale));
          }
        }
      }
    }

    const probeX = this.playerX + rawDirX * Math.min(desiredBoomScale, this.smoothCam.boomScale);
    const probeZ = this.playerZ + rawDirZ * Math.min(desiredBoomScale, this.smoothCam.boomScale);
    const groundAtCam = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y
      : this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y
        : this.inUndergroundMetro
          ? getUndergroundMetroFloorY(probeX, probeZ)
          : this.inUndergroundCave
            ? getCaveFloorHeightAt(probeX, probeZ)
            : walkableHeightWithFloor(probeX, probeZ, this.playerY);
    const minCamY = this.homeVaultState.inVault
      ? VAULT_FLOOR_Y + 0.9
      : this.inUndergroundRoad
        ? UNDERGROUND_ROAD_FLOOR_Y + 0.9
        : this.inUndergroundMetro
          ? groundAtCam + 0.85
          : this.inUndergroundCave
            ? groundAtCam + 0.9
            : groundAtCam + metrics.cameraGroundClearance;
    const maxCamY = this.homeVaultState.inVault
      ? VAULT_CEILING_Y - 1.0
      : this.inUndergroundRoad
        ? UNDERGROUND_ROAD_CEILING_Y - 0.85
        : this.inUndergroundMetro
          ? METRO_FLOOR_Y + 9.2
          : this.inUndergroundCave
            ? CAVE_FLOOR_Y + 9.2
            : undefined;

    const rigOut = stepSmoothCameraRig(this.smoothCam, {
      dt,
      anchorX: this.playerX,
      anchorY: camAnchorY,
      anchorZ: this.playerZ,
      velX: this.playerVx,
      velY: this.heroState.isFlying ? this.heroState.flyVelY : this.jumpState.velocityY,
      velZ: this.playerVz,
      baseDistance: effectiveDist,
      focusHeight,
      desiredBoomScale,
      minCamY,
      maxCamY,
      baseFov: 52 + metrics.cameraFovBonus,
      verticalLift: 0.35 * metrics.cameraDistanceMultiplier,
      isFlying: this.heroState.isFlying,
      isWebSwinging: this.heroState.isWebSwinging,
      isSprinting: this.lastIsSprinting,
      isHero: this.heroState.activeHeroId !== null,
    });

    if (Math.abs(this.camera.fov - rigOut.fov) > 0.04) {
      this.camera.fov = rigOut.fov;
      this.camera.updateProjectionMatrix();
    }

    this.camera.position.set(rigOut.posX, rigOut.posY, rigOut.posZ);
    _camCurrentLook.set(rigOut.lookX, rigOut.lookY, rigOut.lookZ);
    this.camera.lookAt(_camCurrentLook);
  }

  private emitHudSnapshot(): void {
    this.container.dataset.camYaw = this.camYaw.toFixed(3);
    this.container.dataset.camFov = this.camera.fov.toFixed(1);
    this.container.dataset.oceanSwimSeconds = this.snowmanRescueState.oceanSwimSeconds.toFixed(1);
    this.container.dataset.wakeActive = String(this.regionsWorld.getWakeField().getActiveCount());
    const baseLoc = getLocationAt(this.playerX, this.playerZ);
    const midnightOpen = isMidnightFrontierOpen(this.timeHours);
    const inMidnightValley =
      midnightOpen &&
      Math.hypot(
        this.playerX - MIDNIGHT_FRONTIER_PORTAL_POS.x,
        this.playerZ - MIDNIGHT_FRONTIER_PORTAL_POS.z
      ) < MIDNIGHT_FRONTIER_VALLEY_RADIUS;
    const exhibitionSubzone = getExhibitionSubzoneLabel(this.playerX, this.playerY, this.playerZ);
    const loc = this.homeVaultState.inVault
      ? {
          ...baseLoc,
          name: 'Secret Superhero Vault',
          jpName: 'ரகசிய பாதாள அரங்கம்',
          subtitle: 'En Illam Hidden Sub-Floor · 7 Hero Suits & 4 Rideable Cars',
        }
      : inMidnightValley
        ? {
            ...baseLoc,
            name: 'The Midnight Frontier',
            jpName: 'நள்ளிரவு எல்லை',
            subtitle: 'In-World Glowing Night Valley',
          }
        : exhibitionSubzone
          ? {
              ...baseLoc,
              name: exhibitionSubzone,
              jpName: 'உலகப் போக்குவரத்து கண்காட்சி',
              subtitle: 'Ocean Universal Transportation Exhibition Complex',
            }
          : baseLoc;
    const period = getTimePeriod(this.timeHours);
    const currentStation = STATIONS[this.trainState.currentStationIndex];
    const nearbyStationIndex =
      this.activeVehicle === 'none'
        ? findNearbyStationIndex(this.playerX, this.playerZ, 18.0)
        : null;
    const canTransferToIceland =
      this.activeVehicle === 'train' &&
      this.trainState.phase === 'stopped' &&
      Boolean(currentStation?.connectsToIceland);

    const playerRegion = getRegionAt(this.playerX, this.playerZ);
    const effectiveTempC = computeEffectiveTemperatureC(
      this.season,
      this.weather,
      this.timeHours,
      playerRegion,
      this.manualTemperatureC
    );

    const snapshot: HudSnapshot = {
      location: loc,
      regionId: playerRegion,
      timeHours: this.timeHours,
      timeFormatted: formatClockTime(this.timeHours),
      period,
      weather: this.weather,
      season: this.season,
      temperatureC: effectiveTempC,
      manualTemperatureC: this.manualTemperatureC,
      isNightMode: period === 'night',
      lanternOn: this.playerLanternState.isOn,
      transportMode: this.transportMode,
      activeVehicle: this.activeVehicle,
      activeBoatId: this.activeBoatId,
      boatFpvMode: this.boatFpvMode,
      playerX: this.playerX,
      playerY: this.playerY,
      playerZ: this.playerZ,
      playerHeading: this.playerHeading,
      isSitting: this.isSitting,
      isSwimming: this.isSwimming,
      isJumping: this.jumpState.isAirborne,
      floodLevel: this.extremeWeatherState.floodLevel,
      tsunamiActive: this.extremeWeatherState.tsunamiWaveHeight > 0.5 && getWeatherProfile(this.weather).hasTsunamiWave,
      isOnTrain: this.activeVehicle === 'train',
      trainViewMode: this.trainViewMode,
      train: {
        ...this.trainState,
        routePlan: this.trainState.routePlan
          ? {
              ...this.trainState.routePlan,
              selectedStopIndices: [...this.trainState.routePlan.selectedStopIndices],
              allUpcomingIndices: [...this.trainState.routePlan.allUpcomingIndices],
              visitedStopIndices: [...this.trainState.routePlan.visitedStopIndices],
              skippedStopIndices: [...this.trainState.routePlan.skippedStopIndices],
            }
          : null,
      },
      activeTicket: this.activeTicket ? { ...this.activeTicket } : null,
      iceland: { ...this.icelandState },
      nearbyStationIndex,
      bus: { ...this.busState },
      boats: this.boats.map((b) => ({ ...b })),
      camper: { ...this.camperState },
      skyExplorer: {
        x: this.skyExplorerState.x,
        y: this.skyExplorerState.y,
        z: this.skyExplorerState.z,
        speedKmh: this.skyExplorerState.speedKmh,
        altitudeM: this.skyExplorerState.altitudeM,
        boostActive: this.skyExplorerState.boostActive,
      },
      orangeHeli: {
        name: this.orangeHeliState.name,
        speedKmh: this.orangeHeliState.speedKmh,
        altitudeM: this.orangeHeliState.altitudeM,
        boostActive: this.orangeHeliState.boostActive,
      },
      camping: { ...this.campingState },
      home: { ...this.homeState },
      companion: { ...this.companionState },
      companionMemory: {
        ...this.companionMemory,
        visitedRegions: [...this.companionMemory.visitedRegions],
        memoriesLog: [...this.companionMemory.memoriesLog],
        spokenIds: [...this.companionMemory.spokenIds],
      },
      activePrompt: this.findNearestInteractable(),
      discoveredSpotIds: Array.from(this.discoveredSpots),
      recentNotice: this.recentNotice,
      canExitTrain:
        this.activeVehicle === 'train' &&
        (this.trainState.phase === 'stopped' || this.trainDriverMode),
      canExitBus:
        this.activeVehicle === 'bus' &&
        (this.busState.phase === 'stopped' || (this.busDriverMode && this.busState.speedKmh < 3)),
      canTransferToIceland,
      dinosaurIsland: extractDinosaurIslandHud(this.dinosaurIslandState),
      dinoSanctuary: extractDinoSanctuaryHud(
        this.dinoSanctuaryState,
        this.activeVehicle === 'safari_car'
          ? this.dinosaurIslandState.safariCar.x
          : this.playerX,
        this.activeVehicle === 'safari_car'
          ? this.dinosaurIslandState.safariCar.z
          : this.playerZ,
        this.season,
        this.weather
      ),
      dinoTour: extractDinoIslandTourHud(this.dinoIslandTourState),
      safariCarSpeedKmh: this.dinosaurIslandState.safariCar.speedKmh,
      trainDriverMode: this.trainDriverMode,
      busDriverMode: this.busDriverMode,
      navigation:
        this.navTarget && !this.inUndergroundCave
          ? computeNavigationState(
              this.playerX,
              this.playerZ,
              this.playerHeading,
              this.navTarget
            )
          : null,
      busDispatch: {
        ...this.busDispatch,
        destination: this.busDispatch.destination ? { ...this.busDispatch.destination } : null,
      },
      skyTaxi: {
        ...this.skyTaxi,
        destination: this.skyTaxi.destination ? { ...this.skyTaxi.destination } : null,
      },
      midnightFrontierOpen: midnightOpen,
      inUndergroundCave: this.inUndergroundCave,
      caveAreaName: this.inUndergroundCave
        ? getCaveChamberAt(this.playerX, this.playerZ).name
        : null,
      exhibitionTestVehicleId: this.exhibitionTestVehicleId,
      hero: { ...this.heroState },
      batmobile: { ...this.batmobileState },
      metroDestruction: {
        score: 0,
        buildingsDestroyed: 0,
        totalBuildings: 0,
        propsDestroyed: 0,
        totalProps: 0,
        inMetroCity: false,
      },
      stationAnnouncement: this.activeStationAnnouncement
        ? {
            id: this.activeStationAnnouncement.id,
            stationName: this.activeStationAnnouncement.stationName,
            localName: this.activeStationAnnouncement.localName,
            regionTag: this.activeStationAnnouncement.regionTag,
            chimeName: this.activeStationAnnouncement.chimeName,
            text: this.activeStationAnnouncement.text,
            eventKind: this.activeStationAnnouncement.eventKind,
          }
        : null,
      inUndergroundMetro: this.inUndergroundMetro,
      metroStationId: this.inUndergroundMetro ? this.metroStationId : null,
      metroStationName: this.inUndergroundMetro ? getMetroStationById(this.metroStationId).name : null,
      subwayTrainStatus: this.subwayState.statusLabel,
      subwayTrainAtPlatform: this.subwayState.phase === 'stopped',
      subwayRidingTo: this.subwayRidingTo,
      airliner: {
        speedKmh: this.airlinerState.speedKmh,
        altitudeM: this.airlinerState.altitudeM,
        throttle: this.airlinerState.throttle,
        afterburner: this.airlinerState.afterburner,
        landingGearDown: this.airlinerState.landingGearDown,
        onGround: this.airlinerState.onGround,
      },
      parachuteActive: this.parachuteState.active,
      homeVault: (() => {
        const activeCar = this.homeVaultState.activeVaultCarId
          ? this.homeVaultState.cars.find((c) => c.id === this.homeVaultState.activeVaultCarId)
          : null;
        const inMega =
          this.homeVaultState.inVault && isInsideMegaChamber(this.playerX, this.playerZ);
        const megaDistM = inMega
          ? getVaultMegaChamberDistanceM(this.playerX, this.playerZ)
          : 0;
        this.container.dataset.megaChamberDistM = String(megaDistM);
        this.container.dataset.inMegaChamber = String(inMega);
        return {
          inPersonalHome: isPlayerInsidePersonalHome(
            this.playerX,
            this.playerY,
            this.playerZ,
            this.homeVaultState.inVault
          ),
          hatchUnlocked: this.homeVaultState.hatchUnlocked,
          hatchOpenProgress: this.homeVaultState.hatchOpenProgress,
          inVault: this.homeVaultState.inVault,
          elevatorPhase: this.homeVaultState.elevatorPhase,
          elevatorProgress: this.homeVaultState.elevatorProgress,
          elevatorY: this.homeVaultState.elevatorY,
          exitGateOpen: this.homeVaultState.exitGateOpen,
          exitGateProgress: this.homeVaultState.exitGateProgress,
          activeVaultCarName: activeCar ? getVaultCarSpec(activeCar.id).name : null,
          activeVaultCarSpeedKmh: activeCar ? activeCar.speedKmh : 0,
          activeVaultCarBoost: activeCar ? activeCar.boostActive : false,
          megaChamberDistanceM: megaDistM,
          inMegaChamber: inMega,
        };
      })(),
      submarine: {
        active: this.activeVehicle === 'submarine',
        depthM: Number(this.submarineState.depth.toFixed(1)),
        speedKmh: this.submarineState.speedKmh,
        submerged: this.submarineState.submerged,
        searchlightOn: this.submarineState.searchlightOn,
      },
      snowmanRescue: {
        phase: this.snowmanRescueState.phase,
        enabled: this.snowmanRescueState.enabled,
        oceanSwimSeconds: this.snowmanRescueState.oceanSwimSeconds,
        thresholdSeconds: this.snowmanRescueState.thresholdSeconds,
        inOceanWater:
          this.activeVehicle === 'none' &&
          this.isSwimming &&
          !this.inUndergroundCave &&
          !this.inUndergroundMetro &&
          !this.homeVaultState.inVault &&
          isOceanAt(this.playerX, this.playerZ),
        rescuesCompleted: this.snowmanRescueState.rescuesCompleted,
      },
      snowmanTaxi: this.snowmanTaxiState,
      cameraPerspective: this.cameraPerspective,
      expedition: {
        jeep: { ...this.safariJeepState },
        vtol: { ...this.vtolState },
        sportJetSki: { ...this.sportJetSkiState },
        perfJetSki: { ...this.perfJetSkiState },
        dirtBike: { ...this.dirtBikeState },
        hoverGlider: { ...this.hoverGliderState },
      },
      wildlife: {
        totalSpecies: WILDLIFE_SPECIES_CATALOG.length,
        discoveredIds: Array.from(this.wildlifeDiscoveredIds),
        photographedIds: Array.from(this.wildlifePhotographedIds),
        nearestTarget: this.wildlifeViewfinderTarget,
        activeCount: this.wildlifeActors.length,
      },
      underwater: {
        submerged: this.underwaterAtmo.submerged,
        depthM: Number(this.underwaterAtmo.depthM.toFixed(1)),
        vignetteAlpha: this.underwaterAtmo.vignetteAlpha,
        reefZoneName: this.underwaterAtmo.submerged
          ? (OCEAN_REEF_ZONES.find(
              (z) =>
                Math.hypot(this.camera.position.x - z.x, this.camera.position.z - z.z) <=
                z.radius * 1.45
            )?.name ?? this.underwaterAtmo.biomeName)
          : null,
        oceanBiomeId: this.underwaterAtmo.biomeId,
        oceanBiomeName:
          this.underwaterAtmo.submerged || isOceanAt(this.playerX, this.playerZ)
            ? this.underwaterAtmo.biomeName
            : null,
        vignetteTintRgb: this.underwaterAtmo.vignetteTintRgb,
      },
      autoRainClimate: this.dynamicClimateState.enabled,
      trainDriverNotch: this.trainDriverNotch,
      trainGradeType: sampleRailway(this.trainState.t).gradeType,
      trainCallStatus: this.trainState.callTarget
        ? this.trainState.callTarget.arrived
          ? `Arrived at ${this.trainState.callTarget.label} · Press E to Board`
          : `Coming to ${this.trainState.callTarget.label} (${Math.max(1, Math.round(this.trainState.etaSeconds))}s)`
        : null,
      inUndergroundRoad: this.inUndergroundRoad,
      undergroundRoadHubName: this.inUndergroundRoad
        ? getNearestUndergroundPortal(this.playerX, this.playerZ).regionLabel
        : null,
      undergroundRoadMode: this.inUndergroundRoad
        ? (() => {
            const d = getUndergroundVehicleDomain(this.activeVehicle);
            return d === 'blocked' ? 'land' : d;
          })()
        : null,
      aetheriaV01: {
        mode: this.aetheriaV01State.mode,
        flightMorph: this.aetheriaV01State.flightMorph,
        doorsOpen: this.aetheriaV01State.doorsOpen,
        finish: this.aetheriaV01State.finish,
        colorCycleActive: this.aetheriaV01State.colorCycleActive,
        liveSwatchHex: sampleAetheriaDynamicPaint(this.aetheriaV01State).swatchHex,
        nextColorShiftSec: getAetheriaNextColorShiftSec(this.aetheriaV01State),
        speedKmh: this.aetheriaV01State.speedKmh,
        altitudeM: this.aetheriaV01State.altitudeM,
        propulsionPower: this.aetheriaV01State.propulsionPower,
        boostActive: this.aetheriaBoostActive,
        onWater: this.aetheriaV01State.onWater,
        submerged: this.aetheriaV01State.submerged,
        depthM: Number((this.aetheriaV01State.depthM ?? 0).toFixed(1)),
        topSpeedKmh: this.aetheriaV01State.topSpeedKmh,
        unlimitedSpeed: this.aetheriaV01State.unlimitedSpeed,
      },
      grandPrix: { ...this.grandPrixRaceState },
      voxelSky: {
        onSkyIsles: isOnFloatingVoxelIsles(this.playerX, this.playerY, this.playerZ),
        nearSkyLiftPier: isOnVoxelSkyLiftPier(this.playerX, this.playerZ, 4),
        selectedMaterial: this.voxelSelectedMaterial,
        placedBlockCount: this.voxelBlocks.length,
        ringsCollected: this.voxelCollectedRings.size,
        totalRings: VOXEL_SKY_RINGS.length,
        ringScore: this.voxelRingScore,
      },
      canalDistrict: {
        inDistrict: isInsideCanalDistrict(this.playerX, this.playerZ, 18, this.canalConfig),
        inCanalWater: isInCanalWater(this.playerX, this.playerY, this.playerZ, this.canalConfig).inWater,
        activeCamera: this.canalInspectionCamera,
        config: { ...this.canalConfig },
        trainSpeedKmh: this.canalTrainSpeedKmh,
        trainStatus: this.canalTrainStatus,
      },
      wildlifeIsland: { ...this.wildlifeIslandHud },
      creatorCount: this.creatorStudioWorld.getSummaries().length,
      fps: this.smoothedFps,
    };
    this.callbacks.onHudUpdate(snapshot);
  }

  // ---- Vega Grand Prix, Vaanam Voxel Sky Isles & 3D Creator Studio Public APIs ----

  public teleportToGrandPrix(spawnRacer = false): void {
    this.teleportTo(GRAND_PRIX_SPAWN.x, GRAND_PRIX_SPAWN.z, 'Vega Grand Prix & Stunt Island');
    const gridHeading = GRAND_PRIX_CHECKPOINTS[0]?.heading ?? Math.PI * 0.5;
    this.playerHeading = gridHeading;
    this.grandPrixRaceState = { ...this.grandPrixRaceState, onIsland: true };
    if (spawnRacer) {
      this.batmobileState = {
        ...this.batmobileState,
        x: GRAND_PRIX_SPAWN.x,
        y: GRAND_PRIX_DECK_Y + 0.16,
        z: GRAND_PRIX_SPAWN.z,
        heading: gridHeading,
        speed: 0,
        speedKmh: 0,
        inVault: false,
      };
      this.batmobileWorld.group.visible = true;
      this.boardBatmobile();
      this.showNotice('Spawned Racer on Vega Grand Prix Grid! Hit Nitro Pads & Stunt Ramps!');
    }
    this.emitHudSnapshot();
  }

  public resetGrandPrixRace(): void {
    this.grandPrixRaceState = createInitialGrandPrixRaceState();
    this.stuntPhysicsState = createInitialStuntPhysicsState();
    this.showNotice('Vega Grand Prix lap timer reset — cross Start/Finish to begin!');
    this.emitHudSnapshot();
  }

  public teleportToVoxelSkyIsles(): void {
    if (this.activeVehicle === 'batmobile') {
      this.exitBatmobile();
    }
    this.teleportTo(VOXEL_ISLES_SPAWN.x, VOXEL_ISLES_SPAWN.z, 'Vaanam Voxel Sky Isles');
    this.audio.playStationChime();
    this.showNotice('Arrived at Vaanam Voxel Sky Isles (34m) · Press B to place blocks or try Jump Pads!');
    this.emitHudSnapshot();
  }

  public teleportToCanalDistrict(): void {
    if (this.activeVehicle === 'batmobile') {
      this.exitBatmobile();
    }
    this.canalInspectionCamera = 'player';
    this.japaneseCanalDistrictWorld.group.visible = true;
    this.teleportTo(
      CANAL_DISTRICT_SPAWN.x,
      CANAL_DISTRICT_SPAWN.z,
      'Sakura Horikawa Canal District'
    );
    this.playerHeading = 0;
    this.camYaw = Math.PI;
    this.camPitch = 0.24;
    this.updateCamera(0.016, true);
    this.audio.playStationChime();
    this.showNotice(
      'Arrived at Sakura Horikawa Canal · Use Inspection Cameras & Tune Proportions below!'
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setCanalInspectionCamera(camId: CanalInspectionCameraId): void {
    this.canalInspectionCamera = camId;
    this.japaneseCanalDistrictWorld.group.visible = true;
    this.updateCamera(0.016, true);
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public updateCanalConfig(partial: Partial<CanalDistrictConfig>): void {
    this.canalConfig = this.japaneseCanalDistrictWorld.rebuild(partial);
    registerActiveCanalConfigForTerrain(this.canalConfig);
    if (isInsideCanalDistrict(this.playerX, this.playerZ, 12, this.canalConfig)) {
      const safeY = walkableHeightWithFloor(this.playerX, this.playerZ, this.playerY);
      if (!this.isSwimming) {
        this.playerY = safeY;
        this.smoothVisualY = safeY;
      }
    }
    this.updateCamera(0.016, this.canalInspectionCamera !== 'player');
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public resetCanalConfig(): void {
    this.updateCanalConfig({ ...DEFAULT_CANAL_CONFIG });
    this.showNotice('Sakura Horikawa Canal proportions reset to default.');
  }

  public teleportToWildlifeIsland(landmarkId: WildlifeIslandLandmarkId = 'camp'): void {
    if (this.activeVehicle === 'batmobile') {
      this.exitBatmobile();
    }
    this.canalInspectionCamera = 'player';
    this.wildlifeIslandWorld.group.visible = true;
    const landmark =
      WILDLIFE_ISLAND_LANDMARKS.find((l) => l.id === landmarkId) ?? WILDLIFE_ISLAND_LANDMARKS[0];
    this.teleportTo(landmark.x, landmark.z, landmark.name);
    this.playerHeading = landmark.heading;
    this.camYaw = landmark.heading - Math.PI;
    this.camPitch = 0.22;
    this.wildlifeIslandHud = { ...this.wildlifeIslandHud, onIsland: true };
    this.wildlifeIslandWorld.update(
      this.wildlifeIslandActors,
      this.elapsed,
      this.timeHours >= 18.8 || this.timeHours <= 5.4
    );
    this.updateCamera(0.016, true);
    this.audio.playStationChime();
    this.showNotice(
      `Arrived at ${landmark.name} · Explore 14 lively wildlife species across savanna, lagoon & jungle!`
    );
    this.renderImmediate();
    this.emitHudSnapshot();
  }

  public setVoxelMaterial(materialId: VoxelMaterialId): void {
    this.voxelSelectedMaterial = materialId;
    this.emitHudSnapshot();
  }

  public placeVoxelBlock(): void {
    const res = placeVoxelInFront(
      this.voxelBlocks,
      this.playerX,
      this.playerY,
      this.playerZ,
      this.playerHeading,
      this.voxelSelectedMaterial
    );
    if (!res.placed) {
      this.showNotice('Voxel block limit reached (420 blocks) — remove some blocks first.');
      return;
    }
    this.voxelBlocks = res.blocks;
    registerActiveVoxelBlocksForFloor(this.voxelBlocks);
    this.voxelSkyIslesWorld.syncPlayerBlocks(this.voxelBlocks);
    saveVoxelBlocks(this.voxelBlocks);
    this.audio.playDoorChime();
    this.emitHudSnapshot();
  }

  public removeVoxelBlock(): void {
    const res = removeVoxelInFront(
      this.voxelBlocks,
      this.playerX,
      this.playerY,
      this.playerZ,
      this.playerHeading
    );
    if (!res.removed) return;
    this.voxelBlocks = res.blocks;
    registerActiveVoxelBlocksForFloor(this.voxelBlocks);
    this.voxelSkyIslesWorld.syncPlayerBlocks(this.voxelBlocks);
    saveVoxelBlocks(this.voxelBlocks);
    this.audio.playLand(0.85);
    this.emitHudSnapshot();
  }

  public buildVoxelPresetNow(presetId: VoxelPresetId): void {
    const ax = this.playerX + Math.sin(this.playerHeading) * 6.5;
    const az = this.playerZ + Math.cos(this.playerHeading) * 6.5;
    this.voxelBlocks = buildVoxelPreset(this.voxelBlocks, presetId, ax, Math.max(VOXEL_MAIN_Y, this.playerY), az);
    registerActiveVoxelBlocksForFloor(this.voxelBlocks);
    this.voxelSkyIslesWorld.syncPlayerBlocks(this.voxelBlocks);
    saveVoxelBlocks(this.voxelBlocks);
    this.audio.playStationChime();
    this.showNotice(`Built Voxel ${presetId.replace('_', ' ')} (${this.voxelBlocks.length} blocks total)!`);
    this.emitHudSnapshot();
  }

  public resetVoxelBlocks(): void {
    this.voxelBlocks = createStarterVoxelBlocks();
    registerActiveVoxelBlocksForFloor(this.voxelBlocks);
    this.voxelSkyIslesWorld.syncPlayerBlocks(this.voxelBlocks);
    saveVoxelBlocks(this.voxelBlocks);
    this.showNotice('Reset Vaanam Voxel Sky Isles to starter pagoda!');
    this.emitHudSnapshot();
  }

  public spawnCreatorBlueprint(bp: CreatorBlueprint): SpawnedCreationSummary {
    const spawnDist = 7.5;
    const ax = this.playerX + Math.sin(this.playerHeading) * spawnDist;
    const az = this.playerZ + Math.cos(this.playerHeading) * spawnDist;
    const ay = walkableHeightWithFloor(ax, az, this.playerY);
    const positioned: CreatorBlueprint = {
      ...bp,
      anchorX: Number(ax.toFixed(2)),
      anchorY: Number(ay.toFixed(2)),
      anchorZ: Number(az.toFixed(2)),
    };
    const summary = this.creatorStudioWorld.spawnBlueprint(positioned);
    this.creatorStudioWorld.group.visible = true;
    saveCreatorBlueprints(this.creatorStudioWorld.getBlueprints());
    this.audio.playStationChime();
    this.showNotice(
      summary.riderCount && summary.riderCount > 0
        ? `Spawned "${summary.name}" with ${summary.riderCount} lively people riding aboard!`
        : `Spawned 3D Creation "${summary.name}" right in front of you!`
    );
    this.emitHudSnapshot();
    return summary;
  }

  public async spawnGlbModelFile(file: File, targetHeightM = 4.5): Promise<SpawnedCreationSummary> {
    const buffer = await file.arrayBuffer();
    const spawnDist = 7.5;
    const ax = this.playerX + Math.sin(this.playerHeading) * spawnDist;
    const az = this.playerZ + Math.cos(this.playerHeading) * spawnDist;
    const ay = walkableHeightWithFloor(ax, az, this.playerY);
    const summary = await this.creatorStudioWorld.spawnGlbFromBuffer(
      buffer,
      file.name,
      ax,
      ay,
      az,
      targetHeightM
    );
    this.creatorStudioWorld.group.visible = true;
    this.audio.playStationChime();
    this.showNotice(
      summary.riderCount && summary.riderCount > 0
        ? `Imported "${summary.name}" with ${summary.riderCount} people riding aboard!`
        : `Imported 3D Model "${summary.name}" into the world!`
    );
    this.emitHudSnapshot();
    return summary;
  }

  public removeCreatorItem(id: string): boolean {
    const ok = this.creatorStudioWorld.removeCreation(id);
    if (ok) {
      saveCreatorBlueprints(this.creatorStudioWorld.getBlueprints());
      this.emitHudSnapshot();
    }
    return ok;
  }

  public clearCreatorItems(): void {
    this.creatorStudioWorld.clearAllCreations();
    saveCreatorBlueprints([]);
    this.showNotice('Cleared all custom 3D creations from the world.');
    this.emitHudSnapshot();
  }

  public getCreatorSummaries(): SpawnedCreationSummary[] {
    return this.creatorStudioWorld.getSummaries();
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const status = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (status === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    if (this.suspended) {
      this.lastFrameMs = performance.now();
      this.frameId = window.setTimeout(this.tick, 180);
      return;
    }

    const nowMs = performance.now();
    const rawMs = Math.max(1, nowMs - this.lastFrameMs);
    const rawDt = rawMs / 1000;
    this.lastFrameMs = nowMs;
    const dt = filterFrameDt(this.filteredDt, rawDt, this.isSoftwareGl);
    this.filteredDt = dt;
    this.elapsed += dt;
    this.frameStepCounter = (this.frameStepCounter + 1) & 0x7fffffff;

    // Adaptive FPS & Dynamic DPR Governor — automatically reduces fill-rate & bloom when device lags!
    if (!this.isSoftwareGl) {
      this.avgFrameMs = this.avgFrameMs * 0.92 + Math.min(rawMs, 100) * 0.08;
      this.smoothedFps = Math.max(5, Math.min(120, Math.round(1000 / Math.max(8, this.avgFrameMs))));
      this.dprAdjustTimer += dt;
      if (this.dprAdjustTimer >= 1.2) {
        this.dprAdjustTimer = 0;
        const minDyn = this.cachedQualityProfile?.minDynamicDpr ?? 0.65;
        if (this.avgFrameMs > 24.5) {
          let changed = false;
          if (!this.adaptiveBloomSuppressed) {
            this.adaptiveBloomSuppressed = true;
            changed = true;
          }
          if (this.dynamicDprScale > minDyn + 0.01) {
            this.dynamicDprScale = Math.max(minDyn, Number((this.dynamicDprScale - 0.08).toFixed(2)));
            changed = true;
          }
          if (changed) this.applyQualitySettings();
        } else if (this.avgFrameMs < 15.8) {
          let changed = false;
          if (this.dynamicDprScale < 0.99) {
            this.dynamicDprScale = Math.min(1.0, Number((this.dynamicDprScale + 0.04).toFixed(2)));
            changed = true;
          } else if (this.adaptiveBloomSuppressed) {
            this.adaptiveBloomSuppressed = false;
            changed = true;
          }
          if (changed) this.applyQualitySettings();
        }
      }
    }

    this.updateSimulation(dt);

    // Refresh directional shadow map based on quality profile (throttled further under load)
    if (this.renderer.shadowMap.enabled) {
      this.shadowFrameCounter = (this.shadowFrameCounter + 1) % Math.max(1, this.targetShadowRefreshInterval);
      if (this.shadowFrameCounter === 0) {
        this.renderer.shadowMap.needsUpdate = true;
      }
    }

    this.renderSceneFrame();

    this.hudEmitTimer += dt;
    if (this.hudEmitTimer >= 0.35) {
      this.hudEmitTimer = 0;
      this.emitHudSnapshot();
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    this.resizeObserver.disconnect();

    this.exitPointerLock();
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    window.removeEventListener('blur', this.onWindowBlur);
    if (typeof document !== 'undefined') {
      document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    }
    const dom = this.renderer.domElement;
    dom.removeEventListener('pointerdown', this.onPointerDown);
    window.removeEventListener('pointermove', this.onPointerMove);
    window.removeEventListener('pointerup', this.onPointerUp);
    window.removeEventListener('pointercancel', this.onPointerUp);
    dom.removeEventListener('wheel', this.onWheel);
    dom.removeEventListener('webglcontextlost', this.onContextLost);

    this.terrainChunkWorker?.terminate();
    this.terrainChunkWorker = null;
    this.pendingChunkJobs.clear();
    this.interactableSpatialIndex.clear();
    this.bvhRaycaster.dispose();

    this.audio.dispose();
    this.playerLanternRig.dispose();
    this.playerRig.dispose();
    this.companionRig.dispose();
    this.personalHome.dispose();
    this.regionsWorld.dispose();
    this.sakuraTunnelChannelWorld.dispose();
    this.adventureSkyBridgeWorld.dispose();
    this.undergroundRoadWorld.dispose();
    this.vehiclesWorld.dispose();
    this.enchantedForest.dispose();
    this.firefliesWorld.dispose();
    this.wildlifeWorld.dispose();
    this.birdFlockingWorld.dispose();
    this.heroRig.dispose();
    this.batmobileWorld.dispose();
    this.aetheriaV01World.dispose();
    this.heroVfxWorld.dispose();
    this.homeVaultWorld.dispose();
    this.airportMetroWorld.dispose();
    this.oceanServicesWorld.dispose();
    this.underwaterOceanWorld.dispose();
    this.snowmanTaxiWorld.dispose();
    this.dinosaurIslandWorld.dispose();
    this.peopleSystem.dispose();
    this.navigationGuide.dispose();
    this.midnightPortal.dispose();
    this.avsSnowHouse.dispose();
    this.frozenKingdom.dispose();
    this.skyExplorerWorld.dispose();
    this.orangeHeliWorld.dispose();
    this.vehicleGarageWorld.dispose();
    this.skyTaxiWorld.dispose();
    this.exhibitionComplexWorld.dispose();
    this.desertOasisWorld.dispose();
    this.grandPrixIslandWorld.dispose();
    this.livingTrafficWorld.dispose();
    this.voxelSkyIslesWorld.dispose();
    this.creatorStudioWorld.dispose();
    this.japaneseCanalDistrictWorld.dispose();
    this.wildlifeIslandWorld.dispose();
    this.trainRig.dispose();
    this.extremeWeather3D.dispose();
    this.nature.dispose();
    this.architecture.dispose();
    this.skyWater.dispose();
    this.textures.dispose();
    this.composer?.dispose();
    this.composerRenderTarget?.dispose();
    this.renderer.dispose();
    if (dom.parentElement === this.container) {
      this.container.removeChild(dom);
    }
  }
}
