import * as THREE from 'three';
import {
  sampleCanalCrossSection,
  type CanalDistrictConfig,
} from '../game/japaneseCanalDistrict';
import {
  SAKURA_EXPRESS_TRAIN_SPECS,
  SAKURA_JOINED_TUNNEL,
  createInitialSakuraMultiTrainStates,
  stepSakuraMultiTrains,
  type SakuraExpressStyle,
  type SakuraExpressTrainState,
  type SakuraMultiTrainsSummary,
} from '../game/sakuraMultiTrains';

export interface SakuraMultiTrainsWorldHandle {
  group: THREE.Group;
  update: (
    dt: number,
    elapsed: number,
    cfg: CanalDistrictConfig
  ) => SakuraMultiTrainsSummary;
  dispose: () => void;
}

function createTunnelPlaqueTexture(
  title: string,
  subtitle: string
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 144;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 768, 144);
  grad.addColorStop(0, '#181426');
  grad.addColorStop(0.5, '#261e3d');
  grad.addColorStop(1, '#181426');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 144);

  ctx.strokeStyle = '#f9a8d4';
  ctx.lineWidth = 6;
  ctx.strokeRect(5, 5, 758, 134);
  ctx.strokeStyle = '#38bdf8';
  ctx.lineWidth = 2;
  ctx.strokeRect(13, 13, 742, 118);

  ctx.fillStyle = '#fff7ed';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, 52);

  ctx.fillStyle = '#fbcfe8';
  ctx.font = '700 20px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 384, 102);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSeatedTrainPassenger(
  shirtHex: number,
  track: <T extends { dispose: () => void }>(x: T) => T
): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.32, 0.42, 0.24)),
    track(new THREE.MeshStandardMaterial({ color: shirtHex, roughness: 0.72 }))
  );
  body.position.y = 0.22;
  const head = new THREE.Mesh(
    track(new THREE.SphereGeometry(0.13, 8, 8)),
    track(new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.65 }))
  );
  head.position.y = 0.56;
  g.add(body, head);
  return g;
}

/**
 * Builds one of the 3 distinct world-class 3-car express trains:
 * 1. Indian Express (Vande Bharat / Rajdhani Saffron-White-Navy)
 * 2. Maglev Bullet (L0-Series Pearl-Cobalt + Glowing Cyan Levitation Coils)
 * 3. Japanese Shinkansen (E5 Emerald-Snow-Sakura Pink Duckbill Bullet)
 */
