import * as THREE from 'three';
import {
  DINO_SANCTUARY_SPECIES_MAP,
  type DinoSanctuaryState,
  type SanctuaryCreatureInstance,
  type SanctuarySpeciesSpec,
} from '../game/dinoSanctuaryCatalog';
import { DINOSAUR_LAKE_WATER_Y, dinoCrystalLakeNormDist } from '../game/dinosaurIsland';
import { WATER_LEVEL, groundHeightAt } from '../game/terrain';
import { createAnatomicalTrexRig, type AnatomicalTrexRig } from './trexVisualUpgrade';

interface ArticulatedCreatureRig {
  id: string;
  speciesId: string;
  root: THREE.Group;
  bodyGroup: THREE.Group;
  legs: THREE.Object3D[];
  wings: THREE.Object3D[];
  tail: THREE.Object3D | null;
  head: THREE.Object3D | null;
  trunk: THREE.Object3D | null;
  baseScale: number;
  domain: 'land' | 'sky' | 'ocean';
  heroTrexRig?: AnatomicalTrexRig;
}

interface FoodMeshEntry {
  id: string;
  group: THREE.Group;
}

interface BurstMeshEntry {
  id: string;
  group: THREE.Group;
  particles: { mesh: THREE.Mesh; vx: number; vy: number; vz: number }[];
}

export interface DinoSanctuaryWorld3D {
  root: THREE.Group;
  update: (
    state: DinoSanctuaryState,
    elapsed: number,
    dt?: number,
    cameraX?: number,
    cameraY?: number,
    cameraZ?: number,
    lanternStrength?: number
  ) => void;
  dispose: () => void;
}

type LimbStyle = 'column' | 'digitigrade' | 'slender' | 'stout';

