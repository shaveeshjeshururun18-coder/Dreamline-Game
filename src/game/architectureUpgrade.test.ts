import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  parseAndMigrateSaveData,
  parseAndSanitizePostcards,
  parseAndSanitizeSettings,
} from './saveSchemas';
import {
  MAX_WAKE_STAMPS,
  OceanWakeField,
  WAKE_LIFETIME_SEC,
} from './oceanWakeField';
import {
  YukaWildlifeBrainRegistry,
  resolveWildlifeLodTier,
} from './yukaWildlifeBrain';
import {
  ChunkStreamScheduler,
  WorldSpatialIndex,
} from './worldSpatialEngine';
import { computeTerrainChunkBuffers } from '../workers/terrainChunkWorker';
import { BvhWorldRaycaster } from '../world/bvhSpatialRaycast';
import { normalizeJoystickInput } from './locomotion';
import {
  SAKURA_CHANNEL_BOUNDS,
  SAKURA_CHANNEL_BRIDGE,
  SAKURA_COMBINED_EAST_TUNNEL,
  SAKURA_COMBINED_WEST_TUNNEL,
  applySakuraChannelTerrainHeight,
  isInSakuraStationChannelWater,
  isOnSakuraChannelBridge,
  sakuraChannelBridgeHeightAt,
  sampleSakuraChannelBoat,
} from './sakuraTunnelChannel';
import {
  groundHeightAt,
  isSwimmableWaterAt,
  walkableHeightAt,
} from './terrain';

test('Combined Sakura Tunnel-Channel carves canal trough, keeps rail clear, and arches bridge cleanly at Sakuragawa Station', () => {
  // Canal bed is cleanly carved below water inside channel bounds
  const canalBedH = groundHeightAt(5.0, SAKURA_CHANNEL_BOUNDS.centerZ);
  assert.ok(
    canalBedH < SAKURA_CHANNEL_BOUNDS.waterY - 0.5,
    `Expected carved canal bed below waterY (${SAKURA_CHANNEL_BOUNDS.waterY}), got ${canalBedH}`
  );
  assert.equal(isInSakuraStationChannelWater(5.0, SAKURA_CHANNEL_BOUNDS.centerZ), true);
  assert.equal(isSwimmableWaterAt(5.0, SAKURA_CHANNEL_BOUNDS.centerZ), true);

  // Railway centerline at z = 9.6 remains completely dry and uncarved
  const railH = groundHeightAt(-10.0, 9.6);
  assert.ok(railH > -0.15 && railH < 0.45, `Expected flat railway roadbed near z=9.6, got ${railH}`);
  assert.equal(isInSakuraStationChannelWater(-10.0, 9.6), false);

  // Central arched Sakura footbridge rises cleanly over canal water and is dry/walkable
  assert.equal(isOnSakuraChannelBridge(0, SAKURA_CHANNEL_BOUNDS.centerZ), true);
  assert.equal(isInSakuraStationChannelWater(0, SAKURA_CHANNEL_BOUNDS.centerZ), false);
  const crownY = sakuraChannelBridgeHeightAt(0, SAKURA_CHANNEL_BOUNDS.centerZ);
  assert.ok(
    crownY !== null && Math.abs(crownY - SAKURA_CHANNEL_BRIDGE.crownY) < 0.02,
    `Expected bridge crown ~${SAKURA_CHANNEL_BRIDGE.crownY}, got ${crownY}`
  );
  assert.ok(walkableHeightAt(0, SAKURA_CHANNEL_BOUNDS.centerZ) >= SAKURA_CHANNEL_BRIDGE.crownY - 0.02);

  // West Combined Twin-Arch Sakura Grand Tunnel unites both canal (z=5.0) & rail (z=9.6) with >=6.5m headroom
  assert.ok(SAKURA_COMBINED_WEST_TUNNEL.innerHeightM >= 6.5);
  assert.ok(SAKURA_COMBINED_WEST_TUNNEL.minZ < SAKURA_CHANNEL_BOUNDS.centerZ);
  assert.ok(SAKURA_COMBINED_WEST_TUNNEL.maxZ > 11.5);
  // East Canal Tunnel clears the overhead station footbridge at x = 14.5
  assert.ok(SAKURA_COMBINED_EAST_TUNNEL.minX > 16.0);

  // Animated canal boat glides smoothly across open channel and enters both tunnels
  let sawWestTunnel = false;
  let sawOpenCanal = false;
  let sawEastTunnel = false;
  for (let t = 0; t <= 36; t += 1) {
    const pose = sampleSakuraChannelBoat(t);
    assert.ok(Number.isFinite(pose.x) && Number.isFinite(pose.y) && Number.isFinite(pose.z));
    if (pose.x <= SAKURA_COMBINED_WEST_TUNNEL.maxX) sawWestTunnel = true;
    else if (pose.x >= SAKURA_COMBINED_EAST_TUNNEL.minX) sawEastTunnel = true;
    else sawOpenCanal = true;
  }
  assert.equal(sawWestTunnel, true);
  assert.equal(sawOpenCanal, true);
  assert.equal(sawEastTunnel, true);

  // Pure helper leaves far-away terrain untouched
  assert.equal(applySakuraChannelTerrainHeight(200, 200, 3.25), 3.25);
});

