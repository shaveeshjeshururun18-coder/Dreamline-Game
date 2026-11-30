import test from 'node:test';
import assert from 'node:assert/strict';
import {
  LIVING_TRAFFIC_FLEET,
  computeAutoRiderPlanForVehicle,
  createInitialLivingTrafficStates,
  detectVehicleCategoryFromMetadata,
  stepLivingTrafficFleet,
} from './livingVehicleRiders';
import { STARTER_BLUEPRINTS } from './creatorStudio';
import {
  GRAND_PRIX_AI_RACERS,
  GRAND_PRIX_RADIUS,
  GRAND_PRIX_TRACK_HALF_WIDTH,
  createInitialGrandPrixAiRacers,
  createInitialGrandPrixRaceState,
  stepGrandPrixAiRacers,
  stepGrandPrixRace,
} from './grandPrixIsland';
import {
  SAKURA_EXPRESS_TRAIN_SPECS,
  SAKURA_JOINED_TUNNEL,
  createInitialSakuraMultiTrainStates,
  stepSakuraMultiTrains,
} from './sakuraMultiTrains';
import { STATIONS, sampleRailway } from './railway';
import {
  UNDERGROUND_ROAD_PORTALS,
  isInsideUndergroundRoad,
  isVehicleAllowedInUndergroundRoad,
} from './undergroundRoad';
import {
  UNDERGROUND_JUNCTIONS,
  UNDERGROUND_TRAVEL_PRESETS,
  computeSafeUndergroundSpawn,
  getUndergroundPortalDistances,
  isPointInsideOtherUndergroundSegment,
  projectUndergroundToSvg,
} from './undergroundHub';

// 1. UNDERGROUND SYSTEM HUB, SAFE SPAWN & OPEN-JUNCTION CARVING
test('Underground System Hub spawns players safely inside open corridors, carves all 5 junctions, and projects valid SVG map coordinates', () => {
  assert.equal(UNDERGROUND_ROAD_PORTALS.length, 5);
  assert.equal(UNDERGROUND_JUNCTIONS.length, 5);
  assert.ok(UNDERGROUND_TRAVEL_PRESETS.length >= 9);

  // Every travel preset in the Underground Hub must be allowed underground (zero water vessels)
  for (const preset of UNDERGROUND_TRAVEL_PRESETS) {
    assert.equal(
      isVehicleAllowedInUndergroundRoad(preset.vehicleId),
      true,
      `Preset ${preset.id} (${preset.vehicleId}) must be allowed underground`
    );
  }

  // Safe spawn offsets place players INSIDE the open tunnel away from immediate portal auto-eject
  for (const portal of UNDERGROUND_ROAD_PORTALS) {
    const spawn = computeSafeUndergroundSpawn(portal);
    assert.equal(
      isInsideUndergroundRoad(spawn.x, spawn.z, 0.5),
      true,
      `Safe spawn for ${portal.id} must lie inside the tunnel network`
    );
    const distFromExitArch = Math.hypot(
      spawn.x - portal.undergroundX,
      spawn.z - portal.undergroundZ
    );
    assert.ok(
      distFromExitArch >= 9.5,
      `Safe spawn for ${portal.id} should sit >= 9.5m inside tunnel to prevent auto-eject, got ${distFromExitArch}`
    );
  }

  // Open-junction carving detects intersecting segments so ZERO side walls slice across T-junctions/corners,
  // while keeping OPPOSITE T-junction walls 100% solid (never carving a hole into the void)!
  assert.equal(
    isPointInsideOtherUndergroundSegment(18, 50, 'spine_east_west', 1.2),
    true,
    'Central Valley T-junction south wall on spine_east_west must be carved open'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(18, 22, 'spine_east_west', 1.2),
    false,
    'North wall opposite Central Valley T-junction must stay SOLID (zero void holes)'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(-62, 50, 'spine_east_west', 1.2),
    false,
    'South wall opposite Snow Summit T-junction must stay SOLID'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(-62, 22, 'spine_east_west', 1.2),
    true,
    'North wall at Snow Summit T-junction must be carved open'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(-62, 22, 'spine_east_west', 1.2),
    true,
    'Snow Summit T-junction north wall on spine_east_west must be carved open'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(112, 22, 'spine_east_west', 1.2),
    true,
    'Airport T-junction north wall on spine_east_west must be carved open'
  );
  assert.equal(
    isPointInsideOtherUndergroundSegment(-20, 50, 'spine_east_west', 1.2),
    false,
    'Straight mid-corridor wall must remain solid'
  );

  // SVG schematic coordinates remain strictly finite and inside the 400x280 viewport
  const distances = getUndergroundPortalDistances(18, 36);
  assert.equal(distances.length, 5);
  assert.equal(distances[0].portal.id, 'central_valley');
  for (const d of distances) {
    const pt = projectUndergroundToSvg(d.portal.undergroundX, d.portal.undergroundZ);
    assert.ok(pt.sx >= 12 && pt.sx <= 388 && pt.sy >= 12 && pt.sy <= 268);
  }
});

