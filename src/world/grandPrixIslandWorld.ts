import * as THREE from 'three';
import {
  GRAND_PRIX_AI_RACERS,
  GRAND_PRIX_BOOST_PADS,
  GRAND_PRIX_CENTER,
  GRAND_PRIX_CHECKPOINTS,
  GRAND_PRIX_DECK_Y,
  GRAND_PRIX_FAN_VILLAGE_POS,
  GRAND_PRIX_NORTH_STAND_POS,
  GRAND_PRIX_PIT_LANE_POS,
  GRAND_PRIX_RADIUS,
  GRAND_PRIX_STUNT_RAMPS,
  GRAND_PRIX_TRACK_HALF_WIDTH,
  sampleGrandPrixTrack,
  type GrandPrixAiRacerSpec,
  type GrandPrixAiRacerState,
  type GrandPrixRaceState,
} from '../game/grandPrixIsland';
import { buildVehicleRiderFigure, type AnimatedRiderHandle } from './livingVehicleRiders3D';

export interface GrandPrixIslandWorldHandle {
  group: THREE.Group;
  update: (
    elapsed: number,
    raceState: GrandPrixRaceState,
    aiRacers?: readonly GrandPrixAiRacerState[]
  ) => void;
  dispose: () => void;
}

function createAsphaltTrackTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#242831';
  ctx.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 2400; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 512;
    const shade = 29 + (i % 18);
    ctx.fillStyle = `rgb(${shade},${shade + 2},${shade + 6})`;
    ctx.fillRect(x, y, 2, 2);
  }

  // Red & white FIA rumble curbs on both edges
  const stripeH = 32;
  for (let y = 0; y < 512; y += stripeH) {
    const isRed = (y / stripeH) % 2 === 0;
    ctx.fillStyle = isRed ? '#dc2626' : '#f8fafc';
    ctx.fillRect(0, y, 20, stripeH);
    ctx.fillRect(236, y, 20, stripeH);
  }

  // Crisp white track boundary lines
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(22, 0, 4, 512);
  ctx.fillRect(230, 0, 4, 512);

  // Dual racing grooves & dashed centerline
  ctx.fillStyle = 'rgba(15, 18, 24, 0.35)';
  ctx.fillRect(58, 0, 38, 512);
  ctx.fillRect(160, 0, 38, 512);
  ctx.fillStyle = 'rgba(248, 250, 252, 0.55)';
  for (let y = 16; y < 512; y += 64) {
    ctx.fillRect(126, y, 4, 28);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 44);
  return tex;
}

function createBoostChevronTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#091a2e';
  ctx.fillRect(0, 0, 128, 256);

  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 10;
  for (let y = 32; y <= 240; y += 64) {
    ctx.beginPath();
    ctx.moveTo(20, y + 22);
    ctx.lineTo(64, y - 18);
    ctx.lineTo(108, y + 22);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function createCheckeredBannerTexture(title: string, subtitle?: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 512, 128);

  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      ctx.fillStyle = (row + col) % 2 === 0 ? '#f8fafc' : '#111827';
      ctx.fillRect(col * 16, row * 32, 16, 32);
      ctx.fillRect(512 - 64 + col * 16, row * 32, 16, 32);
    }
  }

  ctx.fillStyle = '#f59e0b';
  ctx.fillRect(72, 10, 368, 6);
  ctx.fillRect(72, 112, 368, 6);
  ctx.fillStyle = '#faf5ef';
  ctx.font = '800 30px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 256, subtitle ? 52 : 66);
  if (subtitle) {
    ctx.fillStyle = '#38bdf8';
    ctx.font = '700 18px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(subtitle, 256, 86);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

interface AiRaceCarRig {
  readonly root: THREE.Group;
  readonly wheels: THREE.Object3D[];
  readonly driver: AnimatedRiderHandle;
  readonly tailLightMat: THREE.MeshStandardMaterial;
}

interface CheeringFanRig {
  readonly group: THREE.Group;
  readonly baseY: number;
  readonly rightArm: THREE.Group;
  readonly leftArm: THREE.Group;
  readonly phase: number;
  readonly cheerSpeed: number;
}

interface ExploringPersonRig {
  readonly root: THREE.Group;
  readonly leftLeg: THREE.Mesh;
  readonly rightLeg: THREE.Mesh;
  readonly rightArm: THREE.Mesh;
  readonly mode: 'walk_loop' | 'walk_line' | 'seated_cheer';
  readonly cx: number;
  readonly cz: number;
  readonly rx: number;
  readonly rz: number;
  readonly baseY: number;
  readonly speed: number;
  readonly phase: number;
}

export function buildGrandPrixIslandWorld(isSoftwareGl: boolean): GrandPrixIslandWorldHandle {
  const group = new THREE.Group();
  group.name = 'VegaGrandPrixIslandWorld';

  const disposableGeos: THREE.BufferGeometry[] = [];
  const disposableMats: THREE.Material[] = [];
  const disposableTex: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    disposableGeos.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    disposableMats.push(m);
    return m;
  };

  // =========================================================================
  // 1. EXPANDED ENGINEERED SEAWALL RIM (132m RADIUS ISLAND)
  // =========================================================================
  const seawallPts: THREE.Vector3[] = [];
  const wallSegs = 72;
  for (let i = 0; i <= wallSegs; i++) {
    const a = (i / wallSegs) * Math.PI * 2;
    seawallPts.push(
      new THREE.Vector3(
        GRAND_PRIX_CENTER.x + Math.cos(a) * (GRAND_PRIX_RADIUS - 1.5),
        GRAND_PRIX_DECK_Y - 1.2,
        GRAND_PRIX_CENTER.z + Math.sin(a) * (GRAND_PRIX_RADIUS * 0.88 - 1.5)
      )
    );
  }
  const seawallCurve = new THREE.CatmullRomCurve3(seawallPts, true);
  const seawallMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82, metalness: 0.1 })
  );
  const seawallMesh = new THREE.Mesh(
    trackGeo(new THREE.TubeGeometry(seawallCurve, 108, 2.4, 8, true)),
    seawallMat
  );
  seawallMesh.receiveShadow = !isSoftwareGl;
  group.add(seawallMesh);

  // =========================================================================
  // 2. EXPANDED 18.8m-WIDE FIA ASPHALT RACING CIRCUIT RIBBON (~560m LOOP)
  // =========================================================================
  const trackSegs = 160;
  const positions = new Float32Array((trackSegs + 1) * 2 * 3);
  const uvs = new Float32Array((trackSegs + 1) * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i <= trackSegs; i++) {
    const t = i / trackSegs;
    const s = sampleGrandPrixTrack(t);
    const hw = GRAND_PRIX_TRACK_HALF_WIDTH;
    const bankLift = Math.sin(s.bankRad) * hw * 0.35;

    const lx = s.x - s.nx * hw;
    const lz = s.z - s.nz * hw;
    const ly = s.y - bankLift + 0.16;

    const rx = s.x + s.nx * hw;
    const rz = s.z + s.nz * hw;
    const ry = s.y + bankLift + 0.16;

    const vi = i * 6;
    positions[vi] = lx;
    positions[vi + 1] = ly;
    positions[vi + 2] = lz;
    positions[vi + 3] = rx;
    positions[vi + 4] = ry;
    positions[vi + 5] = rz;

    const ui = i * 4;
    uvs[ui] = 0;
    uvs[ui + 1] = t;
    uvs[ui + 2] = 1;
    uvs[ui + 3] = t;

    if (i < trackSegs) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      indices.push(a, b, c, b, d, c);
    }
  }

  const circuitGeo = trackGeo(new THREE.BufferGeometry());
  circuitGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  circuitGeo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  circuitGeo.setIndex(indices);
  circuitGeo.computeVertexNormals();

  const asphaltTex = createAsphaltTrackTexture();
  disposableTex.push(asphaltTex);
  const circuitMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      color: 0xffffff,
      roughness: 0.78,
      metalness: 0.06,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    })
  );
  const circuitMesh = new THREE.Mesh(circuitGeo, circuitMat);
  circuitMesh.receiveShadow = !isSoftwareGl;
  group.add(circuitMesh);

  // =========================================================================
  // 3. INSTANCED PERIMETER SAFETY TIRE BARRIERS (128 SEGMENTS)
  // =========================================================================
  const barrierCount = 128;
  const barrierGeo = trackGeo(new THREE.BoxGeometry(2.5, 0.95, 0.72));
  const barrierMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.65, metalness: 0.1 })
  );
  const barrierInst = new THREE.InstancedMesh(barrierGeo, barrierMat, barrierCount);
  const dummy = new THREE.Object3D();
  const cRed = new THREE.Color(0xdc2626);
  const cWhite = new THREE.Color(0xf1f5f9);

  for (let i = 0; i < barrierCount; i++) {
    const s = sampleGrandPrixTrack(i / barrierCount);
    const outDist = GRAND_PRIX_TRACK_HALF_WIDTH + 2.6;
    dummy.position.set(s.x + s.nx * outDist, s.y + 0.45, s.z + s.nz * outDist);
    dummy.rotation.set(0, s.heading, 0);
    dummy.updateMatrix();
    barrierInst.setMatrixAt(i, dummy.matrix);
    barrierInst.setColorAt(i, i % 2 === 0 ? cRed : cWhite);
  }
  barrierInst.instanceMatrix.needsUpdate = true;
  if (barrierInst.instanceColor) barrierInst.instanceColor.needsUpdate = true;
  barrierInst.computeBoundingSphere();
  group.add(barrierInst);

  // Shared materials for structures
  const steelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.32, metalness: 0.82 }));
  const concreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.85, metalness: 0.05 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.35, metalness: 0.75 }));
  const goldMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.24, metalness: 0.82 })
  );
  const glassRailMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      roughness: 0.15,
      metalness: 0.25,
      transparent: true,
      opacity: 0.5,
    })
  );

  // =========================================================================
  // 4. COMPOSITE START/FINISH GANTRY WITH ANIMATED RACING LIGHTS
  // =========================================================================
  const startCp = GRAND_PRIX_CHECKPOINTS[0];
  const gantry = new THREE.Group();
  gantry.position.set(startCp.x, GRAND_PRIX_DECK_Y + 0.1, startCp.z);
  gantry.rotation.y = startCp.heading;

  const pillarGeo = trackGeo(new THREE.BoxGeometry(1.15, 8.6, 1.5));
  const leftPillar = new THREE.Mesh(pillarGeo, steelMat);
  leftPillar.position.set(-10.8, 4.3, 0);
  const rightPillar = new THREE.Mesh(pillarGeo, steelMat);
  rightPillar.position.set(10.8, 4.3, 0);
  gantry.add(leftPillar, rightPillar);

  const bannerTex = createCheckeredBannerTexture('VEGA GRAND PRIX', 'LIVE 24/7 CHAMPIONSHIP CIRCUIT');
  disposableTex.push(bannerTex);
  const bannerMesh = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(23.0, 2.5, 1.25)),
    trackMat(new THREE.MeshStandardMaterial({ map: bannerTex, color: 0xffffff, roughness: 0.4, metalness: 0.2 }))
  );
  bannerMesh.position.set(0, 7.9, 0);
  gantry.add(bannerMesh);

  const startLightMats: THREE.MeshStandardMaterial[] = [];
  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.34, 12, 12));
  for (let i = 0; i < 5; i++) {
    const lMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x22c55e,
        emissive: 0x22c55e,
        emissiveIntensity: 1.0,
        roughness: 0.2,
      })
    );
    startLightMats.push(lMat);
    const bulb = new THREE.Mesh(bulbGeo, lMat);
    bulb.position.set((i - 2) * 1.5, 6.25, 0.75);
    gantry.add(bulb);
  }
  group.add(gantry);

  // =========================================================================
  // 5. PEDESTRIAN OVERPASS FOOTBRIDGE SPANNING MAIN STRAIGHT
  // =========================================================================
  const bridgeSample = sampleGrandPrixTrack(0.18);
  const overpass = new THREE.Group();
  overpass.position.set(bridgeSample.x, bridgeSample.y, bridgeSample.z);
  overpass.rotation.y = bridgeSample.heading;

  const bridgeSpanW = 24.4;
  const bridgeDeckY = 6.2;
  const bridgeDeck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bridgeSpanW, 0.42, 3.6)), concreteMat);
  bridgeDeck.position.set(0, bridgeDeckY, 0);
  overpass.add(bridgeDeck);

  for (const side of [-1, 1]) {
    const tower = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, bridgeDeckY + 1.8, 3.8)), steelMat);
    tower.position.set(side * (bridgeSpanW * 0.5 + 0.6), (bridgeDeckY + 1.8) * 0.5, 0);
    overpass.add(tower);

    // Glass viewing parapet walls so spectators can watch cars zoom right below!
    const glassRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(bridgeSpanW - 1.2, 1.15, 0.14)), glassRailMat);
    glassRail.position.set(0, bridgeDeckY + 0.78, side * 1.65);
    overpass.add(glassRail);
  }

  const overpassBannerTex = createCheckeredBannerTexture('VEGA SKY BRIDGE', 'SPECTATOR OVERPASS');
  disposableTex.push(overpassBannerTex);
  const overpassSign = new THREE.Mesh(
    trackGeo(new THREE.BoxGeometry(16.0, 1.45, 0.35)),
    trackMat(new THREE.MeshStandardMaterial({ map: overpassBannerTex, roughness: 0.35 }))
  );
  overpassSign.position.set(0, bridgeDeckY + 2.35, 0);
  overpass.add(overpassSign);
  group.add(overpass);

  // =========================================================================
  // 6. TWO PACKED GRANDSTANDS (SOUTH PIT COMPLEX + NORTH VIP) + 80 CHEERING FANS
  // =========================================================================
  const cheeringFans: CheeringFanRig[] = [];
  const fanTorsoGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.5, 0.22));
  const fanHeadGeo = trackGeo(new THREE.SphereGeometry(0.14, 8, 8));
  const fanArmGeo = trackGeo(new THREE.BoxGeometry(0.1, 0.36, 0.1));
  const flagPoleGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.85, 5));
  const flagClothGeo = trackGeo(new THREE.BoxGeometry(0.45, 0.28, 0.025));

  const fanShirtHexes = [0xef4444, 0xf59e0b, 0x0ea5e9, 0x10b981, 0xf43f5e, 0x8b5cf6, 0xfacc15, 0xffffff];
  const fanShirtMats = fanShirtHexes.map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.65 }))
  );
  const fanSkinMats = [0xf2c29b, 0xe0a57c, 0xc4865a, 0x9b6642].map((hex) =>
    trackMat(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.72 }))
  );
  const poleMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.4, metalness: 0.6 }));

  const addCheeringFan = (
    parent: THREE.Group,
    lx: number,
    ly: number,
    lz: number,
    facingYaw: number,
    seed: number,
    withFlag: boolean
  ) => {
    const fg = new THREE.Group();
    fg.position.set(lx, ly, lz);
    fg.rotation.y = facingYaw;

    const shirtMat = fanShirtMats[seed % fanShirtMats.length];
    const skinMat = fanSkinMats[seed % fanSkinMats.length];

    const torso = new THREE.Mesh(fanTorsoGeo, shirtMat);
    torso.position.y = 0.28;
    const head = new THREE.Mesh(fanHeadGeo, skinMat);
    head.position.y = 0.66;

    const leftArm = new THREE.Group();
    leftArm.position.set(-0.23, 0.46, 0);
    const lArmMesh = new THREE.Mesh(fanArmGeo, shirtMat);
    lArmMesh.position.y = 0.14;
    leftArm.add(lArmMesh);

    const rightArm = new THREE.Group();
    rightArm.position.set(0.23, 0.46, 0);
    const rArmMesh = new THREE.Mesh(fanArmGeo, shirtMat);
    rArmMesh.position.y = 0.14;
    rightArm.add(rArmMesh);

    if (withFlag) {
      const pole = new THREE.Mesh(flagPoleGeo, poleMat);
      pole.position.set(0, 0.52, 0.04);
      const cloth = new THREE.Mesh(flagClothGeo, fanShirtMats[(seed + 2) % fanShirtMats.length]);
      cloth.position.set(0.22, 0.78, 0.04);
      rightArm.add(pole, cloth);
    }

    fg.add(torso, head, leftArm, rightArm);
    parent.add(fg);

    cheeringFans.push({
      group: fg,
      baseY: ly,
      leftArm,
      rightArm,
      phase: seed * 0.71,
      cheerSpeed: 4.4 + (seed % 5) * 0.65,
    });
  };

  // --- 6A. South Pit Garage & Main Grandstand (48 cheering fans + 6 team garages) ---
  const southStand = new THREE.Group();
  southStand.position.set(GRAND_PRIX_PIT_LANE_POS.x, GRAND_PRIX_DECK_Y, GRAND_PRIX_PIT_LANE_POS.z - 6);
  const seatColors = [0xef4444, 0xf59e0b, 0x0ea5e9, 0x22c55e];

  const pitBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(46, 4.2, 10.5)), concreteMat);
  pitBase.position.set(0, 2.1, 0);
  southStand.add(pitBase);

  // 6 Colored Team Pit Garage Bays along the front face
  const garageColors = [0xdc2626, 0x0284c7, 0xf97316, 0x059669, 0x7c3aed, 0x1d4ed8];
  const garageDarkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }));
  for (let g = 0; g < 6; g++) {
    const gx = -18.5 + g * 7.4;
    const bay = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 2.8, 0.35)), garageDarkMat);
    bay.position.set(gx, 1.4, 5.22);
    const header = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(6.0, 0.55, 0.45)),
      trackMat(new THREE.MeshStandardMaterial({ color: garageColors[g], roughness: 0.35 }))
    );
    header.position.set(gx, 3.2, 5.26);
    southStand.add(bay, header);
  }

  for (let tier = 0; tier < 4; tier++) {
    const rowY = 4.6 + tier * 0.92;
    const rowZ = 3.3 - tier * 1.8;
    const rowMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(44, 0.85, 1.85)),
      trackMat(new THREE.MeshStandardMaterial({ color: seatColors[tier], roughness: 0.6, metalness: 0.12 }))
    );
    rowMesh.position.set(0, rowY, rowZ);
    southStand.add(rowMesh);

    // 12 cheering spectators per tier -> 48 fans in South Grandstand!
    for (let f = 0; f < 12; f++) {
      const fx = -19.5 + f * 3.55 + (tier % 2) * 0.7;
      addCheeringFan(southStand, fx, rowY + 0.45, rowZ + 0.12, 0, tier * 17 + f * 5 + 3, f % 3 === 0);
    }
  }

  const canopyS = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(47.5, 0.48, 12.2)), roofMat);
  canopyS.position.set(0, 9.8, 0.5);
  canopyS.rotation.x = 0.09;
  southStand.add(canopyS);
  for (let x = -20; x <= 20; x += 8) {
    const post = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.24, 0.28, 6.0, 8)), steelMat);
    post.position.set(x, 6.9, -4.3);
    southStand.add(post);
  }
  group.add(southStand);

  // --- 6B. North Sweeper VIP Grandstand (32 cheering fans facing northern chicane) ---
  const northStand = new THREE.Group();
  northStand.position.set(GRAND_PRIX_NORTH_STAND_POS.x, GRAND_PRIX_DECK_Y, GRAND_PRIX_NORTH_STAND_POS.z);
  northStand.rotation.y = Math.PI; // Faces north toward the North Overlook Crest straight!

  const northBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(34, 2.8, 8.6)), concreteMat);
  northBase.position.set(0, 1.4, 0);
  northStand.add(northBase);

  for (let tier = 0; tier < 3; tier++) {
    const rowY = 3.2 + tier * 0.92;
    const rowZ = 2.4 - tier * 1.85;
    const rowMesh = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(32, 0.84, 1.8)),
      trackMat(
        new THREE.MeshStandardMaterial({
          color: tier === 0 ? 0x0ea5e9 : tier === 1 ? 0x38bdf8 : 0xfacc15,
          roughness: 0.55,
        })
      )
    );
    rowMesh.position.set(0, rowY, rowZ);
    northStand.add(rowMesh);

    const count = tier === 2 ? 10 : 11; // 11 + 11 + 10 = 32 fans -> 80 total grandstand cheering fans!
    for (let f = 0; f < count; f++) {
      const fx = -14.2 + (f / Math.max(1, count - 1)) * 28.4;
      addCheeringFan(northStand, fx, rowY + 0.44, rowZ + 0.12, 0, 200 + tier * 23 + f * 7, f % 2 === 0);
    }
  }

  const canopyN = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(35.2, 0.42, 10.0)), roofMat);
  canopyN.position.set(0, 7.6, 0.2);
  canopyN.rotation.x = 0.08;
  northStand.add(canopyN);
  group.add(northStand);

  // =========================================================================
  // 7. FAN FESTIVAL VILLAGE, TROPHY PODIUM & ILLUMINATED TIMING TOWER
  // =========================================================================
  const fanVillage = new THREE.Group();
  fanVillage.position.set(GRAND_PRIX_FAN_VILLAGE_POS.x, GRAND_PRIX_DECK_Y, GRAND_PRIX_FAN_VILLAGE_POS.z);

  // Plaza paved deck
  const plazaMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.84 }));
  const plazaFloor = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(24, 25, 0.24, 24)), plazaMat);
  plazaFloor.position.y = 0.12;
  fanVillage.add(plazaFloor);

  // Giant Illuminated Race Timing Tower
  const towerBody = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.6, 15.5, 2.6)), roofMat);
  towerBody.position.set(-13, 7.75, -10);
  fanVillage.add(towerBody);
  const towerBars: THREE.MeshStandardMaterial[] = [];
  for (let b = 0; b < 5; b++) {
    const bMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: garageColors[b],
        emissive: garageColors[b],
        emissiveIntensity: 0.9,
        roughness: 0.2,
      })
    );
    towerBars.push(bMat);
    const bar = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.75, 0.72, 2.75)), bMat);
    bar.position.set(-13, 4.8 + b * 2.1, -10);
    fanVillage.add(bar);
  }

  // Winner's 1st / 2nd / 3rd Championship Trophy Podium Stage
  const podiumGroup = new THREE.Group();
  podiumGroup.position.set(0, 0.22, -6);
  const step1 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.2, 1.6, 2.4)), concreteMat);
  step1.position.set(0, 0.8, 0);
  const step2 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 1.15, 2.4)), concreteMat);
  step2.position.set(-3.2, 0.575, 0);
  const step3 = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(3.0, 0.8, 2.4)), concreteMat);
  step3.position.set(3.2, 0.4, 0);
  const trophyCup = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.45, 0.18, 0.95, 12)), goldMat);
  trophyCup.position.set(0, 2.08, 0);
  const podiumArch = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(10.6, 3.8, 0.45)), roofMat);
  podiumArch.position.set(0, 2.2, -1.55);
  const podiumBannerTex = createCheckeredBannerTexture('VEGA PODIUM', 'CHAMPIONSHIP WINNERS');
  disposableTex.push(podiumBannerTex);
  const podiumFace = new THREE.Mesh(
    trackGeo(new THREE.PlaneGeometry(9.8, 2.4)),
    trackMat(new THREE.MeshStandardMaterial({ map: podiumBannerTex, roughness: 0.4 }))
  );
  podiumFace.position.set(0, 2.4, -1.3);
  podiumGroup.add(step1, step2, step3, trophyCup, podiumArch, podiumFace);
  fanVillage.add(podiumGroup);

  // 3 Motorsport Festival Pavilions (Merch, Espresso Café, Drift Sim Tent)
  const pavilions = [
    { x: -12, z: 7, color: 0xe11d48, rotY: 0.45 },
    { x: 12, z: 6, color: 0x0284c7, rotY: -0.5 },
    { x: 11, z: -9, color: 0xf59e0b, rotY: -1.1 },
  ];
  for (const pv of pavilions) {
    const pg = new THREE.Group();
    pg.position.set(pv.x, 0.22, pv.z);
    pg.rotation.y = pv.rotY;
    const counter = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(6.4, 1.15, 2.2)), concreteMat);
    counter.position.set(0, 0.575, 0);
    const awning = new THREE.Mesh(
      trackGeo(new THREE.ConeGeometry(4.8, 1.85, 4)),
      trackMat(new THREE.MeshStandardMaterial({ color: pv.color, roughness: 0.55 }))
    );
    awning.rotation.y = Math.PI * 0.25;
    awning.position.set(0, 3.65, 0);
    for (const sx of [-2.8, 2.8]) {
      for (const sz of [-1.0, 1.0]) {
        const leg = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.08, 0.08, 2.8, 6)), steelMat);
        leg.position.set(sx, 1.4, sz);
        pg.add(leg);
      }
    }
    pg.add(counter, awning);
    fanVillage.add(pg);
  }
  group.add(fanVillage);

  // =========================================================================
  // 8. 28 ANIMATED EXPLORING / WALKING / SITTING PEOPLE ACROSS THE ISLAND!
  // =========================================================================
  const exploringPeople: ExploringPersonRig[] = [];
  const personLegGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.56, 0.15));
  const personArmGeo = trackGeo(new THREE.BoxGeometry(0.12, 0.44, 0.12));
  const pantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));

  const addExplorer = (
    mode: ExploringPersonRig['mode'],
    cx: number,
    cz: number,
    rx: number,
    rz: number,
    baseY: number,
    speed: number,
    seed: number
  ) => {
    const root = new THREE.Group();
    const shirtMat = fanShirtMats[seed % fanShirtMats.length];
    const skinMat = fanSkinMats[seed % fanSkinMats.length];

    const leftLeg = new THREE.Mesh(personLegGeo, pantsMat);
    leftLeg.position.set(-0.1, 0.28, 0);
    const rightLeg = new THREE.Mesh(personLegGeo, pantsMat);
    rightLeg.position.set(0.1, 0.28, 0);
    const torso = new THREE.Mesh(fanTorsoGeo, shirtMat);
    torso.position.y = 0.82;
    const head = new THREE.Mesh(fanHeadGeo, skinMat);
    head.position.y = 1.22;
    const leftArm = new THREE.Mesh(personArmGeo, shirtMat);
    leftArm.position.set(-0.24, 0.82, 0);
    const rightArm = new THREE.Mesh(personArmGeo, shirtMat);
    rightArm.position.set(0.24, 0.82, 0);

    root.add(leftLeg, rightLeg, torso, head, leftArm, rightArm);
    root.position.set(cx, baseY, cz);
    group.add(root);

    exploringPeople.push({
      root,
      leftLeg,
      rightLeg,
      rightArm,
      mode,
      cx,
      cz,
      rx,
      rz,
      baseY,
      speed,
      phase: seed * 1.13,
    });
  };

  // 14 visitors strolling & exploring around the Fan Festival Village & Trophy Podium
  for (let i = 0; i < 14; i++) {
    const ring = i < 7 ? 8.5 : 16.5;
    addExplorer(
      'walk_loop',
      GRAND_PRIX_FAN_VILLAGE_POS.x + ((i % 3) - 1) * 4.5,
      GRAND_PRIX_FAN_VILLAGE_POS.z + ((i % 2) - 0.5) * 4.0,
      ring * (0.75 + (i % 3) * 0.14),
      ring * (0.65 + ((i + 1) % 3) * 0.14),
      GRAND_PRIX_DECK_Y + 0.22,
      (i % 2 === 0 ? 1 : -1) * (0.24 + (i % 4) * 0.05),
      300 + i * 11
    );
  }

  // 8 motorsport fans walking along the Pit Lane Paddock & North VIP Promenade
  for (let i = 0; i < 8; i++) {
    const isNorth = i >= 4;
    const basePos = isNorth ? GRAND_PRIX_NORTH_STAND_POS : GRAND_PRIX_PIT_LANE_POS;
    addExplorer(
      'walk_line',
      basePos.x + ((i % 4) - 1.5) * 8.0,
      basePos.z + (isNorth ? -7.2 : 6.2),
      9.5,
      1.2,
      GRAND_PRIX_DECK_Y + 0.16,
      0.42 + (i % 3) * 0.12,
      400 + i * 13
    );
  }

  // 6 spectators strolling across the Pedestrian Overpass Footbridge watching cars zoom below!
  for (let i = 0; i < 6; i++) {
    const sideOffset = ((i - 2.5) / 2.5) * 8.5;
    const wx = bridgeSample.x + bridgeSample.nx * sideOffset;
    const wz = bridgeSample.z + bridgeSample.nz * sideOffset;
    addExplorer(
      'seated_cheer',
      wx,
      wz,
      0,
      0,
      bridgeSample.y + bridgeDeckY + 0.24,
      0.5,
      500 + i * 9
    );
  }

  // =========================================================================
  // 9. 8 LIVE ONGOING AI FORMULA / GT RACE CARS WITH HELMETED DRIVERS!
  // =========================================================================
  const tireMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.92 }));
  const rimMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.28, metalness: 0.8 }));
  const carbonMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.4 }));
  const wheelGeo = trackGeo(new THREE.CylinderGeometry(0.34, 0.34, 0.34, 14));
  wheelGeo.rotateZ(Math.PI * 0.5);
  const rimGeo = trackGeo(new THREE.CylinderGeometry(0.2, 0.2, 0.36, 10));
  rimGeo.rotateZ(Math.PI * 0.5);

  const buildAiRaceCar = (spec: GrandPrixAiRacerSpec): AiRaceCarRig => {
    const root = new THREE.Group();
    root.name = `VegaGpAiCar_${spec.number}`;

    const primaryMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.primaryHex, roughness: 0.22, metalness: 0.58 })
    );
    const accentMat = trackMat(
      new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.28, metalness: 0.45 })
    );
    const tailLightMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xef4444,
        emissive: 0xdc2626,
        emissiveIntensity: 1.4,
        roughness: 0.2,
      })
    );

    // Aerodynamic floorplank & monocoque fuselage
    const floor = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.75, 0.14, 4.4)), carbonMat);
    floor.position.set(0, 0.24, 0);
    const monocoque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.06, 0.52, 3.6)), primaryMat);
    monocoque.position.set(0, 0.54, 0.1);
    const nose = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.28, 1.35)), primaryMat);
    nose.position.set(0, 0.42, 2.25);
    const frontWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.05, 0.09, 0.52)), accentMat);
    frontWing.position.set(0, 0.22, 2.68);
    const sidePodL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.44, 1.95)), primaryMat);
    sidePodL.position.set(-0.76, 0.48, -0.2);
    const sidePodR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.54, 0.44, 1.95)), primaryMat);
    sidePodR.position.set(0.76, 0.48, -0.2);
    const engineCover = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.58, 0.58, 1.65)), accentMat);
    engineCover.position.set(0, 0.88, -0.82);

    // Rear GT/Formula Wing + glowing rain light
    const rearWing = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.96, 0.12, 0.46)), accentMat);
    rearWing.position.set(0, 1.18, -2.18);
    const wingStrutL = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.34)), carbonMat);
    wingStrutL.position.set(-0.78, 0.82, -2.16);
    const wingStrutR = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.08, 0.72, 0.34)), carbonMat);
    wingStrutR.position.set(0.78, 0.82, -2.16);
    const rainLight = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.22, 0.08)), tailLightMat);
    rainLight.position.set(0, 0.46, -2.28);

    // Cockpit Halo bar
    const halo = new THREE.Mesh(trackGeo(new THREE.TorusGeometry(0.38, 0.04, 6, 14, Math.PI)), carbonMat);
    halo.rotation.x = Math.PI * 0.5;
    halo.position.set(0, 0.88, 0.25);

    root.add(
      floor,
      monocoque,
      nose,
      frontWing,
      sidePodL,
      sidePodR,
      engineCover,
      rearWing,
      wingStrutL,
      wingStrutR,
      rainLight,
      halo
    );

    // 4 Wide Racing Slick Wheels
    const wheels: THREE.Object3D[] = [];
    for (const [wx, wz] of [
      [-0.98, 1.56],
      [0.98, 1.56],
      [-1.02, -1.48],
      [1.02, -1.48],
    ]) {
      const wg = new THREE.Group();
      wg.position.set(wx, 0.34, wz);
      wg.add(new THREE.Mesh(wheelGeo, tireMat), new THREE.Mesh(rimGeo, rimMat));
      root.add(wg);
      wheels.push(wg);
    }

    // Helmeted Animated Racing Driver inside cockpit!
    const driver = buildVehicleRiderFigure(spec.number * 19 + 5, 'driving', true, 0.86, spec.helmetHex);
    driver.group.position.set(0, 0.54, 0.08);
    root.add(driver.group);

    if (!isSoftwareGl) {
      monocoque.castShadow = true;
    }

    group.add(root);
    return { root, wheels, driver, tailLightMat };
  };

  const aiCarRigs: AiRaceCarRig[] = GRAND_PRIX_AI_RACERS.map((spec) => buildAiRaceCar(spec));

  // =========================================================================
  // 10. 6 COLOR-REACTIVE CHECKPOINT ARCHES
  // =========================================================================
  const checkpointMats: THREE.MeshStandardMaterial[] = [];
  for (const cp of GRAND_PRIX_CHECKPOINTS) {
    if (cp.index === 0) {
      checkpointMats.push(startLightMats[0]);
      continue;
    }
    const archGroup = new THREE.Group();
    archGroup.position.set(cp.x, GRAND_PRIX_DECK_Y + 0.1, cp.z);
    archGroup.rotation.y = cp.heading;

    const cpMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: 0x0284c7,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        metalness: 0.5,
      })
    );
    checkpointMats.push(cpMat);

    const postL = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.6, 10)), steelMat);
    postL.position.set(-10.4, 3.3, 0);
    const postR = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, 6.6, 10)), steelMat);
    postR.position.set(10.4, 3.3, 0);
    const beam = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(21.4, 0.65, 0.7)), cpMat);
    beam.position.set(0, 6.6, 0);
    archGroup.add(postL, postR, beam);
    group.add(archGroup);
  }

  // =========================================================================
  // 11. 4 GLOWING NITRO BOOST PADS
  // =========================================================================
  const boostTex = createBoostChevronTexture();
  disposableTex.push(boostTex);
  const boostMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: boostTex,
      color: 0xffffff,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.85,
      roughness: 0.2,
      metalness: 0.35,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const boostGeo = trackGeo(new THREE.PlaneGeometry(5.8, 10.8));
  for (const pad of GRAND_PRIX_BOOST_PADS) {
    const s = sampleGrandPrixTrack(pad.t);
    const padMesh = new THREE.Mesh(boostGeo, boostMat);
    padMesh.rotation.x = -Math.PI * 0.5;
    padMesh.rotation.z = -pad.heading;
    padMesh.position.set(pad.x, s.y + 0.16, pad.z);
    group.add(padMesh);
  }

  // =========================================================================
  // 12. 3 WALKABLE / DRIVABLE STUNT LAUNCH RAMPS
  // =========================================================================
  const rampDeckMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45, metalness: 0.35 })
  );
  const rampSideMat = trackMat(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.65 })
  );
  const rampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.9,
      roughness: 0.25,
    })
  );

  for (const ramp of GRAND_PRIX_STUNT_RAMPS) {
    const rGroup = new THREE.Group();
    rGroup.position.set(ramp.x, GRAND_PRIX_DECK_Y, ramp.z);
    rGroup.rotation.y = ramp.heading;

    const shape = new THREE.Shape();
    const halfL = ramp.length * 0.5;
    shape.moveTo(-halfL, 0);
    shape.lineTo(halfL, 0);
    shape.lineTo(halfL, ramp.height);
    const curveSteps = 8;
    for (let k = curveSteps - 1; k >= 0; k--) {
      const f = k / curveSteps;
      const zLocal = -halfL + f * ramp.length;
      const yLocal = Math.pow(f, 1.25) * ramp.height;
      shape.lineTo(zLocal, yLocal);
    }
    shape.closePath();

    const extrudeGeo = trackGeo(
      new THREE.ExtrudeGeometry(shape, { depth: ramp.width, bevelEnabled: false })
    );
    extrudeGeo.translate(0, 0, -ramp.width * 0.5);
    extrudeGeo.rotateY(-Math.PI * 0.5);
    const wedge = new THREE.Mesh(extrudeGeo, rampDeckMat);
    wedge.castShadow = !isSoftwareGl;
    wedge.receiveShadow = !isSoftwareGl;
    rGroup.add(wedge);

    const sideRailGeo = trackGeo(new THREE.BoxGeometry(0.42, ramp.height * 0.55, ramp.length * 0.96));
    const railL = new THREE.Mesh(sideRailGeo, rampSideMat);
    railL.position.set(-ramp.width * 0.5 - 0.18, ramp.height * 0.28, 0);
    const railR = new THREE.Mesh(sideRailGeo, rampSideMat);
    railR.position.set(ramp.width * 0.5 + 0.18, ramp.height * 0.28, 0);
    const lipBeacon = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(ramp.width + 0.4, 0.28, 0.45)),
      rampGlowMat
    );
    lipBeacon.position.set(0, ramp.height + 0.1, halfL - 0.2);

    rGroup.add(railL, railR, lipBeacon);
    group.add(rGroup);
  }

  return {
    group,
    update(elapsed: number, raceState: GrandPrixRaceState, aiRacers?: readonly GrandPrixAiRacerState[]) {
      // 1. Boost pad chevron scroll & Timing Tower pulse
      boostTex.offset.y = -(elapsed * 1.45) % 1;
      boostMat.emissiveIntensity = 0.72 + Math.sin(elapsed * 5.2) * 0.22;
      for (let b = 0; b < towerBars.length; b++) {
        towerBars[b].emissiveIntensity = 0.75 + Math.sin(elapsed * 3.8 + b * 0.9) * 0.35;
      }

      // 2. Sync all 8 ongoing live AI race cars!
      if (aiRacers) {
        for (let i = 0; i < aiCarRigs.length && i < aiRacers.length; i++) {
          const rig = aiCarRigs[i];
          const r = aiRacers[i];
          rig.root.position.set(r.x, r.y, r.z);
          rig.root.rotation.set(0, r.heading, -r.bankRad * 0.65, 'YXZ');
          for (let w = 0; w < rig.wheels.length; w++) {
            rig.wheels[w].rotation.x = r.wheelSpin;
          }
          rig.tailLightMat.emissiveIntensity = r.overtaking
            ? 2.2
            : 1.1 + Math.sin(elapsed * 9 + i) * 0.4;
          rig.driver.update(elapsed, Math.max(0.8, r.speedKmh / 140));
        }
      }

      // 3. Animate 80 cheering grandstand fans jumping & waving team flags!
      for (let i = 0; i < cheeringFans.length; i++) {
        const fan = cheeringFans[i];
        const t = elapsed * fan.cheerSpeed + fan.phase;
        const jump = Math.abs(Math.sin(t * 0.75)) * 0.26;
        fan.group.position.y = fan.baseY + jump;
        fan.rightArm.rotation.z = 0.25 + Math.sin(t * 1.3) * 0.55;
        fan.leftArm.rotation.z = -0.25 - Math.cos(t * 1.15) * 0.45;
      }

      // 4. Animate 28 exploring / walking / cheering visitors across Fan Village, Paddock & Overpass!
      for (let i = 0; i < exploringPeople.length; i++) {
        const p = exploringPeople[i];
        const t = elapsed * p.speed + p.phase;
        if (p.mode === 'walk_loop') {
          const x = p.cx + Math.cos(t) * p.rx;
          const z = p.cz + Math.sin(t) * p.rz;
          p.root.position.set(x, p.baseY, z);
          p.root.rotation.y = Math.atan2(-Math.sin(t) * p.rx * p.speed, Math.cos(t) * p.rz * p.speed);
          const stride = Math.sin(elapsed * 6.2 + p.phase) * 0.52;
          p.leftLeg.rotation.x = stride;
          p.rightLeg.rotation.x = -stride;
          p.rightArm.rotation.x = -stride * 0.7;
        } else if (p.mode === 'walk_line') {
          const wave = Math.sin(t);
          const dir = Math.cos(t) >= 0 ? 1 : -1;
          p.root.position.set(p.cx + wave * p.rx, p.baseY, p.cz + Math.cos(t * 0.5) * p.rz);
          p.root.rotation.y = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
          const stride = Math.sin(elapsed * 6.0 + p.phase) * 0.48;
          p.leftLeg.rotation.x = stride;
          p.rightLeg.rotation.x = -stride;
          p.rightArm.rotation.x = -stride * 0.65;
        } else {
          // Overpass spectators leaning/cheering as race cars zoom right below!
          p.root.position.y = p.baseY + Math.abs(Math.sin(elapsed * 4.5 + p.phase)) * 0.14;
          p.rightArm.rotation.x = -2.35;
          p.rightArm.rotation.z = 0.25 + Math.sin(elapsed * 6.2 + p.phase) * 0.38;
        }
      }

      // 5. Start gantry lights (green live race active!)
      for (let i = 0; i < startLightMats.length; i++) {
        if (raceState.raceActive || (aiRacers && aiRacers.length > 0)) {
          startLightMats[i].color.setHex(0x22c55e);
          startLightMats[i].emissive.setHex(0x22c55e);
          startLightMats[i].emissiveIntensity = 0.9 + Math.sin(elapsed * 4 + i * 0.5) * 0.18;
        } else {
          const lit = Math.floor(elapsed * 2.2) % 6 > i;
          startLightMats[i].color.setHex(lit ? 0xef4444 : 0x451a1a);
          startLightMats[i].emissive.setHex(lit ? 0xef4444 : 0x000000);
          startLightMats[i].emissiveIntensity = lit ? 1.05 : 0.1;
        }
      }

      // 6. Highlight next active checkpoint arch in bright gold
      for (let i = 1; i < checkpointMats.length; i++) {
        const mat = checkpointMats[i];
        const isNext = raceState.nextCheckpointIndex === i;
        const isPassed = raceState.raceActive && i < raceState.nextCheckpointIndex;
        if (isNext) {
          mat.color.setHex(0xfacc15);
          mat.emissive.setHex(0xf59e0b);
          mat.emissiveIntensity = 0.85 + Math.sin(elapsed * 6.0) * 0.25;
        } else if (isPassed) {
          mat.color.setHex(0x34d399);
          mat.emissive.setHex(0x10b981);
          mat.emissiveIntensity = 0.55;
        } else {
          mat.color.setHex(0x38bdf8);
          mat.emissive.setHex(0x0284c7);
          mat.emissiveIntensity = 0.35;
        }
      }
    },
    dispose() {
      disposableGeos.forEach((g) => g.dispose());
      disposableMats.forEach((m) => m.dispose());
      disposableTex.forEach((t) => t.dispose());
    },
  };
}
