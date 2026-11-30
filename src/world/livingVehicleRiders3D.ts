import * as THREE from 'three';
import {
  LIVING_TRAFFIC_FLEET,
  type AutoVehicleRiderPlan,
  type LivingTrafficRuntime,
  type LivingTrafficSpec,
  type RiderPosture,
} from '../game/livingVehicleRiders';

export interface AnimatedRiderHandle {
  readonly group: THREE.Group;
  readonly posture: RiderPosture;
  update: (elapsed: number, speedFactor: number, pedalPhase?: number) => void;
}

export interface AttachedVehicleRidersHandle {
  readonly group: THREE.Group;
  readonly riderCount: number;
  update: (elapsed: number, speedFactor?: number, pedalPhase?: number) => void;
  dispose: () => void;
}

export interface LivingTrafficWorldHandle {
  readonly group: THREE.Group;
  update: (states: readonly LivingTrafficRuntime[], elapsed: number, inUndergroundRoad: boolean) => void;
  dispose: () => void;
}

const SKIN_TONES = [0xf2c29b, 0xe4aa82, 0xc88a5e, 0x9c6644, 0xf6d0b1, 0xd4966a] as const;
const OUTFIT_COLORS = [
  0xe11d48,
  0x0284c7,
  0x10b981,
  0xf59e0b,
  0x8b5cf6,
  0xec4899,
  0x14b8a6,
  0xf97316,
  0x2563eb,
  0x84cc16,
  0xef4444,
  0x06b6d4,
] as const;
const PANTS_COLORS = [0x1e293b, 0x334155, 0x1e3a5f, 0x3f3f46, 0x451a03, 0x1f2937] as const;
const HAIR_COLORS = [0x1c1917, 0x451a03, 0x713f12, 0x292524, 0x92400e, 0x0f172a] as const;
const HELMET_COLORS = [0xef4444, 0x0ea5e9, 0xfacc15, 0x10b981, 0xf8fafc, 0xf97316, 0x8b5cf6] as const;

// Shared lightweight unit geometries reused across all rider figures to keep draw calls & memory low
const SHARED_RIDER_GEOS = {
  torso: new THREE.BoxGeometry(0.36, 0.48, 0.22),
  hips: new THREE.BoxGeometry(0.34, 0.16, 0.22),
  head: new THREE.SphereGeometry(0.145, 10, 8),
  hairCap: new THREE.SphereGeometry(0.154, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.56),
  helmetDome: new THREE.SphereGeometry(0.172, 12, 8),
  helmetVisor: new THREE.BoxGeometry(0.24, 0.085, 0.12),
  arm: new THREE.CapsuleGeometry(0.052, 0.28, 4, 6),
  leg: new THREE.CapsuleGeometry(0.062, 0.34, 4, 6),
  shoe: new THREE.BoxGeometry(0.11, 0.08, 0.22),
  oarShaft: new THREE.CylinderGeometry(0.022, 0.022, 1.35, 6),
  oarBlade: new THREE.BoxGeometry(0.13, 0.34, 0.024),
};

function seededPick<T>(arr: readonly T[], seed: number): T {
  const idx = Math.abs(Math.floor(seed)) % arr.length;
  return arr[idx];
}

/**
 * Builds a colorful, articulated 3D person figure configured to ride any vehicle
 * (driver steering, cyclist pedaling, motorbiker leaning, boater paddling, or cheering passenger).
 */
