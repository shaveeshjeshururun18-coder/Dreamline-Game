import * as THREE from 'three';
import {
  FLOATING_VOXEL_ISLANDS,
  MAX_PLAYER_VOXELS,
  VOXEL_ISLES_CENTER,
  VOXEL_JUMP_PADS,
  VOXEL_MAIN_Y,
  VOXEL_PALETTE,
  VOXEL_SIZE,
  VOXEL_SKY_LIFT_PIER,
  VOXEL_SKY_RINGS,
  voxelGridToWorld,
  type VoxelBlock,
} from '../game/voxelSkyIsles';

export interface VoxelSkyIslesWorldHandle {
  group: THREE.Group;
  syncPlayerBlocks: (blocks: readonly VoxelBlock[]) => void;
  update: (elapsed: number, collectedRingIds: ReadonlySet<string>) => void;
  dispose: () => void;
}

export function buildVoxelSkyIslesWorld(isSoftwareGl: boolean): VoxelSkyIslesWorldHandle {
  const group = new THREE.Group();
  group.name = 'VaanamVoxelSkyIslesWorld';

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // 1. 3 Tapered Floating Sky Islands with Voxel Rim Terraces & Glowing Crystal Cores
  const turfMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4ca968, roughness: 0.86, metalness: 0.02 }));
  const rockMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x6b6058, roughness: 0.9, metalness: 0.05 }));
  const crystalCoreMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.18,
      metalness: 0.25,
    })
  );

  const islandFloatingCores: THREE.Mesh[] = [];
  for (const isl of FLOATING_VOXEL_ISLANDS) {
    const islGroup = new THREE.Group();
    islGroup.position.set(isl.x, isl.y, isl.z);

    // Walkable top plateau slab (top flush at isl.y)
    const topSlab = new THREE.Mesh(
      trackGeo(new THREE.CylinderGeometry(isl.radius, isl.radius * 0.96, 1.8, 12)),
      turfMat
    );
    topSlab.position.y = -0.9;
    topSlab.receiveShadow = !isSoftwareGl;
    islGroup.add(topSlab);

    // Sculpted tapered rock underside (no floating flat box!)
    const underCone = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(isl.radius * 0.94, isl.depth, 10)),
      rockMat
    );
    underCone.rotation.x = Math.PI;
    underCone.position.y = -1.8 - isl.depth * 0.5;
    islGroup.add(underCone);

    // Secondary craggy rock clusters around underside
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + 0.4;
      const crag = new THREE.Mesh(
        trackGeo(new THREE.ConeGeometry(isl.radius * 0.28, isl.depth * 0.52, 6)),
        rockMat
      );
      crag.rotation.x = Math.PI;
      crag.position.set(
        Math.cos(a) * isl.radius * 0.55,
        -2.2 - isl.depth * 0.26,
        Math.sin(a) * isl.radius * 0.55
      );
      islGroup.add(crag);
    }

    // Levitation Aether Crystal Core beneath each island
    const core = new THREE.Mesh(
      trackGeo(new THREE.OctahedronGeometry(2.6, 0)),
      crystalCoreMat
    );
    core.position.y = -isl.depth - 3.6;
    islGroup.add(core);
    islandFloatingCores.push(core);

    // Voxelized decorative stone rim cubes around perimeter
    const rimCubeGeo = trackGeo(new THREE.BoxGeometry(2.2, 1.3, 2.2));
    const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xd9be93, roughness: 0.78, metalness: 0.05 }));
    const rimCount = 16;
    const rimInst = new THREE.InstancedMesh(rimCubeGeo, rimMat, rimCount);
    const dummy = new THREE.Object3D();
    for (let r = 0; r < rimCount; r++) {
      const a = (r / rimCount) * Math.PI * 2;
      dummy.position.set(
        Math.cos(a) * (isl.radius - 1.1),
        -0.35 + (r % 2 === 0 ? 0.25 : -0.1),
        Math.sin(a) * (isl.radius - 1.1)
      );
      dummy.rotation.set(0, a, 0);
      dummy.updateMatrix();
      rimInst.setMatrixAt(r, dummy.matrix);
    }
    rimInst.instanceMatrix.needsUpdate = true;
    rimInst.computeBoundingSphere();
    islGroup.add(rimInst);

    group.add(islGroup);
  }

  // 2. Signature Voxel Sakura Bonsai Tree & Sky Waterfall on Main Sanctuary Isle
  const trunkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x7c4d35, roughness: 0.82 }));
  const blossomMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf472b6, roughness: 0.75 }));
  const treeGroup = new THREE.Group();
  treeGroup.position.set(VOXEL_ISLES_CENTER.x + 12, VOXEL_MAIN_Y, VOXEL_ISLES_CENTER.z - 12);
  for (let y = 0; y < 5; y++) {
    const seg = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 1.5, 1.5)), trunkMat);
    seg.position.set(y > 2 ? 0.5 : 0, y * 1.5 + 0.75, 0);
    treeGroup.add(seg);
  }
  const canopyOffsets = [
    [0, 5, 0], [1, 5, 0], [-1, 5, 0], [0, 5, 1], [0, 5, -1],
    [1, 5, 1], [-1, 5, -1], [0, 6, 0], [1, 6, 0], [0, 6, 1],
  ];
  for (const [cx, cy, cz] of canopyOffsets) {
    const leaf = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.85, 1.45, 1.85)), blossomMat);
    leaf.position.set(cx * 1.6, cy * 1.45 + 0.6, cz * 1.6);
    treeGroup.add(leaf);
  }
  group.add(treeGroup);

  // Cascading Sky Waterfall plunging from Sanctuary Isle into the ocean below
  const wfMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.4,
      transparent: true,
      opacity: 0.68,
      roughness: 0.15,
    })
  );
  const waterfallStream = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.4, VOXEL_MAIN_Y + 0.8, 1.2)), wfMat);
  waterfallStream.position.set(
    VOXEL_ISLES_CENTER.x,
    VOXEL_MAIN_Y * 0.5,
    VOXEL_ISLES_CENTER.z - 24.8
  );
  group.add(waterfallStream);

  // 3. Sea-Level Sky Lift Pier at (75, 294) with Shimmering Cyan Teleport Beam
  const pierGroup = new THREE.Group();
  pierGroup.position.set(VOXEL_SKY_LIFT_PIER.x, 0, VOXEL_SKY_LIFT_PIER.z);
  const pierDeck = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(VOXEL_SKY_LIFT_PIER.halfX * 2, 2.2, VOXEL_SKY_LIFT_PIER.halfZ * 2)),
    trackMat(new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.72, metalness: 0.18 }))
  );
  pierDeck.position.y = VOXEL_SKY_LIFT_PIER.y - 1.1;
  pierGroup.add(pierDeck);

  const liftRingMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.0,
      roughness: 0.2,
    })
  );
  const liftRing = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(3.2, 0.28, 10, 28)), liftRingMat);
  liftRing.rotation.x = Math.PI * 0.5;
  liftRing.position.y = VOXEL_SKY_LIFT_PIER.y + 0.2;
  pierGroup.add(liftRing);

  const skyBeamMat = trackMat(
    new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
      side: THREE.DoubleSide,
    })
  );
  const skyBeam = new THREE.Mesh(
    trackGeo(new THREE.CylinderGeometry(1.8, 2.6, VOXEL_MAIN_Y - VOXEL_SKY_LIFT_PIER.y, 14, 1, true)),
    skyBeamMat
  );
  skyBeam.position.y = VOXEL_SKY_LIFT_PIER.y + (VOXEL_MAIN_Y - VOXEL_SKY_LIFT_PIER.y) * 0.5;
  pierGroup.add(skyBeam);
  group.add(pierGroup);

  // 4. 4 Kinetic Emerald Jump Pads
  const padGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x34d399,
      emissive: 0x10b981,
      emissiveIntensity: 0.95,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const padBaseMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5, metalness: 0.7 }));
  for (const pad of VOXEL_JUMP_PADS) {
    const pGroup = new THREE.Group();
    pGroup.position.set(pad.x, pad.y, pad.z);
    const base = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(2.4, 2.7, 0.35, 12)), padBaseMat);
    base.position.y = 0.175;
    const disc = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(1.8, 1.8, 0.2, 12)), padGlowMat);
    disc.position.y = 0.36;
    pGroup.add(base, disc);
    group.add(pGroup);
  }

  // 5. 6 Spinning Golden Sky Glide Rings
  const ringMeshes: Array<{ id: string; mesh: THREE.Mesh; mat: THREE.MeshStandardMaterial; baseY: number }> = [];
  const ringGeo = trackGeo(new THREE.TorusGeometry(4.2, 0.36, 12, 28));
  for (const r of VOXEL_SKY_RINGS) {
    const rMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfacc15,
        emissive: 0xf59e0b,
        emissiveIntensity: 0.75,
        roughness: 0.25,
        metalness: 0.8,
        transparent: true,
        opacity: 0.95,
      })
    );
    const rMesh = new THREE.Mesh(ringGeo, rMat);
    rMesh.position.set(r.x, r.y, r.z);
    rMesh.rotation.y = r.rotY;
    group.add(rMesh);
    ringMeshes.push({ id: r.id, mesh: rMesh, mat: rMat, baseY: r.y });
  }

  // 6. High-Performance InstancedMesh for Player-Placed 3D Voxel Blocks
  const voxelGeo = trackGeo(new THREE.BoxGeometry(VOXEL_SIZE * 0.985, VOXEL_SIZE * 0.985, VOXEL_SIZE * 0.985));
  const voxelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      roughness: 0.58,
      metalness: 0.14,
    })
  );
  const playerVoxelsInst = new THREE.InstancedMesh(voxelGeo, voxelMat, MAX_PLAYER_VOXELS);
  playerVoxelsInst.count = 0;
  playerVoxelsInst.frustumCulled = false;
  playerVoxelsInst.castShadow = !isSoftwareGl;
  playerVoxelsInst.receiveShadow = !isSoftwareGl;
  group.add(playerVoxelsInst);

  const paletteLookup = new Map(VOXEL_PALETTE.map((m) => [m.id, new THREE.Color(m.colorHex)]));
  const _dummy = new THREE.Object3D();

  const syncPlayerBlocks = (blocks: readonly VoxelBlock[]) => {
    const count = Math.min(blocks.length, MAX_PLAYER_VOXELS);
    playerVoxelsInst.count = count;
    for (let i = 0; i < count; i++) {
      const b = blocks[i];
      const wp = voxelGridToWorld(b.gx, b.gy, b.gz);
      _dummy.position.set(wp.x, wp.y, wp.z);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      playerVoxelsInst.setMatrixAt(i, _dummy.matrix);
      playerVoxelsInst.setColorAt(i, paletteLookup.get(b.materialId) ?? new THREE.Color(0xd9be93));
    }
    playerVoxelsInst.instanceMatrix.needsUpdate = true;
    if (playerVoxelsInst.instanceColor) playerVoxelsInst.instanceColor.needsUpdate = true;
  };

  return {
    group,
    syncPlayerBlocks,
    update(elapsed: number, collectedRingIds: ReadonlySet<string>) {
      for (let i = 0; i < islandFloatingCores.length; i++) {
        islandFloatingCores[i].rotation.y = elapsed * (0.65 + i * 0.12);
      }
      padGlowMat.emissiveIntensity = 0.78 + Math.sin(elapsed * 4.5) * 0.25;
      skyBeamMat.opacity = 0.18 + Math.sin(elapsed * 2.8) * 0.06;

      for (const item of ringMeshes) {
        const collected = collectedRingIds.has(item.id);
        item.mesh.position.y = item.baseY + Math.sin(elapsed * 2.1 + item.baseY) * 0.45;
        item.mesh.rotation.z = Math.sin(elapsed * 1.4) * 0.12;
        if (collected) {
          item.mat.color.setHex(0x34d399);
          item.mat.emissive.setHex(0x10b981);
          item.mat.emissiveIntensity = 0.4;
          item.mat.opacity = 0.42;
        } else {
          item.mat.color.setHex(0xfacc15);
          item.mat.emissive.setHex(0xf59e0b);
          item.mat.emissiveIntensity = 0.8 + Math.sin(elapsed * 4.2) * 0.2;
          item.mat.opacity = 0.96;
        }
      }
    },
    dispose() {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
    },
  };
}
