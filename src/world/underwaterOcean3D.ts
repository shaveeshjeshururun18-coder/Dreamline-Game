import * as THREE from 'three';
import {
  ARCTIC_ICE_ARCH_POS,
  ARCTIC_ICEBERG_SPECS,
  BATHYSPHERE_WRECK_POS,
  HYDROTHERMAL_VENT_SPECS,
  OCEAN_REEF_ZONES,
  POLAR_WRECK_POS,
  SUNKEN_GALLEON_POS,
  type MarineCreatureActor,
  type UnderwaterAtmosphere,
} from '../game/underwaterOcean';
import { groundHeightAt, isOceanAt, WATER_LEVEL } from '../game/terrain';

export interface UnderwaterOceanWorld3D {
  root: THREE.Group;
  /** Floating Arctic icebergs & sea-ice floes visible from the ocean surface AND underwater. */
  surfaceIceGroup: THREE.Group;
  update: (params: {
    elapsed: number;
    dt: number;
    atmosphere: UnderwaterAtmosphere;
    actors: MarineCreatureActor[];
    cameraX: number;
    cameraY: number;
    cameraZ: number;
  }) => void;
  dispose: () => void;
}

function seeded(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ============================================================================
// CORAL REEF SEA 3D WILDLIFE BUILDERS
// ============================================================================
function buildMantaRayMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.32,
    metalness: 0.14,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.45,
  });
  disposables.push(topMat, bellyMat);

  const bodyGeo = new THREE.SphereGeometry(0.62, 10, 8);
  bodyGeo.scale(1.15, 0.28, 1.55);
  const body = new THREE.Mesh(bodyGeo, topMat);
  const belly = new THREE.Mesh(bodyGeo, bellyMat);
  belly.scale.set(0.95, 0.65, 0.94);
  belly.position.y = -0.07;
  group.add(body, belly);

  const wingGeo = new THREE.ConeGeometry(0.95, 2.35, 4);
  wingGeo.scale(1.0, 1.0, 0.14);
  const leftWing = new THREE.Mesh(wingGeo, topMat);
  leftWing.rotation.z = Math.PI * 0.5;
  leftWing.rotation.y = 0.22;
  leftWing.position.set(-1.05, 0.0, 0.1);
  const rightWing = new THREE.Mesh(wingGeo, topMat);
  rightWing.rotation.z = -Math.PI * 0.5;
  rightWing.rotation.y = -0.22;
  rightWing.position.set(1.05, 0.0, 0.1);
  group.add(leftWing, rightWing);

  const hornGeo = new THREE.BoxGeometry(0.14, 0.08, 0.52);
  for (const sx of [-0.36, 0.36]) {
    const horn = new THREE.Mesh(hornGeo, topMat);
    horn.position.set(sx, -0.02, 1.02);
    group.add(horn);
  }
  const tailGeo = new THREE.CylinderGeometry(0.025, 0.06, 2.4, 6);
  tailGeo.rotateX(Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, topMat);
  tail.position.set(0, 0, -1.9);
  group.add(tail);

  disposables.push(bodyGeo, wingGeo, hornGeo, tailGeo);
  return { group, leftWing, rightWing };
}

function buildSeaTurtleMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  leftFlipper: THREE.Mesh;
  rightFlipper: THREE.Mesh;
} {
  const group = new THREE.Group();
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x365314, roughness: 0.48, metalness: 0.08 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0x65a30d, roughness: 0.55 });
  disposables.push(shellMat, skinMat);

  const shellGeo = new THREE.SphereGeometry(0.68, 12, 8);
  shellGeo.scale(0.92, 0.44, 1.24);
  const shell = new THREE.Mesh(shellGeo, shellMat);
  group.add(shell);

  const headGeo = new THREE.SphereGeometry(0.22, 8, 8);
  const head = new THREE.Mesh(headGeo, skinMat);
  head.position.set(0, 0.02, 0.92);
  group.add(head);

  const flipGeo = new THREE.BoxGeometry(0.85, 0.08, 0.28);
  const leftFlipper = new THREE.Mesh(flipGeo, skinMat);
  leftFlipper.position.set(-0.76, -0.04, 0.32);
  const rightFlipper = new THREE.Mesh(flipGeo, skinMat);
  rightFlipper.position.set(0.76, -0.04, 0.32);
  group.add(leftFlipper, rightFlipper);

  const rearGeo = new THREE.BoxGeometry(0.38, 0.06, 0.22);
  for (const sx of [-0.42, 0.42]) {
    const rf = new THREE.Mesh(rearGeo, skinMat);
    rf.position.set(sx, -0.05, -0.78);
    group.add(rf);
  }
  disposables.push(shellGeo, headGeo, flipGeo, rearGeo);
  return { group, leftFlipper, rightFlipper };
}

function buildReefSharkMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tail: THREE.Group;
} {
  const group = new THREE.Group();
  const topMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.34, metalness: 0.16 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.42 });
  disposables.push(topMat, bellyMat);

  const bodyGeo = new THREE.CapsuleGeometry(0.42, 2.2, 8, 12);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, topMat);
  const belly = new THREE.Mesh(bodyGeo, bellyMat);
  belly.scale.set(0.86, 0.55, 0.92);
  belly.position.y = -0.14;
  group.add(body, belly);

  const dorsalGeo = new THREE.ConeGeometry(0.28, 0.72, 4);
  const dorsal = new THREE.Mesh(dorsalGeo, topMat);
  dorsal.position.set(0, 0.56, 0.15);
  dorsal.rotation.x = -0.35;
  group.add(dorsal);

  const pecGeo = new THREE.BoxGeometry(1.5, 0.07, 0.46);
  const pec = new THREE.Mesh(pecGeo, topMat);
  pec.position.set(0, -0.14, 0.42);
  group.add(pec);

  const tail = new THREE.Group();
  tail.position.set(0, 0, -1.52);
  const tailFinGeo = new THREE.ConeGeometry(0.32, 0.95, 4);
  tailFinGeo.scale(0.22, 1.0, 1.0);
  const tailTop = new THREE.Mesh(tailFinGeo, topMat);
  tailTop.position.set(0, 0.24, -0.36);
  tailTop.rotation.x = -0.58;
  const tailBot = new THREE.Mesh(tailFinGeo, topMat);
  tailBot.position.set(0, -0.18, -0.32);
  tailBot.rotation.x = Math.PI + 0.52;
  tailBot.scale.setScalar(0.7);
  tail.add(tailTop, tailBot);
  group.add(tail);

  disposables.push(bodyGeo, dorsalGeo, pecGeo, tailFinGeo);
  return { group, tail };
}

// ============================================================================
// DEEP-SEA TRENCH 3D WILDLIFE BUILDERS
// ============================================================================
function buildJellyfishMesh(
  colorHex: number,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; bell: THREE.Mesh } {
  const group = new THREE.Group();
  const bellMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 1.35,
    roughness: 0.2,
    transparent: true,
    opacity: 0.74,
    side: THREE.DoubleSide,
  });
  const tendrilMat = new THREE.MeshBasicMaterial({
    color: colorHex,
    transparent: true,
    opacity: 0.58,
  });
  disposables.push(bellMat, tendrilMat);

  const bellGeo = new THREE.SphereGeometry(0.48, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.58);
  const bell = new THREE.Mesh(bellGeo, bellMat);
  group.add(bell);

  const tendGeo = new THREE.CylinderGeometry(0.015, 0.008, 1.45, 5);
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const t = new THREE.Mesh(tendGeo, tendrilMat);
    t.position.set(Math.cos(ang) * 0.22, -0.72, Math.sin(ang) * 0.22);
    group.add(t);
  }
  disposables.push(bellGeo, tendGeo);
  return { group, bell };
}

