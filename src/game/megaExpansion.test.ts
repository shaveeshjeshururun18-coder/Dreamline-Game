import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialAetheriaV01State,
  stepAetheriaV01,
  toggleAetheriaSubmarineModeState,
  toggleAetheriaUnlimitedSpeedState,
} from './aetheriaV01';
import {
  ADVENTURE_BRIDGE_BUS_LANE_Z,
  ADVENTURE_BRIDGE_MID_X,
  ADVENTURE_BRIDGE_Z,
  isOnElevatedAdventureBridge,
  sampleAdventureBridgeDeckY,
} from './adventureSkyBridge';
import {
  isWaterAt,
  resolvePlayerCollision,
  walkableHeightAt,
  WATER_LEVEL,
  WILDLIFE_FOREST_SANCTUARY_CENTER,
} from './terrain';
import { createInitialDirtBikeState, stepDirtBike } from './dirtBike';
import { createInitialCamperState, stepCamperState } from './camper';
import { createInitialBatmobileState, stepBatmobileState } from './batmobile';
import { createInitialSafariJeepState, stepSafariJeep } from './expeditionVehicles';
import {
  buildSeasonalMigrationSummary,
  classifyDinosaurMigrationGroup,
  resolveDinoSeasonalHabitatTarget,
  resolveWildlifeSeasonalZone,
} from './seasonalMigration';
import {
  createInitialDinoSanctuaryState,
  extractDinoSanctuaryHud,
  isDinosaurIslandAllowedSpecies,
  spawnSanctuaryCreature,
  stepDinoSanctuaryState,
} from './dinoSanctuaryCatalog';
import {
  createWildlifeIslandActors,
  createInitialWildlifeIslandHudState,
  isOnWildlifeIsland,
  stepWildlifeIslandActors,
  WILDLIFE_ISLAND_SPECIES,
  type WildlifeIslandSpeciesId,
} from './wildlifeIsland';
import { isOnDinosaurIsland } from './dinosaurIsland';
import {
  DINO_WILDLIFE_BRIDGE,
  DINO_WILDLIFE_BRIDGE_MIDPOINT,
  dinoWildlifeBridgeHeightAt,
  isOnDinoWildlifeBridge,
} from './dinoWildlifeBridge';
import {
  createInitialDinoIslandTourState,
  DINO_PADDOCK_ENCLOSURES,
  DINO_TOUR_STOPS,
  extractDinoIslandTourHud,
  startRidingExploringDinoIsland,
  stepDinoIslandTourState,
} from './dinoIslandTour';
import {
  DEFAULT_CANAL_CONFIG,
  runCanalIntegrityAudit,
  SAKURA_CANAL_BUS_STOP_APPROX,
  SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX,
} from './japaneseCanalDistrict';
import { STATIONS } from './railway';
import { BUS_STOPS } from './vehicles';

// 1. AETHERIA V-01 SUBMARINE DIVE MODE
test('AETHERIA V-01 toggles into Submarine Dive Mode over water, dives underwater, and surfaces cleanly', () => {
  const s = createInitialAetheriaV01State();
  // Place over deep open ocean (-19.6m seabed) between mainland and Dinosaur Island
  s.x = 185;
  s.z = 115;
  s.heading = Math.PI; // cruise straight south along deep -19m.. -13m ocean trench
  s.y = WATER_LEVEL + 0.1;
  s.onWater = true;

  const enterRes = toggleAetheriaSubmarineModeState(s);
  assert.equal(enterRes.changed, true);
  assert.equal(s.mode, 'submarine');
  assert.equal(s.submerged, true);
  assert.ok(s.depthM >= 1.5, 'should immediately submerge below ocean surface');

  // Dive deeper with descend + forward thrust
  for (let i = 0; i < 40; i++) {
    stepAetheriaV01(
      s,
      { forward: 1, turn: 0, ascend: false, descend: true, boost: false, brake: false },
      0.05,
      true
    );
  }
  assert.equal(s.mode, 'submarine');
  assert.ok(s.depthM > 4, `expected deep dive > 4m, got ${s.depthM}`);
  assert.ok(s.speedKmh > 20, 'should cruise smoothly underwater');

  // Unlimited speed also unlocks high-speed underwater cruising
  toggleAetheriaUnlimitedSpeedState(s);
  assert.equal(s.unlimitedSpeed, true);

  // Toggle back to surface hydro-skim mode
  const exitRes = toggleAetheriaSubmarineModeState(s);
  assert.equal(exitRes.changed, true);
  assert.equal(s.mode, 'ground');
  assert.equal(s.submerged, false);
  assert.equal(s.depthM, 0);
});

