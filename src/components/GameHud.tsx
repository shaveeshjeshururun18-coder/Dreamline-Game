import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  Bell,
  Bike,
  Binoculars,
  Bus,
  Car,
  ChevronDown,
  ChevronUp,
  Clock,
  CloudLightning,
  CloudSun,
  Compass,
  Eye,
  EyeOff,
  Flame,
  Footprints,
  Home,
  Layers,
  Map as MapIcon,
  Megaphone,
  MountainSnow,
  Navigation,
  Pause,
  Plane,
  RefreshCw,
  RotateCcw,
  Route,
  Shield,
  Ship,
  Smartphone,
  Snowflake,
  TrainFront,
  Video,
  Volume2,
  VolumeX,
  Building2,
  Box,
  Camera,
  Flag,
  Hammer,
  Sparkles,
  Trash2,
  Wand2,
  Wrench,
  Waves,
  Wind,
  X,
  Zap,
} from 'lucide-react';
import type { HudSnapshot, TrainBoardingStatus, TrainViewMode, TransportMode } from '../game/types';
import {
  MAX_PLAYER_VOXELS,
  VOXEL_PALETTE,
  type VoxelMaterialId,
  type VoxelPresetId,
} from '../game/voxelSkyIsles';
import {
  CANAL_INSPECTION_CAMERAS,
  type CanalDistrictConfig,
  type CanalInspectionCameraId,
} from '../game/japaneseCanalDistrict';
import {
  WILDLIFE_ISLAND_LANDMARKS,
  type WildlifeIslandLandmarkId,
} from '../game/wildlifeIsland';
import { getHeroById, getHeroOutfitById, getHeroPowerOptions } from '../game/heroCharacters';
import {
  CAMERA_PERSPECTIVES,
  type CameraPerspectiveMode,
} from '../game/expeditionVehicles';
import {
  AETHERIA_FINISHES,
  AETHERIA_FINISH_ORDER,
  AETHERIA_SPEED_PRESETS_KMH,
  type AetheriaFinishId,
} from '../game/aetheriaV01';
import { SEASON_LABELS, TIME_PERIOD_LABELS, WEATHER_LABELS } from '../game/timeWeather';
import { getWeatherProfile } from '../game/extremeWeather';
import { REGION_LABELS } from '../game/terrain';
import { STATIONS } from '../game/railway';
import { BUS_STOPS } from '../game/vehicles';
import { MobileJoystick } from './MobileJoystick';
import { CompanionSpeechBanner } from './CompanionBar';
import { DinoSanctuaryPanel } from './DinoSanctuaryPanel';
import type { DinoTourVehicleId } from '../game/dinoIslandTour';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  atmosphereOpen: boolean;
  hudHidden?: boolean;
  onToggleHudHidden?: () => void;
  onToggleMap: () => void;
  onOpenTransitMap: () => void;
  onOpenMobilePhone: () => void;
  onToggleAtmosphere: () => void;
  onToggleMute: () => void;
  onOpenPause: () => void;
  onToggleGiantSmall: () => void;
  onToggleIglooMan: () => void;
  onOpenRouteSelect: () => void;
  onSetTrainView: (view: TrainViewMode) => void;
  onEnterIceland: () => void;
  onGoHome: () => void;
  onInteractClick: () => void;
  onToggleTrainView: () => void;
  onSelectTransport: (mode: TransportMode) => void;
  onRingBicycleBell: () => void;
  onToggleCamperDoors: () => void;
  onToggleCamperRoof: () => void;
  onToggleCamperLights: () => void;
  onToggleCamperHazards: () => void;
  onJoystickMove: (right: number, forward: number, active?: boolean) => void;
  onMobileSprintChange: (active: boolean) => void;
  onJump: () => void;
  onFireAk47: () => void;
  onToggleSafariCar: () => void;
  onSpawnDinoWave: () => void;
  onClearNavigation: () => void;
  onCallBusToNavTarget: () => void;
  onBoardDispatchedBus: () => void;
  onCancelMobileBus: () => void;
  onBoardSkyTaxi: () => void;
  onCancelSkyTaxi: () => void;
  onReturnToExhibition: () => void;
  onSetTrainDriverMode: (enabled: boolean) => void;
  onTrainHorn: () => void;
  onTrainDoors: () => void;
  onSetBusDriverMode: (enabled: boolean) => void;
  onBusHorn: () => void;
  onBusDoors: () => void;
  onExitUndergroundCave: () => void;
  onToggleBoatFpv: (fpv: boolean) => void;
  onSkyVertical: (ascend: boolean, descend: boolean) => void;
  onOpenHeroArmory: () => void;
  onHeroPrimaryPower: () => void;
  onHeroSecondaryPower: () => void;
  onHeroFlightOrSpecial: () => void;
  onCycleHeroOutfit: () => void;
  onToggleHeroHelmet: () => void;
  onSpawnBatmobile: (teleportToMetro: boolean) => void;
  onToggleBatmobileCanopy: () => void;
  onToggleBatmobileLights: () => void;
  onCycleBatmobileCamera: () => void;
  onRepairBatmobile: () => void;
  onExitBatmobile: () => void;
  onToggleHomeVaultHatch: () => void;
  onToggleVaultExitGate: () => void;
  onEnterHomeVault: () => void;
  onExitHomeVault: () => void;
  onExitVaultCar: () => void;
  onToggleVaultCarLights: () => void;
  onSetSubmarineDiveHold: (delta: -1 | 0 | 1) => void;
  onToggleSubmarineSearchlight: () => void;
  onExitSubmarine: () => void;
  onRideUndergroundMetro: (targetStationId: 'metro_central' | 'metro_airport') => void;
  onExitUndergroundMetro: () => void;
  onExitAirliner: (withParachute: boolean) => void;
  onToggleParachute: () => void;
  onToggleLantern: () => void;
  onOpenSnowmanTaxi: () => void;
  onMorphSnowmanCycleJetSki: () => void;
  onCancelSnowmanTaxi: () => void;
  onOpenWildlifeGuide: () => void;
  onPhotographWildlife: () => void;
  onBoardExpeditionVehicle: (
    kind:
      | 'safari_jeep'
      | 'vtol_aircraft'
      | 'jetski_sport'
      | 'jetski_perf'
      | 'dirt_bike_49cc'
      | 'hover_glider'
  ) => void;
  onExitExpeditionVehicle: () => void;
  onToggleSafariJeepLights: () => void;
  onToggleVtolHoverMode: () => void;
  onDirtBikeRev: (active: boolean) => void;
  onDirtBikeWheelie: (active: boolean) => void;
  onBicycleWheelie: (active: boolean) => void;
  onToggleDirtBikeKickstand: () => void;
  onVtolVertical: (ascend: boolean, descend: boolean) => void;
  onSetCameraPerspective: (mode: CameraPerspectiveMode) => void;
  onCycleCameraPerspective: () => void;
  onSelectHeroPowerOption: (index: number) => void;
  onHeroDodge: () => void;
  onToggleSpiderDive: () => void;
  onSetTrainDriverNotch: (notch: -1 | 0 | 1 | 2 | 3) => void;
  onJumpTrainSection: (section: 'surface' | 'elevated' | 'sky_bridge' | 'subway') => void;
  onCallTrainToPlayer?: () => void;
  onOpenUndergroundHub?: () => void;
  onSwitchUndergroundPreset?: (vehicleId: string) => void;
  onExitUndergroundRoad?: () => void;
  onBoardSubmarine: () => void;
  onSetSwimDiveHold: (delta: -1 | 0 | 1) => void;
  onToggleAetheriaFlight: () => void;
  onToggleAetheriaSubmarine?: () => void;
  onToggleAetheriaDoors: () => void;
  onSetAetheriaFinish: (finish: AetheriaFinishId) => void;
  onToggleAetheriaColorCycle: () => void;
  onSetAetheriaTopSpeed?: (kmh: number) => void;
  onAdjustAetheriaTopSpeed?: (deltaKmh: number) => void;
  onToggleAetheriaUnlimitedSpeed?: () => void;
  onExitAetheriaV01: () => void;
  onStopSnowmanRescue: () => void;
  onSetSnowmanRescueEnabled: (enabled: boolean) => void;
  onSpawnDinoSanctuarySpecies?: (speciesId: string) => void;
  onVisitDinoSanctuarySpecies?: (speciesId: string) => void;
  onDropDinoSanctuaryFood?: (kind: 'leaves' | 'meat') => void;
  onPetDinoSanctuaryCreature?: (creatureId?: string) => void;
  onFeedDinoSanctuaryCreature?: (creatureId?: string) => void;
  onInspectNearestDinoSanctuary?: () => void;
  onCloseDinoSanctuaryInspector?: () => void;
  onResetDinoSanctuary?: () => void;
  onRefreshPopulation?: () => void;
  onRebalanceDinoWildlife?: () => void;
  onBoardDinoTour?: (vehicleId: DinoTourVehicleId) => void;
  onStartRidingExploringDinoIsland?: () => void;
  onExitDinoTour?: () => void;
  onToggleDinosaurGate?: () => void;
  onGoToNorthWaterBridge?: () => void;
  onTriggerDinoSanctuaryWave?: () => void;
  onSetDinoSanctuaryWavesEnabled?: (enabled: boolean) => void;
  onOpenCreatorStudio?: () => void;
  onTeleportGrandPrix?: (spawnRacer?: boolean) => void;
  onResetGrandPrix?: () => void;
  onTeleportVoxelSky?: () => void;
  onSelectVoxelMaterial?: (id: VoxelMaterialId) => void;
  onPlaceVoxel?: () => void;
  onRemoveVoxel?: () => void;
  onBuildVoxelPreset?: (presetId: VoxelPresetId) => void;
  onResetVoxels?: () => void;
  onTeleportCanalDistrict?: () => void;
  onSetCanalCamera?: (camId: CanalInspectionCameraId) => void;
  onUpdateCanalConfig?: (partial: Partial<CanalDistrictConfig>) => void;
  onResetCanalConfig?: () => void;
  onTeleportWildlifeIsland?: (landmarkId?: WildlifeIslandLandmarkId) => void;
}

function formatLapTime(sec: number | null): string {
  if (sec === null || !Number.isFinite(sec) || sec <= 0) return '--:--.--';
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const centis = Math.floor((rem - whole) * 100);
  return `${String(mins).padStart(2, '0')}:${String(whole).padStart(2, '0')}.${String(centis).padStart(2, '0')}`;
}

function formatBoardingStatus(status: TrainBoardingStatus): string {
  switch (status) {
    case 'arriving':
      return 'Arriving';
    case 'boarding':
      return 'Boarding Now';
    case 'waiting':
      return 'Waiting · Doors Open';
    case 'departing':
      return 'Departing';
    default:
      return 'In Transit';
  }
}