function buildAnglerfishMesh(
  lureHex: number,
  disposables: Array<{ dispose: () => void }>
): { group: THREE.Group; lureBulb: THREE.Mesh; tail: THREE.Mesh; lureMat: THREE.MeshStandardMaterial } {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x1b1629,
    roughness: 0.65,
    metalness: 0.12,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    emissive: 0x94a3b8,
    emissiveIntensity: 0.25,
    roughness: 0.3,
  });
  const lureMat = new THREE.MeshStandardMaterial({
    color: lureHex,
    emissive: lureHex,
    emissiveIntensity: 2.6,
    roughness: 0.1,
  });
  disposables.push(bodyMat, toothMat, lureMat);

  const bodyGeo = new THREE.SphereGeometry(0.68, 10, 8);
  bodyGeo.scale(0.86, 0.92, 1.28);
  group.add(new THREE.Mesh(bodyGeo, bodyMat));

  // Glowing stalk & pulsing bioluminescent esca lure arching ahead of snout
  const stalkGeo = new THREE.CylinderGeometry(0.025, 0.035, 1.15, 6);
  const stalk = new THREE.Mesh(stalkGeo, bodyMat);
  stalk.position.set(0, 0.56, 0.65);
  stalk.rotation.x = 0.72;
  group.add(stalk);

  const lureGeo = new THREE.SphereGeometry(0.16, 8, 8);
  const lureBulb = new THREE.Mesh(lureGeo, lureMat);
  lureBulb.position.set(0, 0.85, 1.16);
  group.add(lureBulb);

  // Abyssal glowing eyes & needle teeth
  const eyeGeo = new THREE.SphereGeometry(0.08, 6, 6);
  for (const sx of [-0.36, 0.36]) {
    const eye = new THREE.Mesh(eyeGeo, lureMat);
    eye.position.set(sx, 0.18, 0.64);
    group.add(eye);
  }
  const toothGeo = new THREE.ConeGeometry(0.035, 0.18, 4);
  for (let i = -2; i <= 2; i++) {
    const tooth = new THREE.Mesh(toothGeo, toothMat);
    tooth.position.set(i * 0.13, -0.22, 0.74 - Math.abs(i) * 0.04);
    tooth.rotation.x = 0.28;
    group.add(tooth);
  }

  const tailGeo = new THREE.ConeGeometry(0.36, 0.88, 4);
  tailGeo.scale(0.24, 1.0, 1.0);
  tailGeo.rotateX(-Math.PI / 2);
  const tail = new THREE.Mesh(tailGeo, bodyMat);
  tail.position.set(0, 0, -1.05);
  group.add(tail);

  disposables.push(bodyGeo, stalkGeo, lureGeo, eyeGeo, toothGeo, tailGeo);
  return { group, lureBulb, tail, lureMat };
}

function buildGiantSquidMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tentacles: THREE.Group;
} {
  const group = new THREE.Group();
  const mantleMat = new THREE.MeshStandardMaterial({
    color: 0x881337,
    emissive: 0x3b0764,
    emissiveIntensity: 0.45,
    roughness: 0.38,
    metalness: 0.14,
  });
  const bioMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.9,
    roughness: 0.15,
  });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
  });
  disposables.push(mantleMat, bioMat, eyeMat);

  // Streamlined torpedo mantle + arrow tail fins
  const mantleGeo = new THREE.ConeGeometry(0.75, 4.4, 10);
  mantleGeo.rotateX(Math.PI / 2);
  const mantle = new THREE.Mesh(mantleGeo, mantleMat);
  mantle.position.z = 1.4;
  group.add(mantle);

  const finGeo = new THREE.ConeGeometry(1.15, 1.7, 3);
  finGeo.scale(1.0, 1.0, 0.12);
  finGeo.rotateX(Math.PI / 2);
  const fin = new THREE.Mesh(finGeo, mantleMat);
  fin.position.set(0, 0, 2.7);
  group.add(fin);

  // Bioluminescent stripe & big golden abyssal eyes
  const stripeGeo = new THREE.BoxGeometry(0.14, 0.14, 2.8);
  const stripe = new THREE.Mesh(stripeGeo, bioMat);
  stripe.position.set(0, 0.44, 1.1);
  group.add(stripe);

  const eyeGeo = new THREE.SphereGeometry(0.2, 8, 8);
  for (const sx of [-0.52, 0.52]) {
    const eye = new THREE.Mesh(eyeGeo, eyeMat);
    eye.position.set(sx, 0.05, -0.45);
    group.add(eye);
  }

  // 8 long trailing undulating tentacles
  const tentacles = new THREE.Group();
  tentacles.position.set(0, 0, -0.75);
  const tentGeo = new THREE.CylinderGeometry(0.1, 0.025, 4.8, 6);
  tentGeo.rotateX(Math.PI / 2);
  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const tMesh = new THREE.Mesh(tentGeo, mantleMat);
    tMesh.position.set(Math.cos(ang) * 0.36, Math.sin(ang) * 0.36, -2.3);
    tMesh.rotation.y = Math.cos(ang) * 0.14;
    tMesh.rotation.x = Math.sin(ang) * 0.14;
    tentacles.add(tMesh);
  }
  group.add(tentacles);

  disposables.push(mantleGeo, finGeo, stripeGeo, eyeGeo, tentGeo);
  return { group, tentacles };
}

function buildWhaleMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tailGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x1d3b5c, roughness: 0.36, metalness: 0.12 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48 });
  disposables.push(bodyMat, bellyMat);

  const torsoGeo = new THREE.CapsuleGeometry(1.65, 7.6, 10, 16);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  const belly = new THREE.Mesh(torsoGeo, bellyMat);
  belly.scale.set(0.88, 0.56, 0.92);
  belly.position.y = -0.62;
  group.add(torso, belly);

  const flipGeo = new THREE.BoxGeometry(4.4, 0.2, 1.15);
  for (const sx of [-1, 1]) {
    const flip = new THREE.Mesh(flipGeo, bodyMat);
    flip.position.set(sx * 2.55, -0.45, 1.45);
    flip.rotation.y = sx * -0.34;
    flip.rotation.z = sx * -0.16;
    group.add(flip);
  }

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0, -5.2);
  const stalkGeo = new THREE.CylinderGeometry(0.45, 0.92, 2.8, 10);
  stalkGeo.rotateX(Math.PI / 2);
  const stalk = new THREE.Mesh(stalkGeo, bodyMat);
  stalk.position.z = -1.2;
  const flukeGeo = new THREE.BoxGeometry(4.8, 0.18, 1.45);
  const fluke = new THREE.Mesh(flukeGeo, bodyMat);
  fluke.position.z = -2.65;
  tailGroup.add(stalk, fluke);
  group.add(tailGroup);

  disposables.push(torsoGeo, flipGeo, stalkGeo, flukeGeo);
  return { group, tailGroup };
}

// ============================================================================
// ARCTIC ICE SEA 3D WILDLIFE BUILDERS (ORCA, NARWHAL, BELUGA, EMPEROR PENGUIN)
// ============================================================================
function buildOrcaMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tailGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0b0f19, roughness: 0.22, metalness: 0.18 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.28, metalness: 0.08 });
  disposables.push(blackMat, whiteMat);

  const torsoGeo = new THREE.CapsuleGeometry(0.95, 4.2, 8, 14);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, blackMat);
  const belly = new THREE.Mesh(torsoGeo, whiteMat);
  belly.scale.set(0.84, 0.56, 0.88);
  belly.position.y = -0.38;
  group.add(torso, belly);

  // Signature white eye patches & light-grey saddle patch
  const patchGeo = new THREE.SphereGeometry(0.28, 8, 6);
  patchGeo.scale(0.32, 0.52, 1.35);
  for (const sx of [-0.78, 0.78]) {
    const eyePatch = new THREE.Mesh(patchGeo, whiteMat);
    eyePatch.position.set(sx, 0.24, 1.55);
    group.add(eyePatch);
  }

  // Iconic tall curved dorsal fin
  const dorsalGeo = new THREE.ConeGeometry(0.45, 1.65, 5);
  dorsalGeo.scale(0.28, 1.0, 1.0);
  const dorsal = new THREE.Mesh(dorsalGeo, blackMat);
  dorsal.position.set(0, 1.48, 0.2);
  dorsal.rotation.x = -0.22;
  group.add(dorsal);

  const flipGeo = new THREE.BoxGeometry(2.4, 0.14, 0.78);
  const flip = new THREE.Mesh(flipGeo, blackMat);
  flip.position.set(0, -0.36, 1.05);
  group.add(flip);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0, -2.9);
  const flukeGeo = new THREE.BoxGeometry(2.65, 0.14, 0.92);
  const fluke = new THREE.Mesh(flukeGeo, blackMat);
  fluke.position.z = -0.85;
  tailGroup.add(fluke);
  group.add(tailGroup);

  disposables.push(torsoGeo, patchGeo, dorsalGeo, flipGeo, flukeGeo);
  return { group, tailGroup };
}

function buildNarwhalMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tailGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.34, metalness: 0.14 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4 });
  const tuskMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    emissive: 0x78652d,
    emissiveIntensity: 0.25,
    roughness: 0.28,
    metalness: 0.22,
  });
  disposables.push(bodyMat, bellyMat, tuskMat);

  const torsoGeo = new THREE.CapsuleGeometry(0.68, 3.1, 8, 12);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, bodyMat);
  const belly = new THREE.Mesh(torsoGeo, bellyMat);
  belly.scale.set(0.84, 0.56, 0.9);
  belly.position.y = -0.24;
  group.add(torso, belly);

  // Iconic long forward-pointing spiraled ivory tusk
  const tuskGeo = new THREE.ConeGeometry(0.085, 2.75, 8);
  tuskGeo.rotateX(Math.PI / 2);
  const tusk = new THREE.Mesh(tuskGeo, tuskMat);
  tusk.position.set(0, 0.04, 3.35);
  group.add(tusk);

  const flipGeo = new THREE.BoxGeometry(1.75, 0.1, 0.55);
  const flip = new THREE.Mesh(flipGeo, bodyMat);
  flip.position.set(0, -0.22, 0.72);
  group.add(flip);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0, -2.15);
  const flukeGeo = new THREE.BoxGeometry(1.9, 0.12, 0.72);
  const fluke = new THREE.Mesh(flukeGeo, bodyMat);
  fluke.position.z = -0.65;
  tailGroup.add(fluke);
  group.add(tailGroup);

  disposables.push(torsoGeo, tuskGeo, flipGeo, flukeGeo);
  return { group, tailGroup };
}

function buildBelugaMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  tailGroup: THREE.Group;
} {
  const group = new THREE.Group();
  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    emissive: 0x1e3a5f,
    emissiveIntensity: 0.12,
    roughness: 0.28,
    metalness: 0.08,
  });
  disposables.push(snowMat);

  const torsoGeo = new THREE.CapsuleGeometry(0.76, 3.2, 8, 12);
  torsoGeo.rotateX(Math.PI / 2);
  group.add(new THREE.Mesh(torsoGeo, snowMat));

  // Signature rounded Beluga melon forehead
  const melonGeo = new THREE.SphereGeometry(0.58, 10, 8);
  const melon = new THREE.Mesh(melonGeo, snowMat);
  melon.position.set(0, 0.18, 1.85);
  group.add(melon);

  const flipGeo = new THREE.BoxGeometry(1.85, 0.12, 0.62);
  const flip = new THREE.Mesh(flipGeo, snowMat);
  flip.position.set(0, -0.24, 0.78);
  group.add(flip);

  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, 0, -2.25);
  const flukeGeo = new THREE.BoxGeometry(2.0, 0.12, 0.76);
  const fluke = new THREE.Mesh(flukeGeo, snowMat);
  fluke.position.z = -0.68;
  tailGroup.add(fluke);
  group.add(tailGroup);

  disposables.push(torsoGeo, melonGeo, flipGeo, flukeGeo);
  return { group, tailGroup };
}

function buildArcticPenguinMesh(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  leftWing: THREE.Mesh;
  rightWing: THREE.Mesh;
} {
  const group = new THREE.Group();
  const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.3 });
  const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35 });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
  disposables.push(blackMat, whiteMat, beakMat);

  const bodyGeo = new THREE.CapsuleGeometry(0.24, 0.62, 6, 10);
  bodyGeo.rotateX(Math.PI / 2);
  const body = new THREE.Mesh(bodyGeo, blackMat);
  const belly = new THREE.Mesh(bodyGeo, whiteMat);
  belly.scale.set(0.84, 0.65, 0.88);
  belly.position.y = -0.09;
  group.add(body, belly);

  const beakGeo = new THREE.ConeGeometry(0.06, 0.24, 5);
  beakGeo.rotateX(Math.PI / 2);
  const beak = new THREE.Mesh(beakGeo, beakMat);
  beak.position.set(0, 0.02, 0.62);
  group.add(beak);

  const wingGeo = new THREE.BoxGeometry(0.52, 0.05, 0.18);
  const leftWing = new THREE.Mesh(wingGeo, blackMat);
  leftWing.position.set(-0.34, -0.02, 0.12);
  const rightWing = new THREE.Mesh(wingGeo, blackMat);
  rightWing.position.set(0.34, -0.02, 0.12);
  group.add(leftWing, rightWing);

  disposables.push(bodyGeo, beakGeo, wingGeo);
  return { group, leftWing, rightWing };
}

// ============================================================================
// BIOME LANDMARK BUILDERS (GALLEON, HYDROTHERMAL VENTS, BATHYSPHERE, ICEBERGS, ICE ARCH, POLAR WRECK)
// ============================================================================
function buildSunkenGalleonWreck(disposables: Array<{ dispose: () => void }>): THREE.Group {
  const g = new THREE.Group();
  const oakMat = new THREE.MeshStandardMaterial({ color: 0x423022, roughness: 0.92, metalness: 0.04 });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x2a4f3c, roughness: 0.88 });
  const ironMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.72, metalness: 0.55 });
  const goldGlowMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.5,
    roughness: 0.28,
    metalness: 0.75,
  });
  disposables.push(oakMat, mossMat, ironMat, goldGlowMat);

  const hullGeo = new THREE.BoxGeometry(5.6, 3.2, 16.5);
  const hull = new THREE.Mesh(hullGeo, oakMat);
  hull.position.y = 1.4;
  g.add(hull);

  const ribGeo = new THREE.BoxGeometry(6.1, 0.34, 0.38);
  for (let i = -3; i <= 3; i++) {
    const rib = new THREE.Mesh(ribGeo, i % 2 === 0 ? oakMat : mossMat);
    rib.position.set(0, 3.05, i * 2.1);
    g.add(rib);
  }
  const sternGeo = new THREE.BoxGeometry(5.2, 2.4, 4.6);
  const stern = new THREE.Mesh(sternGeo, oakMat);
  stern.position.set(0, 3.8, -5.6);
  g.add(stern);

  const mastGeo = new THREE.CylinderGeometry(0.24, 0.34, 8.8, 8);
  const mast = new THREE.Mesh(mastGeo, oakMat);
  mast.position.set(0.2, 6.2, 0.8);
  mast.rotation.z = 0.24;
  const yardGeo = new THREE.CylinderGeometry(0.14, 0.14, 6.4, 8);
  yardGeo.rotateZ(Math.PI / 2);
  const yard = new THREE.Mesh(yardGeo, mossMat);
  yard.position.set(0.8, 7.6, 0.8);
  yard.rotation.y = 0.35;
  g.add(mast, yard);

  const chestGeo = new THREE.BoxGeometry(1.4, 0.88, 0.95);
  const chest = new THREE.Mesh(chestGeo, oakMat);
  chest.position.set(0, 3.4, 3.6);
  const goldGeo = new THREE.SphereGeometry(0.45, 8, 6);
  const goldPile = new THREE.Mesh(goldGeo, goldGlowMat);
  goldPile.scale.set(1.2, 0.45, 0.85);
  goldPile.position.set(0, 3.92, 3.6);
  g.add(chest, goldPile);

  const anchorShankGeo = new THREE.CylinderGeometry(0.1, 0.12, 2.8, 6);
  const anchorShank = new THREE.Mesh(anchorShankGeo, ironMat);
  anchorShank.position.set(3.8, 1.0, 6.2);
  anchorShank.rotation.z = 0.6;
  const anchorCrossGeo = new THREE.TorusGeometry(0.78, 0.11, 6, 12, Math.PI);
  const anchorCross = new THREE.Mesh(anchorCrossGeo, ironMat);
  anchorCross.position.set(4.5, 0.45, 6.2);
  anchorCross.rotation.z = Math.PI + 0.6;
  g.add(anchorShank, anchorCross);

  disposables.push(hullGeo, ribGeo, sternGeo, mastGeo, yardGeo, chestGeo, goldGeo, anchorShankGeo, anchorCrossGeo);

  const floorY = groundHeightAt(SUNKEN_GALLEON_POS.x, SUNKEN_GALLEON_POS.z);
  g.position.set(SUNKEN_GALLEON_POS.x, floorY - 0.5, SUNKEN_GALLEON_POS.z);
  g.rotation.set(0.08, SUNKEN_GALLEON_POS.heading, 0.22);
  return g;
}