function buildStyledExpressTrain(
  style: SakuraExpressStyle,
  track: <T extends { dispose: () => void }>(x: T) => T
): THREE.Group {
  const root = new THREE.Group();
  root.name = `sakura_train_${style}`;

  const palette =
    style === 'indian_express'
      ? {
          body: 0xf8fafc,
          roof: 0xea580c, // Iconic Vande Bharat saffron-orange upper band
          stripe: 0x1d4ed8, // Royal Indian Railways navy waist band
          accent: 0x16a34a, // Tricolor emerald accent
          nose: 0xf97316,
          headlight: 0xfef08a,
          glowHex: 0xfb923c,
        }
      : style === 'maglev_express'
        ? {
            body: 0xf8fafc,
            roof: 0x0284c7, // Sleek cobalt aero shell
            stripe: 0x06b6d4, // Glowing cyan maglev ribbon
            accent: 0x38bdf8,
            nose: 0xe0f2fe,
            headlight: 0x67e8f9,
            glowHex: 0x22d3ee,
          }
        : {
            body: 0xf8fafc,
            roof: 0x0f766e, // Iconic E5 Shinkansen emerald-teal upper shell
            stripe: 0xec4899, // Vivid sakura-pink racing stripe
            accent: 0xf9a8d4,
            nose: 0x0d9488,
            headlight: 0xfff7ed,
            glowHex: 0xf472b6,
          };

  const bodyMat = track(
    new THREE.MeshStandardMaterial({ color: palette.body, roughness: 0.28, metalness: 0.28 })
  );
  const roofMat = track(
    new THREE.MeshStandardMaterial({ color: palette.roof, roughness: 0.3, metalness: 0.35 })
  );
  const stripeMat = track(
    new THREE.MeshStandardMaterial({ color: palette.stripe, roughness: 0.32, metalness: 0.25 })
  );
  const accentMat = track(
    new THREE.MeshStandardMaterial({ color: palette.accent, roughness: 0.35, metalness: 0.2 })
  );
  const noseMat = track(
    new THREE.MeshStandardMaterial({ color: palette.nose, roughness: 0.22, metalness: 0.42 })
  );
  const glassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      emissive: 0xfef3c7,
      emissiveIntensity: 0.42,
      roughness: 0.14,
      metalness: 0.55,
      transparent: true,
      opacity: 0.72,
    })
  );
  const bogieMat = track(
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6, metalness: 0.5 })
  );
  const headlampMat = track(
    new THREE.MeshStandardMaterial({
      color: palette.headlight,
      emissive: palette.headlight,
      emissiveIntensity: 2.2,
    })
  );
  const tailLampMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xef4444,
      emissive: 0xef4444,
      emissiveIntensity: 1.8,
    })
  );
  const maglevCoilMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.4,
      roughness: 0.15,
    })
  );

  const carLen = 9.4;
  const carGap = 0.55;
  const carW = 2.55;
  const carH = 2.85;
  const shirtColors = [0xf59e0b, 0x38bdf8, 0xf472b6, 0x34d399, 0xa78bfa, 0xfb7185];

  for (let c = 0; c < 3; c++) {
    const carGroup = new THREE.Group();
    const cz = (1 - c) * (carLen + carGap);
    carGroup.position.set(0, 0, cz);

    // Lower body hull
    const lowerHull = new THREE.Mesh(
      track(new THREE.BoxGeometry(carW, carH * 0.62, carLen)),
      bodyMat
    );
    lowerHull.position.y = 0.52 + carH * 0.31;
    carGroup.add(lowerHull);

    // Sculpted upper roof crown
    const upperRoof = new THREE.Mesh(
      track(new THREE.BoxGeometry(carW * 0.92, carH * 0.38, carLen * 0.98)),
      roofMat
    );
    upperRoof.position.y = 0.52 + carH * 0.79;
    carGroup.add(upperRoof);

    // Livery stripes along both sides
    for (const side of [-1, 1]) {
      const mainStripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.06, 0.32, carLen + 0.04)),
        stripeMat
      );
      mainStripe.position.set(side * (carW * 0.5 + 0.01), 1.32, 0);
      carGroup.add(mainStripe);

      const trimStripe = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.06, 0.12, carLen + 0.04)),
        accentMat
      );
      trimStripe.position.set(side * (carW * 0.5 + 0.015), 1.06, 0);
      carGroup.add(trimStripe);

      // Panoramic cabin window ribbon
      const winBand = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.07, 0.82, carLen * 0.84)),
        glassMat
      );
      winBand.position.set(side * (carW * 0.5 + 0.015), 2.02, 0);
      carGroup.add(winBand);
    }

    // Visible seated passengers inside the warmly lit cabin!
    for (let p = 0; p < 3; p++) {
      const pz = -2.8 + p * 2.8;
      const side = (c + p) % 2 === 0 ? -0.62 : 0.62;
      const pax = buildSeatedTrainPassenger(shirtColors[(c * 3 + p) % shirtColors.length], track);
      pax.position.set(side, 1.52, pz);
      carGroup.add(pax);
    }

    // Undercarriage: Maglev glowing levitation skirts vs Wheel Bogies
    if (style === 'maglev_express') {
      for (const side of [-1, 1]) {
        const hoverSkirt = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.26, 0.34, carLen * 0.92)),
          maglevCoilMat
        );
        hoverSkirt.position.set(side * 1.05, 0.24, 0);
        carGroup.add(hoverSkirt);
      }
      const underGlow = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.7, 0.14, carLen * 0.88)),
        maglevCoilMat
      );
      underGlow.position.set(0, 0.14, 0);
      carGroup.add(underGlow);
    } else {
      for (const bz of [-2.8, 2.8]) {
        const bogie = new THREE.Mesh(
          track(new THREE.BoxGeometry(2.15, 0.52, 2.1)),
          bogieMat
        );
        bogie.position.set(0, 0.28, bz);
        carGroup.add(bogie);
      }
    }

    // Indian Express rooftop pantograph on center car
    if (style === 'indian_express' && c === 1) {
      const pantoBase = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.2, 0.18, 1.8)),
        bogieMat
      );
      pantoBase.position.y = 3.45;
      const pantoArmA = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.1, 0.95, 0.1)),
        bogieMat
      );
      pantoArmA.position.set(0, 3.85, -0.35);
      pantoArmA.rotation.x = 0.48;
      const pantoArmB = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.1, 0.95, 0.1)),
        bogieMat
      );
      pantoArmB.position.set(0, 3.85, 0.35);
      pantoArmB.rotation.x = -0.48;
      const pantoBar = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.65, 0.1, 0.18)),
        bogieMat
      );
      pantoBar.position.set(0, 4.25, 0);
      carGroup.add(pantoBase, pantoArmA, pantoArmB, pantoBar);
    }

    // Aerodynamic Nose Cones on Front (c === 0) and Rear (c === 2) cars
    if (c === 0 || c === 2) {
      const endSign = c === 0 ? 1 : -1;
      const noseLen = style === 'maglev_express' ? 4.4 : style === 'japanese_shinkansen' ? 3.8 : 2.5;
      const noseGeo = track(new THREE.ConeGeometry(carW * 0.54, noseLen, 6));
      noseGeo.rotateX(endSign > 0 ? Math.PI * 0.5 : -Math.PI * 0.5);
      const nose = new THREE.Mesh(noseGeo, noseMat);
      nose.scale.set(1.0, 0.82, 1.0);
      nose.position.set(0, 1.48, endSign * (carLen * 0.5 + noseLen * 0.44));
      carGroup.add(nose);

      // Sleek cockpit windshield
      const cockpit = new THREE.Mesh(
        track(new THREE.BoxGeometry(carW * 0.72, 0.65, 1.15)),
        glassMat
      );
      cockpit.position.set(0, 2.38, endSign * (carLen * 0.5 + 0.45));
      cockpit.rotation.x = endSign * 0.35;
      carGroup.add(cockpit);

      // Headlamps / Tail lamps
      for (const side of [-0.65, 0.65]) {
        const lamp = new THREE.Mesh(
          track(new THREE.SphereGeometry(0.18, 8, 8)),
          c === 0 ? headlampMat : tailLampMat
        );
        lamp.position.set(side, 1.18, endSign * (carLen * 0.5 + noseLen * 0.58));
        carGroup.add(lamp);
      }
    }

    // Flexible gangway bellows connecting cars
    if (c < 2) {
      const bellows = new THREE.Mesh(
        track(new THREE.BoxGeometry(carW * 0.78, carH * 0.8, carGap + 0.14)),
        bogieMat
      );
      bellows.position.set(0, 1.75, -(carLen * 0.5 + carGap * 0.5));
      carGroup.add(bellows);
    }

    root.add(carGroup);
  }

  return root;
}