export function buildVehicleRiderFigure(
  seed: number,
  posture: RiderPosture,
  hasHelmet = false,
  scale = 1,
  helmetHexOverride?: number
): AnimatedRiderHandle {
  const root = new THREE.Group();
  root.scale.setScalar(scale);

  const skinMat = new THREE.MeshStandardMaterial({
    color: seededPick(SKIN_TONES, seed * 7 + 3),
    roughness: 0.72,
    metalness: 0.02,
  });
  const shirtMat = new THREE.MeshStandardMaterial({
    color: seededPick(OUTFIT_COLORS, seed * 13 + 5),
    roughness: 0.65,
    metalness: 0.06,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: seededPick(PANTS_COLORS, seed * 5 + 1),
    roughness: 0.82,
    metalness: 0.04,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.6,
    metalness: 0.05,
  });

  const isStanding = posture === 'standing_wave';

  // Hips / pelvis pivot at y = 0 when seated, or y = 0.72 when standing
  const bodyPivot = new THREE.Group();
  bodyPivot.position.y = isStanding ? 0.72 : 0.08;
  root.add(bodyPivot);

  const hips = new THREE.Mesh(SHARED_RIDER_GEOS.hips, pantsMat);
  bodyPivot.add(hips);

  const upperBody = new THREE.Group();
  upperBody.position.y = 0.08;
  bodyPivot.add(upperBody);

  const torso = new THREE.Mesh(SHARED_RIDER_GEOS.torso, shirtMat);
  torso.position.y = 0.24;
  upperBody.add(torso);

  // Head + Hair or Helmet
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.61;
  upperBody.add(headGroup);

  const head = new THREE.Mesh(SHARED_RIDER_GEOS.head, skinMat);
  headGroup.add(head);

  if (hasHelmet) {
    const helmetMat = new THREE.MeshStandardMaterial({
      color: helmetHexOverride ?? seededPick(HELMET_COLORS, seed * 11 + 2),
      roughness: 0.22,
      metalness: 0.35,
    });
    const visorMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      roughness: 0.1,
      metalness: 0.85,
    });
    const dome = new THREE.Mesh(SHARED_RIDER_GEOS.helmetDome, helmetMat);
    dome.position.y = 0.02;
    headGroup.add(dome);
    const visor = new THREE.Mesh(SHARED_RIDER_GEOS.helmetVisor, visorMat);
    visor.position.set(0, 0.01, 0.12);
    headGroup.add(visor);
  } else {
    const hairMat = new THREE.MeshStandardMaterial({
      color: seededPick(HAIR_COLORS, seed * 3 + 9),
      roughness: 0.85,
    });
    const hair = new THREE.Mesh(SHARED_RIDER_GEOS.hairCap, hairMat);
    hair.position.set(0, 0.02, -0.015);
    headGroup.add(hair);
  }

  // Left & Right Arms
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.23, 0.44, 0);
  const leftArmMesh = new THREE.Mesh(SHARED_RIDER_GEOS.arm, shirtMat);
  leftArmMesh.position.y = -0.17;
  leftArm.add(leftArmMesh);
  upperBody.add(leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.23, 0.44, 0);
  const rightArmMesh = new THREE.Mesh(SHARED_RIDER_GEOS.arm, shirtMat);
  rightArmMesh.position.y = -0.17;
  rightArm.add(rightArmMesh);
  upperBody.add(rightArm);

  // Optional paddle for boating posture
  let paddlePivot: THREE.Group | null = null;
  if (posture === 'boating') {
    paddlePivot = new THREE.Group();
    paddlePivot.position.set(0.24, 0.24, 0.18);
    const woodMat = new THREE.MeshStandardMaterial({ color: 0xb45309, roughness: 0.72 });
    const shaft = new THREE.Mesh(SHARED_RIDER_GEOS.oarShaft, woodMat);
    shaft.rotation.z = 0.28;
    const blade = new THREE.Mesh(SHARED_RIDER_GEOS.oarBlade, woodMat);
    blade.position.set(0.18, -0.68, 0);
    blade.rotation.z = 0.28;
    paddlePivot.add(shaft, blade);
    upperBody.add(paddlePivot);
  }

  // Left & Right Legs
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.11, -0.04, 0);
  const leftLegMesh = new THREE.Mesh(SHARED_RIDER_GEOS.leg, pantsMat);
  leftLegMesh.position.y = -0.22;
  const leftShoe = new THREE.Mesh(SHARED_RIDER_GEOS.shoe, shoeMat);
  leftShoe.position.set(0, -0.44, 0.05);
  leftLeg.add(leftLegMesh, leftShoe);
  bodyPivot.add(leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.11, -0.04, 0);
  const rightLegMesh = new THREE.Mesh(SHARED_RIDER_GEOS.leg, pantsMat);
  rightLegMesh.position.y = -0.22;
  const rightShoe = new THREE.Mesh(SHARED_RIDER_GEOS.shoe, shoeMat);
  rightShoe.position.set(0, -0.44, 0.05);
  rightLeg.add(rightLegMesh, rightShoe);
  bodyPivot.add(rightLeg);

  // Base static posture setup
  if (posture === 'driving') {
    upperBody.rotation.x = 0.08;
    leftArm.rotation.set(-1.12, 0.14, -0.1);
    rightArm.rotation.set(-1.12, -0.14, 0.1);
    leftLeg.rotation.x = -1.25;
    rightLeg.rotation.x = -1.25;
  } else if (posture === 'cycling') {
    upperBody.rotation.x = 0.34;
    leftArm.rotation.set(-1.25, 0.08, -0.12);
    rightArm.rotation.set(-1.25, -0.08, 0.12);
    leftLeg.rotation.x = -0.7;
    rightLeg.rotation.x = -0.2;
  } else if (posture === 'moto') {
    upperBody.rotation.x = 0.26;
    leftArm.rotation.set(-1.18, 0.1, -0.16);
    rightArm.rotation.set(-1.18, -0.1, 0.16);
    leftLeg.rotation.set(-0.62, 0, -0.22);
    rightLeg.rotation.set(-0.62, 0, 0.22);
  } else if (posture === 'boating') {
    upperBody.rotation.x = 0.12;
    leftArm.rotation.set(-0.82, 0.25, -0.15);
    rightArm.rotation.set(-0.92, -0.22, 0.15);
    leftLeg.rotation.x = -1.15;
    rightLeg.rotation.x = -1.15;
  } else if (posture === 'standing_wave') {
    upperBody.rotation.x = 0.02;
    leftArm.rotation.set(-0.18, 0, -0.16);
    rightArm.rotation.set(-2.55, 0, 0.32);
    leftLeg.rotation.x = 0;
    rightLeg.rotation.x = 0;
  } else {
    // Seated passenger looking around & occasionally waving
    upperBody.rotation.x = 0.02;
    leftArm.rotation.set(-0.48, 0.1, -0.14);
    rightArm.rotation.set(-0.48, -0.1, 0.14);
    leftLeg.rotation.x = -1.28;
    rightLeg.rotation.x = -1.28;
  }

  const phaseOffset = (seed % 37) * 0.43;

  return {
    group: root,
    posture,
    update(elapsed: number, speedFactor: number, pedalPhase = elapsed * 6.5) {
      const t = elapsed + phaseOffset;
      const moveScale = Math.max(0.15, Math.min(2.2, speedFactor));

      if (posture === 'cycling') {
        const p = pedalPhase + phaseOffset;
        leftLeg.rotation.x = -0.68 + Math.sin(p) * 0.56;
        rightLeg.rotation.x = -0.68 - Math.sin(p) * 0.56;
        upperBody.rotation.z = Math.sin(p) * 0.05;
        headGroup.rotation.y = Math.sin(t * 0.9) * 0.22;
      } else if (posture === 'driving' || posture === 'moto') {
        const steer = Math.sin(t * 1.45) * 0.14 * moveScale;
        leftArm.rotation.x = -1.14 + steer;
        rightArm.rotation.x = -1.14 - steer;
        upperBody.rotation.z = Math.sin(t * 1.2) * 0.04;
        headGroup.rotation.y = Math.sin(t * 0.85) * 0.18;
      } else if (posture === 'boating') {
        const stroke = Math.sin(t * 2.8) * 0.48;
        upperBody.rotation.x = 0.14 + stroke * 0.25;
        rightArm.rotation.x = -0.92 + stroke * 0.65;
        leftArm.rotation.x = -0.82 + stroke * 0.45;
        if (paddlePivot) {
          paddlePivot.rotation.x = stroke * 0.85;
        }
        headGroup.rotation.y = Math.sin(t * 0.75) * 0.24;
      } else if (posture === 'standing_wave') {
        rightArm.rotation.z = 0.34 + Math.sin(t * 5.2) * 0.38;
        upperBody.rotation.y = Math.sin(t * 1.1) * 0.16;
        headGroup.rotation.y = Math.sin(t * 1.3) * 0.24;
      } else {
        // Seated lively passenger: looks out window & periodically waves
        headGroup.rotation.y = Math.sin(t * 1.15) * 0.38;
        upperBody.rotation.x = 0.03 + Math.sin(t * 2.6) * 0.035;
        const waveCycle = Math.sin(t * 0.65);
        if (waveCycle > 0.35) {
          rightArm.rotation.x = -2.2;
          rightArm.rotation.z = 0.28 + Math.sin(t * 6.5) * 0.32;
        } else {
          rightArm.rotation.x = -0.48;
          rightArm.rotation.z = 0.14;
        }
      }
    },
  };
}