function buildDeepTrenchStructures(disposables: Array<{ dispose: () => void }>): {
  group: THREE.Group;
  ventPlumes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }>;
  beaconMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();
  const ventPlumes: Array<{ mesh: THREE.Mesh; baseY: number; phase: number }> = [];

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    roughness: 0.92,
    metalness: 0.14,
  });
  const plumeMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const chimneyGeo = new THREE.CylinderGeometry(0.65, 2.2, 1.0, 8);
  chimneyGeo.translate(0, 0.5, 0);
  const lavaGeo = new THREE.SphereGeometry(0.52, 8, 6);
  const plumeGeo = new THREE.SphereGeometry(1.1, 7, 6);
  disposables.push(basaltMat, plumeMat, chimneyGeo, lavaGeo, plumeGeo);

  // 6 Hydrothermal Black-Smoker Vents with glowing volcanic vents & rising thermal plumes
  HYDROTHERMAL_VENT_SPECS.forEach((v, idx) => {
    const floorY = groundHeightAt(v.x, v.z);
    const ventGroup = new THREE.Group();
    ventGroup.position.set(v.x, floorY - 0.3, v.z);

    const chimney = new THREE.Mesh(chimneyGeo, basaltMat);
    chimney.scale.set(1.0 + (idx % 2) * 0.25, v.height, 1.0 + (idx % 3) * 0.15);
    ventGroup.add(chimney);

    const glowMat = new THREE.MeshStandardMaterial({
      color: v.glowHex,
      emissive: v.glowHex,
      emissiveIntensity: 2.6,
      roughness: 0.25,
    });
    disposables.push(glowMat);

    const core = new THREE.Mesh(lavaGeo, glowMat);
    core.position.y = v.height - 0.15;
    ventGroup.add(core);

    // 3 staggered rising thermal black-smoker puffs
    for (let p = 0; p < 3; p++) {
      const puff = new THREE.Mesh(plumeGeo, plumeMat);
      const baseY = floorY + v.height + 0.4;
      puff.position.set(v.x, baseY + p * 2.4, v.z);
      group.add(puff);
      ventPlumes.push({ mesh: puff, baseY, phase: idx * 1.1 + p * 2.1 });
    }
    group.add(ventGroup);
  });

  // Obsidian Abyssal Canyon Spires ringing the Deep-Sea Trench
  const spireGeo = new THREE.ConeGeometry(2.8, 12.5, 6);
  spireGeo.translate(0, 6.0, 0);
  const spireInst = new THREE.InstancedMesh(spireGeo, basaltMat, 42);
  const dummy = new THREE.Object3D();
  const rand = seeded(44192);
  let sCount = 0;
  for (let i = 0; i < 42; i++) {
    const ang = (i / 42) * Math.PI * 2 + rand() * 0.12;
    const dist = 24 + rand() * 36;
    const sx = 294 + Math.cos(ang) * dist;
    const sz = 232 + Math.sin(ang) * dist;
    if (!isOceanAt(sx, sz)) continue;
    const fy = groundHeightAt(sx, sz);
    if (fy > WATER_LEVEL - 8) continue;
    dummy.position.set(sx, fy - 0.8, sz);
    dummy.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI * 2, (rand() - 0.5) * 0.22);
    const sc = 0.7 + rand() * 1.15;
    dummy.scale.set(sc, sc * (0.7 + rand() * 0.8), sc);
    dummy.updateMatrix();
    spireInst.setMatrixAt(sCount++, dummy.matrix);
  }
  spireInst.count = sCount;
  spireInst.instanceMatrix.needsUpdate = true;
  group.add(spireInst);
  disposables.push(spireGeo);

  // Sunken Deep-Sea Research Bathysphere Station
  const bathyGroup = new THREE.Group();
  const steelMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.72 });
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xca8a04, roughness: 0.55, metalness: 0.35 });
  const beaconMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0ea5e9,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  disposables.push(steelMat, yellowMat, beaconMat);

  const sphereGeo = new THREE.SphereGeometry(2.35, 16, 12);
  const hull = new THREE.Mesh(sphereGeo, yellowMat);
  hull.position.y = 2.6;
  const collarGeo = new THREE.TorusGeometry(2.42, 0.26, 8, 18);
  collarGeo.rotateX(Math.PI / 2);
  const collar = new THREE.Mesh(collarGeo, steelMat);
  collar.position.y = 2.6;
  const viewportGeo = new THREE.SphereGeometry(0.92, 12, 10);
  const viewport = new THREE.Mesh(viewportGeo, beaconMat);
  viewport.position.set(0, 2.75, 1.92);
  const legGeo = new THREE.CylinderGeometry(0.16, 0.22, 2.2, 6);
  for (const [lx, lz] of [
    [-1.4, -1.4],
    [1.4, -1.4],
    [-1.4, 1.4],
    [1.4, 1.4],
  ]) {
    const leg = new THREE.Mesh(legGeo, steelMat);
    leg.position.set(lx, 1.0, lz);
    bathyGroup.add(leg);
  }
  bathyGroup.add(hull, collar, viewport);
  const bFloorY = groundHeightAt(BATHYSPHERE_WRECK_POS.x, BATHYSPHERE_WRECK_POS.z);
  bathyGroup.position.set(BATHYSPHERE_WRECK_POS.x, bFloorY - 0.2, BATHYSPHERE_WRECK_POS.z);
  bathyGroup.rotation.set(0.12, BATHYSPHERE_WRECK_POS.heading, -0.14);
  group.add(bathyGroup);
  disposables.push(sphereGeo, collarGeo, viewportGeo, legGeo);

  return { group, ventPlumes, beaconMat };
}