test('Zod saveSchemas sanitize corrupt settings, migrate v1 saves to v2, and cap postcards cleanly', () => {
  const settings = parseAndSanitizeSettings({
    graphicsQuality: 'invalid_tier',
    resolutionScale: 99,
    soundVolume: -5,
    brightness: Number.NaN,
    muted: 'not-a-bool',
  });
  assert.equal(settings.graphicsQuality, 'high');
  assert.equal(settings.resolutionScale, 1.0);
  assert.equal(settings.soundVolume, 0);
  assert.equal(settings.brightness, 1.05);
  assert.equal(settings.muted, false);

  const migrated = parseAndMigrateSaveData({
    version: 1,
    playerX: 12.5,
    playerZ: -8.25,
    playerHeading: 1.2,
    timeHours: 27.5,
    weather: 'not_real_weather',
    discoveredSpotIds: ['spot_a', 'spot_b', 'spot_a'],
    stayGiantThroughout: true,
    savedAt: 1700000000000,
  });
  assert.ok(migrated !== null);
  assert.equal(migrated.version, CURRENT_SAVE_SCHEMA_VERSION);
  assert.equal(migrated.timeHours, 3.5);
  assert.equal(migrated.weather, 'clear');
  assert.deepEqual(migrated.discoveredSpotIds, ['spot_a', 'spot_b']);
  assert.equal(migrated.sizeMode, 'giant');

  // Missing coordinates return null safely
  assert.equal(parseAndMigrateSaveData({ playerX: 'bad', playerZ: 0 }), null);

  // Postcards drop invalid entries and cap at 12
  const rawCards = Array.from({ length: 16 }, (_, i) => ({
    id: `pc_${i}`,
    dataUrl: 'data:image/jpeg;base64,AAAAAAAAAAAA',
    locationName: 'Sakuragawa',
    jpName: '桜川',
    timeLabel: '17:45',
    period: 'sunset',
    weather: 'clear',
    capturedAt: 1700000000000 + i,
  }));
  rawCards.push({ id: '', dataUrl: 'short' } as never);
  const sanitizedCards = parseAndSanitizePostcards(rawCards);
  assert.equal(sanitizedCards.length, 12);
});

