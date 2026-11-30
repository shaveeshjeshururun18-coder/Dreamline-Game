import test from 'node:test';
import assert from 'node:assert/strict';

import {
  createInitialDinoSanctuaryState,
  recalculateUniformWildlifeSpawns,
  rebalanceSanctuaryWildlifeSpacing,
  isSanctuaryLandPointClear,
} from './dinoSanctuaryCatalog';
import {
  DINOSAUR_ISLAND_CENTER,
  DINOSAUR_WEST_FRONT_AXIS_ANGLE,
  DINOSAUR_WEST_RIVER_BRIDGE_LXS,
  isOnDinosaurIsland,
  isOnDinosaurWestFrontBridge,
  dinosaurWestFrontBridgeHeightAt,
  isOnDinosaurWestRiverBridge,
  getDinosaurWestRiverBridgeDeckY,
  isInDinosaurWestRiver,
  ssjWestRiverLocalZ,
} from './dinosaurIsland';
import {
  DINO_PADDOCK_ENCLOSURES,
  DINO_TOUR_STOPS,
  sampleDinoIslandTourLoop,
  computeDinoTourLoopLengthM,
  createInitialDinoIslandTourState,
  boardDinoTourVehicle,
  exitDinoTourVehicle,
  toggleDinoTourGuideNarration,
  stepDinoIslandTourState,
  extractDinoIslandTourHud,
} from './dinoIslandTour';
import {
  createInitialAetheriaV01State,
  stepAetheriaV01,
  toggleAetheriaFlightModeState,
  setAetheriaTopSpeedState,
  adjustAetheriaTopSpeedState,
  toggleAetheriaUnlimitedSpeedState,
} from './aetheriaV01';
import { isWaterAt, walkableHeightAt, WATER_LEVEL } from './terrain';
import { resolveGraphicsProfile } from './graphicsQuality';
import { DEFAULT_SETTINGS } from './storage';

test('recalculateUniformWildlifeSpawns distributes land wildlife evenly without tight clustering', () => {
  const initial = createInitialDinoSanctuaryState();
  // Artificially clump all land creatures together in one tight spot
  const clumped = initial.creatures.map((c, i) =>
    c.domain === 'land'
      ? {
          ...c,
          x: DINOSAUR_ISLAND_CENTER.x - 40 + (i % 5) * 1.2,
          z: DINOSAUR_ISLAND_CENTER.z + 30 + Math.floor(i / 5) * 1.2,
        }
      : c
  );

  const spread = recalculateUniformWildlifeSpawns(clumped, {
    minDistanceM: 18,
    iterations: 16,
  });

  const landCreatures = spread.filter((c) => c.domain === 'land');
  assert.ok(landCreatures.length >= 20, 'should have substantial land wildlife population');

  // Compute nearest-neighbor spacing across land creatures
  let minPairDist = Infinity;
  let sumNearestDist = 0;
  let quadrantsVisited = new Set<string>();
  for (let i = 0; i < landCreatures.length; i++) {
    const a = landCreatures[i];
    const lx = a.x - DINOSAUR_ISLAND_CENTER.x;
    const lz = a.z - DINOSAUR_ISLAND_CENTER.z;
    assert.ok(
      isSanctuaryLandPointClear(lx, lz),
      `land creature ${a.id} at (${lx.toFixed(1)}, ${lz.toFixed(1)}) should be in a clear land zone`
    );
    quadrantsVisited.add(`${lx >= 0 ? 'E' : 'W'}${lz >= 0 ? 'S' : 'N'}`);

    let nearest = Infinity;
    for (let j = 0; j < landCreatures.length; j++) {
      if (i === j) continue;
      const d = Math.hypot(a.x - landCreatures[j].x, a.z - landCreatures[j].z);
      if (d < nearest) nearest = d;
    }
    if (nearest < minPairDist) minPairDist = nearest;
    sumNearestDist += nearest;
  }

  const avgNearest = sumNearestDist / landCreatures.length;
  assert.equal(quadrantsVisited.size, 4, 'wildlife should span all 4 quadrants of Dinosaur Island');
  assert.ok(avgNearest >= 14, `average nearest-neighbor spacing (${avgNearest.toFixed(1)}m) should be >= 14m`);
  assert.ok(minPairDist >= 6.5, `minimum pair spacing (${minPairDist.toFixed(1)}m) should avoid clumping`);

  // Also test state-level helper
  const rebalanced = rebalanceSanctuaryWildlifeSpacing(initial);
  assert.equal(rebalanced.creatures.length, initial.creatures.length);
});