export function createDinoSanctuaryWorld3D(isSoftwareGl = false): DinoSanctuaryWorld3D {
  const root = new THREE.Group();
  root.name = 'DinoSanctuary75SpeciesRoot';

  const creaturesGroup = new THREE.Group();
  const foodsGroup = new THREE.Group();
  const burstsGroup = new THREE.Group();
  root.add(creaturesGroup, foodsGroup, burstsGroup);

  // Shared organic unit geometries — disposed cleanly on teardown
  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitSphere = new THREE.SphereGeometry(0.5, 14, 10);
  const unitCyl = new THREE.CylinderGeometry(0.5, 0.5, 1, 12);
  const unitTaperCyl = new THREE.CylinderGeometry(0.32, 0.52, 1, 12);
  const unitCone = new THREE.ConeGeometry(0.5, 1, 10);
  const unitOcta = new THREE.OctahedronGeometry(0.5, 0);
  const unitTorus = new THREE.TorusGeometry(0.5, 0.16, 8, 16);
  const selectionRingGeo = new THREE.RingGeometry(1.7, 2.15, 28);
  selectionRingGeo.rotateX(-Math.PI / 2);

  const sharedGeometries: THREE.BufferGeometry[] = [
    unitBox,
    unitSphere,
    unitCyl,
    unitTaperCyl,
    unitCone,
    unitOcta,
    unitTorus,
    selectionRingGeo,
  ];

  // Cached PBR materials with roughness variation for crisp, organic shading
  const materialCache = new Map<string, THREE.MeshStandardMaterial>();
  const getMat = (
    color: number,
    roughness = 0.78,
    metalness = 0.05,
    emissive = 0x000000,
    emissiveIntensity = 0
  ): THREE.MeshStandardMaterial => {
    const key = `${color}_${roughness.toFixed(2)}_${metalness.toFixed(2)}_${emissive}_${emissiveIntensity.toFixed(2)}`;
    const existing = materialCache.get(key);
    if (existing) return existing;
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness,
      emissive,
      emissiveIntensity,
    });
    materialCache.set(key, mat);
    return mat;
  };

  const selectionRingMat = new THREE.MeshBasicMaterial({
    color: 0xffd166,
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.88,
    depthWrite: false,
  });
  const selectionRing = new THREE.Mesh(selectionRingGeo, selectionRingMat);
  selectionRing.visible = false;
  selectionRing.renderOrder = 3;
  root.add(selectionRing);

  const eyeBlackMat = getMat(0x111316, 0.2, 0.14);
  const eyeWhiteMat = getMat(0xf7f8fa, 0.28, 0.05);
  const eyeAmberMat = getMat(0xf6c945, 0.22, 0.1, 0xd4961a, 0.38);
  const eyeEmeraldMat = getMat(0x34d399, 0.22, 0.1, 0x10b981, 0.45);
  const eyeRedMat = getMat(0xd93838, 0.22, 0.1, 0xb82222, 0.42);
  const toothMat = getMat(0xf4efe2, 0.38, 0.05);
  const clawMat = getMat(0x2d2926, 0.35, 0.12);

  const addPart = (
    parent: THREE.Object3D,
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    sx: number,
    sy: number,
    sz: number,
    x: number,
    y: number,
    z: number,
    rx = 0,
    ry = 0,
    rz = 0
  ): THREE.Mesh => {
    const m = new THREE.Mesh(geo, mat);
    m.scale.set(sx, sy, sz);
    m.position.set(x, y, z);
    if (rx || ry || rz) m.rotation.set(rx, ry, rz);
    m.castShadow = false;
    m.receiveShadow = true;
    parent.add(m);
    return m;
  };

  const addEyes = (
    headGroup: THREE.Object3D,
    halfWidth: number,
    y: number,
    z: number,
    size = 0.14,
    eyeMat: THREE.Material = eyeBlackMat
  ) => {
    addPart(headGroup, unitSphere, eyeWhiteMat, size * 1.24, size * 1.24, size * 0.72, -halfWidth, y, z);
    addPart(headGroup, unitSphere, eyeWhiteMat, size * 1.24, size * 1.24, size * 0.72, halfWidth, y, z);
    addPart(headGroup, unitSphere, eyeMat, size * 0.78, size * 0.78, size * 0.78, -halfWidth * 1.03, y, z + size * 0.2);
    addPart(headGroup, unitSphere, eyeMat, size * 0.78, size * 0.78, size * 0.78, halfWidth * 1.03, y, z + size * 0.2);
  };

  /**
   * Sculpted organic limbs tailored to each animal family (NO rectangular stick boxes!)
   */
  const addSculptedLimb = (
    parent: THREE.Object3D,
    mat: THREE.Material,
    footMat: THREE.Material,
    x: number,
    y: number,
    z: number,
    thick: number,
    h: number,
    style: LimbStyle
  ): THREE.Group => {
    const pivot = new THREE.Group();
    pivot.position.set(x, y, z);

    if (style === 'digitigrade') {
      // Muscular upper thigh + angled lower shin + 3-toed clawed dinosaur/bird foot
      addPart(pivot, unitSphere, mat, thick * 1.25, h * 0.54, thick * 1.55, 0, -h * 0.22, -thick * 0.08, -0.22, 0, 0);
      addPart(pivot, unitTaperCyl, mat, thick * 0.72, h * 0.56, thick * 0.78, 0, -h * 0.64, -thick * 0.18, 0.26, 0, 0);
      addPart(pivot, unitSphere, footMat, thick * 0.95, h * 0.14, thick * 1.25, 0, -h + h * 0.07, thick * 0.16);
      for (const toe of [-1, 0, 1]) {
        addPart(
          pivot,
          unitCone,
          clawMat,
          thick * 0.24,
          thick * 0.68,
          thick * 0.24,
          toe * thick * 0.3,
          -h + h * 0.06,
          thick * 0.68,
          Math.PI * 0.5,
          toe * 0.18,
          0
        );
      }
    } else if (style === 'column') {
      // Massive elephant / sauropod cylindrical pillar leg with rounded toe pad
      addPart(pivot, unitSphere, mat, thick * 1.18, h * 0.34, thick * 1.18, 0, -h * 0.12, 0);
      addPart(pivot, unitCyl, mat, thick * 0.96, h * 0.86, thick * 0.96, 0, -h * 0.52, 0);
      addPart(pivot, unitCyl, footMat, thick * 1.16, h * 0.16, thick * 1.18, 0, -h + h * 0.08, thick * 0.06);
    } else if (style === 'slender') {
      // Agile tapered leg with knee joint & neat hoof/paw (big cats, deer, giraffe, zebra, wolf, fox)
      addPart(pivot, unitTaperCyl, mat, thick * 1.15, h * 0.52, thick * 1.15, 0, -h * 0.24, 0, 0.08, 0, 0);
      addPart(pivot, unitSphere, mat, thick * 0.72, thick * 0.72, thick * 0.72, 0, -h * 0.5, thick * 0.04);
      addPart(pivot, unitTaperCyl, mat, thick * 0.74, h * 0.5, thick * 0.74, 0, -h * 0.74, 0, -0.06, 0, 0);
      addPart(pivot, unitSphere, footMat, thick * 0.92, h * 0.14, thick * 1.12, 0, -h + h * 0.07, thick * 0.12);
    } else {
      // Stout rounded limb with broad paw/hoof (bears, rhino, hippo, stegosaurus, triceratops, ankylosaurus)
      addPart(pivot, unitSphere, mat, thick * 1.18, h * 0.5, thick * 1.24, 0, -h * 0.22, 0);
      addPart(pivot, unitTaperCyl, mat, thick * 0.94, h * 0.62, thick * 0.96, 0, -h * 0.62, 0);
      addPart(pivot, unitSphere, footMat, thick * 1.15, h * 0.18, thick * 1.32, 0, -h + h * 0.09, thick * 0.14);
    }

    parent.add(pivot);
    return pivot;
  };

  const buildSpeciesRig = (
    creature: SanctuaryCreatureInstance,
    spec: SanctuarySpeciesSpec
  ): ArticulatedCreatureRig => {
    // Stage 1 Representative Dinosaur Visual Proof: Tyrannosaurus rex uses the dedicated
    // anatomical multi-joint rig with PBR reptilian textures, 3-tier LODs & stride-locked locomotion.
    if (spec.id === 'trex') {
      const heroScale = Math.max(1.45, creature.scale * 1.18);
      const heroTrex = createAnatomicalTrexRig({
        scale: heroScale,
        dorsalHex: 0x3b472d,
        flankHex: 0x5c6844,
        stripeHex: 0x262d1e,
        bellyHex: 0x998e6e,
        castShadow: !isSoftwareGl,
        seed: 1993 + (creature.id.length * 97),
      });
      creaturesGroup.add(heroTrex.root);
      return {
        id: creature.id,
        speciesId: creature.speciesId,
        root: heroTrex.root,
        bodyGroup: heroTrex.bodyPivot,
        legs: [],
        wings: [],
        tail: null,
        head: null,
        trunk: null,
        baseScale: heroScale * 1.5,
        domain: creature.domain,
        heroTrexRig: heroTrex,
      };
    }

    const rootGroup = new THREE.Group();
    const bodyGroup = new THREE.Group();
    rootGroup.add(bodyGroup);

    const legs: THREE.Object3D[] = [];
    const wings: THREE.Object3D[] = [];
    let tail: THREE.Object3D | null = null;
    let head: THREE.Object3D | null = null;
    let trunk: THREE.Object3D | null = null;

    const id = spec.id;
    const isOcean = spec.domain === 'ocean';
    const isSky = spec.domain === 'sky';
    const mainMat = getMat(
      spec.primaryColor,
      isOcean ? 0.3 : 0.7,
      isOcean ? 0.14 : 0.06,
      spec.primaryColor,
      0.11
    );
    const secMat = getMat(
      spec.secondaryColor,
      isOcean ? 0.34 : 0.78,
      0.04,
      spec.secondaryColor,
      0.08
    );
    const accMat = getMat(spec.accentColor, 0.38, 0.12, spec.accentColor, 0.15);
    const hornMat = getMat(0xf0e8d4, 0.34, 0.08, 0xded3bc, 0.08);

    // =========================================================================
    // 1. SKY FLYERS (Pteranodon, Quetzalcoatlus, Golden Eagle)
    // =========================================================================
    if (isSky) {
      const isEagle = id === 'eagle';
      const isQuetzal = id === 'quetzal';
      addPart(bodyGroup, unitSphere, mainMat, 0.72, 0.56, 1.52, 0, 0, 0);
      addPart(bodyGroup, unitSphere, secMat, 0.58, 0.42, 1.14, 0, -0.14, 0.1);

      const headPivot = new THREE.Group();
      headPivot.position.set(0, 0.18, 0.72);
      bodyGroup.add(headPivot);
      head = headPivot;

      if (isEagle) {
        addPart(headPivot, unitTaperCyl, secMat, 0.38, 0.42, 0.38, 0, 0.04, 0.04, 0.65, 0, 0);
        addPart(headPivot, unitSphere, secMat, 0.48, 0.44, 0.54, 0, 0.1, 0.2);
        addPart(headPivot, unitCone, accMat, 0.22, 0.44, 0.22, 0, -0.02, 0.54, Math.PI * 0.6, 0, 0);
        addEyes(headPivot, 0.2, 0.14, 0.34, 0.1, eyeAmberMat);
      } else {
        const beakLen = isQuetzal ? 1.65 : 1.12;
        addPart(headPivot, unitTaperCyl, mainMat, 0.28, isQuetzal ? 0.95 : 0.55, 0.28, 0, 0.08, 0.22, Math.PI * 0.42, 0, 0);
        addPart(headPivot, unitSphere, mainMat, 0.34, 0.32, 0.52, 0, 0.14, 0.46);
        addPart(headPivot, unitCone, accMat, 0.22, beakLen, 0.22, 0, 0.1, 0.62 + beakLen * 0.45, Math.PI * 0.5, 0, 0);
        // Swept aerodynamic cranial crest
        addPart(headPivot, unitCone, secMat, 0.16, isQuetzal ? 1.15 : 0.98, 0.36, 0, 0.32, -0.08, -Math.PI * 0.42, 0, 0);
        addEyes(headPivot, 0.18, 0.16, 0.52, 0.1, eyeAmberMat);
      }

      const span = isQuetzal ? 3.35 : isEagle ? 2.25 : 2.68;
      for (const side of [-1, 1]) {
        const wp = new THREE.Group();
        wp.position.set(side * 0.3, 0.12, 0.06);
        addPart(wp, unitCyl, mainMat, 0.12, span * 0.52, 0.12, side * span * 0.26, 0.02, 0.22, 0, 0, Math.PI * 0.5);
        addPart(wp, unitBox, mainMat, span * 0.54, 0.06, 0.92, side * span * 0.27, 0, -0.08);
        addPart(wp, unitBox, secMat, span * 0.5, 0.05, 0.64, side * span * 0.74, -0.02, -0.22, 0, -side * 0.18, 0);
        if (isEagle) {
          for (let f = 0; f < 4; f++) {
            addPart(wp, unitCone, accMat, 0.14, 0.52, 0.06, side * (span * 0.95), -0.02, -0.06 - f * 0.14, 0, 0, -side * Math.PI * 0.5);
          }
        }
        bodyGroup.add(wp);
        wings.push(wp);
      }

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.02, -0.74);
      addPart(tailPivot, unitCone, secMat, isEagle ? 0.78 : 0.38, 0.82, 0.09, 0, 0, -0.38, -Math.PI * 0.5, 0, 0);
      bodyGroup.add(tailPivot);
      tail = tailPivot;
    }
    // =========================================================================
    // 2. OCEAN WILDLIFE & WATER DINOSAURS (13 Species — Hydrodynamic Silhouettes!)
    // =========================================================================
    else if (isOcean) {
      const isTurtle = id === 'seaturtle';
      const isManta = id === 'mantaray';
      const isPlesio = id === 'plesiosaur';
      const isMosa = id === 'mosasaurus';
      const isShark = id === 'shark' || id === 'megalodon';
      const isWhale = id === 'whale' || id === 'orca';
      const isFish = id === 'clownfish' || id === 'bluetang';
      const isOtter = id === 'otter';

      if (isTurtle) {
        // Domed hexagonal carapace shell + cream plastron + graceful flippers
        addPart(bodyGroup, unitSphere, mainMat, 1.44, 0.68, 1.66, 0, 0.14, 0);
        addPart(bodyGroup, unitTorus, accMat, 1.38, 1.56, 0.35, 0, 0.04, 0, Math.PI * 0.5, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, 1.18, 0.32, 1.38, 0, -0.08, 0);
        const hp = new THREE.Group();
        hp.position.set(0, 0.06, 0.86);
        addPart(hp, unitTaperCyl, secMat, 0.28, 0.36, 0.28, 0, 0, 0.04, Math.PI * 0.5, 0, 0);
        addPart(hp, unitSphere, secMat, 0.44, 0.36, 0.52, 0, 0.02, 0.24);
        addEyes(hp, 0.18, 0.08, 0.38, 0.09);
        bodyGroup.add(hp);
        head = hp;
        for (const side of [-1, 1]) {
          const fp = new THREE.Group();
          fp.position.set(side * 0.64, -0.04, 0.36);
          addPart(fp, unitSphere, secMat, 1.05, 0.12, 0.44, side * 0.46, 0, -0.08, 0, -side * 0.28, 0);
          bodyGroup.add(fp);
          wings.push(fp);
          addPart(bodyGroup, unitSphere, secMat, 0.48, 0.1, 0.32, side * 0.56, -0.08, -0.66, 0, side * 0.32, 0);
        }
      } else if (isManta) {
        addPart(bodyGroup, unitSphere, mainMat, 1.25, 0.26, 1.4, 0, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, 1.05, 0.14, 1.15, 0, -0.08, 0);
        for (const side of [-1, 1]) {
          const wp = new THREE.Group();
          wp.position.set(side * 0.4, 0, 0.06);
          addPart(wp, unitCone, mainMat, 1.35, 1.85, 0.12, side * 0.85, 0, -0.1, 0, 0, -side * Math.PI * 0.5);
          addPart(wp, unitCone, accMat, 0.2, 0.56, 0.14, side * 0.26, 0, 0.84, Math.PI * 0.5, 0, 0);
          bodyGroup.add(wp);
          wings.push(wp);
        }
        const tp = new THREE.Group();
        tp.position.set(0, 0, -0.7);
        addPart(tp, unitCone, mainMat, 0.12, 1.85, 0.12, 0, 0, -0.92, -Math.PI * 0.5, 0, 0);
        bodyGroup.add(tp);
        tail = tp;
      } else if (isPlesio) {
        // Teardrop aquatic hull + graceful 2-segment curved swan-like neck + 4 paddle flippers
        addPart(bodyGroup, unitSphere, mainMat, 1.26, 0.78, 1.85, 0, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, 1.0, 0.46, 1.52, 0, -0.2, 0);
        const hp = new THREE.Group();
        hp.position.set(0, 0.24, 0.84);
        addPart(hp, unitTaperCyl, mainMat, 0.36, 1.15, 0.36, 0, 0.42, 0.36, 0.72, 0, 0);
        addPart(hp, unitTaperCyl, mainMat, 0.24, 1.15, 0.24, 0, 1.18, 0.92, 0.44, 0, 0);
        addPart(hp, unitSphere, mainMat, 0.36, 0.28, 0.68, 0, 1.66, 1.34);
        addEyes(hp, 0.16, 1.72, 1.48, 0.08, eyeAmberMat);
        bodyGroup.add(hp);
        head = hp;
        for (const side of [-1, 1]) {
          const fp1 = new THREE.Group();
          fp1.position.set(side * 0.58, -0.1, 0.38);
          addPart(fp1, unitSphere, secMat, 1.25, 0.12, 0.48, side * 0.56, 0, -0.12, 0, -side * 0.22, 0);
          bodyGroup.add(fp1);
          wings.push(fp1);
          addPart(bodyGroup, unitSphere, secMat, 0.98, 0.1, 0.4, side * 0.84, -0.12, -0.48, 0, side * 0.24, 0);
        }
        const tp = new THREE.Group();
        tp.position.set(0, 0, -0.92);
        addPart(tp, unitCone, mainMat, 0.42, 1.35, 0.36, 0, 0, -0.66, -Math.PI * 0.5, 0, 0);
        bodyGroup.add(tp);
        tail = tp;
      } else if (isOtter) {
        addPart(bodyGroup, unitSphere, mainMat, 0.64, 0.52, 1.48, 0, 0.16, 0);
        addPart(bodyGroup, unitSphere, secMat, 0.52, 0.38, 1.1, 0, 0.04, 0.08);
        const hp = new THREE.Group();
        hp.position.set(0, 0.28, 0.74);
        addPart(hp, unitSphere, secMat, 0.48, 0.42, 0.5, 0, 0, 0.12);
        addPart(hp, unitSphere, accMat, 0.14, 0.1, 0.12, 0, -0.02, 0.36);
        addPart(hp, unitSphere, mainMat, 0.14, 0.14, 0.1, -0.22, 0.18, 0.08);
        addPart(hp, unitSphere, mainMat, 0.14, 0.14, 0.1, 0.22, 0.18, 0.08);
        addEyes(hp, 0.16, 0.08, 0.28, 0.08);
        bodyGroup.add(hp);
        head = hp;
        const tp = new THREE.Group();
        tp.position.set(0, 0.12, -0.72);
        addPart(tp, unitTaperCyl, mainMat, 0.3, 0.95, 0.14, 0, 0, -0.45, Math.PI * 0.5, 0, 0);
        bodyGroup.add(tp);
        tail = tp;
      } else {
        // Whale, Orca, Dolphin, Shark, Megalodon, Mosasaurus, Ichthyosaur, Clownfish, Blue Tang
        const bodyLen = isWhale ? 3.3 : isMosa ? 3.15 : isShark ? 2.75 : isFish ? 1.08 : 2.2;
        const bodyW = isFish ? 0.36 : isWhale ? 1.18 : 0.88;
        const bodyH = isFish ? 0.72 : isWhale ? 1.02 : 0.78;

        addPart(bodyGroup, unitSphere, mainMat, bodyW, bodyH, bodyLen, 0, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, bodyW * 0.84, bodyH * 0.54, bodyLen * 0.84, 0, -bodyH * 0.22, 0.08);

        if (id === 'clownfish') {
          addPart(bodyGroup, unitCyl, secMat, bodyW * 1.04, bodyH * 0.94, 0.16, 0, 0, 0.22);
          addPart(bodyGroup, unitCyl, secMat, bodyW * 1.04, bodyH * 0.86, 0.16, 0, 0, -0.16);
        } else if (id === 'bluetang') {
          addPart(bodyGroup, unitSphere, secMat, bodyW * 1.05, bodyH * 0.38, bodyLen * 0.58, 0, 0.14, 0.02);
        } else if (id === 'orca') {
          addPart(bodyGroup, unitSphere, secMat, 0.14, 0.22, 0.44, -bodyW * 0.45, 0.12, bodyLen * 0.28);
          addPart(bodyGroup, unitSphere, secMat, 0.14, 0.22, 0.44, bodyW * 0.45, 0.12, bodyLen * 0.28);
        }

        // Curved swept dorsal fin
        if (id !== 'whale' && !isMosa) {
          addPart(
            bodyGroup,
            unitCone,
            mainMat,
            0.14,
            id === 'orca' ? 1.25 : isShark ? 0.88 : 0.52,
            0.62,
            0,
            bodyH * 0.62,
            0.04,
            -0.36,
            0,
            0
          );
        }

        // Tapered marine snout / jaw
        const hp = new THREE.Group();
        hp.position.set(0, 0, bodyLen * 0.42);
        if (isMosa || isShark || id === 'dolphin' || id === 'ichthyosaur') {
          addPart(hp, unitTaperCyl, mainMat, bodyW * 0.56, bodyLen * 0.38, bodyH * 0.38, 0, 0.06, bodyLen * 0.16, Math.PI * 0.5, 0, 0);
          addPart(hp, unitTaperCyl, secMat, bodyW * 0.48, bodyLen * 0.32, bodyH * 0.24, 0, -0.12, bodyLen * 0.14, Math.PI * 0.5, 0, 0);
          if (isMosa || isShark) {
            for (let t = -2; t <= 2; t++) {
              addPart(hp, unitCone, toothMat, 0.07, 0.16, 0.07, t * 0.09, -0.04, bodyLen * 0.24, Math.PI, 0, 0);
            }
          }
        }
        addEyes(
          hp,
          bodyW * 0.42,
          0.1,
          0.08,
          id === 'ichthyosaur' ? 0.18 : 0.11,
          id === 'ichthyosaur' || isMosa ? eyeAmberMat : eyeBlackMat
        );
        bodyGroup.add(hp);
        head = hp;

        // Hydrofoil pectoral flippers
        for (const side of [-1, 1]) {
          const fp = new THREE.Group();
          fp.position.set(side * bodyW * 0.44, -bodyH * 0.16, bodyLen * 0.14);
          addPart(fp, unitSphere, mainMat, isWhale ? 1.15 : 0.8, 0.1, 0.42, side * 0.44, 0, -0.08, 0, -side * 0.38, -side * 0.18);
          bodyGroup.add(fp);
          wings.push(fp);
        }

        // Swept tail fluke
        const tp = new THREE.Group();
        tp.position.set(0, 0, -bodyLen * 0.48);
        addPart(tp, unitCone, mainMat, bodyW * 0.5, bodyLen * 0.48, bodyH * 0.5, 0, 0, -bodyLen * 0.24, -Math.PI * 0.5, 0, 0);
        if (isWhale || id === 'dolphin') {
          addPart(tp, unitSphere, mainMat, bodyW * 1.55, 0.12, 0.56, 0, 0, -bodyLen * 0.48);
        } else {
          addPart(tp, unitCone, id === 'bluetang' ? accMat : mainMat, 0.14, bodyH * 0.85, 0.46, 0, bodyH * 0.34, -bodyLen * 0.46, -0.45, 0, 0);
          addPart(tp, unitCone, id === 'bluetang' ? accMat : mainMat, 0.14, bodyH * 0.68, 0.4, 0, -bodyH * 0.28, -bodyLen * 0.46, Math.PI + 0.45, 0, 0);
        }
        bodyGroup.add(tp);
        tail = tp;
      }
    }
    // =========================================================================
    // 3. LAND DINOSAURS (24 Species — Organic Sculpted Prehistoric Anatomies!)
    // =========================================================================
    else if (spec.category === 'dino') {
      const isSauropod = id === 'brachio' || id === 'diplodocus';
      const isQuadrupedDino =
        isSauropod ||
        id === 'tricera' ||
        id === 'stego' ||
        id === 'ankylo' ||
        id === 'dimetrodon';

      if (isQuadrupedDino) {
        const legH = isSauropod ? 2.25 : id === 'dimetrodon' ? 0.56 : id === 'ankylo' ? 0.84 : 1.12;
        const bodyY = legH + (isSauropod ? 0.68 : id === 'ankylo' ? 0.44 : 0.58);
        const bodyLen = id === 'diplodocus' ? 2.6 : isSauropod ? 2.25 : id === 'ankylo' ? 2.15 : 2.1;
        const bodyW = id === 'ankylo' ? 1.62 : isSauropod ? 1.38 : 1.18;
        const bodyH = id === 'ankylo' ? 0.72 : isSauropod ? 1.24 : id === 'stego' ? 1.12 : 0.98;

        // Sculpted domed organic barrel torso (sloped shoulders for Brachio, high arched spine for Stego, broad domed carapace for Ankylo)
        const pitch = id === 'brachio' ? -0.18 : id === 'stego' ? 0.08 : 0;
        addPart(bodyGroup, unitSphere, mainMat, bodyW, bodyH, bodyLen, 0, bodyY, 0, pitch, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, bodyW * 0.82, bodyH * 0.44, bodyLen * 0.84, 0, bodyY - bodyH * 0.24, 0, pitch, 0, 0);

        // Front shoulders & rear haunches for natural musculature
        addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.92, bodyH * 0.82, bodyLen * 0.42, 0, bodyY + (id === 'brachio' ? 0.24 : 0), bodyLen * 0.26);
        addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.94, bodyH * 0.88, bodyLen * 0.44, 0, bodyY + (id === 'stego' ? 0.22 : 0), -bodyLen * 0.26);

        // Four species-authentic legs
        const lx = bodyW * 0.4;
        const lz = bodyLen * 0.34;
        const frontLegH = id === 'brachio' ? legH * 1.16 : legH;
        const limbStyle: LimbStyle = isSauropod ? 'column' : 'stout';
        const limbThick = isSauropod ? 0.42 : id === 'dimetrodon' ? 0.24 : 0.36;
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, -lx, frontLegH, lz, limbThick, frontLegH, limbStyle));
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, lx, frontLegH, lz, limbThick, frontLegH, limbStyle));
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, -lx, legH, -lz, limbThick * 1.05, legH, limbStyle));
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, lx, legH, -lz, limbThick * 1.05, legH, limbStyle));

        // Species-specific dorsal structures
        if (id === 'stego') {
          for (let p = 0; p < 6; p++) {
            const pz = -0.88 + p * 0.35;
            const archY = Math.sin((p / 5) * Math.PI) * 0.28;
            const ps = p === 2 || p === 3 ? 0.72 : p === 1 || p === 4 ? 0.56 : 0.4;
            addPart(bodyGroup, unitOcta, secMat, 0.12, ps, ps * 0.88, -0.2, bodyY + bodyH * 0.54 + archY, pz);
            addPart(bodyGroup, unitOcta, secMat, 0.12, ps, ps * 0.88, 0.2, bodyY + bodyH * 0.54 + archY, pz + 0.15);
          }
        } else if (id === 'ankylo') {
          // Layered oval armor bands & perimeter osteoderm spikes
          addPart(bodyGroup, unitSphere, secMat, bodyW * 1.06, bodyH * 0.65, bodyLen * 1.02, 0, bodyY + 0.12, 0);
          for (let r = -2; r <= 2; r++) {
            for (let c = -1; c <= 1; c++) {
              addPart(bodyGroup, unitCone, accMat, 0.22, 0.34, 0.22, c * 0.46, bodyY + bodyH * 0.5, r * 0.38);
            }
            for (const side of [-1, 1]) {
              addPart(bodyGroup, unitCone, hornMat, 0.16, 0.36, 0.16, side * (bodyW * 0.55), bodyY + 0.08, r * 0.38, 0, 0, -side * Math.PI * 0.44);
            }
          }
        } else if (id === 'dimetrodon') {
          // Tall rounded semicircular sun-sail with 7 radiating spine ribs
          addPart(bodyGroup, unitSphere, secMat, 0.1, 2.1, 1.85, 0, bodyY + bodyH * 0.75, 0);
          for (let s = -3; s <= 3; s++) {
            const ribH = 1.55 - Math.abs(s) * 0.18;
            addPart(bodyGroup, unitCyl, accMat, 0.055, ribH, 0.055, 0, bodyY + bodyH * 0.68, s * 0.24, s * 0.14, 0, 0);
          }
        }

        // Head & Multi-Segment Neck
        const hp = new THREE.Group();
        hp.position.set(0, bodyY + (id === 'brachio' ? 0.42 : 0.18), bodyLen * 0.44);
        bodyGroup.add(hp);
        head = hp;

        if (isSauropod) {
          // Graceful 3-segment curved towering neck!
          const isBrachio = id === 'brachio';
          addPart(hp, unitTaperCyl, mainMat, 0.56, 1.35, 0.56, 0, isBrachio ? 0.52 : 0.28, 0.36, isBrachio ? 0.46 : 0.96, 0, 0);
          addPart(hp, unitTaperCyl, mainMat, 0.44, 1.3, 0.44, 0, isBrachio ? 1.55 : 0.85, isBrachio ? 0.85 : 1.3, isBrachio ? 0.32 : 0.82, 0, 0);
          addPart(hp, unitTaperCyl, mainMat, 0.34, 1.0, 0.34, 0, isBrachio ? 2.48 : 1.48, isBrachio ? 1.18 : 2.08, isBrachio ? 0.18 : 0.62, 0, 0);
          const hy = isBrachio ? 2.98 : 1.92;
          const hz = isBrachio ? 1.46 : 2.52;
          addPart(hp, unitSphere, mainMat, 0.48, 0.44, 0.78, 0, hy, hz);
          if (isBrachio) {
            addPart(hp, unitSphere, secMat, 0.32, 0.36, 0.42, 0, hy + 0.18, hz - 0.06); // iconic cranial dome
          }
          addEyes(hp, 0.22, hy + 0.08, hz + 0.16, 0.1);
        } else if (id === 'tricera') {
          // Huge circular scalloped bony frill + parrot-beaked head + 3 sweeping curved horns!
          addPart(hp, unitCyl, mainMat, 1.58, 0.18, 1.42, 0, 0.42, 0.06, Math.PI * 0.42, 0, 0);
          addPart(hp, unitTorus, accMat, 1.48, 1.34, 0.22, 0, 0.42, 0.1, -0.18, 0, 0);
          addPart(hp, unitSphere, mainMat, 0.76, 0.66, 1.05, 0, 0.02, 0.56);
          addPart(hp, unitCone, secMat, 0.46, 0.52, 0.48, 0, -0.1, 1.12, Math.PI * 0.56, 0, 0);
          // 2 long brow horns + nasal horn
          addPart(hp, unitCone, hornMat, 0.16, 1.08, 0.16, -0.34, 0.36, 0.92, Math.PI * 0.42, 0, 0.14);
          addPart(hp, unitCone, hornMat, 0.16, 1.08, 0.16, 0.34, 0.36, 0.92, Math.PI * 0.42, 0, -0.14);
          addPart(hp, unitCone, hornMat, 0.14, 0.48, 0.14, 0, 0.26, 1.08, Math.PI * 0.22, 0, 0);
          addEyes(hp, 0.36, 0.12, 0.68, 0.1);
        } else {
          // Stegosaurus (tiny low head), Ankylosaurus (armored horned head), Dimetrodon (long predator snout)
          const hScale = id === 'stego' ? 0.72 : 1.0;
          addPart(hp, unitTaperCyl, mainMat, 0.34 * hScale, 0.55, 0.34 * hScale, 0, -0.02, 0.18, Math.PI * 0.52, 0, 0);
          addPart(hp, unitSphere, mainMat, 0.58 * hScale, 0.44 * hScale, 0.86 * hScale, 0, -0.04, 0.56);
          if (id === 'ankylo') {
            addPart(hp, unitCone, hornMat, 0.14, 0.36, 0.14, -0.32, 0.1, 0.36, -0.35, 0, 0.8);
            addPart(hp, unitCone, hornMat, 0.14, 0.36, 0.14, 0.32, 0.1, 0.36, -0.35, 0, -0.8);
          }
          addEyes(hp, 0.26 * hScale, 0.06, 0.66, 0.09);
        }

        // Tapered multi-segment tail
        const tp = new THREE.Group();
        tp.position.set(0, bodyY - 0.02, -bodyLen * 0.44);
        const tailLen = id === 'diplodocus' ? 3.4 : isSauropod ? 2.2 : 1.85;
        addPart(tp, unitTaperCyl, mainMat, 0.46, tailLen * 0.58, 0.46, 0, -0.06, -tailLen * 0.28, -Math.PI * 0.52, 0, 0);
        addPart(tp, unitCone, secMat, 0.28, tailLen * 0.52, 0.28, 0, -0.1, -tailLen * 0.78, -Math.PI * 0.5, 0, 0);
        if (id === 'ankylo') {
          addPart(tp, unitSphere, accMat, 0.76, 0.52, 0.78, 0, -0.08, -tailLen * 0.96);
        } else if (id === 'stego') {
          for (const side of [-1, 1]) {
            addPart(tp, unitCone, hornMat, 0.12, 0.62, 0.12, side * 0.26, 0.08, -tailLen * 0.82, 0, 0, -side * 0.92);
            addPart(tp, unitCone, hornMat, 0.12, 0.54, 0.12, side * 0.22, 0.08, -tailLen * 0.58, 0, 0, -side * 0.92);
          }
        }
        bodyGroup.add(tp);
        tail = tp;
      } else {
        // Bipedal Dinosaurs (18 distinct species: T-Rex, Alpha King, Indominus, Spino, Giga, Allo, Carno, Baryonyx, Raptor, Dilo, Therizino, Para, Corytho, Iguanodon, Pachy, Stygimoloch, Gallimimus, Baby T-Rex)
        const isSpino = id === 'spino';
        const isAgile = id === 'raptor' || id === 'gallimimus' || id === 'dilo';
        const isHadrosaur = id === 'para' || id === 'corytho' || id === 'iguanodon';
        const isDomeHead = id === 'pachy' || id === 'stygimoloch';
        const isTherizino = id === 'therizino';
        const isKing = id === 'kingtrex';
        const isIndom = id === 'indominus';
        const legH = isAgile ? 1.3 : isTherizino ? 1.45 : 1.56;
        const bodyY = legH + (isTherizino ? 0.65 : isAgile ? 0.34 : 0.48);
        const torsoLen = isSpino ? 2.2 : isAgile ? 1.4 : isHadrosaur ? 1.92 : 1.82;
        const torsoW = isTherizino ? 1.18 : isAgile ? 0.6 : 0.96;
        const torsoH = isTherizino ? 1.24 : isAgile ? 0.64 : 1.02;

        // Organic pear-shaped bipedal torso (muscular hip + tapered chest)
        const tilt = isTherizino ? -0.42 : isAgile ? -0.06 : -0.16;
        addPart(bodyGroup, unitSphere, mainMat, torsoW, torsoH, torsoLen, 0, bodyY, 0, tilt, 0, 0);
        addPart(bodyGroup, unitSphere, secMat, torsoW * 0.82, torsoH * 0.48, torsoLen * 0.82, 0, bodyY - torsoH * 0.24, 0.06, tilt, 0, 0);
        // Sculpted muscular chest & pelvic haunch
        addPart(bodyGroup, unitSphere, mainMat, torsoW * 0.84, torsoH * 0.82, torsoLen * 0.52, 0, bodyY + 0.08, torsoLen * 0.24);
        addPart(bodyGroup, unitSphere, mainMat, torsoW * 0.96, torsoH * 0.88, torsoLen * 0.52, 0, bodyY - 0.02, -torsoLen * 0.22);

        // Two powerful digitigrade bent hind legs with 3 clawed toes!
        const legThick = isAgile ? 0.28 : 0.38;
        legs.push(addSculptedLimb(bodyGroup, mainMat, accMat, -torsoW * 0.46, legH, -0.1, legThick, legH, 'digitigrade'));
        legs.push(addSculptedLimb(bodyGroup, mainMat, accMat, torsoW * 0.46, legH, -0.1, legThick, legH, 'digitigrade'));

        // Forearms (huge curved scythe claws for Therizinosaurus, fishing claws for Baryonyx, tiny arms for T-Rex/Carno)
        const armLen = isTherizino ? 1.28 : id === 'baryonyx' || id === 'iguanodon' ? 0.86 : id === 'carno' ? 0.28 : 0.48;
        for (const side of [-1, 1]) {
          addPart(bodyGroup, unitTaperCyl, mainMat, 0.16, armLen, 0.16, side * (torsoW * 0.5), bodyY - 0.16, torsoLen * 0.34, 0.62, 0, 0);
          if (isTherizino) {
            for (let cl = -1; cl <= 1; cl++) {
              addPart(bodyGroup, unitCone, hornMat, 0.065, 0.92, 0.065, side * (torsoW * 0.56 + cl * 0.075), bodyY - 0.56, torsoLen * 0.72, Math.PI * 0.4, 0, 0);
            }
          } else if (id === 'iguanodon') {
            addPart(bodyGroup, unitCone, hornMat, 0.09, 0.36, 0.09, side * (torsoW * 0.56), bodyY - 0.36, torsoLen * 0.56, Math.PI * 0.3, 0, -side * 0.55);
          } else if (id === 'baryonyx') {
            addPart(bodyGroup, unitCone, hornMat, 0.08, 0.44, 0.08, side * (torsoW * 0.54), bodyY - 0.44, torsoLen * 0.58, Math.PI * 0.42, 0, 0);
          }
        }

        // Back sail / dorsal osteoderms / quills
        if (isSpino) {
          addPart(bodyGroup, unitSphere, secMat, 0.14, 2.35, 1.98, 0, bodyY + torsoH * 0.78, -0.06);
          addPart(bodyGroup, unitTorus, accMat, 0.95, 1.12, 0.16, 0, bodyY + torsoH * 0.78, -0.06, 0, Math.PI * 0.5, 0);
        } else if (isIndom || isKing || id === 'giga') {
          for (let q = 0; q < 7; q++) {
            addPart(
              bodyGroup,
              unitCone,
              isKing ? accMat : secMat,
              0.12,
              0.46,
              0.12,
              0,
              bodyY + torsoH * 0.52,
              -0.72 + q * 0.25,
              -0.35,
              0,
              0
            );
          }
        }

        // Curved S-Neck & Species-Sculpted Head
        const hp = new THREE.Group();
        hp.position.set(0, bodyY + (isTherizino ? 0.58 : 0.34), torsoLen * 0.42);
        bodyGroup.add(hp);
        head = hp;

        const isCrocSnout = isSpino || id === 'baryonyx';
        const snoutLen = isCrocSnout ? 1.38 : isAgile ? 0.76 : isHadrosaur ? 0.92 : 1.02;
        const headW = isAgile || isTherizino ? 0.42 : isCrocSnout ? 0.46 : 0.68;
        const headH = isAgile || isTherizino ? 0.38 : 0.64;

        // Tapered muscular neck (extra long S-neck for Gallimimus & Therizinosaurus)
        const neckLen = id === 'gallimimus' || isTherizino ? 1.32 : 0.78;
        addPart(hp, unitTaperCyl, mainMat, headW * 0.78, neckLen, headW * 0.82, 0, neckLen * 0.42, 0.16, 0.32, 0, 0);

        const headY = neckLen * 0.84;
        const headZ = 0.36;
        // Cranium + tapered snout + articulated lower jaw
        addPart(hp, unitSphere, mainMat, headW, headH * 0.78, headW * 1.1, 0, headY + 0.08, headZ);
        addPart(hp, unitTaperCyl, mainMat, headW * 0.76, snoutLen, headH * 0.56, 0, headY + 0.06, headZ + snoutLen * 0.44, Math.PI * 0.5, 0, 0);
        addPart(hp, unitTaperCyl, secMat, headW * 0.66, snoutLen * 0.88, headH * 0.3, 0, headY - headH * 0.22, headZ + snoutLen * 0.38, Math.PI * 0.5, 0, 0);

        if (spec.diet === 'carnivore') {
          for (let t = -2; t <= 2; t++) {
            addPart(hp, unitCone, toothMat, 0.065, 0.16, 0.065, t * (headW * 0.14), headY - headH * 0.08, headZ + snoutLen * 0.54, Math.PI, 0, 0);
          }
        }
        addEyes(hp, headW * 0.44, headY + 0.16, headZ + 0.18, 0.11, isIndom ? eyeRedMat : eyeAmberMat);

        // Unmistakable species head ornaments!
        if (id === 'carno') {
          addPart(hp, unitCone, hornMat, 0.14, 0.54, 0.14, -0.3, headY + 0.44, headZ + 0.14, 0.2, 0, 0.48);
          addPart(hp, unitCone, hornMat, 0.14, 0.54, 0.14, 0.3, headY + 0.44, headZ + 0.14, 0.2, 0, -0.48);
        } else if (id === 'dilo') {
          addPart(hp, unitSphere, secMat, 0.08, 0.36, 0.62, -0.14, headY + 0.34, headZ + 0.32);
          addPart(hp, unitSphere, secMat, 0.08, 0.36, 0.62, 0.14, headY + 0.34, headZ + 0.32);
          // Flared fan neck frill!
          addPart(hp, unitCyl, accMat, 1.28, 0.08, 1.05, 0, headY - 0.08, headZ - 0.12, Math.PI * 0.5, 0, 0);
        } else if (id === 'para') {
          // Long swept curved tubular horn crest
          addPart(hp, unitTaperCyl, accMat, 0.2, 1.4, 0.24, 0, headY + 0.38, headZ - 0.48, -Math.PI * 0.36, 0, 0);
        } else if (id === 'corytho') {
          addPart(hp, unitSphere, accMat, 0.18, 0.72, 0.82, 0, headY + 0.42, headZ);
        } else if (isDomeHead) {
          addPart(hp, unitSphere, accMat, 0.72, 0.58, 0.72, 0, headY + 0.36, headZ + 0.1);
          if (id === 'stygimoloch') {
            for (let s = -2; s <= 2; s++) {
              addPart(hp, unitCone, hornMat, 0.1, 0.52, 0.1, s * 0.17, headY + 0.36, headZ - 0.32, -0.88, 0, 0);
            }
          }
        } else if (isKing) {
          addPart(hp, unitTorus, accMat, 0.42, 0.42, 0.18, 0, headY + 0.44, headZ + 0.08, Math.PI * 0.5, 0, 0);
          for (let c = -1; c <= 1; c++) {
            addPart(hp, unitCone, accMat, 0.14, 0.42, 0.14, c * 0.22, headY + 0.66, headZ + 0.08);
          }
        }

        // Tapered multi-segment counterbalance tail (+ feathered tail fan for Velociraptor!)
        const tp = new THREE.Group();
        tp.position.set(0, bodyY + 0.04, -torsoLen * 0.44);
        addPart(tp, unitTaperCyl, mainMat, torsoW * 0.58, 1.95, torsoH * 0.52, 0, 0, -0.94, -Math.PI * 0.5, 0, 0);
        addPart(tp, unitCone, secMat, torsoW * 0.32, 1.45, torsoH * 0.3, 0, 0.04, -2.35, -Math.PI * 0.5, 0, 0);
        if (id === 'raptor') {
          addPart(tp, unitSphere, accMat, 0.64, 0.1, 0.92, 0, 0.04, -2.62);
        }
        bodyGroup.add(tp);
        tail = tp;
      }
    }
    // =========================================================================
    // 4. LAND WILDLIFE (35 Species — Distinct Mammals & Birds, ZERO Snakes!)
    // =========================================================================
    else {
      const isBird = id === 'penguin' || id === 'peacock' || id === 'flamingo' || id === 'ostrich';
      const isBipedMammal = id === 'kangaroo' || id === 'gorilla' || id === 'chimp';

      if (isBird) {
        const legH = id === 'ostrich' ? 1.62 : id === 'flamingo' ? 1.45 : id === 'penguin' ? 0.28 : 0.68;
        const bodyY = legH + 0.48;
        addPart(bodyGroup, unitSphere, mainMat, 0.72, 0.66, 1.12, 0, bodyY, 0);
        if (id === 'penguin') {
          addPart(bodyGroup, unitSphere, secMat, 0.56, 0.64, 0.74, 0, bodyY - 0.02, 0.24);
        } else {
          // Folded sculpted wings on sides
          addPart(bodyGroup, unitSphere, secMat, 0.2, 0.48, 0.88, -0.36, bodyY + 0.04, -0.04);
          addPart(bodyGroup, unitSphere, secMat, 0.2, 0.48, 0.88, 0.36, bodyY + 0.04, -0.04);
        }
        const bStyle: LimbStyle = id === 'ostrich' ? 'digitigrade' : 'slender';
        legs.push(addSculptedLimb(bodyGroup, accMat, accMat, -0.18, legH, 0, 0.11, legH, bStyle));
        legs.push(addSculptedLimb(bodyGroup, accMat, accMat, 0.18, legH, 0, 0.11, legH, bStyle));

        const hp = new THREE.Group();
        hp.position.set(0, bodyY + 0.22, 0.4);
        const neckH = id === 'ostrich' ? 1.32 : id === 'flamingo' ? 1.12 : id === 'peacock' ? 0.58 : 0.25;
        if (id === 'flamingo') {
          // Graceful curved S-neck for Flamingo
          addPart(hp, unitCyl, mainMat, 0.14, 0.66, 0.14, 0, 0.32, 0.14, 0.38, 0, 0);
          addPart(hp, unitCyl, mainMat, 0.12, 0.62, 0.12, 0, 0.84, 0.18, -0.26, 0, 0);
        } else if (neckH > 0.3) {
          addPart(hp, unitTaperCyl, id === 'ostrich' ? accMat : mainMat, 0.17, neckH, 0.17, 0, neckH * 0.5, 0.08);
        }
        addPart(hp, unitSphere, id === 'ostrich' ? accMat : mainMat, 0.34, 0.32, 0.38, 0, neckH + 0.06, 0.18);
        addPart(hp, unitCone, accMat, 0.14, 0.36, 0.14, 0, neckH + (id === 'flamingo' ? -0.02 : 0.02), 0.46, Math.PI * (id === 'flamingo' ? 0.72 : 0.54), 0, 0);
        if (id === 'peacock') {
          for (let cr = -1; cr <= 1; cr++) {
            addPart(hp, unitCyl, accMat, 0.03, 0.24, 0.03, cr * 0.06, neckH + 0.28, 0.14, -0.2, 0, cr * 0.18);
          }
        }
        addEyes(hp, 0.15, neckH + 0.1, 0.28, 0.07);
        bodyGroup.add(hp);
        head = hp;

        // Peacock radiant eye-spotted fan / Ostrich plume / Penguin flippers
        if (id === 'peacock') {
          const tp = new THREE.Group();
          tp.position.set(0, bodyY + 0.16, -0.54);
          for (let f = -4; f <= 4; f++) {
            const ang = f * 0.18;
            addPart(tp, unitCone, secMat, 0.24, 1.48, 0.06, Math.sin(ang) * 0.62, Math.cos(ang) * 0.64, -0.14, -0.26, 0, -ang);
            addPart(tp, unitSphere, accMat, 0.18, 0.18, 0.08, Math.sin(ang) * 1.18, Math.cos(ang) * 1.2, -0.28);
          }
          bodyGroup.add(tp);
          tail = tp;
        } else if (id === 'penguin') {
          for (const side of [-1, 1]) {
            const fp = new THREE.Group();
            fp.position.set(side * 0.38, bodyY + 0.12, 0);
            addPart(fp, unitSphere, mainMat, 0.12, 0.62, 0.24, 0, -0.26, 0, 0, 0, side * 0.24);
            bodyGroup.add(fp);
            wings.push(fp);
          }
        } else {
          const tp = new THREE.Group();
          tp.position.set(0, bodyY + 0.08, -0.54);
          addPart(tp, unitSphere, secMat, 0.62, 0.48, 0.68, 0, 0.06, -0.24);
          bodyGroup.add(tp);
          tail = tp;
        }
      } else if (isBipedMammal) {
        const isKanga = id === 'kangaroo';
        const legH = isKanga ? 1.1 : 0.72;
        const bodyY = legH + 0.6;
        // Pear-shaped marsupial torso for Kangaroo vs broad barrel-chested silverback Gorilla/Chimp
        addPart(bodyGroup, unitSphere, mainMat, isKanga ? 0.76 : 1.06, 1.16, isKanga ? 0.78 : 0.84, 0, bodyY, 0, isKanga ? 0.28 : 0.22, 0, 0);
        if (id === 'gorilla') {
          addPart(bodyGroup, unitSphere, secMat, 1.04, 0.76, 0.56, 0, bodyY + 0.14, -0.22);
          addPart(bodyGroup, unitSphere, mainMat, 1.16, 0.64, 0.74, 0, bodyY + 0.32, 0.04); // massive shoulders
        }
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, -0.28, legH, 0, 0.28, legH, isKanga ? 'digitigrade' : 'stout'));
        legs.push(addSculptedLimb(bodyGroup, mainMat, secMat, 0.28, legH, 0, 0.28, legH, isKanga ? 'digitigrade' : 'stout'));
        for (const side of [-1, 1]) {
          addPart(bodyGroup, unitTaperCyl, mainMat, 0.24, isKanga ? 0.46 : 1.12, 0.24, side * (isKanga ? 0.42 : 0.6), bodyY - (isKanga ? 0.05 : 0.18), 0.24, isKanga ? 0.52 : 0.26, 0, 0);
        }
        const hp = new THREE.Group();
        hp.position.set(0, bodyY + 0.66, 0.22);
        addPart(hp, unitSphere, mainMat, 0.52, 0.48, 0.58, 0, 0.12, 0.08);
        if (isKanga) {
          addPart(hp, unitTaperCyl, mainMat, 0.28, 0.46, 0.26, 0, 0.06, 0.36, Math.PI * 0.52, 0, 0);
          addPart(hp, unitCone, mainMat, 0.14, 0.48, 0.12, -0.18, 0.48, -0.02, -0.1, 0, 0.16);
          addPart(hp, unitCone, mainMat, 0.14, 0.48, 0.12, 0.18, 0.48, -0.02, -0.1, 0, -0.16);
        } else {
          addPart(hp, unitSphere, secMat, 0.38, 0.34, 0.32, 0, 0.04, 0.26);
          addPart(hp, unitSphere, secMat, 0.16, 0.18, 0.08, -0.28, 0.14, 0.04);
          addPart(hp, unitSphere, secMat, 0.16, 0.18, 0.08, 0.28, 0.14, 0.04);
        }
        addEyes(hp, 0.16, 0.16, 0.34, 0.08);
        bodyGroup.add(hp);
        head = hp;

        if (isKanga) {
          const tp = new THREE.Group();
          tp.position.set(0, legH + 0.18, -0.34);
          addPart(tp, unitTaperCyl, mainMat, 0.32, 1.56, 0.32, 0, -0.24, -0.72, -Math.PI * 0.36, 0, 0);
          bodyGroup.add(tp);
          tail = tp;
        }
      } else {
        // Quadruped Wildlife (30+ distinct sculpted mammal silhouettes!)
        const isElephant = id === 'elephant';
        const isGiraffe = id === 'giraffe';
        const isBigCat = id === 'lion' || id === 'tiger' || id === 'panther' || id === 'cheetah';
        const isCanid = id === 'wolf' || id === 'fox';
        const isPachyderm = isElephant || id === 'rhino' || id === 'hippo' || id === 'bison' || id === 'buffalo';
        const isBear = id === 'bear' || id === 'polarbear' || id === 'panda';
        const isWoolly = id === 'sheep' || id === 'alpaca' || id === 'llama';
        const isSmall =
          id === 'squirrel' ||
          id === 'hedgehog' ||
          id === 'raccoon' ||
          id === 'koala' ||
          id === 'sloth' ||
          id === 'fox';

        const legH = isGiraffe ? 1.92 : isElephant ? 1.42 : id === 'camel' ? 1.38 : isSmall ? 0.46 : isBigCat ? 0.96 : 0.92;
        const bodyLen = isElephant ? 2.22 : isBigCat ? 1.82 : isSmall ? 1.08 : 1.66;
        const bodyW = isElephant ? 1.44 : isPachyderm ? 1.24 : isBigCat ? 0.72 : isSmall ? 0.62 : 0.86;
        const bodyH = isElephant ? 1.32 : isWoolly ? 0.92 : isBigCat ? 0.68 : isSmall ? 0.56 : 0.82;
        const bodyY = legH + bodyH * 0.44;

        // Distinct organic torso architecture per mammal family!
        if (isBigCat || isCanid) {
          // Deep muscular feline/canid chest + lean tucked waist + sculpted hindquarters
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 1.04, bodyH * 1.04, bodyLen * 0.58, 0, bodyY + 0.05, bodyLen * 0.24);
          addPart(bodyGroup, unitCyl, mainMat, bodyW * 0.78, bodyLen * 0.52, bodyH * 0.76, 0, bodyY, 0, Math.PI * 0.5, 0, 0);
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.94, bodyH * 0.96, bodyLen * 0.52, 0, bodyY + 0.02, -bodyLen * 0.26);
        } else if (isWoolly) {
          // Fluffy cloud-like overlapping wool spheres!
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 1.12, bodyH * 1.05, bodyLen * 0.98, 0, bodyY, 0);
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.94, bodyH * 0.96, bodyLen * 0.62, 0, bodyY + 0.14, 0.22);
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.94, bodyH * 0.92, bodyLen * 0.58, 0, bodyY + 0.1, -0.24);
        } else {
          // Sculpted rounded barrel torso + shoulder/hip contour
          addPart(bodyGroup, unitSphere, mainMat, bodyW, bodyH, bodyLen, 0, bodyY, 0);
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.94, bodyH * 0.92, bodyLen * 0.48, 0, bodyY + (isGiraffe ? 0.16 : 0.04), bodyLen * 0.26);
          addPart(bodyGroup, unitSphere, mainMat, bodyW * 0.92, bodyH * 0.88, bodyLen * 0.46, 0, bodyY, -bodyLen * 0.26);
        }

        // Species markings & dorsal shapes
        if (id === 'zebra' || id === 'tiger') {
          for (let s = -2; s <= 2; s++) {
            addPart(bodyGroup, unitTorus, secMat, bodyW * 0.98, bodyH * 0.92, 0.18, 0, bodyY, s * 0.3, 0, 0, 0);
          }
        } else if (id === 'cheetah' || id === 'giraffe') {
          for (let s = -2; s <= 2; s++) {
            addPart(bodyGroup, unitSphere, secMat, bodyW * 1.03, 0.18, 0.2, 0, bodyY + (s % 2) * 0.14, s * 0.28);
          }
        } else if (id === 'panda') {
          addPart(bodyGroup, unitTorus, secMat, bodyW * 0.98, bodyH * 0.95, 0.42, 0, bodyY + 0.02, 0.32);
        } else if (id === 'camel') {
          addPart(bodyGroup, unitSphere, mainMat, 0.64, 0.74, 0.66, 0, bodyY + bodyH * 0.56, 0.28);
          addPart(bodyGroup, unitSphere, mainMat, 0.6, 0.68, 0.62, 0, bodyY + bodyH * 0.52, -0.32);
        } else if (id === 'bison') {
          addPart(bodyGroup, unitSphere, secMat, bodyW * 1.16, bodyH * 1.18, 1.02, 0, bodyY + 0.26, 0.36);
        } else if (id === 'hedgehog') {
          for (let sp = -3; sp <= 3; sp++) {
            for (const sx of [-0.22, 0, 0.22]) {
              addPart(bodyGroup, unitCone, accMat, 0.12, 0.34, 0.12, sx, bodyY + bodyH * 0.48, sp * 0.16, -0.25, 0, -sx * 0.9);
            }
          }
        }

        // Species-appropriate organic legs
        const legMat = id === 'panda' ? secMat : mainMat;
        const lx = bodyW * 0.38;
        const lz = bodyLen * 0.34;
        const legThick = isElephant ? 0.42 : isPachyderm ? 0.32 : isSmall ? 0.15 : isBigCat || isGiraffe || id === 'deer' ? 0.2 : 0.25;
        const mStyle: LimbStyle = isElephant
          ? 'column'
          : isPachyderm || isBear
          ? 'stout'
          : 'slender';
        legs.push(addSculptedLimb(bodyGroup, legMat, secMat, -lx, legH, lz, legThick, legH, mStyle));
        legs.push(addSculptedLimb(bodyGroup, legMat, secMat, lx, legH, lz, legThick, legH, mStyle));
        legs.push(addSculptedLimb(bodyGroup, legMat, secMat, -lx, legH, -lz, legThick, legH, mStyle));
        legs.push(addSculptedLimb(bodyGroup, legMat, secMat, lx, legH, -lz, legThick, legH, mStyle));

        // Sculpted Head, Neck & Iconic Features
        const hp = new THREE.Group();
        hp.position.set(0, bodyY + bodyH * 0.24, bodyLen * 0.46);
        bodyGroup.add(hp);
        head = hp;

        if (isGiraffe) {
          addPart(hp, unitTaperCyl, mainMat, 0.42, 1.35, 0.42, 0, 0.65, 0.22, 0.28, 0, 0);
          addPart(hp, unitTaperCyl, mainMat, 0.32, 1.25, 0.32, 0, 1.75, 0.56, 0.22, 0, 0);
          addPart(hp, unitSphere, mainMat, 0.44, 0.38, 0.72, 0, 2.38, 0.84);
          addPart(hp, unitCyl, secMat, 0.07, 0.34, 0.07, -0.14, 2.68, 0.68);
          addPart(hp, unitCyl, secMat, 0.07, 0.34, 0.07, 0.14, 2.68, 0.68);
          addEyes(hp, 0.22, 2.44, 0.94, 0.09);
        } else if (isElephant) {
          addPart(hp, unitSphere, mainMat, 1.12, 1.06, 1.04, 0, 0.16, 0.34);
          // Huge sweeping fan ears!
          addPart(hp, unitSphere, secMat, 0.16, 1.18, 0.96, -0.68, 0.16, 0.12, 0, 0.28, 0);
          addPart(hp, unitSphere, secMat, 0.16, 1.18, 0.96, 0.68, 0.16, 0.12, 0, -0.28, 0);
          // Curved ivory tusks
          addPart(hp, unitCone, hornMat, 0.15, 1.02, 0.15, -0.34, -0.22, 0.96, Math.PI * 0.36, 0, 0.14);
          addPart(hp, unitCone, hornMat, 0.15, 1.02, 0.15, 0.34, -0.22, 0.96, Math.PI * 0.36, 0, -0.14);
          // Multi-segment articulated swinging trunk
          const tr = new THREE.Group();
          tr.position.set(0, -0.02, 0.8);
          addPart(tr, unitTaperCyl, mainMat, 0.32, 0.88, 0.32, 0, -0.4, 0.12, 0.26, 0, 0);
          addPart(tr, unitTaperCyl, mainMat, 0.22, 0.78, 0.22, 0, -1.08, 0.26, -0.12, 0, 0);
          hp.add(tr);
          trunk = tr;
          addEyes(hp, 0.46, 0.28, 0.66, 0.1);
        } else {
          const headSize = isSmall ? 0.46 : isPachyderm ? 0.76 : 0.62;
          const neckLift =
            id === 'llama' || id === 'alpaca' || id === 'camel' || id === 'deer' || id === 'zebra'
              ? 0.62
              : 0.08;
          if (neckLift > 0.2) {
            addPart(hp, unitTaperCyl, mainMat, 0.36, 0.86, 0.38, 0, neckLift * 0.52, 0.12, 0.28, 0, 0);
            if (id === 'zebra') {
              addPart(hp, unitBox, secMat, 0.1, 0.78, 0.24, 0, neckLift * 0.58, -0.04, 0.28, 0, 0);
            }
          }
          if (id === 'lion') {
            // Iconic plush radial lion mane!
            addPart(hp, unitSphere, secMat, 1.08, 1.08, 0.78, 0, neckLift + 0.08, 0.18);
            addPart(hp, unitTorus, secMat, 0.98, 0.98, 0.34, 0, neckLift + 0.08, 0.24);
          }

          // Rounded cranium + distinct species muzzle!
          const faceMat = id === 'sheep' ? secMat : mainMat;
          addPart(hp, unitSphere, faceMat, headSize, headSize * 0.9, headSize * 1.02, 0, neckLift + 0.08, 0.32);
          const snoutLen = isCanid || id === 'zebra' || id === 'deer' || id === 'camel' ? headSize * 0.92 : id === 'hippo' ? headSize * 0.86 : headSize * 0.58;
          const snoutW = id === 'hippo' ? headSize * 0.92 : isCanid ? headSize * 0.46 : headSize * 0.62;
          addPart(
            hp,
            isCanid ? unitTaperCyl : unitSphere,
            id === 'bear' || id === 'lion' ? secMat : faceMat,
            snoutW,
            isCanid ? snoutLen : headSize * 0.58,
            isCanid ? headSize * 0.46 : snoutLen,
            0,
            neckLift,
            0.34 + snoutLen * 0.44,
            isCanid ? Math.PI * 0.5 : 0,
            0,
            0
          );

          if (id === 'rhino') {
            addPart(hp, unitCone, hornMat, 0.18, 0.78, 0.18, 0, neckLift + 0.46, 0.72, 0.24, 0, 0);
            addPart(hp, unitCone, hornMat, 0.13, 0.4, 0.13, 0, neckLift + 0.38, 0.48, 0.12, 0, 0);
          } else if (id === 'deer') {
            for (const side of [-1, 1]) {
              addPart(hp, unitCyl, hornMat, 0.06, 0.78, 0.06, side * 0.24, neckLift + 0.62, 0.24, 0, 0, -side * 0.44);
              addPart(hp, unitCyl, hornMat, 0.05, 0.46, 0.05, side * 0.44, neckLift + 0.82, 0.32, 0.32, 0, -side * 0.22);
              addPart(hp, unitCyl, hornMat, 0.045, 0.36, 0.045, side * 0.28, neckLift + 0.88, 0.2, -0.24, 0, -side * 0.12);
            }
          } else if (id === 'buffalo' || id === 'bison' || id === 'goat') {
            for (const side of [-1, 1]) {
              addPart(hp, unitCone, hornMat, 0.13, 0.62, 0.13, side * 0.38, neckLift + 0.38, 0.26, -0.18, 0, -side * 0.88);
            }
          } else if (id === 'raccoon') {
            addPart(hp, unitSphere, secMat, headSize * 1.02, 0.2, 0.22, 0, neckLift + 0.14, 0.56);
          } else if (id === 'panda') {
            addPart(hp, unitSphere, secMat, 0.2, 0.2, 0.2, -0.26, neckLift + 0.42, 0.26);
            addPart(hp, unitSphere, secMat, 0.2, 0.2, 0.2, 0.26, neckLift + 0.42, 0.26);
          } else if (id === 'koala') {
            addPart(hp, unitSphere, secMat, 0.3, 0.3, 0.14, -0.34, neckLift + 0.22, 0.24);
            addPart(hp, unitSphere, secMat, 0.3, 0.3, 0.14, 0.34, neckLift + 0.22, 0.24);
          } else if (isBear) {
            addPart(hp, unitSphere, mainMat, 0.18, 0.18, 0.14, -0.24, neckLift + 0.4, 0.24);
            addPart(hp, unitSphere, mainMat, 0.18, 0.18, 0.14, 0.24, neckLift + 0.4, 0.24);
          } else {
            addPart(hp, unitCone, mainMat, 0.15, 0.28, 0.12, -0.22, neckLift + 0.44, 0.22);
            addPart(hp, unitCone, mainMat, 0.15, 0.28, 0.12, 0.22, neckLift + 0.44, 0.22);
          }

          addEyes(
            hp,
            headSize * 0.42,
            neckLift + 0.16,
            0.54,
            0.09,
            id === 'panther' ? eyeEmeraldMat : isBigCat ? eyeAmberMat : eyeBlackMat
          );
        }

        // Species-sculpted Tail
        const tp = new THREE.Group();
        tp.position.set(0, bodyY + 0.08, -bodyLen * 0.46);
        if (id === 'squirrel') {
          // Towering fluffy S-curved squirrel tail!
          addPart(tp, unitSphere, mainMat, 0.34, 0.72, 0.42, 0, 0.32, -0.24, 0.4, 0, 0);
          addPart(tp, unitSphere, secMat, 0.38, 0.56, 0.46, 0, 0.74, -0.32);
        } else if (id === 'fox' || id === 'raccoon') {
          addPart(tp, unitTaperCyl, id === 'raccoon' ? secMat : mainMat, 0.28, 0.98, 0.28, 0, 0.16, -0.44, 1.15, 0, 0);
          addPart(tp, unitSphere, secMat, 0.3, 0.3, 0.36, 0, 0.34, -0.88);
        } else if (isBigCat || id === 'monkey') {
          addPart(tp, unitCyl, mainMat, 0.12, 0.78, 0.12, 0, -0.1, -0.36, Math.PI * 0.42, 0, 0);
          addPart(tp, unitCyl, mainMat, 0.1, 0.68, 0.1, 0, 0.04, -0.96, Math.PI * 0.24, 0, 0);
          if (id === 'lion') {
            addPart(tp, unitSphere, secMat, 0.22, 0.24, 0.28, 0, 0.22, -1.24);
          }
        } else {
          const tailLen = 0.54;
          addPart(tp, unitTaperCyl, mainMat, 0.12, tailLen, 0.12, 0, -0.14, -tailLen * 0.42, Math.PI * 0.36, 0, 0);
        }
        bodyGroup.add(tp);
        tail = tp;
      }
    }

    // Bold, unmistakable world-proportioned scale so all 75 dinosaurs, wildlife & ocean creatures
    // stand out clearly beside the player, Safari 4x4 Car, Crystal Lake & open savannas!
    const worldScale =
      spec.category === 'dino'
        ? creature.scale * 1.95
        : spec.category === 'ocean'
        ? Math.max(1.55, creature.scale * 2.15)
        : Math.max(1.38, creature.scale * 1.65);
    rootGroup.scale.setScalar(worldScale);
    creaturesGroup.add(rootGroup);

    return {
      id: creature.id,
      speciesId: creature.speciesId,
      root: rootGroup,
      bodyGroup,
      legs,
      wings,
      tail,
      head,
      trunk,
      baseScale: worldScale,
      domain: creature.domain,
    };
  };

  const buildFoodMesh = (kind: 'leaves' | 'meat'): THREE.Group => {
    const g = new THREE.Group();
    if (kind === 'leaves') {
      const leafA = getMat(0x3ba84c, 0.72, 0.04);
      const leafB = getMat(0x6bd463, 0.68, 0.04);
      const stem = getMat(0x6e4a2b, 0.85, 0.04);
      addPart(g, unitCyl, stem, 0.14, 0.8, 0.14, 0, 0.24, 0, 0, 0, 0.4);
      addPart(g, unitSphere, leafA, 0.85, 0.45, 0.85, 0, 0.42, 0);
      addPart(g, unitSphere, leafB, 0.68, 0.4, 0.68, 0.32, 0.56, 0.22);
      addPart(g, unitSphere, leafB, 0.65, 0.38, 0.65, -0.32, 0.52, -0.18);
    } else {
      const meat = getMat(0xc93b32, 0.52, 0.08);
      const bone = getMat(0xf4efe4, 0.42, 0.05);
      addPart(g, unitSphere, meat, 0.96, 0.58, 0.76, 0, 0.38, 0);
      addPart(g, unitCyl, bone, 0.22, 1.32, 0.22, 0, 0.38, 0, 0, 0, Math.PI * 0.5);
      addPart(g, unitSphere, bone, 0.28, 0.28, 0.28, -0.68, 0.38, 0);
      addPart(g, unitSphere, bone, 0.28, 0.28, 0.28, 0.68, 0.38, 0);
    }
    foodsGroup.add(g);
    return g;
  };

  const buildBurstMesh = (color: number): BurstMeshEntry['particles'] => {
    const mat = getMat(color, 0.3, 0.1, color, 0.65);
    const particles: BurstMeshEntry['particles'] = [];
    for (let i = 0; i < 8; i++) {
      const ang = (i / 8) * Math.PI * 2;
      const m = new THREE.Mesh(unitOcta, mat);
      m.scale.setScalar(0.32);
      particles.push({
        mesh: m,
        vx: Math.cos(ang) * (1.8 + (i % 3) * 0.6),
        vy: 2.6 + (i % 2) * 1.4,
        vz: Math.sin(ang) * (1.8 + (i % 3) * 0.6),
      });
    }
    return particles;
  };

  const rigMap = new Map<string, ArticulatedCreatureRig>();
  const foodMap = new Map<string, FoodMeshEntry>();
  const burstMap = new Map<string, BurstMeshEntry>();

  const update = (
    state: DinoSanctuaryState,
    elapsed: number,
    dt = 0.016,
    cameraX?: number,
    cameraY?: number,
    cameraZ?: number,
    lanternStrength = 0
  ) => {
    // 1. Sync creature rigs with live sanctuary population & distinct walk/run gait kinematics
    const activeIds = new Set<string>();
    let selectedRig: ArticulatedCreatureRig | null = null;
    let selectedPosY = 0;

    for (let i = 0; i < state.creatures.length; i++) {
      const c = state.creatures[i];
      activeIds.add(c.id);
      let rig = rigMap.get(c.id);
      if (!rig) {
        const spec = DINO_SANCTUARY_SPECIES_MAP.get(c.speciesId);
        if (!spec) continue;
        rig = buildSpeciesRig(c, spec);
        rigMap.set(c.id, rig);
      }

      const isRunning = c.domain === 'land' && c.gait === 'run' && c.moving;
      if (rig.heroTrexRig) {
        const gy = Math.max(WATER_LEVEL + 0.15, groundHeightAt(c.x, c.z));
        rig.heroTrexRig.update({
          x: c.x,
          y: gy,
          z: c.z,
          heading: c.heading,
          dt,
          elapsed,
          moving: c.moving,
          running: isRunning,
          roarTimer: c.roarTimer,
          eating: c.mood === 'Yummy!' || c.eatingFoodId !== null,
          happyBounce: c.happyBounce,
          lanternStrength,
          alive: true,
          cameraX,
          cameraY,
          cameraZ,
        });
        if (state.selectedCreatureId === c.id) {
          selectedRig = rig;
          selectedPosY = gy;
        }
        continue;
      }

      const bounceY = Math.sin(c.happyBounce * Math.PI * 3) * c.happyBounce * 1.15;
      let worldY: number;
      if (c.domain === 'sky') {
        const groundY = Math.max(WATER_LEVEL + 1.0, groundHeightAt(c.x, c.z));
        worldY = Math.min(34.5, Math.max(groundY + 11.5, groundY + c.y)) + Math.max(0, bounceY);
      } else if (c.domain === 'ocean') {
        const inLake = dinoCrystalLakeNormDist(c.x, c.z) < 1.25;
        const surfaceBase = inLake ? DINOSAUR_LAKE_WATER_Y + 0.32 : WATER_LEVEL + 0.42;
        worldY = surfaceBase + c.y + Math.max(0, bounceY * 0.8);
      } else {
        const gy = Math.max(WATER_LEVEL + 0.15, groundHeightAt(c.x, c.z));
        const strideFreq = isRunning ? 11.2 : 6.4;
        const strideBobAmp = isRunning ? 0.26 : 0.13;
        const walkBob = c.moving ? Math.abs(Math.sin(elapsed * strideFreq + c.phase)) * strideBobAmp : 0;
        worldY = gy + walkBob + Math.max(0, bounceY);
      }

      rig.root.position.set(c.x, worldY, c.z);
      rig.root.rotation.y = c.heading;

      const crouch = c.crouchFactor ?? 0;
      const tailWhip = c.tailWhip ?? 0;
      const headYaw = c.headYaw ?? 0;
      const neckPitch = c.neckPitch ?? 0;

      // Natural stalking crouch, sprinting forward lean & breathing body roll
      if (c.domain === 'land') {
        const breath = Math.sin(elapsed * 2.1 + c.phase) * 0.015;
        rig.bodyGroup.position.y = -crouch * 0.24 * c.scale + breath;
        rig.bodyGroup.rotation.x = (isRunning ? 0.09 : 0) + crouch * 0.22;
        rig.bodyGroup.rotation.z = c.moving ? Math.sin(elapsed * (isRunning ? 10.2 : 5.4) + c.phase) * 0.032 : 0;
      }

      // Animate legs / wings / tail / head with weight-accurate Walk vs Run vs Stalk gait differentiation
      const gaitFreq = !c.moving ? 1.6 : isRunning ? 10.6 : c.behaviorState === 'stalking' ? 4.4 : 6.0;
      const gaitAmp = isRunning ? 0.76 : c.behaviorState === 'stalking' ? 0.36 : 0.46;
      const gaitPhase = elapsed * gaitFreq + c.phase;
      for (let li = 0; li < rig.legs.length; li++) {
        const sign = li % 2 === 0 ? 1 : -1;
        rig.legs[li].rotation.x = c.moving ? Math.sin(gaitPhase) * gaitAmp * sign : crouch * 0.22 * sign;
      }
      for (let wi = 0; wi < rig.wings.length; wi++) {
        const side = wi % 2 === 0 ? -1 : 1;
        if (c.domain === 'sky') {
          rig.wings[wi].rotation.z = Math.sin(elapsed * 6.2 + c.phase) * 0.55 * side;
        } else {
          rig.wings[wi].rotation.z = Math.sin(elapsed * 4.2 + c.phase) * 0.34 * side;
        }
      }
      if (rig.tail) {
        const tailFreq = c.domain === 'ocean' ? 5.6 : tailWhip > 0.5 ? 7.8 : isRunning ? 6.2 : 3.2;
        const tailAmp = (isRunning ? 0.42 : 0.3) + tailWhip * 0.34;
        rig.tail.rotation.y = Math.sin(elapsed * tailFreq + c.phase) * tailAmp;
      }
      if (rig.head) {
        rig.head.rotation.y = headYaw;
        rig.head.rotation.x =
          c.roarTimer > 0
            ? -0.32 + Math.sin(elapsed * 16) * 0.14
            : neckPitch + Math.sin(elapsed * (isRunning ? 3.8 : 1.8) + c.phase) * 0.07;
      }
      if (rig.trunk) {
        rig.trunk.rotation.x = Math.sin(elapsed * 2.4 + c.phase) * 0.25;
      }

      if (state.selectedCreatureId === c.id) {
        selectedRig = rig;
        selectedPosY = worldY;
      }
    }

    // Prune removed creatures (e.g. after Reset Sanctuary)
    for (const [id, rig] of rigMap.entries()) {
      if (!activeIds.has(id)) {
        creaturesGroup.remove(rig.root);
        rig.heroTrexRig?.dispose();
        rigMap.delete(id);
      }
    }

    // Highlight ring under selected creature
    if (selectedRig) {
      selectionRing.visible = true;
      const inLake =
        selectedRig.domain === 'ocean' &&
        dinoCrystalLakeNormDist(selectedRig.root.position.x, selectedRig.root.position.z) < 1.25;
      const ringY =
        selectedRig.domain === 'land'
          ? selectedPosY + 0.2
          : selectedRig.domain === 'ocean'
          ? (inLake ? DINOSAUR_LAKE_WATER_Y : WATER_LEVEL) + 0.38
          : selectedPosY - 1.2;
      selectionRing.position.set(selectedRig.root.position.x, ringY, selectedRig.root.position.z);
      const pulse = 1.0 + Math.sin(elapsed * 4.0) * 0.08;
      selectionRing.scale.setScalar(selectedRig.baseScale * pulse);
    } else {
      selectionRing.visible = false;
    }

    // 2. Sync 3D dropped food meshes (Leaves & Meat)
    const activeFoodIds = new Set<string>();
    for (const f of state.foods) {
      activeFoodIds.add(f.id);
      let entry = foodMap.get(f.id);
      if (!entry) {
        entry = { id: f.id, group: buildFoodMesh(f.kind) };
        foodMap.set(f.id, entry);
      }
      const fy = Math.max(WATER_LEVEL + 0.12, groundHeightAt(f.x, f.z));
      entry.group.position.set(f.x, fy + Math.sin(elapsed * 3.0) * 0.06, f.z);
      entry.group.rotation.y = elapsed * 0.9;
    }
    for (const [fid, entry] of foodMap.entries()) {
      if (!activeFoodIds.has(fid)) {
        foodsGroup.remove(entry.group);
        foodMap.delete(fid);
      }
    }

    // 3. Sync sparkle burst particles
    const activeBurstIds = new Set<string>();
    for (const b of state.bursts) {
      activeBurstIds.add(b.id);
      let entry = burstMap.get(b.id);
      if (!entry) {
        const g = new THREE.Group();
        const particles = buildBurstMesh(b.color);
        for (const p of particles) g.add(p.mesh);
        burstsGroup.add(g);
        entry = { id: b.id, group: g, particles };
        burstMap.set(b.id, entry);
      }
      const age = Math.max(0, b.age);
      const frac = Math.max(0, 1 - age / Math.max(0.1, b.duration));
      entry.group.position.set(b.x, b.y, b.z);
      for (const p of entry.particles) {
        p.mesh.position.set(p.vx * age, p.vy * age - 2.6 * age * age, p.vz * age);
        const s = Math.max(0.01, frac * 0.36);
        p.mesh.scale.setScalar(s);
        p.mesh.rotation.y = age * 6;
      }
    }
    for (const [bid, entry] of burstMap.entries()) {
      if (!activeBurstIds.has(bid)) {
        burstsGroup.remove(entry.group);
        burstMap.delete(bid);
      }
    }
  };

  const dispose = () => {
    for (const rig of rigMap.values()) {
      rig.heroTrexRig?.dispose();
    }
    for (const g of sharedGeometries) g.dispose();
    for (const m of materialCache.values()) m.dispose();
    selectionRingMat.dispose();
    rigMap.clear();
    foodMap.clear();
    burstMap.clear();
  };

  return {
    root,
    update,
    dispose,
  };
}
