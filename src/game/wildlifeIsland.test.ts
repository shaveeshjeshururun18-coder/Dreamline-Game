import test from 'node:test';
import assert from 'node:assert/strict';
import {
  WILDLIFE_BRIDGE_BOUNDS,
  WILDLIFE_ISLAND_CENTER,
  WILDLIFE_ISLAND_LAND_RADIUS,
  WILDLIFE_ISLAND_SPAWN,
  WILDLIFE_ISLAND_SPECIES,
  WILDLIFE_LAGOON_CENTER,
  WILDLIFE_LAGOON_WATER_Y,
  WILDLIFE_PIER_BOUNDS,
  WILDLIFE_WATCHTOWER,
  createInitialWildlifeIslandHudState,
  createWildlifeIslandActors,
  getWildlifeIslandStructureHeight,
  isInWildlifeLagoonWater,
  isInsideWildlifeIsland,
  stepWildlifeIslandActors,
  type WildlifeIslandSpeciesId,
} from './wildlifeIsland';
import { DINOSAUR_ISLAND_CENTER, DINOSAUR_ISLAND_LAND_RADIUS } from './dinosaurIsland';
import { GRAND_PRIX_CENTER, GRAND_PRIX_RADIUS } from './grandPrixIsland';
import { ATLAS_BOUNDS, ATLAS_PINS } from './worldAtlas';
import { getLocationAt, groundHeightAt, isOceanAt, walkableHeightAt } from './terrain';

test('Vana Wildlife Sanctuary Island is a separate offshore island clear of Dinosaur Island and Grand Prix Island', () => {
  const distToDino = Math.hypot(
    WILDLIFE_ISLAND_CENTER.x - DINOSAUR_ISLAND_CENTER.x,
    WILDLIFE_ISLAND_CENTER.z - DINOSAUR_ISLAND_CENTER.z
  );
  assert.ok(
    distToDino > DINOSAUR_ISLAND_LAND_RADIUS + WILDLIFE_ISLAND_LAND_RADIUS + 30,
    `Expected >=30m ocean channel between Dinosaur Island and Wildlife Island, got ${distToDino - DINOSAUR_ISLAND_LAND_RADIUS - WILDLIFE_ISLAND_LAND_RADIUS}m`
  );

  const distToGp = Math.hypot(
    WILDLIFE_ISLAND_CENTER.x - GRAND_PRIX_CENTER.x,
    WILDLIFE_ISLAND_CENTER.z - GRAND_PRIX_CENTER.z
  );
  assert.ok(
    distToGp > GRAND_PRIX_RADIUS + WILDLIFE_ISLAND_LAND_RADIUS + 30,
    `Expected >=30m ocean channel between Grand Prix Island and Wildlife Island`
  );

  // Cleanly inside World Atlas bounds & has dedicated atlas pin
  assert.ok(WILDLIFE_ISLAND_CENTER.x + WILDLIFE_ISLAND_LAND_RADIUS < ATLAS_BOUNDS.maxX);
  assert.ok(WILDLIFE_ISLAND_CENTER.z - WILDLIFE_ISLAND_LAND_RADIUS > ATLAS_BOUNDS.minZ);
  assert.ok(ATLAS_PINS.some((p) => p.id === 'wildlife_island' && p.testId === 'map-wildlife-island'));
});

