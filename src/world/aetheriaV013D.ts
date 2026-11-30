import * as THREE from 'three';
import {
  AETHERIA_FINISHES,
  sampleAetheriaDynamicPaint,
  type AetheriaV01State,
} from '../game/aetheriaV01';
import { buildVehicleRiderFigure } from './livingVehicleRiders3D';

export interface AetheriaV01World {
  group: THREE.Group;
  sync: (state: AetheriaV01State, elapsed: number, dt: number, occupied: boolean) => void;
  getCockpitViewTransform: () => { position: THREE.Vector3; lookAt: THREE.Vector3 };
  getDriverSeatWorldPosition: (target: THREE.Vector3) => THREE.Vector3;
  dispose: () => void;
}

function createCarbonTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#11141a';
    ctx.fillRect(0, 0, 64, 64);
    for (let y = 0; y < 64; y += 8) {
      for (let x = 0; x < 64; x += 8) {
        const offset = (y / 8) % 2 === 0 ? 0 : 4;
        ctx.fillStyle = '#222834';
        ctx.fillRect((x + offset) % 64, y, 4, 4);
        ctx.fillStyle = '#181c24';
        ctx.fillRect((x + offset + 4) % 64, y + 4, 4, 4);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(16, 16);
  return tex;
}

interface WheelUnit {
  pivot: THREE.Group;
  hub: THREE.Group;
  blades: THREE.Group;
  glowRing: THREE.Mesh;
  glowMat: THREE.MeshStandardMaterial;
  thrustCone: THREE.Mesh;
  coneMat: THREE.MeshBasicMaterial;
  isFront: boolean;
  side: -1 | 1;
  baseX: number;
  baseZ: number;
}

/**
 * Builds the 3D AETHERIA V-01 Next-Generation Electric VTOL Sky Hypercar:
 * - Sculpted carbon-monocoque hypercar body with bespoke ceramic metallic finish
 * - Teardrop panoramic glass canopy + glowing rear electric reactor core
 * - Animated Dihedral Butterfly Doors (O)
 * - Retractable Swept Carbon-Titanium Gull Wings, V-Tail Stabilizers & Active Rear Spoiler
 * - 4 Integrated Electric VTOL Lift Wheels that tilt 90° horizontally into plasma thrusters (F)
 * - Luxury 2-seat cockpit with live CanvasTexture telemetry dashboard, yoke & holographic globe
 */
export function buildAetheriaV01World(isSoftwareGl = false): AetheriaV01World {
  const group = new THREE.Group();
  group.rotation.order = 'YXZ';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const carbonTex = track(createCarbonTexture());

  const paintMat = track(
    new THREE.MeshPhysicalMaterial({
      color: AETHERIA_FINISHES.aether.colorHex,
      metalness: AETHERIA_FINISHES.aether.metalness,
      roughness: AETHERIA_FINISHES.aether.roughness,
      clearcoat: AETHERIA_FINISHES.aether.clearcoat,
      clearcoatRoughness: 0.06,
      envMapIntensity: 1.45,
    })
  );

  const carbonMat = track(
    new THREE.MeshPhysicalMaterial({
      map: carbonTex,
      color: 0x3b4252,
      metalness: 0.35,
      roughness: 0.32,
      clearcoat: 0.85,
      clearcoatRoughness: 0.14,
    })
  );

  const titaniumMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa8b5c7,
      metalness: 0.92,
      roughness: 0.22,
    })
  );

  const darkAlloyMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e2430,
      metalness: 0.85,
      roughness: 0.28,
    })
  );

  const glassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x091526,
      metalness: 0.15,
      roughness: 0.05,
      transparent: true,
      opacity: 0.42,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      envMapIntensity: 1.8,
      depthWrite: false,
    })
  );

  const leatherMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1b1f2a,
      roughness: 0.65,
      metalness: 0.08,
    })
  );

  const leatherAccentMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc29b6e,
      roughness: 0.55,
      metalness: 0.1,
    })
  );

  const ledFrontMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe0f7ff,
      emissive: 0x7dd3fc,
      emissiveIntensity: 3.0,
      roughness: 0.1,
    })
  );

  const ledRearMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xff2a4b,
      emissive: 0xff1e3c,
      emissiveIntensity: 3.2,
      roughness: 0.1,
    })
  );

  const energyGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbfefff,
      emissive: 0x38bdf8,
      emissiveIntensity: 2.6,
      roughness: 0.1,
      transparent: true,
      opacity: 0.92,
    })
  );

  const bodyGroup = new THREE.Group();
  bodyGroup.position.y = 0.44;
  group.add(bodyGroup);

  // 1. CARBON FLOORPAN, FRONT SPLITTER & REAR DIFFUSER
  const floor = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.1, 4.75)), carbonMat);
  floor.position.set(0, -0.06, 0.02);
  floor.castShadow = !isSoftwareGl;
  floor.receiveShadow = true;
  bodyGroup.add(floor);

  const splitterShape = new THREE.Shape();
  splitterShape.moveTo(-0.98, 0);
  splitterShape.quadraticCurveTo(-1.02, 0.55, -0.52, 0.72);
  splitterShape.lineTo(0.52, 0.72);
  splitterShape.quadraticCurveTo(1.02, 0.55, 0.98, 0);
  splitterShape.closePath();
  const splitterGeo = track(
    new THREE.ExtrudeGeometry(splitterShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 2,
    })
  );
  splitterGeo.rotateX(Math.PI / 2);
  const splitter = new THREE.Mesh(splitterGeo, carbonMat);
  splitter.position.set(0, -0.05, 1.85);
  bodyGroup.add(splitter);

  const diffuser = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, 0.18, 0.55)), carbonMat);
  diffuser.position.set(0, -0.01, -2.22);
  diffuser.rotation.x = 0.22;
  bodyGroup.add(diffuser);

  const strakeGeo = track(new THREE.BoxGeometry(0.025, 0.17, 0.48));
  for (let i = -3; i <= 3; i++) {
    const strake = new THREE.Mesh(strakeGeo, titaniumMat);
    strake.position.set(i * 0.24, -0.03, -2.28);
    bodyGroup.add(strake);
  }

  // 2. MAIN SCULPTED HYPERCAR MONOCOQUE SILHOUETTE
  const sideProfile = new THREE.Shape();
  sideProfile.moveTo(-2.35, 0.05);
  sideProfile.lineTo(-2.38, 0.48);
  sideProfile.quadraticCurveTo(-1.85, 0.66, -1.05, 0.62);
  sideProfile.quadraticCurveTo(-0.25, 0.58, 0.55, 0.46);
  sideProfile.quadraticCurveTo(1.45, 0.36, 2.28, 0.16);
  sideProfile.quadraticCurveTo(2.45, 0.1, 2.38, 0.0);
  sideProfile.lineTo(-2.35, 0.0);
  sideProfile.closePath();

  const bodyExtrude = track(
    new THREE.ExtrudeGeometry(sideProfile, {
      depth: 1.54,
      bevelEnabled: true,
      bevelThickness: 0.14,
      bevelSize: 0.11,
      bevelSegments: 4,
    })
  );
  bodyExtrude.center();
  bodyExtrude.rotateY(Math.PI / 2);
  const mainBody = new THREE.Mesh(bodyExtrude, paintMat);
  mainBody.position.set(0, 0.26, 0.02);
  mainBody.castShadow = !isSoftwareGl;
  mainBody.receiveShadow = true;
  bodyGroup.add(mainBody);

  const hoodVent = new THREE.Mesh(track(new THREE.BoxGeometry(0.76, 0.06, 0.95)), carbonMat);
  hoodVent.position.set(0, 0.36, 1.5);
  hoodVent.rotation.x = 0.16;
  bodyGroup.add(hoodVent);

  // 3. MUSCULAR WHEEL ARCHES & SIDE INTAKES
  const archPositions = [
    { x: -0.92, z: 1.48, sx: 0.42, sy: 0.3, sz: 1.15 },
    { x: 0.92, z: 1.48, sx: 0.42, sy: 0.3, sz: 1.15 },
    { x: -0.98, z: -1.42, sx: 0.5, sy: 0.36, sz: 1.38 },
    { x: 0.98, z: -1.42, sx: 0.5, sy: 0.36, sz: 1.38 },
  ];
  const baseFenderGeo = track(new THREE.SphereGeometry(1, 20, 14));
  for (const a of archPositions) {
    const fender = new THREE.Mesh(baseFenderGeo, paintMat);
    fender.scale.set(a.sx, a.sy, a.sz);
    fender.position.set(a.x, 0.3, a.z);
    fender.castShadow = !isSoftwareGl;
    bodyGroup.add(fender);
  }

  const intakeGeo = track(new THREE.BoxGeometry(0.18, 0.24, 1.15));
  const skirtGeo = track(new THREE.BoxGeometry(0.06, 0.04, 2.0));
  for (const side of [-1, 1] as const) {
    const intake = new THREE.Mesh(intakeGeo, carbonMat);
    intake.position.set(side * 0.94, 0.18, -0.35);
    bodyGroup.add(intake);

    const skirtBlade = new THREE.Mesh(skirtGeo, titaniumMat);
    skirtBlade.position.set(side * 1.03, -0.02, 0.05);
    bodyGroup.add(skirtBlade);
  }

  // 4. TEARDROP PANORAMIC GLASS CANOPY & GLOWING REAR REACTOR CORE
  const canopyGeo = track(new THREE.SphereGeometry(1, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.52));
  canopyGeo.scale(0.78, 0.52, 1.48);
  const canopy = new THREE.Mesh(canopyGeo, glassMat);
  canopy.position.set(0, 0.36, 0.05);
  canopy.renderOrder = 3;
  bodyGroup.add(canopy);

  // Futuristic animated co-pilot seated in the right sport bucket seat visible through panoramic canopy
  const coPilot = buildVehicleRiderFigure(988, 'passenger', true, 0.82, 0x38bdf8);
  coPilot.group.position.set(0.36, 0.14, 0.12);
  bodyGroup.add(coPilot.group);

  const spine = new THREE.Mesh(track(new THREE.BoxGeometry(0.08, 0.07, 1.55)), titaniumMat);
  spine.position.set(0, 0.72, -0.95);
  spine.rotation.x = 0.2;
  bodyGroup.add(spine);

  const rearDeckGlass = new THREE.Mesh(track(new THREE.BoxGeometry(0.86, 0.04, 1.25)), glassMat);
  rearDeckGlass.position.set(0, 0.57, -1.28);
  rearDeckGlass.rotation.x = 0.12;
  rearDeckGlass.renderOrder = 3;
  bodyGroup.add(rearDeckGlass);

  const coreMesh = new THREE.Mesh(
    track(new THREE.CylinderGeometry(0.16, 0.2, 0.85, 16)),
    energyGlowMat
  );
  coreMesh.rotation.x = Math.PI / 2;
  coreMesh.position.set(0, 0.42, -1.25);
  bodyGroup.add(coreMesh);

  // 5. SIGNATURE FRONT LED BLADES, CONTINUOUS REAR LIGHT BAR & UNDERGLOW
  const drlGeo = track(new THREE.BoxGeometry(0.46, 0.028, 0.06));
  const drlLowGeo = track(new THREE.BoxGeometry(0.32, 0.02, 0.05));
  for (const side of [-1, 1] as const) {
    const drl = new THREE.Mesh(drlGeo, ledFrontMat);
    drl.position.set(side * 0.72, 0.25, 2.26);
    drl.rotation.y = side * -0.32;
    drl.rotation.z = side * 0.12;
    bodyGroup.add(drl);

    const drlLower = new THREE.Mesh(drlLowGeo, ledFrontMat);
    drlLower.position.set(side * 0.76, 0.17, 2.3);
    drlLower.rotation.y = side * -0.28;
    bodyGroup.add(drlLower);
  }

  const rearLightBar = new THREE.Mesh(track(new THREE.BoxGeometry(1.88, 0.038, 0.06)), ledRearMat);
  rearLightBar.position.set(0, 0.44, -2.35);
  bodyGroup.add(rearLightBar);

  const rearLightSub = new THREE.Mesh(track(new THREE.BoxGeometry(1.42, 0.018, 0.05)), ledRearMat);
  rearLightSub.position.set(0, 0.36, -2.34);
  bodyGroup.add(rearLightSub);

  const underglow = new THREE.PointLight(0x38bdf8, 1.1, 10, 1.6);
  underglow.position.set(0, -0.3, 0);
  bodyGroup.add(underglow);

  // 5B. AMPHIBIOUS HYDRO-SKIM WATER TRANSPORT REPULSOR RING & TWIN FOAM WAKE RIBBONS
  const hydroGroup = new THREE.Group();
  hydroGroup.visible = false;
  group.add(hydroGroup);

  const hydroRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  const hydroRing = new THREE.Mesh(track(new THREE.RingGeometry(1.18, 1.56, 36)), hydroRingMat);
  hydroRing.rotation.x = -Math.PI / 2;
  hydroRing.scale.set(1.0, 2.05, 1.0);
  hydroRing.position.set(0, 0.08, -0.05);
  hydroGroup.add(hydroRing);

  const hydroWakeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  const hydroWakeGeo = track(new THREE.PlaneGeometry(0.68, 6.4));
  hydroWakeGeo.rotateX(-Math.PI / 2);
  const wakeLeft = new THREE.Mesh(hydroWakeGeo, hydroWakeMat);
  wakeLeft.position.set(-1.35, 0.06, -4.6);
  wakeLeft.rotation.y = 0.24;
  hydroGroup.add(wakeLeft);

  const wakeRight = new THREE.Mesh(hydroWakeGeo, hydroWakeMat);
  wakeRight.position.set(1.35, 0.06, -4.6);
  wakeRight.rotation.y = -0.24;
  hydroGroup.add(wakeRight);

  const hydroJetTrail = new THREE.Mesh(
    track(new THREE.PlaneGeometry(1.05, 5.2)).rotateX(-Math.PI / 2),
    hydroRingMat
  );
  hydroJetTrail.position.set(0, 0.07, -4.4);
  hydroGroup.add(hydroJetTrail);

  // 6. ANIMATED DIHEDRAL BUTTERFLY DOORS
  const doorPanelGeo = track(new THREE.BoxGeometry(0.1, 0.36, 1.32));
  const handleGeo = track(new THREE.BoxGeometry(0.03, 0.025, 0.16));
  const doorWinGeo = track(new THREE.BoxGeometry(0.04, 0.26, 1.12));

  let doorLeft!: THREE.Group;
  let doorRight!: THREE.Group;
  for (const side of [-1, 1] as const) {
    const doorPivot = new THREE.Group();
    doorPivot.position.set(side * 0.8, 0.42, 0.78);
    bodyGroup.add(doorPivot);

    const doorPanel = new THREE.Mesh(doorPanelGeo, paintMat);
    doorPanel.position.set(side * 0.05, -0.1, -0.66);
    doorPanel.castShadow = !isSoftwareGl;
    doorPivot.add(doorPanel);

    const handle = new THREE.Mesh(handleGeo, titaniumMat);
    handle.position.set(side * 0.105, -0.02, -0.92);
    doorPivot.add(handle);

    const win = new THREE.Mesh(doorWinGeo, glassMat);
    win.position.set(side * -0.05, 0.16, -0.66);
    win.rotation.z = side * 0.48;
    doorPivot.add(win);

    if (side < 0) doorLeft = doorPivot;
    else doorRight = doorPivot;
  }

  // 7. RETRACTABLE SWEPT FLIGHT WINGS, V-TAIL STABILIZERS & ACTIVE REAR SPOILER
  const bayGeo = track(new THREE.BoxGeometry(0.16, 0.05, 1.35));
  const leadEdgeGeo = track(new THREE.BoxGeometry(2.55, 0.03, 0.07));
  const tipGlowGeo = track(new THREE.BoxGeometry(0.08, 0.04, 0.36));
  const tailFinGeo = track(new THREE.BoxGeometry(0.75, 0.04, 0.44));

  let wingLeft!: THREE.Group;
  let wingRight!: THREE.Group;
  let tailLeft!: THREE.Group;
  let tailRight!: THREE.Group;
  let bayLeft!: THREE.Mesh;
  let bayRight!: THREE.Mesh;

  for (const side of [-1, 1] as const) {
    const bayCover = new THREE.Mesh(bayGeo, carbonMat);
    bayCover.position.set(side * 0.88, 0.5, -0.25);
    bodyGroup.add(bayCover);
    if (side < 0) bayLeft = bayCover;
    else bayRight = bayCover;

    const wingPivot = new THREE.Group();
    wingPivot.position.set(side * 0.72, 0.36, -0.15);
    bodyGroup.add(wingPivot);

    const wingShape = new THREE.Shape();
    wingShape.moveTo(0, 0.42);
    wingShape.lineTo(side * 2.55, -0.35);
    wingShape.lineTo(side * 2.65, -0.68);
    wingShape.lineTo(side * 0.65, -0.58);
    wingShape.lineTo(0, -0.52);
    wingShape.closePath();

    const wingGeo = track(
      new THREE.ExtrudeGeometry(wingShape, {
        depth: 0.055,
        bevelEnabled: true,
        bevelThickness: 0.015,
        bevelSize: 0.02,
        bevelSegments: 2,
      })
    );
    wingGeo.rotateX(Math.PI / 2);
    const wingMesh = new THREE.Mesh(wingGeo, carbonMat);
    wingMesh.castShadow = !isSoftwareGl;
    wingPivot.add(wingMesh);

    const leadEdge = new THREE.Mesh(leadEdgeGeo, titaniumMat);
    leadEdge.position.set(side * 1.28, -0.01, -0.02);
    leadEdge.rotation.y = side * 0.29;
    wingPivot.add(leadEdge);

    const tipGlow = new THREE.Mesh(tipGlowGeo, energyGlowMat);
    tipGlow.position.set(side * 2.6, 0.02, 0.5);
    wingPivot.add(tipGlow);

    wingPivot.scale.set(0.01, 1, 0.5);
    wingPivot.visible = false;
    if (side < 0) wingLeft = wingPivot;
    else wingRight = wingPivot;

    const tailPivot = new THREE.Group();
    tailPivot.position.set(side * 0.84, 0.44, -2.05);
    bodyGroup.add(tailPivot);

    const tailFin = new THREE.Mesh(tailFinGeo, carbonMat);
    tailFin.position.set(side * 0.36, 0.14, -0.1);
    tailFin.rotation.z = side * 0.42;
    tailFin.rotation.y = side * -0.22;
    tailPivot.add(tailFin);

    tailPivot.scale.set(0.01, 0.01, 0.01);
    tailPivot.visible = false;
    if (side < 0) tailLeft = tailPivot;
    else tailRight = tailPivot;
  }

  const rearSpoiler = new THREE.Group();
  rearSpoiler.position.set(0, 0.53, -2.14);
  bodyGroup.add(rearSpoiler);

  const spoilerBlade = new THREE.Mesh(track(new THREE.BoxGeometry(1.76, 0.04, 0.34)), carbonMat);
  spoilerBlade.castShadow = !isSoftwareGl;
  rearSpoiler.add(spoilerBlade);
  const strutGeo = track(new THREE.BoxGeometry(0.05, 0.22, 0.16));
  for (const sx of [-0.55, 0.55]) {
    const strut = new THREE.Mesh(strutGeo, titaniumMat);
    strut.position.set(sx, -0.11, 0.04);
    rearSpoiler.add(strut);
  }

  // 8. FOUR INTEGRATED ELECTRIC VTOL LIFT PROPULSION WHEELS
  const tireGeo = track(new THREE.CylinderGeometry(0.38, 0.38, 0.3, 24));
  tireGeo.rotateZ(Math.PI / 2);
  const tireMat = track(
    new THREE.MeshStandardMaterial({ color: 0x13161d, roughness: 0.78, metalness: 0.12 })
  );
  const shroudGeo = track(new THREE.TorusGeometry(0.31, 0.045, 12, 24));
  shroudGeo.rotateY(Math.PI / 2);
  const glowRingGeo = track(new THREE.TorusGeometry(0.26, 0.022, 10, 24));
  glowRingGeo.rotateY(Math.PI / 2);
  const bladeGeo = track(new THREE.BoxGeometry(0.06, 0.035, 0.24));
  const capGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 0.18, 12));
  capGeo.rotateZ(Math.PI / 2);
  const coneGeo = track(new THREE.ConeGeometry(0.28, 1.15, 16, 1, true));

  const wheelSpecs: Array<{ x: number; z: number; isFront: boolean; side: -1 | 1 }> = [
    { x: -1.04, z: 1.48, isFront: true, side: -1 },
    { x: 1.04, z: 1.48, isFront: true, side: 1 },
    { x: -1.08, z: -1.42, isFront: false, side: -1 },
    { x: 1.08, z: -1.42, isFront: false, side: 1 },
  ];

  const wheels: WheelUnit[] = [];
  for (const spec of wheelSpecs) {
    const pivot = new THREE.Group();
    pivot.position.set(spec.x, 0.0, spec.z);
    bodyGroup.add(pivot);

    const hub = new THREE.Group();
    pivot.add(hub);

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = !isSoftwareGl;
    hub.add(tire);

    const shroud = new THREE.Mesh(shroudGeo, titaniumMat);
    hub.add(shroud);

    const glowMat = track(energyGlowMat.clone());
    glowMat.emissiveIntensity = 0.6;
    const glowRing = new THREE.Mesh(glowRingGeo, glowMat);
    hub.add(glowRing);

    const blades = new THREE.Group();
    for (let i = 0; i < 8; i++) {
      const b = new THREE.Mesh(bladeGeo, darkAlloyMat);
      const ang = (i / 8) * Math.PI * 2;
      b.position.set(0, Math.cos(ang) * 0.14, Math.sin(ang) * 0.14);
      b.rotation.x = ang;
      b.rotation.y = 0.35;
      blades.add(b);
    }
    blades.add(new THREE.Mesh(capGeo, titaniumMat));
    hub.add(blades);

    const coneMat = track(
      new THREE.MeshBasicMaterial({
        color: 0x56ccf2,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      })
    );
    const thrustCone = new THREE.Mesh(coneGeo, coneMat);
    thrustCone.rotation.z = spec.side * (Math.PI / 2);
    thrustCone.position.set(spec.side * 0.62, 0, 0);
    hub.add(thrustCone);

    wheels.push({
      pivot,
      hub,
      blades,
      glowRing,
      glowMat,
      thrustCone,
      coneMat,
      isFront: spec.isFront,
      side: spec.side,
      baseX: spec.x,
      baseZ: spec.z,
    });
  }

  // 9. LUXURY TWO-SEAT COCKPIT INTERIOR WITH LIVE DIGITAL TELEMETRY DASHBOARD
  const cabin = new THREE.Group();
  cabin.position.set(0, 0.14, 0.05);
  bodyGroup.add(cabin);

  const consoleTunnel = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 0.22, 1.65)), carbonMat);
  consoleTunnel.position.set(0, 0.1, 0.1);
  cabin.add(consoleTunnel);

  const stripGeo = track(new THREE.BoxGeometry(0.012, 0.012, 1.35));
  for (const sx of [-0.135, 0.135]) {
    const strip = new THREE.Mesh(stripGeo, energyGlowMat);
    strip.position.set(sx, 0.21, 0.12);
    cabin.add(strip);
  }

  const cushionGeo = track(new THREE.BoxGeometry(0.42, 0.1, 0.48));
  const backrestGeo = track(new THREE.BoxGeometry(0.4, 0.56, 0.1));
  const headrestGeo = track(new THREE.BoxGeometry(0.24, 0.14, 0.09));
  for (const sx of [-0.36, 0.36]) {
    const seatGroup = new THREE.Group();
    seatGroup.position.set(sx, 0.08, -0.25);
    seatGroup.add(new THREE.Mesh(cushionGeo, leatherMat));
    const backrest = new THREE.Mesh(backrestGeo, leatherMat);
    backrest.position.set(0, 0.28, -0.22);
    backrest.rotation.x = -0.26;
    seatGroup.add(backrest);
    const headrest = new THREE.Mesh(headrestGeo, leatherAccentMat);
    headrest.position.set(0, 0.56, -0.3);
    seatGroup.add(headrest);
    cabin.add(seatGroup);
  }

  // Live CanvasTexture wraparound dashboard
  const dashCanvas = document.createElement('canvas');
  dashCanvas.width = 512;
  dashCanvas.height = 128;
  const dashCtx = dashCanvas.getContext('2d');
  const dashTexture = track(new THREE.CanvasTexture(dashCanvas));
  dashTexture.colorSpace = THREE.SRGBColorSpace;

  const dashScreen = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.18, 0.19, 0.04)),
    track(new THREE.MeshBasicMaterial({ map: dashTexture }))
  );
  dashScreen.position.set(0, 0.36, 0.84);
  dashScreen.rotation.x = -0.25;
  cabin.add(dashScreen);

  const holoGlobe = new THREE.Mesh(
    track(new THREE.IcosahedronGeometry(0.085, 1)),
    track(
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.85,
      })
    )
  );
  holoGlobe.position.set(0, 0.31, 0.52);
  cabin.add(holoGlobe);

  const steeringYoke = new THREE.Group();
  steeringYoke.position.set(-0.36, 0.32, 0.56);
  steeringYoke.rotation.x = -0.28;
  cabin.add(steeringYoke);

  steeringYoke.add(new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.045, 0.03)), carbonMat));
  const gripGeo = track(new THREE.BoxGeometry(0.04, 0.14, 0.04));
  for (const gx of [-0.15, 0.15]) {
    const grip = new THREE.Mesh(gripGeo, leatherAccentMat);
    grip.position.set(gx, 0.03, 0);
    steeringYoke.add(grip);
  }
  steeringYoke.add(new THREE.Mesh(track(new THREE.BoxGeometry(0.09, 0.06, 0.04)), energyGlowMat));

  // 10. SUBMARINE UNDERWATER SONAR BEAMS & RISING BUBBLE TRAIL VFX
  const subVfxGroup = new THREE.Group();
  subVfxGroup.visible = false;
  bodyGroup.add(subVfxGroup);

  const sonarBeamGeo = track(new THREE.ConeGeometry(1.75, 13.5, 18, 1, true));
  sonarBeamGeo.rotateX(-Math.PI / 2);
  const sonarBeamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0x38e8ff,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
  );
  for (const sx of [-0.62, 0.62]) {
    const beam = new THREE.Mesh(sonarBeamGeo, sonarBeamMat);
    beam.position.set(sx, 0.08, 8.9);
    subVfxGroup.add(beam);
  }

  const bubbleGeo = track(new THREE.SphereGeometry(0.08, 8, 8));
  const bubbleMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xdff8ff,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
    })
  );
  const subBubbles: Array<{ mesh: THREE.Mesh; seed: number; side: number }> = [];
  for (let i = 0; i < 16; i++) {
    const bm = new THREE.Mesh(bubbleGeo, bubbleMat);
    const side = i % 2 === 0 ? -1 : 1;
    bm.position.set(side * 0.55, 0.1, -2.3 - (i % 6) * 0.45);
    subVfxGroup.add(bm);
    subBubbles.push({ mesh: bm, seed: i * 0.73, side });
  }

  let lastDashDraw = -1;

  const drawDashboard = (state: AetheriaV01State) => {
    if (!dashCtx) return;
    dashCtx.fillStyle = '#060c18';
    dashCtx.fillRect(0, 0, 512, 128);

    dashCtx.strokeStyle = 'rgba(56, 189, 248, 0.25)';
    dashCtx.lineWidth = 1.5;
    dashCtx.beginPath();
    dashCtx.moveTo(16, 64);
    dashCtx.lineTo(496, 64);
    dashCtx.stroke();

    dashCtx.fillStyle = '#f8fafc';
    dashCtx.font = 'bold 42px sans-serif';
    dashCtx.fillText(String(state.speedKmh).padStart(3, '0'), 36, 74);
    dashCtx.fillStyle = '#38bdf8';
    dashCtx.font = '600 13px sans-serif';
    const maxTag = state.unlimitedSpeed
      ? 'KM/H · MAX ∞'
      : `KM/H · MAX ${state.topSpeedKmh ?? 320}`;
    dashCtx.fillText(maxTag, 38, 96);

    dashCtx.fillStyle =
      state.mode === 'submarine'
        ? '#22d3ee'
        : state.mode === 'flight'
          ? '#38bdf8'
          : state.onWater
            ? '#22d3ee'
            : '#a7f3d0';
    dashCtx.font = 'bold 16px sans-serif';
    const label =
      state.mode === 'submarine'
        ? 'SUBMARINE DIVE ACTIVE'
        : state.mode === 'flight'
          ? 'VTOL FLIGHT ACTIVE'
          : state.mode === 'ground'
            ? state.onWater
              ? 'WATER HYDRO-SKIM'
              : 'GROUND HYPERDRIVE'
            : 'TRANSFORMING...';
    dashCtx.fillText(label, 176, 42);

    const pitchY = 74 + state.pitch * 40;
    dashCtx.strokeStyle = state.mode === 'submarine' ? '#22d3ee' : '#38bdf8';
    dashCtx.lineWidth = 3;
    dashCtx.beginPath();
    dashCtx.moveTo(210, pitchY);
    dashCtx.lineTo(302, pitchY);
    dashCtx.stroke();

    dashCtx.fillStyle = state.mode === 'submarine' ? '#67e8f9' : '#7dd3fc';
    dashCtx.font = 'bold 38px sans-serif';
    const metricVal =
      state.mode === 'submarine'
        ? `${(state.depthM ?? 0).toFixed(1)}m`
        : `${state.altitudeM.toFixed(1)}m`;
    dashCtx.fillText(metricVal, 374, 74);
    dashCtx.fillStyle = '#94a3b8';
    dashCtx.font = '600 13px sans-serif';
    dashCtx.fillText(state.mode === 'submarine' ? 'DEPTH' : 'ALTITUDE', 380, 96);

    dashTexture.needsUpdate = true;
  };

  const _cockpitPos = new THREE.Vector3();
  const _cockpitLook = new THREE.Vector3();

  const sync = (state: AetheriaV01State, elapsed: number, dt: number, occupied: boolean) => {
    // Dynamic repeating metallic paint cycle (Red <-> Blue <-> Black or full palette)
    const paint = sampleAetheriaDynamicPaint(state);
    paintMat.color.setHex(paint.colorHex);
    paintMat.metalness = paint.metalness;
    paintMat.roughness = paint.roughness;
    paintMat.clearcoat = paint.clearcoat;
    energyGlowMat.emissive.setHex(paint.accentGlowHex);
    underglow.color.setHex(paint.accentGlowHex);

    const hoverBob = state.flightMorph * Math.sin(state.hoverPhase) * 0.12;
    group.position.set(state.x, state.y, state.z);
    group.rotation.y = state.heading;
    group.rotation.x = state.pitch;
    group.rotation.z = state.roll;

    bodyGroup.position.y = 0.44 + state.flightMorph * 0.22 + hoverBob;
    coPilot.update(elapsed, Math.max(0.45, Math.abs(state.speed) / 28));

    // Dihedral butterfly doors
    doorLeft.rotation.z = -state.doorProgress * 0.92;
    doorLeft.rotation.x = -state.doorProgress * 0.35;
    doorRight.rotation.z = state.doorProgress * 0.92;
    doorRight.rotation.x = -state.doorProgress * 0.35;

    // Swept retractable flight wings & V-tail stabilizers
    const wingT = THREE.MathUtils.smoothstep(state.flightMorph, 0.12, 0.85);
    const wingVisible = wingT > 0.01;
    wingLeft.visible = wingVisible;
    wingRight.visible = wingVisible;
    wingLeft.scale.set(Math.max(0.01, wingT), 1, 0.5 + wingT * 0.5);
    wingRight.scale.set(Math.max(0.01, wingT), 1, 0.5 + wingT * 0.5);

    const tailVisible = wingT > 0.05;
    tailLeft.visible = tailVisible;
    tailRight.visible = tailVisible;
    tailLeft.scale.setScalar(Math.max(0.01, wingT));
    tailRight.scale.setScalar(Math.max(0.01, wingT));

    bayLeft.position.y = 0.5 + wingT * 0.08;
    bayRight.position.y = 0.5 + wingT * 0.08;

    const aeroDeploy = Math.max(wingT, Math.min(1, Math.abs(state.speed) / 30));
    rearSpoiler.position.y = 0.53 + aeroDeploy * 0.14;
    rearSpoiler.rotation.x = aeroDeploy * 0.16;

    // Four tilting 90° VTOL lift propulsion wheels
    const tiltT = THREE.MathUtils.smoothstep(state.flightMorph, 0.25, 0.95);
    for (let i = 0; i < wheels.length; i++) {
      const w = wheels[i];
      w.pivot.rotation.y = w.isFront ? state.steerAngle * (1 - tiltT) : 0;
      w.pivot.position.x = w.baseX + w.side * tiltT * 0.24;
      w.pivot.position.y = -tiltT * 0.12;
      w.hub.rotation.z = w.side * tiltT * (Math.PI / 2);

      if (tiltT > 0.2) {
        w.blades.rotation.x += dt * (18 + state.propulsionPower * 28);
      } else {
        w.blades.rotation.x = state.wheelSpin;
      }

      w.glowMat.emissive.setHex(paint.accentGlowHex);
      w.glowMat.emissiveIntensity = state.powerOn
        ? 0.6 + tiltT * 2.6 + state.propulsionPower * 1.4
        : 0;
      w.coneMat.color.setHex(paint.accentGlowHex);
      w.coneMat.opacity = state.powerOn ? tiltT * (0.32 + state.propulsionPower * 0.45) : 0;
      w.thrustCone.scale.set(1, 0.7 + state.propulsionPower * 0.9, 1);
    }

    // LED lighting, underglow & amphibious hydro-skim water wake VFX
    ledFrontMat.emissiveIntensity = state.powerOn ? 3.2 : 0.15;
    ledRearMat.emissiveIntensity = state.powerOn ? (state.braking ? 5.0 : 3.2) : 0.15;
    const waterActive = Boolean(state.onWater && state.mode === 'ground');
    const subActive = state.mode === 'submarine';
    hydroGroup.visible = waterActive;
    subVfxGroup.visible = subActive;
    if (subActive) {
      const speedNorm = Math.min(1, Math.abs(state.speed) / 22);
      sonarBeamMat.opacity = state.powerOn ? 0.18 + Math.sin(elapsed * 3.5) * 0.04 : 0;
      for (let i = 0; i < subBubbles.length; i++) {
        const b = subBubbles[i];
        const cycle = (elapsed * (1.1 + speedNorm * 1.6) + b.seed) % 1;
        b.mesh.position.set(
          b.side * (0.48 + Math.sin(elapsed * 5 + b.seed) * 0.16),
          0.02 + cycle * 1.45,
          -2.15 - cycle * (1.8 + speedNorm * 2.6)
        );
        const s = 0.5 + Math.sin(cycle * Math.PI) * 0.85;
        b.mesh.scale.setScalar(s);
      }
      underglow.color.setHex(0x06b6d4);
      underglow.intensity = state.powerOn ? 2.4 : 0;
    } else if (waterActive) {
      const wakeInt = Math.max(0.22, state.waterWakeIntensity ?? 0.35);
      const pulse = 0.92 + Math.sin(elapsed * 7.5) * 0.08;
      hydroRingMat.opacity = 0.35 + wakeInt * 0.45;
      hydroRing.scale.set(pulse, 2.05 * pulse, 1);
      hydroWakeMat.opacity = Math.min(0.85, 0.18 + wakeInt * 0.65);
      const wakeScaleZ = 0.45 + wakeInt * 1.15;
      wakeLeft.scale.set(0.8 + wakeInt * 0.45, 1, wakeScaleZ);
      wakeRight.scale.set(0.8 + wakeInt * 0.45, 1, wakeScaleZ);
      hydroJetTrail.scale.set(0.75 + wakeInt * 0.35, 1, 0.4 + wakeInt * 1.2);
      underglow.color.setHex(0x22d3ee);
      underglow.intensity = state.powerOn ? 1.85 + wakeInt * 1.4 : 0;
    } else {
      underglow.intensity = state.powerOn ? 0.8 + tiltT * 2.2 : 0;
    }

    // Cockpit yoke & rotating holographic globe
    steeringYoke.rotation.z = -state.steerAngle * 1.3;
    holoGlobe.rotation.y = elapsed * 1.25;
    holoGlobe.visible = state.powerOn;

    // Redraw cockpit CanvasTexture at ~10 Hz when occupied (or once on first frame)
    if (lastDashDraw < 0 || (occupied && elapsed - lastDashDraw > 0.1)) {
      drawDashboard(state);
      lastDashDraw = elapsed;
    }
  };

  const getCockpitViewTransform = () => {
    bodyGroup.updateMatrixWorld(true);
    _cockpitPos.set(-0.36, 0.76, -0.05).applyMatrix4(bodyGroup.matrixWorld);
    _cockpitLook.set(-0.36, 0.68, 12.0).applyMatrix4(bodyGroup.matrixWorld);
    return { position: _cockpitPos.clone(), lookAt: _cockpitLook.clone() };
  };

  const getDriverSeatWorldPosition = (target: THREE.Vector3) => {
    bodyGroup.updateMatrixWorld(true);
    return target.set(-0.36, 0.46, -0.18).applyMatrix4(bodyGroup.matrixWorld);
  };

  const dispose = () => {
    for (const d of disposables) {
      d.dispose();
    }
  };

  return {
    group,
    sync,
    getCockpitViewTransform,
    getDriverSeatWorldPosition,
    dispose,
  };
}