// 2. ADVENTUROUS SKY BRIDGE — ALL BIKES & CARS TRAVERSE FREELY OVER WATER
test('Grand Sky Adventure Bridge allows player/bicycle, dirt bike, camper, batmobile, and safari jeep over ocean span', () => {
  const peakY = sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_MID_X);
  assert.ok(peakY > 30, 'Sky bridge summit should tower above ocean');
  assert.equal(
    isOnElevatedAdventureBridge(ADVENTURE_BRIDGE_MID_X, ADVENTURE_BRIDGE_BUS_LANE_Z, peakY),
    true
  );

  // Player / bicycle collision resolution across mid-span ocean water
  const res = resolvePlayerCollision(
    ADVENTURE_BRIDGE_MID_X + 0.5,
    ADVENTURE_BRIDGE_Z,
    ADVENTURE_BRIDGE_MID_X - 1.5,
    ADVENTURE_BRIDGE_Z,
    0.45,
    [],
    peakY
  );
  assert.ok(res.x > ADVENTURE_BRIDGE_MID_X, 'Player/bicycle must cross bridge summit over water without blocking');

  // 49cc Dirt Bike climbing & cruising across bridge span
  const bike = createInitialDirtBikeState();
  bike.x = ADVENTURE_BRIDGE_MID_X - 20;
  bike.z = ADVENTURE_BRIDGE_BUS_LANE_Z;
  bike.y = sampleAdventureBridgeDeckY(bike.x);
  bike.heading = Math.PI * 0.5; // +X along bridge
  bike.kickstandDown = false;
  for (let i = 0; i < 30; i++) {
    stepDirtBike(
      bike,
      { forward: 1, turn: 0, ascend: false, descend: false, boost: false, brake: false, rev: false, wheelie: false },
      0.05,
      'clear',
      true,
      i * 0.05
    );
  }
  assert.ok(bike.x > ADVENTURE_BRIDGE_MID_X - 10, 'Dirt bike must advance across elevated sky bridge');

  // Camper Van cruising across bridge span
  let camper = createInitialCamperState();
  camper.x = ADVENTURE_BRIDGE_MID_X - 25;
  camper.z = ADVENTURE_BRIDGE_BUS_LANE_Z;
  camper.heading = Math.PI * 0.5;
  for (let i = 0; i < 45; i++) {
    camper = stepCamperState(camper, 1, 0, false, [], 0.05);
  }
  assert.ok(camper.x > ADVENTURE_BRIDGE_MID_X - 15, 'Camper van must advance across elevated sky bridge');

  // Batmobile cruising across bridge span
  let bat = createInitialBatmobileState();
  bat.x = ADVENTURE_BRIDGE_MID_X - 25;
  bat.z = ADVENTURE_BRIDGE_BUS_LANE_Z;
  bat.y = sampleAdventureBridgeDeckY(bat.x);
  bat.heading = Math.PI * 0.5;
  bat.inVault = false;
  for (let i = 0; i < 35; i++) {
    bat = stepBatmobileState(bat, 1, 0, false, false, 0.05).state;
  }
  assert.ok(bat.x > ADVENTURE_BRIDGE_MID_X - 10, 'Batmobile must advance across elevated sky bridge');

  // Safari Jeep cruising across bridge span
  const jeep = createInitialSafariJeepState();
  jeep.x = ADVENTURE_BRIDGE_MID_X - 25;
  jeep.z = ADVENTURE_BRIDGE_BUS_LANE_Z;
  jeep.y = sampleAdventureBridgeDeckY(jeep.x);
  jeep.heading = Math.PI * 0.5;
  for (let i = 0; i < 30; i++) {
    stepSafariJeep(jeep, { forward: 1, turn: 0, ascend: false, descend: false, boost: false, brake: false }, 0.05, 'clear', true);
  }
  assert.ok(jeep.x > ADVENTURE_BRIDGE_MID_X - 15, 'Safari Jeep must advance across elevated sky bridge');
});

