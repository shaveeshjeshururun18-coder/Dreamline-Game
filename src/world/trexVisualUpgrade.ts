import * as THREE from 'three';
import {
  advanceStrideLockedPhase,
  buildOrganicLoftGeometry,
  createReptilePbrMaterialSet,
  selectCreatureLodTier,
  type CreatureLodTier,
  type ReptilePbrMaterialSet,
} from './creatureModelPipeline';

export interface TrexAnimParams {
  x: number;
  y: number;
  z: number;
  heading: number;
  dt: number;
  elapsed: number;
  moving: boolean;
  running: boolean;
  roarTimer: number;
  eating?: boolean;
  collapse?: number;
  happyBounce?: number;
  lanternStrength?: number;
  alive?: boolean;
  cameraX?: number;
  cameraY?: number;
  cameraZ?: number;
}

export interface AnatomicalTrexRig {
  root: THREE.Group;
  bodyPivot: THREE.Group;
  eyeMat: THREE.MeshStandardMaterial;
  getLodTier: () => CreatureLodTier;
  update: (params: TrexAnimParams) => void;
  dispose: () => void;
}

/**
 * Stage 1 Visual Proof — Anatomically Sculpted Tyrannosaurus rex Rig.
 *
 * Key anatomical improvements over the previous primitive sphere/cylinder build:
 * - Organic lofted horizontal-posture torso with deep ribcage, muscular pelvis, dorsal neural ridge & gastralia belly
 * - Deep boxy Tyrannosaurus skull with lacrimal brow horns, deep maxilla, nasal ridge, curved ivory teeth & articulated lower jaw
 * - Muscular S-curved neck with throat contour
 * - Compact two-fingered forelimbs (anatomically accurate 2 claws per hand)
 * - 3-joint digitigrade hind limbs (hip -> muscular thigh -> knee -> shin -> ankle -> metatarsus -> 3 clawed toes + dewclaw)
 *   calibrated so foot soles sit grounded at local y = 0
 * - Heavy 3-segment counterbalance tail with traveling sinusoidal balance wave
 * - 3-tier camera-distance LOD (high / medium / low) with hysteresis
 * - Stride-locked foot placement driven by actual world displacement (eliminates foot sliding)
 */