/**
 * Automatically populates ANY vehicle's 3D group (existing or newly added via Creator Studio / .GLB)
 * with animated seated drivers & passengers according to its AutoVehicleRiderPlan.
 */
export function attachAutoRidersToVehicleGroup(
  targetGroup: THREE.Group,
  plan: AutoVehicleRiderPlan,
  scale = 1
): AttachedVehicleRidersHandle {
  const ridersRoot = new THREE.Group();
  ridersRoot.name = 'AutoVehicleRiders';

  const handles: AnimatedRiderHandle[] = [];
  for (const seat of plan.seats) {
    const rider = buildVehicleRiderFigure(seat.seed, seat.posture, seat.hasHelmet, scale);
    rider.group.position.set(seat.localX, seat.localY, seat.localZ);
    rider.group.rotation.y = seat.facingYaw;
    ridersRoot.add(rider.group);
    handles.push(rider);
  }

  targetGroup.add(ridersRoot);

  return {
    group: ridersRoot,
    riderCount: handles.length,
    update(elapsed: number, speedFactor = 1, pedalPhase?: number) {
      for (let i = 0; i < handles.length; i++) {
        handles[i].update(elapsed, speedFactor, pedalPhase);
      }
    },
    dispose() {
      targetGroup.remove(ridersRoot);
      ridersRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = (obj as THREE.Mesh).material;
          if (Array.isArray(m)) m.forEach((mat) => mat.dispose());
          else if (m) m.dispose();
        }
      });
    },
  };
}

