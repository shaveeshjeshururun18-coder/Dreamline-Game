import * as THREE from 'three';
import {
  ADVENTURE_BRIDGE_BUS_LANE_Z,
  ADVENTURE_BRIDGE_EAST_ATOLL,
  ADVENTURE_BRIDGE_END_X,
  ADVENTURE_BRIDGE_HALF_WIDTH,
  ADVENTURE_BRIDGE_MID_X,
  ADVENTURE_BRIDGE_START_X,
  ADVENTURE_BRIDGE_TOWER_HEIGHTS,
  ADVENTURE_BRIDGE_TOWERS_X,
  ADVENTURE_BRIDGE_TRAIN_LANE_Z,
  ADVENTURE_BRIDGE_Z,
  sampleAdventureBridgeDeckY,
  sampleBridgeExpressBus,
  sampleBridgeExpressTrain,
} from '../game/adventureSkyBridge';
import { groundHeightAt, WATER_LEVEL } from '../game/terrain';

export interface AdventureSkyBridgeWorld {
  group: THREE.Group;
  update: (time: number, lanternStrength: number) => void;
  dispose: () => void;
}

function createBridgeSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 512, 128);
  grad.addColorStop(0, '#1e1b4b');
  grad.addColorStop(0.5, '#7c2d12');
  grad.addColorStop(1, '#1e1b4b');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 128);

  ctx.strokeStyle = '#fbbf24';
  ctx.lineWidth = 5;
  ctx.strokeRect(6, 6, 500, 116);

  ctx.fillStyle = '#fef3c7';
  ctx.font = 'bold 31px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, 48);

  ctx.fillStyle = '#7dd3fc';
  ctx.font = '600 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 256, 88);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the colossal 412m-long, 64m-tall Grand Sky Adventure Suspension Bridge
 * spanning high above Blossom Valley, Kadalkarai Coast, and the 3-Ocean Convergence:
 * - Sculpted timber-and-steel adventure deck with thrilling glass skywalk center panels
 * - 3 monumental crimson-and-gold H-frame suspension towers with X-bracing & aviation beacons
 * - Sweeping parabolic catenary main steel cables (TubeGeometry)
 * - Instanced vertical suspender rods, safety cable railings & golden arch lanterns
 * - Animated fluttering adventure expedition prayer flags along the high sky span
 * - Twin cantilevered mid-span Glass Sky-Lookout Balconies (36.5m above the 3 oceans!)
 * - East Ocean Sky-Atoll circular landing terrace with mooring bollards & lighthouse beacons
 */