/**
 * Builds:
 * 1) The Parallel Track 2 + Glowing Cyan Maglev Guideway along the entire 220m Sakura Canal East Bank
 * 2) The JOINED & EXPANDED Sakura Grand Tunnel (localZ = +48..+108, length 60m) unifying the canal arch,
 *    Track 1 (DL-402 World Train + Indian Express) and Track 2 (Maglev + Japanese Shinkansen)
 *    with wide open pass-through portals on both ends and glowing interior ceiling arches!
 * 3) All 3 Live Simultaneous Express Trains (Indian Express, Maglev Aero, Japanese Shinkansen)!
 */
export function buildSakuraMultiTrainsWorld(
  cfg: CanalDistrictConfig
): SakuraMultiTrainsWorldHandle {
  const root = new THREE.Group();
  root.name = 'sakura_joined_tunnel_and_multi_trains';

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  const railTopY = cfg.deckY + 0.32;
  const track2Extra = SAKURA_JOINED_TUNNEL.track2ExtraOffsetN;

  // Materials for Parallel Express/Maglev Track & Joined Expanded Sakura Grand Tunnel
  const stoneTunnelMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b3848, roughness: 0.78, metalness: 0.12 })
  );
  const stoneTrimMat = track(
    new THREE.MeshStandardMaterial({ color: 0xd6cfc4, roughness: 0.62, metalness: 0.14 })
  );
  const innerVaultMat = track(
    new THREE.MeshStandardMaterial({ color: 0x222030, roughness: 0.72, metalness: 0.15 })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.24, metalness: 0.88 })
  );
  const ballastMat = track(
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.9, metalness: 0.05 })
  );
  const maglevStripMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 2.0,
      roughness: 0.18,
    })
  );
  const sakuraArchLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfce7f3,
      emissive: 0xf472b6,
      emissiveIntensity: 1.85,
      roughness: 0.2,
    })
  );
  const warmGoldLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    })
  );

  // -------------------------------------------------------------------------
  // 1. PARALLEL TRACK 2 + GLOWING CYAN MAGLEV GUIDEWAY (full 220m canal length)
  // -------------------------------------------------------------------------
  const halfLen = cfg.canalLength * 0.5;
  const trackSteps = 46;
  const segLen = cfg.canalLength / trackSteps;
  const bedGeo = track(new THREE.BoxGeometry(3.5, 0.26, segLen + 0.35));
  const railGeo = track(new THREE.BoxGeometry(0.14, 0.15, segLen + 0.35));
  const coilGeo = track(new THREE.BoxGeometry(0.28, 0.09, segLen * 0.76));

  for (let i = 0; i < trackSteps; i++) {
    const lz = -halfLen + (i + 0.5) * segLen;
    const cs = sampleCanalCrossSection(lz, cfg);
    const n2 = cs.trackOffsetN + track2Extra;
    const wx = cs.center.x + cs.center.nx * n2;
    const wz = cs.center.z + cs.center.nz * n2;

    const seg = new THREE.Group();
    seg.position.set(wx, cfg.deckY, wz);
    seg.rotation.y = cs.center.heading;

    const bed = new THREE.Mesh(bedGeo, ballastMat);
    bed.position.y = 0.13;
    seg.add(bed);

    for (const side of [-0.75, 0.75]) {
      const r = new THREE.Mesh(railGeo, steelMat);
      r.position.set(side, 0.31, 0);
      seg.add(r);
    }

    // Glowing cyan Maglev induction levitation strip down the center of Track 2
    const coil = new THREE.Mesh(coilGeo, maglevStripMat);
    coil.position.set(0, 0.28, 0);
    seg.add(coil);

    root.add(seg);
  }

  // -------------------------------------------------------------------------
  // 2. JOINED & EXPANDED SAKURA GRAND TUNNEL (localZ = +48..+108, 60m long)
  //    Unifies the Canal Masonry Arch + Track 1 (DL-402) + Track 2 (Maglev/Shinkansen)
  //    into ONE continuous wide architectural tunnel with open pass-through portals!
  // -------------------------------------------------------------------------
  const tunStart = SAKURA_JOINED_TUNNEL.startLocalZ;
  const tunEnd = SAKURA_JOINED_TUNNEL.endLocalZ;
  const tunSteps = 12;
  const tunSegLen = (tunEnd - tunStart) / tunSteps;
  const tunH = SAKURA_JOINED_TUNNEL.tunnelInnerHeightM; // 7.4m clear headroom for DL-402 & pantographs!

  const roofGeo = track(new THREE.BoxGeometry(11.6, 1.35, tunSegLen + 0.45));
  const pierGeo = track(new THREE.BoxGeometry(1.15, tunH, tunSegLen + 0.45));
  const dividerPierGeo = track(new THREE.BoxGeometry(0.65, tunH, tunSegLen * 0.45));
  const archLightGeo = track(new THREE.TorusGeometry(4.6, 0.16, 8, 20, Math.PI));

  for (let i = 0; i < tunSteps; i++) {
    const lz = tunStart + (i + 0.5) * tunSegLen;
    const cs = sampleCanalCrossSection(lz, cfg);
    // Center the joined dual-track railway tunnel gallery right between Track 1 & Track 2
    const railMidN = cs.trackOffsetN + track2Extra * 0.5;
    const wx = cs.center.x + cs.center.nx * railMidN;
    const wz = cs.center.z + cs.center.nz * railMidN;

    const bay = new THREE.Group();
    bay.position.set(wx, cfg.deckY, wz);
    bay.rotation.y = cs.center.heading;

    // Continuous masonry tunnel roof uniting the canal edge wall & outer railway wall
    const roof = new THREE.Mesh(roofGeo, stoneTunnelMat);
    roof.position.set(0, tunH + 0.65, 0);
    bay.add(roof);

    // West Joining Bridge Roof Slab connecting directly to the Sakura Canal Arch masonry!
    const canalJoinSpan = Math.max(3.5, cs.trackOffsetN - cs.outerTopHalfW + 3.2);
    const joinSlab = new THREE.Mesh(
      track(new THREE.BoxGeometry(canalJoinSpan, 1.35, tunSegLen + 0.45)),
      stoneTunnelMat
    );
    joinSlab.position.set(-5.8 - canalJoinSpan * 0.5 + 0.5, tunH + 0.65, 0);
    bay.add(joinSlab);

    // Outer East & Inner West stone piers (open archways along inner side so canal view gleams through!)
    const eastWall = new THREE.Mesh(pierGeo, stoneTunnelMat);
    eastWall.position.set(5.35, tunH * 0.5, 0);
    bay.add(eastWall);

    const westPier = new THREE.Mesh(dividerPierGeo, stoneTrimMat);
    westPier.position.set(-5.35, tunH * 0.5, 0);
    bay.add(westPier);

    // Subtle interior liner ceiling + illuminated sakura-pink & cyan tunnel light ribs!
    const innerLiner = new THREE.Mesh(
      track(new THREE.BoxGeometry(9.6, 0.22, tunSegLen + 0.3)),
      innerVaultMat
    );
    innerLiner.position.set(0, tunH - 0.08, 0);
    bay.add(innerLiner);

    if (i % 2 === 0) {
      const glowArch = new THREE.Mesh(
        archLightGeo,
        i % 4 === 0 ? sakuraArchLightMat : maglevStripMat
      );
      glowArch.position.set(0, 2.55, 0);
      bay.add(glowArch);
    }

    // Trackside warm gold lantern strips inside the joined tunnel
    const sideLamp = new THREE.Mesh(
      track(new THREE.BoxGeometry(0.18, 0.24, tunSegLen * 0.6)),
      warmGoldLightMat
    );
    sideLamp.position.set(4.72, 4.1, 0);
    bay.add(sideLamp);

    root.add(bay);
  }

  // Monumental Joined Portals at BOTH South Entrance (localZ = 48) and North Exit (localZ = 108)
  const portalPlaqueTex = track(
    createTunnelPlaqueTexture(
      'SAKURA GRAND TUNNEL · JOINED DUAL-TRACK',
      'DL-402 WORLD TRAIN · INDIAN EXPRESS · MAGLEV · SHINKANSEN'
    )
  );
  const portalPlaqueMat = track(
    new THREE.MeshBasicMaterial({ map: portalPlaqueTex, side: THREE.DoubleSide })
  );

  for (const portalZ of [tunStart, tunEnd]) {
    const csP = sampleCanalCrossSection(portalZ, cfg);
    const railMidN = csP.trackOffsetN + track2Extra * 0.5;
    const pGroup = new THREE.Group();
    pGroup.position.set(
      csP.center.x + csP.center.nx * railMidN,
      cfg.deckY,
      csP.center.z + csP.center.nz * railMidN
    );
    pGroup.rotation.y = csP.center.heading + (portalZ === tunStart ? Math.PI : 0);

    // Grand stone portal facade spanning both tracks
    const topEntablature = new THREE.Mesh(
      track(new THREE.BoxGeometry(13.4, 2.4, 1.55)),
      stoneTrimMat
    );
    topEntablature.position.set(0, tunH + 1.15, 0);
    pGroup.add(topEntablature);

    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(
        track(new THREE.BoxGeometry(1.45, tunH + 2.1, 1.75)),
        stoneTrimMat
      );
      col.position.set(side * 5.95, (tunH + 2.1) * 0.5, 0);
      pGroup.add(col);
    }

    // Glowing portal halo ring
    const halo = new THREE.Mesh(
      track(new THREE.TorusGeometry(5.1, 0.2, 10, 26, Math.PI)),
      sakuraArchLightMat
    );
    halo.position.set(0, 2.45, 0.85);
    pGroup.add(halo);

    // Bilingual Portal Sign Plaque
    const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(10.8, 2.0)), portalPlaqueMat);
    plaque.position.set(0, tunH + 1.18, 0.86);
    pGroup.add(plaque);

    root.add(pGroup);
  }

  // -------------------------------------------------------------------------
  // 3. THREE SIMULTANEOUS ICONIC EXPRESS TRAINS (Indian + Maglev + Shinkansen)
  // -------------------------------------------------------------------------
  const trainStates: SakuraExpressTrainState[] = createInitialSakuraMultiTrainStates();
  const trainGroups: THREE.Group[] = SAKURA_EXPRESS_TRAIN_SPECS.map((spec) => {
    const g = buildStyledExpressTrain(spec.style, track);
    root.add(g);
    return g;
  });

  const syncTrainMeshes = (activeCfg: CanalDistrictConfig, elapsed: number) => {
    const baseRailY = activeCfg.deckY + 0.32;
    for (let i = 0; i < trainStates.length; i++) {
      const st = trainStates[i];
      const grp = trainGroups[i];
      const cs = sampleCanalCrossSection(st.localZ, activeCfg);
      const trackN = cs.trackOffsetN + st.extraTrackOffsetN;
      const maglevBob =
        st.style === 'maglev_express' ? Math.sin(elapsed * 5.2 + i) * 0.03 : 0;

      grp.position.set(
        cs.center.x + cs.center.nx * trackN,
        baseRailY + st.hoverHeightM + maglevBob,
        cs.center.z + cs.center.nz * trackN
      );
      grp.rotation.y = cs.center.heading + (st.dir < 0 ? Math.PI : 0);
    }
  };

  syncTrainMeshes(cfg, 0);

  return {
    group: root,
    update: (dt, elapsed, activeCfg) => {
      const summary = stepSakuraMultiTrains(trainStates, dt, activeCfg.canalLength);
      syncTrainMeshes(activeCfg, elapsed);
      maglevStripMat.emissiveIntensity = 1.65 + 0.55 * Math.sin(elapsed * 4.2);
      sakuraArchLightMat.emissiveIntensity = 1.55 + 0.4 * Math.sin(elapsed * 2.4);
      return summary;
    },
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