// ============================================================================
// 3D ROVING NPC-RIDDEN VEHICLES FLEET (16 LIVELY VEHICLES ACROSS THE UNIVERSE)
// ============================================================================

interface TrafficVehicleRig {
  readonly spec: LivingTrafficSpec;
  readonly root: THREE.Group;
  readonly wheels: THREE.Object3D[];
  readonly riders: AnimatedRiderHandle[];
}

function createWheelMesh(radius: number, width: number, tireMat: THREE.Material, hubMat: THREE.Material): THREE.Group {
  const wheel = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, width, 14), tireMat);
  tire.rotation.z = Math.PI * 0.5;
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.56, radius * 0.56, width + 0.02, 10), hubMat);
  hub.rotation.z = Math.PI * 0.5;
  const spoke = new THREE.Mesh(new THREE.BoxGeometry(width + 0.03, radius * 1.4, 0.04), hubMat);
  wheel.add(tire, hub, spoke);
  return wheel;
}

function buildTrafficVehicleRig(
  spec: LivingTrafficSpec,
  sharedMats: {
    tire: THREE.MeshStandardMaterial;
    hub: THREE.MeshStandardMaterial;
    glass: THREE.MeshStandardMaterial;
    chrome: THREE.MeshStandardMaterial;
    headlight: THREE.MeshStandardMaterial;
    taillight: THREE.MeshStandardMaterial;
    darkTrim: THREE.MeshStandardMaterial;
  },
  castShadow: boolean
): TrafficVehicleRig {
  const root = new THREE.Group();
  root.name = `LivingTraffic_${spec.id}`;
  const wheels: THREE.Object3D[] = [];
  const riders: AnimatedRiderHandle[] = [];

  const bodyMat = new THREE.MeshStandardMaterial({
    color: spec.bodyHex,
    roughness: 0.34,
    metalness: 0.38,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: spec.accentHex,
    roughness: 0.42,
    metalness: 0.25,
  });

  if (spec.kind === 'bicycle') {
    // Tubular bicycle frame + twin spoked wheels + handlebars + pedaling cyclist
    const rearW = createWheelMesh(0.36, 0.06, sharedMats.tire, sharedMats.hub);
    rearW.position.set(0, 0.36, -0.62);
    const frontW = createWheelMesh(0.36, 0.06, sharedMats.tire, sharedMats.hub);
    frontW.position.set(0, 0.36, 0.62);
    wheels.push(rearW, frontW);
    root.add(rearW, frontW);

    const frameBar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.08, 8), bodyMat);
    frameBar1.rotation.x = Math.PI * 0.5;
    frameBar1.position.set(0, 0.68, 0.02);
    const seatTube = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.62, 8), bodyMat);
    seatTube.position.set(0, 0.62, -0.22);
    seatTube.rotation.x = -0.22;
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.72, 8), bodyMat);
    fork.position.set(0, 0.64, 0.52);
    fork.rotation.x = 0.22;
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.54, 8), sharedMats.chrome);
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 0.98, 0.46);
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.26), sharedMats.darkTrim);
    saddle.position.set(0, 0.92, -0.28);
    const basket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.22), accentMat);
    basket.position.set(0, 0.86, 0.62);
    root.add(frameBar1, seatTube, fork, handlebar, saddle, basket);

    const cyclist = buildVehicleRiderFigure(spec.riderSeeds[0] ?? 101, 'cycling', true, 0.96);
    cyclist.group.position.set(0, 0.94, -0.24);
    root.add(cyclist.group);
    riders.push(cyclist);
  } else if (spec.kind === 'motorbike') {
    const rearW = createWheelMesh(0.36, 0.16, sharedMats.tire, sharedMats.hub);
    rearW.position.set(0, 0.36, -0.78);
    const frontW = createWheelMesh(0.36, 0.14, sharedMats.tire, sharedMats.hub);
    frontW.position.set(0, 0.36, 0.78);
    wheels.push(rearW, frontW);
    root.add(rearW, frontW);

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.38, 1.56), bodyMat);
    chassis.position.set(0, 0.64, 0);
    const fairing = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.44, 0.52), bodyMat);
    fairing.position.set(0, 0.84, 0.58);
    fairing.rotation.x = 0.28;
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.28, 0.06), sharedMats.glass);
    windshield.position.set(0, 1.12, 0.62);
    windshield.rotation.x = -0.35;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.95), sharedMats.darkTrim);
    seat.position.set(0, 0.86, -0.18);
    const handlebar = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.68, 8), sharedMats.chrome);
    handlebar.rotation.z = Math.PI * 0.5;
    handlebar.position.set(0, 1.05, 0.52);
    const headLamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), sharedMats.headlight);
    headLamp.position.set(0, 0.88, 0.86);
    const tailLamp = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.1, 0.06), sharedMats.taillight);
    tailLamp.position.set(0, 0.82, -0.82);
    root.add(chassis, fairing, windshield, seat, handlebar, headLamp, tailLamp);

    const driver = buildVehicleRiderFigure(spec.riderSeeds[0] ?? 201, 'moto', true, 0.98);
    driver.group.position.set(0, 0.94, 0.06);
    root.add(driver.group);
    riders.push(driver);

    if (spec.riderCount >= 2) {
      const pillion = buildVehicleRiderFigure(spec.riderSeeds[1] ?? 202, 'moto', true, 0.94);
      pillion.group.position.set(0, 0.98, -0.44);
      root.add(pillion.group);
      riders.push(pillion);
    }
  } else if (spec.kind === 'kayak_boat') {
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.44, 3.6), bodyMat);
    hull.position.set(0, 0.24, 0);
    const bow = new THREE.Mesh(new THREE.ConeGeometry(0.76, 1.15, 4), bodyMat);
    bow.rotation.x = Math.PI * 0.5;
    bow.rotation.y = Math.PI * 0.25;
    bow.scale.set(1.0, 1.0, 0.46);
    bow.position.set(0, 0.26, 2.34);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.09, 3.65), accentMat);
    trim.position.set(0, 0.46, 0);
    const bench1 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.34), accentMat);
    bench1.position.set(0, 0.34, -0.55);
    const bench2 = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.08, 0.34), accentMat);
    bench2.position.set(0, 0.34, 0.65);
    root.add(hull, bow, trim, bench1, bench2);

    const skipper = buildVehicleRiderFigure(spec.riderSeeds[0] ?? 401, 'boating', false, 0.96);
    skipper.group.position.set(0, 0.44, -0.55);
    root.add(skipper.group);
    riders.push(skipper);

    if (spec.riderCount >= 2) {
      const guest = buildVehicleRiderFigure(spec.riderSeeds[1] ?? 402, 'passenger', false, 0.94);
      guest.group.position.set(0.12, 0.44, 0.65);
      root.add(guest.group);
      riders.push(guest);
    }
  } else {
    // 4-Wheeled Vehicles: compact_car, taxi_sedan, safari_cruiser, underground_sedan
    const isSafari = spec.kind === 'safari_cruiser';
    const isUnderground = spec.kind === 'underground_sedan';
    const isTaxi = spec.kind === 'taxi_sedan';
    const carW = isSafari ? 1.98 : isUnderground ? 2.02 : 1.84;
    const carL = isSafari ? 4.35 : isUnderground ? 4.65 : 4.05;
    const wheelR = isSafari ? 0.44 : 0.36;

    const wheelCoords: Array<[number, number]> = [
      [-carW * 0.5, carL * 0.32],
      [carW * 0.5, carL * 0.32],
      [-carW * 0.5, -carL * 0.32],
      [carW * 0.5, -carL * 0.32],
    ];
    for (const [wx, wz] of wheelCoords) {
      const w = createWheelMesh(wheelR, 0.24, sharedMats.tire, sharedMats.hub);
      w.position.set(wx, wheelR, wz);
      wheels.push(w);
      root.add(w);
    }

    // Lower sculpted chassis + open-view cabin so seated people are clearly visible from outside!
    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(carW, 0.62, carL), bodyMat);
    lowerBody.position.set(0, wheelR + 0.34, 0);
    const hood = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.92, 0.24, carL * 0.28), bodyMat);
    hood.position.set(0, wheelR + 0.72, carL * 0.31);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.86, 0.68, 0.08), sharedMats.glass);
    windshield.position.set(0, wheelR + 1.06, carL * 0.14);
    windshield.rotation.x = -0.34;
    const roof = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.86, 0.1, carL * 0.46), accentMat);
    roof.position.set(0, wheelR + 1.42, -carL * 0.08);
    root.add(lowerBody, hood, windshield, roof);

    // Corner pillars (open side windows so driver & passengers show brightly!)
    const pillarGeo = new THREE.CylinderGeometry(0.045, 0.045, 0.76, 6);
    for (const sx of [-1, 1]) {
      for (const sz of [0.12, -0.3]) {
        const p = new THREE.Mesh(pillarGeo, sharedMats.darkTrim);
        p.position.set(sx * (carW * 0.41), wheelR + 1.04, carL * sz);
        root.add(p);
      }
    }

    // Headlights & Taillights
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), sharedMats.headlight);
      hl.position.set(sx * (carW * 0.34), wheelR + 0.52, carL * 0.5 + 0.02);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.14, 0.08), sharedMats.taillight);
      tl.position.set(sx * (carW * 0.34), wheelR + 0.52, -carL * 0.5 - 0.02);
      root.add(hl, tl);
    }

    if (isTaxi) {
      const signMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: 0xfacc15,
        emissiveIntensity: 0.75,
        roughness: 0.25,
      });
      const sign = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, 0.24), signMat);
      sign.position.set(0, wheelR + 1.56, 0.05);
      root.add(sign);
    } else if (isSafari) {
      const spare = createWheelMesh(0.38, 0.2, sharedMats.tire, sharedMats.hub);
      spare.rotation.y = Math.PI * 0.5;
      spare.position.set(0, wheelR + 0.58, -carL * 0.52);
      root.add(spare);
    } else if (isUnderground) {
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x38bdf8,
        emissiveIntensity: 1.1,
        roughness: 0.2,
      });
      const underStrip = new THREE.Mesh(new THREE.BoxGeometry(carW * 0.9, 0.05, carL * 0.85), glowMat);
      underStrip.position.set(0, 0.18, 0);
      root.add(underStrip);
    }

    // Driver + Passengers seated visibly inside the greenhouse
    const seatY = wheelR + 0.64;
    const driver = buildVehicleRiderFigure(spec.riderSeeds[0] ?? 301, 'driving', false, 0.95);
    driver.group.position.set(-carW * 0.23, seatY, carL * 0.02);
    root.add(driver.group);
    riders.push(driver);

    if (spec.riderCount >= 2) {
      const frontPass = buildVehicleRiderFigure(spec.riderSeeds[1] ?? 302, 'passenger', false, 0.93);
      frontPass.group.position.set(carW * 0.23, seatY, carL * 0.0);
      root.add(frontPass.group);
      riders.push(frontPass);
    }
    if (spec.riderCount >= 3) {
      const rearPass = buildVehicleRiderFigure(spec.riderSeeds[2] ?? 303, 'passenger', false, 0.92);
      rearPass.group.position.set(0, seatY, -carL * 0.21);
      root.add(rearPass.group);
      riders.push(rearPass);
    }
  }

  if (castShadow) {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        (obj as THREE.Mesh).castShadow = true;
      }
    });
  }

  return { spec, root, wheels, riders };
}

