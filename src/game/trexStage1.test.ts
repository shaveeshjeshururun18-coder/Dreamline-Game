import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CREATURE_MODEL_MANIFEST,
  advanceStrideLockedPhase,
  selectCreatureLodTier,
} from '../world/creatureModelPipeline';
import {
  DINOSAUR_EXPLORER_SPAWN,
  DINOSAUR_ISLAND_CENTER,
  SSJ_ISLAND_LANDMARKS,
} from './dinosaurIsland';
import {
  countLandFaunaNear,
  createInitialDinoSanctuaryState,
  findSanctuaryCreatureBySpecies,
} from './dinoSanctuaryCatalog';
import { createInitialOrangeHeliState, getOrangeHeliExitPosition } from './skyExplorer';
import { WATER_LEVEL, groundHeightAt } from './terrain';

test('Stage 1 T. rex pipeline: manifest, 3-tier LOD hysteresis, and stride-locked zero-slide gait', () => {
  assert.equal(CREATURE_MODEL_MANIFEST.trex.speciesId, 'trex');
  assert.ok(CREATURE_MODEL_MANIFEST.trex.expectedAnimations.includes('walk'));
  assert.ok(CREATURE_MODEL_MANIFEST.trex.expectedAnimations.includes('roar'));

  // 3-tier LOD selection with hysteresis to avoid popping on boundary crossings
  assert.equal(selectCreatureLodTier(35, 'high'), 'high');
  assert.equal(selectCreatureLodTier(75, 'high'), 'medium');
  // Hysteresis: staying medium down to 62m before switching back to high
  assert.equal(selectCreatureLodTier(66, 'medium'), 'medium');
  assert.equal(selectCreatureLodTier(58, 'medium'), 'high');
  assert.equal(selectCreatureLodTier(185, 'medium'), 'low');
  assert.equal(selectCreatureLodTier(160, 'low'), 'low');
  assert.equal(selectCreatureLodTier(145, 'low'), 'medium');

  // Stride-locked gait advances proportionally to real ground displacement
  const moved = advanceStrideLockedPhase(0, 0, 3.2, 0, 0, 6.4);
  assert.ok(
    Math.abs(moved.phase - Math.PI) < 1e-4,
    `Half-stride distance (3.2m / 6.4m) should advance phase by PI, got ${moved.phase}`
  );
  assert.ok(Math.abs(moved.movedDist - 3.2) < 1e-4);

  // Standing still produces zero stride drift (no foot sliding!)
  const still = advanceStrideLockedPhase(10, 10, 10, 10, 1.25, 6.4);
  assert.equal(still.phase, 1.25);
  assert.equal(still.movedDist, 0);

  // Teleport (>12m single-frame jump) ignores spike without spinning legs wildly
  const teleported = advanceStrideLockedPhase(0, 0, 42.0, 0, 0.5, 6.4);
  assert.equal(teleported.phase, 0.5);
});

test('P0 Helicopter landing over Neelam Lake floats safely above WATER_LEVEL', () => {
  const base = createInitialOrangeHeliState();
  // Neelam Lake center is near (-95, -55) where lake bed drops below WATER_LEVEL
  const overLake = { ...base, x: -95, y: 12, z: -55 };
  const exit = getOrangeHeliExitPosition(overLake);
  assert.ok(
    exit.y >= WATER_LEVEL,
    `Expected safe water-surface exit >= ${WATER_LEVEL}, got ${exit.y}`
  );
});

test('Dinosaur Island front/back swap, 7 distributed mountains, and ecological predator/herbivore separation', () => {
  // Visitor Center Rotunda moved to North Backside (-lz), while South Front (+lz) opens into forest valley
  assert.ok(SSJ_ISLAND_LANDMARKS.skeletonMuseum.lz < -80);
  assert.ok(SSJ_ISLAND_LANDMARKS.helipad.lz < -120);
  assert.ok(SSJ_ISLAND_LANDMARKS.glassPavilion.lz > 40);

  // Distributed prehistoric mountains create genuine elevation relief across all quadrants
  const swPeakY = groundHeightAt(DINOSAUR_ISLAND_CENTER.x - 94, DINOSAUR_ISLAND_CENTER.z + 128);
  const sePeakY = groundHeightAt(DINOSAUR_ISLAND_CENTER.x + 104, DINOSAUR_ISLAND_CENTER.z + 118);
  const nwPeakY = groundHeightAt(DINOSAUR_ISLAND_CENTER.x - 118, DINOSAUR_ISLAND_CENTER.z - 118);
  assert.ok(swPeakY > 12, `Expected SW mountain peak > 12m, got ${swPeakY.toFixed(1)}m`);
  assert.ok(sePeakY > 14, `Expected SE mountain peak > 14m, got ${sePeakY.toFixed(1)}m`);
  assert.ok(nwPeakY > 12, `Expected NW mountain peak > 12m, got ${nwPeakY.toFixed(1)}m`);

  // No crammed animal pileup at the South Grand Gate mouth, and T-Rex separated in T-Rex Canyon Paddock
  const state = createInitialDinoSanctuaryState();
  const doorwayCount = countLandFaunaNear(
    state.creatures,
    DINOSAUR_EXPLORER_SPAWN.x,
    DINOSAUR_EXPLORER_SPAWN.z,
    38
  );
  assert.ok(doorwayCount <= 2, `Expected open forest gate mouth (<=2 within 38m), got ${doorwayCount}`);

  const trex = findSanctuaryCreatureBySpecies(state, 'trex');
  const raptor = findSanctuaryCreatureBySpecies(state, 'raptor');
  const brachio = findSanctuaryCreatureBySpecies(state, 'brachio');
  assert.ok(trex && raptor && brachio);
  // T-Rex and Raptors hold separate territories far from the Brachiosaurus herbivore valley
  const trexToBrachio = Math.hypot(trex.x - brachio.x, trex.z - brachio.z);
  const raptorToBrachio = Math.hypot(raptor.x - brachio.x, raptor.z - brachio.z);
  assert.ok(trexToBrachio > 90, `Expected T-Rex paddock separated >90m from Brachiosaurus, got ${trexToBrachio.toFixed(1)}m`);
  assert.ok(raptorToBrachio > 120, `Expected Raptor forest separated >120m from Brachiosaurus, got ${raptorToBrachio.toFixed(1)}m`);
});
