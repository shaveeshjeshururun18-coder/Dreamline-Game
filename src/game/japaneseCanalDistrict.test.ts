import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CANAL_DISTRICT_ORIGIN,
  CANAL_DISTRICT_SPAWN,
  CANAL_INSPECTION_CAMERAS,
  DEFAULT_CANAL_CONFIG,
  applyCanalDistrictTerrainHeight,
  getCanalDistrictFloorHeight,
  getCanalInspectionCameraPose,
  isInCanalWater,
  isInsideCanalDistrict,
  resolveCanalWallCollision,
  runCanalIntegrityAudit,
  sampleCanalCenterline,
  sampleCanalCrossSection,
  validateCanalConfig,
} from './japaneseCanalDistrict';
import { AIRPORT_CENTER } from './airportMetro';
import { DINOSAUR_ISLAND_CENTER } from './dinosaurIsland';
import { GRAND_PRIX_CENTER } from './grandPrixIsland';
import { VOXEL_ISLES_CENTER } from './voxelSkyIsles';

test('Japanese Canal District sits cleanly clear of all existing DREAMLINE landmarks', () => {
  const dAirport = Math.hypot(
    CANAL_DISTRICT_ORIGIN.x - AIRPORT_CENTER.x,
    CANAL_DISTRICT_ORIGIN.z - AIRPORT_CENTER.z
  );
  const dDino = Math.hypot(
    CANAL_DISTRICT_ORIGIN.x - DINOSAUR_ISLAND_CENTER.x,
    CANAL_DISTRICT_ORIGIN.z - DINOSAUR_ISLAND_CENTER.z
  );
  const dGp = Math.hypot(
    CANAL_DISTRICT_ORIGIN.x - GRAND_PRIX_CENTER.x,
    CANAL_DISTRICT_ORIGIN.z - GRAND_PRIX_CENTER.z
  );
  const dVoxel = Math.hypot(
    CANAL_DISTRICT_ORIGIN.x - VOXEL_ISLES_CENTER.x,
    CANAL_DISTRICT_ORIGIN.z - VOXEL_ISLES_CENTER.z
  );

  assert.ok(dAirport > 260, `Expected clear separation from Airport, got ${dAirport}`);
  assert.ok(dDino > 400, `Expected clear separation from Dinosaur Island, got ${dDino}`);
  assert.ok(dGp > 500, `Expected clear separation from Vega GP, got ${dGp}`);
  assert.ok(dVoxel > 140, `Expected clear separation from Vaanam Voxel Isles, got ${dVoxel}`);
});

test('Automated geometry, water containment, spline continuity & rail clearance audit passes', () => {
  const audit = runCanalIntegrityAudit(DEFAULT_CANAL_CONFIG);
  assert.equal(audit.passed, true, `Audit issues: ${audit.issues.join('; ')}`);
  assert.ok(audit.waterStrictlyContained);
  assert.ok(audit.minWallWaterClearanceM >= 0.03);
  assert.ok(audit.railToWallClearanceM >= 1.2);
  assert.ok(audit.platformClearanceM >= 0.9);
  assert.equal(audit.bridgeSpanCoversCanal, true);
  assert.equal(audit.archAlignedWithWaterway, true);
  assert.ok(audit.maxSegmentAngleDeg < 4.5);
});

test('validateCanalConfig clamps invalid/extreme inputs and preserves safe clearances', () => {
  const clamped = validateCanalConfig({
    canalLength: -50,
    waterWidth: 99,
    wallHeight: 0.2,
    wallBatter: -2,
    waterDepth: 50,
    trackOffsetX: 1,
  });
  assert.ok(clamped.canalLength >= 90);
  assert.ok(clamped.waterWidth <= 13);
  assert.ok(clamped.wallHeight >= 2.6);
  assert.ok(clamped.waterDepth < clamped.wallHeight - 1.0);
  assert.ok(clamped.trackOffsetX > clamped.waterWidth * 0.5 + clamped.wallBatter + clamped.wallThickness);

  const audit = runCanalIntegrityAudit(clamped);
  assert.equal(audit.passed, true, `Clamped config should still pass audit: ${audit.issues.join('; ')}`);
});