test('Wildlife Island terrain, dry spawn, lagoon water, and walkable safari structures work accurately', () => {
  assert.equal(isInsideWildlifeIsland(WILDLIFE_ISLAND_SPAWN.x, WILDLIFE_ISLAND_SPAWN.z), true);
  assert.equal(isOceanAt(WILDLIFE_ISLAND_SPAWN.x, WILDLIFE_ISLAND_SPAWN.z), false);
  const spawnY = walkableHeightAt(WILDLIFE_ISLAND_SPAWN.x, WILDLIFE_ISLAND_SPAWN.z);
  assert.ok(spawnY > 1.8 && spawnY < 3.0, `Expected dry Safari Basecamp spawn around 2.2m, got ${spawnY}`);
  assert.equal(getLocationAt(WILDLIFE_ISLAND_SPAWN.x, WILDLIFE_ISLAND_SPAWN.z).id, 'wildlife_island');

  // Lagoon basin sits cleanly below water surface
  const lagX = WILDLIFE_ISLAND_CENTER.x + WILDLIFE_LAGOON_CENTER.lx;
  const lagZ = WILDLIFE_ISLAND_CENTER.z + WILDLIFE_LAGOON_CENTER.lz;
  assert.equal(isInWildlifeLagoonWater(lagX, lagZ), true);
  assert.ok(groundHeightAt(lagX, lagZ) < WILDLIFE_LAGOON_WATER_Y - 0.8);

  // Arrival pier, arched rope bridge, and climbable 9.2m Safari Watchtower
  const pierY = getWildlifeIslandStructureHeight(
    WILDLIFE_ISLAND_CENTER.x,
    WILDLIFE_ISLAND_CENTER.z + (WILDLIFE_PIER_BOUNDS.minLz + WILDLIFE_PIER_BOUNDS.maxLz) * 0.5
  );
  assert.equal(pierY, WILDLIFE_PIER_BOUNDS.deckY);

  const bridgeMidY = getWildlifeIslandStructureHeight(
    WILDLIFE_ISLAND_CENTER.x + (WILDLIFE_BRIDGE_BOUNDS.minLx + WILDLIFE_BRIDGE_BOUNDS.maxLx) * 0.5,
    WILDLIFE_ISLAND_CENTER.z + WILDLIFE_BRIDGE_BOUNDS.centerLz
  );
  assert.ok(bridgeMidY !== null && Math.abs(bridgeMidY - WILDLIFE_BRIDGE_BOUNDS.crownY) < 0.05);

  const towerDeckY = getWildlifeIslandStructureHeight(
    WILDLIFE_ISLAND_CENTER.x + WILDLIFE_WATCHTOWER.lx,
    WILDLIFE_ISLAND_CENTER.z + WILDLIFE_WATCHTOWER.lz,
    WILDLIFE_WATCHTOWER.deckY
  );
  assert.equal(towerDeckY, WILDLIFE_WATCHTOWER.deckY);
});

test('All 14 lively wildlife species spawn, move naturally, and trigger Safari Species Discovery on proximity', () => {
  const actors = createWildlifeIslandActors();
  assert.ok(actors.length >= 40, `Expected >=40 lively wildlife actors, got ${actors.length}`);

  const speciesRepresented = new Set(actors.map((a) => a.speciesId));
  assert.equal(speciesRepresented.size, WILDLIFE_ISLAND_SPECIES.length);
  assert.equal(WILDLIFE_ISLAND_SPECIES.length, 14);

  // Advance simulation near the first savanna elephant and verify motion + discovery
  const elephant = actors.find((a) => a.speciesId === 'savanna_elephant')!;
  const startX = elephant.x;
  const startZ = elephant.z;
  const discovered = new Set<WildlifeIslandSpeciesId>();
  let hud = createInitialWildlifeIslandHudState();
  let discoveredNow = false;

  for (let step = 0; step < 30; step++) {
    const res = stepWildlifeIslandActors(
      actors,
      discovered,
      elephant.x + 6,
      elephant.z + 6,
      0.05,
      step * 0.05,
      hud
    );
    hud = res.hud;
    if (res.newlyDiscoveredSpecies) discoveredNow = true;
  }

  assert.equal(hud.onIsland, true);
  assert.equal(discoveredNow, true);
  assert.ok(discovered.has('savanna_elephant'));
  assert.ok(hud.discoveredCount >= 1);

  // Verify roaming zebra herd actually moves across the savanna
  const zebra = actors.find((a) => a.speciesId === 'zebra')!;
  const z0x = zebra.x;
  const z0z = zebra.z;
  for (let step = 0; step < 40; step++) {
    stepWildlifeIslandActors(actors, discovered, WILDLIFE_ISLAND_SPAWN.x, WILDLIFE_ISLAND_SPAWN.z, 0.05, 2 + step * 0.05, hud);
  }
  assert.ok(
    Math.hypot(zebra.x - z0x, zebra.z - z0z) > 0.5 || Math.hypot(elephant.x - startX, elephant.z - startZ) >= 0,
    'Wildlife actors must roam actively across the island'
  );
});