test('Yuka wildlife brain runs 7-state FSM reactions and 3-tier distance LOD throttling', () => {
  assert.equal(resolveWildlifeLodTier(20), 0);
  assert.equal(resolveWildlifeLodTier(80), 1);
  assert.equal(resolveWildlifeLodTier(160), 2);

  const registry = new YukaWildlifeBrainRegistry();
  // Shy deer close to player transitions to FLEE / sprinting immediately on LOD 0
  const shyRes = registry.step({
    uid: 'deer_test_1',
    speciesId: 'spotted_deer',
    x: 720,
    z: -150,
    heading: 0,
    baseSpeed: 4.5,
    isShy: true,
    isPredator: false,
    isAquatic: false,
    homeX: 720,
    homeZ: -150,
    targetX: 730,
    targetZ: -140,
    lagoonX: 729,
    lagoonZ: -161,
    playerX: 725,
    playerZ: -150,
    playerOnIsland: true,
    migrating: false,
    phase: 0.5,
    dt: 0.05,
  });
  assert.equal(shyRes.lodTier, 0);
  assert.equal(shyRes.updatedThisTick, true);
  assert.equal(shyRes.stateId, 'FLEE');
  assert.equal(shyRes.behavior, 'sprinting');

  // Distant animal (LOD 2) throttles updates at 3Hz instead of ticking every 16ms frame
  const farTick1 = registry.step({
    uid: 'elephant_far_1',
    speciesId: 'savanna_elephant',
    x: 720,
    z: -150,
    heading: 0,
    baseSpeed: 2.2,
    isShy: false,
    isPredator: false,
    isAquatic: false,
    homeX: 720,
    homeZ: -150,
    targetX: 740,
    targetZ: -150,
    lagoonX: 729,
    lagoonZ: -161,
    playerX: 500,
    playerZ: -150,
    playerOnIsland: false,
    migrating: false,
    phase: 1.2,
    dt: 0.016,
  });
  assert.equal(farTick1.lodTier, 2);
  assert.equal(farTick1.updatedThisTick, false);

  const farTick2 = registry.step({
    uid: 'elephant_far_1',
    speciesId: 'savanna_elephant',
    x: 720,
    z: -150,
    heading: 0,
    baseSpeed: 2.2,
    isShy: false,
    isPredator: false,
    isAquatic: false,
    homeX: 720,
    homeZ: -150,
    targetX: 740,
    targetZ: -150,
    lagoonX: 729,
    lagoonZ: -161,
    playerX: 500,
    playerZ: -150,
    playerOnIsland: false,
    migrating: false,
    phase: 1.2,
    dt: 0.35,
  });
  assert.equal(farTick2.updatedThisTick, true);
});

test('OceanWakeField maintains bounded 16-slot ring buffer, Kelvin V-wake samples, and clean expiry', () => {
  const field = new OceanWakeField();
  assert.equal(field.getActiveCount(), 0);

  // Slow drift below threshold emits no wake
  assert.equal(field.emitCraftWake('boat_a', 120, 80, 0, 0.3, 3.0, 0.2), false);

  // Moving craft emits bounded wake stamps up to MAX_WAKE_STAMPS
  for (let i = 0; i < 24; i++) {
    field.emitCraftWake('boat_a', 120 + i * 6, 80, Math.PI * 0.5, 11.0, 3.0, 0.25);
  }
  assert.equal(field.getActiveCount(), MAX_WAKE_STAMPS);

  // Evaluate wake height & foam near most recent stamp
  const sample = field.evaluateWakeAt(120 + 23 * 6 - 2, 80);
  assert.ok(sample.foam > 0.05, `Expected positive prop-wash/Kelvin wake foam, got ${sample.foam}`);
  assert.ok(Math.abs(sample.heightOffset) <= 0.45);

  // Sync into pre-allocated Vector4 uniforms
  const posArr = Array.from({ length: MAX_WAKE_STAMPS }, () => new THREE.Vector4());
  const metaArr = Array.from({ length: MAX_WAKE_STAMPS }, () => new THREE.Vector4());
  field.syncUniformVectors(posArr, metaArr);
  assert.equal(metaArr[0].w, 1.0);

  // Advance past lifetime -> all stamps expire cleanly
  for (let i = 0; i < 30; i++) {
    field.step(WAKE_LIFETIME_SEC / 20);
  }
  assert.equal(field.getActiveCount(), 0);
});