export function buildLivingTrafficWorld(isSoftwareGl: boolean): LivingTrafficWorldHandle {
  const group = new THREE.Group();
  group.name = 'DreamlineLivingTrafficFleet';

  const sharedMats = {
    tire: new THREE.MeshStandardMaterial({ color: 0x171717, roughness: 0.9, metalness: 0.05 }),
    hub: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.3, metalness: 0.78 }),
    glass: new THREE.MeshStandardMaterial({
      color: 0x93c5fd,
      roughness: 0.12,
      metalness: 0.2,
      transparent: true,
      opacity: 0.42,
    }),
    chrome: new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.2, metalness: 0.9 }),
    headlight: new THREE.MeshStandardMaterial({
      color: 0xfef9c3,
      emissive: 0xfef08a,
      emissiveIntensity: 0.95,
      roughness: 0.2,
    }),
    taillight: new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xdc2626,
      emissiveIntensity: 0.85,
      roughness: 0.25,
    }),
    darkTrim: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75, metalness: 0.15 }),
  };

  const rigs: TrafficVehicleRig[] = LIVING_TRAFFIC_FLEET.map((spec) => {
    const rig = buildTrafficVehicleRig(spec, sharedMats, !isSoftwareGl);
    group.add(rig.root);
    return rig;
  });

  return {
    group,
    update(states: readonly LivingTrafficRuntime[], elapsed: number, inUndergroundRoad: boolean) {
      for (let i = 0; i < rigs.length && i < states.length; i++) {
        const rig = rigs[i];
        const st = states[i];

        // Show underground vehicles only inside Underground Road, surface vehicles only on surface
        const visible = st.inUndergroundRoad === inUndergroundRoad;
        rig.root.visible = visible;
        if (!visible) continue;

        rig.root.position.set(st.x, st.y, st.z);
        rig.root.rotation.set(st.pitch, st.heading, 0, 'YXZ');

        for (let w = 0; w < rig.wheels.length; w++) {
          rig.wheels[w].rotation.x = st.wheelSpin;
        }

        const speedFactor = Math.max(0.4, st.speedKmh / 35);
        for (let r = 0; r < rig.riders.length; r++) {
          rig.riders[r].update(elapsed, speedFactor, st.pedalPhase);
        }
      }
    },
    dispose() {
      group.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const mesh = obj as THREE.Mesh;
          if (!Object.values(SHARED_RIDER_GEOS).includes(mesh.geometry as never)) {
            mesh.geometry?.dispose();
          }
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            if (m && !Object.values(sharedMats).includes(m as THREE.MeshStandardMaterial)) {
              m.dispose();
            }
          }
        }
      });
      Object.values(sharedMats).forEach((m) => m.dispose());
    },
  };
}