test('West Front Grand Waterfront Approach Bridge and Western Tributary River with 3 bridges stay dry and walkable', () => {
  // Sample points along the West Front Grand Approach Bridge (along 176..280m radially from island center)
  for (const along of [180, 212, 245, 275]) {
    const wx = DINOSAUR_ISLAND_CENTER.x + Math.cos(DINOSAUR_WEST_FRONT_AXIS_ANGLE) * along;
    const wz = DINOSAUR_ISLAND_CENTER.z + Math.sin(DINOSAUR_WEST_FRONT_AXIS_ANGLE) * along;

    assert.equal(
      isOnDinosaurWestFrontBridge(wx, wz),
      true,
      `point at along=${along}m should be on West Front Bridge`
    );
    assert.equal(
      isOnDinosaurIsland(wx, wz),
      true,
      `West Front Bridge at along=${along}m should count as part of Dinosaur Island`
    );
    const deckY = dinosaurWestFrontBridgeHeightAt(wx, wz);
    assert.ok(deckY !== null && deckY >= 1.85, `West Front Bridge deckY (${deckY}) should be well above ocean`);
    assert.equal(
      isWaterAt(wx, wz),
      false,
      `West Front Bridge at along=${along}m must not report ocean water`
    );
    assert.ok(
      walkableHeightAt(wx, wz) >= 1.85,
      `walkableHeightAt on West Front Bridge should stay dry (>= 1.85m)`
    );
  }

  // Verify the 3 Western Scenic Tributary River bridges are dry & elevated while river channel between them is water
  assert.equal(DINOSAUR_WEST_RIVER_BRIDGE_LXS.length, 3);
  for (const bridgeLx of DINOSAUR_WEST_RIVER_BRIDGE_LXS) {
    const wx = DINOSAUR_ISLAND_CENTER.x + bridgeLx;
    const wz = DINOSAUR_ISLAND_CENTER.z + ssjWestRiverLocalZ(bridgeLx);
    assert.equal(isOnDinosaurWestRiverBridge(wx, wz), true);
    const deckY = getDinosaurWestRiverBridgeDeckY(wx, wz);
    assert.ok(deckY !== null && deckY >= 2.0, `West River bridge at lx=${bridgeLx} should arch above river`);
    assert.equal(isWaterAt(wx, wz), false, `West River bridge deck at lx=${bridgeLx} must be dry`);
  }

  // Mid-channel between bridge 1 (-142) and bridge 2 (-88) should be river water
  const riverLx = -115;
  const riverWx = DINOSAUR_ISLAND_CENTER.x + riverLx;
  const riverWz = DINOSAUR_ISLAND_CENTER.z + ssjWestRiverLocalZ(riverLx);
  assert.equal(isInDinosaurWestRiver(riverWx, riverWz), true);
  assert.equal(isWaterAt(riverWx, riverWz), true);
});

