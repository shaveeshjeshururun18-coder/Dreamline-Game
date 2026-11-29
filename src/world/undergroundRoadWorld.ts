import * as THREE from 'three';
import {
  UNDERGROUND_ROAD_CEILING_Y,
  UNDERGROUND_ROAD_FLOOR_Y,
  UNDERGROUND_ROAD_PORTALS,
  UNDERGROUND_ROAD_SEGMENTS,
} from '../game/undergroundRoad';
import { walkableHeightAt } from '../game/terrain';

export interface UndergroundRoadWorld {
  /** Visible on the surface: 5 monumental Tri-Modal (Land · Rail · Air) tunnel entrance portals across the world */
  surfacePortalsGroup: THREE.Group;
  /** Visible when driving, riding rail, flying, or walking inside the subterranean corridor network */
  tunnelInteriorGroup: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

function createTunnelSignTexture(
  title: string,
  subtitle: string,
  accentHex = '#22c55e'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 640;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#09111f';
  ctx.fillRect(0, 0, 640, 144);
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 630, 134);

  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 31px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 320, 50);

  ctx.fillStyle = accentHex;
  ctx.font = '700 21px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 320, 100);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds both:
 * 1) 5 Monumental Surface Tri-Modal Entry Portals (Blossom Valley, Coast/Sky Bridge, Thar Desert,
 *    Panimalai Snow Summit, and International Airport) featuring wide asphalt aprons, twin steel rail
 *    approaches, glowing aerial flight guide rings, and illuminated gantry signs for LAND · RAIL · AIR.
 * 2) The 28m-wide × 24m-tall Fully-Traversable Tri-Modal Underground Path Cavern (y = -28m to -4m):
 *    - Flanking 2-lane illuminated asphalt roadways for all land vehicles
 *    - Dedicated central electrified steel rail track (instanced sleepers + twin steel rails + emerald beacons)
 *    - Overhead cyan illuminated Aerial Flight Corridor guide rings for aircraft & VTOL flyers
 *    - Tall 14m glowing golden Exit Portal Arches at all 5 biome hubs
 */