// 2. JOINED & EXPANDED SAKURA TUNNEL + DL-402 CONNECTION + INDIAN, MAGLEV & SHINKANSEN MULTI-TRAINS
test('Joined Expanded Sakura Tunnel connects DL-402 smoothly and runs Indian Express, Maglev, and Japanese Shinkansen with 2+ trains simultaneously', () => {
  // Verify all 3 requested train styles exist
  const styles = new Set(SAKURA_EXPRESS_TRAIN_SPECS.map((s) => s.style));
  assert.equal(styles.has('indian_express'), true, 'Must include Indian Express train style');
  assert.equal(styles.has('maglev_express'), true, 'Must include Maglev high-speed train style');
  assert.equal(styles.has('japanese_shinkansen'), true, 'Must include Japanese Shinkansen style');
  assert.ok(SAKURA_JOINED_TUNNEL.lengthM >= 55, 'Joined Sakura Tunnel should be expanded >= 55m');

  // Step the multi-train fleet and confirm >= 2 trains are simultaneously moving at once
  const states = createInitialSakuraMultiTrainStates();
  let minMovingSeen = Infinity;
  let sawMultipleInTunnel = false;
  let lastSummary = stepSakuraMultiTrains(states, 0.1, 220);
  for (let i = 0; i < 120; i++) {
    lastSummary = stepSakuraMultiTrains(states, 0.1, 220);
    if (lastSummary.movingCount < minMovingSeen) minMovingSeen = lastSummary.movingCount;
    if (lastSummary.inTunnelCount >= 2) sawMultipleInTunnel = true;
  }
  assert.ok(
    minMovingSeen >= 2,
    `Expected at least 2 trains moving simultaneously at all times, saw min=${minMovingSeen}`
  );
  assert.equal(
    sawMultipleInTunnel,
    true,
    'At least 2 express trains should pass through the Joined Sakura Tunnel together'
  );
  assert.ok(lastSummary.fastestKmh >= 45);

  // Verify DL-402 World Train spline actually enters the Joined Expanded Sakura Tunnel (z >= 375, elevated to canal deck)
  assert.equal(STATIONS.length, 10);
  let sawDl402InsideJoinedSakuraTunnel = false;
  for (let i = 0; i < 600; i++) {
    const pt = sampleRailway(i / 600);
    if (pt.z >= 372 && pt.z <= 425 && pt.x >= -96 && pt.x <= -74 && pt.y >= 4.2) {
      sawDl402InsideJoinedSakuraTunnel = true;
      break;
    }
  }
  assert.equal(
    sawDl402InsideJoinedSakuraTunnel,
    true,
    'DL-402 railway spline must connect directly into the Joined Expanded Sakura Tunnel at canal elevation'
  );
});