// 3. STRICT SPECIES SEPARATION + DIRECT DINO-TO-WILDLIFE CONNECTING BRIDGE
test('Strict species separation: Dinosaur Island has ONLY dinosaurs, Vana Wildlife Island has ONLY normal wildlife, linked by dry bridge', () => {
  const dinoState = createInitialDinoSanctuaryState();
  assert.ok(dinoState.creatures.length >= 40, 'Dinosaur Island should be rich with living dinosaurs');
  for (const c of dinoState.creatures) {
    assert.equal(
      isDinosaurIslandAllowedSpecies(c.speciesId),
      true,
      `Non-dinosaur species "${c.speciesId}" found on Dinosaur Island!`
    );
    assert.notEqual(c.category, 'wildlife', 'Zero modern wildlife may exist on Dinosaur Island');
  }
  const hud = extractDinoSanctuaryHud(dinoState, 560, 195, 'summer', 'clear');
  assert.equal(hud.wildlifeCount, 0, 'Dinosaur Island HUD wildlifeCount must be 0');
  assert.ok(hud.migration && hud.migration.active, 'Dinosaur Island HUD must include seasonal migration summary');

  // Spawning a modern wildlife species on Dinosaur Island must be rejected by strict filter
  const attempt = spawnSanctuaryCreature(dinoState, 'lion', 560, 195);
  assert.equal(attempt.creatures.length, dinoState.creatures.length, 'Modern lion must not spawn on Dinosaur Island');

  // Terrain's wildlife forest sanctuary must now live on Vana Wildlife Island, NOT Dinosaur Island
  assert.equal(isOnWildlifeIsland(WILDLIFE_FOREST_SANCTUARY_CENTER.x, WILDLIFE_FOREST_SANCTUARY_CENTER.z), true);
  assert.equal(isOnDinosaurIsland(WILDLIFE_FOREST_SANCTUARY_CENTER.x, WILDLIFE_FOREST_SANCTUARY_CENTER.z), false);

  // Vana Wildlife Sanctuary Island must have strictly normal wildlife (zero dinosaurs)
  for (const sp of WILDLIFE_ISLAND_SPECIES) {
    assert.equal(isDinosaurIslandAllowedSpecies(sp.id), false, `Dinosaur "${sp.id}" found on Vana Wildlife Island!`);
  }

  // Direct Suspension Causeway Bridge connects Dinosaur Island NE shore to Vana Wildlife Island SW shore
  assert.ok(DINO_WILDLIFE_BRIDGE.length > 85 && DINO_WILDLIFE_BRIDGE.length < 130);
  assert.equal(isOnDinoWildlifeBridge(DINO_WILDLIFE_BRIDGE_MIDPOINT.x, DINO_WILDLIFE_BRIDGE_MIDPOINT.z), true);
  assert.equal(isWaterAt(DINO_WILDLIFE_BRIDGE_MIDPOINT.x, DINO_WILDLIFE_BRIDGE_MIDPOINT.z), false, 'Bridge deck must be dry');
  const deckY = dinoWildlifeBridgeHeightAt(DINO_WILDLIFE_BRIDGE_MIDPOINT.x, DINO_WILDLIFE_BRIDGE_MIDPOINT.z);
  assert.ok(deckY !== null && deckY > 4.5, 'Bridge crown should arch gracefully over turquoise strait');
  assert.ok(walkableHeightAt(DINO_WILDLIFE_BRIDGE_MIDPOINT.x, DINO_WILDLIFE_BRIDGE_MIDPOINT.z) >= 4.5);
});

// 4. SEASONAL WILDLIFE & DINOSAUR MIGRATIONS ACROSS HABITATS/CAGES
test('Seasonal wildlife migrations dynamically shift dinosaur paddocks and wildlife zones across seasons and storms', () => {
  const sauropodSpring = resolveDinoSeasonalHabitatTarget(
    classifyDinosaurMigrationGroup('brachio', 'herbivore'),
    'spring',
    'clear'
  );
  const sauropodSummer = resolveDinoSeasonalHabitatTarget(
    classifyDinosaurMigrationGroup('brachio', 'herbivore'),
    'summer',
    'clear'
  );
  const sauropodAutumn = resolveDinoSeasonalHabitatTarget(
    classifyDinosaurMigrationGroup('brachio', 'herbivore'),
    'autumn',
    'clear'
  );
  assert.notEqual(sauropodSpring.zoneId, sauropodSummer.zoneId, 'Sauropods migrate between spring & summer habitats');
  assert.notEqual(sauropodSummer.zoneId, sauropodAutumn.zoneId, 'Sauropods migrate between summer & autumn habitats');

  // Wildlife herds shift to dense Jungle Canopy shelter during rain storms
  const elephantSummerClear = resolveWildlifeSeasonalZone('savanna_elephant', 'summer', 'clear');
  const elephantSummerStorm = resolveWildlifeSeasonalZone('savanna_elephant', 'summer', 'thunderstorm');
  assert.equal(elephantSummerClear.zoneId, 'emerald_lagoon');
  assert.equal(elephantSummerStorm.zoneId, 'jungle_canopy');

  // Verify live stepping on both islands produces migration HUD telemetry and realistic movement
  let dinoState = createInitialDinoSanctuaryState();
  for (let i = 0; i < 15; i++) {
    dinoState = stepDinoSanctuaryState(dinoState, 0.1, i * 0.1, 560, 195, true, 'winter', 'snow');
  }
  const dinoSummary = buildSeasonalMigrationSummary('winter', 'snow', 'dinosaur_island');
  assert.match(dinoSummary.headline, /Winter Dinosaur Migration/);

  const wlActors = createWildlifeIslandActors();
  const discovered = new Set<WildlifeIslandSpeciesId>();
  const wlRes = stepWildlifeIslandActors(
    wlActors,
    discovered,
    725,
    -155,
    0.1,
    1.0,
    createInitialWildlifeIslandHudState(),
    'autumn',
    'rain'
  );
  assert.ok(wlRes.hud.migration && wlRes.hud.migration.season === 'autumn');
  assert.equal(wlRes.hud.migration.weather, 'rain');
});