const SkateboardIcon: React.FC<{ className?: string }> = ({ className }) => (
  <svg
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.9"
    strokeLinecap="round"
    strokeLinejoin="round"
    className={className}
    aria-hidden="true"
  >
    <path d="M3 12.5c1.5 1.2 3 1.5 5 1.5h8c2 0 3.5-.3 5-1.5" />
    <circle cx="7.5" cy="17" r="1.6" />
    <circle cx="16.5" cy="17" r="1.6" />
  </svg>
);

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  atmosphereOpen,
  hudHidden = false,
  onToggleHudHidden,
  onToggleMap,
  onOpenTransitMap,
  onOpenMobilePhone,
  onToggleAtmosphere,
  onToggleMute,
  onOpenPause,
  onToggleGiantSmall,
  onToggleIglooMan,
  onOpenRouteSelect,
  onSetTrainView,
  onEnterIceland,
  onGoHome,
  onInteractClick,
  onToggleTrainView,
  onSelectTransport,
  onRingBicycleBell,
  onToggleCamperDoors,
  onToggleCamperRoof,
  onToggleCamperLights,
  onToggleCamperHazards,
  onJoystickMove,
  onMobileSprintChange,
  onJump,
  onToggleSafariCar,
  onClearNavigation,
  onCallBusToNavTarget,
  onBoardDispatchedBus,
  onCancelMobileBus,
  onBoardSkyTaxi,
  onCancelSkyTaxi,
  onReturnToExhibition,
  onSetTrainDriverMode,
  onTrainHorn,
  onTrainDoors,
  onSetBusDriverMode,
  onBusHorn,
  onBusDoors,
  onExitUndergroundCave,
  onToggleBoatFpv,
  onSkyVertical,
  onOpenHeroArmory,
  onHeroPrimaryPower,
  onHeroSecondaryPower,
  onHeroFlightOrSpecial,
  onCycleHeroOutfit,
  onToggleHeroHelmet,
  onSpawnBatmobile,
  onToggleBatmobileCanopy,
  onToggleBatmobileLights,
  onCycleBatmobileCamera,
  onRepairBatmobile,
  onExitBatmobile,
  onToggleHomeVaultHatch,
  onToggleVaultExitGate,
  onEnterHomeVault,
  onExitHomeVault,
  onExitVaultCar,
  onToggleVaultCarLights,
  onSetSubmarineDiveHold,
  onToggleSubmarineSearchlight,
  onExitSubmarine,
  onRideUndergroundMetro,
  onExitUndergroundMetro,
  onExitAirliner,
  onToggleParachute,
  onToggleLantern,
  onOpenSnowmanTaxi,
  onMorphSnowmanCycleJetSki,
  onCancelSnowmanTaxi,
  onOpenWildlifeGuide,
  onPhotographWildlife,
  onBoardExpeditionVehicle,
  onExitExpeditionVehicle,
  onToggleSafariJeepLights,
  onToggleVtolHoverMode,
  onDirtBikeRev,
  onDirtBikeWheelie,
  onBicycleWheelie,
  onToggleDirtBikeKickstand,
  onVtolVertical,
  onSetCameraPerspective,
  onCycleCameraPerspective,
  onSelectHeroPowerOption,
  onHeroDodge,
  onToggleSpiderDive,
  onSetTrainDriverNotch,
  onJumpTrainSection,
  onCallTrainToPlayer,
  onOpenUndergroundHub,
  onSwitchUndergroundPreset,
  onExitUndergroundRoad,
  onBoardSubmarine,
  onSetSwimDiveHold,
  onToggleAetheriaFlight,
  onToggleAetheriaSubmarine,
  onToggleAetheriaDoors,
  onSetAetheriaFinish,
  onToggleAetheriaColorCycle,
  onSetAetheriaTopSpeed,
  onAdjustAetheriaTopSpeed,
  onToggleAetheriaUnlimitedSpeed,
  onExitAetheriaV01,
  onStopSnowmanRescue,
  onSetSnowmanRescueEnabled,
  onSpawnDinoSanctuarySpecies,
  onVisitDinoSanctuarySpecies,
  onDropDinoSanctuaryFood,
  onPetDinoSanctuaryCreature,
  onFeedDinoSanctuaryCreature,
  onInspectNearestDinoSanctuary,
  onCloseDinoSanctuaryInspector,
  onResetDinoSanctuary,
  onRefreshPopulation,
  onRebalanceDinoWildlife,
  onBoardDinoTour,
  onStartRidingExploringDinoIsland,
  onExitDinoTour,
  onToggleDinosaurGate,
  onGoToNorthWaterBridge,
  onTriggerDinoSanctuaryWave,
  onSetDinoSanctuaryWavesEnabled,
  onOpenCreatorStudio,
  onTeleportGrandPrix,
  onResetGrandPrix,
  onTeleportVoxelSky,
  onSelectVoxelMaterial,
  onPlaceVoxel,
  onRemoveVoxel,
  onBuildVoxelPreset,
  onResetVoxels,
  onTeleportCanalDistrict,
  onSetCanalCamera,
  onUpdateCanalConfig,
  onResetCanalConfig,
  onTeleportWildlifeIsland,
}) => {
  const [canalTuneOpen, setCanalTuneOpen] = React.useState(false);
  const periodLabel = TIME_PERIOD_LABELS[hud.period].name;
  const weatherLabel = WEATHER_LABELS[hud.weather].name;
  const seasonLabel = SEASON_LABELS[hud.season].name;
  const regionLabel = REGION_LABELS[hud.regionId];
  const nextStation = STATIONS[hud.train.nextStationIndex];
  const currentStation = STATIONS[hud.train.currentStationIndex];
  const nearbyStation =
    hud.nearbyStationIndex !== null ? STATIONS[hud.nearbyStationIndex] : null;
  const routePlan = hud.train.routePlan;
  const routeDestStation = routePlan ? STATIONS[routePlan.destinationIndex] : null;
  const nextBusStop = BUS_STOPS[hud.bus.nextStopIndex];
  const currentBusStop = BUS_STOPS[hud.bus.currentStopIndex];
  const activeBoat = hud.activeBoatId
    ? hud.boats.find((b) => b.id === hud.activeBoatId)
    : null;

  const isRidingRailOrBus = hud.activeVehicle === 'train' || hud.activeVehicle === 'bus';
  const showJoystick =
    !isRidingRailOrBus ||
    (hud.activeVehicle === 'train' && (hud.trainViewMode === 'cabin' || hud.trainDriverMode)) ||
    (hud.activeVehicle === 'bus' && hud.busDriverMode);
  const isDrivingBoat = hud.activeVehicle === 'boat';
  const isDrivingSubmarine = hud.activeVehicle === 'submarine';
  const isDrivingCamper = hud.activeVehicle === 'camper';
  const isDrivingSafariCar = hud.activeVehicle === 'safari_car';
  const isFlyingSkyExplorer = hud.activeVehicle === 'sky_explorer';
  const isFlyingOrangeHeli = hud.activeVehicle === 'orange_heli';
  const isDrivingBatmobile = hud.activeVehicle === 'batmobile';
  const isDrivingAetheriaV01 = hud.activeVehicle === 'aetheria_v01';
  const [customAetheriaSpeed, setCustomAetheriaSpeed] = React.useState('1000');
  const isDrivingVaultCar = hud.activeVehicle === 'vault_car';
  const isFlyingAirliner = hud.activeVehicle === 'airliner';
  const isDrivingSafariJeep = hud.activeVehicle === 'safari_jeep';
  const isRidingDirtBike = hud.activeVehicle === 'dirt_bike_49cc';
  const isFlyingHoverGlider = hud.activeVehicle === 'hover_glider';
  const isFlyingVtol = hud.activeVehicle === 'vtol_aircraft';
  const isRidingSportJetSki = hud.activeVehicle === 'jetski_sport';
  const isRidingPerfJetSki = hud.activeVehicle === 'jetski_perf';
  const isRidingJetSki = isRidingSportJetSki || isRidingPerfJetSki;
  const activeHeroSpec = hud.hero.activeHeroId ? getHeroById(hud.hero.activeHeroId) : null;
  const activeHeroOutfit =
    activeHeroSpec && hud.hero.activeHeroId
      ? getHeroOutfitById(hud.hero.activeHeroId, hud.hero.activeOutfitId)
      : null;
  const activeHeroPowerOptions =
    activeHeroSpec && hud.hero.activeHeroId ? getHeroPowerOptions(hud.hero.activeHeroId) : [];
  const activeHeroPower =
    activeHeroPowerOptions[hud.hero.activePowerIndex] ?? activeHeroPowerOptions[0] ?? null;
  const activeCamSpec =
    CAMERA_PERSPECTIVES.find((c) => c.id === hud.cameraPerspective) ?? CAMERA_PERSPECTIVES[0];

  const handleUtilityClick =
    (fn: () => void) => (e: React.MouseEvent<HTMLButtonElement>) => {
      e.currentTarget.blur();
      fn();
    };

  if (hudHidden) {
    return (
      <div
        data-testid="hud-hidden-container"
        className="fixed inset-0 z-10 pointer-events-none flex items-start justify-end p-4 sm:p-5 md:p-7"
      >
        {hud.underwater.submerged && (
          <div
            data-testid="underwater-vignette"
            className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-300"
            style={{
              background: `radial-gradient(circle at 50% 42%, rgba(${hud.underwater.vignetteTintRgb ?? '4, 34, 58'}, 0.06) 36%, rgba(${hud.underwater.vignetteTintRgb ?? '4, 34, 58'}, ${Math.min(
                0.72,
                0.26 + hud.underwater.vignetteAlpha * 0.44
              ).toFixed(2)}) 100%)`,
            }}
          />
        )}
        {onToggleHudHidden && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-show-all-btn"
            aria-label="Show all HUD options (Z)"
            title="Show All HUD Options [Z]"
            onClick={handleUtilityClick(onToggleHudHidden)}
            className="pointer-events-auto relative z-10 min-h-[40px] h-10 px-3 flex items-center justify-center gap-1.5 rounded-md bg-[#161124]/72 hover:bg-[#231B38]/92 border border-[#F5D6C0]/30 text-[#FAF5EF] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shadow-md"
          >
            <Eye className="w-4 h-4 text-[#F4BE98] shrink-0" />
            <span>Show UI</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="fixed inset-0 z-10 pointer-events-none flex flex-col justify-between p-4 sm:p-5 md:p-7">
      {/* Underwater Ocean Radial Vignette (Zero backdrop-blur for crisp WebGL performance) */}
      {hud.underwater.submerged && (
        <div
          data-testid="underwater-vignette"
          className="fixed inset-0 pointer-events-none z-0 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at 50% 42%, rgba(${hud.underwater.vignetteTintRgb ?? '4, 34, 58'}, 0.06) 36%, rgba(${hud.underwater.vignetteTintRgb ?? '4, 34, 58'}, ${Math.min(
              0.72,
              0.26 + hud.underwater.vignetteAlpha * 0.44
            ).toFixed(2)}) 100%)`,
          }}
        />
      )}
      {/* Top Perimeter Row */}
      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 sm:gap-3">
        {/* Top-Left: Editorial Location, Tamil Script, Season & Time */}
        <div className="shrink-0 min-w-[232px] sm:min-w-[256px] max-w-full sm:max-w-[300px] md:max-w-[340px] lg:max-w-[420px] xl:max-w-[500px] w-fit overflow-hidden rounded-lg bg-[#161124]/82 border border-[#F5E8DC]/18 px-3 py-1.5">
          <div className="flex items-baseline gap-2 min-w-0 max-w-full overflow-hidden text-shadow-soft">
            <h1 className="font-display text-sm sm:text-base md:text-lg font-semibold tracking-wide text-[#FAF5EF] truncate min-w-0">
              {hud.location.name}
            </h1>
            <span className="hidden lg:inline font-display text-xs text-[#F4C9AD] truncate min-w-0 max-w-[160px] shrink">
              {hud.location.jpName}
            </span>
          </div>
          <div className="mt-0.5 sm:mt-1 flex flex-wrap items-center gap-1.5 sm:gap-2 text-[11px] sm:text-xs text-[#F2E5DC]/90 text-shadow-subtle">
            <span className="font-mono-tabular font-medium text-[#FCE2C8]">
              {hud.timeFormatted}
            </span>
            <span aria-hidden="true">·</span>
            <span>{periodLabel}</span>
            <span aria-hidden="true" className="hidden sm:inline">·</span>
            <span className="hidden sm:inline">{seasonLabel}</span>
            <span aria-hidden="true" className="hidden md:inline">·</span>
            <span className="hidden md:inline">{weatherLabel}</span>
            <span aria-hidden="true" className="hidden lg:inline">·</span>
            <span className="hidden lg:inline text-[#F4C9AD]">{regionLabel.name}</span>
          </div>
          {hud.dinosaurIsland.onIsland && (
            <div
              data-testid="triangle-track-hud"
              className="mt-1.5 pt-1.5 border-t border-amber-400/25 flex flex-col gap-1 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-amber-300 truncate">
                  ▲ Triangle Track · {hud.dinosaurIsland.triangleTrack.activePlaceOrder}/
                  {hud.dinosaurIsland.triangleTrack.totalPlaces}{' '}
                  {hud.dinosaurIsland.triangleTrack.activePlaceName}
                </span>
                <span className="font-mono-tabular text-[10px] text-amber-200/85 shrink-0">
                  {hud.dinosaurIsland.triangleTrack.visitedCount}/
                  {hud.dinosaurIsland.triangleTrack.totalPlaces} Explored
                </span>
              </div>
              <div className="text-[10px] text-[#F2E5DC]/85 leading-snug">
                {hud.dinosaurIsland.triangleTrack.activePlaceSubtitle}
                <span className="text-amber-200/90">
                  {' '}
                  · Next: {hud.dinosaurIsland.triangleTrack.nextPlaceName} (
                  {hud.dinosaurIsland.triangleTrack.distanceToNextM}m)
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1 pt-0.5">
                {hud.dinosaurIsland.triangleTrack.places.map((p) => (
                  <span
                    key={p.id}
                    className={`px-1.5 py-0.5 rounded text-[9px] font-semibold tracking-tight border ${
                      p.isCurrent
                        ? 'bg-amber-400/25 border-amber-300/70 text-amber-100'
                        : p.visited
                        ? 'bg-emerald-500/20 border-emerald-400/45 text-emerald-200'
                        : 'bg-slate-900/55 border-slate-500/35 text-slate-300/80'
                    }`}
                  >
                    {p.order}. {p.shortName}
                  </span>
                ))}
              </div>
              {onSpawnDinoSanctuarySpecies &&
                onDropDinoSanctuaryFood &&
                onPetDinoSanctuaryCreature &&
                onFeedDinoSanctuaryCreature &&
                onInspectNearestDinoSanctuary &&
                onCloseDinoSanctuaryInspector &&
                onResetDinoSanctuary && (
                  <DinoSanctuaryPanel
                    sanctuary={hud.dinoSanctuary}
                    dinoTour={hud.dinoTour}
                    nearestGateName={hud.dinosaurIsland.nearestGateName}
                    nearestGateOpen={hud.dinosaurIsland.nearestGateOpenProgress > 0.5}
                    onSpawnSpecies={onSpawnDinoSanctuarySpecies}
                    onVisitSpecies={onVisitDinoSanctuarySpecies}
                    onDropFood={onDropDinoSanctuaryFood}
                    onPetCreature={onPetDinoSanctuaryCreature}
                    onFeedCreature={onFeedDinoSanctuaryCreature}
                    onInspectNearest={onInspectNearestDinoSanctuary}
                    onCloseInspector={onCloseDinoSanctuaryInspector}
                    onResetSanctuary={onResetDinoSanctuary}
                    onRefreshPopulation={onRefreshPopulation}
                    onRebalanceWildlife={onRebalanceDinoWildlife}
                    onBoardDinoTour={onBoardDinoTour}
                    onStartRidingExploringDinoIsland={onStartRidingExploringDinoIsland}
                    onExitDinoTour={onExitDinoTour}
                    onToggleGate={onToggleDinosaurGate}
                    onGoToNorthBridge={onGoToNorthWaterBridge}
                    onTriggerWave={onTriggerDinoSanctuaryWave}
                    onToggleAutoWaves={onSetDinoSanctuaryWavesEnabled}
                  />
                )}
            </div>
          )}
          {hud.iceland.isGiant && (
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#AEEBFF]">
              <Snowflake className="w-3.5 h-3.5 shrink-0" />
              <span className="font-mono-tabular">
                Giant Form · {hud.iceland.playerHeightMeters.toFixed(1)}m
              </span>
              <span className="hidden sm:inline text-[#D6F5FF]/85">
                {hud.iceland.inIceland
                  ? `(Giant Igloo Man ${hud.iceland.iglooManHeightMeters.toFixed(1)}m)`
                  : '· Staying Giant Everywhere'}
              </span>
            </div>
          )}
          {getWeatherProfile(hud.weather).isExtremeStorm && (
            <div className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-[#8DE0FF]">
              {hud.weather === 'tsunami' || hud.weather === 'flood' ? (
                <Waves className="w-3.5 h-3.5 shrink-0" />
              ) : (
                <CloudLightning className="w-3.5 h-3.5 shrink-0" />
              )}
              <span>
                {hud.weather === 'tsunami'
                  ? `Tsunami Surge · Giant Wave & +${Math.max(0, hud.floodLevel).toFixed(1)}m Floodwater`
                  : hud.weather === 'flood'
                  ? `Flood Active · Water +${Math.max(0, hud.floodLevel).toFixed(1)}m (Swimmable)`
                  : `${WEATHER_LABELS[hud.weather].name} · ${WEATHER_LABELS[hud.weather].jp}`}
              </span>
            </div>
          )}
          {hud.isSwimming && (
            <div className="mt-1 pointer-events-auto flex flex-wrap items-center gap-1.5 text-[11px] font-medium text-[#9EEBFF]">
              <Waves className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hud.underwater.submerged
                  ? `Diving Underwater · -${hud.underwater.depthM.toFixed(1)}m${hud.underwater.reefZoneName ? ` · ${hud.underwater.reefZoneName}` : ''}`
                  : 'Swimming · WASD / Joystick'}
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="swim-dive-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSetSwimDiveHold(1);
                }}
                onPointerUp={() => onSetSwimDiveHold(0)}
                onPointerLeave={() => onSetSwimDiveHold(0)}
                onPointerCancel={() => onSetSwimDiveHold(0)}
                style={{ touchAction: 'none' }}
                className="px-2 py-0.5 rounded bg-cyan-500/30 hover:bg-cyan-500/45 border border-cyan-300/45 text-cyan-100 text-[10px] font-semibold cursor-pointer select-none"
              >
                Dive [Q/X/Ctrl]
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="swim-surface-btn"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  onSetSwimDiveHold(-1);
                }}
                onPointerUp={() => onSetSwimDiveHold(0)}
                onPointerLeave={() => onSetSwimDiveHold(0)}
                onPointerCancel={() => onSetSwimDiveHold(0)}
                style={{ touchAction: 'none' }}
                className="px-2 py-0.5 rounded bg-sky-400/25 hover:bg-sky-400/40 border border-sky-300/40 text-sky-100 text-[10px] font-semibold cursor-pointer select-none"
              >
                Surface [Space]
              </button>
            </div>
          )}
          {hud.underwater.submerged && !hud.isSwimming && (
            <div
              data-testid="underwater-depth-badge"
              className="mt-1 flex items-center gap-1.5 text-[11px] font-semibold text-cyan-200 font-mono-tabular"
            >
              <Waves className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
              <span>
                {hud.underwater.oceanBiomeName ? `${hud.underwater.oceanBiomeName} · ` : ''}
                Depth -{hud.underwater.depthM.toFixed(1)}m
                {hud.underwater.reefZoneName && hud.underwater.reefZoneName !== hud.underwater.oceanBiomeName
                  ? ` · ${hud.underwater.reefZoneName}`
                  : ''}
              </span>
            </div>
          )}
          {!hud.underwater.submerged && hud.underwater.oceanBiomeName && (
            <div
              data-testid="ocean-biome-surface-badge"
              className="mt-1 flex items-center gap-1.5 text-[11px] font-medium text-sky-200"
            >
              <Waves className="w-3.5 h-3.5 text-teal-300 shrink-0" />
              <span>{hud.underwater.oceanBiomeName}</span>
            </div>
          )}
          {(hud.snowmanRescue.inOceanWater || hud.snowmanRescue.phase !== 'idle') && (
            <div
              data-testid="hud-snowman-rescue-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-sky-300/35 text-[11px]"
            >
              <Snowflake className="w-3.5 h-3.5 text-cyan-200 shrink-0" />
              {hud.snowmanRescue.phase === 'idle' ? (
                hud.snowmanRescue.enabled !== false ? (
                  <>
                    <span className="text-cyan-100 font-medium font-mono-tabular">
                      Ocean Water · {Math.floor(hud.snowmanRescue.oceanSwimSeconds)}s / {Math.round(hud.snowmanRescue.thresholdSeconds)}s · Snowman Rescue
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="stop-snowman-rescue-btn"
                      onClick={handleUtilityClick(onStopSnowmanRescue)}
                      className="px-2 py-0.5 rounded bg-rose-500/85 hover:bg-rose-400 text-white text-[10px] font-semibold border border-rose-200/50 cursor-pointer whitespace-nowrap"
                    >
                      Stop Rescue Snowman
                    </button>
                  </>
                ) : (
                  <>
                    <span className="text-sky-200/90 font-medium">
                      Rescue Snowman Stopped · Free Swim Mode
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="enable-snowman-rescue-btn"
                      onClick={handleUtilityClick(() => onSetSnowmanRescueEnabled(true))}
                      className="px-2 py-0.5 rounded bg-sky-500/35 hover:bg-sky-400/50 text-sky-100 text-[10px] font-semibold border border-sky-300/45 cursor-pointer whitespace-nowrap"
                    >
                      Turn Rescue On
                    </button>
                  </>
                )
              ) : (
                <>
                  <span className="text-amber-200 font-semibold">
                    {hud.snowmanRescue.phase === 'approaching'
                      ? 'Snowman on Jet Ski Racing to Rescue You!'
                      : hud.snowmanRescue.phase === 'boarding'
                      ? 'Hopping onto Snowman’s Jet Ski...'
                      : hud.snowmanRescue.phase === 'transporting'
                      ? 'Snowman Jet Ski Heading to New Snowman Island!'
                      : 'Rescued! Welcome to Snowman Island!'}
                  </span>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="stop-snowman-rescue-btn"
                    onClick={handleUtilityClick(onStopSnowmanRescue)}
                    className="px-2 py-0.5 rounded bg-rose-500 hover:bg-rose-400 text-white text-[10px] font-semibold border border-rose-200/60 cursor-pointer whitespace-nowrap"
                  >
                    Stop Rescue Snowman
                  </button>
                </>
              )}
            </div>
          )}
          {hud.inUndergroundCave && (
            <div
              data-testid="hud-cave-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-cyan-300/25 text-[11px] text-cyan-100"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-cyan-200">
                <MountainSnow className="w-3.5 h-3.5 text-cyan-300" />
                {hud.caveAreaName ?? 'Underground Crystal Caverns'}
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onExitUndergroundCave)}
                className="px-2 py-0.5 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
              >
                Surface Exit
              </button>
            </div>
          )}
          {hud.inUndergroundMetro && (
            <div
              data-testid="underground-metro-hud"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-cyan-300/35 text-[11px] text-cyan-100"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-cyan-200">
                <TrainFront className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                {hud.metroStationName ?? 'Underground Metro'}
              </span>
              <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/30 text-[10px] text-amber-200">
                {hud.subwayTrainStatus}
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="metro-ride-central-btn"
                onClick={handleUtilityClick(() => onRideUndergroundMetro('metro_central'))}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                  hud.metroStationId === 'metro_central'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-300/40 text-cyan-100'
                }`}
              >
                Central
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="metro-ride-airport-btn"
                onClick={handleUtilityClick(() => onRideUndergroundMetro('metro_airport'))}
                className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                  hud.metroStationId === 'metro_airport'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'bg-cyan-500/20 hover:bg-cyan-500/35 border border-cyan-300/40 text-cyan-100'
                }`}
              >
                Airport T1
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="metro-board-combined-train-btn"
                onClick={handleUtilityClick(() => onJumpTrainSection('subway'))}
                className="px-2.5 py-0.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-[10px] cursor-pointer whitespace-nowrap"
              >
                Ride Combined Train (Metro → Surface &amp; Skyway)
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="metro-exit-surface-btn"
                onClick={handleUtilityClick(onExitUndergroundMetro)}
                className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
              >
                Exit to Surface
              </button>
            </div>
          )}
          {hud.inUndergroundRoad && (
            <div
              data-testid="hud-underground-road-bar"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-1.5 pt-1.5 border-t border-amber-400/40 text-[11px]"
            >
              <span className="inline-flex items-center gap-1 font-bold text-amber-200">
                <Layers className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                Underground Boulevard (
                {hud.undergroundRoadMode === 'rail'
                  ? 'Steel Rail'
                  : hud.undergroundRoadMode === 'air'
                    ? 'Air Corridor'
                    : 'Roadway'}
                ) · Near {hud.undergroundRoadHubName ?? 'Central Hub'}
              </span>
              {onSwitchUndergroundPreset && (
                <>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-ug-mode-car-btn"
                    onClick={handleUtilityClick(() => onSwitchUndergroundPreset('safari_jeep'))}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-amber-300/35 text-amber-100 font-semibold text-[10px] cursor-pointer"
                  >
                    Car
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-ug-mode-train-btn"
                    onClick={handleUtilityClick(() => onSwitchUndergroundPreset('train'))}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-emerald-300/35 text-emerald-100 font-semibold text-[10px] cursor-pointer"
                  >
                    DL-402 Rail
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="hud-ug-mode-air-btn"
                    onClick={handleUtilityClick(() => onSwitchUndergroundPreset('aetheria_v01'))}
                    className="px-2 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-sky-300/35 text-sky-100 font-semibold text-[10px] cursor-pointer"
                  >
                    Air
                  </button>
                </>
              )}
              {onOpenUndergroundHub && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-open-underground-hub-inline-btn"
                  onClick={handleUtilityClick(onOpenUndergroundHub)}
                  className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-[10px] cursor-pointer"
                >
                  Underground Map
                </button>
              )}
              {onExitUndergroundRoad && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-exit-underground-road-btn"
                  onClick={handleUtilityClick(onExitUndergroundRoad)}
                  className="px-2 py-0.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-[10px] cursor-pointer"
                >
                  Exit to Surface
                </button>
              )}
            </div>
          )}
          {hud.trainCallStatus && (
            <div
              data-testid="hud-train-call-status"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-amber-300/35 text-[11px]"
            >
              <span className="font-semibold text-amber-200">
                Train Call: {hud.trainCallStatus}
              </span>
              {onCallTrainToPlayer && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(onCallTrainToPlayer)}
                  className="px-2 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/40 text-amber-100 font-semibold text-[10px] cursor-pointer"
                >
                  Re-Call Here
                </button>
              )}
            </div>
          )}
          {hud.navigation && !hud.inUndergroundCave && (
            <div
              data-testid="hud-live-nav-strip"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-cyan-300/25 text-[11px]"
            >
              <span
                className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-cyan-400/20 border border-cyan-300/50 text-cyan-200 shrink-0"
                style={{
                  transform: `rotate(${Math.round(
                    (-hud.navigation.relativeAngleRad * 180) / Math.PI
                  )}deg)`,
                }}
              >
                <Navigation className="w-3 h-3" />
              </span>
              <span className="font-semibold text-cyan-100 truncate max-w-[160px]">
                {hud.navigation.target.label}
              </span>
              <span className="font-mono-tabular text-amber-200 font-semibold">
                {Math.round(hud.navigation.distanceMeters)}m
              </span>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onCallBusToNavTarget)}
                className="px-1.5 py-0.5 rounded bg-emerald-400/25 hover:bg-emerald-400/40 border border-emerald-300/45 text-emerald-100 text-[10px] font-medium cursor-pointer"
              >
                Call Bus
              </button>
              <button
                type="button"
                tabIndex={-1}
                aria-label="Clear Live Navigation"
                onClick={handleUtilityClick(onClearNavigation)}
                className="p-0.5 rounded hover:bg-white/15 text-slate-300 hover:text-white cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          {hud.busDispatch.phase !== 'idle' && (
            <div
              data-testid="hud-bus-dispatch-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-emerald-300/30 text-[11px]"
            >
              <Bus className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
              <span className="text-emerald-100 font-medium truncate max-w-[210px]">
                {hud.busDispatch.statusMessage}
              </span>
              {(hud.busDispatch.phase === 'arrived_pickup' ||
                hud.busDispatch.phase === 'en_route_pickup') && (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(onBoardDispatchedBus)}
                  className="px-2 py-0.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
                >
                  Board Bus
                </button>
              )}
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onCancelMobileBus)}
                className="px-1.5 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[10px] cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          {(hud.skyTaxi.phase === 'en_route_pickup' ||
            hud.skyTaxi.phase === 'arrived_pickup' ||
            hud.skyTaxi.phase === 'flying_to_destination' ||
            hud.skyTaxi.playerOnboard) && (
            <div
              data-testid="hud-sky-taxi-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-sky-300/30 text-[11px]"
            >
              <Plane className="w-3.5 h-3.5 text-sky-300 shrink-0" />
              <span className="text-sky-100 font-medium truncate max-w-[230px]">
                {hud.skyTaxi.statusMessage}
              </span>
              {!hud.skyTaxi.playerOnboard &&
                (hud.skyTaxi.phase === 'arrived_pickup' ||
                  hud.skyTaxi.phase === 'en_route_pickup') && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onBoardSkyTaxi)}
                    className="px-2 py-0.5 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
                  >
                    Board Sky Taxi
                  </button>
                )}
              {hud.skyTaxi.playerOnboard ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(onInteractClick)}
                  className="px-2 py-0.5 rounded bg-amber-300 hover:bg-amber-200 text-slate-950 font-semibold text-[10px] cursor-pointer"
                >
                  Exit Sky Taxi [E]
                </button>
              ) : (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(onCancelSkyTaxi)}
                  className="px-1.5 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/35 text-rose-200 text-[10px] cursor-pointer"
                >
                  Cancel
                </button>
              )}
            </div>
          )}
          {hud.exhibitionTestVehicleId && (
            <div
              data-testid="hud-exhibition-return-banner"
              className="mt-1.5 pointer-events-auto flex items-center gap-2 pt-1.5 border-t border-amber-300/30 text-[11px]"
            >
              <span className="text-amber-200 font-medium">Exhibition Test Drive Active</span>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onReturnToExhibition)}
                className="px-2 py-0.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
              >
                Return to Exhibition
              </button>
            </div>
          )}
          {hud.stationAnnouncement && (
            <div
              data-testid="station-pa-banner"
              className="mt-1.5 pt-1.5 border-t border-amber-200/25 text-[11px] max-w-[320px]"
            >
              <div className="flex items-center gap-1.5 text-amber-200 font-semibold">
                <Megaphone className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                <span className="truncate">{hud.stationAnnouncement.regionTag}</span>
                <span className="text-[9px] font-normal text-amber-100/75 ml-auto shrink-0">
                  ♪ {hud.stationAnnouncement.chimeName}
                </span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-100/95">
                {hud.stationAnnouncement.text}
              </p>
            </div>
          )}
          {hud.snowmanTaxi.phase !== 'idle' && (
            <div
              data-testid="hud-snowman-taxi-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-cyan-300/35 text-xs"
            >
              <Snowflake className="w-4 h-4 text-cyan-300 shrink-0" />
              <span className="text-cyan-100 font-medium truncate max-w-[240px]">
                {hud.snowmanTaxi.statusMessage}
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-snowman-morph-btn"
                onClick={handleUtilityClick(onMorphSnowmanCycleJetSki)}
                className="min-h-[38px] px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer whitespace-nowrap"
              >
                Morph Cycle ⇄ JetSki
              </button>
              <button
                type="button"
                tabIndex={-1}
                onClick={handleUtilityClick(onCancelSnowmanTaxi)}
                className="min-h-[38px] px-2.5 py-1 rounded bg-rose-500/25 hover:bg-rose-500/40 text-rose-100 font-medium text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}
          {hud.homeVault.elevatorPhase !== 'idle' && (
            <div
              data-testid="hud-vault-elevator-banner"
              className="mt-1.5 pt-1.5 border-t border-cyan-400/40 space-y-1 text-xs"
            >
              <div className="flex items-center justify-between gap-2 text-cyan-100 font-semibold">
                <span>
                  {hud.homeVault.elevatorPhase === 'descending'
                    ? 'Hydraulic Elevator Descending to Secret Vault...'
                    : 'Hydraulic Elevator Ascending to House...'}
                </span>
                <span className="font-mono-tabular text-amber-200">
                  {Math.round(hud.homeVault.elevatorProgress * 100)}% ({hud.homeVault.elevatorY.toFixed(1)}m)
                </span>
              </div>
              <div className="h-2 w-full rounded bg-slate-800 overflow-hidden">
                <div
                  className="h-full bg-cyan-400 transition-all duration-100"
                  style={{ width: `${Math.round(hud.homeVault.elevatorProgress * 100)}%` }}
                />
              </div>
            </div>
          )}
          {hud.homeVault.inPersonalHome && !hud.homeVault.inVault && hud.homeVault.elevatorPhase === 'idle' && (
            <div
              data-testid="hud-home-secret-button-bar"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-cyan-400/35 text-xs"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-cyan-200">
                <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                En Illam Secret Tunnel → 1 KM Chamber
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-vault-toggle-btn"
                onClick={handleUtilityClick(onToggleHomeVaultHatch)}
                className={`min-h-[44px] px-3 py-1.5 rounded-md font-semibold text-xs cursor-pointer transition-colors ${
                  hud.homeVault.hatchUnlocked
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950 shadow-sm shadow-cyan-400/30'
                }`}
              >
                {hud.homeVault.hatchUnlocked
                  ? 'Secret Wall Door OPEN · Walk West to Enter!'
                  : 'Open House Secret Tunnel'}
              </button>
              {hud.homeVault.hatchUnlocked && (
                <button
                  type="button"
                  tabIndex={-1}
                  data-testid="hud-vault-enter-btn"
                  onClick={handleUtilityClick(onEnterHomeVault)}
                  className="min-h-[44px] px-3 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-bold text-xs cursor-pointer shadow-sm"
                >
                  Ride Elevator Down
                </button>
              )}
            </div>
          )}
          {hud.homeVault.inVault && hud.homeVault.elevatorPhase === 'idle' && (
            <div
              data-testid="hud-home-vault-banner"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-amber-400/35 text-xs"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-amber-300">
                <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                {hud.homeVault.inMegaChamber
                  ? `1 KM Superhero Chamber · ${hud.homeVault.megaChamberDistanceM} m / 1,000 m`
                  : 'Superhero Secret Base · 1 KM Chamber & House Exit Ramp'}
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-vault-toggle-doors-btn"
                onClick={handleUtilityClick(onToggleHomeVaultHatch)}
                className={`min-h-[44px] px-3 py-1.5 rounded-md font-semibold text-xs cursor-pointer transition-colors ${
                  hud.homeVault.hatchUnlocked
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                }`}
              >
                {hud.homeVault.hatchUnlocked ? 'House Tunnel Doors OPEN' : 'Open House Tunnel Doors'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-vault-exit-gate-btn"
                onClick={handleUtilityClick(onToggleVaultExitGate)}
                className={`min-h-[44px] px-3 py-1.5 rounded-md font-semibold text-xs cursor-pointer transition-colors ${
                  hud.homeVault.exitGateOpen
                    ? 'bg-emerald-400 hover:bg-emerald-300 text-slate-950'
                    : 'bg-cyan-400 hover:bg-cyan-300 text-slate-950'
                }`}
              >
                {hud.homeVault.exitGateOpen ? 'East Ramp Gate OPEN' : 'Open East Ramp Gate'}
              </button>
              <button
                type="button"
                tabIndex={-1}
                data-testid="hud-vault-exit-btn"
                onClick={handleUtilityClick(onExitHomeVault)}
                className="min-h-[44px] px-3 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-xs cursor-pointer"
              >
                Elevator Up to House
              </button>
            </div>
          )}
          {hud.grandPrix.onIsland && (
            <div
              data-testid="grand-prix-hud"
              className="mt-1.5 pointer-events-auto pt-1.5 border-t border-amber-400/35 space-y-1.5 text-[11px]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold text-amber-300">
                  <Flag className="w-3.5 h-3.5 shrink-0" />
                  Vega Grand Prix · Lap {hud.grandPrix.lapCount + 1}
                </span>
                <span className="font-mono-tabular font-semibold text-[#FCE2C8]">
                  CP {hud.grandPrix.nextCheckpointIndex}/{hud.grandPrix.totalCheckpoints}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono-tabular text-[11px] text-[#F2E5DC]">
                <span>
                  Time: <strong className="text-amber-200">{formatLapTime(hud.grandPrix.currentLapSec)}</strong>
                </span>
                <span>
                  Best: <strong className="text-emerald-300">{formatLapTime(hud.grandPrix.bestLapSec)}</strong>
                </span>
                <span>
                  Stunts: <strong className="text-cyan-200">{hud.grandPrix.stuntScore}</strong>
                </span>
                {hud.grandPrix.boostActive && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[10px]">
                    NITRO
                  </span>
                )}
              </div>
              {hud.grandPrix.ongoingRace && (
                <div
                  data-testid="vega-gp-ongoing-race"
                  className="rounded bg-[#1b1530] border border-amber-400/30 px-2 py-1 text-[10px] text-amber-100 space-y-0.5"
                >
                  <div className="flex items-center justify-between gap-2 font-semibold">
                    <span className="text-emerald-300">
                      LIVE RACE · {hud.grandPrix.ongoingRace.activeCarCount} Cars · Lap{' '}
                      {hud.grandPrix.ongoingRace.currentRaceLap}
                    </span>
                    <span className="text-amber-200 font-mono-tabular">
                      {hud.grandPrix.ongoingRace.cheeringCrowdCount} Fans &amp; Explorers
                    </span>
                  </div>
                  <div className="text-[#F5E7DA] truncate">
                    P1: <strong>{hud.grandPrix.ongoingRace.leaderName}</strong> (
                    {hud.grandPrix.ongoingRace.topSpeedKmh} km/h) · P2:{' '}
                    {hud.grandPrix.ongoingRace.runnerUpName}
                  </div>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-1.5">
                {onTeleportGrandPrix && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="gp-spawn-racer-btn"
                    onClick={handleUtilityClick(() => onTeleportGrandPrix(true))}
                    className="px-2.5 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
                  >
                    Spawn Racer
                  </button>
                )}
                {onResetGrandPrix && (
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="gp-reset-lap-btn"
                    onClick={handleUtilityClick(onResetGrandPrix)}
                    className="px-2.5 py-1 rounded bg-[#2B2245] hover:bg-[#3A2E5C] border border-[#F5D6C0]/25 text-[#FAF5EF] font-semibold text-[10px] cursor-pointer"
                  >
                    Reset Lap
                  </button>
                )}
              </div>
            </div>
          )}
          {hud.voxelSky.nearSkyLiftPier && !hud.voxelSky.onSkyIsles && onTeleportVoxelSky && (
            <div
              data-testid="voxel-sky-lift-hud"
              className="mt-1.5 pointer-events-auto flex flex-wrap items-center gap-2 pt-1.5 border-t border-cyan-300/35 text-[11px]"
            >
              <span className="inline-flex items-center gap-1 font-semibold text-cyan-200">
                <Box className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                Vaanam Sky Lift Pier
              </span>
              <button
                type="button"
                tabIndex={-1}
                data-testid="voxel-sky-lift-btn"
                onClick={handleUtilityClick(onTeleportVoxelSky)}
                className="px-2.5 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-semibold text-[10px] cursor-pointer"
              >
                Ascend to Sky Isles (+34m)
              </button>
            </div>
          )}
        </div>

        {/* Top-Right: Crisp 44px Utility Strip (Heroes & Vehicles inside Mobile Phone [P]) */}
        <div className="pointer-events-auto min-w-0 flex-1 flex flex-wrap items-center justify-end gap-1.5">
          {onOpenCreatorStudio && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-creator-studio-btn"
              aria-label="Open 3D Creator Studio (K)"
              title="3D Creator Studio — AI Blueprints & .GLB Import (K)"
              onClick={handleUtilityClick(onOpenCreatorStudio)}
              className="min-h-[44px] h-11 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md bg-[#2A1E3D] hover:bg-[#3A2B54] border border-[#F4BE98]/45 text-[#FCE2C8] text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <Wand2 className="w-4 h-4 text-[#F4BE98] shrink-0" />
              <span className="hidden md:inline">Studio</span>
              {hud.creatorCount > 0 && (
                <span className="font-mono-tabular text-[10px] px-1 py-0.5 rounded bg-[#F4BE98] text-[#1D162E] font-bold">
                  {hud.creatorCount}
                </span>
              )}
            </button>
          )}

          {onOpenUndergroundHub && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-underground-hub-btn"
              aria-label="Open Underground Transit & Tunnel System"
              title="Underground System — Open-Junction Boulevard, Metro M1, Home Vault & Crystal Caverns"
              onClick={handleUtilityClick(onOpenUndergroundHub)}
              className={`min-h-[44px] h-11 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hud.inUndergroundRoad || hud.inUndergroundMetro || hud.inUndergroundCave || hud.homeVault.inVault
                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                  : 'bg-[#1a1f32] hover:bg-[#242c47] border-amber-400/50 text-amber-100'
              }`}
            >
              <Layers className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Underground</span>
            </button>
          )}

          {onTeleportCanalDistrict && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-canal-district-btn"
              aria-label="Visit Sakura Horikawa Japanese Railway & Canal District"
              title="Sakura Horikawa Japanese Railway + Waterway Canal District"
              onClick={handleUtilityClick(onTeleportCanalDistrict)}
              className={`min-h-[44px] h-11 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hud.canalDistrict.inDistrict
                  ? 'bg-[#F472B6] border-[#FBCFE8] text-[#1A1020]'
                  : 'bg-[#2B1B2E] hover:bg-[#3D2542] border-[#F9A8D4]/45 text-[#FCE7F3]'
              }`}
            >
              <Waves className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Canal</span>
            </button>
          )}

          {onTeleportWildlifeIsland && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-wildlife-island-btn"
              aria-label="Visit Vana Wildlife Adventure Island"
              title="Vana Wildlife Sanctuary Island — Separate Safari Island with 14 Living Wildlife Species"
              onClick={handleUtilityClick(() => onTeleportWildlifeIsland('camp'))}
              className={`min-h-[44px] h-11 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                hud.wildlifeIsland.onIsland
                  ? 'bg-[#22C55E] border-[#BBF7D0] text-[#052E16]'
                  : 'bg-[#122B1E] hover:bg-[#193D2A] border-emerald-400/45 text-emerald-100'
              }`}
            >
              <Binoculars className="w-4 h-4 shrink-0" />
              <span className="hidden md:inline">Wildlife</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-snowman-taxi-btn"
            aria-label="Open Snowman Multi-Transport Taxi"
            title="Snowman Exact-Location Taxi (Land, Water & Cycle-JetSki)"
            onClick={handleUtilityClick(onOpenSnowmanTaxi)}
            className={`min-h-[44px] h-11 px-2.5 sm:px-3 flex items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              hud.snowmanTaxi.phase !== 'idle'
                ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#081524]'
                : 'bg-[#142235]/92 border-[#7DD3FC]/45 text-[#BAE6FD] hover:bg-[#1D314B]'
            }`}
          >
            <Snowflake className="w-4 h-4 shrink-0" />
            <span className="hidden lg:inline">Taxi</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-mobile-phone-btn"
            aria-label="Open Dreamline Mobile Phone (P)"
            title="Dreamline Mobile Phone — Vehicles, Heroes & Dispatch (P)"
            onClick={handleUtilityClick(onOpenMobilePhone)}
            className="min-h-[44px] w-11 h-11 flex items-center justify-center rounded-md border transition-colors cursor-pointer bg-[#13292E]/90 border-emerald-400/55 text-emerald-300 hover:bg-[#193A40] shadow-sm shadow-emerald-500/15"
          >
            <Smartphone className="w-5 h-5 shrink-0" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-giant-toggle-btn"
            aria-label={
              hud.iceland.isGiant
                ? 'Switch to Small Form (1.68m) (I)'
                : 'Switch to Giant Form (23.5m) (I)'
            }
            aria-pressed={hud.iceland.isGiant}
            title={
              hud.iceland.isGiant
                ? 'Currently Giant (23.5m) — Press [I] or click to become Small (1.68m)'
                : 'Currently Small (1.68m) — Press [I] or click to become Giant (23.5m)'
            }
            onClick={handleUtilityClick(onToggleGiantSmall)}
            className={`min-h-[44px] h-11 px-2.5 flex items-center justify-center gap-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              hud.iceland.isGiant
                ? 'bg-[#8DE4FF] border-[#C9F4FF] text-[#112233] font-semibold'
                : 'bg-[#191429]/86 border-[#F5D6C0]/22 text-[#D8F3FF] hover:bg-[#271F3F]/92'
            }`}
          >
            <Compass className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">
              {hud.iceland.isGiant ? 'Small [I]' : 'Giant [I]'}
            </span>
          </button>

          {onRefreshPopulation && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-refresh-population-btn"
              aria-label="Refresh Animal Population"
              title="Refresh Population — Instantly repopulate walking & running animals nearby"
              onClick={handleUtilityClick(onRefreshPopulation)}
              className="flex min-h-[44px] h-11 px-2.5 items-center justify-center gap-1.5 rounded-md bg-[#12261D]/92 border border-emerald-400/45 text-emerald-100 hover:bg-[#1B382B] text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-4 h-4 text-emerald-300 shrink-0" />
              <span className="hidden 2xl:inline">Refresh</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label="Bus and Train Departure Timing Map"
            title="Bus & Train Live Departure Timing Map"
            onClick={handleUtilityClick(onOpenTransitMap)}
            className="hidden sm:flex min-h-[44px] h-11 px-2.5 items-center justify-center gap-1.5 rounded-md bg-[#191429]/86 border border-[#F4BE98]/32 text-[#FCE2C8] hover:bg-[#271F3F]/92 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
          >
            <Clock className="w-4 h-4 text-[#F4BE98] shrink-0" />
            <span className="hidden 2xl:inline">Timings</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Travel Home to En Illam"
            title="Return to En Illam (My Home)"
            onClick={handleUtilityClick(onGoHome)}
            className="min-h-[44px] w-11 h-11 flex items-center justify-center rounded-md bg-[#191429]/86 border border-[#F5D6C0]/22 text-[#F7EFE8] hover:bg-[#271F3F]/92 transition-colors cursor-pointer"
          >
            <Home className="w-4 h-4 text-[#F4BE98]" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Open 5-Region World Map (M)"
            title="World Map (M)"
            onClick={handleUtilityClick(onToggleMap)}
            className="min-h-[44px] w-11 h-11 flex items-center justify-center rounded-md bg-[#191429]/86 border border-[#F5D6C0]/22 text-[#F7EFE8] hover:bg-[#271F3F]/92 transition-colors cursor-pointer"
          >
            <MapIcon className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            data-testid="hud-lantern-btn"
            aria-label={
              hud.lanternOn
                ? 'Turn Personal Lantern Off (L)'
                : 'Turn Personal Lantern On (L)'
            }
            aria-pressed={hud.lanternOn}
            title={
              hud.lanternOn
                ? 'Lantern ON — Tap or press L to turn OFF'
                : 'Lantern OFF — Tap or press L to turn ON'
            }
            onClick={handleUtilityClick(onToggleLantern)}
            className={`flex min-h-[44px] h-11 px-2.5 items-center justify-center gap-1 rounded-md border text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
              hud.lanternOn
                ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-md shadow-amber-500/25'
                : 'bg-[#191429]/86 border-[#F5D6C0]/22 text-[#FCE2C8]/80 hover:bg-[#271F3F]/92'
            }`}
          >
            <Flame className="w-4 h-4 shrink-0" />
            <span className="hidden xl:inline">{hud.lanternOn ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label="Time and Weather Controls"
            aria-expanded={atmosphereOpen}
            title="Sky & Weather (T)"
            onClick={handleUtilityClick(onToggleAtmosphere)}
            className={`min-h-[44px] w-11 h-11 flex items-center justify-center rounded-md border transition-colors cursor-pointer ${
              atmosphereOpen
                ? 'bg-[#F4BE98] border-[#FCE4D0] text-[#1D162E]'
                : 'bg-[#191429]/86 border-[#F5D6C0]/22 text-[#F7EFE8] hover:bg-[#271F3F]/92'
            }`}
          >
            <CloudSun className="w-4 h-4" />
          </button>

          <button
            type="button"
            tabIndex={-1}
            aria-label={muted ? 'Unmute Audio' : 'Mute Audio'}
            title={muted ? 'Unmute' : 'Mute'}
            onClick={handleUtilityClick(onToggleMute)}
            className="hidden md:flex min-h-[44px] w-11 h-11 items-center justify-center rounded-md bg-[#191429]/86 border border-[#F5D6C0]/22 text-[#F7EFE8] hover:bg-[#271F3F]/92 transition-colors cursor-pointer"
          >
            {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>

          {onToggleHudHidden && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="hud-hide-all-btn"
              aria-label="Hide all HUD options (Z)"
              title="Hide All Options [Z]"
              onClick={handleUtilityClick(onToggleHudHidden)}
              className="min-h-[44px] h-11 px-2.5 flex items-center justify-center gap-1.5 rounded-md bg-[#191429]/86 border border-[#F5D6C0]/28 text-[#FAF5EF] hover:bg-[#271F3F]/92 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
            >
              <EyeOff className="w-4 h-4 text-[#F4BE98] shrink-0" />
              <span className="hidden sm:inline">Hide UI</span>
            </button>
          )}

          <button
            type="button"
            tabIndex={-1}
            aria-label="Pause Menu (Esc)"
            title="Pause (Esc)"
            onClick={handleUtilityClick(onOpenPause)}
            className="min-h-[44px] w-11 h-11 flex items-center justify-center rounded-md bg-[#191429]/86 border border-[#F5D6C0]/22 text-[#F7EFE8] hover:bg-[#271F3F]/92 transition-colors cursor-pointer"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Bottom Perimeter Area */}
      {!atmosphereOpen && (
        <div className="flex flex-col gap-2.5 pb-1">
          {/* Frosty Ice Companion Speech Banner */}
          {hud.companion.currentLine && (
            <CompanionSpeechBanner
              name={hud.companion.name}
              tamilName={hud.companion.tamilName}
              line={hud.companion.currentLine}
            />
          )}

          {hud.recentNotice && (
            <div className="flex justify-center">
              <div
                role="status"
                className="px-3.5 py-1.5 rounded-md bg-[#1A152C]/88 border border-[#F5C5A3]/30 text-xs sm:text-sm text-[#FAF2EA] tracking-wide text-center max-w-[90vw]"
              >
                {hud.recentNotice}
              </div>
            </div>
          )}

          <div className="flex items-end justify-between gap-2 sm:gap-3">
            {/* Bottom-Left: Responsive Mobile Virtual Joystick (foot, bike, skate, boat, AND train cabin walk!) */}
            <div className="pointer-events-auto shrink-0">
              {showJoystick && <MobileJoystick onMove={onJoystickMove} />}
            </div>

            {/* Bottom-Center: Interact Prompt / Realistic Train PID / Bus / Boat Bar / Voxel Builder / Canal Inspector */}
            <div className="flex-1 flex flex-col items-center gap-2 min-w-0">
              {hud.canalDistrict.inDistrict && (
                <div
                  data-testid="canal-inspector-dock"
                  className="pointer-events-auto w-full max-w-2xl rounded-lg bg-[#161124]/94 border border-pink-300/40 px-3 py-2 text-xs text-[#FAF5EF] shadow-xl space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Waves className="w-3.5 h-3.5 text-pink-300 shrink-0" />
                      <span className="font-semibold text-pink-100 truncate">
                        桜堀川運河 · Sakura Horikawa Canal
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        data-testid="canal-train-status"
                        className="font-mono-tabular text-[11px] text-emerald-200"
                      >
                        <TrainFront className="w-3 h-3 inline mr-1 -mt-0.5 text-emerald-300" />
                        {hud.canalDistrict.trainStatus} · {Math.round(hud.canalDistrict.trainSpeedKmh)} km/h
                      </span>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="canal-tune-toggle"
                        aria-expanded={canalTuneOpen}
                        onClick={handleUtilityClick(() => setCanalTuneOpen((v) => !v))}
                        className={`min-h-[30px] px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                          canalTuneOpen
                            ? 'bg-pink-300 border-pink-100 text-[#1D1226]'
                            : 'bg-[#261D3B] hover:bg-[#352950] border-pink-300/35 text-pink-100'
                        }`}
                      >
                        <Wrench className="w-3 h-3 shrink-0" />
                        <span>Tune</span>
                        {canalTuneOpen ? (
                          <ChevronDown className="w-3 h-3 shrink-0" />
                        ) : (
                          <ChevronUp className="w-3 h-3 shrink-0" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div
                    className="flex flex-wrap items-center gap-1.5"
                    role="group"
                    aria-label="Canal Inspection Cameras"
                  >
                    {CANAL_INSPECTION_CAMERAS.map((cam) => {
                      const active = hud.canalDistrict.activeCamera === cam.id;
                      return (
                        <button
                          key={cam.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`canal-cam-${cam.id}`}
                          aria-pressed={active}
                          title={cam.description}
                          onClick={handleUtilityClick(() => onSetCanalCamera?.(cam.id))}
                          className={`min-h-[32px] px-2.5 py-1 rounded border text-[11px] font-semibold flex items-center gap-1 transition-colors cursor-pointer ${
                            active
                              ? 'bg-[#F4BE98] border-[#FCE4D0] text-[#1D162E]'
                              : 'bg-[#211A34] hover:bg-[#2F2548] border-[#F5D6C0]/25 text-[#EFE6DE]'
                          }`}
                        >
                          <Camera className="w-3 h-3 shrink-0" />
                          <span>{cam.shortLabel}</span>
                        </button>
                      );
                    })}
                  </div>

                  {canalTuneOpen && (
                    <div
                      data-testid="canal-tune-drawer"
                      className="pt-2 border-t border-pink-300/25 grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-[11px]"
                    >
                      <label className="flex flex-col gap-1">
                        <span className="flex items-center justify-between text-[#EADDD4]">
                          <span>Canal Width</span>
                          <strong className="font-mono-tabular text-pink-200">
                            {hud.canalDistrict.config.waterWidth.toFixed(1)}m
                          </strong>
                        </span>
                        <input
                          type="range"
                          data-testid="canal-slider-waterWidth"
                          min={5.2}
                          max={10.5}
                          step={0.1}
                          value={hud.canalDistrict.config.waterWidth}
                          onChange={(e) =>
                            onUpdateCanalConfig?.({ waterWidth: Number(e.target.value) })
                          }
                          className="accent-pink-400 cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="flex items-center justify-between text-[#EADDD4]">
                          <span>Wall Height</span>
                          <strong className="font-mono-tabular text-pink-200">
                            {hud.canalDistrict.config.wallHeight.toFixed(1)}m
                          </strong>
                        </span>
                        <input
                          type="range"
                          data-testid="canal-slider-wallHeight"
                          min={2.8}
                          max={5.0}
                          step={0.1}
                          value={hud.canalDistrict.config.wallHeight}
                          onChange={(e) =>
                            onUpdateCanalConfig?.({ wallHeight: Number(e.target.value) })
                          }
                          className="accent-pink-400 cursor-pointer"
                        />
                      </label>
                      <label className="flex flex-col gap-1">
                        <span className="flex items-center justify-between text-[#EADDD4]">
                          <span>Wall Batter</span>
                          <strong className="font-mono-tabular text-pink-200">
                            {hud.canalDistrict.config.wallBatter.toFixed(2)}m
                          </strong>
                        </span>
                        <input
                          type="range"
                          data-testid="canal-slider-wallBatter"
                          min={0.15}
                          max={1.1}
                          step={0.05}
                          value={hud.canalDistrict.config.wallBatter}
                          onChange={(e) =>
                            onUpdateCanalConfig?.({ wallBatter: Number(e.target.value) })
                          }
                          className="accent-pink-400 cursor-pointer"
                        />
                      </label>
                      <div className="flex flex-col justify-between gap-1">
                        <label className="flex flex-col gap-1">
                          <span className="flex items-center justify-between text-[#EADDD4]">
                            <span>Water Depth</span>
                            <strong className="font-mono-tabular text-pink-200">
                              {hud.canalDistrict.config.waterDepth.toFixed(1)}m
                            </strong>
                          </span>
                          <input
                            type="range"
                            data-testid="canal-slider-waterDepth"
                            min={0.8}
                            max={2.4}
                            step={0.1}
                            value={hud.canalDistrict.config.waterDepth}
                            onChange={(e) =>
                              onUpdateCanalConfig?.({ waterDepth: Number(e.target.value) })
                            }
                            className="accent-pink-400 cursor-pointer"
                          />
                        </label>
                        {onResetCanalConfig && (
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="canal-reset-btn"
                            onClick={handleUtilityClick(onResetCanalConfig)}
                            className="mt-0.5 px-2 py-1 rounded bg-[#2B2245] hover:bg-[#3A2E5C] border border-pink-300/30 text-pink-100 text-[10px] font-semibold flex items-center justify-center gap-1 cursor-pointer"
                          >
                            <RotateCcw className="w-3 h-3" />
                            <span>Reset Proportions</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {hud.wildlifeIsland.onIsland && (
                <div
                  data-testid="wildlife-island-dock"
                  className="pointer-events-auto w-full max-w-2xl rounded-lg bg-[#102218]/94 border border-emerald-400/45 px-3 py-2 text-xs text-[#ECFDF5] shadow-xl space-y-1.5"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Binoculars className="w-4 h-4 text-emerald-300 shrink-0" />
                      <span className="font-semibold text-emerald-100 truncate">
                        Vana Wildlife Island
                      </span>
                      <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-400/35 text-emerald-200">
                        {hud.wildlifeIsland.discoveredCount}/{hud.wildlifeIsland.totalSpecies} Species
                      </span>
                    </div>
                    {hud.wildlifeIsland.nearestSpeciesName && (
                      <div className="text-[11px] text-emerald-200/90 truncate">
                        Nearby:{' '}
                        <span className="font-semibold text-amber-200">
                          {hud.wildlifeIsland.nearestSpeciesName}
                        </span>
                        {hud.wildlifeIsland.nearestBehavior && (
                          <span className="text-emerald-300/80">
                            {' '}
                            · {hud.wildlifeIsland.nearestBehavior}
                          </span>
                        )}
                        {hud.wildlifeIsland.nearestDistanceM !== null && (
                          <span className="font-mono-tabular text-emerald-300/75">
                            {' '}
                            ({hud.wildlifeIsland.nearestDistanceM}m)
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                  {hud.wildlifeIsland.migration && (
                    <div
                      data-testid="wildlife-island-migration-banner"
                      className="flex flex-wrap items-center justify-between gap-2 px-2 py-1 rounded bg-[#0A1A12] border border-emerald-400/30 text-[11px] text-emerald-100"
                    >
                      <span className="font-semibold text-amber-200">
                        {hud.wildlifeIsland.migration.headline} · {hud.wildlifeIsland.migration.weatherModifierLabel}
                      </span>
                      <span className="text-emerald-200/85">
                        {hud.wildlifeIsland.migration.detail}
                      </span>
                    </div>
                  )}
                  {onTeleportWildlifeIsland && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      {WILDLIFE_ISLAND_LANDMARKS.map((lm) => (
                        <button
                          key={lm.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`wildlife-jump-${lm.id}`}
                          onClick={handleUtilityClick(() => onTeleportWildlifeIsland(lm.id))}
                          className="px-2 py-1 rounded bg-[#183325] hover:bg-[#214532] border border-emerald-400/30 text-[11px] font-medium text-emerald-100 transition-colors cursor-pointer"
                        >
                          {lm.shortName}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {hud.voxelSky.onSkyIsles && (
                <div
                  data-testid="voxel-builder-hud"
                  className="pointer-events-auto w-full max-w-2xl rounded-lg bg-[#161124]/94 border border-cyan-300/38 px-3 py-2 text-xs text-[#FAF5EF] shadow-xl space-y-2"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 font-semibold text-cyan-200">
                      <Hammer className="w-3.5 h-3.5 shrink-0" />
                      <span>Vaanam Voxel Builder</span>
                    </div>
                    <div className="flex items-center gap-3 font-mono-tabular text-[11px]">
                      <span data-testid="voxel-block-count" className="text-[#FCE2C8]">
                        Blocks {hud.voxelSky.placedBlockCount}/{MAX_PLAYER_VOXELS}
                      </span>
                      <span data-testid="voxel-ring-count" className="text-amber-300">
                        Sky Rings {hud.voxelSky.ringsCollected}/{hud.voxelSky.totalRings}
                      </span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1 flex-wrap" role="group" aria-label="Voxel Material Palette">
                      {VOXEL_PALETTE.map((mat) => {
                        const selected = hud.voxelSky.selectedMaterial === mat.id;
                        return (
                          <button
                            key={mat.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`voxel-mat-${mat.id}`}
                            title={mat.name}
                            aria-label={mat.name}
                            aria-pressed={selected}
                            onClick={handleUtilityClick(() => onSelectVoxelMaterial?.(mat.id))}
                            className={`w-7 h-7 rounded border-2 transition-transform cursor-pointer ${
                              selected
                                ? 'border-white scale-110'
                                : 'border-white/25 hover:border-white/65'
                            }`}
                            style={{ backgroundColor: mat.cssHex }}
                          />
                        );
                      })}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {onPlaceVoxel && (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="voxel-place-btn"
                          onClick={handleUtilityClick(onPlaceVoxel)}
                          className="min-h-[34px] px-2.5 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-[11px] cursor-pointer"
                        >
                          Place [B]
                        </button>
                      )}
                      {onRemoveVoxel && (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="voxel-break-btn"
                          onClick={handleUtilityClick(onRemoveVoxel)}
                          className="min-h-[34px] px-2.5 py-1 rounded bg-[#2B2245] hover:bg-[#3A2E5C] border border-[#F5D6C0]/25 text-[#FAF5EF] font-semibold text-[11px] cursor-pointer"
                        >
                          Break
                        </button>
                      )}
                      {onBuildVoxelPreset && (
                        <>
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="voxel-preset-pagoda"
                            onClick={handleUtilityClick(() => onBuildVoxelPreset('sky_pagoda'))}
                            className="min-h-[34px] px-2 py-1 rounded bg-[#231D3A] hover:bg-[#322952] border border-amber-300/35 text-amber-200 font-semibold text-[11px] cursor-pointer"
                          >
                            Pagoda
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="voxel-preset-bridge"
                            onClick={handleUtilityClick(() => onBuildVoxelPreset('crystal_bridge'))}
                            className="min-h-[34px] px-2 py-1 rounded bg-[#231D3A] hover:bg-[#322952] border border-cyan-300/35 text-cyan-200 font-semibold text-[11px] cursor-pointer"
                          >
                            Bridge
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="voxel-preset-tower"
                            onClick={handleUtilityClick(() => onBuildVoxelPreset('watchtower'))}
                            className="min-h-[34px] px-2 py-1 rounded bg-[#231D3A] hover:bg-[#322952] border border-emerald-300/35 text-emerald-200 font-semibold text-[11px] cursor-pointer"
                          >
                            Tower
                          </button>
                        </>
                      )}
                      {onResetVoxels && (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="voxel-reset-btn"
                          title="Reset Voxel Sanctuary"
                          onClick={handleUtilityClick(onResetVoxels)}
                          className="min-h-[34px] px-2 py-1 rounded bg-rose-950 hover:bg-rose-900 border border-rose-400/40 text-rose-100 text-[11px] cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}
              {hud.activeVehicle === 'train' ? (
                <div className="pointer-events-auto w-full max-w-3xl rounded-lg bg-[#191429]/92 border border-[#F4C29F]/32 px-3.5 py-2.5 text-xs sm:text-sm text-[#FAF5EF] shadow-xl space-y-2">
                  {/* Top Row: Live Passenger Information Display */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0 flex-wrap">
                      <TrainFront className="w-4 h-4 text-[#F4BE98] shrink-0" />
                      <span className="font-mono-tabular text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[#2D2448] text-[#F4BE98]">
                        {hud.train.trainNumber}
                      </span>
                      <span className="font-display font-semibold truncate">
                        {hud.train.phase === 'stopped'
                          ? `At ${currentStation?.name ?? 'Station'}`
                          : `Next Stop: ${nextStation?.name ?? 'Station'}`}
                      </span>
                      {routeDestStation && (
                        <span className="hidden sm:inline text-xs text-[#D8C5BC]">
                          → Dest: <strong className="text-[#FCE2C8] font-medium">{routeDestStation.name}</strong>
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-[11px] font-mono-tabular shrink-0">
                      <span
                        className={`px-1.5 py-0.5 rounded border ${
                          hud.train.doorOpen >= 0.35
                            ? 'bg-[#213B34] border-[#8CD9B2]/45 text-[#B9F3D5]'
                            : 'bg-[#261F3E] border-[#F5D6C0]/18 text-[#E8CFC0]'
                        }`}
                      >
                        {hud.train.doorOpen >= 0.35
                          ? 'Doors Open'
                          : formatBoardingStatus(hud.train.boardingStatus)}
                      </span>
                      <span className="text-[#FCE2C8]">
                        {hud.train.phase === 'stopped'
                          ? hud.train.dwellHold || routePlan?.status === 'completed'
                            ? 'Ready'
                            : `Dep ${Math.ceil(hud.train.etaSeconds)}s`
                          : `${hud.train.speedKmh} km/h · ETA ${Math.ceil(hud.train.etaSeconds)}s`}
                      </span>
                    </div>
                  </div>

                  {/* Middle Row: Synchronized Journey Progress & Stop Chips */}
                  {routePlan && (
                    <div className="space-y-1.5">
                      <div className="h-1.5 w-full rounded-full bg-[#2A2242] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            routePlan.includesIcelandTransfer ? 'bg-[#8DE4FF]' : 'bg-[#F4BE98]'
                          }`}
                          style={{ width: `${Math.max(4, Math.round(hud.train.journeyProgress * 100))}%` }}
                        />
                      </div>
                      <div className="flex flex-wrap items-center gap-1 text-[10px]">
                        {routePlan.allUpcomingIndices.map((idx) => {
                          const st = STATIONS[idx];
                          if (!st) return null;
                          const selected = routePlan.selectedStopIndices.includes(idx);
                          const visited = routePlan.visitedStopIndices.includes(idx);
                          const skippedPassed = routePlan.skippedStopIndices.includes(idx);
                          const isNext = hud.train.nextStationIndex === idx && !visited;
                          return (
                            <span
                              key={st.id}
                              className={`px-1.5 py-0.5 rounded border ${
                                visited
                                  ? 'bg-[#213B34]/90 border-[#8CD9B2]/45 text-[#B9F3D5]'
                                  : isNext
                                  ? 'bg-[#3C2B46] border-[#F4BE98]/65 text-[#FCE2C8] font-medium'
                                  : selected
                                  ? 'bg-[#26203E] border-[#F5D6C0]/25 text-[#EFE3DA]'
                                  : skippedPassed
                                  ? 'bg-[#1D1830] border-dashed border-[#F5D6C0]/12 text-[#8F839E] line-through'
                                  : 'bg-[#1D1830] border-dashed border-[#F5D6C0]/18 text-[#A99DB8]'
                              }`}
                            >
                              {st.name}
                              {!selected ? ' (Skip)' : ''}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {/* Bottom Row: Cabin Views, Driver Mode, Route Select, Iceland Transfer & Exit */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div
                      role="group"
                      aria-label="Train Camera View"
                      className="flex items-center gap-1 p-0.5 rounded bg-[#231C3A] border border-[#F5D6C0]/16"
                    >
                      {(
                        [
                          { id: 'window', label: 'Window' },
                          { id: 'cabin', label: 'Walk Cabin' },
                          { id: 'driver', label: 'Driver' },
                          { id: 'exterior', label: 'Exterior' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          tabIndex={-1}
                          aria-pressed={hud.trainViewMode === v.id}
                          data-testid={`train-view-${v.id}`}
                          onClick={handleUtilityClick(() => onSetTrainView(v.id))}
                          className={`px-2 py-1 rounded text-[11px] font-medium transition-colors cursor-pointer ${
                            hud.trainViewMode === v.id
                              ? v.id === 'driver'
                                ? 'bg-amber-400 text-slate-950 font-semibold'
                                : 'bg-[#F4BE98] text-[#1D162E]'
                              : 'text-[#E3D5CC] hover:bg-[#31284F]'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>

                    <div className="flex flex-wrap items-center justify-center gap-1.5">
                      {/* Combined Surface / Elevated Sky Viaduct / Underground Metro Subway Selector */}
                      <div
                        role="group"
                        aria-label="Combined Railway Level"
                        className="flex items-center gap-1 p-0.5 rounded bg-[#18132B] border border-cyan-300/30"
                      >
                        {(
                          [
                            { id: 'surface', label: 'Surface', match: 'surface' },
                            { id: 'elevated', label: 'Skyway +7m', match: 'elevated' },
                            { id: 'sky_bridge', label: 'Sky Bridge 36.5m', match: 'sky_bridge' },
                            { id: 'subway', label: 'Subway -7m', match: 'subway_tunnel' },
                          ] as const
                        ).map((sec) => (
                          <button
                            key={sec.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`train-section-${sec.id}`}
                            onClick={handleUtilityClick(() => onJumpTrainSection(sec.id))}
                            className={`min-h-[34px] px-2 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                              hud.trainGradeType === sec.match
                                ? 'bg-cyan-400 text-slate-950'
                                : 'text-cyan-100 hover:bg-cyan-500/20'
                            }`}
                          >
                            {sec.label}
                          </button>
                        ))}
                      </div>

                      {/* Effortless 1-Tap Easy Train Driver Throttle Notches */}
                      {hud.trainDriverMode && (
                        <>
                          <div
                            role="group"
                            aria-label="Easy Train Driver Speed Control"
                            className="flex items-center gap-1 p-0.5 rounded bg-[#231B38] border border-amber-300/40"
                          >
                            {(
                              [
                                { notch: -1 as const, label: 'Rev' },
                                { notch: 0 as const, label: 'Stop' },
                                { notch: 1 as const, label: 'Slow' },
                                { notch: 2 as const, label: 'Cruise' },
                                { notch: 3 as const, label: 'Fast' },
                              ]
                            ).map((item) => {
                              const active = hud.trainDriverNotch === item.notch;
                              return (
                                <button
                                  key={item.notch}
                                  type="button"
                                  tabIndex={-1}
                                  data-testid={`train-notch-${item.notch}`}
                                  onClick={handleUtilityClick(() => onSetTrainDriverNotch(item.notch))}
                                  className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                                    active
                                      ? item.notch === 0
                                        ? 'bg-rose-500 text-white'
                                        : 'bg-amber-400 text-slate-950'
                                      : 'text-[#FAF5EF] hover:bg-[#352A54]'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              );
                            })}
                          </div>
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={handleUtilityClick(onTrainHorn)}
                            className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-[#2B2344] hover:bg-[#382E58] text-[#FAF5EF] border border-[#F5D6C0]/20 cursor-pointer"
                          >
                            <Megaphone className="w-3.5 h-3.5 text-amber-300" />
                            <span>Horn</span>
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={handleUtilityClick(onTrainDoors)}
                            className="min-h-[36px] px-2.5 py-1 text-xs font-medium rounded bg-[#2B2344] hover:bg-[#382E58] text-[#FAF5EF] border border-[#F5D6C0]/20 cursor-pointer"
                          >
                            Doors
                          </button>
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={handleUtilityClick(() => onSetTrainDriverMode(false))}
                            className="min-h-[36px] px-2.5 py-1 text-xs font-semibold rounded bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-300/45 text-cyan-100 cursor-pointer"
                          >
                            Auto Pilot
                          </button>
                        </>
                      )}

                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={handleUtilityClick(onOpenRouteSelect)}
                        className="min-h-[36px] inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded bg-[#2B2344] hover:bg-[#382E58] text-[#FAF5EF] border border-[#F5D6C0]/20 transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <Route className="w-3.5 h-3.5 text-[#F4BE98]" />
                        <span>Stops</span>
                      </button>

                      {hud.canTransferToIceland && (
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(onEnterIceland)}
                          className="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 text-xs font-semibold rounded bg-[#8DE4FF] hover:bg-[#B2EEFF] text-[#112233] transition-colors cursor-pointer whitespace-nowrap"
                        >
                          <Snowflake className="w-3.5 h-3.5" />
                          <span>Enter Panimalai Iceland</span>
                        </button>
                      )}

                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={handleUtilityClick(onInteractClick)}
                        disabled={!hud.canExitTrain}
                        className={`min-h-[36px] px-3 py-1 text-xs font-semibold rounded transition-colors whitespace-nowrap ${
                          hud.canExitTrain
                            ? 'bg-[#F4BE98] hover:bg-[#FAD2B4] text-[#1D162E] cursor-pointer'
                            : 'bg-[#221C35]/70 text-[#B8A9C2] cursor-not-allowed'
                        }`}
                      >
                        {hud.canExitTrain ? 'Exit Train [E]' : 'Exit at Stop'}
                      </button>
                    </div>
                  </div>
                </div>
              ) : hud.activeVehicle === 'bus' ? (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5 rounded-lg bg-[#191429]/92 border border-[#63B4B8]/45 text-xs sm:text-sm text-[#FAF5EF] shadow-xl">
                  <div className="flex items-center gap-2">
                    <Bus className="w-4 h-4 text-[#63B4B8]" />
                    <span className="font-display font-medium">
                      {hud.busDriverMode
                        ? 'Bus Driver Mode · WASD to Drive'
                        : hud.busDispatch.phase === 'driving_to_destination'
                        ? `Mobile Bus -> ${hud.busDispatch.destination?.label ?? 'Destination'}`
                        : hud.bus.phase === 'stopped'
                        ? `Stopped: ${currentBusStop?.name ?? 'Stop'}`
                        : `Next Stop: ${nextBusStop?.name ?? 'Stop'}`}
                    </span>
                    <span className="text-xs font-mono-tabular text-[#D8EAEB]">
                      {hud.bus.speedKmh} km/h
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <div
                      role="group"
                      aria-label="Bus View and Driver Mode"
                      className="flex items-center gap-1 p-0.5 rounded bg-[#231C3A] border border-[#63B4B8]/30"
                    >
                      {(
                        [
                          { id: 'window', label: 'Window' },
                          { id: 'driver', label: 'Driver' },
                          { id: 'exterior', label: 'Exterior' },
                        ] as const
                      ).map((v) => (
                        <button
                          key={v.id}
                          type="button"
                          tabIndex={-1}
                          data-testid={`bus-view-${v.id}`}
                          onClick={handleUtilityClick(() => onSetTrainView(v.id))}
                          className={`px-2 py-1 rounded text-[11px] font-medium cursor-pointer ${
                            hud.trainViewMode === v.id
                              ? v.id === 'driver'
                                ? 'bg-emerald-400 text-slate-950 font-semibold'
                                : 'bg-[#63B4B8] text-[#142029]'
                              : 'text-[#E3D5CC] hover:bg-[#31284F]'
                          }`}
                        >
                          {v.label}
                        </button>
                      ))}
                    </div>
                    {hud.busDriverMode && (
                      <>
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(onBusHorn)}
                          className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#2B2344] hover:bg-[#382E58] text-[#FAF5EF] border border-[#63B4B8]/30 cursor-pointer"
                        >
                          Horn [H]
                        </button>
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(onBusDoors)}
                          className="px-2.5 py-1.5 text-xs font-medium rounded bg-[#2B2344] hover:bg-[#382E58] text-[#FAF5EF] border border-[#63B4B8]/30 cursor-pointer"
                        >
                          Doors [O]
                        </button>
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(() => onSetBusDriverMode(false))}
                          className="px-2.5 py-1.5 text-xs font-semibold rounded bg-cyan-400/25 hover:bg-cyan-400/35 border border-cyan-300/45 text-cyan-100 cursor-pointer"
                        >
                          Auto Pilot
                        </button>
                      </>
                    )}
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(onInteractClick)}
                      disabled={!hud.canExitBus}
                      className={`px-3 py-1.5 text-xs font-medium rounded transition-colors whitespace-nowrap ${
                        hud.canExitBus
                          ? 'bg-[#63B4B8] hover:bg-[#7EC8CC] text-[#142029] cursor-pointer'
                          : 'bg-[#221C35]/70 text-[#B8A9C2] cursor-not-allowed'
                      }`}
                    >
                      {hud.canExitBus ? 'Exit Bus [E]' : hud.busDriverMode ? 'Stop to Exit' : 'Exit at Stop'}
                    </button>
                  </div>
                </div>
              ) : isDrivingCamper ? (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#211530]/92 border border-[#F2A6D8]/45 text-xs text-[#FAF5EF] shadow-xl">
                  <div className="flex items-center gap-2 pr-1">
                    <Car className="w-4 h-4 text-[#F5AEE0]" />
                    <span className="font-display font-semibold text-[#FFE6F6]">Olga Camper</span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#34214A] text-[#FBD3EE]">
                      {hud.camper.speedKmh} km/h
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleCamperDoors)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.camper.doorsOpen
                        ? 'bg-[#F2A6D8] border-[#FFD3F0] text-[#22122E]'
                        : 'bg-[#2C1F3E] border-[#F2A6D8]/25 text-[#F6E2F0] hover:bg-[#3B2A52]'
                    }`}
                  >
                    Doors [O]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleCamperRoof)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.camper.roofPopped
                        ? 'bg-[#F2A6D8] border-[#FFD3F0] text-[#22122E]'
                        : 'bg-[#2C1F3E] border-[#F2A6D8]/25 text-[#F6E2F0] hover:bg-[#3B2A52]'
                    }`}
                  >
                    Pop Roof [R]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleCamperLights)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.camper.headlightsOn
                        ? 'bg-[#FFE6A3] border-[#FFF3CE] text-[#241A0F]'
                        : 'bg-[#2C1F3E] border-[#F2A6D8]/25 text-[#F6E2F0] hover:bg-[#3B2A52]'
                    }`}
                  >
                    Lights [L]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleCamperHazards)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.camper.hazardsOn
                        ? 'bg-[#FFB35C] border-[#FFD7A3] text-[#24160A]'
                        : 'bg-[#2C1F3E] border-[#F2A6D8]/25 text-[#F6E2F0] hover:bg-[#3B2A52]'
                    }`}
                  >
                    Hazards [H]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleTrainView)}
                    className="px-2.5 py-1 rounded bg-[#2C1F3E] hover:bg-[#3B2A52] border border-[#F2A6D8]/25 text-[11px] font-medium text-[#F6E2F0] cursor-pointer"
                  >
                    View [V]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onInteractClick)}
                    className="px-3 py-1 rounded bg-[#F5AEE0] hover:bg-[#FFCAEF] text-[#22122E] text-[11px] font-semibold cursor-pointer"
                  >
                    Exit Olga [E]
                  </button>
                </div>
              ) : isDrivingSafariCar ? (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1C1612]/94 border border-[#F59E0B]/55 text-xs text-[#FAF5EF] shadow-xl">
                  <div className="flex items-center gap-2 pr-1">
                    <Car className="w-4 h-4 text-[#FBBF24]" />
                    <span className="font-display font-semibold text-[#FEF3C7]">Jurassic Safari 4x4</span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#362814] text-[#FDE68A]">
                      {hud.safariCarSpeedKmh} km/h
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleSafariCar)}
                    className="px-3 py-1.5 rounded bg-[#F59E0B] hover:bg-[#FBBF24] text-[#1A1208] text-xs font-semibold cursor-pointer"
                  >
                    Exit Car [E/J]
                  </button>
                </div>
              ) : isFlyingSkyExplorer ? (
                <div
                  data-testid="hud-sky-explorer-panel"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#112432]/94 border border-[#5FE2FF]/50 text-xs text-[#F0FAFF] shadow-xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Wind className="w-4 h-4 text-[#5FE2FF]" />
                    <span className="font-display font-semibold text-[#E8FAFF]">
                      SSJ Tropical Sky Explorer
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#1A394D] text-[#8CEBFF]">
                      ALT {hud.skyExplorer.altitudeM}m
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#1A394D] text-[#FFE8A3]">
                      {hud.skyExplorer.speedKmh} km/h
                    </span>
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-cyan-500/15 border border-cyan-300/35 text-cyan-200 text-[10px] font-medium">
                      Look Up/Down + Move
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Ascend Sky Explorer (Space)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(true, false);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1E445A] hover:bg-[#275A75] border border-[#5FE2FF]/40 text-[#E0F8FF] text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Up [Space]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Descend Sky Explorer (Q or Ctrl)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(false, true);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#1E445A] hover:bg-[#275A75] border border-[#5FE2FF]/40 text-[#E0F8FF] text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Down [Q]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Hold to Boost Sky Explorer (Shift)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onMobileSprintChange(true);
                    }}
                    onPointerUp={() => onMobileSprintChange(false)}
                    onPointerLeave={() => onMobileSprintChange(false)}
                    onPointerCancel={() => onMobileSprintChange(false)}
                    style={{ touchAction: 'none' }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer select-none ${
                      hud.skyExplorer.boostActive
                        ? 'bg-[#FFE082] border-[#FFF3C4] text-[#1A160B] font-semibold'
                        : 'bg-[#1E445A] hover:bg-[#275A75] border-[#5FE2FF]/40 text-[#E0F8FF]'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Boost [Shift]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onInteractClick)}
                    className="px-3 py-1.5 rounded bg-[#5FE2FF] hover:bg-[#8DEDFF] text-[#0D202C] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Land &amp; Exit [E]
                  </button>
                </div>
              ) : isFlyingOrangeHeli ? (
                <div
                  data-testid="hud-orange-heli-panel"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#2A1408]/94 border border-orange-400/60 text-xs text-orange-50 shadow-xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Wind className="w-4 h-4 text-orange-400" />
                    <span className="font-display font-semibold text-orange-100">
                      {hud.orangeHeli.name}
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#431C0A] text-orange-200">
                      ALT {hud.orangeHeli.altitudeM}m
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-[#431C0A] text-amber-200">
                      {hud.orangeHeli.speedKmh} km/h
                    </span>
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-orange-500/20 border border-orange-300/40 text-orange-100 text-[10px] font-medium">
                      Look Up/Down + Move
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Ascend Orange Rescue Helicopter (Space)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(true, false);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#5C240B] hover:bg-[#7A3010] border border-orange-400/45 text-orange-50 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Up [Space]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Descend Orange Rescue Helicopter (Q or Ctrl)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(false, true);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#5C240B] hover:bg-[#7A3010] border border-orange-400/45 text-orange-50 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Down [Q]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Hold to Boost Orange Rescue Helicopter (Shift)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onMobileSprintChange(true);
                    }}
                    onPointerUp={() => onMobileSprintChange(false)}
                    onPointerLeave={() => onMobileSprintChange(false)}
                    onPointerCancel={() => onMobileSprintChange(false)}
                    style={{ touchAction: 'none' }}
                    className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer select-none ${
                      hud.orangeHeli.boostActive
                        ? 'bg-amber-300 border-amber-100 text-slate-950 font-semibold'
                        : 'bg-[#5C240B] hover:bg-[#7A3010] border-orange-400/45 text-orange-50'
                    }`}
                  >
                    <Zap className="w-3.5 h-3.5" />
                    <span>Boost [Shift]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onInteractClick)}
                    className="px-3 py-1.5 rounded bg-orange-400 hover:bg-orange-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Land &amp; Exit [E]
                  </button>
                </div>
              ) : isFlyingAirliner ? (
                <div
                  data-testid="airliner-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0C1D2E]/94 border border-sky-300/55 text-xs text-sky-50 shadow-2xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Plane className="w-4 h-4 text-sky-300" />
                    <span className="font-display font-semibold text-sky-100">
                      DL-787 Dreamliner
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-sky-300 font-semibold">
                      {hud.airliner.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-amber-200">
                      ALT {hud.airliner.altitudeM}m
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300 text-[10px]">
                      GEAR {hud.airliner.landingGearDown ? 'DOWN' : 'UP'}
                    </span>
                    <span className="hidden sm:inline px-1.5 py-0.5 rounded bg-sky-500/20 border border-sky-300/40 text-sky-100 text-[10px] font-medium">
                      Look Up/Down + Move
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(true, false);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-sky-500/25 hover:bg-sky-500/40 border border-sky-300/40 text-sky-100 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Climb [Space]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSkyVertical(false, true);
                    }}
                    onPointerUp={() => onSkyVertical(false, false)}
                    onPointerLeave={() => onSkyVertical(false, false)}
                    onPointerCancel={() => onSkyVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-sky-500/25 hover:bg-sky-500/40 border border-sky-300/40 text-sky-100 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Descend [Q]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="airliner-skydive-btn"
                    onClick={handleUtilityClick(() => onExitAirliner(true))}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    <Wind className="w-3.5 h-3.5" />
                    <span>Skydive + Parachute</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(() => onExitAirliner(false))}
                    className="px-3 py-1.5 rounded bg-sky-400 hover:bg-sky-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit Jet [E]
                  </button>
                </div>
              ) : isDrivingBatmobile ? (
                <div
                  data-testid="batmobile-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0D111A]/94 border border-amber-400/50 text-xs text-slate-100 shadow-2xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Car className="w-4 h-4 text-amber-400" />
                    <span className="font-display font-semibold text-amber-200">
                      Armoured Batmobile
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-semibold">
                      {hud.batmobile.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-emerald-300">
                      Armour {Math.round(hud.batmobile.integrity)}%
                    </span>
                    {hud.batmobile.boostActive && (
                      <span className="px-1.5 py-0.5 rounded bg-amber-400 text-slate-950 font-semibold text-[10px]">
                        AFTERBURNER
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleBatmobileCanopy)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.batmobile.canopyOpen
                        ? 'bg-cyan-400 border-cyan-200 text-slate-950 font-semibold'
                        : 'bg-slate-800/90 border-slate-600 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    Canopy [O]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleBatmobileLights)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.batmobile.headlightsOn
                        ? 'bg-amber-300 border-amber-100 text-slate-950 font-semibold'
                        : 'bg-slate-800/90 border-slate-600 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    Lights [L]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onCycleBatmobileCamera)}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-[11px] font-medium text-slate-100 cursor-pointer"
                  >
                    <Camera className="w-3.5 h-3.5 text-cyan-300" />
                    <span>{hud.batmobile.cameraMode.toUpperCase()} [V]</span>
                  </button>
                  {hud.batmobile.integrity < 100 && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(onRepairBatmobile)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-400/25 hover:bg-emerald-400/35 border border-emerald-300/45 text-emerald-100 text-[11px] font-semibold cursor-pointer"
                    >
                      <Wrench className="w-3.5 h-3.5" />
                      <span>Repair [R]</span>
                    </button>
                  )}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onExitBatmobile)}
                    className="px-3 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[11px] font-semibold cursor-pointer"
                  >
                    Exit [E]
                  </button>
                </div>
              ) : isDrivingAetheriaV01 ? (
                <div
                  data-testid="aetheria-v01-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0A101B]/95 border border-cyan-400/55 text-xs text-slate-100 shadow-2xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Plane className="w-4 h-4 text-cyan-300" />
                    <span className="font-display font-semibold tracking-wider text-cyan-200">
                      AETHERIA V-01
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-cyan-300 font-semibold">
                      {hud.aetheriaV01.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-sky-200">
                      {hud.aetheriaV01.mode === 'submarine' || hud.aetheriaV01.submerged
                        ? `DEPTH ${(hud.aetheriaV01.depthM ?? 0).toFixed(1)}m`
                        : `ALT ${hud.aetheriaV01.altitudeM.toFixed(1)}m`}
                    </span>
                    <span
                      className={`font-mono-tabular px-1.5 py-0.5 rounded ${
                        hud.aetheriaV01.mode === 'submarine'
                          ? 'bg-teal-500/25 border border-teal-300/60 text-teal-200 font-semibold'
                          : hud.aetheriaV01.onWater && hud.aetheriaV01.mode === 'ground'
                            ? 'bg-cyan-500/25 border border-cyan-300/50 text-cyan-200 font-semibold'
                            : 'bg-slate-800 text-emerald-300'
                      }`}
                    >
                      {hud.aetheriaV01.mode === 'submarine'
                        ? 'SUBMARINE DIVE'
                        : hud.aetheriaV01.mode === 'flight'
                          ? `VTOL ${Math.round(hud.aetheriaV01.propulsionPower * 100)}%`
                          : hud.aetheriaV01.mode === 'transforming_to_flight'
                            ? 'DEPLOYING WINGS'
                            : hud.aetheriaV01.mode === 'transforming_to_ground'
                              ? 'LANDING GEAR'
                              : hud.aetheriaV01.onWater
                                ? 'WATER HYDRO-SKIM'
                                : 'GROUND HYPERCAR'}
                    </span>
                    {hud.aetheriaV01.boostActive && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-semibold text-[10px]">
                        BOOST
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="aetheria-flight-btn"
                    onClick={handleUtilityClick(onToggleAetheriaFlight)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                      hud.aetheriaV01.mode === 'flight' ||
                      hud.aetheriaV01.mode === 'transforming_to_flight'
                        ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                        : 'bg-slate-800/95 border-cyan-400/50 text-cyan-100 hover:bg-slate-700'
                    }`}
                  >
                    {hud.aetheriaV01.mode === 'flight' ||
                    hud.aetheriaV01.mode === 'transforming_to_flight'
                      ? 'Ground Mode [F]'
                      : 'VTOL Flight [F]'}
                  </button>
                  {onToggleAetheriaSubmarine && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-submarine-btn"
                      onClick={handleUtilityClick(onToggleAetheriaSubmarine)}
                      className={`px-2.5 py-1 rounded border text-[11px] font-semibold cursor-pointer ${
                        hud.aetheriaV01.mode === 'submarine'
                          ? 'bg-teal-400 border-teal-100 text-slate-950'
                          : 'bg-slate-800/95 border-teal-400/55 text-teal-100 hover:bg-slate-700'
                      }`}
                    >
                      {hud.aetheriaV01.mode === 'submarine'
                        ? 'Surface [B]'
                        : 'Submarine Dive [B]'}
                    </button>
                  )}
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="aetheria-doors-btn"
                    onClick={handleUtilityClick(onToggleAetheriaDoors)}
                    className={`px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.aetheriaV01.doorsOpen
                        ? 'bg-sky-300 border-sky-100 text-slate-950 font-semibold'
                        : 'bg-slate-800/95 border-slate-600 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    Doors [O]
                  </button>
                  {(hud.aetheriaV01.mode === 'flight' ||
                    hud.aetheriaV01.mode === 'submarine') && (
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        tabIndex={-1}
                        onPointerDown={() => onVtolVertical(true, false)}
                        onPointerUp={() => onVtolVertical(false, false)}
                        onPointerLeave={() => onVtolVertical(false, false)}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/40 text-cyan-200 text-[11px] cursor-pointer"
                      >
                        <ArrowUp className="w-3 h-3" />
                        <span>{hud.aetheriaV01.mode === 'submarine' ? 'Rise' : 'Up'}</span>
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        onPointerDown={() => onVtolVertical(false, true)}
                        onPointerUp={() => onVtolVertical(false, false)}
                        onPointerLeave={() => onVtolVertical(false, false)}
                        className="inline-flex items-center gap-0.5 px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/40 text-cyan-200 text-[11px] cursor-pointer"
                      >
                        <ArrowDown className="w-3 h-3" />
                        <span>{hud.aetheriaV01.mode === 'submarine' ? 'Dive' : 'Down'}</span>
                      </button>
                    </div>
                  )}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(() =>
                      onSetCameraPerspective(
                        hud.cameraPerspective === 'cockpit' ? 'chase' : 'cockpit'
                      )
                    )}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded border text-[11px] font-medium cursor-pointer ${
                      hud.cameraPerspective === 'cockpit'
                        ? 'bg-cyan-400 border-cyan-200 text-slate-950 font-semibold'
                        : 'bg-slate-800/95 border-slate-600 text-slate-100 hover:bg-slate-700'
                    }`}
                  >
                    <Camera className="w-3.5 h-3.5" />
                    <span>{hud.cameraPerspective === 'cockpit' ? 'Chase [V]' : 'Cockpit [V]'}</span>
                  </button>
                  <div className="inline-flex items-center gap-1.5 px-1.5 py-0.5 rounded bg-slate-900/90 border border-slate-700">
                    {AETHERIA_FINISH_ORDER.map((finishId) => {
                      const spec = AETHERIA_FINISHES[finishId];
                      const active = hud.aetheriaV01.finish === finishId;
                      return (
                        <button
                          key={finishId}
                          type="button"
                          tabIndex={-1}
                          title={`Start Repeating Cycle at ${spec.label}`}
                          onClick={handleUtilityClick(() => onSetAetheriaFinish(finishId))}
                          className={`w-4 h-4 rounded-full border cursor-pointer transition-transform ${
                            active
                              ? 'border-cyan-300 scale-115 ring-1 ring-cyan-300'
                              : 'border-white/30 hover:scale-110'
                          }`}
                          style={{ backgroundColor: spec.swatchHex }}
                        />
                      );
                    })}
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-color-cycle-btn"
                      title="Toggle Automatic 10-Minute Drastic Red ↔ Blue ↔ Black Colour Shift"
                      onClick={handleUtilityClick(onToggleAetheriaColorCycle)}
                      className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border cursor-pointer transition-colors ${
                        hud.aetheriaV01.colorCycleActive
                          ? 'bg-cyan-400/20 border-cyan-300/70 text-cyan-100'
                          : 'bg-slate-800 border-slate-600 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full border border-white/60 shrink-0"
                        style={{
                          backgroundColor: hud.aetheriaV01.liveSwatchHex ?? '#e11d48',
                        }}
                      />
                      <span>
                        {hud.aetheriaV01.colorCycleActive
                          ? (() => {
                              const sec = hud.aetheriaV01.nextColorShiftSec ?? 600;
                              const m = Math.floor(sec / 60);
                              const s = sec % 60;
                              return `10m Shift ${m}:${String(s).padStart(2, '0')}`;
                            })()
                          : 'Static'}
                      </span>
                    </button>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onExitAetheriaV01)}
                    className="px-3 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-semibold cursor-pointer"
                  >
                    Exit [E]
                  </button>
                  {/* Player-Settable Top Speed & Unlimited Speed Bar */}
                  <div
                    data-testid="aetheria-speed-controls"
                    className="w-full flex flex-wrap items-center justify-center gap-1.5 pt-1.5 mt-0.5 border-t border-cyan-400/25 text-[10px]"
                  >
                    <span className="font-mono-tabular font-semibold text-cyan-200 px-1.5 py-0.5 rounded bg-slate-900 border border-cyan-400/35">
                      {hud.aetheriaV01.unlimitedSpeed
                        ? 'MAX ∞ UNLIMITED'
                        : `MAX ${(hud.aetheriaV01.topSpeedKmh ?? 320).toLocaleString()} km/h`}
                    </span>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-speed-dec-btn"
                      onClick={handleUtilityClick(() => onAdjustAetheriaTopSpeed?.(-100))}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold cursor-pointer"
                    >
                      −100
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-speed-inc-btn"
                      onClick={handleUtilityClick(() => onAdjustAetheriaTopSpeed?.(100))}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/45 text-cyan-100 font-semibold cursor-pointer"
                    >
                      +100
                    </button>
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-speed-inc500-btn"
                      onClick={handleUtilityClick(() => onAdjustAetheriaTopSpeed?.(500))}
                      className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 border border-cyan-400/45 text-cyan-200 font-semibold cursor-pointer"
                    >
                      +500
                    </button>
                    {AETHERIA_SPEED_PRESETS_KMH.map((preset) => {
                      const active =
                        !hud.aetheriaV01.unlimitedSpeed &&
                        (hud.aetheriaV01.topSpeedKmh ?? 320) === preset;
                      return (
                        <button
                          key={preset}
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(() => onSetAetheriaTopSpeed?.(preset))}
                          className={`px-1.5 py-0.5 rounded border font-mono-tabular cursor-pointer ${
                            active
                              ? 'bg-cyan-400 text-slate-950 border-cyan-200 font-semibold'
                              : 'bg-slate-900/90 hover:bg-slate-800 text-slate-200 border-slate-700'
                          }`}
                        >
                          {preset}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="aetheria-unlimited-speed-btn"
                      onClick={handleUtilityClick(() => onToggleAetheriaUnlimitedSpeed?.())}
                      className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                        hud.aetheriaV01.unlimitedSpeed
                          ? 'bg-amber-400 text-slate-950 border-amber-200'
                          : 'bg-amber-500/15 hover:bg-amber-500/30 text-amber-200 border-amber-400/50'
                      }`}
                    >
                      ∞ Unlimited [U]
                    </button>
                    <form
                      className="inline-flex items-center gap-1"
                      onSubmit={(e) => {
                        e.preventDefault();
                        const parsed = Number(customAetheriaSpeed);
                        if (Number.isFinite(parsed) && parsed >= 60) {
                          onSetAetheriaTopSpeed?.(parsed);
                        }
                      }}
                    >
                      <input
                        type="number"
                        min={60}
                        step={50}
                        aria-label="Custom AETHERIA V-01 Top Speed (km/h)"
                        data-testid="aetheria-custom-speed-input"
                        value={customAetheriaSpeed}
                        onChange={(e) => setCustomAetheriaSpeed(e.target.value)}
                        onKeyDown={(e) => e.stopPropagation()}
                        onKeyUp={(e) => e.stopPropagation()}
                        className="w-16 px-1.5 py-0.5 rounded bg-slate-950 border border-cyan-400/45 text-cyan-100 font-mono-tabular text-[10px] focus:outline-none focus:border-cyan-300"
                      />
                      <button
                        type="submit"
                        data-testid="aetheria-custom-speed-set-btn"
                        className="px-2 py-0.5 rounded bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-300/60 text-cyan-100 font-semibold cursor-pointer"
                      >
                        Set km/h
                      </button>
                    </form>
                  </div>
                </div>
              ) : isDrivingVaultCar ? (
                <div
                  data-testid="vault-car-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0D111A]/94 border border-cyan-400/50 text-xs text-slate-100 shadow-2xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Car className="w-4 h-4 text-cyan-300" />
                    <span className="font-display font-semibold text-cyan-200">
                      {hud.homeVault.activeVaultCarName ?? 'Underground Garage Car'}
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-800 text-amber-300 font-semibold">
                      {hud.homeVault.activeVaultCarSpeedKmh} km/h
                    </span>
                    {hud.homeVault.activeVaultCarBoost && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-semibold text-[10px]">
                        TURBO
                      </span>
                    )}
                    {hud.homeVault.inVault && (
                      <span className="hidden sm:inline text-[11px] text-slate-300">
                        {hud.homeVault.exitGateOpen
                          ? 'Exit Gate OPEN · Drive East Passage Outside'
                          : 'Open Exit Gate to Drive Outside'}
                      </span>
                    )}
                  </div>
                  {hud.homeVault.inVault && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(onToggleVaultExitGate)}
                      className={`px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer ${
                        hud.homeVault.exitGateOpen
                          ? 'bg-emerald-400 text-slate-950'
                          : 'bg-amber-400 hover:bg-amber-300 text-slate-950'
                      }`}
                    >
                      {hud.homeVault.exitGateOpen ? 'Gate Open' : 'Open Exit Gate'}
                    </button>
                  )}
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleVaultCarLights)}
                    className="px-2.5 py-1 rounded bg-slate-800/90 hover:bg-slate-700 border border-slate-600 text-[11px] font-medium text-amber-200 cursor-pointer"
                  >
                    Lights [L]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vault-car-exit-btn"
                    onClick={handleUtilityClick(onExitVaultCar)}
                    className="px-3 py-1 rounded bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-[11px] font-semibold cursor-pointer"
                  >
                    Exit Car [E]
                  </button>
                </div>
              ) : isDrivingSubmarine ? (
                <div
                  data-testid="submarine-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0D1F2E]/94 border border-amber-400/55 text-xs text-sky-50 shadow-2xl"
                >
                  <div className="flex items-center gap-2 pr-1">
                    <Waves className="w-4 h-4 text-amber-300" />
                    <span className="font-display font-semibold text-amber-200">
                      Kadalkarai Submarine
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-900 text-cyan-300 font-semibold">
                      {hud.submarine.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-slate-900 text-amber-200">
                      Depth {hud.submarine.depthM.toFixed(1)}m
                    </span>
                    {hud.submarine.submerged && (
                      <span className="px-1.5 py-0.5 rounded bg-cyan-400 text-slate-950 font-semibold text-[10px]">
                        SUBMERGED
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="sub-surface-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSetSubmarineDiveHold(-1);
                    }}
                    onPointerUp={() => onSetSubmarineDiveHold(0)}
                    onPointerLeave={() => onSetSubmarineDiveHold(0)}
                    onPointerCancel={() => onSetSubmarineDiveHold(0)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-300/45 text-cyan-100 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                    <span>Surface [Space]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="sub-dive-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onSetSubmarineDiveHold(1);
                    }}
                    onPointerUp={() => onSetSubmarineDiveHold(0)}
                    onPointerLeave={() => onSetSubmarineDiveHold(0)}
                    onPointerCancel={() => onSetSubmarineDiveHold(0)}
                    style={{ touchAction: 'none' }}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-sky-600/35 hover:bg-sky-600/50 border border-sky-300/45 text-sky-100 text-xs font-medium cursor-pointer select-none"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                    <span>Dive [Ctrl/X]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onToggleSubmarineSearchlight)}
                    className={`px-2.5 py-1.5 rounded border text-xs font-medium cursor-pointer ${
                      hud.submarine.searchlightOn
                        ? 'bg-amber-300 border-amber-100 text-slate-950 font-semibold'
                        : 'bg-slate-800/90 border-slate-600 text-slate-200 hover:bg-slate-700'
                    }`}
                  >
                    Searchlight [L]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="sub-exit-btn"
                    onClick={handleUtilityClick(onExitSubmarine)}
                    className="px-3 py-1.5 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit Sub [E]
                  </button>
                </div>
              ) : isFlyingHoverGlider ? (
                <div
                  data-testid="hover-glider-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#0E1621]/95 border border-cyan-400/60 text-xs text-slate-100 shadow-2xl"
                >
                  <div className="flex flex-wrap items-center gap-2 pr-1">
                    <Wind className="w-4 h-4 text-cyan-300" />
                    <span className="font-display font-semibold text-cyan-100">
                      Aero-Ti Hoverboard Glider
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-cyan-950/90 border border-cyan-400/40 text-cyan-200 font-semibold">
                      {hud.expedition.hoverGlider.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-slate-900/90 border border-slate-600/40 text-slate-200">
                      ALT {hud.expedition.hoverGlider.altitudeM}m
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-slate-900/90 border border-cyan-400/25 text-cyan-300">
                      Turbine {hud.expedition.hoverGlider.turbinePct}%
                    </span>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-cyan-950/70 border border-cyan-300/30 text-[10px] font-medium text-cyan-100">
                      Look Up/Down + W to Fly
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="glider-climb-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onVtolVertical(true, false);
                    }}
                    onPointerUp={() => onVtolVertical(false, false)}
                    onPointerLeave={() => onVtolVertical(false, false)}
                    onPointerCancel={() => onVtolVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-cyan-400/35 text-cyan-200 text-xs font-semibold cursor-pointer select-none"
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span>Up</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="glider-descend-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onVtolVertical(false, true);
                    }}
                    onPointerUp={() => onVtolVertical(false, false)}
                    onPointerLeave={() => onVtolVertical(false, false)}
                    onPointerCancel={() => onVtolVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-cyan-400/35 text-cyan-200 text-xs font-semibold cursor-pointer select-none"
                  >
                    <ArrowDown className="w-4 h-4" />
                    <span>Down</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vehicle-cycle-cam-btn"
                    onClick={handleUtilityClick(onCycleCameraPerspective)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-slate-800/90 hover:bg-slate-700 border border-cyan-400/35 text-xs font-medium text-slate-100 cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-cyan-300" />
                    <span>{activeCamSpec.shortLabel} [C]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="expedition-exit-btn"
                    onClick={handleUtilityClick(onExitExpeditionVehicle)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-cyan-400 hover:bg-cyan-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit Glider [E]
                  </button>
                </div>
              ) : isRidingDirtBike ? (
                <div
                  data-testid="dirt-bike-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1A130F]/94 border border-orange-500/55 text-xs text-white shadow-2xl"
                >
                  <div className="flex flex-wrap items-center gap-2 pr-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-orange-500" />
                    <span className="font-display font-semibold text-orange-200">
                      49cc Petrol Dirt Bike · Orion Mini
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-orange-950/80 border border-orange-500/35 text-white font-semibold">
                      {hud.expedition.dirtBike.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-black/50 text-orange-400">
                      {hud.expedition.dirtBike.rpm} RPM
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-black/50 text-amber-200">
                      Steer {hud.expedition.dirtBike.steerDeg}°
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-orange-950/60 border border-orange-500/30 text-orange-200 uppercase text-[10px] font-semibold">
                      {hud.expedition.dirtBike.surface}
                    </span>
                    {hud.expedition.dirtBike.wheelieActive && (
                      <span
                        data-testid="dirt-bike-wheelie-badge"
                        className="font-mono-tabular px-2 py-0.5 rounded bg-amber-400 text-slate-950 font-bold text-[11px] tracking-wide"
                      >
                        WHEELIE {hud.expedition.dirtBike.wheelieDeg}°
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="dirt-bike-wheelie-btn"
                    onMouseDown={() => onDirtBikeWheelie(true)}
                    onMouseUp={() => onDirtBikeWheelie(false)}
                    onMouseLeave={() => onDirtBikeWheelie(false)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      onDirtBikeWheelie(true);
                    }}
                    onTouchEnd={() => onDirtBikeWheelie(false)}
                    style={{ touchAction: 'none' }}
                    className={`min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer select-none ${
                      hud.expedition.dirtBike.wheelieActive
                        ? 'bg-amber-400 border-yellow-200 text-slate-950 shadow-lg'
                        : 'bg-orange-950/90 border-amber-400/55 text-amber-200 hover:bg-orange-900/90'
                    }`}
                  >
                    Wheelie [Space/Q]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="dirt-bike-rev-btn"
                    onMouseDown={() => onDirtBikeRev(true)}
                    onMouseUp={() => onDirtBikeRev(false)}
                    onMouseLeave={() => onDirtBikeRev(false)}
                    onTouchStart={(e) => {
                      e.preventDefault();
                      onDirtBikeRev(true);
                    }}
                    onTouchEnd={() => onDirtBikeRev(false)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                      hud.expedition.dirtBike.revving
                        ? 'bg-orange-500 border-amber-300 text-slate-950'
                        : 'bg-[#2B1D14] border-orange-500/40 text-amber-200 hover:bg-[#3A271B]'
                    }`}
                  >
                    Rev [R]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="dirt-bike-kickstand-btn"
                    onClick={handleUtilityClick(onToggleDirtBikeKickstand)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                      hud.expedition.dirtBike.kickstandDown
                        ? 'bg-amber-400 border-amber-200 text-slate-950'
                        : 'bg-[#2B1D14] border-orange-500/35 text-orange-100 hover:bg-[#3A271B]'
                    }`}
                  >
                    Stand: {hud.expedition.dirtBike.kickstandDown ? 'DOWN' : 'UP'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vehicle-cycle-cam-btn"
                    onClick={handleUtilityClick(onCycleCameraPerspective)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#2B1D14] hover:bg-[#3A271B] border border-orange-500/40 text-xs font-medium text-orange-100 cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-orange-400" />
                    <span>
                      {hud.cameraPerspective === 'cockpit' ? 'Handlebar POV' : activeCamSpec.shortLabel} [C]
                    </span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="expedition-exit-btn"
                    onClick={handleUtilityClick(onExitExpeditionVehicle)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-orange-500 hover:bg-orange-400 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit Bike [E]
                  </button>
                </div>
              ) : isDrivingSafariJeep ? (
                <div
                  data-testid="safari-jeep-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#1A2016]/94 border border-[#B8C496]/50 text-xs text-[#F5F2E6] shadow-2xl"
                >
                  <div className="flex flex-wrap items-center gap-2 pr-1">
                    <Car className="w-4 h-4 text-[#C9D89C]" />
                    <span className="font-display font-semibold text-[#F4F1DE]">
                      4×4 Safari Jeep
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#273120] text-[#E6F2C2] font-semibold">
                      {hud.expedition.jeep.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#273120] text-[#D9B366]">
                      Gear {hud.expedition.jeep.gear} · {hud.expedition.jeep.rpm} RPM
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#2E3824] border border-[#B8C496]/30 text-[#D4E1B2] uppercase text-[10px] font-semibold">
                      {hud.expedition.jeep.surface}
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="jeep-lights-btn"
                    onClick={handleUtilityClick(onToggleSafariJeepLights)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                      hud.expedition.jeep.headlightsOn
                        ? 'bg-[#D9B366] border-[#F0D594] text-[#171913]'
                        : 'bg-[#262E20] border-[#B8C496]/30 text-[#E6ECE0] hover:bg-[#333E2B]'
                    }`}
                  >
                    Lights [L]
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vehicle-cycle-cam-btn"
                    onClick={handleUtilityClick(onCycleCameraPerspective)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#262E20] hover:bg-[#333E2B] border border-[#B8C496]/35 text-xs font-medium text-[#F5F2E6] cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-[#D9B366]" />
                    <span>{activeCamSpec.shortLabel} [C]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="expedition-exit-btn"
                    onClick={handleUtilityClick(onExitExpeditionVehicle)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-[#D9B366] hover:bg-[#E7C67F] text-[#151813] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit Jeep [E]
                  </button>
                </div>
              ) : isFlyingVtol ? (
                <div
                  data-testid="vtol-aircraft-hud"
                  className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#211911]/94 border border-[#E5C170]/55 text-xs text-[#FDF5E6] shadow-2xl"
                >
                  <div className="flex flex-wrap items-center gap-2 pr-1">
                    <Plane className="w-4 h-4 text-[#E5C170]" />
                    <span className="font-display font-semibold text-[#F8E2A8]">
                      Gold/Wood VTOL
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#332618] text-[#7DD3FC] font-semibold">
                      {hud.expedition.vtol.speedKmh} km/h
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#332618] text-[#F8E2A8]">
                      AGL {hud.expedition.vtol.aglM.toFixed(0)}m
                    </span>
                    <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#332618] text-[#A7F3D0]">
                      Tilt {Math.round(hud.expedition.vtol.nacelleTilt * 100)}% · Bat {Math.round(hud.expedition.vtol.batteryPct)}%
                    </span>
                    <span className="hidden sm:inline-block px-2 py-0.5 rounded bg-[#332618] border border-[#E5C170]/30 text-[10px] font-medium text-[#FCE6B0]">
                      Look Up/Down + W
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vtol-hover-toggle-btn"
                    onClick={handleUtilityClick(onToggleVtolHoverMode)}
                    className={`min-h-[44px] px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer ${
                      hud.expedition.vtol.hoverMode
                        ? 'bg-[#38BDF8] border-[#BAE6FD] text-[#081524]'
                        : 'bg-[#E5C170] border-[#FCE6B0] text-[#1C140A]'
                    }`}
                  >
                    {hud.expedition.vtol.hoverMode ? 'VTOL Hover [H]' : 'Forward Cruise [H]'}
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vtol-climb-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onVtolVertical(true, false);
                    }}
                    onPointerUp={() => onVtolVertical(false, false)}
                    onPointerLeave={() => onVtolVertical(false, false)}
                    onPointerCancel={() => onVtolVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#332618] hover:bg-[#463420] border border-[#E5C170]/40 text-[#FCE6B0] text-xs font-semibold cursor-pointer select-none"
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span>Lift</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vtol-descend-btn"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onVtolVertical(false, true);
                    }}
                    onPointerUp={() => onVtolVertical(false, false)}
                    onPointerLeave={() => onVtolVertical(false, false)}
                    onPointerCancel={() => onVtolVertical(false, false)}
                    style={{ touchAction: 'none' }}
                    className="min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-[#332618] hover:bg-[#463420] border border-[#E5C170]/40 text-[#FCE6B0] text-xs font-semibold cursor-pointer select-none"
                  >
                    <ArrowDown className="w-4 h-4" />
                    <span>Descend</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="vehicle-cycle-cam-btn"
                    onClick={handleUtilityClick(onCycleCameraPerspective)}
                    className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#332618] hover:bg-[#463420] border border-[#E5C170]/40 text-xs font-medium text-[#FDF5E6] cursor-pointer"
                  >
                    <Video className="w-4 h-4 text-[#E5C170]" />
                    <span>{activeCamSpec.shortLabel} [C]</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="expedition-exit-btn"
                    onClick={handleUtilityClick(onExitExpeditionVehicle)}
                    className="min-h-[44px] px-3.5 py-1.5 rounded-md bg-[#E5C170] hover:bg-[#F3D58E] text-[#1A130A] text-xs font-semibold cursor-pointer whitespace-nowrap"
                  >
                    Exit VTOL [E]
                  </button>
                </div>
              ) : isRidingJetSki ? (
                (() => {
                  const ski = isRidingSportJetSki
                    ? hud.expedition.sportJetSki
                    : hud.expedition.perfJetSki;
                  const waveLabel =
                    ski.waterRoughness > 0.65
                      ? 'Rough Waves'
                      : ski.waterRoughness > 0.35
                      ? 'Choppy'
                      : 'Calm';
                  return (
                    <div
                      data-testid="jetski-hud"
                      className={`pointer-events-auto flex flex-wrap items-center justify-center gap-2 px-3.5 py-2.5 rounded-lg bg-[#11191D]/94 border text-xs text-[#F2FAFC] shadow-2xl ${
                        isRidingSportJetSki ? 'border-[#D9EC18]/55' : 'border-[#34D85A]/55'
                      }`}
                    >
                      <div className="flex flex-wrap items-center gap-2 pr-1">
                        <Waves
                          className={`w-4 h-4 ${
                            isRidingSportJetSki ? 'text-[#D9EC18]' : 'text-[#34D85A]'
                          }`}
                        />
                        <span className="font-display font-semibold">{ski.name}</span>
                        <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#1B2A30] text-[#7DD3FC] font-semibold">
                          {ski.speedKmh} km/h
                        </span>
                        <span className="font-mono-tabular px-2 py-0.5 rounded bg-[#1B2A30] text-[#BAE6FD]">
                          {waveLabel}
                        </span>
                      </div>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="jetski-swap-model-btn"
                        onClick={handleUtilityClick(() =>
                          onBoardExpeditionVehicle(
                            isRidingSportJetSki ? 'jetski_perf' : 'jetski_sport'
                          )
                        )}
                        className="min-h-[44px] px-3 py-1.5 rounded-md bg-[#1E3138] hover:bg-[#29424B] border border-[#7DD3FC]/35 text-xs font-semibold text-[#E0F2FE] cursor-pointer whitespace-nowrap"
                      >
                        Switch to {isRidingSportJetSki ? 'Pro Green' : 'Sport Yellow'}
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="vehicle-cycle-cam-btn"
                        onClick={handleUtilityClick(onCycleCameraPerspective)}
                        className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#1E3138] hover:bg-[#29424B] border border-[#7DD3FC]/35 text-xs font-medium text-[#F2FAFC] cursor-pointer"
                      >
                        <Video className="w-4 h-4 text-[#7DD3FC]" />
                        <span>{activeCamSpec.shortLabel} [C]</span>
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="expedition-exit-btn"
                        onClick={handleUtilityClick(onExitExpeditionVehicle)}
                        className={`min-h-[44px] px-3.5 py-1.5 rounded-md text-[#0C1414] text-xs font-semibold cursor-pointer whitespace-nowrap ${
                          isRidingSportJetSki
                            ? 'bg-[#D9EC18] hover:bg-[#E7F74A]'
                            : 'bg-[#34D85A] hover:bg-[#55E677]'
                        }`}
                      >
                        Exit Jet Ski [E]
                      </button>
                    </div>
                  );
                })()
              ) : isDrivingBoat ? (
                <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 px-4 py-2.5 rounded-md bg-[#191429]/92 border border-[#85C7DE]/45 text-xs sm:text-sm text-[#FAF5EF] shadow-xl">
                  <div className="flex items-center gap-2">
                    <Ship className="w-4 h-4 text-[#85C7DE]" />
                    <span className="font-display font-medium">
                      {activeBoat?.name ?? 'Boat'}
                    </span>
                    <span className="hidden sm:inline text-xs text-[#D4E6EE]">
                      WASD / Joystick · Shift Boost
                    </span>
                  </div>
                  <button
                    type="button"
                    tabIndex={-1}
                    data-testid="boat-fpv-toggle-btn"
                    aria-pressed={hud.boatFpvMode}
                    onClick={handleUtilityClick(() => onToggleBoatFpv(!hud.boatFpvMode))}
                    className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded border cursor-pointer whitespace-nowrap transition-colors ${
                      hud.boatFpvMode
                        ? 'bg-[#F4BE98] border-[#FCE4D0] text-[#1D162E] font-semibold'
                        : 'bg-[#26203E] hover:bg-[#342B55] border-[#85C7DE]/40 text-[#E5F6FC]'
                    }`}
                  >
                    <Eye className="w-3.5 h-3.5" />
                    <span>{hud.boatFpvMode ? 'Bow POV (1st)' : '3rd Person'}</span>
                  </button>
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={handleUtilityClick(onInteractClick)}
                    className="min-h-[44px] px-3.5 py-1.5 text-xs font-medium rounded bg-[#85C7DE] hover:bg-[#A1D8EB] text-[#12202B] cursor-pointer whitespace-nowrap"
                  >
                    Exit / Swim [E]
                  </button>
                </div>
              ) : hud.isSitting ? (
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={handleUtilityClick(onInteractClick)}
                  className="pointer-events-auto flex items-center gap-2.5 px-3.5 py-2 rounded-md bg-[#191429]/88 border border-[#F4C29F]/30 text-xs sm:text-sm text-[#FAF5EF] hover:bg-[#271F3F] transition-colors cursor-pointer"
                >
                  <span className="font-mono-tabular text-xs font-semibold px-1.5 py-0.5 rounded bg-[#F4BE98] text-[#1D162E]">
                    E
                  </span>
                  <span>Stand Up</span>
                </button>
              ) : (
                <>
                  {/* Station Train Status Banner when near a Railway Platform */}
                  {hud.activeVehicle === 'none' && nearbyStation && (
                    <div className="fixed bottom-32 left-1/2 -translate-x-1/2 w-max max-w-[calc(100vw-24px)] sm:static sm:translate-x-0 sm:w-auto flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 px-3 py-1.5 rounded-md bg-[#181327]/90 border border-[#F4C29F]/28 text-[11px] sm:text-xs text-[#F5EBE3] shadow-lg">
                      <span className="inline-flex items-center gap-1.5 font-medium text-[#FCE2C8]">
                        <TrainFront className="w-3.5 h-3.5 text-[#F4BE98] shrink-0" />
                        {hud.train.trainNumber} · {hud.train.trainName}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span
                        className={
                          hud.train.phase === 'stopped' &&
                          hud.train.currentStationIndex === hud.nearbyStationIndex
                            ? 'text-[#9EE4C0] font-semibold'
                            : 'text-[#E3D1C6]'
                        }
                      >
                        {hud.train.phase === 'stopped' &&
                        hud.train.currentStationIndex === hud.nearbyStationIndex
                          ? formatBoardingStatus(hud.train.boardingStatus)
                          : hud.train.nextStationIndex === hud.nearbyStationIndex
                          ? `Arriving in ${Math.ceil(hud.train.etaSeconds)}s`
                          : `Next Stop: ${nextStation?.name ?? 'Loop'}`}
                      </span>
                      {nearbyStation.connectsToIceland && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-[#9CE8FF]">Iceland Transfer</span>
                        </>
                      )}
                    </div>
                  )}

                  {/* Desktop/Tablet Active 3D Hero Action Bar on foot (hidden on <640px mobile where ergonomic thumb pad takes over) */}
                  {activeHeroSpec && hud.activeVehicle === 'none' && (
                    <div
                      data-testid="hero-action-bar"
                      className="hidden sm:flex pointer-events-auto w-full max-w-[min(640px,calc(100vw-24px))] flex-col gap-1.5 px-2.5 py-2 rounded-lg bg-[#141122]/94 border border-amber-400/45 shadow-xl text-xs text-slate-100"
                    >
                      {/* Row 1: Primary Power, Mobility, Dodge, Dive, Change Suit */}
                      <div className="flex flex-wrap items-center justify-center gap-1.5">
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="hero-primary-power-btn"
                          onClick={handleUtilityClick(onHeroPrimaryPower)}
                          className="min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-rose-600 hover:bg-rose-500 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
                        >
                          <Zap className="w-3.5 h-3.5 shrink-0" />
                          <span>{activeHeroPower?.shortLabel ?? activeHeroSpec.primaryPower.label}</span>
                        </button>

                        {(activeHeroSpec.mobility.canFly ||
                          activeHeroSpec.mobility.canWebSwing ||
                          activeHeroSpec.mobility.canCapeGlide) && (
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="hero-mobility-btn"
                            onClick={handleUtilityClick(onHeroFlightOrSpecial)}
                            className={`min-h-[44px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              hud.hero.isFlying || hud.hero.isGliding || hud.hero.isWebSwinging
                                ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                                : 'bg-sky-500/25 hover:bg-sky-500/40 border-sky-300/45 text-sky-100'
                            }`}
                          >
                            <Wind className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {activeHeroSpec.mobility.canFly
                                ? hud.hero.isFlying
                                  ? 'Land (Look Up/Down + Move)'
                                  : 'Fly'
                                : activeHeroSpec.mobility.canWebSwing
                                ? 'Web Swing'
                                : hud.hero.isGliding
                                ? 'Drop Glide'
                                : 'Cape Glide'}
                            </span>
                          </button>
                        )}

                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="hero-dodge-btn"
                          onClick={handleUtilityClick(onHeroDodge)}
                          className={`min-h-[44px] inline-flex items-center gap-1 px-3 py-1.5 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                            hud.hero.dodgeTimer > 0
                              ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                              : 'bg-emerald-500/25 hover:bg-emerald-500/40 border-emerald-300/45 text-emerald-100'
                          }`}
                        >
                          <Shield className="w-3.5 h-3.5 shrink-0" />
                          <span>Dodge</span>
                        </button>

                        {activeHeroSpec.mobility.canWebSwing && (
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="hero-spider-dive-btn"
                            onClick={handleUtilityClick(onToggleSpiderDive)}
                            className={`min-h-[44px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md border text-xs font-semibold cursor-pointer whitespace-nowrap ${
                              hud.hero.isDiving
                                ? 'bg-amber-400 border-amber-200 text-slate-950'
                                : 'bg-amber-500/20 hover:bg-amber-500/35 border-amber-300/45 text-amber-100'
                            }`}
                          >
                            <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                            <span>{hud.hero.isDiving ? 'Diving' : 'Dive'}</span>
                          </button>
                        )}

                        {activeHeroSpec.outfits.length > 1 && (
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="hero-swap-outfit-btn"
                            onClick={handleUtilityClick(onCycleHeroOutfit)}
                            className="min-h-[44px] px-2.5 py-1.5 rounded-md bg-indigo-500/25 hover:bg-indigo-500/40 border border-indigo-300/45 text-indigo-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            Change Suit
                          </button>
                        )}

                        {activeHeroSpec.mobility.hasHelmetToggle && (
                          <button
                            type="button"
                            tabIndex={-1}
                            onClick={handleUtilityClick(onToggleHeroHelmet)}
                            className="min-h-[44px] px-2.5 py-1.5 rounded-md bg-amber-500/25 hover:bg-amber-500/40 border border-amber-300/45 text-amber-100 text-xs font-medium cursor-pointer whitespace-nowrap"
                          >
                            {hud.hero.helmetOpen ? 'Seal Helmet' : 'Faceplate'}
                          </button>
                        )}

                        {activeHeroSpec.mobility.hasBatmobileLink && (
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="summon-batmobile-btn"
                            onClick={handleUtilityClick(() => onSpawnBatmobile(false))}
                            className="min-h-[44px] inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-semibold cursor-pointer whitespace-nowrap"
                          >
                            <Car className="w-3.5 h-3.5" />
                            <span>Batmobile</span>
                          </button>
                        )}
                      </div>

                      {/* Row 2: Selectable Superpower Options */}
                      {activeHeroPowerOptions.length > 1 && (
                        <div
                          data-testid="hero-power-options-row"
                          className="flex flex-wrap items-center justify-center gap-1 pt-1 border-t border-white/12"
                        >
                          {activeHeroPowerOptions.map((opt, idx) => {
                            const selected = idx === hud.hero.activePowerIndex;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                tabIndex={-1}
                                data-testid={`hero-power-opt-${idx}`}
                                onClick={handleUtilityClick(() => onSelectHeroPowerOption(idx))}
                                className={`min-h-[40px] px-2.5 py-1 rounded text-[11px] font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                                  selected
                                    ? 'bg-amber-400 text-slate-950'
                                    : 'bg-slate-800/90 hover:bg-slate-700 text-slate-200 border border-slate-600/70'
                                }`}
                              >
                                {opt.shortLabel}
                              </button>
                            );
                          })}
                          <button
                            type="button"
                            tabIndex={-1}
                            data-testid="hero-secondary-power-btn"
                            onClick={handleUtilityClick(onHeroSecondaryPower)}
                            className={`min-h-[40px] px-2.5 py-1 rounded text-[11px] font-semibold cursor-pointer whitespace-nowrap border ${
                              hud.hero.energyShieldActive ||
                              hud.hero.spiderSenseActive ||
                              hud.hero.detectiveVisionActive
                                ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                                : 'bg-slate-800/90 hover:bg-slate-700 border-slate-600 text-cyan-200'
                            }`}
                          >
                            {activeHeroSpec.secondaryPower.label}
                          </button>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Mobile Vertical (<640px): Full-Width Single-Row Scrollable Power & Suit Rail cleanly above Thumb Controls */}
                  {activeHeroSpec && hud.activeVehicle === 'none' && (
                    <div
                      data-testid="mobile-hero-power-rail"
                      className="sm:hidden fixed inset-x-3 bottom-[178px] z-30 pointer-events-auto flex items-center gap-1.5 overflow-x-auto px-2 py-1.5 rounded-lg bg-[#141122]/94 border border-amber-400/45 shadow-xl"
                    >
                      {activeHeroPowerOptions.map((opt, idx) => {
                        const selected = idx === hud.hero.activePowerIndex;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            tabIndex={-1}
                            data-testid={`mobile-hero-opt-${idx}`}
                            onClick={handleUtilityClick(() => onSelectHeroPowerOption(idx))}
                            className={`min-h-[36px] px-2.5 py-1 rounded text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap ${
                              selected
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-800/95 text-slate-200 border border-slate-600/70'
                            }`}
                          >
                            {opt.shortLabel}
                          </button>
                        );
                      })}
                      {activeHeroSpec.outfits.length > 1 && (
                        <button
                          type="button"
                          tabIndex={-1}
                          data-testid="mobile-hero-suit-btn"
                          onClick={handleUtilityClick(onCycleHeroOutfit)}
                          className="min-h-[36px] px-2.5 py-1 rounded bg-indigo-500/35 border border-indigo-300/45 text-indigo-100 text-[11px] font-semibold shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          Suit
                        </button>
                      )}
                      {activeHeroSpec.mobility.hasBatmobileLink && (
                        <button
                          type="button"
                          tabIndex={-1}
                          onClick={handleUtilityClick(() => onSpawnBatmobile(false))}
                          className="min-h-[36px] px-2.5 py-1 rounded bg-amber-400 text-slate-950 text-[11px] font-bold shrink-0 cursor-pointer whitespace-nowrap"
                        >
                          Batmobile
                        </button>
                      )}
                    </div>
                  )}

                  {!activeHeroSpec && hud.parachuteActive && hud.activeVehicle === 'none' && (
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="hud-parachute-active-btn"
                      onClick={handleUtilityClick(onToggleParachute)}
                      className="pointer-events-auto min-h-[44px] inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 text-xs font-bold shadow-lg cursor-pointer"
                    >
                      <Wind className="w-4 h-4" />
                      <span>Parachute Glide Active · Fold [G]</span>
                    </button>
                  )}

                  {hud.activePrompt && (
                    <button
                      type="button"
                      tabIndex={-1}
                      onClick={handleUtilityClick(onInteractClick)}
                      className="pointer-events-auto min-h-[44px] flex items-center gap-2.5 px-4 py-2 rounded-md bg-[#191429]/92 border border-[#F4C29F]/40 text-xs sm:text-sm text-[#FAF5EF] hover:bg-[#271F3F] transition-colors cursor-pointer"
                    >
                      <span className="font-mono-tabular text-xs font-semibold px-1.5 py-0.5 rounded bg-[#F4BE98] text-[#1D162E]">
                        E
                      </span>
                      <span>{hud.activePrompt.label}</span>
                    </button>
                  )}
                </>
              )}
            </div>

            {/* Bottom-Right: Mobile 2x2 Hero Thumb Pad + Walk / Bicycle / Skateboard Switcher + Jump / Boost */}
            {hud.activeVehicle === 'none' && (
              <div className="pointer-events-auto shrink-0 flex flex-col items-end gap-2">
                {/* Mobile Vertical (<640px) Ergonomic Right-Thumb 2x2 Superhero Action Pad */}
                {activeHeroSpec && (
                  <div
                    data-testid="mobile-hero-thumb-pad"
                    className="sm:hidden grid grid-cols-2 gap-1.5 w-[176px]"
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="mobile-hero-dodge-btn"
                      onClick={handleUtilityClick(onHeroDodge)}
                      className={`min-h-[48px] px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer select-none ${
                        hud.hero.dodgeTimer > 0
                          ? 'bg-emerald-400 border-emerald-200 text-slate-950'
                          : 'bg-[#132920]/94 border-emerald-400/50 text-emerald-100'
                      }`}
                    >
                      <Shield className="w-3.5 h-3.5 shrink-0" />
                      <span>Dodge</span>
                    </button>

                    {activeHeroSpec.mobility.canWebSwing ? (
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="mobile-hero-dive-btn"
                        onClick={handleUtilityClick(onToggleSpiderDive)}
                        className={`min-h-[48px] px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 cursor-pointer select-none ${
                          hud.hero.isDiving
                            ? 'bg-amber-400 border-amber-200 text-slate-950'
                            : 'bg-[#2B2012]/94 border-amber-400/50 text-amber-100'
                        }`}
                      >
                        <ArrowDown className="w-3.5 h-3.5 shrink-0" />
                        <span>{hud.hero.isDiving ? 'Diving' : 'Dive'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="mobile-hero-secondary-btn"
                        onClick={handleUtilityClick(onHeroSecondaryPower)}
                        className={`min-h-[48px] px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center cursor-pointer select-none ${
                          hud.hero.energyShieldActive || hud.hero.detectiveVisionActive
                            ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                            : 'bg-[#122536]/94 border-cyan-400/50 text-cyan-100'
                        }`}
                      >
                        <span className="truncate">{activeHeroSpec.secondaryPower.label}</span>
                      </button>
                    )}

                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="mobile-hero-primary-btn"
                      onClick={handleUtilityClick(onHeroPrimaryPower)}
                      className="min-h-[50px] px-2 rounded-lg bg-rose-600 active:bg-rose-500 border border-rose-300/60 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg cursor-pointer select-none"
                    >
                      <Zap className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        {activeHeroPower?.shortLabel === 'Swing'
                          ? 'Web Shot'
                          : activeHeroPower?.shortLabel ?? activeHeroSpec.primaryPower.label}
                      </span>
                    </button>

                    <button
                      type="button"
                      tabIndex={-1}
                      data-testid="mobile-hero-mobility-btn"
                      onClick={handleUtilityClick(onHeroFlightOrSpecial)}
                      className={`min-h-[50px] px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1 shadow-lg cursor-pointer select-none ${
                        hud.hero.isFlying || hud.hero.isGliding || hud.hero.isWebSwinging
                          ? 'bg-cyan-400 border-cyan-200 text-slate-950'
                          : 'bg-[#112A42]/94 border-sky-400/60 text-sky-100'
                      }`}
                    >
                      <Wind className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {activeHeroSpec.mobility.canFly
                          ? hud.hero.isFlying
                            ? 'Land'
                            : 'Fly'
                          : activeHeroSpec.mobility.canWebSwing
                          ? 'Web Swing'
                          : 'Glide'}
                      </span>
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1.5">
                  {hud.transportMode === 'bicycle' && (
                    <>
                      <button
                        type="button"
                        tabIndex={-1}
                        data-testid="bicycle-wheelie-btn"
                        aria-label="Pop Bicycle Wheelie (Q)"
                        title="Hold for Bicycle Wheelie (Q / F)"
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          onBicycleWheelie(true);
                        }}
                        onPointerUp={() => onBicycleWheelie(false)}
                        onPointerLeave={() => onBicycleWheelie(false)}
                        onPointerCancel={() => onBicycleWheelie(false)}
                        style={{ touchAction: 'none' }}
                        className="min-h-[44px] h-11 px-3 flex items-center gap-1.5 rounded-md bg-amber-500/90 hover:bg-amber-400 active:bg-amber-300 border border-amber-200/70 text-xs font-semibold text-slate-950 transition-colors cursor-pointer select-none"
                      >
                        <ArrowUp className="w-4 h-4" />
                        <span>Wheelie [Q]</span>
                      </button>
                      <button
                        type="button"
                        tabIndex={-1}
                        aria-label="Ring Bicycle Bell (R)"
                        title="Bicycle Bell (R)"
                        onClick={handleUtilityClick(onRingBicycleBell)}
                        className="min-h-[44px] h-11 px-3 flex items-center gap-1.5 rounded-md bg-[#191429]/88 border border-[#F5D6C0]/25 text-xs text-[#FAF5EF] hover:bg-[#271F3F] transition-colors cursor-pointer"
                      >
                        <Bell className="w-4 h-4 text-[#F4BE98]" />
                        <span className="hidden sm:inline">Bell</span>
                      </button>
                    </>
                  )}

                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Jump (Space)"
                    title="Jump (Space)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onJump();
                    }}
                    onClick={(e) => {
                      e.currentTarget.blur();
                    }}
                    style={{ touchAction: 'none' }}
                    className={`min-h-[44px] h-11 px-3.5 flex items-center gap-1.5 rounded-md border text-xs font-medium transition-colors cursor-pointer select-none ${
                      hud.isJumping
                        ? 'bg-[#F4BE98] border-[#FCE4D0] text-[#1D162E]'
                        : 'bg-[#191429]/88 border-[#F5D6C0]/25 text-[#FAF5EF] active:bg-[#F4BE98] active:text-[#1D162E] hover:bg-[#271F3F]'
                    }`}
                  >
                    <ArrowUp className="w-4 h-4" />
                    <span>Jump</span>
                  </button>

                  <button
                    type="button"
                    tabIndex={-1}
                    aria-label="Hold to Sprint"
                    title="Hold to Boost / Run (Shift)"
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      onMobileSprintChange(true);
                    }}
                    onPointerUp={(e) => {
                      e.stopPropagation();
                      onMobileSprintChange(false);
                    }}
                    onPointerLeave={() => onMobileSprintChange(false)}
                    onPointerCancel={() => onMobileSprintChange(false)}
                    style={{ touchAction: 'none' }}
                    className="min-h-[44px] h-11 px-3.5 flex items-center gap-1.5 rounded-md bg-[#191429]/88 border border-[#F5D6C0]/25 text-xs font-medium text-[#FAF5EF] active:bg-[#F4BE98] active:text-[#1D162E] hover:bg-[#271F3F] transition-colors cursor-pointer select-none"
                  >
                    <Zap className="w-4 h-4" />
                    <span>Boost</span>
                  </button>
                </div>

                {!hud.iceland.isGiant && (
                  <div
                    role="group"
                    aria-label="Ride Mode"
                    className={`${
                      activeHeroSpec ? 'hidden sm:flex' : 'flex'
                    } items-center gap-1 p-1 rounded-md bg-[#181327]/88 border border-[#F5D6C0]/24`}
                  >
                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Walk on Foot (1)"
                      aria-pressed={hud.transportMode === 'walk'}
                      title="Walk (1)"
                      onClick={handleUtilityClick(() => onSelectTransport('walk'))}
                      className={`min-h-[44px] h-11 px-3 flex items-center gap-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                        hud.transportMode === 'walk'
                          ? 'bg-[#F4BE98] text-[#1D162E]'
                          : 'text-[#EAE0D8] hover:bg-[#271F3F]'
                      }`}
                    >
                      <Footprints className="w-4 h-4" />
                      <span className="hidden sm:inline">Walk</span>
                    </button>

                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Ride Bicycle (2)"
                      aria-pressed={hud.transportMode === 'bicycle'}
                      title="Bicycle (2 / B)"
                      onClick={handleUtilityClick(() => onSelectTransport('bicycle'))}
                      className={`min-h-[44px] h-11 px-3 flex items-center gap-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                        hud.transportMode === 'bicycle'
                          ? 'bg-[#F4BE98] text-[#1D162E]'
                          : 'text-[#EAE0D8] hover:bg-[#271F3F]'
                      }`}
                    >
                      <Bike className="w-4 h-4" />
                      <span className="hidden sm:inline">Bicycle</span>
                    </button>

                    <button
                      type="button"
                      tabIndex={-1}
                      aria-label="Ride Skateboard (3)"
                      aria-pressed={hud.transportMode === 'skateboard'}
                      title="Skateboard (3 / K)"
                      onClick={handleUtilityClick(() => onSelectTransport('skateboard'))}
                      className={`min-h-[44px] h-11 px-3 flex items-center gap-1.5 rounded text-xs font-medium transition-colors cursor-pointer ${
                        hud.transportMode === 'skateboard'
                          ? 'bg-[#F4BE98] text-[#1D162E]'
                          : 'text-[#EAE0D8] hover:bg-[#271F3F]'
                      }`}
                    >
                      <SkateboardIcon className="w-4 h-4" />
                      <span className="hidden sm:inline">Skate</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