test('Dinosaur Island Guided Tourism Loop has 5 paddock enclosures, 10 stops, and 3 live tour vehicles', () => {
  assert.equal(DINO_PADDOCK_ENCLOSURES.length, 5);
  assert.equal(DINO_TOUR_STOPS.length, 10);

  // Verify enclosures cover distinct quadrants across the island
  const quads = new Set(
    DINO_PADDOCK_ENCLOSURES.map((e) => `${e.localX >= 0 ? 'E' : 'W'}${e.localZ >= 0 ? 'S' : 'N'}`)
  );
  assert.equal(quads.size, 4, 'paddock enclosures should span all 4 quadrants');

  const loopLen = computeDinoTourLoopLengthM();
  assert.ok(loopLen >= 750 && loopLen <= 1800, `tour loop length (${loopLen.toFixed(0)}m) should be a grand island circuit`);

  const sample0 = sampleDinoIslandTourLoop(0);
  assert.ok(Number.isFinite(sample0.x) && Number.isFinite(sample0.z) && Number.isFinite(sample0.heading));

  let state = createInitialDinoIslandTourState();
  assert.equal(state.ridingVehicleId, null);
  assert.equal(state.vehicles.tour_train.coachPos.length, 2, 'tour train should pull 2 articulated coaches');

  const trainStartT = state.vehicles.tour_train.loopT;
  const busStartT = state.vehicles.tour_bus.loopT;
  const carStartT = state.vehicles.tour_car.loopT;

  // Board the Tour Train and advance 15 seconds
  state = boardDinoTourVehicle(state, 'tour_train');
  assert.equal(state.ridingVehicleId, 'tour_train');
  for (let i = 0; i < 150; i++) {
    state = stepDinoIslandTourState(state, 0.1);
  }

  assert.notEqual(state.vehicles.tour_train.loopT, trainStartT, 'tour train should advance along loop');
  assert.notEqual(state.vehicles.tour_bus.loopT, busStartT, 'tour bus should advance along loop');
  assert.notEqual(state.vehicles.tour_car.loopT, carStartT, 'tour car should advance along loop');

  const hud = extractDinoIslandTourHud(state);
  assert.equal(hud.totalStops, 10);
  assert.equal(hud.ridingVehicleId, 'tour_train');
  assert.ok(hud.activeGuideText.length > 12, 'live tourism guide narration should be populated');
  assert.equal(hud.vehicles.length, 3);

  state = toggleDinoTourGuideNarration(state);
  assert.equal(state.guideNarrationEnabled, false);

  state = exitDinoTourVehicle(state);
  assert.equal(state.ridingVehicleId, null);
});

test('AETHERIA V-01 operates smoothly as Ground Hypercar, Amphibious Water Transport, and VTOL Aircraft', () => {
  // 1. Ground Hypercar on land
  const car = createInitialAetheriaV01State();
  assert.equal(car.onWater, false);
  assert.equal(car.mode, 'ground');

  for (let i = 0; i < 30; i++) {
    stepAetheriaV01(
      car,
      { forward: 1, turn: 0, ascend: false, descend: false, boost: false, brake: false },
      0.05,
      true
    );
  }
  assert.equal(car.mode, 'ground');
  assert.ok(car.speedKmh > 15, 'AETHERIA V-01 should accelerate smoothly on land');

  // 2. Amphibious Hydro-Skim Water Transport over open ocean
  const boatMode = {
    ...createInitialAetheriaV01State(),
    x: 210,
    z: 118, // open deep ocean water
    heading: 0,
    speed: 0,
    mode: 'ground' as const,
  };
  assert.equal(isWaterAt(boatMode.x, boatMode.z), true, 'test point (210, 118) must be open ocean');

  const startWaterX = boatMode.x;
  const startWaterZ = boatMode.z;
  for (let i = 0; i < 18; i++) {
    stepAetheriaV01(
      boatMode,
      { forward: 1, turn: 0.2, ascend: false, descend: false, boost: true, brake: false },
      0.05,
      true
    );
  }
  assert.equal(boatMode.onWater, true, 'AETHERIA V-01 should detect water and enter Hydro-Skim mode');
  assert.ok(boatMode.y >= WATER_LEVEL + 0.05, `AETHERIA V-01 should float buoyantly above water level (${boatMode.y})`);
  assert.ok(boatMode.speedKmh > 40, `AETHERIA V-01 should skim rapidly across water (${boatMode.speedKmh} km/h)`);
  assert.ok(boatMode.waterWakeIntensity > 0.2, 'Hydro-Skim wake intensity should rise with speed on water');
  assert.ok(
    Math.hypot(boatMode.x - startWaterX, boatMode.z - startWaterZ) > 12,
    'AETHERIA V-01 should travel across water freely'
  );

  // 3. VTOL Flight from water smoothly clears onWater flag
  const toggleRes = toggleAetheriaFlightModeState(boatMode);
  assert.equal(toggleRes.changed, true);
  for (let i = 0; i < 60; i++) {
    stepAetheriaV01(
      boatMode,
      { forward: 1, turn: 0, ascend: true, descend: false, boost: false, brake: false },
      0.05,
      true
    );
  }
  assert.equal(boatMode.mode, 'flight');
  assert.equal(boatMode.onWater, false, 'VTOL flight above water must disengage water hydro-skim');
  assert.ok(boatMode.altitudeM > 4, 'VTOL flight should gain clear altitude above water');
});

