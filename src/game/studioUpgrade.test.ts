import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createInitialStuntPhysicsState,
  stepStuntPhysics,
} from './stuntPhysics';
import {
  GRAND_PRIX_BOOST_PADS,
  GRAND_PRIX_CENTER,
  GRAND_PRIX_CHECKPOINTS,
  GRAND_PRIX_DECK_Y,
  GRAND_PRIX_STUNT_RAMPS,
  applyGrandPrixTerrainHeight,
  createInitialGrandPrixRaceState,
  evaluateGrandPrixRamps,
  findActiveGrandPrixBoostPad,
  isInsideGrandPrixIsland,
  sampleGrandPrixTrack,
  stepGrandPrixRace,
} from './grandPrixIsland';
import {
  VOXEL_ISLES_CENTER,
  VOXEL_JUMP_PADS,
  VOXEL_MAIN_Y,
  VOXEL_SKY_LIFT_PIER,
  buildVoxelPreset,
  createStarterVoxelBlocks,
  findActiveVoxelJumpPad,
  getVoxelSkyFloorHeight,
  isOnVoxelSkyLiftPier,
  placeVoxelInFront,
  removeVoxelInFront,
} from './voxelSkyIsles';
import {
  STARTER_BLUEPRINTS,
  sanitizeCreatorBlueprint,
} from './creatorStudio';
import { AIRPORT_CENTER } from './airportMetro';
import { DINOSAUR_ISLAND_CENTER } from './dinosaurIsland';

test('Stunt physics: nitro boost pad boosts speed and decays smoothly', () => {
  let state = createInitialStuntPhysicsState();
  const hit = stepStuntPhysics(state, {
    dt: 0.016,
    speedKmh: 72,
    onBoostPad: true,
    boostPadStrength: 1.8,
    onLaunchRampLip: false,
    onJumpPad: false,
  });
  assert.equal(hit.triggeredBoost, true);
  assert.ok(hit.state.boostMultiplier >= 1.75);
  assert.ok(hit.state.totalStuntScore >= 120);

  state = hit.state;
  for (let i = 0; i < 200; i++) {
    state = stepStuntPhysics(state, {
      dt: 0.04,
      speedKmh: 72,
      onBoostPad: false,
      onLaunchRampLip: false,
      onJumpPad: false,
    }).state;
  }
  assert.equal(state.boostMultiplier, 1.0);
});

test('Stunt physics: launch ramp arcs into air and awards clean landing points', () => {
  let state = createInitialStuntPhysicsState();
  const launch = stepStuntPhysics(state, {
    dt: 0.016,
    speedKmh: 85,
    onBoostPad: false,
    onLaunchRampLip: true,
    rampLaunchVy: 13.5,
    rampName: 'Vega Mega Stunt Ramp',
    onJumpPad: false,
  });
  assert.equal(launch.triggeredLaunch, true);
  assert.equal(launch.state.isAirborneFromStunt, true);
  assert.ok(launch.launchVy > 10);

  state = launch.state;
  let totalLanded = 0;
  for (let i = 0; i < 120; i++) {
    const step = stepStuntPhysics(state, {
      dt: 0.03,
      speedKmh: 85,
      onBoostPad: false,
      onLaunchRampLip: false,
      onJumpPad: false,
    });
    state = step.state;
    totalLanded += step.landedStuntPoints;
    if (!state.isAirborneFromStunt) break;
  }
  assert.equal(state.isAirborneFromStunt, false);
  assert.ok(totalLanded > 0, 'Expected stunt landing points after airtime');
});

test('Vega Grand Prix Island does not overlap Airport or Dinosaur Island and has valid track', () => {
  const distAirport = Math.hypot(
    GRAND_PRIX_CENTER.x - AIRPORT_CENTER.x,
    GRAND_PRIX_CENTER.z - AIRPORT_CENTER.z
  );
  const distDino = Math.hypot(
    GRAND_PRIX_CENTER.x - DINOSAUR_ISLAND_CENTER.x,
    GRAND_PRIX_CENTER.z - DINOSAUR_ISLAND_CENTER.z
  );
  assert.ok(distAirport > 180, 'Grand Prix must stay clear of Airport');
  assert.ok(distDino > 320, 'Grand Prix must stay clear of Dinosaur Island');

  const s0 = sampleGrandPrixTrack(0);
  const s1 = sampleGrandPrixTrack(1);
  assert.ok(Math.hypot(s0.x - s1.x, s0.z - s1.z) < 0.05, 'Track spline must close seamlessly');
  assert.equal(isInsideGrandPrixIsland(GRAND_PRIX_CENTER.x, GRAND_PRIX_CENTER.z), true);
  assert.ok(
    applyGrandPrixTerrainHeight(GRAND_PRIX_CENTER.x, GRAND_PRIX_CENTER.z, -2.0) > GRAND_PRIX_DECK_Y - 0.3
  );

  // Boost pad & ramp detection
  const bp0 = GRAND_PRIX_BOOST_PADS[0];
  assert.equal(findActiveGrandPrixBoostPad(bp0.x, bp0.z)?.id, bp0.id);

  const ramp0 = GRAND_PRIX_STUNT_RAMPS[0];
  const rampEval = evaluateGrandPrixRamps(ramp0.x, ramp0.z);
  assert.ok(rampEval.floorY !== null && rampEval.floorY > GRAND_PRIX_DECK_Y);
});