// 5. RIDING AND EXPLORING THE DINOSAUR ISLAND SLOW SCENIC TOUR
test('Riding and Exploring the Dinosaur Island activates slow scenic mode across all 10 stops with pure dinosaur cages', () => {
  assert.equal(DINO_TOUR_STOPS.length, 10, 'Dinosaur Island tour must cover all 10 scenic stops');
  const forbiddenWildlife = /(lion|tiger|elephant|giraffe|zebra|bear|wolf|deer|panda|cheetah|hippo|rhino)/i;
  for (const paddock of DINO_PADDOCK_ENCLOSURES) {
    assert.ok(paddock.speciesList.length >= 3, `Paddock "${paddock.name}" should list dinosaur species`);
    for (const spName of paddock.speciesList) {
      assert.equal(
        forbiddenWildlife.test(spName),
        false,
        `Paddock "${paddock.name}" contains modern wildlife "${spName}"`
      );
    }
  }

  let tour = createInitialDinoIslandTourState();
  tour = startRidingExploringDinoIsland(tour);
  assert.equal(tour.ridingVehicleId, 'tour_train');
  assert.equal(tour.slowScenicExplore, true);
  assert.equal(tour.guideNarrationEnabled, true);

  const startT = tour.vehicles.tour_train.loopT;
  for (let i = 0; i < 40; i++) {
    tour = stepDinoIslandTourState(tour, 0.1, tour.vehicles.tour_train.x, tour.vehicles.tour_train.z);
  }
  const hud = extractDinoIslandTourHud(tour);
  assert.equal(hud.slowScenicExplore, true);
  assert.equal(hud.totalStops, 10);
  assert.notEqual(tour.vehicles.tour_train.loopT, startT, 'Scenic train should smoothly advance along island route');
});

// 6. EXPANDED SAKURA HORIKAWA CANAL + WORLD TRAIN & BUS CONNECTIONS
test('Sakura Horikawa Canal is expanded to 220m, passes audit, and connects directly to World Train & Bus routes', () => {
  assert.equal(DEFAULT_CANAL_CONFIG.canalLength, 220);
  assert.equal(DEFAULT_CANAL_CONFIG.archPortalLocalZ, 96);
  const audit = runCanalIntegrityAudit(DEFAULT_CANAL_CONFIG);
  assert.equal(audit.passed, true, `Canal integrity audit failed: ${JSON.stringify(audit.issues)}`);

  // World Train now includes Sakura Horikawa Canal Station (10 stations total)
  assert.equal(STATIONS.length, 10);
  const canalStation = STATIONS.find((s) => s.id === 'sakura_canal_station');
  assert.ok(canalStation, 'World Train STATIONS must include sakura_canal_station');
  assert.ok(
    Math.hypot(
      canalStation.worldX - SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.x,
      canalStation.worldZ - SAKURA_CANAL_WORLD_TRAIN_STATION_APPROX.z
    ) < 12,
    'Sakura Horikawa Canal World Train station should sit right beside the canal east bank'
  );

  // World Bus Route now includes Sakura Horikawa Canal Boulevard (6 stops total)
  assert.equal(BUS_STOPS.length, 6);
  const canalBusStop = BUS_STOPS.find((s) => s.id === 'bus_sakura_canal');
  assert.ok(canalBusStop, 'Organized World Bus route must include Sakura Horikawa Canal Boulevard');
  assert.ok(
    Math.hypot(
      canalBusStop.worldX - SAKURA_CANAL_BUS_STOP_APPROX.x,
      canalBusStop.worldZ - SAKURA_CANAL_BUS_STOP_APPROX.z
    ) < 25
  );
});