test('Graphics quality defaults to High and provides crisp DPR, soft shadows, and anisotropy', () => {
  assert.equal(DEFAULT_SETTINGS.graphicsQuality, 'high');

  const highGpu = resolveGraphicsProfile({
    quality: 'high',
    isSoftwareGl: false,
    devicePixelRatio: 2,
    resolutionScale: 1,
    dynamicDprScale: 1,
  });
  assert.ok(highGpu.pixelRatio >= 1.6, 'High quality should render at crisp DPR on GPU');
  assert.equal(highGpu.shadowsEnabled, true);
  assert.equal(highGpu.softShadows, true);
  assert.ok(highGpu.shadowMapSize >= 2048);
  assert.ok(highGpu.maxAnisotropy >= 12);
  assert.ok(highGpu.toneMappingExposureBase <= 0.84 && highGpu.toneMappingExposureBase >= 0.82);

  const ultraGpu = resolveGraphicsProfile({
    quality: 'ultra',
    isSoftwareGl: false,
    devicePixelRatio: 2,
    resolutionScale: 1,
    dynamicDprScale: 1,
  });
  assert.ok(ultraGpu.pixelRatio >= 1.9);
  assert.equal(ultraGpu.shadowUpdateInterval, 1);

  const softwareSafe = resolveGraphicsProfile({
    quality: 'high',
    isSoftwareGl: true,
    devicePixelRatio: 2,
    resolutionScale: 1,
    dynamicDprScale: 1,
  });
  assert.equal(softwareSafe.shadowsEnabled, false, 'Software WebGL fallback must remain fast');
  assert.ok(softwareSafe.pixelRatio <= 1.0);
});

test('AETHERIA V-01 supports player-settable custom top speed and Unlimited Speed mode with no cap', () => {
  const car = createInitialAetheriaV01State();
  assert.equal(car.unlimitedSpeed, false);
  assert.equal(car.topSpeedKmh, 320);

  // Player sets custom top speed to 1,500 km/h
  const setRes = setAetheriaTopSpeedState(car, 1500);
  assert.equal(setRes.topSpeedKmh, 1500);
  assert.equal(car.topSpeedKmh, 1500);
  assert.equal(car.unlimitedSpeed, false);

  // Increase top speed by +500 -> 2,000 km/h
  adjustAetheriaTopSpeedState(car, 500);
  assert.equal(car.topSpeedKmh, 2000);

  // Accelerate on ground — reaches well over 1,000 km/h up to custom top speed
  for (let i = 0; i < 60; i++) {
    stepAetheriaV01(
      car,
      { forward: 1, turn: 0, ascend: false, descend: false, boost: false, brake: false },
      0.05,
      true
    );
  }
  assert.ok(car.speedKmh >= 1200 && car.speedKmh <= 2005, `Expected speed between 1200 and 2000 km/h, got ${car.speedKmh}`);

  // Engage Unlimited Speed — removes the top-speed limiter so speed keeps climbing past 3,000+ km/h
  const unlimRes = toggleAetheriaUnlimitedSpeedState(car, true);
  assert.equal(unlimRes.unlimitedSpeed, true);
  assert.equal(car.unlimitedSpeed, true);

  for (let i = 0; i < 80; i++) {
    stepAetheriaV01(
      car,
      { forward: 1, turn: 0, ascend: false, descend: false, boost: true, brake: false },
      0.05,
      true
    );
  }
  assert.ok(car.speedKmh > 3500, `Unlimited mode should accelerate past 3,500 km/h without cap, got ${car.speedKmh}`);

  // Also verify Unlimited Speed works in VTOL Flight mode
  toggleAetheriaFlightModeState(car);
  for (let i = 0; i < 40; i++) {
    stepAetheriaV01(
      car,
      { forward: 1, turn: 0, ascend: true, descend: false, boost: true, brake: false },
      0.05,
      true
    );
  }
  assert.equal(car.mode, 'flight');
  const speedAfterFlightStart = car.speedKmh;
  for (let i = 0; i < 60; i++) {
    stepAetheriaV01(
      car,
      { forward: 1, turn: 0, ascend: false, descend: false, boost: true, brake: false },
      0.05,
      true
    );
  }
  assert.ok(
    car.speedKmh > speedAfterFlightStart + 1000,
    `Unlimited VTOL flight speed should keep accelerating endlessly (from ${speedAfterFlightStart} to ${car.speedKmh})`
  );
});