export function createAnatomicalTrexRig(options?: {
  scale?: number;
  dorsalHex?: number;
  flankHex?: number;
  stripeHex?: number;
  bellyHex?: number;
  castShadow?: boolean;
  seed?: number;
}): AnatomicalTrexRig {
  const scale = options?.scale ?? 1.55;
  const castShadow = options?.castShadow ?? false;

  const mats: ReptilePbrMaterialSet = createReptilePbrMaterialSet({
    dorsalHex: options?.dorsalHex ?? 0x3b472d,
    flankHex: options?.flankHex ?? 0x5c6844,
    stripeHex: options?.stripeHex ?? 0x262d1e,
    bellyHex: options?.bellyHex ?? 0x998e6e,
    eyeHex: 0xf2b733,
    seed: options?.seed ?? 1993,
  });

  const disposables: THREE.BufferGeometry[] = [];
  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposables.push(g);
    return g;
  };

  const root = new THREE.Group();
  root.name = 'Stage1_Anatomical_TRex';
  root.scale.setScalar(scale);

  const bodyPivot = new THREE.Group();
  root.add(bodyPivot);

  const highGroup = new THREE.Group();
  highGroup.name = 'TRex_LOD_High';
  const medGroup = new THREE.Group();
  medGroup.name = 'TRex_LOD_Medium';
  medGroup.visible = false;
  const lowGroup = new THREE.Group();
  lowGroup.name = 'TRex_LOD_Low';
  lowGroup.visible = false;
  bodyPivot.add(highGroup, medGroup, lowGroup);

  const configureMesh = (m: THREE.Mesh, shadow = castShadow): THREE.Mesh => {
    m.castShadow = shadow;
    m.receiveShadow = true;
    return m;
  };

  // =========================================================================
  // ANATOMICAL DIMENSIONS (in local T. rex units; scaled by `scale` -> ~4.1m hip/head height, ~11.8m length)
  // Foot sole rests cleanly at local y = 0.0!
  // =========================================================================
  const HIP_Y = 2.08;
  const HIP_Z = -0.18;

  // -------------------------------------------------------------------------
  // 1. HIGH-LOD SCULPTED TORSO (Ribcage, Pelvis, Dorsal Spine & Ventral Belly)
  // -------------------------------------------------------------------------
  const torsoRig = new THREE.Group();
  torsoRig.position.set(0, HIP_Y, HIP_Z);
  highGroup.add(torsoRig);

  const torsoGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -1.32, y: 0.06, rx: 0.36, ryTop: 0.34, ryBottom: 0.28, dorsalRidge: 0.06 }, // tail base junction
        { z: -0.78, y: 0.14, rx: 0.62, ryTop: 0.56, ryBottom: 0.46, dorsalRidge: 0.08 }, // muscular ilium / pelvis
        { z: -0.15, y: 0.16, rx: 0.72, ryTop: 0.62, ryBottom: 0.64, dorsalRidge: 0.09 }, // deep hip & abdomen
        { z: 0.55, y: 0.18, rx: 0.78, ryTop: 0.68, ryBottom: 0.74, dorsalRidge: 0.08 }, // broad barrel ribcage
        { z: 1.18, y: 0.24, rx: 0.66, ryTop: 0.58, ryBottom: 0.60, dorsalRidge: 0.06 }, // chest / pectoral girdle
        { z: 1.62, y: 0.34, rx: 0.45, ryTop: 0.42, ryBottom: 0.38, dorsalRidge: 0.04 }, // base of neck
      ],
      16
    )
  );
  torsoRig.add(configureMesh(new THREE.Mesh(torsoGeo, mats.skinMat)));

  // Ventral pale gastralia underbelly plate hugging the lower ribcage
  const bellyGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -0.72, y: -0.26, rx: 0.34, ryTop: 0.08, ryBottom: 0.16 },
        { z: 0.05, y: -0.44, rx: 0.50, ryTop: 0.10, ryBottom: 0.20 },
        { z: 0.78, y: -0.42, rx: 0.48, ryTop: 0.10, ryBottom: 0.18 },
        { z: 1.35, y: -0.14, rx: 0.30, ryTop: 0.08, ryBottom: 0.12 },
      ],
      12
    )
  );
  torsoRig.add(configureMesh(new THREE.Mesh(bellyGeo, mats.underbellyMat), false));

  // Subtle keratinized dorsal ridge tubercles along the spine (replaces spiky cones)
  const scuteGeo = trackGeo(new THREE.DodecahedronGeometry(0.08, 0));
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const sc = configureMesh(new THREE.Mesh(scuteGeo, mats.clawMat), false);
    sc.position.set(0, 0.74 + Math.sin(t * Math.PI) * 0.14, -0.95 + t * 2.2);
    sc.scale.set(0.62, 0.55 + Math.sin(t * Math.PI) * 0.35, 1.35);
    torsoRig.add(sc);
  }

  // -------------------------------------------------------------------------
  // 2. MUSCULAR S-CURVED NECK + DEEP BOXY T. REX SKULL & ARTICULATED JAW
  // -------------------------------------------------------------------------
  const neckPivot = new THREE.Group();
  neckPivot.position.set(0, 0.34, 1.48);
  torsoRig.add(neckPivot);

  const neckGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -0.1, y: -0.02, rx: 0.44, ryTop: 0.42, ryBottom: 0.36, dorsalRidge: 0.04 },
        { z: 0.26, y: 0.16, rx: 0.40, ryTop: 0.40, ryBottom: 0.34, dorsalRidge: 0.05 },
        { z: 0.62, y: 0.40, rx: 0.36, ryTop: 0.38, ryBottom: 0.30, dorsalRidge: 0.04 },
        { z: 0.94, y: 0.54, rx: 0.34, ryTop: 0.34, ryBottom: 0.28 },
      ],
      14
    )
  );
  neckPivot.add(configureMesh(new THREE.Mesh(neckGeo, mats.skinMat)));

  const headPivot = new THREE.Group();
  headPivot.position.set(0, 0.58, 0.96);
  neckPivot.add(headPivot);

  // Deep boxy Tyrannosaurus upper cranium + heavy maxilla snout
  const skullGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -0.22, y: 0.06, rx: 0.44, ryTop: 0.42, ryBottom: 0.16, dorsalRidge: 0.04 }, // massive temporal/occipital jaw-muscle vault
        { z: 0.16, y: 0.12, rx: 0.42, ryTop: 0.40, ryBottom: 0.18, dorsalRidge: 0.05 }, // orbit & lacrimal crest zone
        { z: 0.56, y: 0.09, rx: 0.33, ryTop: 0.34, ryBottom: 0.15, dorsalRidge: 0.04 }, // deep antorbital maxilla
        { z: 0.96, y: 0.05, rx: 0.27, ryTop: 0.28, ryBottom: 0.13 }, // heavy nasal bridge
        { z: 1.24, y: 0.01, rx: 0.21, ryTop: 0.21, ryBottom: 0.10 }, // blunt squared premaxilla snout tip
        { z: 1.32, y: -0.02, rx: 0.08, ryTop: 0.08, ryBottom: 0.05 }, // rounded nose cap
      ],
      14
    )
  );
  headPivot.add(configureMesh(new THREE.Mesh(skullGeo, mats.skinMat)));

  // Iconic Tyrannosaurus lacrimal brow ridges & rugose nasal bosses
  const browGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.12, 0.36));
  for (const side of [-1, 1]) {
    const brow = configureMesh(new THREE.Mesh(browGeo, mats.skinMat), false);
    brow.position.set(side * 0.33, 0.42, 0.22);
    brow.rotation.set(0.14, side * -0.18, side * -0.22);
    headPivot.add(brow);
  }

  // Flared nostrils on upper snout tip
  const nostrilGeo = trackGeo(new THREE.SphereGeometry(0.048, 8, 6));
  for (const side of [-1, 1]) {
    const nos = new THREE.Mesh(nostrilGeo, mats.eyePupilMat);
    nos.position.set(side * 0.17, 0.16, 1.08);
    nos.scale.set(0.55, 0.7, 1.35);
    headPivot.add(nos);
  }

  // Forward-angled binocular predator eyes with golden amber iris & vertical slit pupil
  const irisGeo = trackGeo(new THREE.SphereGeometry(0.088, 10, 8));
  const pupilGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.12, 0.05));
  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(irisGeo, mats.eyeIrisMat);
    eye.position.set(side * 0.36, 0.28, 0.26);
    eye.scale.set(0.62, 0.92, 0.98);
    headPivot.add(eye);

    const slit = new THREE.Mesh(pupilGeo, mats.eyePupilMat);
    slit.position.set(side * 0.405, 0.28, 0.295);
    slit.rotation.y = side * 0.32;
    headPivot.add(slit);
  }

  // Upper serrated banana-shaped ivory teeth along both maxilla edges
  const toothGeo = trackGeo(new THREE.ConeGeometry(0.032, 0.17, 6));
  for (const side of [-1, 1]) {
    for (let t = 0; t < 6; t++) {
      const tz = 0.44 + t * 0.145;
      const tx = side * (0.28 - t * 0.022);
      const lenScale = t === 1 || t === 2 ? 1.18 : 0.85 + (t % 2) * 0.15;
      const tooth = new THREE.Mesh(toothGeo, mats.toothMat);
      tooth.position.set(tx, -0.095, tz);
      tooth.scale.set(0.85, lenScale, 1.05);
      tooth.rotation.set(Math.PI + 0.1, 0, side * 0.08);
      headPivot.add(tooth);
    }
  }

  // Upper palate interior
  const palateGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.06, 0.92));
  const palate = new THREE.Mesh(palateGeo, mats.mouthMat);
  palate.position.set(0, -0.02, 0.72);
  headPivot.add(palate);

  // Articulated Lower Jaw (Mandible + lower teeth + tongue)
  const lowerJawPivot = new THREE.Group();
  lowerJawPivot.position.set(0, -0.08, 0.06);
  headPivot.add(lowerJawPivot);

  const jawGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -0.14, y: -0.04, rx: 0.36, ryTop: 0.11, ryBottom: 0.18 },
        { z: 0.34, y: -0.06, rx: 0.30, ryTop: 0.10, ryBottom: 0.16 },
        { z: 0.84, y: -0.04, rx: 0.22, ryTop: 0.09, ryBottom: 0.13 },
        { z: 1.14, y: -0.01, rx: 0.16, ryTop: 0.07, ryBottom: 0.10 },
        { z: 1.20, y: 0.0, rx: 0.06, ryTop: 0.04, ryBottom: 0.05 },
      ],
      12
    )
  );
  lowerJawPivot.add(configureMesh(new THREE.Mesh(jawGeo, mats.underbellyMat), false));

  const tongueGeo = trackGeo(new THREE.BoxGeometry(0.24, 0.06, 0.78));
  const tongue = new THREE.Mesh(tongueGeo, mats.mouthMat);
  tongue.position.set(0, 0.04, 0.56);
  lowerJawPivot.add(tongue);

  for (const side of [-1, 1]) {
    for (let t = 0; t < 5; t++) {
      const tz = 0.40 + t * 0.15;
      const tx = side * (0.22 - t * 0.02);
      const tooth = new THREE.Mesh(toothGeo, mats.toothMat);
      tooth.position.set(tx, 0.07, tz);
      tooth.scale.set(0.72, 0.72, 0.9);
      tooth.rotation.set(-0.1, 0, -side * 0.06);
      lowerJawPivot.add(tooth);
    }
  }

  // -------------------------------------------------------------------------
  // 3. COMPACT TWO-FINGERED TYRANNOSAURUS FORELIMBS
  // -------------------------------------------------------------------------
  const upperArmGeo = trackGeo(new THREE.CapsuleGeometry(0.085, 0.28, 6, 8));
  const foreArmGeo = trackGeo(new THREE.CapsuleGeometry(0.062, 0.24, 6, 8));
  const handClawGeo = trackGeo(new THREE.ConeGeometry(0.026, 0.13, 6));
  const armPivots: THREE.Group[] = [];

  for (const side of [-1, 1]) {
    const armPivot = new THREE.Group();
    armPivot.position.set(side * 0.58, -0.22, 1.16);
    torsoRig.add(armPivot);
    armPivots.push(armPivot);

    const upperArm = configureMesh(new THREE.Mesh(upperArmGeo, mats.skinMat), false);
    upperArm.position.set(side * 0.04, -0.18, 0.06);
    upperArm.rotation.set(0.32, 0, side * -0.18);
    armPivot.add(upperArm);

    const foreArm = configureMesh(new THREE.Mesh(foreArmGeo, mats.skinMat), false);
    foreArm.position.set(side * 0.06, -0.36, 0.24);
    foreArm.rotation.set(1.12, 0, side * 0.12);
    armPivot.add(foreArm);

    // Anatomically accurate TWO claws per hand
    for (const finger of [-1, 1]) {
      const claw = new THREE.Mesh(handClawGeo, mats.clawMat);
      claw.position.set(side * 0.05 + finger * 0.036, -0.42, 0.42);
      claw.rotation.set(Math.PI * 0.62, 0, finger * 0.16);
      armPivot.add(claw);
    }
  }

  // -------------------------------------------------------------------------
  // 4. ARTICULATED 3-JOINT DIGITIGRADE HIND LIMBS (GROUNDED AT LOCAL y = 0.0)
  // -------------------------------------------------------------------------
  interface HindLegRig {
    side: -1 | 1;
    hipPivot: THREE.Group;
    kneePivot: THREE.Group;
    anklePivot: THREE.Group;
    footPivot: THREE.Group;
  }

  const thighGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: 0.0, y: 0.10, rx: 0.34, ryTop: 0.38, ryBottom: 0.46 },
        { z: 0.06, y: -0.42, rx: 0.30, ryTop: 0.32, ryBottom: 0.40 },
        { z: 0.16, y: -0.92, rx: 0.21, ryTop: 0.20, ryBottom: 0.24 },
      ],
      12
    )
  );
  // Rotate thigh geometry so loft runs down Y properly -> use clean sculpted vertical capsules/loft:
  const thighCapGeo = trackGeo(new THREE.CapsuleGeometry(0.28, 0.64, 8, 12));
  const shinGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.125, 0.88, 12));
  const metaGeo = trackGeo(new THREE.CylinderGeometry(0.115, 0.105, 0.48, 10));
  const toeGeo = trackGeo(new THREE.CapsuleGeometry(0.068, 0.36, 6, 8));
  const toeClawGeo = trackGeo(new THREE.ConeGeometry(0.055, 0.24, 7));
  const heelPadGeo = trackGeo(new THREE.SphereGeometry(0.15, 10, 8));
  // Dispose unused experimental buffer
  thighGeo.dispose();

  const buildHindLeg = (side: -1 | 1): HindLegRig => {
    // Hip attaches to pelvis at y = HIP_Y (2.08), z = HIP_Z (-0.18)
    const hipPivot = new THREE.Group();
    hipPivot.position.set(side * 0.64, HIP_Y, HIP_Z - 0.04);
    highGroup.add(hipPivot);

    // Muscular femur / thigh angled forward-down to knee
    const thigh = configureMesh(new THREE.Mesh(thighCapGeo, mats.skinMat));
    thigh.scale.set(0.95, 1.08, 1.32);
    thigh.position.set(0, -0.42, 0.10);
    thigh.rotation.x = -0.26;
    hipPivot.add(thigh);

    // Knee joint at local (0, -0.88, 0.24)
    const kneePivot = new THREE.Group();
    kneePivot.position.set(0, -0.88, 0.24);
    hipPivot.add(kneePivot);

    // Tibia / shin sweeping back-down to high bird-like ankle
    const shin = configureMesh(new THREE.Mesh(shinGeo, mats.skinMat));
    shin.position.set(0, -0.38, -0.14);
    shin.rotation.x = 0.34;
    kneePivot.add(shin);

    // Ankle joint at local (0, -0.76, -0.28) -> total drop from HIP_Y = -1.64 (y = 0.44)
    const anklePivot = new THREE.Group();
    anklePivot.position.set(0, -0.76, -0.28);
    kneePivot.add(anklePivot);

    // Metatarsus sloping forward-down to foot pad at y = 0.08
    const meta = configureMesh(new THREE.Mesh(metaGeo, mats.skinMat));
    meta.position.set(0, -0.19, 0.08);
    meta.rotation.x = -0.38;
    anklePivot.add(meta);

    // Foot pivot sits at local (0, -0.36, 0.16) -> world local Y = 2.08 - 0.88 - 0.76 - 0.36 = 0.08m (sole bottom at y = 0.00!)
    const footPivot = new THREE.Group();
    footPivot.position.set(0, -0.36, 0.16);
    anklePivot.add(footPivot);

    const pad = configureMesh(new THREE.Mesh(heelPadGeo, mats.underbellyMat), false);
    pad.scale.set(1.25, 0.55, 1.35);
    pad.position.set(0, 0.0, 0.02);
    footPivot.add(pad);

    // 3 powerful forward-splayed toes with curved dark talons + small rear inner hallux (dewclaw)
    const toeSpecs = [
      { x: -0.16, z: 0.24, len: 0.88, yaw: -0.24 },
      { x: 0.0, z: 0.31, len: 1.12, yaw: 0.0 },
      { x: 0.16, z: 0.24, len: 0.88, yaw: 0.24 },
    ];
    for (const ts of toeSpecs) {
      const toe = configureMesh(new THREE.Mesh(toeGeo, mats.skinMat), false);
      toe.position.set(ts.x, -0.01, ts.z * 0.78);
      toe.rotation.set(Math.PI * 0.5, ts.yaw, 0);
      toe.scale.set(1.0, ts.len, 0.85);
      footPivot.add(toe);

      const claw = new THREE.Mesh(toeClawGeo, mats.clawMat);
      claw.position.set(ts.x * 1.18, -0.02, ts.z * 1.48);
      claw.rotation.set(Math.PI * 0.56, ts.yaw, 0);
      footPivot.add(claw);
    }

    // Small raised inner dewclaw (hallux)
    const dewclaw = new THREE.Mesh(toeClawGeo, mats.clawMat);
    dewclaw.scale.setScalar(0.55);
    dewclaw.position.set(-side * 0.12, 0.10, -0.14);
    dewclaw.rotation.set(-Math.PI * 0.68, 0, 0);
    footPivot.add(dewclaw);

    return { side, hipPivot, kneePivot, anklePivot, footPivot };
  };

  const leftLeg = buildHindLeg(-1);
  const rightLeg = buildHindLeg(1);

  // -------------------------------------------------------------------------
  // 5. HEAVY 3-SEGMENT COUNTERBALANCE TAIL
  // -------------------------------------------------------------------------
  const tailBasePivot = new THREE.Group();
  tailBasePivot.position.set(0, 0.06, -1.24);
  torsoRig.add(tailBasePivot);

  const tailBaseGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: 0.08, y: 0.0, rx: 0.42, ryTop: 0.40, ryBottom: 0.34, dorsalRidge: 0.06 },
        { z: -0.68, y: 0.02, rx: 0.32, ryTop: 0.30, ryBottom: 0.25, dorsalRidge: 0.05 },
        { z: -1.42, y: 0.04, rx: 0.23, ryTop: 0.22, ryBottom: 0.18, dorsalRidge: 0.04 },
      ],
      12
    )
  );
  tailBasePivot.add(configureMesh(new THREE.Mesh(tailBaseGeo, mats.skinMat)));

  const tailMidPivot = new THREE.Group();
  tailMidPivot.position.set(0, 0.04, -1.36);
  tailBasePivot.add(tailMidPivot);

  const tailMidGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: 0.06, y: 0.0, rx: 0.23, ryTop: 0.22, ryBottom: 0.18, dorsalRidge: 0.04 },
        { z: -0.78, y: 0.02, rx: 0.16, ryTop: 0.16, ryBottom: 0.13 },
        { z: -1.52, y: 0.04, rx: 0.11, ryTop: 0.11, ryBottom: 0.09 },
      ],
      10
    )
  );
  tailMidPivot.add(configureMesh(new THREE.Mesh(tailMidGeo, mats.skinMat)));

  const tailTipPivot = new THREE.Group();
  tailTipPivot.position.set(0, 0.04, -1.46);
  tailMidPivot.add(tailTipPivot);

  const tailTipGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: 0.04, y: 0.0, rx: 0.11, ryTop: 0.11, ryBottom: 0.09 },
        { z: -0.65, y: 0.02, rx: 0.065, ryTop: 0.065, ryBottom: 0.055 },
        { z: -1.35, y: 0.05, rx: 0.02, ryTop: 0.02, ryBottom: 0.02 },
      ],
      8
    )
  );
  tailTipPivot.add(configureMesh(new THREE.Mesh(tailTipGeo, mats.skinMat), false));

  // -------------------------------------------------------------------------
  // 6. MEDIUM-LOD (68–165m) & LOW-LOD (>165m) SILHOUETTE PROXIES
  // -------------------------------------------------------------------------
  const medTorso = configureMesh(new THREE.Mesh(torsoGeo, mats.skinMat), false);
  medTorso.position.set(0, HIP_Y, HIP_Z);
  medGroup.add(medTorso);

  const medHeadPivot = new THREE.Group();
  medHeadPivot.position.set(0, HIP_Y + 0.88, HIP_Z + 2.38);
  medHeadPivot.add(configureMesh(new THREE.Mesh(skullGeo, mats.skinMat), false));
  const medJaw = configureMesh(new THREE.Mesh(jawGeo, mats.underbellyMat), false);
  medJaw.position.set(0, -0.08, 0.06);
  medHeadPivot.add(medJaw);
  medGroup.add(medHeadPivot);

  const medNeck = configureMesh(new THREE.Mesh(neckGeo, mats.skinMat), false);
  medNeck.position.set(0, HIP_Y + 0.34, HIP_Z + 1.48);
  medGroup.add(medNeck);

  const medTailGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: 0.0, y: 0.0, rx: 0.40, ryTop: 0.38, ryBottom: 0.32 },
        { z: -2.0, y: 0.05, rx: 0.18, ryTop: 0.18, ryBottom: 0.14 },
        { z: -4.1, y: 0.12, rx: 0.02, ryTop: 0.02, ryBottom: 0.02 },
      ],
      8
    )
  );
  const medTail = configureMesh(new THREE.Mesh(medTailGeo, mats.skinMat), false);
  medTail.position.set(0, HIP_Y + 0.06, HIP_Z - 1.24);
  medGroup.add(medTail);

  const medLegGeo = trackGeo(new THREE.CylinderGeometry(0.24, 0.12, 2.02, 8));
  const medLegs: THREE.Mesh[] = [];
  for (const side of [-1, 1]) {
    const ml = configureMesh(new THREE.Mesh(medLegGeo, mats.skinMat), false);
    ml.position.set(side * 0.62, 1.04, HIP_Z);
    medGroup.add(ml);
    medLegs.push(ml);
  }

  // Low-LOD single-silhouette proxy (3 meshes total, zero per-joint matrix overhead)
  const lowBodyGeo = trackGeo(
    buildOrganicLoftGeometry(
      [
        { z: -4.6, y: 2.22, rx: 0.03, ryTop: 0.03, ryBottom: 0.03 },
        { z: -1.4, y: 2.18, rx: 0.42, ryTop: 0.40, ryBottom: 0.32 },
        { z: 0.4, y: 2.28, rx: 0.76, ryTop: 0.68, ryBottom: 0.72 },
        { z: 2.0, y: 2.75, rx: 0.38, ryTop: 0.38, ryBottom: 0.30 },
        { z: 3.3, y: 3.04, rx: 0.34, ryTop: 0.34, ryBottom: 0.24 },
        { z: 4.1, y: 2.94, rx: 0.14, ryTop: 0.14, ryBottom: 0.12 },
      ],
      8
    )
  );
  lowGroup.add(new THREE.Mesh(lowBodyGeo, mats.skinMat));
  for (const side of [-1, 1]) {
    const ll = new THREE.Mesh(medLegGeo, mats.skinMat);
    ll.position.set(side * 0.60, 1.04, HIP_Z);
    lowGroup.add(ll);
  }

  // =========================================================================
  // STATEFUL BLENDED ANIMATION & STRIDE-LOCKED ZERO-SLIDE SOLVER
  // =========================================================================
  let prevX: number | null = null;
  let prevZ: number | null = null;
  let stridePhase = 0;
  let moveBlend = 0;
  let runBlend = 0;
  let roarBlend = 0;
  let eatBlend = 0;
  let lodTier: CreatureLodTier = 'high';
  let frameCounter = 0;

  // Approximate stride distance for one full left+right gait cycle at `scale`
  const strideLengthM = 4.4 * scale;

  const update = (params: TrexAnimParams) => {
    const safeDt = Math.min(0.1, Math.max(0.001, params.dt || 0.016));
    frameCounter++;

    // 1. Update camera-distance LOD with hysteresis
    if (params.cameraX !== undefined && params.cameraZ !== undefined) {
      const dx = params.x - params.cameraX;
      const dy = params.y - (params.cameraY ?? params.y);
      const dz = params.z - params.cameraZ;
      const dist = Math.sqrt(dx * dx + dy * dy + dz * dz);
      const nextLod = selectCreatureLodTier(dist, lodTier);
      if (nextLod !== lodTier) {
        lodTier = nextLod;
        highGroup.visible = lodTier === 'high';
        medGroup.visible = lodTier === 'medium';
        lowGroup.visible = lodTier === 'low';
      }
    }

    // 2. Stride-locked phase advancement from real horizontal displacement (eliminates foot sliding!)
    if (prevX !== null && prevZ !== null) {
      const step = advanceStrideLockedPhase(
        prevX,
        prevZ,
        params.x,
        params.z,
        stridePhase,
        strideLengthM
      );
      stridePhase = step.phase;
    }
    prevX = params.x;
    prevZ = params.z;

    // 3. Root world placement (grounded cleanly at params.y)
    const bounceY = params.happyBounce
      ? Math.max(0, Math.sin(params.happyBounce * Math.PI * 3) * params.happyBounce * 0.85)
      : 0;
    root.position.set(params.x, params.y + bounceY, params.z);
    root.rotation.y = params.heading;

    const collapse = Math.max(0, Math.min(1, params.collapse ?? 0));
    const alive = params.alive ?? true;

    // Low-LOD distant creatures update at 1/3 cadence for strong FPS scaling
    if (lodTier === 'low') {
      if (frameCounter % 3 === 0) {
        bodyPivot.rotation.z = collapse * (Math.PI * 0.46);
        bodyPivot.position.y = -collapse * 1.15;
      }
      return;
    }

    // 4. Smoothly damp animation state weights (zero flicker or abrupt snapping)
    const damp = 1 - Math.exp(-7.5 * safeDt);
    const targetMove = params.moving && collapse < 0.1 ? 1 : 0;
    const targetRun = params.moving && params.running && collapse < 0.1 ? 1 : 0;
    const targetRoar = params.roarTimer > 0 && collapse < 0.1 ? 1 : 0;
    const targetEat = params.eating && collapse < 0.1 ? 1 : 0;

    moveBlend += (targetMove - moveBlend) * damp;
    runBlend += (targetRun - runBlend) * damp;
    roarBlend += (targetRoar - roarBlend) * damp;
    eatBlend += (targetEat - eatBlend) * damp;

    const t = params.elapsed;
    const activeFactor = 1 - collapse;

    // 5. Medium-LOD simplified animation
    if (lodTier === 'medium') {
      const swing = Math.sin(stridePhase) * (0.42 + runBlend * 0.24) * moveBlend * activeFactor;
      medLegs[0].rotation.x = swing;
      medLegs[1].rotation.x = -swing;
      medTail.rotation.y = Math.sin(stridePhase * 0.5 + t * 1.2) * 0.22 * activeFactor;
      medHeadPivot.rotation.x = -roarBlend * 0.24 + eatBlend * 0.38;
      bodyPivot.rotation.z = collapse * (Math.PI * 0.46);
      bodyPivot.position.y =
        -collapse * 1.15 + Math.abs(Math.sin(stridePhase)) * (0.08 + runBlend * 0.08) * moveBlend * activeFactor;
      return;
    }

    // 6. HIGH-LOD FULL ANATOMICAL MULTI-JOINT KINEMATICS
    // Subtle breathing ribcage expansion during idle + forward horizontal predator stance when running
    const breath = Math.sin(t * 1.85) * 0.018 * (1 - runBlend * 0.5);
    torsoRig.scale.set(1 + breath, 1 + breath * 1.2, 1);

    const strideBob = Math.abs(Math.sin(stridePhase)) * (0.09 + runBlend * 0.11) * moveBlend;
    const hipSwayRoll = Math.cos(stridePhase) * (0.045 + runBlend * 0.025) * moveBlend;
    const hipSwayYaw = Math.sin(stridePhase) * (0.055 + runBlend * 0.03) * moveBlend;

    bodyPivot.position.y = -collapse * 1.15 + strideBob * activeFactor;
    bodyPivot.rotation.z = collapse * (Math.PI * 0.46) + hipSwayRoll * activeFactor;

    // Horizontal forward lean increases smoothly from idle -> walk -> run; dips when eating; arches when roaring
    torsoRig.rotation.x =
      (0.04 + runBlend * 0.16 - roarBlend * 0.18 + eatBlend * 0.34 + Math.sin(stridePhase * 2) * 0.028 * moveBlend) *
      activeFactor;
    torsoRig.rotation.y = hipSwayYaw * activeFactor;

    // 3-joint digitigrade legs: grounded stance phase vs lifted swing phase
    const animateLeg = (leg: HindLegRig, phaseOffset: number) => {
      const ph = stridePhase + phaseOffset;
      const s = Math.sin(ph); // +1 = forward swing, -1 = backward push-off
      const lift = Math.max(0, Math.cos(ph)); // peaks mid-swing to clear ground cleanly
      const hipAmp = (0.44 + runBlend * 0.26) * moveBlend * activeFactor;

      leg.hipPivot.rotation.x = -s * hipAmp;
      // Knee flexes naturally during swing lift, extends cleanly during stance push-off
      leg.kneePivot.rotation.x = (lift * (0.46 + runBlend * 0.28) - Math.max(0, -s) * 0.14) * moveBlend * activeFactor;
      // Ankle counter-rotates to keep toes parallel to terrain during stance and tucked during swing
      leg.anklePivot.rotation.x = (-lift * (0.36 + runBlend * 0.20) + s * 0.18) * moveBlend * activeFactor;
      // Foot levels out cleanly on ground contact
      leg.footPivot.rotation.x = (s * 0.24 - lift * 0.16) * moveBlend * activeFactor;
    };

    animateLeg(leftLeg, 0);
    animateLeg(rightLeg, Math.PI);

    // Compact two-fingered forelimbs sway subtly with ribcage inertia
    for (let i = 0; i < armPivots.length; i++) {
      const sign = i === 0 ? 1 : -1;
      armPivots[i].rotation.x =
        (0.08 + Math.sin(stridePhase + (i === 0 ? 0 : Math.PI)) * 0.16 * moveBlend + roarBlend * 0.22) *
        activeFactor;
      armPivots[i].rotation.z = sign * (0.06 + roarBlend * 0.14) * activeFactor;
    }

    // S-curved neck & deep boxy skull: idle scanning, stride counterbalance, roaring arch, eating dip
    const idleLookYaw = Math.sin(t * 0.65) * 0.24 * (1 - runBlend * 0.7) * (1 - eatBlend);
    const idleLookPitch = Math.sin(t * 1.15) * 0.05;
    neckPivot.rotation.y = (idleLookYaw * 0.55 - hipSwayYaw * 0.6) * activeFactor;
    neckPivot.rotation.x =
      (idleLookPitch - roarBlend * 0.34 + eatBlend * 0.42 - runBlend * 0.10) * activeFactor;

    headPivot.rotation.y = idleLookYaw * 0.45 * activeFactor;
    headPivot.rotation.x =
      (-idleLookPitch * 0.5 - roarBlend * 0.18 + eatBlend * 0.24 + Math.sin(stridePhase * 2) * 0.03 * moveBlend) *
      activeFactor;

    // Articulated lower jaw: subtle breathing pant, wide roaring gape, rhythmic eating chomp
    const idleJaw = 0.06 + Math.sin(t * 2.1) * 0.03;
    const roarJaw = 0.52 + Math.sin(t * 17.5) * 0.10;
    const eatJaw = 0.22 + Math.abs(Math.sin(t * 6.5)) * 0.26;
    const jawAngle =
      idleJaw * (1 - Math.max(roarBlend, eatBlend)) +
      roarJaw * roarBlend +
      eatJaw * eatBlend * (1 - roarBlend);
    lowerJawPivot.rotation.x = Math.max(0.02, jawAngle) * activeFactor;

    // 3-segment counterbalance tail with traveling sinusoidal wave
    const tailWaveBase = Math.sin(stridePhase + 0.3) * 0.20 * moveBlend + Math.sin(t * 1.45) * 0.10 * (1 - moveBlend);
    const tailWaveMid = Math.sin(stridePhase - 0.55) * 0.28 * moveBlend + Math.sin(t * 1.45 - 0.7) * 0.14 * (1 - moveBlend);
    const tailWaveTip = Math.sin(stridePhase - 1.35) * 0.36 * moveBlend + Math.sin(t * 1.45 - 1.4) * 0.18 * (1 - moveBlend);

    tailBasePivot.rotation.y = tailWaveBase * activeFactor;
    tailBasePivot.rotation.x = (0.04 - runBlend * 0.08) * activeFactor;
    tailMidPivot.rotation.y = tailWaveMid * activeFactor;
    tailTipPivot.rotation.y = tailWaveTip * activeFactor;

    // Eye iris subtle nocturnal glint
    const lantern = params.lanternStrength ?? 0;
    mats.eyeIrisMat.emissiveIntensity = alive ? 0.28 + lantern * 0.55 + roarBlend * 0.45 : 0.05;
  };

  const dispose = () => {
    for (const g of disposables) g.dispose();
    mats.dispose();
  };

  return {
    root,
    bodyPivot,
    eyeMat: mats.eyeIrisMat,
    getLodTier: () => lodTier,
    update,
    dispose,
  };
}
