import * as THREE from 'three';
import {
  DINOSAUR_ISLAND_CENTER,
  DINOSAUR_WEST_FRONT_AXIS_ANGLE,
  DINOSAUR_WEST_FRONT_BRIDGE_BOUNDS,
  DINOSAUR_WEST_RIVER_BRIDGE_LXS,
  DINOSAUR_WEST_RIVER_END_LX,
  DINOSAUR_WEST_RIVER_START_LX,
  ssjWestRiverHalfWidth,
  ssjWestRiverLocalZ,
  ssjWestRiverWaterY,
} from '../game/dinosaurIsland';
import {
  DINO_PADDOCK_ENCLOSURES,
  DINO_TOUR_STOPS,
  sampleDinoIslandTourLoop,
  type DinoIslandTourState,
} from '../game/dinoIslandTour';
import { DINO_WILDLIFE_BRIDGE } from '../game/dinoWildlifeBridge';
import { groundHeightAt, walkableHeightAt, WATER_LEVEL } from '../game/terrain';
import { buildVehicleRiderFigure, type AnimatedRiderHandle } from './livingVehicleRiders3D';

export interface DinoIslandExpansion3D {
  group: THREE.Group;
  update: (
    elapsed: number,
    dt: number,
    lanternStrength: number,
    tourState?: DinoIslandTourState | null
  ) => void;
  dispose: () => void;
}

/**
 * Generates crisp procedural PBR albedo + bump textures for Dinosaur Island's lush rainforest terrain
 * so the ground shows rich micro-detail grass tufts, dappled moss, soil grain, and organic relief
 * instead of flat untextured vertex-color polygons.
 */
export function createDinoTerrainPbrTextures(): {
  albedoMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;
  const albedoCanvas = document.createElement('canvas');
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext('2d');

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  if (ctx && bCtx) {
    // Neutral-light organic base so terrain vertex colors multiply richly without muddying
    ctx.fillStyle = '#d9e3d2';
    ctx.fillRect(0, 0, size, size);
    bCtx.fillStyle = '#808080';
    bCtx.fillRect(0, 0, size, size);

    // Seeded pseudo-random organic moss patches, grass blades & soil pebbles
    let s = 918273;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };

    // Soft organic biome blotches (tiling-safe wrapped draws)
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 10 + rand() * 34;
      const tone = rand();
      const col =
        tone < 0.35
          ? 'rgba(182, 212, 165, 0.24)'
          : tone < 0.7
            ? 'rgba(225, 238, 212, 0.22)'
            : 'rgba(168, 178, 148, 0.20)';
      const bCol = tone < 0.5 ? 'rgba(165, 165, 165, 0.22)' : 'rgba(95, 95, 95, 0.22)';
      for (const ox of [-size, 0, size]) {
        for (const oy of [-size, 0, size]) {
          if (x + ox + r < 0 || x + ox - r > size || y + oy + r < 0 || y + oy - r > size) continue;
          ctx.fillStyle = col;
          ctx.beginPath();
          ctx.arc(x + ox, y + oy, r, 0, Math.PI * 2);
          ctx.fill();
          bCtx.fillStyle = bCol;
          bCtx.beginPath();
          bCtx.arc(x + ox, y + oy, r * 0.85, 0, Math.PI * 2);
          bCtx.fill();
        }
      }
    }

    // Crisp fine grass blades & mineral grit for close-up ground definition
    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 7;
      const ang = -Math.PI * 0.5 + (rand() - 0.5) * 0.9;
      const bright = rand() > 0.48;
      ctx.strokeStyle = bright ? 'rgba(244, 252, 234, 0.34)' : 'rgba(116, 142, 102, 0.30)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.stroke();

      bCtx.strokeStyle = bright ? 'rgba(215, 215, 215, 0.35)' : 'rgba(65, 65, 65, 0.32)';
      bCtx.lineWidth = 1.2;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      bCtx.stroke();
    }
  }

  const albedoMap = new THREE.CanvasTexture(albedoCanvas);
  albedoMap.colorSpace = THREE.SRGBColorSpace;
  albedoMap.wrapS = THREE.RepeatWrapping;
  albedoMap.wrapT = THREE.RepeatWrapping;
  albedoMap.repeat.set(42, 42);
  albedoMap.anisotropy = 8;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(42, 42);
  bumpMap.anisotropy = 8;

  return { albedoMap, bumpMap };
}

/**
 * Generates dappled tropical leaf canopy texture so jungle trees & palms have crisp organic depth
 * instead of smooth untextured cones/spheres.
 */
export function createDinoFoliageTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#c8dfc2';
    ctx.fillRect(0, 0, size, size);
    let s = 445566;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const rx = 4 + rand() * 10;
      const ry = 2 + rand() * 5;
      const rot = rand() * Math.PI;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(rot);
      ctx.fillStyle =
        rand() > 0.45 ? 'rgba(232, 248, 224, 0.34)' : 'rgba(92, 134, 86, 0.34)';
      ctx.beginPath();
      ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.anisotropy = 8;
  return tex;
}

function createStoneDeckTexture(): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#b9b2a4';
    ctx.fillRect(0, 0, size, size);
    const rows = 8;
    const cols = 4;
    const rh = size / rows;
    const cw = size / cols;
    let s = 77312;
    const rand = () => {
      s = (s * 1664525 + 1013904223) >>> 0;
      return s / 4294967296;
    };
    for (let r = 0; r < rows; r++) {
      const shift = (r % 2) * (cw * 0.5);
      for (let col = -1; col <= cols; col++) {
        const shade = 165 + Math.floor(rand() * 34);
        ctx.fillStyle = `rgb(${shade}, ${shade - 6}, ${shade - 16})`;
        ctx.fillRect(col * cw + shift + 2, r * rh + 2, cw - 4, rh - 4);
      }
    }
    ctx.strokeStyle = 'rgba(64, 58, 50, 0.45)';
    ctx.lineWidth = 2;
    for (let r = 0; r <= rows; r++) {
      ctx.beginPath();
      ctx.moveTo(0, r * rh);
      ctx.lineTo(size, r * rh);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 22);
  tex.anisotropy = 8;
  return tex;
}