function buildArcticIceStructures(disposables: Array<{ dispose: () => void }>): {
  surfaceIceGroup: THREE.Group;
  underwaterArcticGroup: THREE.Group;
  icebergMeshes: Array<{ group: THREE.Group; baseY: number; phase: number }>;
} {
  const surfaceIceGroup = new THREE.Group();
  const underwaterArcticGroup = new THREE.Group();
  const icebergMeshes: Array<{ group: THREE.Group; baseY: number; phase: number }> = [];

  const snowCapMat = new THREE.MeshStandardMaterial({
    color: 0xeff6ff,
    roughness: 0.42,
    metalness: 0.08,
  });
  const glacialKeelMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x0c4a6e,
    emissiveIntensity: 0.45,
    roughness: 0.18,
    metalness: 0.16,
    transparent: true,
    opacity: 0.86,
  });
  const spireGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
  spireGeo.translate(0, 0.5, 0);
  const tabularGeo = new THREE.CylinderGeometry(0.86, 1.0, 1.0, 8);
  tabularGeo.translate(0, 0.5, 0);
  const keelGeo = new THREE.ConeGeometry(1.0, 1.0, 7);
  keelGeo.rotateX(Math.PI);
  keelGeo.translate(0, -0.5, 0);
  disposables.push(snowCapMat, glacialKeelMat, spireGeo, tabularGeo, keelGeo);

  // 9 Floating 3D Sculpted Arctic Icebergs & Sea-Ice Floes (surface peaks + glowing underwater keels!)
  ARCTIC_ICEBERG_SPECS.forEach((b, idx) => {
    const bergGroup = new THREE.Group();
    const topMesh = new THREE.Mesh(b.kind === 'spire' ? spireGeo : tabularGeo, snowCapMat);
    topMesh.scale.set(b.radius, b.aboveHeight, b.radius * (0.85 + (idx % 3) * 0.12));
    bergGroup.add(topMesh);

    if (b.kind === 'spire') {
      const subPeak = new THREE.Mesh(spireGeo, snowCapMat);
      subPeak.scale.set(b.radius * 0.58, b.aboveHeight * 0.68, b.radius * 0.55);
      subPeak.position.set(b.radius * 0.35, 0, -b.radius * 0.22);
      subPeak.rotation.y = 1.1;
      bergGroup.add(subPeak);
    }

    const keel = new THREE.Mesh(keelGeo, glacialKeelMat);
    keel.scale.set(b.radius * 1.06, b.keelDepth, b.radius * 0.96);
    bergGroup.add(keel);

    const baseY = WATER_LEVEL - 0.12;
    bergGroup.position.set(b.x, baseY, b.z);
    bergGroup.rotation.y = b.rotationY;
    surfaceIceGroup.add(bergGroup);
    icebergMeshes.push({ group: bergGroup, baseY, phase: idx * 0.85 });
  });

  // Swim-Through Underwater Glacial Ice Arch at ARCTIC_ICE_ARCH_POS
  const archGroup = new THREE.Group();
  const archGeo = new THREE.TorusGeometry(9.2, 2.2, 8, 18, Math.PI);
  const archMesh = new THREE.Mesh(archGeo, glacialKeelMat);
  archMesh.position.y = 0.5;
  const archCap = new THREE.Mesh(archGeo, snowCapMat);
  archCap.scale.set(1.03, 0.82, 0.82);
  archCap.position.y = 1.35;
  archGroup.add(archMesh, archCap);
  const aFloorY = groundHeightAt(ARCTIC_ICE_ARCH_POS.x, ARCTIC_ICE_ARCH_POS.z);
  archGroup.position.set(ARCTIC_ICE_ARCH_POS.x, aFloorY - 0.4, ARCTIC_ICE_ARCH_POS.z);
  archGroup.rotation.y = ARCTIC_ICE_ARCH_POS.heading;
  underwaterArcticGroup.add(archGroup);
  disposables.push(archGeo);

  // Sunken Polar Explorer Shipwreck encrusted in glacial frost
  const polarWreck = new THREE.Group();
  const hullSteelMat = new THREE.MeshStandardMaterial({ color: 0x3b4d63, roughness: 0.72, metalness: 0.45 });
  const redStripeMat = new THREE.MeshStandardMaterial({ color: 0x991b1b, roughness: 0.65 });
  disposables.push(hullSteelMat, redStripeMat);

  const pHullGeo = new THREE.BoxGeometry(5.2, 2.8, 15.0);
  const pHull = new THREE.Mesh(pHullGeo, redStripeMat);
  pHull.position.y = 1.4;
  const bridgeGeo = new THREE.BoxGeometry(3.8, 2.6, 4.2);
  const bridge = new THREE.Mesh(bridgeGeo, hullSteelMat);
  bridge.position.set(0, 3.8, -2.5);
  const frostShard = new THREE.Mesh(spireGeo, glacialKeelMat);
  frostShard.scale.set(2.4, 4.2, 2.0);
  frostShard.position.set(1.1, 2.2, 3.4);
  frostShard.rotation.z = -0.35;
  polarWreck.add(pHull, bridge, frostShard);
  const pwFloorY = groundHeightAt(POLAR_WRECK_POS.x, POLAR_WRECK_POS.z);
  polarWreck.position.set(POLAR_WRECK_POS.x, pwFloorY - 0.4, POLAR_WRECK_POS.z);
  polarWreck.rotation.set(-0.08, POLAR_WRECK_POS.heading, 0.25);
  underwaterArcticGroup.add(polarWreck);
  disposables.push(pHullGeo, bridgeGeo);

  return { surfaceIceGroup, underwaterArcticGroup, icebergMeshes };
}

/**
 * Builds DREAMLINE's 3 Distinct Climate-Specific 3D Ocean Environments:
 *   1. Vibrant Coral Reef Sea (corals, kelp, anemones, Sunken Galleon, tropical fish, mantas, turtles, sharks)
 *   2. Mysterious Deep-Sea Trench (basalt spires, 6 Hydrothermal Black-Smoker Vents, Sunken Bathysphere,
 *      Bioluminescent Anglerfish, Giant Abyssal Squid, Deep Jellyfish, Abyssal Blue Whales)
 *   3. Harsh Arctic Ice Sea (floating sculpted Icebergs & underwater keels, Swim-Through Glacial Ice Arch,
 *      Sunken Polar Icebreaker Wreck, Orcas, Spiraled-Tusk Narwhals, Beluga Whales, Diving Penguins)
 */