// 3. EXPANDED VEGA GRAND PRIX + ONGOING 24/7 LIVE RACES
test('Expanded Vega Grand Prix Island runs 8 ongoing AI race cars 24/7 with live leaderboard and spectators', () => {
  assert.equal(GRAND_PRIX_RADIUS, 132);
  assert.ok(GRAND_PRIX_TRACK_HALF_WIDTH >= 9.0);
  assert.equal(GRAND_PRIX_AI_RACERS.length, 8);

  const aiRacers = createInitialGrandPrixAiRacers();
  let ongoing = stepGrandPrixAiRacers(aiRacers, 0.05, 0.05);
  for (let i = 1; i <= 80; i++) {
    ongoing = stepGrandPrixAiRacers(aiRacers, 0.05, i * 0.05);
  }
  assert.equal(ongoing.activeCarCount, 8);
  assert.ok(ongoing.topSpeedKmh > 120);
  assert.ok(ongoing.cheeringCrowdCount >= 100);
  assert.notEqual(ongoing.leaderName, ongoing.runnerUpName);

  const gpState = createInitialGrandPrixRaceState();
  const stepped = stepGrandPrixRace(
    gpState,
    420,
    -101,
    85,
    0.05,
    {
      boostActive: false,
      boostTimer: 0,
      stuntScore: 0,
      comboCount: 0,
      bannerText: null,
    },
    ongoing
  );
  assert.ok(stepped.state.ongoingRace);
  assert.equal(stepped.state.ongoingRace?.activeCarCount, 8);
});

// 4. LIVELY PEOPLE RIDING VEHICLES + AUTO-RIDERS FOR NEWLY ADDED CREATOR VEHICLES
test('Living traffic fleet cruises with riders and Creator Studio auto-seats riders on newly added vehicles', () => {
  assert.equal(LIVING_TRAFFIC_FLEET.length, 16);
  const states = createInitialLivingTrafficStates();
  const startX0 = states[0].x;
  const startZ0 = states[0].z;
  for (let i = 0; i < 40; i++) {
    stepLivingTrafficFleet(states, 0.05, i * 0.05);
  }
  assert.ok(
    Math.hypot(states[0].x - startX0, states[0].z - startZ0) > 1.0,
    'Roving living traffic vehicles must visibly cruise along their routes'
  );

  // Auto-rider detection for newly added vehicles (including Creator starter blueprints & .GLB filenames)
  const roadsterDetect = detectVehicleCategoryFromMetadata('Turbo Convertible Roadster', 'vehicle');
  assert.equal(roadsterDetect.isVehicle, true);
  assert.equal(roadsterDetect.category, 'car');
  const boatDetect = detectVehicleCategoryFromMetadata('Harbour Speedboat', 'vehicle');
  assert.equal(boatDetect.isVehicle, true);
  assert.equal(boatDetect.category, 'boat');
  const glbDetect = detectVehicleCategoryFromMetadata('custom_supercar.glb');
  assert.equal(glbDetect.isVehicle, true);
  assert.equal(glbDetect.category, 'car');
  const pagodaDetect = detectVehicleCategoryFromMetadata('Stone Pagoda Lantern', 'building');
  assert.equal(pagodaDetect.isVehicle, false);

  const roadsterPlan = computeAutoRiderPlanForVehicle(2.2, 1.35, 4.4, 'Turbo Convertible Roadster');
  assert.ok(roadsterPlan.seats.length >= 2, 'Auto-rider plan for roadster must seat at least 2 people');

  // Verify the 3 new starter vehicle blueprints exist in Creator Studio
  const starterIds = new Set(STARTER_BLUEPRINTS.map((b) => b.id));
  assert.equal(starterIds.has('creator_turbo_roadster'), true);
  assert.equal(starterIds.has('creator_safari_buggy'), true);
  assert.equal(starterIds.has('creator_harbour_speedboat'), true);
});