export function buildAdventureSkyBridgeWorld(): AdventureSkyBridgeWorld {
  const group = new THREE.Group();
  group.name = 'grand_sky_adventure_bridge';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared PBR Materials
  const towerCrimsonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb93228, roughness: 0.42, metalness: 0.48 })
  );
  const towerGoldMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.36, metalness: 0.62 })
  );
  const darkSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x263242, roughness: 0.48, metalness: 0.65 })
  );
  const cableSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.32, metalness: 0.78 })
  );
  const deckWoodMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8b5e3c, roughness: 0.82, metalness: 0.06 })
  );
  const concreteMat = track(
    new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88, metalness: 0.05 })
  );
  const stoneMat = track(
    new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.9, metalness: 0.04 })
  );
  const glassWalkMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.22,
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.45,
      transparent: true,
      opacity: 0.56,
    })
  );
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffedd5,
      emissive: 0xffa726,
      emissiveIntensity: 0.9,
      roughness: 0.2,
    })
  );
  const beaconRedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff4444,
      emissive: 0xff2222,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );

  const zC = ADVENTURE_BRIDGE_Z;
  const hw = ADVENTURE_BRIDGE_HALF_WIDTH;

  const asphaltMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2d333d, roughness: 0.9, metalness: 0.05 })
  );
  const ballastMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.95, metalness: 0.04 })
  );
  const railSteelMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.24, metalness: 0.88 })
  );
  const roadStripeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.55, metalness: 0.05 })
  );

  // =========================================================================
  // 1. CONTINUOUS MULTI-MODAL BRIDGE DECK:
  //    North Steel Railway Track · Center Glass Skywalk · South Bus Highway
  // =========================================================================
  const SEGMENTS = 78;
  const segLen = (ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X) / SEGMENTS;
  const laneW = 4.6; // Generous 4.6m North Railway Bed + 4.6m South Bus Highway flanking the 2.5m Glass Skywalk!

  const railBedGeo = track(new THREE.BoxGeometry(segLen + 0.14, 0.52, laneW));
  const busRoadGeo = track(new THREE.BoxGeometry(segLen + 0.14, 0.52, laneW));
  const steelRailGeo = track(new THREE.BoxGeometry(segLen + 0.16, 0.14, 0.11));
  const roadDashGeo = track(new THREE.BoxGeometry(segLen * 0.52, 0.03, 0.16));
  const glassPanelGeo = track(new THREE.BoxGeometry(segLen + 0.08, 0.18, 2.55));
  const kerbGeo = track(new THREE.BoxGeometry(segLen + 0.14, 0.22, 0.24));
  const girderGeo = track(new THREE.BoxGeometry(segLen + 0.16, 1.35, 0.42));
  const crossBeamGeo = track(new THREE.BoxGeometry(0.45, 0.65, hw * 2 + 0.4));
  const postGeo = track(new THREE.CylinderGeometry(0.08, 0.09, 1.48, 6));
  const railBarGeo = track(new THREE.BoxGeometry(segLen + 0.12, 0.11, 0.11));

  const railBedInst = new THREE.InstancedMesh(railBedGeo, ballastMat, SEGMENTS);
  const busRoadInst = new THREE.InstancedMesh(busRoadGeo, asphaltMat, SEGMENTS);
  const steelRailInst = new THREE.InstancedMesh(steelRailGeo, railSteelMat, SEGMENTS * 2);
  const roadDashInst = new THREE.InstancedMesh(roadDashGeo, roadStripeMat, SEGMENTS);
  const kerbInst = new THREE.InstancedMesh(kerbGeo, towerGoldMat, SEGMENTS * 2);
  const glassInst = new THREE.InstancedMesh(glassPanelGeo, glassWalkMat, SEGMENTS);
  const girderInst = new THREE.InstancedMesh(girderGeo, darkSteelMat, SEGMENTS * 2);
  const crossBeamInst = new THREE.InstancedMesh(crossBeamGeo, darkSteelMat, SEGMENTS + 1);
  const postInst = new THREE.InstancedMesh(postGeo, towerCrimsonMat, (SEGMENTS + 1) * 2);
  const topRailInst = new THREE.InstancedMesh(railBarGeo, towerGoldMat, SEGMENTS * 2);
  const midRailInst = new THREE.InstancedMesh(railBarGeo, cableSteelMat, SEGMENTS * 2);

  // Timber railway sleepers & overhead catenary masts along the entire 412m North Rail Track
  const SLEEPER_COUNT = 220;
  const sleeperGeo = track(new THREE.BoxGeometry(0.28, 0.09, 2.35));
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, deckWoodMat, SLEEPER_COUNT);
  const CATENARY_COUNT = 24;
  const catMastGeo = track(new THREE.CylinderGeometry(0.09, 0.11, 6.2, 6));
  const catArmGeo = track(new THREE.BoxGeometry(0.14, 0.12, 3.2));
  const catMastInst = new THREE.InstancedMesh(catMastGeo, darkSteelMat, CATENARY_COUNT);
  const catArmInst = new THREE.InstancedMesh(catArmGeo, cableSteelMat, CATENARY_COUNT);

  const dummy = new THREE.Object3D();
  let steelRailIdx = 0;
  let kerbIdx = 0;
  let girderIdx = 0;
  let postIdx = 0;
  let railIdx = 0;

  for (let i = 0; i < SEGMENTS; i++) {
    const x0 = ADVENTURE_BRIDGE_START_X + i * segLen;
    const x1 = x0 + segLen;
    const xm = (x0 + x1) * 0.5;
    const y0 = sampleAdventureBridgeDeckY(x0);
    const y1 = sampleAdventureBridgeDeckY(x1);
    const ym = (y0 + y1) * 0.5;
    const slope = Math.atan2(y1 - y0, segLen);
    const stretch = Math.hypot(segLen, y1 - y0) / segLen;

    // North Lane: Dedicated Railway Ballast Deck + Twin Steel Rails (z = ADVENTURE_BRIDGE_TRAIN_LANE_Z)
    dummy.position.set(xm, ym - 0.26, ADVENTURE_BRIDGE_TRAIN_LANE_Z);
    dummy.rotation.set(0, 0, slope);
    dummy.scale.set(stretch, 1, 1);
    dummy.updateMatrix();
    railBedInst.setMatrixAt(i, dummy.matrix);

    for (const rOff of [-0.74, 0.74]) {
      dummy.position.set(xm, ym + 0.07, ADVENTURE_BRIDGE_TRAIN_LANE_Z + rOff);
      dummy.rotation.set(0, 0, slope);
      dummy.scale.set(stretch, 1, 1);
      dummy.updateMatrix();
      steelRailInst.setMatrixAt(steelRailIdx++, dummy.matrix);
    }

    // South Lane: Dedicated Charcoal Asphalt Bus & Vehicle Highway + Dashed Yellow Centerline
    dummy.position.set(xm, ym - 0.26, ADVENTURE_BRIDGE_BUS_LANE_Z);
    dummy.rotation.set(0, 0, slope);
    dummy.scale.set(stretch, 1, 1);
    dummy.updateMatrix();
    busRoadInst.setMatrixAt(i, dummy.matrix);

    dummy.position.set(xm, ym + 0.02, ADVENTURE_BRIDGE_BUS_LANE_Z);
    dummy.rotation.set(0, 0, slope);
    dummy.scale.set(stretch, 1, 1);
    dummy.updateMatrix();
    roadDashInst.setMatrixAt(i, dummy.matrix);

    // Safety kerbs separating Center Glass Skywalk from Train & Bus lanes + Outer Girders & Guardrails
    for (const side of [-1, 1]) {
      dummy.position.set(xm, ym + 0.1, zC + side * 1.38);
      dummy.rotation.set(0, 0, slope);
      dummy.scale.set(stretch, 1, 1);
      dummy.updateMatrix();
      kerbInst.setMatrixAt(kerbIdx++, dummy.matrix);

      // Deep structural box girders under both edges
      dummy.position.set(xm, ym - 0.92, zC + side * (hw - 0.28));
      dummy.rotation.set(0, 0, slope);
      dummy.scale.set(stretch, 1, 1);
      dummy.updateMatrix();
      girderInst.setMatrixAt(girderIdx++, dummy.matrix);

      // Leave open walkthrough onto the twin mid-span glass lookout balconies!
      const isLookoutGap = Math.abs(xm - ADVENTURE_BRIDGE_MID_X) < 8.5;
      if (isLookoutGap) {
        dummy.scale.set(0.001, 0.001, 0.001);
        dummy.updateMatrix();
        topRailInst.setMatrixAt(railIdx, dummy.matrix);
        midRailInst.setMatrixAt(railIdx, dummy.matrix);
        railIdx++;
      } else {
        dummy.position.set(xm, ym + 1.32, zC + side * (hw - 0.14));
        dummy.rotation.set(0, 0, slope);
        dummy.scale.set(stretch, 1, 1);
        dummy.updateMatrix();
        topRailInst.setMatrixAt(railIdx, dummy.matrix);

        dummy.position.set(xm, ym + 0.72, zC + side * (hw - 0.14));
        dummy.updateMatrix();
        midRailInst.setMatrixAt(railIdx, dummy.matrix);
        railIdx++;
      }
    }

    // Thrilling translucent crystal glass skywalk strip down the center!
    dummy.position.set(xm, ym - 0.09, zC);
    dummy.rotation.set(0, 0, slope);
    dummy.scale.set(stretch, 1, 1);
    dummy.updateMatrix();
    glassInst.setMatrixAt(i, dummy.matrix);
  }

  // Timber railway sleepers along the North Rail Track
  for (let s = 0; s < SLEEPER_COUNT; s++) {
    const sx =
      ADVENTURE_BRIDGE_START_X +
      1.2 +
      (s / (SLEEPER_COUNT - 1)) * (ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X - 2.4);
    const sy = sampleAdventureBridgeDeckY(sx);
    const sl = Math.atan2(
      sampleAdventureBridgeDeckY(sx + 0.5) - sampleAdventureBridgeDeckY(sx - 0.5),
      1.0
    );
    dummy.position.set(sx, sy + 0.02, ADVENTURE_BRIDGE_TRAIN_LANE_Z);
    dummy.rotation.set(0, 0, sl);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(s, dummy.matrix);
  }

  // Overhead electric catenary masts for the Sky Bridge Express Train
  const catWirePts: THREE.Vector3[] = [];
  for (let c = 0; c < CATENARY_COUNT; c++) {
    const cx =
      ADVENTURE_BRIDGE_START_X +
      6 +
      (c / (CATENARY_COUNT - 1)) * (ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X - 12);
    const cy = sampleAdventureBridgeDeckY(cx);
    dummy.position.set(cx, cy + 3.1, ADVENTURE_BRIDGE_TRAIN_LANE_Z - 2.1);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    catMastInst.setMatrixAt(c, dummy.matrix);

    dummy.position.set(cx, cy + 5.75, ADVENTURE_BRIDGE_TRAIN_LANE_Z - 0.65);
    dummy.updateMatrix();
    catArmInst.setMatrixAt(c, dummy.matrix);
    catWirePts.push(new THREE.Vector3(cx, cy + 5.55, ADVENTURE_BRIDGE_TRAIN_LANE_Z));
  }
  const catWireMesh = new THREE.Mesh(
    track(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(catWirePts), 84, 0.045, 5, false)),
    cableSteelMat
  );
  group.add(catWireMesh);

  // Cross-beams & guardrail posts at segment nodes
  for (let i = 0; i <= SEGMENTS; i++) {
    const xn = ADVENTURE_BRIDGE_START_X + i * segLen;
    const yn = sampleAdventureBridgeDeckY(xn);

    dummy.position.set(xn, yn - 0.75, zC);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    crossBeamInst.setMatrixAt(i, dummy.matrix);

    const isLookoutGap = Math.abs(xn - ADVENTURE_BRIDGE_MID_X) < 8.2;
    for (const side of [-1, 1]) {
      if (isLookoutGap) {
        dummy.scale.set(0.001, 0.001, 0.001);
      } else {
        dummy.position.set(xn, yn + 0.72, zC + side * (hw - 0.14));
        dummy.rotation.set(0, 0, 0);
        dummy.scale.set(1, 1, 1);
      }
      dummy.updateMatrix();
      postInst.setMatrixAt(postIdx++, dummy.matrix);
    }
  }

  for (const inst of [
    railBedInst,
    busRoadInst,
    steelRailInst,
    roadDashInst,
    sleeperInst,
    catMastInst,
    catArmInst,
    kerbInst,
    glassInst,
    girderInst,
    crossBeamInst,
    postInst,
    topRailInst,
    midRailInst,
  ]) {
    inst.instanceMatrix.needsUpdate = true;
    group.add(inst);
  }

  // =========================================================================
  // 2. 3 MONUMENTAL SUSPENSION PYLON TOWERS (58m / 64m / 58m TALL!)
  // =========================================================================
  const beaconMeshes: THREE.Mesh[] = [];
  const towerSaddlePts: Array<{ x: number; topY: number }> = [];

  for (let t = 0; t < ADVENTURE_BRIDGE_TOWERS_X.length; t++) {
    const tx = ADVENTURE_BRIDGE_TOWERS_X[t];
    const topY = ADVENTURE_BRIDGE_TOWER_HEIGHTS[t];
    const deckY = sampleAdventureBridgeDeckY(tx);
    const groundY = Math.min(WATER_LEVEL - 4.0, groundHeightAt(tx, zC) - 2.0);
    const colH = topY - groundY;
    const colCenterY = groundY + colH * 0.5;
    towerSaddlePts.push({ x: tx, topY: topY - 1.2 });

    const towerGroup = new THREE.Group();

    // Concrete marine caisson base pier
    const caissonH = Math.max(4.5, WATER_LEVEL + 3.2 - groundY);
    const caisson = new THREE.Mesh(
      track(new THREE.BoxGeometry(5.6, caissonH, hw * 2 + 5.2)),
      concreteMat
    );
    caisson.position.set(tx, groundY + caissonH * 0.5, zC);
    towerGroup.add(caisson);

    // Twin towering crimson steel legs + golden crown finials + aviation beacons
    for (const side of [-1, 1]) {
      const legZ = zC + side * (hw + 0.85);
      const leg = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.1, colH, 1.9)),
        towerCrimsonMat
      );
      leg.position.set(tx, colCenterY, legZ);
      towerGroup.add(leg);

      // Decorative vertical gold trim ribs
      const rib = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.26, colH * 0.92, 0.35)),
        towerGoldMat
      );
      rib.position.set(tx, colCenterY + 1.0, legZ);
      towerGroup.add(rib);

      // Golden cable saddle housing + spire pinnacle
      const saddle = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.9, 1.8, 2.5)),
        towerGoldMat
      );
      saddle.position.set(tx, topY, legZ);
      towerGroup.add(saddle);

      const spire = new THREE.Mesh(
        track(new THREE.ConeGeometry(0.65, 4.2, 8)),
        towerGoldMat
      );
      spire.position.set(tx, topY + 3.0, legZ);
      towerGroup.add(spire);

      const beacon = new THREE.Mesh(track(new THREE.SphereGeometry(0.45, 8, 8)), beaconRedMat);
      beacon.position.set(tx, topY + 5.3, legZ);
      towerGroup.add(beacon);
      beaconMeshes.push(beacon);
    }

    // Horizontal portal struts & dramatic diagonal X-bracing above and below deck
    const strutHeights = [deckY - 1.2, deckY + 9.5, topY - 8.0, topY - 1.6];
    const spanZ = (hw + 0.85) * 2;
    for (const sy of strutHeights) {
      const strut = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.75, 1.6, spanZ)),
        towerCrimsonMat
      );
      strut.position.set(tx, sy, zC);
      towerGroup.add(strut);
    }

    // Upper X-brace cross-steel between deck+9.5 and topY-1.6
    const braceMidY = (deckY + 9.5 + (topY - 1.6)) * 0.5;
    const braceH = topY - 1.6 - (deckY + 9.5);
    const diagLen = Math.hypot(spanZ - 1.4, braceH);
    const diagAngle = Math.atan2(braceH, spanZ - 1.4);
    for (const dir of [-1, 1]) {
      const brace = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.65, 0.65, diagLen)),
        towerGoldMat
      );
      brace.position.set(tx, braceMidY, zC);
      brace.rotation.x = dir * diagAngle;
      towerGroup.add(brace);
    }

    group.add(towerGroup);
  }

  // Supporting concrete approach piers under West & East climbing ramps
  for (const px of [-46, -18, 286, 314]) {
    const py = sampleAdventureBridgeDeckY(px);
    const gY = Math.min(WATER_LEVEL - 3.5, groundHeightAt(px, zC) - 2.0);
    const pH = py - 0.8 - gY;
    if (pH > 1.2) {
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.75, 1.05, pH, 10)),
          concreteMat
        );
        pier.position.set(px, gY + pH * 0.5, zC + side * (hw - 0.8));
        group.add(pier);
      }
      const cap = new THREE.Mesh(
        track(new THREE.BoxGeometry(2.1, 1.1, hw * 2 + 0.6)),
        darkSteelMat
      );
      cap.position.set(px, py - 1.25, zC);
      group.add(cap);
    }
  }

  // =========================================================================
  // 3. SWEEPING PARABOLIC MAIN SUSPENSION CABLES & INSTANCED VERTICAL HANGERS
  // =========================================================================
  const evalMainCableY = (x: number): number => {
    const [t0, t1, t2] = towerSaddlePts;
    const westAnchorY = sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_START_X) + 4.5;
    const eastAnchorY = sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_END_X) + 4.5;

    if (x <= t0.x) {
      const u = (x - ADVENTURE_BRIDGE_START_X) / (t0.x - ADVENTURE_BRIDGE_START_X);
      const sag = Math.sin(u * Math.PI) * 5.2;
      return westAnchorY * (1 - u) + t0.topY * u - sag;
    }
    if (x <= t1.x) {
      const u = (x - t0.x) / (t1.x - t0.x);
      const sag = 4 * u * (1 - u) * 18.5;
      return t0.topY * (1 - u) + t1.topY * u - sag;
    }
    if (x <= t2.x) {
      const u = (x - t1.x) / (t2.x - t1.x);
      const sag = 4 * u * (1 - u) * 18.5;
      return t1.topY * (1 - u) + t2.topY * u - sag;
    }
    const u = (x - t2.x) / (ADVENTURE_BRIDGE_END_X - t2.x);
    const sag = Math.sin(u * Math.PI) * 5.2;
    return t2.topY * (1 - u) + eastAnchorY * u - sag;
  };

  for (const side of [-1, 1]) {
    const cableZ = zC + side * (hw + 0.85);
    const pts: THREE.Vector3[] = [];
    const SAMPLES = 84;
    for (let i = 0; i <= SAMPLES; i++) {
      const x =
        ADVENTURE_BRIDGE_START_X +
        (i / SAMPLES) * (ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X);
      pts.push(new THREE.Vector3(x, evalMainCableY(x), cableZ));
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    const cableTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(curve, 110, 0.34, 8, false)),
      cableSteelMat
    );
    group.add(cableTube);
  }

  // Instanced Vertical Steel Suspender Cables every 7.5m along both sides
  const hangerXs: number[] = [];
  for (let x = ADVENTURE_BRIDGE_START_X + 10; x <= ADVENTURE_BRIDGE_END_X - 10; x += 7.5) {
    // Skip right on top of the 3 main tower columns
    if (ADVENTURE_BRIDGE_TOWERS_X.some((tx) => Math.abs(tx - x) < 3.0)) continue;
    hangerXs.push(x);
  }
  const hangerGeo = track(new THREE.CylinderGeometry(0.065, 0.065, 1.0, 5));
  const hangerInst = new THREE.InstancedMesh(hangerGeo, cableSteelMat, hangerXs.length * 2);
  let hIdx = 0;
  for (const hx of hangerXs) {
    const botY = sampleAdventureBridgeDeckY(hx) - 0.2;
    const topY = evalMainCableY(hx);
    const hLen = Math.max(0.5, topY - botY);
    for (const side of [-1, 1]) {
      dummy.position.set(hx, botY + hLen * 0.5, zC + side * (hw + 0.45));
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, hLen, 1);
      dummy.updateMatrix();
      hangerInst.setMatrixAt(hIdx++, dummy.matrix);
    }
  }
  hangerInst.instanceMatrix.needsUpdate = true;
  group.add(hangerInst);

  // =========================================================================
  // 4. CANTILEVERED MID-SPAN GLASS SKY-LOOKOUT BALCONIES (36.5m HIGH!)
  // =========================================================================
  const midY = sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_MID_X);
  for (const side of [-1, 1]) {
    const balcGroup = new THREE.Group();
    balcGroup.position.set(ADVENTURE_BRIDGE_MID_X, midY, zC + side * (hw + 1.8));

    // Steel rim frame + thrilling crystal-glass viewing disc
    const glassFloor = new THREE.Mesh(
      track(new THREE.CylinderGeometry(5.6, 5.6, 0.2, 24)),
      glassWalkMat
    );
    glassFloor.position.y = -0.1;
    balcGroup.add(glassFloor);

    const rimRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.65, 0.22, 10, 28)),
      towerGoldMat
    );
    rimRing.rotation.x = Math.PI * 0.5;
    rimRing.position.y = -0.05;
    balcGroup.add(rimRing);

    const railRing = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.5, 0.1, 8, 28, Math.PI)),
      towerCrimsonMat
    );
    railRing.rotation.x = Math.PI * 0.5;
    railRing.rotation.z = side > 0 ? 0 : Math.PI;
    railRing.position.y = 1.25;
    balcGroup.add(railRing);

    // Scenic Brass Observation Telescope pointing out across the 3 Oceans!
    const ped = new THREE.Mesh(track(new THREE.CylinderGeometry(0.14, 0.22, 1.35, 8)), darkSteelMat);
    ped.position.set(0, 0.68, side * 3.8);
    const scope = new THREE.Mesh(track(new THREE.CylinderGeometry(0.12, 0.16, 0.95, 10)), towerGoldMat);
    scope.rotation.x = Math.PI * 0.5 - side * 0.18;
    scope.position.set(0, 1.42, side * 3.9);
    balcGroup.add(ped, scope);

    group.add(balcGroup);
  }

  // =========================================================================
  // 5. ANIMATED FLUTTERING EXPEDITION ADVENTURE FLAGS + GOLDEN ARCH LANTERNS
  // =========================================================================
  const flagPalette = [0xef4444, 0xf59e0b, 0x06b6d4, 0x22c55e, 0xf8fafc];
  const flagGeo = track(new THREE.ConeGeometry(0.55, 1.25, 3));
  flagGeo.rotateZ(Math.PI);
  const flagCount = 96;
  const flagInst = new THREE.InstancedMesh(
    flagGeo,
    track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, side: THREE.DoubleSide })),
    flagCount
  );
  const flagBaseData: Array<{ x: number; y: number; z: number; phase: number }> = [];
  const tmpColor = new THREE.Color();
  for (let i = 0; i < flagCount; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const frac = Math.floor(i / 2) / (flagCount / 2 - 1);
    const fx = ADVENTURE_BRIDGE_START_X + 26 + frac * (ADVENTURE_BRIDGE_END_X - ADVENTURE_BRIDGE_START_X - 52);
    const fy = sampleAdventureBridgeDeckY(fx) + 3.4 + Math.sin(frac * Math.PI * 6) * 0.55;
    const fz = zC + side * (hw - 0.15);
    flagBaseData.push({ x: fx, y: fy, z: fz, phase: i * 0.62 });
    tmpColor.setHex(flagPalette[i % flagPalette.length]);
    flagInst.setColorAt(i, tmpColor);

    dummy.position.set(fx, fy, fz);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    flagInst.setMatrixAt(i, dummy.matrix);
  }
  flagInst.instanceMatrix.needsUpdate = true;
  if (flagInst.instanceColor) flagInst.instanceColor.needsUpdate = true;
  group.add(flagInst);

  // Warm Golden Lantern Globes along both bridge parapets (every 18m)
  const lanternXs: number[] = [];
  for (let x = ADVENTURE_BRIDGE_START_X + 8; x <= ADVENTURE_BRIDGE_END_X - 8; x += 18) {
    lanternXs.push(x);
  }
  const lanternPostGeo = track(new THREE.CylinderGeometry(0.08, 0.11, 2.8, 6));
  const lanternGlobeGeo = track(new THREE.SphereGeometry(0.32, 8, 8));
  const lanternPostInst = new THREE.InstancedMesh(lanternPostGeo, darkSteelMat, lanternXs.length * 2);
  const lanternGlobeInst = new THREE.InstancedMesh(lanternGlobeGeo, lanternGlowMat, lanternXs.length * 2);
  let lIdx = 0;
  for (const lx of lanternXs) {
    const ly = sampleAdventureBridgeDeckY(lx);
    for (const side of [-1, 1]) {
      const lz = zC + side * (hw - 0.18);
      dummy.position.set(lx, ly + 2.1, lz);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      lanternPostInst.setMatrixAt(lIdx, dummy.matrix);

      dummy.position.set(lx, ly + 3.65, lz);
      dummy.updateMatrix();
      lanternGlobeInst.setMatrixAt(lIdx, dummy.matrix);
      lIdx++;
    }
  }
  lanternPostInst.instanceMatrix.needsUpdate = true;
  lanternGlobeInst.instanceMatrix.needsUpdate = true;
  group.add(lanternPostInst, lanternGlobeInst);

  // =========================================================================
  // 6. WEST GRAND ENTRY ARCH GATEWAY & EAST OCEAN SKY-ATOLL LANDING PLATFORM
  // =========================================================================
  const westY = sampleAdventureBridgeDeckY(ADVENTURE_BRIDGE_START_X + 2);
  const archGroup = new THREE.Group();
  archGroup.position.set(ADVENTURE_BRIDGE_START_X + 2, westY, zC);
  for (const side of [-1, 1]) {
    const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(1.6, 8.8, 1.6)), towerCrimsonMat);
    pillar.position.set(0, 4.4, side * (hw + 0.5));
    const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.95, 10, 8)), towerGoldMat);
    cap.position.set(0, 9.2, side * (hw + 0.5));
    archGroup.add(pillar, cap);
  }
  const beam = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.6, hw * 2 + 2.4)), towerCrimsonMat);
  beam.position.set(0, 8.2, 0);
  archGroup.add(beam);

  const signTex = track(
    createBridgeSignTexture('GRAND SKY EXPRESS BRIDGE', 'TRAIN · BUS · 36.5m SKYWALK OVER 3 OCEANS')
  );
  const signMat = track(
    new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide })
  );
  const signBoard = new THREE.Mesh(track(new THREE.PlaneGeometry(11.4, 2.45)), signMat);
  signBoard.rotation.y = -Math.PI * 0.5;
  signBoard.position.set(-0.85, 8.2, 0);
  archGroup.add(signBoard);
  group.add(archGroup);

  // East Ocean Sky-Atoll Landing Terrace at (348, 66) right inside the 3-Ocean Convergence!
  const atoll = ADVENTURE_BRIDGE_EAST_ATOLL;
  const atollGroup = new THREE.Group();
  atollGroup.position.set(atoll.x, 0, atoll.z);

  const atollBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(atoll.radius, atoll.radius + 5.5, 19.5, 28)),
    stoneMat
  );
  atollBase.position.y = atoll.deckY - 9.75;
  atollGroup.add(atollBase);

  const atollDeck = new THREE.Mesh(
    track(new THREE.CylinderGeometry(atoll.radius - 0.3, atoll.radius, 0.55, 28)),
    concreteMat
  );
  atollDeck.position.y = atoll.deckY - 0.26;
  atollGroup.add(atollDeck);

  const compassCenter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.2, 5.2, 0.08, 24)),
    towerGoldMat
  );
  compassCenter.position.y = atoll.deckY + 0.03;
  atollGroup.add(compassCenter);

  // Perimeter bollards & warm beacons around the East Ocean Sky-Atoll (leaving west bridge mouth open!)
  for (let b = 0; b < 14; b++) {
    const ang = (b / 14) * Math.PI * 2;
    if (Math.abs(Math.atan2(Math.sin(ang - Math.PI), Math.cos(ang - Math.PI))) < 0.48) continue;
    const bx = Math.cos(ang) * (atoll.radius - 1.1);
    const bz = Math.sin(ang) * (atoll.radius - 1.1);
    const bollard = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.3, 1.35, 8)), towerCrimsonMat);
    bollard.position.set(bx, atoll.deckY + 0.68, bz);
    const bulb = new THREE.Mesh(track(new THREE.SphereGeometry(0.26, 8, 8)), lanternGlowMat);
    bulb.position.set(bx, atoll.deckY + 1.5, bz);
    atollGroup.add(bollard, bulb);
  }
  group.add(atollGroup);

  // =========================================================================
  // 7. LIVE 3-CAR SKY BRIDGE EXPRESS TRAIN (NORTH STEEL RAILWAY TRACK)
  // =========================================================================
  const trainBodyMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.34, metalness: 0.52 })
  );
  const trainCreamMat = track(
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.38, metalness: 0.25 })
  );
  const trainRoofMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.5 })
  );
  const transitWinMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xffc857,
      emissiveIntensity: 0.75,
      roughness: 0.16,
      metalness: 0.2,
    })
  );
  const headlightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfffbeb,
      emissiveIntensity: 2.2,
      roughness: 0.15,
    })
  );
  const taillightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff3b30,
      emissive: 0xff2222,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x18181b, roughness: 0.88, metalness: 0.08 })
  );

  const carBodyGeo = track(new THREE.BoxGeometry(9.8, 2.55, 2.38));
  const carStripeGeo = track(new THREE.BoxGeometry(9.86, 0.34, 2.42));
  const carRoofGeo = track(new THREE.BoxGeometry(9.6, 0.28, 2.15));
  const carWinGeo = track(new THREE.BoxGeometry(1.18, 0.86, 2.44));
  const bogieGeo = track(new THREE.BoxGeometry(2.1, 0.44, 1.9));
  const bogieWheelGeo = track(new THREE.CylinderGeometry(0.36, 0.36, 1.88, 10));
  bogieWheelGeo.rotateX(Math.PI * 0.5);

  const trainCarOffsets = [10.6, 0, -10.6] as const;
  const trainCars: Array<{ pivot: THREE.Group; body: THREE.Group; offset: number }> = [];

  for (let ci = 0; ci < trainCarOffsets.length; ci++) {
    const pivot = new THREE.Group();
    const body = new THREE.Group();
    pivot.add(body);

    // Lower sapphire hull + cream upper stripe + gold waist ribbon + rounded roof
    const mainBody = new THREE.Mesh(carBodyGeo, trainBodyMat);
    mainBody.position.y = 1.92;
    const upperBand = new THREE.Mesh(track(new THREE.BoxGeometry(9.84, 1.15, 2.4)), trainCreamMat);
    upperBand.position.y = 2.42;
    const goldStripe = new THREE.Mesh(carStripeGeo, towerGoldMat);
    goldStripe.position.y = 1.56;
    const roof = new THREE.Mesh(carRoofGeo, trainRoofMat);
    roof.position.y = 3.32;
    body.add(mainBody, upperBand, goldStripe, roof);

    // Panoramic warm passenger windows along both sides
    for (let w = -3.6; w <= 3.61; w += 1.8) {
      const win = new THREE.Mesh(carWinGeo, transitWinMat);
      win.position.set(w, 2.46, 0);
      body.add(win);
    }

    // Dual rail bogies & steel wheels resting cleanly on top of the steel rails (y = 0.14)
    for (const bx of [-3.1, 3.1]) {
      const bogie = new THREE.Mesh(bogieGeo, darkSteelMat);
      bogie.position.set(bx, 0.56, 0);
      body.add(bogie);
      for (const wx of [-0.62, 0.62]) {
        const wheel = new THREE.Mesh(bogieWheelGeo, railSteelMat);
        wheel.position.set(bx + wx, 0.46, 0);
        body.add(wheel);
      }
    }

    // Center car roof pantograph reaching up toward overhead catenary contact wire!
    if (ci === 1) {
      const pantoL = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.95, 0.1)), towerGoldMat);
      pantoL.position.set(-0.4, 4.35, 0);
      pantoL.rotation.z = -0.35;
      const pantoR = new THREE.Mesh(track(new THREE.BoxGeometry(0.1, 1.95, 0.1)), towerGoldMat);
      pantoR.position.set(0.4, 4.35, 0);
      pantoR.rotation.z = 0.35;
      const pantoBar = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.1, 1.55)), railSteelMat);
      pantoBar.position.set(0, 5.26, 0);
      body.add(pantoL, pantoR, pantoBar);
    }

    // Aerodynamic sloped nose & headlights on Lead (ci=0) and Rear (ci=2) cabs
    if (ci === 0 || ci === 2) {
      const noseDir = ci === 0 ? 1 : -1;
      const nose = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 2.35, 2.32)), trainBodyMat);
      nose.position.set(noseDir * 5.25, 1.82, 0);
      nose.rotation.z = -noseDir * 0.22;
      const cabGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.25, 0.96, 1.98)), transitWinMat);
      cabGlass.position.set(noseDir * 5.65, 2.48, 0);
      cabGlass.rotation.z = -noseDir * 0.22;
      body.add(nose, cabGlass);

      for (const hz of [-0.72, 0.72]) {
        const lamp = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.19, 8, 8)),
          ci === 0 ? headlightMat : taillightMat
        );
        lamp.position.set(noseDir * 5.84, 1.38, hz);
        body.add(lamp);
      }
    }

    group.add(pivot);
    trainCars.push({ pivot, body, offset: trainCarOffsets[ci] });
  }

  // =========================================================================
  // 8. LIVE DREAMLINE SKY BRIDGE EXPRESS BUS (SOUTH ROADWAY HIGHWAY LANE)
  // =========================================================================
  const busCrimsonMat = track(
    new THREE.MeshStandardMaterial({ color: 0xc82333, roughness: 0.42, metalness: 0.22 })
  );
  const busCreamMat = track(
    new THREE.MeshStandardMaterial({ color: 0xfaf3e0, roughness: 0.46, metalness: 0.14 })
  );
  const busPivot = new THREE.Group();
  const busBodyGroup = new THREE.Group();
  busPivot.add(busBodyGroup);

  const busLower = new THREE.Mesh(track(new THREE.BoxGeometry(9.2, 1.25, 2.32)), busCrimsonMat);
  busLower.position.y = 1.15;
  const busUpper = new THREE.Mesh(track(new THREE.BoxGeometry(9.1, 1.38, 2.28)), busCreamMat);
  busUpper.position.y = 2.42;
  const busRoof = new THREE.Mesh(track(new THREE.BoxGeometry(8.9, 0.22, 2.15)), busCrimsonMat);
  busRoof.position.y = 3.18;
  const busAcPod = new THREE.Mesh(track(new THREE.BoxGeometry(2.8, 0.28, 1.35)), trainCreamMat);
  busAcPod.position.set(-0.3, 3.38, 0);
  const busStripe = new THREE.Mesh(track(new THREE.BoxGeometry(9.25, 0.18, 2.36)), towerGoldMat);
  busStripe.position.y = 1.72;
  busBodyGroup.add(busLower, busUpper, busRoof, busAcPod, busStripe);

  // Panoramic coach side windows + wide front windshield
  const busSideWinGeo = track(new THREE.BoxGeometry(1.15, 0.92, 2.34));
  for (let wx = -3.3; wx <= 3.31; wx += 1.65) {
    const win = new THREE.Mesh(busSideWinGeo, transitWinMat);
    win.position.set(wx, 2.42, 0);
    busBodyGroup.add(win);
  }
  const busFrontGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.18, 1.12, 2.02)), transitWinMat);
  busFrontGlass.position.set(4.54, 2.32, 0);
  const busDestBoard = new THREE.Mesh(track(new THREE.BoxGeometry(0.16, 0.28, 1.55)), headlightMat);
  busDestBoard.position.set(4.58, 2.98, 0);
  busBodyGroup.add(busFrontGlass, busDestBoard);

  // Front headlights & rear taillights
  for (const lz of [-0.78, 0.78]) {
    const hl = new THREE.Mesh(track(new THREE.SphereGeometry(0.16, 8, 8)), headlightMat);
    hl.position.set(4.62, 1.04, lz);
    const tl = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.24, 0.34)), taillightMat);
    tl.position.set(-4.62, 1.08, lz);
    busBodyGroup.add(hl, tl);
  }

  // 4 rotating rubber bus wheels with silver hubs
  const busWheels: THREE.Mesh[] = [];
  const busWheelGeo = track(new THREE.CylinderGeometry(0.46, 0.46, 0.32, 12));
  busWheelGeo.rotateX(Math.PI * 0.5);
  for (const wx of [-2.85, 2.85]) {
    for (const wz of [-1.12, 1.12]) {
      const wheel = new THREE.Mesh(busWheelGeo, tireMat);
      wheel.position.set(wx, 0.48, wz);
      busBodyGroup.add(wheel);
      busWheels.push(wheel);
    }
  }
  group.add(busPivot);

  // =========================================================================
  // ANIMATION LOOP (Zero-GC Sky Train + Sky Bus + fluttering flags + beacons)
  // =========================================================================
  let lastFlagUpdate = -1;
  let busWheelSpin = 0;
  let lastUpdateTime = 0;
  const update = (time: number, lanternStrength: number) => {
    const dt = Math.min(0.08, Math.max(0, time - lastUpdateTime));
    lastUpdateTime = time;

    lanternGlowMat.emissiveIntensity = 0.45 + lanternStrength * 1.95;
    transitWinMat.emissiveIntensity = 0.35 + lanternStrength * 1.45;
    headlightMat.emissiveIntensity = 1.2 + lanternStrength * 2.2;
    const pulse = 0.65 + 0.35 * Math.sin(time * 3.8);
    beaconRedMat.emissiveIntensity = 1.4 + pulse * 1.8;

    // 1. Animate 3-Car Sky Bridge Express Train climbing/gliding along North Steel Railway Track
    for (let ci = 0; ci < trainCars.length; ci++) {
      const car = trainCars[ci];
      const pose = sampleBridgeExpressTrain(time, car.offset);
      car.pivot.position.set(pose.x, pose.y + 0.04, pose.z);
      car.pivot.rotation.z = pose.slope;
      car.body.rotation.y = pose.direction === 1 ? 0 : Math.PI;
    }

    // 2. Animate Dreamline Sky Bridge Express Bus cruising along South Roadway Highway Lane
    const busPose = sampleBridgeExpressBus(time);
    busPivot.position.set(busPose.x, busPose.y + 0.02, busPose.z);
    busPivot.rotation.z = busPose.slope;
    busBodyGroup.rotation.y = busPose.direction === 1 ? 0 : Math.PI;
    busWheelSpin -= (busPose.speedMps * dt) / 0.46;
    for (let wi = 0; wi < busWheels.length; wi++) {
      busWheels[wi].rotation.z = busWheelSpin;
    }

    // 3. Update fluttering adventure prayer flags at ~24Hz for silky-smooth, zero-overhead motion
    if (time - lastFlagUpdate >= 0.04) {
      lastFlagUpdate = time;
      for (let i = 0; i < flagBaseData.length; i++) {
        const f = flagBaseData[i];
        const flutter = Math.sin(time * 4.4 + f.phase) * 0.28 + Math.cos(time * 7.1 + f.phase * 1.7) * 0.12;
        dummy.position.set(f.x, f.y, f.z);
        dummy.rotation.set(flutter, 0, Math.sin(time * 3.2 + f.phase) * 0.16);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        flagInst.setMatrixAt(i, dummy.matrix);
      }
      flagInst.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    group,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