export function buildUndergroundRoadWorld(): UndergroundRoadWorld {
  const surfacePortalsGroup = new THREE.Group();
  surfacePortalsGroup.name = 'underground_road_surface_portals';

  const tunnelInteriorGroup = new THREE.Group();
  tunnelInteriorGroup.name = 'underground_road_interior';
  tunnelInteriorGroup.visible = false;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Shared PBR materials
  const asphaltMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1a202c, roughness: 0.88, metalness: 0.08 })
  );
  const concreteWallMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c6d82, roughness: 0.82, metalness: 0.1 })
  );
  const concreteDarkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2d3b4e, roughness: 0.84, metalness: 0.16 })
  );
  const vaultCeilingMat = track(
    new THREE.MeshStandardMaterial({ color: 0x162032, roughness: 0.76, metalness: 0.18 })
  );
  const ballastMat = track(
    new THREE.MeshStandardMaterial({ color: 0x28303d, roughness: 0.94, metalness: 0.04 })
  );
  const sleeperMat = track(
    new THREE.MeshStandardMaterial({ color: 0x4b3b2c, roughness: 0.88, metalness: 0.06 })
  );
  const steelRailMat = track(
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.24, metalness: 0.88 })
  );
  const kerbYellowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfacc15,
      emissive: 0xca8a04,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    })
  );
  const ledStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f2fe,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.3,
      roughness: 0.15,
    })
  );
  const airRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.9,
      roughness: 0.22,
      metalness: 0.4,
    })
  );
  const portalBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    })
  );
  const exitBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const darkVoidMat = track(new THREE.MeshBasicMaterial({ color: 0x04070d }));

  // =========================================================================
  // 1. FIVE MONUMENTAL SURFACE TRI-MODAL ENTRY PORTALS (LAND · RAIL · AIR)
  // =========================================================================
  const surfaceRingGeo = track(new THREE.TorusGeometry(6.8, 0.26, 10, 32, Math.PI));
  for (const portal of UNDERGROUND_ROAD_PORTALS) {
    const sy = Math.max(0.2, walkableHeightAt(portal.surfaceX, portal.surfaceZ));
    const pGroup = new THREE.Group();
    pGroup.position.set(portal.surfaceX, sy, portal.surfaceZ);
    pGroup.rotation.y = portal.surfaceHeading;

    // Wide asphalt entry apron + central recessed steel rail approach spur
    const apron = new THREE.Mesh(track(new THREE.BoxGeometry(19.6, 0.24, 15.0)), asphaltMat);
    apron.position.set(0, 0.08, 1.0);
    pGroup.add(apron);

    const railBed = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.28, 15.2)), ballastMat);
    railBed.position.set(0, 0.11, 1.0);
    pGroup.add(railBed);

    for (const rSide of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.16, 15.2)), steelRailMat);
      rail.position.set(rSide, 0.28, 1.0);
      pGroup.add(rail);
    }

    // Twin monumental concrete buttress towers + glowing green guide strips + chamfered wing walls
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 13.8, 5.4)), concreteWallMat);
      pillar.position.set(side * 9.8, 6.9, -2.0);
      pGroup.add(pillar);

      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.9, 5.8)), concreteDarkMat);
      cap.position.set(side * 9.8, 14.1, -2.0);
      pGroup.add(cap);

      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 11.4, 0.5)), portalBeaconMat);
      stripe.position.set(side * 8.65, 6.2, 0.72);
      pGroup.add(stripe);

      const wing = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, 3.4, 7.2)), concreteDarkMat);
      wing.position.set(side * 9.8, 1.7, 3.8);
      pGroup.add(wing);
    }

    // Tall spanning lintel beam (13.6m headroom so Airliner, Heli, VTOL, Train & Bus fit right in!)
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(21.8, 2.4, 5.6)), concreteWallMat);
    lintel.position.set(0, 14.0, -2.0);
    pGroup.add(lintel);

    // Glowing cyan aerial entry arch halo for aircraft swooping into the Underground Path
    const airEntryArch = new THREE.Mesh(surfaceRingGeo, airRingMat);
    airEntryArch.position.set(0, 6.4, 0.76);
    pGroup.add(airEntryArch);

    // Deep subterranean portal mouth void
    const mouthVoid = new THREE.Mesh(track(new THREE.BoxGeometry(17.4, 12.8, 2.6)), darkVoidMat);
    mouthVoid.position.set(0, 6.4, -3.2);
    pGroup.add(mouthVoid);

    // High-contrast Tri-Modal Gantry Sign
    const signTex = track(
      createTunnelSignTexture(
        'UNDERGROUND PATH · LAND · RAIL · AIR',
        `${portal.regionLabel.toUpperCase()} · DRIVE, RAIL OR FLY IN`,
        '#22c55e'
      )
    );
    const signMat = track(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    const signMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(16.4, 3.1)), signMat);
    signMesh.position.set(0, 14.2, 0.92);
    pGroup.add(signMesh);

    surfacePortalsGroup.add(pGroup);
  }

  // =========================================================================
  // 2. SUBTERRANEAN TRI-MODAL CAVERN NETWORK (y = -28.0m to -4.0m, 28m wide)
  // =========================================================================
  const floorY = UNDERGROUND_ROAD_FLOOR_Y;
  const ceilY = UNDERGROUND_ROAD_CEILING_Y;
  const wallH = ceilY - floorY; // 24.0m generous headroom for Airliner, Helicopters, VTOL, Train & Bus!

  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 1.42);
  tunnelInteriorGroup.add(hemi);
  const dir = new THREE.DirectionalLight(0xf8fafc, 0.88);
  dir.position.set(40, 28, 30);
  tunnelInteriorGroup.add(dir);

  const ledMatrices: THREE.Matrix4[] = [];
  const ribMatrices: THREE.Matrix4[] = [];
  const dashMatrices: THREE.Matrix4[] = [];
  const sleeperMatrices: THREE.Matrix4[] = [];
  const airRingMatrices: THREE.Matrix4[] = [];
  const railGuideMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (const seg of UNDERGROUND_ROAD_SEGMENTS) {
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const segRealLen = Math.hypot(dx, dz);
    const len = segRealLen + seg.halfWidth * 1.45;
    const cx = (seg.x0 + seg.x1) * 0.5;
    const cz = (seg.z0 + seg.z1) * 0.5;
    const yaw = Math.atan2(dx, dz);
    const roadW = seg.halfWidth * 2; // 28.0m

    const segGroup = new THREE.Group();
    segGroup.position.set(cx, floorY, cz);
    segGroup.rotation.y = yaw;

    // 28m-wide Subterranean Deck + Vaulted Ceiling Slab
    const roadDeck = new THREE.Mesh(track(new THREE.BoxGeometry(roadW, 0.4, len)), asphaltMat);
    roadDeck.position.y = -0.2;
    const ceiling = new THREE.Mesh(
      track(new THREE.BoxGeometry(roadW + 1.8, 0.65, len)),
      vaultCeilingMat
    );
    ceiling.position.y = wallH + 0.3;
    segGroup.add(roadDeck, ceiling);

    // Central Recessed Steel Rail Corridor (ballast strip + twin continuous polished steel rails)
    const railStrip = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.08, len)), ballastMat);
    railStrip.position.set(0, 0.03, 0);
    segGroup.add(railStrip);

    for (const rOff of [-0.72, 0.72]) {
      const railBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.14, len)), steelRailMat);
      railBeam.position.set(rOff, 0.11, 0);
      segGroup.add(railBeam);
    }

    // Towering 24m Concrete Cavern Walls, Upper Cornice Ledges & Reflective Yellow Safety Kerbs
    for (const side of [-1, 1]) {
      const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.85, wallH, len)), concreteWallMat);
      wall.position.set(side * (seg.halfWidth + 0.42), wallH * 0.5, 0);

      const upperLedge = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.1, 1.3, len)),
        concreteDarkMat
      );
      upperLedge.position.set(side * (seg.halfWidth - 0.35), wallH - 0.7, 0);

      const kerb = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 0.32, len)), kerbYellowMat);
      kerb.position.set(side * (seg.halfWidth - 0.55), 0.16, 0);
      segGroup.add(wall, upperLedge, kerb);
    }

    tunnelInteriorGroup.add(segGroup);

    // Populate instanced overhead LED bars, structural ceiling ribs, dual lane dashes, sleepers, rail beacons & aerial rings
    const lightSteps = Math.max(2, Math.floor(segRealLen / 16));
    for (let s = 0; s <= lightSteps; s++) {
      const f = s / lightSteps;
      const wx = seg.x0 + dx * f;
      const wz = seg.z0 + dz * f;

      dummy.position.set(wx, ceilY - 0.22, wz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      ledMatrices.push(dummy.matrix.clone());

      dummy.position.set(wx, floorY + wallH - 0.55, wz);
      dummy.updateMatrix();
      ribMatrices.push(dummy.matrix.clone());

      // Dual flanking roadway lane dividers at +/-7.2m from center rail track
      const perpX = Math.cos(yaw);
      const perpZ = -Math.sin(yaw);
      for (const laneSign of [-1, 1]) {
        dummy.position.set(wx + perpX * (laneSign * 7.2), floorY + 0.04, wz + perpZ * (laneSign * 7.2));
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        dashMatrices.push(dummy.matrix.clone());
      }

      // Emerald rail guide markers flanking central tracks
      for (const gSign of [-1, 1]) {
        dummy.position.set(wx + perpX * (gSign * 1.95), floorY + 0.08, wz + perpZ * (gSign * 1.95));
        dummy.rotation.set(0, yaw, 0);
        dummy.updateMatrix();
        railGuideMatrices.push(dummy.matrix.clone());
      }
    }

    // Instanced railway sleepers spaced every 2.4m along central rail spine
    const sleeperSteps = Math.max(2, Math.floor(segRealLen / 2.4));
    for (let s = 0; s <= sleeperSteps; s++) {
      const f = s / sleeperSteps;
      dummy.position.set(seg.x0 + dx * f, floorY + 0.07, seg.z0 + dz * f);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperMatrices.push(dummy.matrix.clone());
    }

    // Instanced glowing cyan Aerial Flight Corridor Guide Rings spaced every 28m overhead (y = floorY + 13.5m)
    const ringSteps = Math.max(1, Math.floor(segRealLen / 28));
    for (let s = 1; s < ringSteps; s++) {
      const f = s / ringSteps;
      dummy.position.set(seg.x0 + dx * f, floorY + 13.8, seg.z0 + dz * f);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      airRingMatrices.push(dummy.matrix.clone());
    }
  }

  // Create InstancedMeshes with explicit bounding spheres (prevents frustum culling pops)
  const makeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[]
  ): THREE.InstancedMesh | null => {
    if (matrices.length === 0) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  };

  const ledInst = makeInstanced(
    track(new THREE.BoxGeometry(8.8, 0.24, 1.8)),
    ledStripMat,
    ledMatrices
  );
  const ribInst = makeInstanced(
    track(new THREE.BoxGeometry(28.4, 0.72, 0.75)),
    concreteDarkMat,
    ribMatrices
  );
  const dashInst = makeInstanced(
    track(new THREE.BoxGeometry(0.28, 0.05, 5.2)),
    kerbYellowMat,
    dashMatrices
  );
  const sleeperInst = makeInstanced(
    track(new THREE.BoxGeometry(2.55, 0.08, 0.34)),
    sleeperMat,
    sleeperMatrices
  );
  const railGuideInst = makeInstanced(
    track(new THREE.BoxGeometry(0.18, 0.12, 2.2)),
    portalBeaconMat,
    railGuideMatrices
  );
  const airRingInst = makeInstanced(
    track(new THREE.TorusGeometry(6.8, 0.22, 10, 28)),
    airRingMat,
    airRingMatrices
  );

  for (const inst of [ledInst, ribInst, dashInst, sleeperInst, railGuideInst, airRingInst]) {
    if (inst) tunnelInteriorGroup.add(inst);
  }

  // Tall 14.5m Glowing Golden Underground Exit Portal Arches at all 5 Biome Hubs
  const exitRingGeo = track(new THREE.TorusGeometry(6.6, 0.26, 10, 28, Math.PI));
  for (const portal of UNDERGROUND_ROAD_PORTALS) {
    const exitGroup = new THREE.Group();
    exitGroup.position.set(portal.undergroundX, floorY, portal.undergroundZ);
    exitGroup.rotation.y = portal.undergroundHeading;

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, 13.8, 0.95)), exitBeaconMat);
      post.position.set(side * 8.6, 6.9, 0);
      exitGroup.add(post);
    }
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(18.2, 0.9, 0.95)), exitBeaconMat);
    bar.position.set(0, 13.8, 0);
    exitGroup.add(bar);

    const exitAirRing = new THREE.Mesh(exitRingGeo, exitBeaconMat);
    exitAirRing.position.set(0, 7.2, 0.15);
    exitGroup.add(exitAirRing);

    const exitTex = track(
      createTunnelSignTexture(
        `EXIT TO ${portal.regionLabel.toUpperCase()}`,
        'DRIVE, RAIL OR FLY THROUGH GOLDEN ARCH · OR PRESS E',
        '#fbbf24'
      )
    );
    const exitSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(14.8, 2.8)),
      track(new THREE.MeshBasicMaterial({ map: exitTex, side: THREE.DoubleSide }))
    );
    exitSign.position.set(0, 11.4, 0.55);
    exitGroup.add(exitSign);

    tunnelInteriorGroup.add(exitGroup);
  }

  // Central Underground Tri-Modal Directional Gantry at (18, floorY + 11.5, 36)
  const dirTex = track(
    createTunnelSignTexture(
      '← THAR DESERT  ·  ↑ SNOW SUMMIT  ·  → COAST & AIRPORT',
      'TRI-MODAL UNDERGROUND PATH · LAND ROAD · CENTRAL RAIL · AIR CORRIDOR',
      '#38bdf8'
    )
  );
  const dirGantry = new THREE.Mesh(
    track(new THREE.PlaneGeometry(18.0, 3.2)),
    track(new THREE.MeshBasicMaterial({ map: dirTex, side: THREE.DoubleSide }))
  );
  dirGantry.position.set(18, floorY + 12.2, 36);
  tunnelInteriorGroup.add(dirGantry);

  const update = (time: number) => {
    const pulse = 0.78 + 0.22 * Math.sin(time * 3.1);
    portalBeaconMat.emissiveIntensity = 1.6 + pulse * 0.9;
    exitBeaconMat.emissiveIntensity = 1.7 + pulse * 0.9;
    airRingMat.emissiveIntensity = 1.45 + 0.55 * Math.sin(time * 2.4);
  };

  return {
    surfacePortalsGroup,
    tunnelInteriorGroup,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