export function buildUnderwaterOceanWorld3D(): UnderwaterOceanWorld3D {
  const root = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const rand = seeded(884211);

  // -------------------------------------------------------------------------
  // 1. ANIMATED SEABED SUNLIGHT CAUSTICS SHADER MESH (covers all 3 oceans!)
  // -------------------------------------------------------------------------
  const causticUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0.85 },
    uTint: { value: new THREE.Color(0x67e8f9) },
  };
  const causticW = 240;
  const causticD = 265;
  const causticGeo = new THREE.PlaneGeometry(causticW, causticD, 56, 56);
  causticGeo.rotateX(-Math.PI / 2);
  const cPos = causticGeo.attributes.position as THREE.BufferAttribute;
  const cCenterX = 220;
  const cCenterZ = 140;
  for (let i = 0; i < cPos.count; i++) {
    const wx = cPos.getX(i) + cCenterX;
    const wz = cPos.getZ(i) + cCenterZ;
    const fy = groundHeightAt(wx, wz);
    cPos.setY(i, fy < WATER_LEVEL - 0.5 ? fy + 0.16 : fy - 1.2);
  }
  causticGeo.computeVertexNormals();

  const causticMat = new THREE.ShaderMaterial({
    uniforms: causticUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uStrength;
      uniform vec3 uTint;
      varying vec3 vWorldPos;

      float causticPattern(vec2 uv, float t) {
        vec2 p = uv * 0.24;
        float c1 = sin(p.x * 3.1 + t * 1.4 + sin(p.y * 2.4 - t * 1.1));
        float c2 = cos(p.y * 3.5 - t * 1.25 + cos(p.x * 2.7 + t * 0.95));
        float c3 = sin((p.x + p.y) * 2.6 + t * 1.65);
        float web = abs(c1 + c2 + c3 * 0.65);
        return pow(clamp(1.0 - web * 0.52, 0.0, 1.0), 4.0);
      }

      void main() {
        float depth = ${WATER_LEVEL.toFixed(2)} - vWorldPos.y;
        if (depth < 0.65) discard;
        float ca = causticPattern(vWorldPos.xz, uTime) + causticPattern(vWorldPos.xz * 1.45 + 13.7, -uTime * 0.8) * 0.55;
        float depthFade = smoothstep(0.65, 2.2, depth) * (1.0 - smoothstep(14.5, 24.5, depth));
        float alpha = clamp(ca * 0.42 * depthFade * uStrength, 0.0, 0.52);
        if (alpha < 0.015) discard;
        gl_FragColor = vec4(uTint * (0.85 + ca * 0.55), alpha);
      }
    `,
  });
  const causticMesh = new THREE.Mesh(causticGeo, causticMat);
  causticMesh.position.set(cCenterX, 0, cCenterZ);
  root.add(causticMesh);
  disposables.push(causticGeo, causticMat);

  // -------------------------------------------------------------------------
  // 2. VOLUMETRIC SUNLIT UNDERWATER GOD-RAYS (climate-tinted per ocean!)
  // -------------------------------------------------------------------------
  const godRayUniforms = {
    uTime: { value: 0 },
    uStrength: { value: 0.7 },
    uColor: { value: new THREE.Color(0x73ebfa) },
  };
  const godRayMat = new THREE.ShaderMaterial({
    uniforms: godRayUniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: `
      varying vec2 vUv;
      varying float vPhase;
      void main() {
        vUv = uv;
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vPhase = wp.x * 0.17 + wp.z * 0.13;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      uniform float uTime;
      uniform float uStrength;
      uniform vec3 uColor;
      varying vec2 vUv;
      varying float vPhase;
      void main() {
        float vert = smoothstep(0.0, 0.45, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
        float edge = sin(vUv.x * 3.14159);
        float shimmer = 0.65 + 0.35 * sin(uTime * 0.95 + vPhase + vUv.x * 6.28);
        float alpha = vert * edge * shimmer * 0.14 * uStrength;
        gl_FragColor = vec4(uColor, alpha);
      }
    `,
  });
  const rayGeo = new THREE.CylinderGeometry(1.1, 3.6, 16.5, 10, 1, true);
  disposables.push(godRayMat, rayGeo);

  const godRayGroup = new THREE.Group();
  for (const z of OCEAN_REEF_ZONES) {
    const raysForZone = z.biomeId === 'deep_trench' ? 2 : 5;
    for (let k = 0; k < raysForZone; k++) {
      const ang = (k / raysForZone) * Math.PI * 2 + rand() * 0.5;
      const dist = 4 + rand() * (z.radius * 0.72);
      const rx = z.x + Math.cos(ang) * dist;
      const rz = z.z + Math.sin(ang) * dist;
      if (!isOceanAt(rx, rz)) continue;
      const fy = groundHeightAt(rx, rz);
      if (fy > WATER_LEVEL - 4.5) continue;
      const ray = new THREE.Mesh(rayGeo, godRayMat);
      ray.position.set(rx, WATER_LEVEL - 8.4, rz);
      ray.rotation.set(0.18 + (rand() - 0.5) * 0.08, rand() * Math.PI, -0.14);
      godRayGroup.add(ray);
    }
  }
  root.add(godRayGroup);

  // -------------------------------------------------------------------------
  // 3. VIBRANT CORAL REEF GARDENS, BOULDERS & GLOWING ANEMONES (Coral Reef Biome)
  // -------------------------------------------------------------------------
  const coralZones = OCEAN_REEF_ZONES.filter((z) => z.biomeId === 'coral_reef');
  const coralPalette = [
    new THREE.Color(0xf43f5e),
    new THREE.Color(0xfb923c),
    new THREE.Color(0xfacc15),
    new THREE.Color(0xc084fc),
    new THREE.Color(0x2dd4bf),
    new THREE.Color(0xf472b6),
  ];

  const coralBranchGeo = new THREE.ConeGeometry(0.62, 2.25, 6);
  coralBranchGeo.translate(0, 1.05, 0);
  const coralMat = new THREE.MeshStandardMaterial({ roughness: 0.62, metalness: 0.04 });
  const coralCount = 220;
  const coralInst = new THREE.InstancedMesh(coralBranchGeo, coralMat, coralCount);

  const boulderGeo = new THREE.DodecahedronGeometry(1.15, 1);
  boulderGeo.scale(1.25, 0.72, 1.12);
  const boulderMat = new THREE.MeshStandardMaterial({ roughness: 0.88, metalness: 0.03 });
  const boulderCount = 140;
  const boulderInst = new THREE.InstancedMesh(boulderGeo, boulderMat, boulderCount);

  const anemoneGeo = new THREE.SphereGeometry(0.45, 8, 6);
  anemoneGeo.scale(1.15, 0.62, 1.15);
  const anemoneMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    emissive: 0x22d3ee,
    emissiveIntensity: 0.72,
    roughness: 0.4,
  });
  const anemoneCount = 56;
  const anemoneInst = new THREE.InstancedMesh(anemoneGeo, anemoneMat, anemoneCount);

  const dummy = new THREE.Object3D();
  const cTmp = new THREE.Color();

  const pickZonePos = (zones: readonly (typeof OCEAN_REEF_ZONES)[number][]): { x: number; y: number; z: number } | null => {
    for (let tries = 0; tries < 10; tries++) {
      const zone = zones[Math.floor(rand() * zones.length)];
      const ang = rand() * Math.PI * 2;
      const dist = Math.sqrt(rand()) * zone.radius;
      const x = zone.x + Math.cos(ang) * dist;
      const z = zone.z + Math.sin(ang) * dist;
      if (!isOceanAt(x, z)) continue;
      const y = groundHeightAt(x, z);
      if (y < WATER_LEVEL - 2.2) return { x, y, z };
    }
    return null;
  };

  let cPlaced = 0;
  for (let i = 0; i < coralCount; i++) {
    const p = pickZonePos(coralZones);
    if (!p) continue;
    dummy.position.set(p.x, p.y - 0.1, p.z);
    dummy.rotation.set((rand() - 0.5) * 0.45, rand() * Math.PI * 2, (rand() - 0.5) * 0.45);
    const sx = 0.65 + rand() * 1.35;
    const sy = 0.55 + rand() * 1.45;
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    coralInst.setMatrixAt(cPlaced, dummy.matrix);
    coralInst.setColorAt(cPlaced, coralPalette[Math.floor(rand() * coralPalette.length)]);
    cPlaced++;
  }
  coralInst.count = cPlaced;
  coralInst.instanceMatrix.needsUpdate = true;
  if (coralInst.instanceColor) coralInst.instanceColor.needsUpdate = true;

  let bPlaced = 0;
  for (let i = 0; i < boulderCount; i++) {
    const p = pickZonePos(OCEAN_REEF_ZONES);
    if (!p) continue;
    dummy.position.set(p.x, p.y + 0.15, p.z);
    dummy.rotation.set((rand() - 0.5) * 0.3, rand() * Math.PI * 2, (rand() - 0.5) * 0.3);
    const s = 0.75 + rand() * 1.85;
    dummy.scale.set(s, s * (0.65 + rand() * 0.5), s);
    dummy.updateMatrix();
    boulderInst.setMatrixAt(bPlaced, dummy.matrix);
    cTmp.setHex(i % 3 === 0 ? 0x5c6b58 : i % 3 === 1 ? 0x475569 : 0x7c6f5b);
    boulderInst.setColorAt(bPlaced, cTmp);
    bPlaced++;
  }
  boulderInst.count = bPlaced;
  boulderInst.instanceMatrix.needsUpdate = true;
  if (boulderInst.instanceColor) boulderInst.instanceColor.needsUpdate = true;

  let aPlaced = 0;
  for (let i = 0; i < anemoneCount; i++) {
    const p = pickZonePos(coralZones);
    if (!p) continue;
    dummy.position.set(p.x, p.y + 0.18, p.z);
    dummy.rotation.set(0, rand() * Math.PI * 2, 0);
    const s = 0.7 + rand() * 0.95;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    anemoneInst.setMatrixAt(aPlaced, dummy.matrix);
    cTmp.setHex(i % 2 === 0 ? 0x38bdf8 : 0xe879f9);
    anemoneInst.setColorAt(aPlaced, cTmp);
    aPlaced++;
  }
  anemoneInst.count = aPlaced;
  anemoneInst.instanceMatrix.needsUpdate = true;
  if (anemoneInst.instanceColor) anemoneInst.instanceColor.needsUpdate = true;

  root.add(coralInst, boulderInst, anemoneInst);
  disposables.push(coralBranchGeo, coralMat, boulderGeo, boulderMat, anemoneGeo, anemoneMat);

  // -------------------------------------------------------------------------
  // 4. SWAYING UNDERWATER KELP FOREST (Coral Reef Biome)
  // -------------------------------------------------------------------------
  const kelpUniforms = { uTime: { value: 0 } };
  const kelpGeo = new THREE.PlaneGeometry(0.65, 6.2, 1, 7);
  kelpGeo.translate(0, 3.1, 0);
  const kelpMat = new THREE.ShaderMaterial({
    uniforms: kelpUniforms,
    side: THREE.DoubleSide,
    vertexShader: `
      uniform float uTime;
      varying vec2 vUv;
      varying float vShade;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 instWorld = instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
        float phase = instWorld.x * 0.25 + instWorld.z * 0.21;
        float sway = sin(uTime * 1.45 + phase + uv.y * 3.2) * 0.62 * uv.y * uv.y;
        float swayZ = cos(uTime * 1.15 + phase * 1.3 + uv.y * 2.6) * 0.38 * uv.y * uv.y;
        pos.x += sway;
        pos.z += swayZ;
        pos.x *= mix(1.0, 0.25, uv.y);
        vShade = mix(0.45, 1.05, uv.y);
        vec4 wp = modelMatrix * instanceMatrix * vec4(pos, 1.0);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying float vShade;
      void main() {
        vec3 baseCol = vec3(0.06, 0.32, 0.22);
        vec3 tipCol = vec3(0.18, 0.62, 0.36);
        vec3 col = mix(baseCol, tipCol, vUv.y) * vShade;
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });

  const kelpCount = 220;
  const kelpInst = new THREE.InstancedMesh(kelpGeo, kelpMat, kelpCount);
  let kPlaced = 0;
  for (let i = 0; i < kelpCount; i++) {
    const p = pickZonePos(coralZones);
    if (!p) continue;
    const availH = Math.max(2.2, WATER_LEVEL - p.y - 2.0);
    const heightScale = Math.min(availH / 6.2, 0.55 + rand() * 1.15);
    dummy.position.set(p.x, p.y - 0.12, p.z);
    dummy.rotation.set(0, rand() * Math.PI, 0);
    dummy.scale.set(0.8 + rand() * 0.65, heightScale, 1);
    dummy.updateMatrix();
    kelpInst.setMatrixAt(kPlaced, dummy.matrix);
    kPlaced++;
  }
  kelpInst.count = kPlaced;
  kelpInst.instanceMatrix.needsUpdate = true;
  root.add(kelpInst);
  disposables.push(kelpGeo, kelpMat);

  // -------------------------------------------------------------------------
  // 5. ALL 3 BIOME LANDMARKS (Galleon + Deep Trench Vents/Bathysphere + Arctic Icebergs/Arch/Wreck)
  // -------------------------------------------------------------------------
  const galleonWreck = buildSunkenGalleonWreck(disposables);
  root.add(galleonWreck);

  const deepTrench = buildDeepTrenchStructures(disposables);
  root.add(deepTrench.group);

  const arcticIce = buildArcticIceStructures(disposables);
  root.add(arcticIce.underwaterArcticGroup);

  // -------------------------------------------------------------------------
  // 6. LIVING ANIMATED 3D MARINE CREATURES ACROSS ALL 3 OCEANS
  // -------------------------------------------------------------------------
  const fishGeo = new THREE.ConeGeometry(0.19, 0.72, 5);
  fishGeo.rotateX(Math.PI / 2);
  fishGeo.scale(0.55, 1.15, 1.0);
  const fishMat = new THREE.MeshStandardMaterial({ roughness: 0.26, metalness: 0.25 });
  const maxFish = 64;
  const fishInst = new THREE.InstancedMesh(fishGeo, fishMat, maxFish);
  fishInst.frustumCulled = false;
  root.add(fishInst);
  disposables.push(fishGeo, fishMat);

  const mantaRigs: Array<{ id: string; group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh }> = [];
  const turtleRigs: Array<{ id: string; group: THREE.Group; leftFlipper: THREE.Mesh; rightFlipper: THREE.Mesh }> = [];
  const jellyRigs: Array<{ id: string; group: THREE.Group; bell: THREE.Mesh }> = [];
  const sharkRigs: Array<{ id: string; group: THREE.Group; tail: THREE.Group }> = [];
  const whaleRigs: Array<{ id: string; group: THREE.Group; tailGroup: THREE.Group }> = [];
  const anglerRigs: Array<{ id: string; group: THREE.Group; lureBulb: THREE.Mesh; tail: THREE.Mesh; lureMat: THREE.MeshStandardMaterial }> = [];
  const squidRigs: Array<{ id: string; group: THREE.Group; tentacles: THREE.Group }> = [];
  const orcaRigs: Array<{ id: string; group: THREE.Group; tailGroup: THREE.Group }> = [];
  const narwhalRigs: Array<{ id: string; group: THREE.Group; tailGroup: THREE.Group }> = [];
  const belugaRigs: Array<{ id: string; group: THREE.Group; tailGroup: THREE.Group }> = [];
  const penguinRigs: Array<{ id: string; group: THREE.Group; leftWing: THREE.Mesh; rightWing: THREE.Mesh }> = [];

  const creatureGroup = new THREE.Group();
  root.add(creatureGroup);

  const ensureCreatureMeshes = (actors: MarineCreatureActor[]) => {
    if (mantaRigs.length > 0 || orcaRigs.length > 0) return;
    for (const a of actors) {
      if (a.kind === 'manta_ray') {
        const rig = buildMantaRayMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        mantaRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'sea_turtle') {
        const rig = buildSeaTurtleMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        turtleRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'jellyfish') {
        const rig = buildJellyfishMesh(a.colorHex, disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        jellyRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'reef_shark') {
        const rig = buildReefSharkMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        sharkRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'whale') {
        const rig = buildWhaleMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        whaleRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'anglerfish') {
        const rig = buildAnglerfishMesh(a.accentHex, disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        anglerRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'giant_squid') {
        const rig = buildGiantSquidMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        squidRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'orca') {
        const rig = buildOrcaMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        orcaRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'narwhal') {
        const rig = buildNarwhalMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        narwhalRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'beluga') {
        const rig = buildBelugaMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        belugaRigs.push({ id: a.id, ...rig });
      } else if (a.kind === 'arctic_penguin') {
        const rig = buildArcticPenguinMesh(disposables);
        rig.group.scale.setScalar(a.scale);
        creatureGroup.add(rig.group);
        penguinRigs.push({ id: a.id, ...rig });
      }
    }
  };

  // -------------------------------------------------------------------------
  // 7. CAMERA-FOLLOWING MARINE SNOW, ICE CRYSTALS & RISING BUBBLES
  // -------------------------------------------------------------------------
  const bubbleCount = 120;
  const moteGeo = new THREE.SphereGeometry(0.065, 5, 5);
  const moteMat = new THREE.MeshBasicMaterial({
    color: 0xcffafe,
    transparent: true,
    opacity: 0.58,
    depthWrite: false,
  });
  const moteInst = new THREE.InstancedMesh(moteGeo, moteMat, bubbleCount);
  moteInst.frustumCulled = false;
  const moteSeeds = Array.from({ length: bubbleCount }, () => ({
    ox: (rand() - 0.5) * 34,
    oy: (rand() - 0.5) * 14,
    oz: (rand() - 0.5) * 34,
    speed: 0.45 + rand() * 1.15,
    scale: 0.45 + rand() * 1.35,
    phase: rand() * Math.PI * 2,
  }));
  root.add(moteInst);
  disposables.push(moteGeo, moteMat);

  const mantaById = new Map<string, (typeof mantaRigs)[number]>();
  const turtleById = new Map<string, (typeof turtleRigs)[number]>();
  const jellyById = new Map<string, (typeof jellyRigs)[number]>();
  const sharkById = new Map<string, (typeof sharkRigs)[number]>();
  const whaleById = new Map<string, (typeof whaleRigs)[number]>();
  const anglerById = new Map<string, (typeof anglerRigs)[number]>();
  const squidById = new Map<string, (typeof squidRigs)[number]>();
  const orcaById = new Map<string, (typeof orcaRigs)[number]>();
  const narwhalById = new Map<string, (typeof narwhalRigs)[number]>();
  const belugaById = new Map<string, (typeof belugaRigs)[number]>();
  const penguinById = new Map<string, (typeof penguinRigs)[number]>();
  let mapsBuilt = false;

  const update = (params: {
    elapsed: number;
    dt: number;
    atmosphere: UnderwaterAtmosphere;
    actors: MarineCreatureActor[];
    cameraX: number;
    cameraY: number;
    cameraZ: number;
  }) => {
    const { elapsed, atmosphere, actors, cameraX, cameraY, cameraZ } = params;
    ensureCreatureMeshes(actors);
    if (!mapsBuilt && (mantaRigs.length > 0 || orcaRigs.length > 0)) {
      mantaRigs.forEach((r) => mantaById.set(r.id, r));
      turtleRigs.forEach((r) => turtleById.set(r.id, r));
      jellyRigs.forEach((r) => jellyById.set(r.id, r));
      sharkRigs.forEach((r) => sharkById.set(r.id, r));
      whaleRigs.forEach((r) => whaleById.set(r.id, r));
      anglerRigs.forEach((r) => anglerById.set(r.id, r));
      squidRigs.forEach((r) => squidById.set(r.id, r));
      orcaRigs.forEach((r) => orcaById.set(r.id, r));
      narwhalRigs.forEach((r) => narwhalById.set(r.id, r));
      belugaRigs.forEach((r) => belugaById.set(r.id, r));
      penguinRigs.forEach((r) => penguinById.set(r.id, r));
      mapsBuilt = true;
    }

    kelpUniforms.uTime.value = elapsed;
    causticUniforms.uTime.value = elapsed;
    causticUniforms.uStrength.value = atmosphere.submerged ? atmosphere.causticsStrength : 0.35;
    causticUniforms.uTint.value.setHex(atmosphere.causticTintHex);
    godRayUniforms.uTime.value = elapsed;
    godRayUniforms.uStrength.value = atmosphere.submerged ? atmosphere.godRayStrength : 0;
    godRayUniforms.uColor.value.setHex(atmosphere.godRayTintHex);
    godRayGroup.visible = atmosphere.submerged && atmosphere.godRayStrength > 0.03;

    // Gentle floating buoy bob on Arctic Icebergs
    for (let i = 0; i < arcticIce.icebergMeshes.length; i++) {
      const b = arcticIce.icebergMeshes[i];
      b.group.position.y = b.baseY + Math.sin(elapsed * 0.65 + b.phase) * 0.24;
      b.group.rotation.z = Math.sin(elapsed * 0.42 + b.phase) * 0.028;
    }

    // Animate Deep-Sea Trench Hydrothermal Black-Smoker Plumes & Bathysphere Beacon
    for (let i = 0; i < deepTrench.ventPlumes.length; i++) {
      const p = deepTrench.ventPlumes[i];
      const cycle = ((elapsed * 0.85 + p.phase) % 6.0) / 6.0;
      p.mesh.position.y = p.baseY + cycle * 8.5;
      const sc = 0.65 + cycle * 2.1;
      p.mesh.scale.set(sc, sc * 1.15, sc);
    }
    deepTrench.beaconMat.emissiveIntensity = 1.6 + Math.sin(elapsed * 2.8) * 0.85;

    // Update all 12 Marine Species across Coral Reef, Deep Trench & Arctic Ice Sea
    let fishIdx = 0;
    for (let i = 0; i < actors.length; i++) {
      const a = actors[i];
      if (a.kind === 'tropical_fish' && fishIdx < maxFish) {
        const wag = Math.sin(elapsed * 9.5 + a.phase) * 0.16;
        dummy.position.set(a.x, a.y, a.z);
        dummy.rotation.set(a.pitch, a.heading + wag, 0);
        dummy.scale.setScalar(a.scale);
        dummy.updateMatrix();
        fishInst.setMatrixAt(fishIdx, dummy.matrix);
        cTmp.setHex(a.colorHex);
        fishInst.setColorAt(fishIdx, cTmp);
        fishIdx++;
      } else if (a.kind === 'manta_ray') {
        const r = mantaById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          const flap = Math.sin(elapsed * 2.4 + a.phase) * 0.34;
          r.leftWing.rotation.z = Math.PI * 0.5 + flap;
          r.rightWing.rotation.z = -Math.PI * 0.5 - flap;
        }
      } else if (a.kind === 'sea_turtle') {
        const r = turtleById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          const stroke = Math.sin(elapsed * 3.1 + a.phase) * 0.42;
          r.leftFlipper.rotation.z = stroke;
          r.rightFlipper.rotation.z = -stroke;
        }
      } else if (a.kind === 'jellyfish') {
        const r = jellyById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          const pulse = 1 + Math.sin(elapsed * 2.9 + a.phase) * 0.16;
          r.bell.scale.set(pulse, 1 / pulse, pulse);
        }
      } else if (a.kind === 'reef_shark') {
        const r = sharkById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tail.rotation.y = Math.sin(elapsed * 5.8 + a.phase) * 0.42;
        }
      } else if (a.kind === 'whale') {
        const r = whaleById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tailGroup.rotation.x = Math.sin(elapsed * 1.45 + a.phase) * 0.3;
        }
      } else if (a.kind === 'anglerfish') {
        const r = anglerById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tail.rotation.y = Math.sin(elapsed * 5.0 + a.phase) * 0.35;
          r.lureBulb.position.x = Math.sin(elapsed * 3.8 + a.phase) * 0.12;
          r.lureMat.emissiveIntensity = 1.9 + Math.sin(elapsed * 4.5 + a.phase) * 0.9;
        }
      } else if (a.kind === 'giant_squid') {
        const r = squidById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tentacles.rotation.x = Math.sin(elapsed * 2.6 + a.phase) * 0.24;
          r.tentacles.rotation.y = Math.cos(elapsed * 2.1 + a.phase) * 0.2;
        }
      } else if (a.kind === 'orca') {
        const r = orcaById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tailGroup.rotation.x = Math.sin(elapsed * 2.8 + a.phase) * 0.34;
        }
      } else if (a.kind === 'narwhal') {
        const r = narwhalById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tailGroup.rotation.x = Math.sin(elapsed * 2.6 + a.phase) * 0.32;
        }
      } else if (a.kind === 'beluga') {
        const r = belugaById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          r.tailGroup.rotation.x = Math.sin(elapsed * 2.3 + a.phase) * 0.28;
        }
      } else if (a.kind === 'arctic_penguin') {
        const r = penguinById.get(a.id);
        if (r) {
          r.group.position.set(a.x, a.y, a.z);
          r.group.rotation.set(a.pitch, a.heading, 0);
          const beat = Math.sin(elapsed * 8.5 + a.phase) * 0.65;
          r.leftWing.rotation.z = beat;
          r.rightWing.rotation.z = -beat;
        }
      }
    }
    fishInst.count = fishIdx;
    fishInst.instanceMatrix.needsUpdate = true;
    if (fishInst.instanceColor) fishInst.instanceColor.needsUpdate = true;

    // Climate-tinted underwater marine snow / deep embers / arctic ice crystals
    moteInst.visible = atmosphere.submerged;
    if (atmosphere.submerged) {
      moteMat.color.setHex(atmosphere.particleTintHex);
      for (let i = 0; i < bubbleCount; i++) {
        const s = moteSeeds[i];
        const rise = ((elapsed * s.speed + s.oy + 140) % 14) - 7;
        const wx = cameraX + s.ox + Math.sin(elapsed * 0.8 + s.phase) * 0.65;
        const wy = Math.min(WATER_LEVEL - 0.35, cameraY + rise);
        const wz = cameraZ + s.oz + Math.cos(elapsed * 0.7 + s.phase) * 0.65;
        dummy.position.set(wx, wy, wz);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(s.scale);
        dummy.updateMatrix();
        moteInst.setMatrixAt(i, dummy.matrix);
      }
      moteInst.instanceMatrix.needsUpdate = true;
    }
  };

  return {
    root,
    surfaceIceGroup: arcticIce.surfaceIceGroup,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