function createPaddockSignTexture(
  title: string,
  subtitle: string,
  accentHex: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 144;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#111827';
    ctx.fillRect(0, 0, 512, 144);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 8;
    ctx.strokeRect(6, 6, 500, 132);
    ctx.fillStyle = accentHex;
    ctx.fillRect(14, 14, 484, 14);

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#fef3c7';
    ctx.font = '900 32px Georgia, serif';
    ctx.fillText(title, 256, 68, 464);

    ctx.fillStyle = '#cbd5e1';
    ctx.font = '600 18px sans-serif';
    ctx.fillText(subtitle, 256, 110, 464);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function createTourStopSignTexture(order: number, name: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 384;
  c.height = 128;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#0f2920';
    ctx.fillRect(0, 0, 384, 128);
    ctx.strokeStyle = '#facc15';
    ctx.lineWidth = 6;
    ctx.strokeRect(5, 5, 374, 118);

    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.arc(54, 64, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = '900 34px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(order), 54, 66);

    ctx.textAlign = 'left';
    ctx.fillStyle = '#86efac';
    ctx.font = '700 16px sans-serif';
    ctx.fillText(`TOUR STOP ${order} / ${DINO_TOUR_STOPS.length}`, 102, 42);
    ctx.fillStyle = '#ffffff';
    ctx.font = '800 22px Georgia, serif';
    ctx.fillText(name, 102, 78, 264);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the major Dinosaur Island Expansion 3D landmarks & moving systems:
 * 1. City-Facing West Front Grand Waterfront Approach Bridge + Welcome Fountain Plaza, Flower Gardens, Gazebos & Strolling Visitors
 * 2. Western Scenic Tributary River + 3 Lantern-Lit Arched Bridges
 * 3. 5 Distinct Labeled Animal Paddock Enclosures / Cages spread across ALL island quadrants
 * 4. 8 Guided Tour Stop Shelters + 3 Live Animated Tourism Vehicles (3-Car Express Train, Double-Decker Tour Bus, Striped Safari Tour Car)
 */
export function buildDinoIslandExpansion3D(isSoftwareGl = false): DinoIslandExpansion3D {
  const group = new THREE.Group();
  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const ix = DINOSAUR_ISLAND_CENTER.x;
  const iz = DINOSAUR_ISLAND_CENTER.z;

  const stoneDeckTex = track(createStoneDeckTexture());
  const stoneDeckMat = track(
    new THREE.MeshStandardMaterial({
      map: stoneDeckTex,
      color: 0xd6cfc2,
      roughness: 0.78,
      metalness: 0.06,
    })
  );
  const darkStoneMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4c4842,
      roughness: 0.86,
      metalness: 0.08,
    })
  );
  const warmTimberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7c4a26,
      roughness: 0.78,
      metalness: 0.05,
    })
  );
  const steelMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4554,
      roughness: 0.38,
      metalness: 0.82,
    })
  );
  const goldTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      roughness: 0.3,
      metalness: 0.78,
    })
  );
  const lanternGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3c4,
      emissive: 0xffb347,
      emissiveIntensity: 1.6,
      roughness: 0.2,
    })
  );
  const electricGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x38bdf8,
      emissiveIntensity: 1.5,
      roughness: 0.15,
    })
  );

  // =========================================================================
  // 1. CITY-FACING WEST FRONT GRAND WATERFRONT APPROACH BRIDGE & WELCOME PLAZA
  // =========================================================================
  const westBridgeGroup = new THREE.Group();
  const b = DINOSAUR_WEST_FRONT_BRIDGE_BOUNDS;
  const cosA = Math.cos(DINOSAUR_WEST_FRONT_AXIS_ANGLE);
  const sinA = Math.sin(DINOSAUR_WEST_FRONT_AXIS_ANGLE);

  const toWestWorld = (along: number, across: number): { x: number; z: number } => ({
    x: ix + along * cosA - across * sinA,
    z: iz + along * sinA + across * cosA,
  });

  // Orient local container so +X points radially outward along DINOSAUR_WEST_FRONT_AXIS_ANGLE
  westBridgeGroup.position.set(ix, 0, iz);
  westBridgeGroup.rotation.y = -DINOSAUR_WEST_FRONT_AXIS_ANGLE;
  group.add(westBridgeGroup);

  // Main continuous 116m × 23m stone-and-timber boulevard deck (from along = 170m to 286m)
  const deckLen = b.outerRadius - b.innerRadius;
  const deckCenterAlong = (b.outerRadius + b.innerRadius) * 0.5;
  const bridgeDeckGeo = track(new THREE.BoxGeometry(deckLen, 0.72, b.halfWidth * 2));
  const bridgeDeck = new THREE.Mesh(bridgeDeckGeo, stoneDeckMat);
  bridgeDeck.position.set(deckCenterAlong, b.deckY - 0.36, 0);
  bridgeDeck.receiveShadow = true;
  bridgeDeck.castShadow = !isSoftwareGl;
  westBridgeGroup.add(bridgeDeck);

  // Wide 35m × 30m City-Facing Waterfront Arrival Plaza at the outer end
  const plazaLen = b.plazaOuterRadius - b.plazaInnerRadius;
  const plazaCenterAlong = (b.plazaOuterRadius + b.plazaInnerRadius) * 0.5;
  const outerPlaza = new THREE.Mesh(
    track(new THREE.BoxGeometry(plazaLen, 0.78, b.plazaHalfWidth * 2)),
    stoneDeckMat
  );
  outerPlaza.position.set(plazaCenterAlong, b.deckY - 0.39, 0);
  outerPlaza.receiveShadow = true;
  westBridgeGroup.add(outerPlaza);

  // Heavy stone foundation piers descending cleanly into the ocean seabed
  const pierGeo = track(new THREE.CylinderGeometry(1.1, 1.45, 7.6, 12));
  for (let along = 186; along <= 282; along += 16) {
    const halfSpan = along >= b.plazaInnerRadius ? b.plazaHalfWidth - 2.2 : b.halfWidth - 1.4;
    for (const side of [-1, 1]) {
      const pier = new THREE.Mesh(pierGeo, darkStoneMat);
      pier.position.set(along, b.deckY - 4.1, side * halfSpan);
      westBridgeGroup.add(pier);
    }
  }

  // Ornate stone curb balustrades + warm glowing lantern columns along BOTH sides of the West Front Bridge
  const curbGeo = track(new THREE.BoxGeometry(deckLen, 0.78, 0.65));
  const lampPostGeo = track(new THREE.CylinderGeometry(0.14, 0.22, 3.6, 8));
  const lampBulbGeo = track(new THREE.SphereGeometry(0.32, 10, 10));
  for (const side of [-1, 1]) {
    const curb = new THREE.Mesh(curbGeo, darkStoneMat);
    curb.position.set(deckCenterAlong, b.deckY + 0.36, side * (b.halfWidth - 0.35));
    westBridgeGroup.add(curb);

    for (let along = 176; along <= 280; along += 13) {
      // Leave clearance right at the West Railway Gate pillars (206..218)
      if (along > 205 && along < 219) continue;
      const zOff = side * (b.halfWidth - 0.55);
      const post = new THREE.Mesh(lampPostGeo, warmTimberMat);
      post.position.set(along, b.deckY + 1.85, zOff);
      westBridgeGroup.add(post);

      const bulb = new THREE.Mesh(lampBulbGeo, lanternGlowMat);
      bulb.position.set(along, b.deckY + 3.8, zOff);
      westBridgeGroup.add(bulb);
    }
  }

  // Decorative Golden Waterfront Welcome Arch at the outer city-facing edge (along = 278m)
  const welcomePillarGeo = track(new THREE.BoxGeometry(1.6, 9.5, 1.6));
  for (const side of [-1, 1]) {
    const p = new THREE.Mesh(welcomePillarGeo, darkStoneMat);
    p.position.set(278, b.deckY + 4.75, side * 9.8);
    westBridgeGroup.add(p);
  }
  const welcomeBeam = new THREE.Mesh(
    track(new THREE.BoxGeometry(1.8, 1.6, 21.6)),
    warmTimberMat
  );
  welcomeBeam.position.set(278, b.deckY + 9.2, 0);
  westBridgeGroup.add(welcomeBeam);

  const welcomeBannerTex = track(
    createPaddockSignTexture(
      'DINOSAUR ISLAND · WEST FRONT BRIDGE',
      'WELCOME PROMENADE · TOUR TRAIN · GARDENS & SANCTUARY',
      '#FACC15'
    )
  );
  const welcomeBannerMat = track(
    new THREE.MeshStandardMaterial({
      map: welcomeBannerTex,
      emissive: 0x3b2a08,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    })
  );
  const welcomeSign = new THREE.Mesh(
    track(new THREE.BoxGeometry(0.28, 2.3, 14.5)),
    welcomeBannerMat
  );
  welcomeSign.position.set(278.95, b.deckY + 9.3, 0);
  westBridgeGroup.add(welcomeSign);

  // =========================================================================
  // 1B. ATTRACTIVE WEST FRONT WELCOME FOUNTAIN COURT, GARDENS, GAZEBOS & VISITORS
  // =========================================================================
  const fountainPos = toWestWorld(154, 0);
  const fountainY = Math.max(1.82, groundHeightAt(fountainPos.x, fountainPos.z));
  const fountainGroup = new THREE.Group();
  fountainGroup.position.set(fountainPos.x, fountainY, fountainPos.z);
  group.add(fountainGroup);

  // Circular paved plaza apron around fountain
  const plazaDisc = new THREE.Mesh(
    track(new THREE.CylinderGeometry(18.5, 19.2, 0.35, 32)),
    stoneDeckMat
  );
  plazaDisc.position.y = 0.06;
  plazaDisc.receiveShadow = true;
  fountainGroup.add(plazaDisc);

  // Tiered carved stone fountain with shimmering turquoise water basin & animated central plume
  const basinOuter = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.6, 6.1, 1.05, 24)),
    darkStoneMat
  );
  basinOuter.position.y = 0.65;
  fountainGroup.add(basinOuter);

  const fountainWaterMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x38bdf8,
      emissive: 0x0ea5e9,
      emissiveIntensity: 0.25,
      roughness: 0.08,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.88,
    })
  );
  const basinWater = new THREE.Mesh(
    track(new THREE.CylinderGeometry(5.1, 5.1, 0.18, 24)),
    fountainWaterMat
  );
  basinWater.position.y = 1.08;
  fountainGroup.add(basinWater);

  const tier1 = new THREE.Mesh(track(new THREE.CylinderGeometry(2.3, 1.3, 1.9, 18)), darkStoneMat);
  tier1.position.y = 2.05;
  fountainGroup.add(tier1);
  const tier2 = new THREE.Mesh(track(new THREE.CylinderGeometry(1.2, 0.55, 1.5, 16)), goldTrimMat);
  tier2.position.y = 3.55;
  fountainGroup.add(tier2);

  const waterPlumeMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0f7ff,
      transparent: true,
      opacity: 0.72,
    })
  );
  const waterPlume = new THREE.Mesh(
    track(new THREE.ConeGeometry(1.15, 2.6, 14, 1, true)),
    waterPlumeMat
  );
  waterPlume.position.y = 5.1;
  waterPlume.rotation.x = Math.PI;
  fountainGroup.add(waterPlume);

  // Colorful tropical flowerbeds & timber visitor benches ringing the Welcome Plaza
  const flowerColors = [0xf43f5e, 0xf59e0b, 0xa855f7, 0xec4899, 0x22c55e, 0x38bdf8];
  const flowerMats = flowerColors.map((hex) =>
    track(new THREE.MeshStandardMaterial({ color: hex, roughness: 0.55 }))
  );
  const shrubGeo = track(new THREE.DodecahedronGeometry(0.82, 0));
  const benchSeatGeo = track(new THREE.BoxGeometry(2.8, 0.14, 0.75));
  const benchBackGeo = track(new THREE.BoxGeometry(2.8, 0.58, 0.12));

  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2 + 0.3;
    const fx = Math.cos(ang) * 14.2;
    const fz = Math.sin(ang) * 14.2;
    const bed = new THREE.Mesh(
      track(new THREE.CylinderGeometry(2.1, 2.3, 0.42, 12)),
      darkStoneMat
    );
    bed.position.set(fx, 0.35, fz);
    fountainGroup.add(bed);
    for (let k = 0; k < 5; k++) {
      const fa = (k / 5) * Math.PI * 2;
      const fl = new THREE.Mesh(shrubGeo, flowerMats[(i + k) % flowerMats.length]);
      fl.position.set(fx + Math.cos(fa) * 0.95, 0.85, fz + Math.sin(fa) * 0.95);
      fountainGroup.add(fl);
    }

    // Visitor wooden bench facing the fountain
    const benchG = new THREE.Group();
    benchG.position.set(Math.cos(ang + 0.52) * 10.6, 0.55, Math.sin(ang + 0.52) * 10.6);
    benchG.lookAt(0, 0.55, 0);
    benchG.add(new THREE.Mesh(benchSeatGeo, warmTimberMat));
    const back = new THREE.Mesh(benchBackGeo, warmTimberMat);
    back.position.set(0, 0.35, -0.34);
    benchG.add(back);
    fountainGroup.add(benchG);
  }

  // Twin Shaded Octagonal Wooden Sightseeing Gazebos flanking the West Front Promenade!
  const gazeboRoofGeo = track(new THREE.ConeGeometry(4.6, 2.4, 8));
  const gazeboDeckGeo = track(new THREE.CylinderGeometry(4.1, 4.3, 0.45, 8));
  const gazeboPostGeo = track(new THREE.CylinderGeometry(0.14, 0.16, 3.4, 8));
  const gazeboRoofMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2f5d3a, roughness: 0.72 })
  );
  for (const side of [-1, 1]) {
    const gp = toWestWorld(166, side * 22);
    const gy = Math.max(1.6, groundHeightAt(gp.x, gp.z));
    const gzG = new THREE.Group();
    gzG.position.set(gp.x, gy, gp.z);
    const deck = new THREE.Mesh(gazeboDeckGeo, warmTimberMat);
    deck.position.y = 0.22;
    gzG.add(deck);
    for (let p = 0; p < 6; p++) {
      const pa = (p / 6) * Math.PI * 2;
      const post = new THREE.Mesh(gazeboPostGeo, warmTimberMat);
      post.position.set(Math.cos(pa) * 3.4, 2.0, Math.sin(pa) * 3.4);
      gzG.add(post);
    }
    const roof = new THREE.Mesh(gazeboRoofGeo, gazeboRoofMat);
    roof.position.y = 4.85;
    gzG.add(roof);
    const gLamp = new THREE.Mesh(lampBulbGeo, lanternGlowMat);
    gLamp.position.y = 3.55;
    gzG.add(gLamp);
    group.add(gzG);
  }

  // 8 Animated Strolling Sightseeing Visitors enjoying the West Front Plaza & Bridge!
  interface PromenadeVisitor {
    root: THREE.Group;
    leftLeg: THREE.Mesh;
    rightLeg: THREE.Mesh;
    centerX: number;
    centerZ: number;
    radius: number;
    speed: number;
    phase: number;
  }
  const visitors: PromenadeVisitor[] = [];
  const shirtPalette = [0xe11d48, 0x2563eb, 0xf59e0b, 0x10b981, 0x8b5cf6, 0x06b6d4, 0xf97316, 0xec4899];
  const skinMat = track(new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.72 }));
  const pantsMat = track(new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 }));
  const headGeo = track(new THREE.SphereGeometry(0.22, 10, 10));
  const torsoGeo = track(new THREE.BoxGeometry(0.46, 0.62, 0.26));
  const legGeo = track(new THREE.BoxGeometry(0.16, 0.66, 0.18));

  for (let i = 0; i < 8; i++) {
    const vRoot = new THREE.Group();
    const shirtMat = track(
      new THREE.MeshStandardMaterial({ color: shirtPalette[i % shirtPalette.length], roughness: 0.65 })
    );
    const torso = new THREE.Mesh(torsoGeo, shirtMat);
    torso.position.y = 1.05;
    vRoot.add(torso);
    const head = new THREE.Mesh(headGeo, skinMat);
    head.position.y = 1.56;
    vRoot.add(head);
    const leftLeg = new THREE.Mesh(legGeo, pantsMat);
    leftLeg.position.set(-0.12, 0.38, 0);
    vRoot.add(leftLeg);
    const rightLeg = new THREE.Mesh(legGeo, pantsMat);
    rightLeg.position.set(0.12, 0.38, 0);
    vRoot.add(rightLeg);
    group.add(vRoot);

    const anchor = i < 5 ? fountainPos : toWestWorld(232 + (i - 5) * 14, (i % 2 === 0 ? 1 : -1) * 4.5);
    visitors.push({
      root: vRoot,
      leftLeg,
      rightLeg,
      centerX: anchor.x,
      centerZ: anchor.z,
      radius: i < 5 ? 7.5 + (i % 3) * 2.8 : 4.2,
      speed: 0.28 + (i % 4) * 0.08,
      phase: (i / 8) * Math.PI * 2,
    });
  }

  // =========================================================================
  // 2. WESTERN SCENIC TRIBUTARY RIVER + 3 LANTERN-LIT ARCHED BRIDGES
  // =========================================================================
  const westRiverSegs = 48;
  const wrPositions: number[] = [];
  const wrUvs: number[] = [];
  const wrIndices: number[] = [];

  for (let i = 0; i <= westRiverSegs; i++) {
    const t = i / westRiverSegs;
    const lx =
      DINOSAUR_WEST_RIVER_START_LX + t * (DINOSAUR_WEST_RIVER_END_LX - DINOSAUR_WEST_RIVER_START_LX);
    const lz = ssjWestRiverLocalZ(lx);
    const hw = ssjWestRiverHalfWidth(lx) + 1.2;
    const wy = ssjWestRiverWaterY(lx);
    wrPositions.push(ix + lx, wy, iz + lz - hw);
    wrPositions.push(ix + lx, wy, iz + lz + hw);
    wrUvs.push(t * 14, 0);
    wrUvs.push(t * 14, 1);
    if (i < westRiverSegs) {
      const a = i * 2;
      wrIndices.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const westRiverGeo = track(new THREE.BufferGeometry());
  westRiverGeo.setAttribute('position', new THREE.Float32BufferAttribute(wrPositions, 3));
  westRiverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(wrUvs, 2));
  westRiverGeo.setIndex(wrIndices);
  westRiverGeo.computeVertexNormals();

  const westRiverMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x1ea8b8,
      emissive: 0x0b4c5f,
      emissiveIntensity: 0.22,
      roughness: 0.12,
      metalness: 0.12,
      clearcoat: 0.95,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
    })
  );
  const westRiverMesh = new THREE.Mesh(westRiverGeo, westRiverMat);
  westRiverMesh.receiveShadow = true;
  group.add(westRiverMesh);

  // 3 Walkable Arched Timber & Stone Bridges spanning the Western Scenic Tributary River
  for (const bridgeLx of DINOSAUR_WEST_RIVER_BRIDGE_LXS) {
    const cz = ssjWestRiverLocalZ(bridgeLx);
    const halfSpan = ssjWestRiverHalfWidth(bridgeLx) + 6.5;
    const deckBase = Math.max(ssjWestRiverWaterY(bridgeLx) + 1.3, 2.05);
    const bGroup = new THREE.Group();
    bGroup.position.set(ix + bridgeLx, 0, iz + cz);

    const planks = 12;
    const plankW = 8.4;
    const plankStep = (halfSpan * 2) / planks;
    for (let k = 0; k < planks; k++) {
      const zMid = -halfSpan + (k + 0.5) * plankStep;
      const archY = Math.cos((Math.abs(zMid) / halfSpan) * (Math.PI * 0.5)) * 0.9;
      const plank = new THREE.Mesh(
        track(new THREE.BoxGeometry(plankW, 0.36, plankStep + 0.15)),
        warmTimberMat
      );
      plank.position.set(0, deckBase + archY - 0.18, zMid);
      plank.receiveShadow = true;
      plank.castShadow = !isSoftwareGl;
      bGroup.add(plank);
    }

    // Twin arched side rails & warm golden bridge lanterns
    for (const side of [-1, 1]) {
      for (const endZ of [-halfSpan * 0.82, 0, halfSpan * 0.82]) {
        const archY = Math.cos((Math.abs(endZ) / halfSpan) * (Math.PI * 0.5)) * 0.9;
        const post = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 2.4, 0.32)), darkStoneMat);
        post.position.set(side * (plankW * 0.48), deckBase + archY + 1.1, endZ);
        bGroup.add(post);

        const globe = new THREE.Mesh(lampBulbGeo, lanternGlowMat);
        globe.position.set(side * (plankW * 0.48), deckBase + archY + 2.45, endZ);
        bGroup.add(globe);
      }
      const rail = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.22, 0.22, halfSpan * 1.9)),
        goldTrimMat
      );
      rail.position.set(side * (plankW * 0.48), deckBase + 1.65, 0);
      bGroup.add(rail);
    }
    group.add(bGroup);
  }

  // =========================================================================
  // 3. FIVE DISTINCT LABELED ANIMAL PADDOCK ENCLOSURES / CAGES ACROSS ISLAND
  // =========================================================================
  const postSteelGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 8.2, 8));
  const barGeo = track(new THREE.CylinderGeometry(0.08, 0.08, 7.2, 6));
  const topOverhangGeo = track(new THREE.BoxGeometry(0.24, 2.1, 0.24));

  for (const paddock of DINO_PADDOCK_ENCLOSURES) {
    const px = ix + paddock.localX;
    const pz = iz + paddock.localZ;
    const pGroup = new THREE.Group();
    group.add(pGroup);

    const accentColor = new THREE.Color(paddock.accentHex);
    const cableMat = track(
      new THREE.MeshStandardMaterial({
        color: accentColor,
        emissive: accentColor,
        emissiveIntensity: paddock.style === 'timber_sanctuary' ? 0.2 : 0.9,
        roughness: 0.25,
        metalness: 0.7,
      })
    );

    const segCount = paddock.style === 'steel_cage' ? 20 : 18;
    const r = paddock.radius;
    // Leave 2 wide open walkable/drivable entrance archways (indices 0 and segCount/2)
    for (let s = 0; s < segCount; s++) {
      const a0 = (s / segCount) * Math.PI * 2;
      const a1 = ((s + 1) / segCount) * Math.PI * 2;
      const x0 = px + Math.cos(a0) * r;
      const z0 = pz + Math.sin(a0) * r;
      const y0 = Math.max(WATER_LEVEL + 0.3, groundHeightAt(x0, z0));

      const pillarMat =
        paddock.style === 'timber_sanctuary'
          ? warmTimberMat
          : paddock.style === 'rock_reserve'
            ? darkStoneMat
            : steelMat;
      const post = new THREE.Mesh(postSteelGeo, pillarMat);
      post.position.set(x0, y0 + 3.8, z0);
      post.castShadow = !isSoftwareGl;
      pGroup.add(post);

      // Inward-angled security overhang on steel cage & electric paddock
      if (paddock.style === 'steel_cage' || paddock.style === 'electric_paddock') {
        const overhang = new THREE.Mesh(topOverhangGeo, steelMat);
        overhang.position.set(
          x0 - Math.cos(a0) * 0.65,
          y0 + 8.1,
          z0 - Math.sin(a0) * 0.65
        );
        overhang.rotation.y = -a0;
        overhang.rotation.z = 0.55;
        pGroup.add(overhang);
      }

      // Wide open entryways at s === 0 and s === Math.floor(segCount / 2)
      const isGateOpening = s === 0 || s === Math.floor(segCount / 2);
      const x1 = px + Math.cos(a1) * r;
      const z1 = pz + Math.sin(a1) * r;
      const y1 = Math.max(WATER_LEVEL + 0.3, groundHeightAt(x1, z1));
      const midX = (x0 + x1) * 0.5;
      const midZ = (z0 + z1) * 0.5;
      const midY = (y0 + y1) * 0.5;
      const span = Math.hypot(x1 - x0, z1 - z0);
      const yaw = Math.atan2(x1 - x0, z1 - z0);

      if (isGateOpening) {
        // Overhead Paddock Entry Sign Archway!
        const header = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.6, 1.0, span + 0.8)),
          steelMat
        );
        header.position.set(midX, midY + 7.8, midZ);
        header.rotation.y = yaw;
        pGroup.add(header);

        if (s === 0) {
          const signTex = track(
            createPaddockSignTexture(paddock.name, paddock.subtitle, paddock.accentHex)
          );
          const signMat = track(
            new THREE.MeshStandardMaterial({
              map: signTex,
              emissive: accentColor,
              emissiveIntensity: 0.22,
              roughness: 0.35,
            })
          );
          const signBoard = new THREE.Mesh(
            track(new THREE.BoxGeometry(0.28, 2.3, Math.min(9.5, span + 0.2))),
            signMat
          );
          signBoard.position.set(midX, midY + 9.2, midZ);
          signBoard.rotation.y = yaw;
          pGroup.add(signBoard);
        }
        continue;
      }

      // Horizontal containment cables / rails (see-through so animals are vividly visible!)
      const railHeights =
        paddock.style === 'timber_sanctuary' ? [1.6, 3.2, 4.8] : [1.4, 2.8, 4.2, 5.6, 7.0];
      for (const rh of railHeights) {
        const rail = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 0.14, span)),
          rh > 5 ? cableMat : steelMat
        );
        rail.position.set(midX, midY + rh, midZ);
        rail.rotation.y = yaw;
        pGroup.add(rail);
      }

      // Vertical reinforced steel cage bars for Velociraptor Security Cage!
      if (paddock.style === 'steel_cage') {
        const bars = 4;
        for (let bIdx = 1; bIdx <= bars; bIdx++) {
          const bt = bIdx / (bars + 1);
          const bx = x0 + (x1 - x0) * bt;
          const bz = z0 + (z1 - z0) * bt;
          const bar = new THREE.Mesh(barGeo, steelMat);
          bar.position.set(bx, midY + 3.6, bz);
          pGroup.add(bar);
        }
      }
    }
  }

  // =========================================================================
  // 4. EIGHT GUIDED TOUR STOP SHELTERS AROUND THE ~1 KM CIRCUIT
  // =========================================================================
  for (const stop of DINO_TOUR_STOPS) {
    const sx = ix + stop.localX;
    const sz = iz + stop.localZ;
    const sy = Math.max(WATER_LEVEL + 0.35, walkableHeightAt(sx, sz));
    const stopG = new THREE.Group();
    // Offset shelter slightly outside the road centerline so vehicles glide cleanly beside it
    const outAng = Math.atan2(stop.localZ, stop.localX);
    stopG.position.set(sx + Math.cos(outAng) * 7.2, sy, sz + Math.sin(outAng) * 7.2);
    stopG.rotation.y = -outAng + Math.PI * 0.5;

    const platform = new THREE.Mesh(
      track(new THREE.BoxGeometry(6.8, 0.32, 3.4)),
      stoneDeckMat
    );
    platform.position.y = 0.16;
    stopG.add(platform);

    for (const pxOff of [-2.8, 2.8]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(0.28, 3.6, 0.28)), warmTimberMat);
      col.position.set(pxOff, 1.95, -1.1);
      stopG.add(col);
    }
    const canopy = new THREE.Mesh(
      track(new THREE.BoxGeometry(7.2, 0.26, 3.8)),
      gazeboRoofMat
    );
    canopy.position.set(0, 3.85, -0.2);
    stopG.add(canopy);

    const stopSignTex = track(createTourStopSignTexture(stop.order, stop.shortName));
    const stopSign = new THREE.Mesh(
      track(new THREE.BoxGeometry(4.8, 1.45, 0.18)),
      track(
        new THREE.MeshStandardMaterial({
          map: stopSignTex,
          emissive: 0x3b2a08,
          emissiveIntensity: 0.35,
          roughness: 0.35,
        })
      )
    );
    stopSign.position.set(0, 4.75, 1.55);
    stopG.add(stopSign);

    const stopBeacon = new THREE.Mesh(lampBulbGeo, electricGlowMat);
    stopBeacon.position.set(0, 5.75, 1.55);
    stopG.add(stopBeacon);

    group.add(stopG);
  }

  // =========================================================================
  // 5. LIVE 3-VEHICLE GUIDED TOURISM FLEET (TRAIN + BUS + SAFARI TOUR CAR)
  // =========================================================================
  const wheelGeo = track(new THREE.CylinderGeometry(0.48, 0.48, 0.32, 14)).rotateZ(Math.PI * 2 / 4);
  const darkWheelMat = track(new THREE.MeshStandardMaterial({ color: 0x181c22, roughness: 0.8 }));
  const headLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfef08a,
      emissiveIntensity: 2.6,
    })
  );
  const windowGlassMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x7dd3fc,
      roughness: 0.1,
      metalness: 0.2,
      transparent: true,
      opacity: 0.52,
    })
  );

  // --- A. 3-CAR JURASSIC EXPRESS TOUR TRAIN (LOCOMOTIVE + 2 OPEN SIGHTSEEING COACHES) ---
  const trainGreenMat = track(
    new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.35, metalness: 0.35 })
  );
  const trainRedMat = track(
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.38, metalness: 0.32 })
  );

  const trainLoco = new THREE.Group();
  const locoChassis = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.65, 7.2)), steelMat);
  locoChassis.position.y = 0.72;
  trainLoco.add(locoChassis);
  const locoBoiler = new THREE.Mesh(
    track(new THREE.CylinderGeometry(1.02, 1.05, 4.4, 16)).rotateX(Math.PI / 2),
    trainGreenMat
  );
  locoBoiler.position.set(0, 1.85, 1.1);
  locoBoiler.castShadow = !isSoftwareGl;
  trainLoco.add(locoBoiler);
  const locoCab = new THREE.Mesh(track(new THREE.BoxGeometry(2.55, 2.5, 2.5)), trainRedMat);
  locoCab.position.set(0, 2.25, -2.0);
  locoCab.castShadow = !isSoftwareGl;
  trainLoco.add(locoCab);
  const locoRoof = new THREE.Mesh(track(new THREE.BoxGeometry(2.85, 0.24, 3.0)), goldTrimMat);
  locoRoof.position.set(0, 3.6, -2.0);
  trainLoco.add(locoRoof);
  const funnel = new THREE.Mesh(track(new THREE.CylinderGeometry(0.38, 0.26, 1.35, 12)), steelMat);
  funnel.position.set(0, 3.25, 2.55);
  trainLoco.add(funnel);
  const locoLamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 10, 10)), headLightMat);
  locoLamp.position.set(0, 2.0, 3.4);
  trainLoco.add(locoLamp);
  for (const wz of [-2.2, 0, 2.2]) {
    for (const wx of [-1.28, 1.28]) {
      const w = new THREE.Mesh(wheelGeo, darkWheelMat);
      w.position.set(wx, 0.5, wz);
      trainLoco.add(w);
    }
  }
  group.add(trainLoco);

  const trainCoaches: THREE.Group[] = [];
  for (let c = 0; c < 2; c++) {
    const coach = new THREE.Group();
    const deck = new THREE.Mesh(track(new THREE.BoxGeometry(2.6, 0.55, 6.8)), trainGreenMat);
    deck.position.y = 0.72;
    deck.castShadow = !isSoftwareGl;
    coach.add(deck);
    const sideWallGeo = track(new THREE.BoxGeometry(0.16, 0.92, 6.6));
    for (const side of [-1, 1]) {
      const sw = new THREE.Mesh(sideWallGeo, goldTrimMat);
      sw.position.set(side * 1.24, 1.35, 0);
      coach.add(sw);
      for (const pz of [-2.9, 0, 2.9]) {
        const pillar = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 1.8, 0.14)),
          warmTimberMat
        );
        pillar.position.set(side * 1.22, 2.45, pz);
        coach.add(pillar);
      }
    }
    const canopyTop = new THREE.Mesh(track(new THREE.BoxGeometry(2.75, 0.22, 6.9)), trainRedMat);
    canopyTop.position.y = 3.42;
    coach.add(canopyTop);
    for (const wz of [-2.1, 2.1]) {
      for (const wx of [-1.25, 1.25]) {
        const w = new THREE.Mesh(wheelGeo, darkWheelMat);
        w.position.set(wx, 0.5, wz);
        coach.add(w);
      }
    }
    group.add(coach);
    trainCoaches.push(coach);
  }

  // --- B. PANORAMIC DOUBLE-DECKER SAFARI TOUR BUS ---
  const tourBus = new THREE.Group();
  const busYellowMat = track(
    new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.34, metalness: 0.25 })
  );
  const busLower = new THREE.Mesh(track(new THREE.BoxGeometry(2.7, 1.75, 8.6)), busYellowMat);
  busLower.position.y = 1.45;
  busLower.castShadow = !isSoftwareGl;
  tourBus.add(busLower);
  const busStripe = new THREE.Mesh(track(new THREE.BoxGeometry(2.76, 0.38, 8.66)), trainGreenMat);
  busStripe.position.y = 1.1;
  tourBus.add(busStripe);
  const busGlass = new THREE.Mesh(track(new THREE.BoxGeometry(2.74, 0.92, 7.6)), windowGlassMat);
  busGlass.position.y = 2.05;
  tourBus.add(busGlass);
  // Open-top upper sightseeing deck with guardrails & sunshade awning
  const upperDeckFloor = new THREE.Mesh(track(new THREE.BoxGeometry(2.72, 0.22, 8.4)), steelMat);
  upperDeckFloor.position.y = 2.68;
  tourBus.add(upperDeckFloor);
  for (const side of [-1, 1]) {
    const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.85, 8.2)), busYellowMat);
    rail.position.set(side * 1.28, 3.18, 0);
    tourBus.add(rail);
  }
  const busCanopy = new THREE.Mesh(track(new THREE.BoxGeometry(2.65, 0.16, 4.8)), trainGreenMat);
  busCanopy.position.set(0, 4.35, -1.2);
  tourBus.add(busCanopy);
  for (const hx of [-0.92, 0.92]) {
    const hl = new THREE.Mesh(track(new THREE.BoxGeometry(0.45, 0.28, 0.14)), headLightMat);
    hl.position.set(hx, 1.15, 4.32);
    tourBus.add(hl);
  }
  for (const wz of [-2.8, 2.8]) {
    for (const wx of [-1.32, 1.32]) {
      const w = new THREE.Mesh(wheelGeo, darkWheelMat);
      w.position.set(wx, 0.5, wz);
      tourBus.add(w);
    }
  }
  group.add(tourBus);

  // --- C. CLASSIC STRIPED GUIDED SAFARI TOUR CAR ---
  const tourCar = new THREE.Group();
  const carLimeMat = track(
    new THREE.MeshStandardMaterial({ color: 0x84cc16, roughness: 0.34, metalness: 0.28 })
  );
  const carBody = new THREE.Mesh(track(new THREE.BoxGeometry(2.15, 0.95, 4.7)), carLimeMat);
  carBody.position.y = 0.98;
  carBody.castShadow = !isSoftwareGl;
  tourCar.add(carBody);
  const carStripe = new THREE.Mesh(track(new THREE.BoxGeometry(2.2, 0.32, 4.74)), trainRedMat);
  carStripe.position.y = 0.92;
  tourCar.add(carStripe);
  const carCabin = new THREE.Mesh(track(new THREE.BoxGeometry(1.96, 0.85, 2.6)), busYellowMat);
  carCabin.position.set(0, 1.82, -0.2);
  tourCar.add(carCabin);
  const carGlass = new THREE.Mesh(track(new THREE.BoxGeometry(2.0, 0.62, 2.35)), windowGlassMat);
  carGlass.position.set(0, 1.84, -0.18);
  tourCar.add(carGlass);
  const guideBeacon = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 10)), headLightMat);
  guideBeacon.position.set(0, 2.38, 0.25);
  tourCar.add(guideBeacon);
  for (const wz of [-1.55, 1.55]) {
    for (const wx of [-1.08, 1.08]) {
      const w = new THREE.Mesh(wheelGeo, darkWheelMat);
      w.position.set(wx, 0.48, wz);
      tourCar.add(w);
    }
  }
  group.add(tourCar);

  // --- D. ANIMATED DRIVERS & SIGHTSEEING TOURISTS RIDING ALL 3 TOUR VEHICLES ---
  const tourRiders: AnimatedRiderHandle[] = [];
  // Train engineer in locomotive cab
  const locoEngineer = buildVehicleRiderFigure(801, 'driving', false, 0.96);
  locoEngineer.group.position.set(0, 1.85, -1.65);
  trainLoco.add(locoEngineer.group);
  tourRiders.push(locoEngineer);

  // 8 Sightseeing tourists seated inside the 2 open-sided coaches
  trainCoaches.forEach((coach, cIdx) => {
    for (const tz of [-1.85, 0.0, 1.85]) {
      for (const side of [-0.62, 0.62]) {
        if (tz === 0 && side > 0) continue; // 5 riders per coach -> 10 total lively tourists!
        const rider = buildVehicleRiderFigure(810 + cIdx * 31 + Math.round((tz + 3) * 7 + side * 5), 'passenger', false, 0.92);
        rider.group.position.set(side, 1.25, tz);
        coach.add(rider.group);
        tourRiders.push(rider);
      }
    }
  });

  // Double-decker Tour Bus driver + 6 upper-deck open-air sightseeing tourists!
  const tourBusDriver = buildVehicleRiderFigure(860, 'driving', false, 0.95);
  tourBusDriver.group.position.set(-0.62, 1.65, 3.45);
  tourBus.add(tourBusDriver.group);
  tourRiders.push(tourBusDriver);

  const upperDeckCoords: Array<[number, number]> = [
    [-0.68, 2.6],
    [0.68, 2.4],
    [-0.68, 0.6],
    [0.68, 0.4],
    [-0.68, -1.6],
    [0.68, -1.8],
  ];
  upperDeckCoords.forEach(([ux, uz], idx) => {
    const tourist = buildVehicleRiderFigure(
      870 + idx * 13,
      idx === 1 ? 'standing_wave' : 'passenger',
      false,
      0.95
    );
    tourist.group.position.set(ux, idx === 1 ? 2.82 : 3.05, uz);
    tourBus.add(tourist.group);
    tourRiders.push(tourist);
  });

  // Safari Tour Car driver + 2 passengers
  const tourCarDriver = buildVehicleRiderFigure(901, 'driving', false, 0.94);
  tourCarDriver.group.position.set(-0.48, 1.48, 0.25);
  tourCar.add(tourCarDriver.group);
  tourRiders.push(tourCarDriver);
  const tourCarGuest1 = buildVehicleRiderFigure(912, 'passenger', false, 0.92);
  tourCarGuest1.group.position.set(0.48, 1.48, 0.22);
  tourCar.add(tourCarGuest1.group);
  tourRiders.push(tourCarGuest1);
  const tourCarGuest2 = buildVehicleRiderFigure(923, 'passenger', false, 0.92);
  tourCarGuest2.group.position.set(0, 1.5, -0.78);
  tourCar.add(tourCarGuest2.group);
  tourRiders.push(tourCarGuest2);

  // Subtle dashed golden tour loop road markers along the ~1 km sightseeing trail
  const markerGeo = track(new THREE.CylinderGeometry(0.28, 0.32, 0.14, 8));
  const markerMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef08a,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.4,
    })
  );
  const markerCount = 64;
  for (let i = 0; i < markerCount; i++) {
    const p = sampleDinoIslandTourLoop(i / markerCount);
    const my = Math.max(WATER_LEVEL + 0.25, walkableHeightAt(p.x, p.z));
    const m = new THREE.Mesh(markerGeo, markerMat);
    m.position.set(p.x, my + 0.08, p.z);
    group.add(m);
  }

  // =========================================================================
  // 6. DIRECT DINO-TO-WILDLIFE SUSPENSION CAUSEWAY BRIDGE (100.9m × 18.4m)
  //    Connects Dinosaur Island NE shore -> Vana Wildlife Sanctuary Island SW shore
  // =========================================================================
  const dwBridgeGroup = new THREE.Group();
  dwBridgeGroup.position.set(DINO_WILDLIFE_BRIDGE.startX, 0, DINO_WILDLIFE_BRIDGE.startZ);
  dwBridgeGroup.rotation.y = DINO_WILDLIFE_BRIDGE.headingRad;
  group.add(dwBridgeGroup);

  const dwSegs = 26;
  const dwLen = DINO_WILDLIFE_BRIDGE.length;
  const dwHalfW = DINO_WILDLIFE_BRIDGE.halfWidth;
  const dwSegLen = dwLen / dwSegs;
  const dwRoadMat = track(
    new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.72, metalness: 0.1 })
  );
  const dwBoardwalkMat = track(
    new THREE.MeshStandardMaterial({ color: 0x8b5a2b, roughness: 0.76, metalness: 0.04 })
  );
  const dwCableMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.25, metalness: 0.88 })
  );

  for (let i = 0; i < dwSegs; i++) {
    const t = (i + 0.5) / dwSegs;
    const zPos = t * dwLen;
    const archY =
      DINO_WILDLIFE_BRIDGE.shoreY +
      Math.sin(t * Math.PI) * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY);
    const nextT = Math.min(1, (i + 1) / dwSegs);
    const prevT = Math.max(0, i / dwSegs);
    const y0 =
      DINO_WILDLIFE_BRIDGE.shoreY +
      Math.sin(prevT * Math.PI) * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY);
    const y1 =
      DINO_WILDLIFE_BRIDGE.shoreY +
      Math.sin(nextT * Math.PI) * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY);
    const slopePitch = -Math.atan2(y1 - y0, dwSegLen);

    // Center two-lane drivable asphalt deck (12.4m wide)
    const roadSlab = new THREE.Mesh(
      track(new THREE.BoxGeometry(12.4, 0.58, dwSegLen + 0.16)),
      dwRoadMat
    );
    roadSlab.position.set(0, archY - 0.29, zPos);
    roadSlab.rotation.x = slopePitch;
    roadSlab.receiveShadow = true;
    dwBridgeGroup.add(roadSlab);

    // Center dashed golden line
    if (i % 2 === 0) {
      const dash = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.24, 0.05, dwSegLen * 0.58)),
        goldTrimMat
      );
      dash.position.set(0, archY + 0.02, zPos);
      dash.rotation.x = slopePitch;
      dwBridgeGroup.add(dash);
    }

    // Twin elevated timber pedestrian boardwalks on both flanks
    for (const side of [-1, 1]) {
      const walk = new THREE.Mesh(
        track(new THREE.BoxGeometry(3.1, 0.68, dwSegLen + 0.16)),
        dwBoardwalkMat
      );
      walk.position.set(side * (dwHalfW - 1.55), archY - 0.22, zPos);
      walk.rotation.x = slopePitch;
      walk.receiveShadow = true;
      dwBridgeGroup.add(walk);

      // Balustrade rail
      const rail = new THREE.Mesh(
        track(new THREE.BoxGeometry(0.18, 0.18, dwSegLen + 0.12)),
        goldTrimMat
      );
      rail.position.set(side * (dwHalfW - 0.22), archY + 1.15, zPos);
      rail.rotation.x = slopePitch;
      dwBridgeGroup.add(rail);
    }

    // Support piers & warm bridge lanterns every 4 segments
    if (i % 4 === 2) {
      for (const side of [-1, 1]) {
        const pier = new THREE.Mesh(pierGeo, darkStoneMat);
        pier.position.set(side * (dwHalfW - 1.4), archY - 4.1, zPos);
        dwBridgeGroup.add(pier);

        const lPost = new THREE.Mesh(lampPostGeo, steelMat);
        lPost.position.set(side * (dwHalfW - 0.35), archY + 1.85, zPos);
        dwBridgeGroup.add(lPost);

        const lBulb = new THREE.Mesh(lampBulbGeo, lanternGlowMat);
        lBulb.position.set(side * (dwHalfW - 0.35), archY + 3.85, zPos);
        dwBridgeGroup.add(lBulb);
      }
    }
  }

  // Twin Suspension Cable Towers at t = 0.26 and t = 0.74 with sweeping catenary cables!
  const towerPositionsZ = [dwLen * 0.26, dwLen * 0.74];
  const towerTopY = DINO_WILDLIFE_BRIDGE.crownY + 13.5;
  for (const tz of towerPositionsZ) {
    const tArch =
      DINO_WILDLIFE_BRIDGE.shoreY +
      Math.sin((tz / dwLen) * Math.PI) * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY);
    for (const side of [-1, 1]) {
      const col = new THREE.Mesh(track(new THREE.BoxGeometry(1.15, 16.5, 1.15)), steelMat);
      col.position.set(side * (dwHalfW - 0.4), tArch + 7.2, tz);
      col.castShadow = !isSoftwareGl;
      dwBridgeGroup.add(col);

      const beacon = new THREE.Mesh(lampBulbGeo, lanternGlowMat);
      beacon.position.set(side * (dwHalfW - 0.4), towerTopY + 1.6, tz);
      dwBridgeGroup.add(beacon);
    }
    const crossBeam = new THREE.Mesh(
      track(new THREE.BoxGeometry(dwHalfW * 2, 1.1, 1.1)),
      goldTrimMat
    );
    crossBeam.position.set(0, towerTopY, tz);
    dwBridgeGroup.add(crossBeam);
  }

  // Sweeping catenary suspension cables + vertical hangers along both sides
  for (const side of [-1, 1]) {
    const cablePts: THREE.Vector3[] = [];
    for (let s = 0; s <= 24; s++) {
      const t = s / 24;
      const cz = t * dwLen;
      let cy: number;
      if (t <= 0.26) {
        const u = t / 0.26;
        cy = DINO_WILDLIFE_BRIDGE.shoreY + 1.8 + Math.pow(u, 1.55) * (towerTopY - DINO_WILDLIFE_BRIDGE.shoreY - 1.8);
      } else if (t >= 0.74) {
        const u = (1 - t) / 0.26;
        cy = DINO_WILDLIFE_BRIDGE.shoreY + 1.8 + Math.pow(u, 1.55) * (towerTopY - DINO_WILDLIFE_BRIDGE.shoreY - 1.8);
      } else {
        const u = (t - 0.5) / 0.24;
        cy = DINO_WILDLIFE_BRIDGE.crownY + 3.4 + u * u * (towerTopY - (DINO_WILDLIFE_BRIDGE.crownY + 3.4));
      }
      cablePts.push(new THREE.Vector3(side * (dwHalfW - 0.4), cy, cz));
      if (s % 2 === 1 && s > 1 && s < 23) {
        const deckAtS =
          DINO_WILDLIFE_BRIDGE.shoreY +
          Math.sin(t * Math.PI) * (DINO_WILDLIFE_BRIDGE.crownY - DINO_WILDLIFE_BRIDGE.shoreY);
        const hLen = Math.max(0.5, cy - deckAtS);
        const hanger = new THREE.Mesh(
          track(new THREE.CylinderGeometry(0.055, 0.055, hLen, 6)),
          dwCableMat
        );
        hanger.position.set(side * (dwHalfW - 0.4), deckAtS + hLen * 0.5, cz);
        dwBridgeGroup.add(hanger);
      }
    }
    const cableCurve = new THREE.CatmullRomCurve3(cablePts);
    const cableTube = new THREE.Mesh(
      track(new THREE.TubeGeometry(cableCurve, 32, 0.16, 8, false)),
      dwCableMat
    );
    dwBridgeGroup.add(cableTube);
  }

  // Twin Illuminated Entrance Portals at both landings!
  const portalSpecs = [
    {
      z: 3.5,
      title: 'DINO → WILDLIFE BRIDGE',
      sub: 'CROSS TO VANA NORMAL WILDLIFE SANCTUARY ISLAND',
      accent: '#4ADE80',
    },
    {
      z: dwLen - 3.5,
      title: 'VANA WILDLIFE → DINO ISLAND',
      sub: 'PURE NORMAL WILDLIFE LAND · DINOSAURS ACROSS BRIDGE',
      accent: '#FACC15',
    },
  ];
  for (const ps of portalSpecs) {
    for (const side of [-1, 1]) {
      const pil = new THREE.Mesh(track(new THREE.BoxGeometry(1.3, 8.6, 1.3)), darkStoneMat);
      pil.position.set(side * (dwHalfW - 0.6), DINO_WILDLIFE_BRIDGE.shoreY + 4.3, ps.z);
      dwBridgeGroup.add(pil);
    }
    const header = new THREE.Mesh(
      track(new THREE.BoxGeometry(dwHalfW * 2.02, 1.3, 1.2)),
      warmTimberMat
    );
    header.position.set(0, DINO_WILDLIFE_BRIDGE.shoreY + 8.4, ps.z);
    dwBridgeGroup.add(header);
    const signTex = track(createPaddockSignTexture(ps.title, ps.sub, ps.accent));
    const signBoard = new THREE.Mesh(
      track(new THREE.BoxGeometry(13.2, 2.2, 0.28)),
      track(
        new THREE.MeshStandardMaterial({
          map: signTex,
          emissive: new THREE.Color(ps.accent),
          emissiveIntensity: 0.22,
          roughness: 0.35,
        })
      )
    );
    signBoard.position.set(0, DINO_WILDLIFE_BRIDGE.shoreY + 8.5, ps.z + (ps.z < 20 ? -0.75 : 0.75));
    dwBridgeGroup.add(signBoard);
  }

  // =========================================================================
  // 7. EXTRA DINOSAUR ISLAND ATTRACTIONS:
  //    A) Amber Fossil Pavilion  B) Geothermal Geyser Springs  C) River Observation Decks  D) Fern Archway
  // =========================================================================
  // A. Amber Fossil Pavilion (local -118, +86)
  const amberX = ix - 118;
  const amberZ = iz + 86;
  const amberY = Math.max(WATER_LEVEL + 0.5, groundHeightAt(amberX, amberZ));
  const amberGroup = new THREE.Group();
  amberGroup.position.set(amberX, amberY, amberZ);
  group.add(amberGroup);

  const amberBase = new THREE.Mesh(
    track(new THREE.CylinderGeometry(8.5, 9.2, 0.55, 12)),
    stoneDeckMat
  );
  amberBase.position.y = 0.25;
  amberBase.receiveShadow = true;
  amberGroup.add(amberBase);

  for (let p = 0; p < 8; p++) {
    const a = (p / 8) * Math.PI * 2;
    const col = new THREE.Mesh(track(new THREE.CylinderGeometry(0.24, 0.28, 6.2, 8)), warmTimberMat);
    col.position.set(Math.cos(a) * 6.8, 3.3, Math.sin(a) * 6.8);
    amberGroup.add(col);
  }
  const amberRoof = new THREE.Mesh(
    track(new THREE.ConeGeometry(8.6, 3.2, 8)),
    gazeboRoofMat
  );
  amberRoof.position.y = 7.9;
  amberGroup.add(amberRoof);

  const amberCrystalMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0xf59e0b,
      emissive: 0xd97706,
      emissiveIntensity: 0.85,
      roughness: 0.12,
      metalness: 0.1,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    })
  );
  const amberMonolith = new THREE.Mesh(
    track(new THREE.OctahedronGeometry(2.15, 0)),
    amberCrystalMat
  );
  amberMonolith.scale.set(0.85, 1.55, 0.85);
  amberMonolith.position.y = 3.2;
  amberGroup.add(amberMonolith);

  const amberPedestal = new THREE.Mesh(
    track(new THREE.CylinderGeometry(2.2, 2.7, 1.25, 12)),
    darkStoneMat
  );
  amberPedestal.position.y = 0.85;
  amberGroup.add(amberPedestal);

  // B. Geothermal Geyser Springs (local +128, +8)
  const geyserX = ix + 128;
  const geyserZ = iz + 8;
  const geyserY = Math.max(WATER_LEVEL + 0.5, groundHeightAt(geyserX, geyserZ));
  const geyserGroup = new THREE.Group();
  geyserGroup.position.set(geyserX, geyserY, geyserZ);
  group.add(geyserGroup);

  const geyserRim = new THREE.Mesh(
    track(new THREE.TorusGeometry(6.8, 1.35, 10, 24)).rotateX(Math.PI * 0.5),
    darkStoneMat
  );
  geyserRim.position.y = 0.35;
  geyserGroup.add(geyserRim);

  const geyserPoolMat = track(
    new THREE.MeshPhysicalMaterial({
      color: 0x06b6d4,
      emissive: 0x22d3ee,
      emissiveIntensity: 0.65,
      roughness: 0.08,
      clearcoat: 1.0,
      transparent: true,
      opacity: 0.9,
    })
  );
  const geyserPool = new THREE.Mesh(
    track(new THREE.CylinderGeometry(6.2, 6.2, 0.25, 24)),
    geyserPoolMat
  );
  geyserPool.position.y = 0.45;
  geyserGroup.add(geyserPool);

  const geyserPlumes: THREE.Mesh[] = [];
  const steamMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe0faff,
      transparent: true,
      opacity: 0.48,
      depthWrite: false,
    })
  );
  for (let s = 0; s < 5; s++) {
    const puff = new THREE.Mesh(track(new THREE.SphereGeometry(1.1 + s * 0.22, 10, 10)), steamMat);
    puff.position.set((s % 2 === 0 ? 1 : -1) * 0.45, 1.5 + s * 1.4, (s - 2) * 0.25);
    geyserGroup.add(puff);
    geyserPlumes.push(puff);
  }

  // C. Panoramic River Observation Decks with Brass Viewing Telescopes!
  const deckSpots = [
    { lx: -94, lz: 28, rotY: 0.4 },
    { lx: 18, lz: 92, rotY: -0.9 },
  ];
  for (const ds of deckSpots) {
    const dx = ix + ds.lx;
    const dz = iz + ds.lz;
    const dy = Math.max(WATER_LEVEL + 0.6, groundHeightAt(dx, dz));
    const deckG = new THREE.Group();
    deckG.position.set(dx, dy, dz);
    deckG.rotation.y = ds.rotY;

    const floor = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.35, 5.4)), warmTimberMat);
    floor.position.y = 1.0;
    deckG.add(floor);
    for (const cx of [-3.6, 3.6]) {
      for (const cz of [-2.2, 2.2]) {
        const leg = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.22, 2.4, 8)), darkStoneMat);
        leg.position.set(cx, 0.2, cz);
        deckG.add(leg);
      }
    }
    const railF = new THREE.Mesh(track(new THREE.BoxGeometry(8.2, 0.16, 0.16)), goldTrimMat);
    railF.position.set(0, 2.05, 2.55);
    deckG.add(railF);

    // Dual brass scenic viewing telescopes
    for (const tx of [-1.8, 1.8]) {
      const stand = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.12, 1.25, 8)), steelMat);
      stand.position.set(tx, 1.75, 2.0);
      deckG.add(stand);
      const scope = new THREE.Mesh(
        track(new THREE.CylinderGeometry(0.11, 0.16, 0.85, 10)).rotateX(Math.PI * 0.44),
        goldTrimMat
      );
      scope.position.set(tx, 2.42, 2.18);
      deckG.add(scope);
    }
    group.add(deckG);
  }

  // D. Prehistoric Living Fern Archway framing the Herbivore Valley trail (local -82, +132)
  const archX = ix - 82;
  const archZ = iz + 132;
  const archY = Math.max(WATER_LEVEL + 0.5, groundHeightAt(archX, archZ));
  const fernArch = new THREE.Group();
  fernArch.position.set(archX, archY, archZ);
  fernArch.rotation.y = 0.65;
  const archRing = new THREE.Mesh(
    track(new THREE.TorusGeometry(6.4, 0.72, 10, 22, Math.PI)),
    warmTimberMat
  );
  fernArch.add(archRing);
  const archLeafMat = track(new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.68 }));
  for (let f = 0; f <= 10; f++) {
    const a = (f / 10) * Math.PI;
    const leaf = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.95, 0)), archLeafMat);
    leaf.position.set(Math.cos(a) * 6.4, Math.sin(a) * 6.4 + 0.3, (f % 2 === 0 ? 1 : -1) * 0.4);
    fernArch.add(leaf);
  }
  group.add(fernArch);

  const update = (
    elapsed: number,
    _dt: number,
    lanternStrength: number,
    tourState?: DinoIslandTourState | null
  ) => {
    // 1. Animate fountain water plume, amber monolith rotation, geyser steam & lantern warmth
    lanternGlowMat.emissiveIntensity = 1.05 + lanternStrength * 1.65;
    amberMonolith.rotation.y = elapsed * 0.55;
    amberMonolith.position.y = 3.25 + Math.sin(elapsed * 1.6) * 0.16;
    for (let s = 0; s < geyserPlumes.length; s++) {
      const cycle = (elapsed * 0.68 + s * 0.2) % 1;
      geyserPlumes[s].position.y = 1.1 + cycle * 7.8;
      geyserPlumes[s].scale.setScalar(0.65 + cycle * 1.35);
    }
    waterPlume.scale.set(
      0.92 + Math.sin(elapsed * 5.2) * 0.1,
      0.9 + Math.cos(elapsed * 4.4) * 0.14,
      0.92 + Math.sin(elapsed * 5.2) * 0.1
    );
    westRiverMat.emissiveIntensity = 0.16 + Math.sin(elapsed * 1.8) * 0.05;

    // 2. Animate strolling West Front visitors
    for (let i = 0; i < visitors.length; i++) {
      const v = visitors[i];
      const ang = elapsed * v.speed + v.phase;
      const vx = v.centerX + Math.cos(ang) * v.radius;
      const vz = v.centerZ + Math.sin(ang) * v.radius;
      const vy = Math.max(WATER_LEVEL + 0.2, walkableHeightAt(vx, vz));
      v.root.position.set(vx, vy, vz);
      v.root.rotation.y = Math.atan2(-Math.sin(ang), Math.cos(ang));
      const stride = Math.sin(elapsed * 6.5 + v.phase) * 0.48;
      v.leftLeg.rotation.x = stride;
      v.rightLeg.rotation.x = -stride;
    }

    // 3. Position the 3 live guided tour vehicles smoothly on the terrain / river bridges!
    if (tourState) {
      const tr = tourState.vehicles.tour_train;
      const trY = Math.max(WATER_LEVEL + 0.25, walkableHeightAt(tr.x, tr.z));
      trainLoco.position.set(tr.x, trY, tr.z);
      trainLoco.rotation.y = tr.heading;
      for (let c = 0; c < trainCoaches.length; c++) {
        const cp = tr.coachPos[c];
        if (cp) {
          const cy = Math.max(WATER_LEVEL + 0.25, walkableHeightAt(cp.x, cp.z));
          trainCoaches[c].position.set(cp.x, cy, cp.z);
          trainCoaches[c].rotation.y = cp.heading;
        }
      }

      const bus = tourState.vehicles.tour_bus;
      const busY = Math.max(WATER_LEVEL + 0.25, walkableHeightAt(bus.x, bus.z));
      tourBus.position.set(bus.x, busY, bus.z);
      tourBus.rotation.y = bus.heading;

      const car = tourState.vehicles.tour_car;
      const carY = Math.max(WATER_LEVEL + 0.25, walkableHeightAt(car.x, car.z));
      tourCar.position.set(car.x, carY, car.z);
      tourCar.rotation.y = car.heading;
    }

    for (let r = 0; r < tourRiders.length; r++) {
      tourRiders[r].update(elapsed, 0.95);
    }
  };

  return {
    group,
    update,
    dispose: () => {
      for (const d of disposables) d.dispose();
    },
  };
}