test('WorldSpatialIndex (RBush), ChunkStreamScheduler, and terrainChunkWorker are deterministic and bounded', () => {
  const index = new WorldSpatialIndex<string>();
  index.loadMany([
    { x: 0, z: 0, radius: 3, data: 'station' },
    { x: 12, z: 4, radius: 2, data: 'canal_portal' },
    { x: 400, z: -200, radius: 5, data: 'far_island' },
  ]);
  const near = index.nearest(10, 3, 20);
  assert.equal(near?.data, 'canal_portal');
  assert.equal(index.queryRadius(0, 0, 25).length, 2);

  const scheduler = new ChunkStreamScheduler({
    chunkSize: 128,
    nearRing: 1,
    midRing: 2,
    farRing: 2,
    maxCachedChunks: 30,
  });
  const first = scheduler.update(0, 0);
  assert.equal(first.centerKey, '0,0');
  assert.equal(first.activeChunks.size, 25); // 5x5 grid for farRing=2
  assert.equal(first.toLoad[0].lod, 'near');
  for (const item of first.toLoad) {
    scheduler.markLoaded(item.key, item.lod);
  }
  assert.equal(scheduler.getCachedCount(), 25);

  // Teleporting far away evicts LRU chunks to stay within maxCachedChunks
  const far = scheduler.update(1500, 1500);
  for (const item of far.toLoad) {
    scheduler.markLoaded(item.key, item.lod);
  }
  const evictedCheck = scheduler.update(1500, 1500);
  assert.ok(scheduler.getCachedCount() <= 30, `Expected <=30 cached chunks, got ${scheduler.getCachedCount()}`);
  assert.ok(evictedCheck.toEvict.length > 0);

  // Worker pure buffer generator is 100% deterministic
  const bufA = computeTerrainChunkBuffers({ requestId: 1, cx: 2, cz: -1, chunkSize: 128, gridResolution: 8, seed: 42 });
  const bufB = computeTerrainChunkBuffers({ requestId: 2, cx: 2, cz: -1, chunkSize: 128, gridResolution: 8, seed: 42 });
  assert.equal(bufA.heights.length, 64);
  assert.deepEqual(Array.from(bufA.heights), Array.from(bufB.heights));
  assert.deepEqual(Array.from(bufA.moisture), Array.from(bufB.moisture));
});

test('BvhWorldRaycaster performs downward elevation probes, zero-GC camera clearance, and clean disposal', () => {
  const bvh = new BvhWorldRaycaster();
  const group = new THREE.Group();
  // Create a wall mesh with enough triangles (>=12) between player (0, 2, 0) and camera (0, 2, 10)
  const wallGeo = new THREE.BoxGeometry(6, 5, 1, 2, 2, 2);
  const wallMesh = new THREE.Mesh(wallGeo, new THREE.MeshBasicMaterial());
  wallMesh.position.set(0, 2.5, 5);
  wallMesh.updateMatrixWorld(true);
  group.add(wallMesh);

  const count = bvh.registerObject(group, 12);
  assert.equal(count, 1);
  assert.equal(bvh.boundsTreeCount, 1);

  const downHit = bvh.raycastDown(0, 5, 20, 40);
  assert.ok(downHit !== null);
  assert.ok(Math.abs(downHit.point.y - 5.0) < 0.05);

  const out = new THREE.Vector3();
  const clearance = bvh.raycastCameraClearance(
    new THREE.Vector3(0, 2, 0),
    new THREE.Vector3(0, 2, 10),
    0.45,
    out
  );
  assert.equal(clearance, out);
  assert.ok(out.z > 3.5 && out.z < 4.5, `Expected camera pulled in front of z=4.5 wall face, got z=${out.z}`);

  bvh.dispose();
  assert.equal(bvh.meshCount, 0);
  assert.equal(bvh.boundsTreeCount, 0);
  wallGeo.dispose();
});

test('Mobile joystick input normalizes deadzone and clamps diagonal vectors cleanly', () => {
  const dead = normalizeJoystickInput(2, -2, 48, 0.14);
  assert.equal(dead.right, 0);
  assert.equal(dead.forward, 0);
  assert.equal(dead.magnitude, 0);

  const diag = normalizeJoystickInput(48, -48, 48, 0.14);
  assert.ok(Math.hypot(diag.right, diag.forward) <= 1.001);
  assert.ok(diag.magnitude > 0.99);
  assert.ok(diag.right > 0.65 && diag.forward > 0.65);
});
