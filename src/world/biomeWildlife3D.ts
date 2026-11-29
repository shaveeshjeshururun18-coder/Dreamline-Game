import * as THREE from 'three';
import {
  ALL_BIOME_WILDLIFE_SPECIES,
  createBiomeWildlifeActors,
  NATURE_SCENERY_ZONES,
  stepBiomeWildlifeActors,
  type BiomeWildlifeActor,
  type BiomeWildlifeRegion,
  type BiomeWildlifeSpeciesSpec,
} from '../game/biomeWildlife';
import { groundHeightAt, WATER_LEVEL } from '../game/terrain';

export interface BiomeWildlifeWorld3D {
  root: THREE.Group;
  actors: BiomeWildlifeActor[];
  update: (elapsed: number, timeHours?: number) => void;
  dispose: () => void;
}

interface BuiltAnimalRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  headPivot: THREE.Group;
  legFL?: THREE.Object3D;
  legFR?: THREE.Object3D;
  legBL?: THREE.Object3D;
  legBR?: THREE.Object3D;
  wingL?: THREE.Object3D;
  wingR?: THREE.Object3D;
  tail?: THREE.Object3D;
  extra?: THREE.Object3D;
}

export function createBiomeWildlifeWorld3D(region: BiomeWildlifeRegion): BiomeWildlifeWorld3D {
  const root = new THREE.Group();
  root.name = `biome_wildlife_${region}`;
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // Shared unit geometries (zero per-animal geometry allocation!)
  const unitBox = track(new THREE.BoxGeometry(1, 1, 1));
  const unitSphere = track(new THREE.SphereGeometry(0.5, 9, 7));
  const unitCyl = track(new THREE.CylinderGeometry(0.42, 0.48, 1, 8));
  const unitCone = track(new THREE.ConeGeometry(0.5, 1, 7));

  const matCache = new Map<string, THREE.MeshStandardMaterial>();
  const getMat = (hex: number, roughness = 0.72, emissiveHex = 0x000000, emissiveIntensity = 0) => {
    const key = `${hex}_${roughness}_${emissiveHex}_${emissiveIntensity}`;
    let m = matCache.get(key);
    if (!m) {
      m = track(
        new THREE.MeshStandardMaterial({
          color: hex,
          roughness,
          metalness: 0.05,
          emissive: new THREE.Color(emissiveHex),
          emissiveIntensity,
        })
      );
      matCache.set(key, m);
    }
    return m;
  };

  const darkEyeMat = getMat(0x111827, 0.25);
  const amberEyeMat = getMat(0xfbbf24, 0.2, 0xf59e0b, 1.1);
  const ivoryMat = getMat(0xfef3c7, 0.45);

  // =========================================================================
  // 1. DISTINCT NATURE SCENERY HABITAT LANDMARKS PER REGION
  // =========================================================================
  const fireflyOrbs: THREE.Mesh[] = [];

  if (region === 'dinosaur_island') {
    const banyanWoodMat = getMat(0x5c4028, 0.88);
    const banyanLeafMat = getMat(0x2d6a3e, 0.78);
    const acaciaWoodMat = getMat(0x6e4f32, 0.86);
    const acaciaCrownMat = getMat(0x657d32, 0.76);
    const savannaGrassMat = getMat(0xc8a44b, 0.84);
    const kopjeRockMat = getMat(0x8c7b65, 0.9);
    const taroLeafMat = getMat(0x15803d, 0.65);
    const fireflyMat = getMat(0xfde047, 0.2, 0xfacc15, 1.85);

    for (const zone of NATURE_SCENERY_ZONES) {
      if (zone.region !== 'dinosaur_island') continue;

      if (zone.id === 'sunlit_river_glade') {
        // Spreading Banyan Canopy Trees with Aerial Hanging Roots & Riverbank Boulders (Fig. 12.2 Left)
        for (const [dx, dz, sc] of [
          [-8, -6, 1.25],
          [10, 8, 1.15],
          [-14, 12, 1.05],
        ] as const) {
          const tx = zone.centerX + dx;
          const tz = zone.centerZ + dz;
          const ty = Math.max(WATER_LEVEL + 0.12, groundHeightAt(tx, tz));
          const treeG = new THREE.Group();
          treeG.position.set(tx, ty, tz);
          treeG.scale.setScalar(sc);

          const trunk = new THREE.Mesh(unitCyl, banyanWoodMat);
          trunk.scale.set(1.4, 5.2, 1.4);
          trunk.position.y = 2.6;
          treeG.add(trunk);

          const crown = new THREE.Mesh(unitSphere, banyanLeafMat);
          crown.scale.set(8.5, 4.2, 8.5);
          crown.position.y = 6.2;
          treeG.add(crown);

          // Aerial hanging roots
          for (let r = 0; r < 5; r++) {
            const a = (r / 5) * Math.PI * 2;
            const rootCol = new THREE.Mesh(unitCyl, banyanWoodMat);
            rootCol.scale.set(0.24, 4.8, 0.24);
            rootCol.position.set(Math.cos(a) * 2.4, 2.4, Math.sin(a) * 2.4);
            treeG.add(rootCol);
          }
          root.add(treeG);
        }
      } else if (zone.id === 'twilight_firefly_canopy') {
        // Hollow Ancient Fig Trunk, Fallen Stream Logs & Glowing Firefly Canopy (Fig. 12.2 Right)
        for (const [dx, dz, sc] of [
          [0, 0, 1.3],
          [-10, 8, 1.1],
          [9, -8, 1.15],
        ] as const) {
          const tx = zone.centerX + dx;
          const tz = zone.centerZ + dz;
          const ty = Math.max(WATER_LEVEL + 0.12, groundHeightAt(tx, tz));
          const g = new THREE.Group();
          g.position.set(tx, ty, tz);
          g.scale.setScalar(sc);

          const trunk = new THREE.Mesh(unitCyl, banyanWoodMat);
          trunk.scale.set(1.7, 5.8, 1.7);
          trunk.position.y = 2.9;
          const branch = new THREE.Mesh(unitCyl, banyanWoodMat);
          branch.scale.set(0.45, 5.4, 0.45);
          branch.rotation.z = Math.PI * 0.42;
          branch.position.set(2.2, 4.3, 0);
          const canopy = new THREE.Mesh(unitSphere, getMat(0x1e462c, 0.82));
          canopy.scale.set(8.2, 4.4, 8.2);
          canopy.position.y = 6.6;
          g.add(trunk, branch, canopy);
          root.add(g);
        }

        // 16 Bioluminescent Firefly Orbs hovering under the twilight canopy
        for (let f = 0; f < 16; f++) {
          const fa = (f / 16) * Math.PI * 2;
          const fr = 4 + (f % 4) * 3.5;
          const fx = zone.centerX + Math.cos(fa) * fr;
          const fz = zone.centerZ + Math.sin(fa) * fr;
          const fy = Math.max(WATER_LEVEL + 0.5, groundHeightAt(fx, fz)) + 1.4 + (f % 3) * 0.9;
          const orb = new THREE.Mesh(unitSphere, fireflyMat);
          orb.scale.setScalar(0.22);
          orb.position.set(fx, fy, fz);
          root.add(orb);
          fireflyOrbs.push(orb);
        }
      } else if (zone.id === 'golden_acacia_savanna') {
        // Flat-Topped Umbrella Acacia Trees, Golden Savanna Tussocks & Granite Kopje Outcrop (Chapter 12 Bottom-Left)
        for (const [dx, dz, sc] of [
          [-12, -8, 1.25],
          [14, -6, 1.15],
          [-6, 14, 1.2],
          [10, 12, 1.05],
        ] as const) {
          const ax = zone.centerX + dx;
          const az = zone.centerZ + dz;
          const ay = Math.max(WATER_LEVEL + 0.12, groundHeightAt(ax, az));
          const ag = new THREE.Group();
          ag.position.set(ax, ay, az);
          ag.scale.setScalar(sc);

          const trunk = new THREE.Mesh(unitCyl, acaciaWoodMat);
          trunk.scale.set(0.65, 4.8, 0.65);
          trunk.position.y = 2.4;
          trunk.rotation.z = 0.08;
          const flatCrown = new THREE.Mesh(unitCyl, acaciaCrownMat);
          flatCrown.scale.set(7.6, 0.95, 7.6);
          flatCrown.position.set(0.3, 5.1, 0);
          ag.add(trunk, flatCrown);
          root.add(ag);
        }

        // Sun-baked Kopje Rock Outcrop for the Lion Pride
        for (const [rx, rz, sx, sy, sz] of [
          [0, 0, 5.4, 2.2, 4.2],
          [3.2, -1.8, 3.6, 1.5, 3.0],
          [-2.8, 2.2, 3.2, 1.3, 2.8],
        ] as const) {
          const kx = zone.centerX + rx;
          const kz = zone.centerZ + rz;
          const ky = Math.max(WATER_LEVEL + 0.12, groundHeightAt(kx, kz));
          const rock = new THREE.Mesh(unitSphere, kopjeRockMat);
          rock.scale.set(sx, sy, sz);
          rock.position.set(kx, ky + sy * 0.35, kz);
          root.add(rock);
        }

        // Golden savanna grass tussocks
        for (let g = 0; g < 14; g++) {
          const ga = (g / 14) * Math.PI * 2;
          const gr = 7 + (g % 3) * 5;
          const gx = zone.centerX + Math.cos(ga) * gr;
          const gz = zone.centerZ + Math.sin(ga) * gr;
          const gy = Math.max(WATER_LEVEL + 0.12, groundHeightAt(gx, gz));
          const tuft = new THREE.Mesh(unitCone, savannaGrassMat);
          tuft.scale.set(1.2, 1.1, 1.2);
          tuft.position.set(gx, gy + 0.5, gz);
          root.add(tuft);
        }
      } else if (zone.id === 'tropical_rainforest_stream') {
        // Giant Taro Elephant-Ear Clusters & Hornbill Canopy Perches (Chapter 12 Bottom-Right)
        for (let t = 0; t < 12; t++) {
          const ta = (t / 12) * Math.PI * 2;
          const tr = 8 + (t % 3) * 4.5;
          const tx = zone.centerX + Math.cos(ta) * tr;
          const tz = zone.centerZ + Math.sin(ta) * tr;
          const ty = Math.max(WATER_LEVEL + 0.12, groundHeightAt(tx, tz));
          const frond = new THREE.Mesh(unitSphere, taroLeafMat);
          frond.scale.set(2.4, 0.35, 1.6);
          frond.position.set(tx, ty + 0.95, tz);
          frond.rotation.set(0.28, ta, 0);
          root.add(frond);
        }
      }
    }
  } else if (region === 'snow') {
    // Floating Glacial Ice Floes on Frozen Mirror Lake (Chapter 12 Top-Left Arctic Scene!)
    const iceFloeMat = getMat(0xe0f2fe, 0.25);
    const snowCapMat = getMat(0xf8fafc, 0.65);
    const zone = NATURE_SCENERY_ZONES.find((z) => z.id === 'arctic_ice_floe_fjord')!;
    for (const [dx, dz, rx, rz] of [
      [-9, 5, 4.6, 3.4],
      [8, -4, 4.2, 3.2],
      [2, 9, 3.6, 2.8],
      [-4, -10, 3.8, 3.0],
    ] as const) {
      const fx = zone.centerX + dx;
      const fz = zone.centerZ + dz;
      const fy = Math.max(WATER_LEVEL + 0.14, groundHeightAt(fx, fz) + 0.18);
      const floeG = new THREE.Group();
      floeG.position.set(fx, fy, fz);
      const slab = new THREE.Mesh(unitCyl, iceFloeMat);
      slab.scale.set(rx * 2, 0.42, rz * 2);
      const top = new THREE.Mesh(unitCyl, snowCapMat);
      top.scale.set(rx * 1.82, 0.16, rz * 1.82);
      top.position.y = 0.24;
      floeG.add(slab, top);
      root.add(floeG);
    }
  } else if (region === 'desert') {
    // Sculpted Saguaro & Prickly-Pear Cactus Garden across Golden Thar Dunes (Chapter 12 Top-Right Scene!)
    const cactusGreenMat = getMat(0x2e6f40, 0.72);
    const cactusFlowerMat = getMat(0xf43f5e, 0.45);
    const cactusWorldSpots: ReadonlyArray<readonly [number, number, number]> = [
      [-176, 64, 1.25],
      [-208, 60, 1.15],
      [-248, 66, 1.32],
      [-292, 74, 1.22],
      [-328, 92, 1.35],
      [-178, 152, 1.18],
      [-204, 174, 1.28],
      [-236, 194, 1.22],
      [-274, 186, 1.30],
      [-314, 166, 1.25],
      [-336, 134, 1.18],
      [-296, 114, 1.24],
      [-256, 102, 1.15],
      [-318, 212, 1.32],
      [-262, 218, 1.16],
      [-194, 206, 1.26],
      [-224, 78, 1.12],
      [-286, 142, 1.20],
    ];
    for (let i = 0; i < cactusWorldSpots.length; i++) {
      const [cx, cz, sc] = cactusWorldSpots[i];
      const cy = Math.max(WATER_LEVEL + 0.15, groundHeightAt(cx, cz));
      const cg = new THREE.Group();
      cg.position.set(cx, cy, cz);
      cg.rotation.y = i * 1.1;
      cg.scale.setScalar(sc);

      // Tall ribbed saguaro main column
      const stem = new THREE.Mesh(unitCyl, cactusGreenMat);
      stem.scale.set(0.68, 3.8, 0.68);
      stem.position.y = 1.9;
      const dome = new THREE.Mesh(unitSphere, cactusGreenMat);
      dome.scale.setScalar(0.62);
      dome.position.y = 3.8;
      cg.add(stem, dome);

      // Left & right saguaro arms
      for (const side of [-1, 1]) {
        const hArm = new THREE.Mesh(unitCyl, cactusGreenMat);
        hArm.scale.set(0.46, 0.95, 0.46);
        hArm.rotation.z = side * Math.PI * 0.5;
        hArm.position.set(side * 0.55, 1.8 + (side > 0 ? 0.35 : 0), 0);
        const vArm = new THREE.Mesh(unitCyl, cactusGreenMat);
        vArm.scale.set(0.46, 1.45, 0.46);
        vArm.position.set(side * 0.95, 2.45 + (side > 0 ? 0.35 : 0), 0);
        const flower = new THREE.Mesh(unitSphere, cactusFlowerMat);
        flower.scale.setScalar(0.24);
        flower.position.set(side * 0.95, 3.22 + (side > 0 ? 0.35 : 0), 0);
        cg.add(hArm, vArm, flower);
      }
      root.add(cg);
    }
  }

  // =========================================================================
  // 2. SCULPTED 3D ANIMAL RIG BUILDER FOR ALL ARCHETYPES
  // =========================================================================
  const specMap = new Map<string, BiomeWildlifeSpeciesSpec>();
  for (const s of ALL_BIOME_WILDLIFE_SPECIES) {
    specMap.set(s.id, s);
  }

  const buildAnimalRig = (actor: BiomeWildlifeActor): BuiltAnimalRig => {
    const spec = specMap.get(actor.speciesId)!;
    const rigRoot = new THREE.Group();
    const bodyPivot = new THREE.Group();
    const headPivot = new THREE.Group();
    rigRoot.add(bodyPivot);

    const pMat = getMat(spec.primaryColor, 0.72);
    const sMat = getMat(spec.secondaryColor, 0.74);
    const aMat = getMat(spec.accentColor, 0.55);

    let legFL: THREE.Object3D | undefined;
    let legFR: THREE.Object3D | undefined;
    let legBL: THREE.Object3D | undefined;
    let legBR: THREE.Object3D | undefined;
    let wingL: THREE.Object3D | undefined;
    let wingR: THREE.Object3D | undefined;
    let tail: THREE.Object3D | undefined;
    let extra: THREE.Object3D | undefined;

    const mkFourLegs = (w: number, h: number, zFront: number, zBack: number, mat = pMat) => {
      const mk = (x: number, z: number) => {
        const g = new THREE.Group();
        g.position.set(x, h, z);
        const m = new THREE.Mesh(unitCyl, mat);
        m.scale.set(w, h, w);
        m.position.y = -h * 0.5;
        g.add(m);
        bodyPivot.add(g);
        return g;
      };
      legFL = mk(-w * 1.15, zFront);
      legFR = mk(w * 1.15, zFront);
      legBL = mk(-w * 1.15, zBack);
      legBR = mk(w * 1.15, zBack);
    };

    switch (spec.archetype) {
      case 'elephant':
      case 'mammoth': {
        const isMammoth = spec.archetype === 'mammoth';
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(isMammoth ? 1.95 : 1.75, isMammoth ? 1.85 : 1.55, 2.55);
        torso.position.set(0, 1.72, 0);
        bodyPivot.add(torso);
        if (isMammoth) {
          const hump = new THREE.Mesh(unitSphere, sMat);
          hump.scale.set(1.45, 0.95, 1.35);
          hump.position.set(0, 2.45, 0.35);
          bodyPivot.add(hump);
        }
        mkFourLegs(0.46, 1.18, 0.78, -0.78, sMat);

        headPivot.position.set(0, 2.12, 1.35);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.set(1.08, isMammoth ? 1.25 : 1.0, 0.98);
        headPivot.add(head);

        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(unitBox, sMat);
          ear.scale.set(isMammoth ? 0.55 : 0.85, isMammoth ? 0.68 : 1.05, 0.12);
          ear.position.set(side * 0.78, 0.05, -0.1);
          ear.rotation.y = side * -0.28;
          const tusk = new THREE.Mesh(unitCone, ivoryMat);
          tusk.scale.set(isMammoth ? 0.22 : 0.14, isMammoth ? 1.55 : 0.85, isMammoth ? 0.22 : 0.14);
          tusk.rotation.x = Math.PI * (isMammoth ? 0.58 : 0.65);
          tusk.position.set(side * 0.32, -0.35, isMammoth ? 0.85 : 0.62);
          headPivot.add(ear, tusk);
        }
        const trunk = new THREE.Mesh(unitCyl, pMat);
        trunk.scale.set(0.3, 1.32, 0.3);
        trunk.position.set(0, -0.68, 0.58);
        trunk.rotation.x = 0.25;
        headPivot.add(trunk);
        extra = trunk;
        bodyPivot.add(headPivot);
        break;
      }

      case 'hippo': {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(1.65, 1.32, 2.35);
        torso.position.set(0, 1.18, 0);
        const belly = new THREE.Mesh(unitSphere, sMat);
        belly.scale.set(1.52, 0.75, 2.15);
        belly.position.set(0, 0.92, 0);
        bodyPivot.add(torso, belly);
        mkFourLegs(0.38, 0.76, 0.74, -0.74, sMat);

        headPivot.position.set(0, 1.32, 1.25);
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(1.02, 0.85, 0.95);
        const snout = new THREE.Mesh(unitBox, sMat);
        snout.scale.set(1.12, 0.72, 0.82);
        snout.position.set(0, -0.08, 0.58);
        headPivot.add(head, snout);
        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(unitSphere, pMat);
          ear.scale.setScalar(0.18);
          ear.position.set(side * 0.42, 0.46, -0.15);
          const eye = new THREE.Mesh(unitSphere, darkEyeMat);
          eye.scale.setScalar(0.12);
          eye.position.set(side * 0.38, 0.28, 0.22);
          const tusk = new THREE.Mesh(unitCone, ivoryMat);
          tusk.scale.set(0.1, 0.35, 0.1);
          tusk.position.set(side * 0.34, -0.22, 0.85);
          headPivot.add(ear, eye, tusk);
        }
        bodyPivot.add(headPivot);
        break;
      }

      case 'rhino': {
        const torso = new THREE.Mesh(unitBox, pMat);
        torso.scale.set(1.38, 1.28, 2.35);
        torso.position.set(0, 1.32, 0);
        const armorFront = new THREE.Mesh(unitBox, sMat);
        armorFront.scale.set(1.44, 1.34, 0.75);
        armorFront.position.set(0, 1.34, 0.65);
        const armorBack = new THREE.Mesh(unitBox, sMat);
        armorBack.scale.set(1.44, 1.32, 0.75);
        armorBack.position.set(0, 1.33, -0.65);
        bodyPivot.add(torso, armorFront, armorBack);
        mkFourLegs(0.36, 0.88, 0.75, -0.75, sMat);

        headPivot.position.set(0, 1.38, 1.32);
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(0.82, 0.78, 1.05);
        // Iconic large front nasal horn + secondary rear horn
        const mainHorn = new THREE.Mesh(unitCone, ivoryMat);
        mainHorn.scale.set(0.24, 0.92, 0.26);
        mainHorn.rotation.x = 0.35;
        mainHorn.position.set(0, 0.48, 0.46);
        const secondHorn = new THREE.Mesh(unitCone, ivoryMat);
        secondHorn.scale.set(0.18, 0.48, 0.18);
        secondHorn.rotation.x = 0.22;
        secondHorn.position.set(0, 0.35, 0.12);
        headPivot.add(head, mainHorn, secondHorn);
        bodyPivot.add(headPivot);
        break;
      }

      case 'giraffe': {
        const torso = new THREE.Mesh(unitBox, pMat);
        torso.scale.set(0.92, 1.05, 1.85);
        torso.position.set(0, 1.95, 0);
        torso.rotation.x = -0.14;
        bodyPivot.add(torso);
        for (let sp = -2; sp <= 2; sp++) {
          const patch = new THREE.Mesh(unitBox, sMat);
          patch.scale.set(0.96, 0.42, 0.28);
          patch.position.set(0, 1.95 + (sp % 2) * 0.18, sp * 0.34);
          bodyPivot.add(patch);
        }
        mkFourLegs(0.18, 1.55, 0.68, -0.68, pMat);

        headPivot.position.set(0, 2.38, 0.85);
        const neck = new THREE.Mesh(unitCyl, pMat);
        neck.scale.set(0.32, 2.35, 0.38);
        neck.position.set(0, 1.05, 0.48);
        neck.rotation.x = 0.36;
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(0.42, 0.42, 0.72);
        head.position.set(0, 2.18, 0.98);
        headPivot.add(neck, head);
        for (const side of [-1, 1]) {
          const ossicone = new THREE.Mesh(unitCyl, sMat);
          ossicone.scale.set(0.08, 0.32, 0.08);
          ossicone.position.set(side * 0.14, 2.48, 0.86);
          headPivot.add(ossicone);
        }
        bodyPivot.add(headPivot);
        break;
      }

      case 'zebra': {
        const torso = new THREE.Mesh(unitBox, pMat);
        torso.scale.set(0.82, 0.85, 1.75);
        torso.position.set(0, 1.25, 0);
        bodyPivot.add(torso);
        for (let st = -3; st <= 3; st++) {
          const stripe = new THREE.Mesh(unitBox, sMat);
          stripe.scale.set(0.86, 0.88, 0.12);
          stripe.position.set(0, 1.25, st * 0.24);
          bodyPivot.add(stripe);
        }
        mkFourLegs(0.18, 0.96, 0.62, -0.62, pMat);

        headPivot.position.set(0, 1.62, 0.82);
        const neck = new THREE.Mesh(unitCyl, pMat);
        neck.scale.set(0.28, 0.78, 0.34);
        neck.position.set(0, 0.32, 0.22);
        neck.rotation.x = 0.38;
        const mane = new THREE.Mesh(unitBox, sMat);
        mane.scale.set(0.12, 0.75, 0.18);
        mane.position.set(0, 0.38, 0.06);
        mane.rotation.x = 0.38;
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(0.4, 0.42, 0.68);
        head.position.set(0, 0.72, 0.46);
        headPivot.add(neck, mane, head);
        bodyPivot.add(headPivot);

        tail = new THREE.Mesh(unitCyl, sMat);
        tail.scale.set(0.12, 0.78, 0.12);
        tail.position.set(0, 1.15, -0.95);
        bodyPivot.add(tail);
        break;
      }

      case 'penguin': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.62, 1.12, 0.58);
        body.position.set(0, 0.68, 0);
        const belly = new THREE.Mesh(unitSphere, sMat);
        belly.scale.set(0.48, 0.92, 0.38);
        belly.position.set(0, 0.64, 0.16);
        bodyPivot.add(body, belly);

        headPivot.position.set(0, 1.26, 0.05);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.setScalar(0.44);
        const beak = new THREE.Mesh(unitCone, aMat);
        beak.scale.set(0.16, 0.36, 0.16);
        beak.rotation.x = Math.PI * 0.5;
        beak.position.set(0, -0.02, 0.28);
        headPivot.add(head, beak);
        bodyPivot.add(headPivot);

        const mkFlipper = (side: number) => {
          const fg = new THREE.Group();
          fg.position.set(side * 0.34, 0.85, 0);
          const blade = new THREE.Mesh(unitBox, pMat);
          blade.scale.set(0.1, 0.58, 0.22);
          blade.position.y = -0.24;
          fg.add(blade);
          bodyPivot.add(fg);
          return fg;
        };
        wingL = mkFlipper(-1);
        wingR = mkFlipper(1);
        break;
      }

      case 'ostrich': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.88, 0.85, 1.25);
        body.position.set(0, 1.35, 0);
        const plume = new THREE.Mesh(unitSphere, sMat);
        plume.scale.set(0.65, 0.55, 0.62);
        plume.position.set(0, 1.42, -0.58);
        bodyPivot.add(body, plume);
        mkFourLegs(0.14, 1.12, 0.12, -0.12, aMat);

        headPivot.position.set(0, 1.65, 0.52);
        const neck = new THREE.Mesh(unitCyl, sMat);
        neck.scale.set(0.18, 1.15, 0.18);
        neck.position.set(0, 0.52, 0.18);
        neck.rotation.x = 0.22;
        const head = new THREE.Mesh(unitSphere, sMat);
        head.scale.setScalar(0.32);
        head.position.set(0, 1.12, 0.32);
        const beak = new THREE.Mesh(unitCone, aMat);
        beak.scale.set(0.16, 0.34, 0.16);
        beak.rotation.x = Math.PI * 0.5;
        beak.position.set(0, 1.1, 0.52);
        headPivot.add(neck, head, beak);
        bodyPivot.add(headPivot);
        break;
      }

      case 'camel': {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(1.15, 1.15, 2.15);
        torso.position.set(0, 1.75, 0);
        const hump = new THREE.Mesh(unitSphere, sMat);
        hump.scale.set(0.82, 0.75, 0.95);
        hump.position.set(0, 2.42, -0.05);
        bodyPivot.add(torso, hump);
        mkFourLegs(0.24, 1.35, 0.72, -0.72, sMat);

        headPivot.position.set(0, 2.1, 1.05);
        const neck = new THREE.Mesh(unitCyl, pMat);
        neck.scale.set(0.34, 1.25, 0.38);
        neck.position.set(0, 0.45, 0.32);
        neck.rotation.x = 0.42;
        const snout = new THREE.Mesh(unitBox, pMat);
        snout.scale.set(0.42, 0.38, 0.72);
        snout.position.set(0, 1.05, 0.68);
        headPivot.add(neck, snout);
        bodyPivot.add(headPivot);

        tail = new THREE.Mesh(unitCyl, sMat);
        tail.scale.set(0.12, 0.75, 0.12);
        tail.position.set(0, 1.55, -1.12);
        bodyPivot.add(tail);
        break;
      }

      case 'bear': {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(1.35, 1.22, 1.95);
        torso.position.set(0, 1.18, 0);
        const chestPatch = new THREE.Mesh(unitSphere, aMat);
        chestPatch.scale.set(0.75, 0.65, 0.4);
        chestPatch.position.set(0, 1.15, 0.86);
        bodyPivot.add(torso, chestPatch);
        mkFourLegs(0.34, 0.85, 0.62, -0.62, sMat);

        headPivot.position.set(0, 1.48, 1.02);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.set(0.75, 0.68, 0.82);
        const snout = new THREE.Mesh(unitCyl, sMat);
        snout.scale.set(0.36, 0.42, 0.36);
        snout.rotation.x = Math.PI * 0.5;
        snout.position.set(0, -0.06, 0.45);
        headPivot.add(head, snout);
        for (const side of [-1, 1]) {
          const ear = new THREE.Mesh(unitSphere, pMat);
          ear.scale.setScalar(0.22);
          ear.position.set(side * 0.32, 0.32, -0.05);
          headPivot.add(ear);
        }
        bodyPivot.add(headPivot);
        break;
      }

      case 'big_cat': {
        const torso = new THREE.Mesh(unitBox, pMat);
        torso.scale.set(0.82, 0.74, 1.85);
        torso.position.set(0, 1.05, 0);
        bodyPivot.add(torso);

        // Stripes/rosettes or lion mane
        if (spec.id.includes('lion')) {
          const mane = new THREE.Mesh(unitSphere, sMat);
          mane.scale.set(1.18, 1.18, 0.95);
          mane.position.set(0, 1.32, 0.82);
          bodyPivot.add(mane);
        } else {
          for (let st = -2; st <= 2; st++) {
            const stripe = new THREE.Mesh(unitBox, sMat);
            stripe.scale.set(0.86, 0.68, 0.14);
            stripe.position.set(0, 1.06, st * 0.32);
            bodyPivot.add(stripe);
          }
        }
        mkFourLegs(0.22, 0.82, 0.66, -0.66, pMat);

        headPivot.position.set(0, 1.38, 1.05);
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(0.62, 0.56, 0.68);
        const muzzle = new THREE.Mesh(unitBox, aMat);
        muzzle.scale.set(0.42, 0.32, 0.35);
        muzzle.position.set(0, -0.08, 0.38);
        headPivot.add(head, muzzle);
        bodyPivot.add(headPivot);

        tail = new THREE.Mesh(unitCyl, sMat);
        tail.scale.set(0.12, 1.05, 0.12);
        tail.rotation.x = -0.65;
        tail.position.set(0, 0.95, -1.18);
        bodyPivot.add(tail);
        break;
      }

      case 'deer_antelope': {
        const torso = new THREE.Mesh(unitBox, pMat);
        torso.scale.set(0.72, 0.72, 1.58);
        torso.position.set(0, 1.18, 0);
        const belly = new THREE.Mesh(unitBox, sMat);
        belly.scale.set(0.74, 0.25, 1.42);
        belly.position.set(0, 0.92, 0);
        bodyPivot.add(torso, belly);
        mkFourLegs(0.16, 0.95, 0.56, -0.56, pMat);

        headPivot.position.set(0, 1.55, 0.78);
        const neck = new THREE.Mesh(unitCyl, pMat);
        neck.scale.set(0.24, 0.72, 0.28);
        neck.position.set(0, 0.28, 0.18);
        neck.rotation.x = 0.32;
        const head = new THREE.Mesh(unitBox, pMat);
        head.scale.set(0.38, 0.36, 0.58);
        head.position.set(0, 0.68, 0.38);
        headPivot.add(neck, head);

        // Antlers / spiral horns
        for (const side of [-1, 1]) {
          const horn = new THREE.Mesh(unitCyl, aMat);
          horn.scale.set(0.08, 0.68, 0.08);
          horn.position.set(side * 0.18, 1.08, 0.22);
          horn.rotation.z = side * -0.28;
          horn.rotation.x = -0.22;
          headPivot.add(horn);
        }
        bodyPivot.add(headPivot);
        break;
      }

      case 'primate': {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(0.68, 0.85, 0.95);
        torso.position.set(0, 0.95, 0);
        bodyPivot.add(torso);
        mkFourLegs(0.16, 0.65, 0.34, -0.34, sMat);

        headPivot.position.set(0, 1.38, 0.46);
        const head = new THREE.Mesh(unitSphere, sMat);
        head.scale.setScalar(0.52);
        const face = new THREE.Mesh(unitSphere, pMat);
        face.scale.setScalar(0.38);
        face.position.set(0, -0.02, 0.16);
        headPivot.add(head, face);
        for (const side of [-1, 1]) {
          const eye = new THREE.Mesh(unitSphere, spec.activity === 'nocturnal' ? amberEyeMat : darkEyeMat);
          eye.scale.setScalar(spec.activity === 'nocturnal' ? 0.16 : 0.09);
          eye.position.set(side * 0.13, 0.04, 0.32);
          headPivot.add(eye);
        }
        bodyPivot.add(headPivot);

        tail = new THREE.Mesh(unitCyl, pMat);
        tail.scale.set(0.1, 1.15, 0.1);
        tail.rotation.x = 0.75;
        tail.position.set(0, 1.25, -0.68);
        bodyPivot.add(tail);
        break;
      }

      case 'porcupine': {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(0.85, 0.75, 1.25);
        torso.position.set(0, 0.62, 0);
        bodyPivot.add(torso);
        // Fan of black-and-white crest quills
        for (let q = 0; q < 9; q++) {
          const quill = new THREE.Mesh(unitCone, q % 2 === 0 ? sMat : pMat);
          quill.scale.set(0.12, 0.95, 0.12);
          quill.rotation.x = -0.82 - (q % 3) * 0.18;
          quill.position.set(((q % 3) - 1) * 0.22, 0.95, -0.15 - Math.floor(q / 3) * 0.25);
          bodyPivot.add(quill);
        }
        headPivot.position.set(0, 0.65, 0.65);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.set(0.45, 0.42, 0.55);
        headPivot.add(head);
        bodyPivot.add(headPivot);
        break;
      }

      case 'peacock': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.65, 0.68, 0.98);
        body.position.set(0, 0.82, 0);
        bodyPivot.add(body);

        headPivot.position.set(0, 1.32, 0.45);
        const neck = new THREE.Mesh(unitCyl, pMat);
        neck.scale.set(0.18, 0.68, 0.18);
        const crown = new THREE.Mesh(unitCone, aMat);
        crown.scale.set(0.16, 0.28, 0.16);
        crown.position.set(0, 0.48, 0.05);
        headPivot.add(neck, crown);
        bodyPivot.add(headPivot);

        // Iridescent emerald-gold fanned train feathers
        const fanG = new THREE.Group();
        fanG.position.set(0, 1.05, -0.48);
        const fan = new THREE.Mesh(unitCyl, sMat);
        fan.scale.set(1.85, 0.12, 1.65);
        fan.rotation.x = Math.PI * 0.42;
        fanG.add(fan);
        for (let e = -2; e <= 2; e++) {
          const eyeSpot = new THREE.Mesh(unitSphere, aMat);
          eyeSpot.scale.setScalar(0.18);
          eyeSpot.position.set(e * 0.32, 0.45 - Math.abs(e) * 0.08, -0.08);
          fanG.add(eyeSpot);
        }
        bodyPivot.add(fanG);
        tail = fanG;
        break;
      }

      case 'hornbill':
      case 'owl':
      case 'bird_perched': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.58, 0.72, 0.78);
        body.position.set(0, 0.95, 0);
        const breast = new THREE.Mesh(unitSphere, sMat);
        breast.scale.set(0.48, 0.58, 0.45);
        breast.position.set(0, 0.92, 0.22);
        bodyPivot.add(body, breast);

        headPivot.position.set(0, 1.42, 0.26);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.setScalar(0.48);
        headPivot.add(head);

        if (spec.archetype === 'hornbill') {
          const bill = new THREE.Mesh(unitCone, sMat);
          bill.scale.set(0.24, 0.78, 0.28);
          bill.rotation.x = Math.PI * 0.52;
          bill.position.set(0, 0.02, 0.48);
          const casque = new THREE.Mesh(unitBox, aMat);
          casque.scale.set(0.22, 0.18, 0.48);
          casque.position.set(0, 0.18, 0.36);
          headPivot.add(bill, casque);
        } else if (spec.archetype === 'owl') {
          for (const side of [-1, 1]) {
            const eye = new THREE.Mesh(unitSphere, amberEyeMat);
            eye.scale.setScalar(0.16);
            eye.position.set(side * 0.14, 0.04, 0.22);
            headPivot.add(eye);
          }
        }
        bodyPivot.add(headPivot);
        break;
      }

      case 'bird_soaring':
      case 'bat': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.52, 0.42, 1.15);
        bodyPivot.add(body);

        const mkWing = (side: number) => {
          const wg = new THREE.Group();
          wg.position.set(side * 0.24, 0.04, 0);
          const blade = new THREE.Mesh(unitBox, sMat);
          blade.scale.set(1.45, 0.08, 0.62);
          blade.position.x = side * 0.72;
          wg.add(blade);
          bodyPivot.add(wg);
          return wg;
        };
        wingL = mkWing(-1);
        wingR = mkWing(1);
        break;
      }

      case 'crocodile':
      case 'reptile_lizard': {
        const isCroc = spec.archetype === 'crocodile';
        const body = new THREE.Mesh(unitBox, pMat);
        body.scale.set(isCroc ? 0.92 : 0.55, isCroc ? 0.38 : 0.28, isCroc ? 2.45 : 1.35);
        body.position.set(0, 0.32, 0);
        bodyPivot.add(body);
        mkFourLegs(0.16, 0.28, 0.55, -0.55, sMat);

        headPivot.position.set(0, 0.36, isCroc ? 1.45 : 0.85);
        const snout = new THREE.Mesh(unitBox, pMat);
        snout.scale.set(isCroc ? 0.62 : 0.38, 0.26, isCroc ? 1.15 : 0.55);
        headPivot.add(snout);
        bodyPivot.add(headPivot);

        tail = new THREE.Mesh(unitCone, sMat);
        tail.scale.set(isCroc ? 0.52 : 0.32, isCroc ? 1.95 : 1.25, 0.32);
        tail.rotation.x = -Math.PI * 0.5;
        tail.position.set(0, 0.3, isCroc ? -1.85 : -1.1);
        bodyPivot.add(tail);
        break;
      }

      case 'seal': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(0.85, 0.62, 1.65);
        body.position.set(0, 0.38, 0);
        bodyPivot.add(body);

        headPivot.position.set(0, 0.62, 0.78);
        const head = new THREE.Mesh(unitSphere, sMat);
        head.scale.setScalar(0.52);
        headPivot.add(head);
        bodyPivot.add(headPivot);

        for (const side of [-1, 1]) {
          const flipper = new THREE.Mesh(unitBox, pMat);
          flipper.scale.set(0.55, 0.1, 0.32);
          flipper.position.set(side * 0.58, 0.18, 0.25);
          bodyPivot.add(flipper);
        }
        break;
      }

      case 'whale': {
        const body = new THREE.Mesh(unitSphere, pMat);
        body.scale.set(1.95, 1.25, 4.2);
        body.position.set(0, 0.2, 0);
        const belly = new THREE.Mesh(unitSphere, sMat);
        belly.scale.set(1.75, 0.75, 3.6);
        belly.position.set(0, -0.05, 0.15);
        bodyPivot.add(body, belly);

        const tailG = new THREE.Group();
        tailG.position.set(0, 0.35, -2.15);
        const fluke = new THREE.Mesh(unitBox, pMat);
        fluke.scale.set(1.85, 0.14, 0.72);
        tailG.add(fluke);
        bodyPivot.add(tailG);
        tail = tailG;

        // Mist blow-spout
        const spout = new THREE.Mesh(unitCone, getMat(0xe0f2fe, 0.2, 0xbae6fd, 0.6));
        spout.scale.set(0.55, 1.65, 0.55);
        spout.rotation.x = Math.PI;
        spout.position.set(0, 1.45, 0.65);
        bodyPivot.add(spout);
        extra = spout;
        break;
      }

      case 'frog':
      case 'small_mammal':
      default: {
        const torso = new THREE.Mesh(unitSphere, pMat);
        torso.scale.set(0.58, 0.52, 0.92);
        torso.position.set(0, 0.48, 0);
        bodyPivot.add(torso);
        mkFourLegs(0.12, 0.38, 0.28, -0.28, sMat);

        headPivot.position.set(0, 0.72, 0.45);
        const head = new THREE.Mesh(unitSphere, pMat);
        head.scale.setScalar(0.42);
        headPivot.add(head);

        if (spec.id.includes('rabbit') || spec.id.includes('fox')) {
          for (const side of [-1, 1]) {
            const ear = new THREE.Mesh(unitCone, sMat);
            ear.scale.set(0.14, 0.48, 0.12);
            ear.position.set(side * 0.15, 0.34, -0.04);
            headPivot.add(ear);
          }
        }
        bodyPivot.add(headPivot);
        break;
      }
    }

    rigRoot.scale.setScalar(actor.scale);
    rigRoot.position.set(actor.x, actor.y, actor.z);
    rigRoot.rotation.y = actor.heading;
    root.add(rigRoot);

    return {
      root: rigRoot,
      bodyPivot,
      headPivot,
      legFL,
      legFR,
      legBL,
      legBR,
      wingL,
      wingR,
      tail,
      extra,
    };
  };

  const actors = createBiomeWildlifeActors(region);
  const rigs = actors.map((a) => buildAnimalRig(a));

  const update = (elapsed: number, timeHours = 12.0) => {
    stepBiomeWildlifeActors(actors, elapsed, timeHours);

    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      const rig = rigs[i];
      rig.root.position.set(a.x, a.y, a.z);
      rig.root.rotation.y = a.heading;

      const strideRate = a.isActiveNow ? 7.4 : 3.2;
      const stride = Math.sin(elapsed * strideRate + a.phase) * (a.isActiveNow ? 0.58 : 0.22);
      if (rig.legFL) rig.legFL.rotation.x = stride;
      if (rig.legBR) rig.legBR.rotation.x = stride;
      if (rig.legFR) rig.legFR.rotation.x = -stride;
      if (rig.legBL) rig.legBL.rotation.x = -stride;

      if (!a.inWater && a.altitudeOffset === 0) {
        rig.bodyPivot.position.y = Math.abs(Math.sin(elapsed * strideRate + a.phase)) * 0.14;
      }

      if (rig.wingL && rig.wingR) {
        const flap = Math.sin(elapsed * 7.8 + a.phase) * 0.54;
        rig.wingL.rotation.z = flap;
        rig.wingR.rotation.z = -flap;
      }

      if (rig.tail) {
        rig.tail.rotation.y = Math.sin(elapsed * 4.4 + a.phase) * 0.32;
      }

      if (rig.headPivot) {
        rig.headPivot.rotation.y = Math.sin(elapsed * 2.1 + a.phase) * (a.archetype === 'owl' ? 0.65 : 0.26);
      }

      if (rig.extra && (a.archetype === 'elephant' || a.archetype === 'mammoth')) {
        rig.extra.rotation.x = 0.25 + Math.sin(elapsed * 2.6 + a.phase) * 0.32;
      } else if (rig.extra && a.archetype === 'whale') {
        const spoutPulse = 0.6 + 0.5 * Math.sin(elapsed * 2.4 + a.phase);
        rig.extra.scale.set(0.55 * spoutPulse, 1.65 * spoutPulse, 0.55 * spoutPulse);
      }
    }

    // Pulse twilight firefly canopy orbs on Dinosaur Island
    for (let f = 0; f < fireflyOrbs.length; f++) {
      const orb = fireflyOrbs[f];
      orb.position.y += Math.sin(elapsed * 2.6 + f) * 0.004;
    }
  };

  return {
    root,
    actors,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