test('Terrain grading recesses canal basin cleanly below retaining walls while raising outer banks to deckY and keeping spawn dry', () => {
  const s = sampleCanalCenterline(0, DEFAULT_CANAL_CONFIG);
  const cs = sampleCanalCrossSection(0, DEFAULT_CANAL_CONFIG);

  const centerH = applyCanalDistrictTerrainHeight(s.x, s.z, -2.0, DEFAULT_CANAL_CONFIG);
  const eastBankH = applyCanalDistrictTerrainHeight(
    s.x + s.nx * (cs.outerTopHalfW + 22),
    s.z + s.nz * (cs.outerTopHalfW + 22),
    -2.0,
    DEFAULT_CANAL_CONFIG
  );
  const westBankH = applyCanalDistrictTerrainHeight(
    s.x - s.nx * (cs.outerTopHalfW + 22),
    s.z - s.nz * (cs.outerTopHalfW + 22),
    -2.0,
    DEFAULT_CANAL_CONFIG
  );

  assert.ok(centerH <= cs.bedY, `Canal basin should sit at or below ${cs.bedY}, got ${centerH}`);
  assert.ok(Math.abs(eastBankH - DEFAULT_CANAL_CONFIG.deckY) < 0.05);
  assert.ok(Math.abs(westBankH - DEFAULT_CANAL_CONFIG.deckY) < 0.05);

  const spawnWater = isInCanalWater(
    CANAL_DISTRICT_SPAWN.x,
    CANAL_DISTRICT_SPAWN.y,
    CANAL_DISTRICT_SPAWN.z,
    DEFAULT_CANAL_CONFIG
  );
  assert.equal(spawnWater.inWater, false, 'Default spawn must sit dry on the Western promenade');
});

test('Walkable floors cover bridge crossing, elevated station platform, and canal swimming/collision', () => {
  const cfg = DEFAULT_CANAL_CONFIG;
  const sBridge = sampleCanalCenterline(cfg.crossingLocalZ, cfg);
  const bridgeY = getCanalDistrictFloorHeight(sBridge.x, sBridge.z, cfg.deckY, cfg);
  assert.ok(bridgeY !== null && bridgeY > cfg.deckY + 0.2, `Expected elevated bridge deck, got ${bridgeY}`);

  const sPlat = sampleCanalCenterline(12, cfg);
  const csPlat = sampleCanalCrossSection(12, cfg);
  const platX = sPlat.x + sPlat.nx * (csPlat.platformInnerN + 1.5);
  const platZ = sPlat.z + sPlat.nz * (csPlat.platformInnerN + 1.5);
  const platY = getCanalDistrictFloorHeight(platX, platZ, cfg.deckY, cfg);
  assert.ok(
    platY !== null && Math.abs(platY - (cfg.deckY + cfg.platformHeight)) < 0.05,
    `Expected station platform Y, got ${platY}`
  );

  // Inside canal water & collision with inner retaining walls
  const sMid = sampleCanalCenterline(10, cfg);
  const csMid = sampleCanalCrossSection(10, cfg);
  const waterCheck = isInCanalWater(sMid.x, csMid.waterSurfaceY - 0.1, sMid.z, cfg);
  assert.equal(waterCheck.inWater, true);

  // Pushing past inner East wall while down inside canal gets clamped back inside water
  const pushedX = sMid.x + sMid.nx * (csMid.innerWaterHalfW + 2.0);
  const pushedZ = sMid.z + sMid.nz * (csMid.innerWaterHalfW + 2.0);
  const clamped = resolveCanalWallCollision(pushedX, csMid.waterSurfaceY, pushedZ, 0.42, cfg);
  const clampedLateral = (clamped.x - sMid.x) * sMid.nx + (clamped.z - sMid.z) * sMid.nz;
  assert.ok(clampedLateral < csMid.innerWaterHalfW, 'Swimmer must stay contained inside retaining walls');
  assert.equal(isInsideCanalDistrict(sMid.x, sMid.z, 0, cfg), true);
});

test('All 6 inspection camera presets return valid finite poses', () => {
  assert.equal(CANAL_INSPECTION_CAMERAS.length, 6);
  for (const preset of CANAL_INSPECTION_CAMERAS) {
    const pose = getCanalInspectionCameraPose(preset.id, DEFAULT_CANAL_CONFIG);
    if (preset.id === 'player') {
      assert.equal(pose, null);
    } else {
      assert.ok(pose !== null);
      assert.ok(Number.isFinite(pose.pos.x) && Number.isFinite(pose.pos.y) && Number.isFinite(pose.pos.z));
      assert.ok(Number.isFinite(pose.target.x) && Number.isFinite(pose.target.y) && Number.isFinite(pose.target.z));
    }
  }
});