test('Vega Grand Prix lap timer completes a full 6-checkpoint lap', () => {
  let race = createInitialGrandPrixRaceState();
  const dummyStunt = { boostActive: false, boostTimer: 0, stuntScore: 0, comboCount: 0, bannerText: null };

  // Cross Start/Finish to begin lap
  const startStep = stepGrandPrixRace(
    race,
    GRAND_PRIX_CHECKPOINTS[0].x,
    GRAND_PRIX_CHECKPOINTS[0].z,
    90,
    0.05,
    dummyStunt
  );
  race = startStep.state;
  assert.equal(race.raceActive, true);
  assert.equal(race.nextCheckpointIndex, 1);

  // Pass checkpoints 1..5
  for (let i = 1; i < GRAND_PRIX_CHECKPOINTS.length; i++) {
    const cp = GRAND_PRIX_CHECKPOINTS[i];
    const step = stepGrandPrixRace(race, cp.x, cp.z, 110, 0.05, dummyStunt);
    race = step.state;
    assert.equal(step.passedCheckpoint, true);
  }
  assert.equal(race.nextCheckpointIndex, 0);

  // Cross Start/Finish again -> Lap 1 complete!
  const finishStep = stepGrandPrixRace(
    race,
    GRAND_PRIX_CHECKPOINTS[0].x,
    GRAND_PRIX_CHECKPOINTS[0].z,
    120,
    0.05,
    dummyStunt
  );
  assert.equal(finishStep.completedLap, true);
  assert.equal(finishStep.state.lapCount, 1);
  assert.ok(finishStep.state.bestLapSec !== null && finishStep.state.bestLapSec > 0);
});

test('Vaanam Voxel Sky Isles supports sky floor, voxel placement, removal, presets, and jump pads', () => {
  const skyY = getVoxelSkyFloorHeight(VOXEL_ISLES_CENTER.x, VOXEL_ISLES_CENTER.z, VOXEL_MAIN_Y + 0.5);
  assert.equal(skyY, VOXEL_MAIN_Y);

  // Pier at sea level
  assert.equal(isOnVoxelSkyLiftPier(VOXEL_SKY_LIFT_PIER.x, VOXEL_SKY_LIFT_PIER.z), true);
  assert.equal(
    getVoxelSkyFloorHeight(VOXEL_SKY_LIFT_PIER.x, VOXEL_SKY_LIFT_PIER.z, 2.0),
    VOXEL_SKY_LIFT_PIER.y
  );

  // Place & remove voxel block
  let blocks = createStarterVoxelBlocks();
  const initialCount = blocks.length;
  const placed = placeVoxelInFront(
    blocks,
    VOXEL_ISLES_CENTER.x + 4,
    VOXEL_MAIN_Y,
    VOXEL_ISLES_CENTER.z + 4,
    0,
    'crystal'
  );
  assert.ok(placed.placed !== null);
  assert.equal(placed.blocks.length, initialCount + 1);
  blocks = placed.blocks;

  const removed = removeVoxelInFront(
    blocks,
    VOXEL_ISLES_CENTER.x + 4,
    VOXEL_MAIN_Y,
    VOXEL_ISLES_CENTER.z + 4,
    0
  );
  assert.ok(removed.removed !== null);
  assert.equal(removed.blocks.length, initialCount);

  // Preset builder adds watchtower
  const withTower = buildVoxelPreset(blocks, 'watchtower', VOXEL_ISLES_CENTER.x + 8, VOXEL_MAIN_Y, VOXEL_ISLES_CENTER.z + 8);
  assert.ok(withTower.length > initialCount);

  // Jump pad detection
  const pad0 = VOXEL_JUMP_PADS[0];
  assert.equal(findActiveVoxelJumpPad(pad0.x, pad0.y, pad0.z)?.id, pad0.id);
});

test('Creator Studio sanitizes arbitrary blueprint payloads and ships 7 starter blueprints (4 landmarks + 3 living vehicles)', () => {
  assert.equal(STARTER_BLUEPRINTS.length, 7);
  assert.ok(STARTER_BLUEPRINTS.some((b) => b.id === 'creator_turbo_roadster'));
  assert.ok(STARTER_BLUEPRINTS.some((b) => b.id === 'creator_harbour_speedboat'));
  const bp = sanitizeCreatorBlueprint(
    {
      name: 'Sky Arch',
      tamilName: 'வான வளைவு',
      parts: [
        { kind: 'arch', x: 999, y: -20, z: 0, sx: 100, sy: 0.01, sz: 4, colorHex: 'not-a-hex', roughness: 5, metalness: -1 },
        { kind: 'invalid_kind', x: 2, y: 1, z: 2, sx: 2, sy: 2, sz: 2, colorHex: '#38bdf8' },
      ],
    },
    10,
    0.5,
    20,
    'Build a sky arch'
  );
  assert.equal(bp.parts.length, 2);
  assert.equal(bp.parts[0].x, 35); // clamped
  assert.equal(bp.parts[0].y, 0); // clamped
  assert.equal(bp.parts[0].sx, 24); // clamped
  assert.equal(bp.parts[0].sy, 0.25); // clamped
  assert.equal(bp.parts[0].colorHex, '#d6c3a5'); // fallback hex
  assert.equal(bp.parts[1].kind, 'box'); // fallback kind
});
