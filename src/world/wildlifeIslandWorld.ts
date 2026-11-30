import * as THREE from 'three';
import {
  applyWildlifeIslandTerrainHeight,
  getWildlifeIslandSpecies,
  WILDLIFE_BRIDGE_BOUNDS,
  WILDLIFE_ISLAND_CENTER,
  WILDLIFE_ISLAND_LAND_RADIUS,
  WILDLIFE_LAGOON_CENTER,
  WILDLIFE_LAGOON_RX,
  WILDLIFE_LAGOON_RZ,
  WILDLIFE_LAGOON_WATER_Y,
  WILDLIFE_PIER_BOUNDS,
  WILDLIFE_WATCHTOWER,
  WILDLIFE_WATERFALL_PEAK,
  wildlifeLagoonNormDist,
  type WildlifeIslandActor,
  type WildlifeIslandSpeciesId,
} from '../game/wildlifeIsland';

export interface WildlifeIslandWorldHandle {
  group: THREE.Group;
  update: (actors: WildlifeIslandActor[], elapsed: number, isNight: boolean) => void;
  dispose: () => void;
}

interface AnimalRig {
  uid: string;
  speciesId: WildlifeIslandSpeciesId;
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Object3D[];
  tail?: THREE.Object3D;
  trunk?: THREE.Object3D;
  ears?: THREE.Object3D[];
  leftWing?: THREE.Object3D;
  rightWing?: THREE.Object3D;
  baseBodyY: number;
}

function makeCanvasTex(
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildSplayedRosetteGeo(
  frondCount: number,
  frondLength: number,
  frondWidth: number,
  droop: number,
  archUp: number
): THREE.BufferGeometry {
  const positions: number[] = [];
  const segs = 4;
  for (let f = 0; f < frondCount; f++) {
    const yaw = (f / frondCount) * Math.PI * 2 + (f % 2) * 0.12;
    const cosY = Math.cos(yaw);
    const sinY = Math.sin(yaw);
    const px = -sinY;
    const pz = cosY;

    for (let s = 0; s < segs; s++) {
      const t0 = s / segs;
      const t1 = (s + 1) / segs;
      const r0 = t0 * frondLength;
      const r1 = t1 * frondLength;
      const y0 = Math.sin(t0 * Math.PI * 0.72) * archUp - t0 * t0 * droop;
      const y1 = Math.sin(t1 * Math.PI * 0.72) * archUp - t1 * t1 * droop;
      const w0 = frondWidth * Math.sin(Math.max(0.08, t0) * Math.PI * 0.88);
      const w1 = frondWidth * Math.sin(Math.min(0.98, t1) * Math.PI * 0.92) * (s === segs - 1 ? 0.14 : 1);

      const x0L = cosY * r0 - px * w0;
      const z0L = sinY * r0 - pz * w0;
      const x0R = cosY * r0 + px * w0;
      const z0R = sinY * r0 + pz * w0;
      const x1L = cosY * r1 - px * w1;
      const z1L = sinY * r1 - pz * w1;
      const x1R = cosY * r1 + px * w1;
      const z1R = sinY * r1 + pz * w1;

      positions.push(
        x0L, y0, z0L,
        x1L, y1, z1L,
        x1R, y1, z1R,
        x0L, y0, z0L,
        x1R, y1, z1R,
        x0R, y0, z0R
      );
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.computeVertexNormals();
  return geo;
}

export function buildWildlifeIslandWorld(
  initialActors: WildlifeIslandActor[],
  isSoftwareGl = false
): WildlifeIslandWorldHandle {
  const group = new THREE.Group();
  group.name = 'VanaWildlifeSanctuaryIsland';
  const cx = WILDLIFE_ISLAND_CENTER.x;
  const cz = WILDLIFE_ISLAND_CENTER.z;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  // =========================================================================
  // 1. PROCEDURAL COAT, SIGNAGE & SHADOW TEXTURES
  // =========================================================================
  const zebraTex = track(
    makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f4f4ef';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#18181b';
      for (let x = 4; x < w; x += 14) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 7, h * 0.45);
        ctx.lineTo(x + 3, h);
        ctx.lineTo(x - 3, h * 0.55);
        ctx.closePath();
        ctx.fill();
      }
    })
  );

  const giraffeTex = track(
    makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#f2d99b';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#8b4e1e';
      for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 6; col++) {
          const px = col * 22 + (row % 2) * 10 + 4;
          const py = row * 22 + 4;
          ctx.beginPath();
          ctx.roundRect(px, py, 14, 15, 4);
          ctx.fill();
        }
      }
    })
  );

  const tigerTex = track(
    makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#de7c2a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#1c130c';
      for (let x = 5; x < w; x += 17) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x + 6, h * 0.5);
        ctx.lineTo(x + 1, h);
        ctx.lineTo(x - 4, h * 0.52);
        ctx.closePath();
        ctx.fill();
      }
    })
  );

  const deerTex = track(
    makeCanvasTex(128, 128, (ctx, w, h) => {
      ctx.fillStyle = '#b9743a';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#f9eed9';
      for (let i = 0; i < 38; i++) {
        const px = (i * 31 + 9) % w;
        const py = (i * 47 + 11) % h;
        ctx.beginPath();
        ctx.arc(px, py, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
    })
  );

  const shadowTex = track(
    makeCanvasTex(64, 64, (ctx, w, h) => {
      const g = ctx.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2);
      g.addColorStop(0, 'rgba(8, 14, 8, 0.45)');
      g.addColorStop(1, 'rgba(8, 14, 8, 0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, w, h);
    })
  );

  const signTex = track(
    makeCanvasTex(512, 128, (ctx, w, h) => {
      ctx.fillStyle = '#2d1e13';
      ctx.fillRect(0, 0, w, h);
      ctx.strokeStyle = '#e5a94c';
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, w - 16, h - 16);
      ctx.fillStyle = '#fde68a';
      ctx.font = '700 32px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('VANA WILDLIFE ISLAND', w / 2, 58);
      ctx.fillStyle = '#86efac';
      ctx.font = '600 18px system-ui, sans-serif';
      ctx.fillText('ADVENTURE SAFARI · 14 LIVING SPECIES', w / 2, 92);
    })
  );
  signTex.wrapS = THREE.ClampToEdgeWrapping;
  signTex.wrapT = THREE.ClampToEdgeWrapping;

  // =========================================================================
  // 2. MULTI-BIOME ISLAND TERRAIN MESH (Golden Beach, Acacia Savanna, Jungle & Falls)
  // =========================================================================
  const segs = isSoftwareGl ? 68 : 96;
  const terrainSize = 256;
  const terrainGeo = track(new THREE.PlaneGeometry(terrainSize, terrainSize, segs, segs));
  terrainGeo.rotateX(-Math.PI * 0.5);
  const posAttr = terrainGeo.attributes.position as THREE.BufferAttribute;
  const colors = new Float32Array(posAttr.count * 3);

  const cSand = new THREE.Color(0xdcc28c);
  const cSavannaGold = new THREE.Color(0x9a9c3e);
  const cSavannaDry = new THREE.Color(0xb6994b);
  const cJungleDeep = new THREE.Color(0x215d2c);
  const cJungleLush = new THREE.Color(0x317635);
  const cCliffRock = new THREE.Color(0x4b4e54);
  const cLagoonBed = new THREE.Color(0x266564);
  const cTrailDirt = new THREE.Color(0x9a7a52);
  const cWork = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const lx = posAttr.getX(i);
    const lz = posAttr.getZ(i);
    const wx = cx + lx;
    const wz = cz + lz;
    let y = applyWildlifeIslandTerrainHeight(wx, wz, -3.8);
    const dist = Math.hypot(lx, lz);
    if (dist > WILDLIFE_ISLAND_LAND_RADIUS + 14) {
      const sinkT = Math.min(1, (dist - (WILDLIFE_ISLAND_LAND_RADIUS + 14)) / 18);
      y = y * (1 - sinkT) + -14.0 * sinkT;
    }
    posAttr.setY(i, y);

    const biomeMix = THREE.MathUtils.smoothstep(lx, -30, 28); // 0 = West Savanna, 1 = East Jungle
    const patch = Math.sin(lx * 0.055 + lz * 0.04) * 0.5 + 0.5;
    const savannaCol = cWork.copy(cSavannaGold).lerp(cSavannaDry, patch * 0.55).clone();
    const jungleCol = cWork.copy(cJungleDeep).lerp(cJungleLush, patch * 0.72).clone();
    cWork.copy(savannaCol).lerp(jungleCol, biomeMix);

    // Golden beach rim
    if (y < 1.55) {
      const sandT = 1 - THREE.MathUtils.clamp((y - 0.1) / 1.45, 0, 1);
      cWork.lerp(cSand, sandT * 0.82);
    }

    // Eagle's Peak rocky waterfall cliff
    if (y > 7.5) {
      const cliffT = THREE.MathUtils.clamp((y - 7.5) / 8.5, 0, 1);
      cWork.lerp(cCliffRock, 0.4 + cliffT * 0.55);
    }

    // Turquoise lagoon bed & shore
    const lagD = wildlifeLagoonNormDist(wx, wz);
    if (lagD < 1.16) {
      const bedT = 1 - THREE.MathUtils.clamp((lagD - 0.68) / 0.48, 0, 1);
      cWork.lerp(cLagoonBed, bedT * 0.85);
    }

    // Safari dirt trail from Basecamp (0, 74) -> Suspension Bridge (0, 16) -> Watchtower (44, 34)
    const dCampTrail = Math.abs(lx) < 5.5 && lz > 14 && lz < 86 ? 1 - Math.abs(lx) / 5.5 : 0;
    const dCampPlaza = Math.hypot(lx, lz - 74) < 13 ? 1 - Math.hypot(lx, lz - 74) / 13 : 0;
    const trailT = Math.max(dCampTrail * 0.55, dCampPlaza * 0.52);
    if (trailT > 0.02) {
      cWork.lerp(cTrailDirt, trailT);
    }

    colors[i * 3] = cWork.r;
    colors[i * 3 + 1] = cWork.g;
    colors[i * 3 + 2] = cWork.b;
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = track(
    new THREE.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      metalness: 0.02,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.position.set(cx, 0.06, cz);
  terrainMesh.receiveShadow = !isSoftwareGl;
  group.add(terrainMesh);

  // =========================================================================
  // 3. EMERALD WATERING LAGOON & EAGLE'S PEAK ANIMATED WATERFALL
  // =========================================================================
  const lagoonGeo = track(new THREE.CircleGeometry(1, 40));
  lagoonGeo.rotateX(-Math.PI * 0.5);
  const lagoonMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x1ea89e,
      emissive: 0x0b4f52,
      emissiveIntensity: 0.22,
      roughness: 0.14,
      metalness: 0.22,
      transparent: true,
      opacity: 0.88,
    })
  );
  const lagoonMesh = new THREE.Mesh(lagoonGeo, lagoonMat);
  lagoonMesh.scale.set(WILDLIFE_LAGOON_RX * 0.99, 1, WILDLIFE_LAGOON_RZ * 0.99);
  lagoonMesh.position.set(
    cx + WILDLIFE_LAGOON_CENTER.lx,
    WILDLIFE_LAGOON_WATER_Y,
    cz + WILDLIFE_LAGOON_CENTER.lz
  );
  group.add(lagoonMesh);

  // Flowing stream connecting Eagle's Peak cliff base -> Emerald Lagoon
  const streamGeo = track(new THREE.PlaneGeometry(5.6, 30, 1, 6));
  streamGeo.rotateX(-Math.PI * 0.5);
  const streamMesh = new THREE.Mesh(streamGeo, lagoonMat);
  streamMesh.position.set(cx + 5.2, WILDLIFE_LAGOON_WATER_Y + 0.08, cz - 35);
  group.add(streamMesh);

  // Animated Waterfall Curtain plunging down Eagle's Peak (local +6, -50)
  const wfMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xdff8ff,
      emissive: 0x67e8f9,
      emissiveIntensity: 0.25,
      roughness: 0.2,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
    })
  );
  const wfRibbons: THREE.Mesh[] = [];
  const wfGeo = track(new THREE.PlaneGeometry(5.8, 15.2, 4, 10));
  for (let i = 0; i < 2; i++) {
    const m = new THREE.Mesh(wfGeo, wfMat);
    m.position.set(cx + WILDLIFE_WATERFALL_PEAK.lx - 0.5 + i * 0.6, 9.4, cz - 49.5 + i * 0.45);
    m.rotation.x = -0.22;
    group.add(m);
    wfRibbons.push(m);
  }

  // Waterfall plunge pool mist rings
  const foamRingGeo = track(new THREE.RingGeometry(2.2, 5.4, 24));
  foamRingGeo.rotateX(-Math.PI * 0.5);
  const foamRingMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xe6fbff,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    })
  );
  const foamRing = new THREE.Mesh(foamRingGeo, foamRingMat);
  foamRing.position.set(cx + 5.6, WILDLIFE_LAGOON_WATER_Y + 0.14, cz - 47.0);
  group.add(foamRing);

  // =========================================================================
  // 4. SAFARI BASECAMP, WOODEN ARRIVAL PIER, SUSPENSION BRIDGE & WATCHTOWER
  // =========================================================================
  const timberMat = track(new THREE.MeshStandardMaterial({ color: 0x6f4a2b, roughness: 0.88 }));
  const plankMat = track(new THREE.MeshStandardMaterial({ color: 0x8f623c, roughness: 0.84 }));
  const ropeMat = track(new THREE.MeshStandardMaterial({ color: 0xc2a26b, roughness: 0.92 }));
  const tentMat = track(new THREE.MeshStandardMaterial({ color: 0xdfd0ad, roughness: 0.85, side: THREE.DoubleSide }));
  const tentTrimMat = track(new THREE.MeshStandardMaterial({ color: 0x2f5e3d, roughness: 0.82 }));
  const thatchMat = track(new THREE.MeshStandardMaterial({ color: 0xa88246, roughness: 0.94 }));
  const brassMat = track(new THREE.MeshStandardMaterial({ color: 0xd4a446, roughness: 0.28, metalness: 0.82 }));
  const fireGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfb923c,
      emissive: 0xf97316,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    })
  );
  const lanternMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xfbbf24,
      emissiveIntensity: 1.2,
      roughness: 0.25,
    })
  );

  // 4A. Wooden Arrival Pier (south cove lz: 96..118)
  const pierLen = WILDLIFE_PIER_BOUNDS.maxLz - WILDLIFE_PIER_BOUNDS.minLz;
  const pierDeckGeo = track(new THREE.BoxGeometry(6.6, 0.32, pierLen));
  const pierDeck = new THREE.Mesh(pierDeckGeo, plankMat);
  pierDeck.position.set(cx, WILDLIFE_PIER_BOUNDS.deckY - 0.16, cz + (WILDLIFE_PIER_BOUNDS.minLz + WILDLIFE_PIER_BOUNDS.maxLz) * 0.5);
  group.add(pierDeck);

  const postGeo = track(new THREE.CylinderGeometry(0.18, 0.22, 4.4, 7));
  for (let pz = WILDLIFE_PIER_BOUNDS.minLz + 1; pz <= WILDLIFE_PIER_BOUNDS.maxLz - 1; pz += 4.5) {
    for (const sx of [-3.0, 3.0]) {
      const post = new THREE.Mesh(postGeo, timberMat);
      post.position.set(cx + sx, WILDLIFE_PIER_BOUNDS.deckY - 0.8, cz + pz);
      group.add(post);
    }
  }

  // 4B. Rustic Safari Basecamp Entrance Archway (at local 0, +67)
  const campY = applyWildlifeIslandTerrainHeight(cx, cz + 67, 2.2);
  const archGroup = new THREE.Group();
  archGroup.position.set(cx, campY, cz + 67);
  const archPostGeo = track(new THREE.CylinderGeometry(0.32, 0.42, 6.2, 8));
  for (const sx of [-4.4, 4.4]) {
    const p = new THREE.Mesh(archPostGeo, timberMat);
    p.position.set(sx, 3.1, 0);
    archGroup.add(p);
    const lamp = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 8, 8)), lanternMat);
    lamp.position.set(sx, 6.35, 0);
    archGroup.add(lamp);
  }
  const beam = new THREE.Mesh(track(new THREE.BoxGeometry(10.2, 0.55, 0.55)), timberMat);
  beam.position.set(0, 5.75, 0);
  archGroup.add(beam);

  const signBoard = new THREE.Mesh(
    track(new THREE.BoxGeometry(7.2, 1.8, 0.22)),
    track(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.65 }))
  );
  signBoard.position.set(0, 5.1, 0.26);
  archGroup.add(signBoard);
  group.add(archGroup);

  // Two Safari Expedition Canvas Tents + Campfire Ring
  const buildSafariTent = (lx: number, lz: number, yaw: number) => {
    const ty = applyWildlifeIslandTerrainHeight(cx + lx, cz + lz, 2.2);
    const tg = new THREE.Group();
    tg.position.set(cx + lx, ty, cz + lz);
    tg.rotation.y = yaw;
    const base = new THREE.Mesh(track(new THREE.BoxGeometry(4.6, 0.24, 5.4)), plankMat);
    base.position.y = 0.12;
    tg.add(base);
    const wall = new THREE.Mesh(track(new THREE.BoxGeometry(4.1, 1.85, 4.8)), tentMat);
    wall.position.y = 1.14;
    tg.add(wall);
    const roof = new THREE.Mesh(track(new THREE.ConeGeometry(3.65, 1.75, 4)), tentTrimMat);
    roof.position.y = 2.92;
    roof.rotation.y = Math.PI * 0.25;
    tg.add(roof);
    const pole = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.08, 2.2, 6)), timberMat);
    pole.position.set(0, 1.1, 2.45);
    tg.add(pole);
    group.add(tg);
  };
  buildSafariTent(-9.5, 76, 0.45);
  buildSafariTent(9.5, 75, -0.5);

  // Glowing Safari Campfire at (5.5, 69)
  const fireY = applyWildlifeIslandTerrainHeight(cx + 5.5, cz + 69, 2.2);
  const fireGroup = new THREE.Group();
  fireGroup.position.set(cx + 5.5, fireY, cz + 69);
  const stoneGeo = track(new THREE.DodecahedronGeometry(0.32, 0));
  const stoneMat = track(new THREE.MeshStandardMaterial({ color: 0x57534e, roughness: 0.92 }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const st = new THREE.Mesh(stoneGeo, stoneMat);
    st.position.set(Math.cos(a) * 0.85, 0.16, Math.sin(a) * 0.85);
    fireGroup.add(st);
  }
  const flameMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.45, 1.15, 6)), fireGlowMat);
  flameMesh.position.y = 0.58;
  fireGroup.add(flameMesh);
  group.add(fireGroup);

  // 4C. Walkable Arched Rope & Timber Suspension Bridge (lx: -24..+30 at lz = 16)
  const bridgeGroup = new THREE.Group();
  const bMinX = WILDLIFE_BRIDGE_BOUNDS.minLx;
  const bMaxX = WILDLIFE_BRIDGE_BOUNDS.maxLx;
  const bSpan = bMaxX - bMinX;
  const bPlanks = 28;
  const bPlankGeo = track(new THREE.BoxGeometry(bSpan / bPlanks + 0.12, 0.22, WILDLIFE_BRIDGE_BOUNDS.halfWidthZ * 2));
  for (let i = 0; i < bPlanks; i++) {
    const u = (i + 0.5) / bPlanks;
    const lx = bMinX + u * bSpan;
    const y =
      WILDLIFE_BRIDGE_BOUNDS.endY +
      Math.sin(u * Math.PI) * (WILDLIFE_BRIDGE_BOUNDS.crownY - WILDLIFE_BRIDGE_BOUNDS.endY);
    const plank = new THREE.Mesh(bPlankGeo, plankMat);
    plank.position.set(cx + lx, y - 0.11, cz + WILDLIFE_BRIDGE_BOUNDS.centerLz);
    bridgeGroup.add(plank);
  }
  // Bridge anchor pylons & handrail posts
  const pylonGeo = track(new THREE.CylinderGeometry(0.28, 0.34, 5.4, 7));
  for (const px of [bMinX, 0, bMaxX]) {
    const u = (px - bMinX) / bSpan;
    const py =
      WILDLIFE_BRIDGE_BOUNDS.endY +
      Math.sin(u * Math.PI) * (WILDLIFE_BRIDGE_BOUNDS.crownY - WILDLIFE_BRIDGE_BOUNDS.endY);
    for (const sz of [-2.2, 2.2]) {
      const pyMesh = new THREE.Mesh(pylonGeo, timberMat);
      pyMesh.position.set(cx + px, py - 0.4, cz + WILDLIFE_BRIDGE_BOUNDS.centerLz + sz);
      bridgeGroup.add(pyMesh);
    }
  }
  // Catenary suspension ropes along both sides
  for (const sz of [-2.15, 2.15]) {
    const pts: THREE.Vector3[] = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const lx = bMinX + u * bSpan;
      const y =
        WILDLIFE_BRIDGE_BOUNDS.endY +
        Math.sin(u * Math.PI) * (WILDLIFE_BRIDGE_BOUNDS.crownY - WILDLIFE_BRIDGE_BOUNDS.endY) +
        1.15;
      pts.push(new THREE.Vector3(cx + lx, y, cz + WILDLIFE_BRIDGE_BOUNDS.centerLz + sz));
    }
    const ropeCurve = new THREE.CatmullRomCurve3(pts);
    const ropeGeo = track(new THREE.TubeGeometry(ropeCurve, 24, 0.08, 6, false));
    bridgeGroup.add(new THREE.Mesh(ropeGeo, ropeMat));
  }
  group.add(bridgeGroup);

  // 4D. Walkable Elevated Safari Watchtower + Climbable Wooden Ramp (lx = 44, lz = 26, deckY = 9.2m)
  const towerGroup = new THREE.Group();
  const tx = cx + WILDLIFE_WATCHTOWER.lx;
  const tz = cz + WILDLIFE_WATCHTOWER.lz;
  const tBaseY = WILDLIFE_WATCHTOWER.baseY;
  const tDeckY = WILDLIFE_WATCHTOWER.deckY;
  const tHalf = WILDLIFE_WATCHTOWER.deckHalfSize;

  // 4 Sturdy corner columns
  const colH = tDeckY - tBaseY + 3.4;
  const colGeo = track(new THREE.CylinderGeometry(0.28, 0.34, colH, 8));
  for (const sx of [-tHalf + 0.5, tHalf - 0.5]) {
    for (const sz of [-tHalf + 0.5, tHalf - 0.5]) {
      const col = new THREE.Mesh(colGeo, timberMat);
      col.position.set(tx + sx, tBaseY + colH * 0.5 - 0.4, tz + sz);
      towerGroup.add(col);
    }
  }
  // Panoramic lookout deck floor
  const deckMesh = new THREE.Mesh(track(new THREE.BoxGeometry(tHalf * 2, 0.36, tHalf * 2)), plankMat);
  deckMesh.position.set(tx, tDeckY - 0.18, tz);
  towerGroup.add(deckMesh);

  // Safety railings around deck (leave South ramp entry open!)
  const railGeoX = track(new THREE.BoxGeometry(tHalf * 2, 0.16, 0.16));
  const railGeoZ = track(new THREE.BoxGeometry(0.16, 0.16, tHalf * 2));
  const northRail = new THREE.Mesh(railGeoX, timberMat);
  northRail.position.set(tx, tDeckY + 1.05, tz - tHalf + 0.15);
  towerGroup.add(northRail);
  for (const sx of [-tHalf + 0.15, tHalf - 0.15]) {
    const r = new THREE.Mesh(railGeoZ, timberMat);
    r.position.set(tx + sx, tDeckY + 1.05, tz);
    towerGroup.add(r);
  }
  // Safari thatched roof canopy over lookout deck
  const towerRoof = new THREE.Mesh(track(new THREE.ConeGeometry(tHalf * 1.62, 2.5, 4)), thatchMat);
  towerRoof.position.set(tx, tDeckY + 4.2, tz);
  towerRoof.rotation.y = Math.PI * 0.25;
  towerGroup.add(towerRoof);

  // Brass Safari Spotting Binoculars mounted on the West lookout rail!
  const binoPost = new THREE.Mesh(track(new THREE.CylinderGeometry(0.08, 0.1, 1.3, 6)), brassMat);
  binoPost.position.set(tx - tHalf + 0.55, tDeckY + 0.65, tz - 0.8);
  const binoBody = new THREE.Mesh(track(new THREE.BoxGeometry(0.52, 0.22, 0.38)), brassMat);
  binoBody.position.set(tx - tHalf + 0.45, tDeckY + 1.35, tz - 0.8);
  towerGroup.add(binoPost, binoBody);

  // Climbable Wooden Ramp from (lz=42, y=3.55) up to (lz=30.4, y=9.2)
  const rampRun = WILDLIFE_WATCHTOWER.rampStartLz - WILDLIFE_WATCHTOWER.rampEndLz;
  const rampRise = tDeckY - tBaseY;
  const rampLen = Math.hypot(rampRun, rampRise);
  const rampPitch = Math.atan2(rampRise, rampRun);
  const rampMesh = new THREE.Mesh(
    track(new THREE.BoxGeometry(WILDLIFE_WATCHTOWER.rampHalfWidthX * 2, 0.26, rampLen)),
    plankMat
  );
  rampMesh.position.set(
    tx,
    (tBaseY + tDeckY) * 0.5 - 0.13,
    cz + (WILDLIFE_WATCHTOWER.rampStartLz + WILDLIFE_WATCHTOWER.rampEndLz) * 0.5
  );
  rampMesh.rotation.x = rampPitch;
  towerGroup.add(rampMesh);
  group.add(towerGroup);

  // =========================================================================
  // 5. INSTANCED MULTI-BIOME FOLIAGE (Acacias, Jungle Canopy, Palms, Ferns & Rocks)
  // =========================================================================
  const acaciaSpots: Array<[number, number, number]> = [];
  const jungleSpots: Array<[number, number, number]> = [];
  const palmSpots: Array<[number, number, number]> = [];
  const fernSpots: Array<[number, number, number]> = [];
  const rockSpots: Array<[number, number, number]> = [];

  const isReservedSpot = (lx: number, lz: number): boolean => {
    const r = Math.hypot(lx, lz);
    if (r > WILDLIFE_ISLAND_LAND_RADIUS - 7) return true;
    const wx = cx + lx;
    const wz = cz + lz;
    if (wildlifeLagoonNormDist(wx, wz) < 1.12) return true;
    if (Math.hypot(lx, lz - 74) < 15.5) return true; // Safari Basecamp
    if (Math.abs(lx) < 6 && lz > 12 && lz < 98) return true; // Main trail
    if (Math.hypot(lx - WILDLIFE_WATCHTOWER.lx, lz - 32) < 13) return true; // Watchtower & ramp
    if (lx >= -26 && lx <= 32 && Math.abs(lz - 16) < 5.5) return true; // Suspension bridge
    if (Math.hypot(lx - 6, lz + 54) < 14) return true; // Waterfall plunge zone
    return false;
  };

  for (let i = 0; i < 420; i++) {
    const ang = (i * 2.3999632) % (Math.PI * 2);
    const rad = 16 + Math.sqrt((i + 0.5) / 420) * (WILDLIFE_ISLAND_LAND_RADIUS - 24);
    const lx = Math.cos(ang) * rad;
    const lz = Math.sin(ang) * rad;
    if (isReservedSpot(lx, lz)) continue;

    const wx = cx + lx;
    const wz = cz + lz;
    const sc = 0.8 + ((i * 43) % 100) / 100 * 0.55;
    const lagD = wildlifeLagoonNormDist(wx, wz);

    if (lagD < 1.55 || rad > WILDLIFE_ISLAND_LAND_RADIUS - 22) {
      palmSpots.push([wx, wz, sc * 0.92]);
    } else if (lx < -14) {
      // West Acacia Savanna Plains — wide open sunlit umbrella acacias!
      if (i % 3 === 0) acaciaSpots.push([wx, wz, sc * 1.1]);
      else if (i % 7 === 0) rockSpots.push([wx, wz, 0.8 + (i % 3) * 0.45]);
    } else {
      // East & NE Emerald Jungle Canopy — dense lush jungle trees & giant ferns!
      if (i % 3 === 0) jungleSpots.push([wx, wz, sc * 1.05]);
      else if (i % 3 === 1) fernSpots.push([wx, wz, sc * 1.0]);
      else palmSpots.push([wx, wz, sc * 0.9]);
    }
  }

  // Extra boulders around lagoon shore & Eagle's Peak cliff base
  for (let i = 0; i < 36; i++) {
    const a = (i / 36) * Math.PI * 2;
    const lx = WILDLIFE_LAGOON_CENTER.lx + Math.cos(a) * (WILDLIFE_LAGOON_RX + 2.8);
    const lz = WILDLIFE_LAGOON_CENTER.lz + Math.sin(a) * (WILDLIFE_LAGOON_RZ + 2.8);
    if (Math.abs(lz - 16) < 4.5) continue;
    rockSpots.push([cx + lx, cz + lz, 0.7 + (i % 4) * 0.35]);
  }

  const dummy = new THREE.Object3D();
  const cInst = new THREE.Color();
  const tintCanopyMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.84 }));
  const tintPalmMat = track(
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.76, side: THREE.DoubleSide })
  );
  const tintBarkMat = track(new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92 }));
  const boulderMat = track(new THREE.MeshStandardMaterial({ color: 0x625f58, roughness: 0.93 }));

  // 5A. Umbrella Acacia Trees (West Savanna)
  if (acaciaSpots.length > 0) {
    const aTrunkGeo = track(new THREE.CylinderGeometry(0.24, 0.46, 6.2, 6));
    const aTopGeo = track(new THREE.CylinderGeometry(4.8, 2.2, 1.35, 8));
    const tInst = new THREE.InstancedMesh(aTrunkGeo, tintBarkMat, acaciaSpots.length);
    const cInstMesh = new THREE.InstancedMesh(aTopGeo, tintCanopyMat, acaciaSpots.length);
    const acaciaPalette = [0x4c7c2c, 0x5c8931, 0x3e6d29, 0x6a8e34];
    acaciaSpots.forEach(([px, pz, sc], idx) => {
      const py = applyWildlifeIslandTerrainHeight(px, pz, 2.5);
      dummy.position.set(px, py + 2.9 * sc, pz);
      dummy.rotation.set(0.06, idx * 1.4, -0.05);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tInst.setMatrixAt(idx, dummy.matrix);
      tInst.setColorAt(idx, cInst.setHex(0x5b4229));

      dummy.position.set(px, py + 6.35 * sc, pz);
      dummy.rotation.set(0, idx * 1.4, 0);
      dummy.scale.set(sc * 1.15, sc * 0.85, sc * 1.05);
      dummy.updateMatrix();
      cInstMesh.setMatrixAt(idx, dummy.matrix);
      cInstMesh.setColorAt(idx, cInst.setHex(acaciaPalette[idx % acaciaPalette.length]));
    });
    for (const m of [tInst, cInstMesh]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    }
  }

  // 5B. Lush Broad-Canopy Emerald Jungle Trees (East Ridge)
  if (jungleSpots.length > 0) {
    const jTrunkGeo = track(new THREE.CylinderGeometry(0.32, 0.65, 7.2, 7));
    const jCrownGeo = track(new THREE.DodecahedronGeometry(3.6, 1));
    jCrownGeo.scale(1.24, 0.72, 1.18);
    const tInst = new THREE.InstancedMesh(jTrunkGeo, tintBarkMat, jungleSpots.length);
    const cInstMesh = new THREE.InstancedMesh(jCrownGeo, tintCanopyMat, jungleSpots.length);
    const junglePalette = [0x1f662d, 0x2a7a34, 0x358838, 0x195729];
    jungleSpots.forEach(([px, pz, sc], idx) => {
      const py = applyWildlifeIslandTerrainHeight(px, pz, 2.5);
      dummy.position.set(px, py + 3.4 * sc, pz);
      dummy.rotation.set(0, idx * 1.1, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tInst.setMatrixAt(idx, dummy.matrix);
      tInst.setColorAt(idx, cInst.setHex(0x4b3421));

      dummy.position.set(px, py + 7.9 * sc, pz);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      cInstMesh.setMatrixAt(idx, dummy.matrix);
      cInstMesh.setColorAt(idx, cInst.setHex(junglePalette[idx % junglePalette.length]));
    });
    for (const m of [tInst, cInstMesh]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    }
  }

  // 5C. Tropical Splayed Palms (Beach Cove & Lagoon Rim)
  if (palmSpots.length > 0) {
    const pTrunkGeo = track(new THREE.CylinderGeometry(0.16, 0.34, 9.4, 6));
    const pCrownGeo = track(buildSplayedRosetteGeo(7, 4.1, 0.64, 1.75, 1.2));
    const tInst = new THREE.InstancedMesh(pTrunkGeo, tintBarkMat, palmSpots.length);
    const cInstMesh = new THREE.InstancedMesh(pCrownGeo, tintPalmMat, palmSpots.length);
    const palmPalette = [0x2c8236, 0x3b963d, 0x247232];
    palmSpots.forEach(([px, pz, sc], idx) => {
      const py = applyWildlifeIslandTerrainHeight(px, pz, 1.5);
      const yaw = idx * 1.3;
      const tiltX = Math.cos(yaw) * 0.14;
      const tiltZ = Math.sin(yaw) * 0.14;
      dummy.position.set(px, py + 4.5 * sc, pz);
      dummy.rotation.set(tiltX, yaw, tiltZ);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      tInst.setMatrixAt(idx, dummy.matrix);
      tInst.setColorAt(idx, cInst.setHex(0x63482d));

      dummy.position.set(px + Math.sin(tiltZ) * -3.6 * sc, py + 9.0 * sc, pz + Math.sin(tiltX) * 3.6 * sc);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      cInstMesh.setMatrixAt(idx, dummy.matrix);
      cInstMesh.setColorAt(idx, cInst.setHex(palmPalette[idx % palmPalette.length]));
    });
    for (const m of [tInst, cInstMesh]) {
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
      m.computeBoundingSphere();
      group.add(m);
    }
  }

  // 5D. Lush Jungle Ferns & Undergrowth
  if (fernSpots.length > 0) {
    const fGeo = track(buildSplayedRosetteGeo(6, 1.8, 0.38, 0.3, 0.82));
    const fInst = new THREE.InstancedMesh(fGeo, tintPalmMat, fernSpots.length);
    const fernPalette = [0x2e8234, 0x3f963a, 0x4ca33f];
    fernSpots.forEach(([px, pz, sc], idx) => {
      const py = applyWildlifeIslandTerrainHeight(px, pz, 2.5);
      dummy.position.set(px, py + 0.08, pz);
      dummy.rotation.set(0, idx * 1.2, 0);
      dummy.scale.set(sc, sc, sc);
      dummy.updateMatrix();
      fInst.setMatrixAt(idx, dummy.matrix);
      fInst.setColorAt(idx, cInst.setHex(fernPalette[idx % fernPalette.length]));
    });
    fInst.instanceMatrix.needsUpdate = true;
    if (fInst.instanceColor) fInst.instanceColor.needsUpdate = true;
    fInst.computeBoundingSphere();
    group.add(fInst);
  }

  // 5E. Sunlit Savanna & Lagoon Boulders
  if (rockSpots.length > 0) {
    const rGeo = track(new THREE.DodecahedronGeometry(1.7, 0));
    const rInst = new THREE.InstancedMesh(rGeo, boulderMat, rockSpots.length);
    rockSpots.forEach(([px, pz, sc], idx) => {
      const py = applyWildlifeIslandTerrainHeight(px, pz, 2.0);
      dummy.position.set(px, py + sc * 0.45, pz);
      dummy.rotation.set(idx * 0.5, idx * 1.1, idx * 0.3);
      dummy.scale.set(sc * 1.35, sc * 0.78, sc);
      dummy.updateMatrix();
      rInst.setMatrixAt(idx, dummy.matrix);
    });
    rInst.instanceMatrix.needsUpdate = true;
    rInst.computeBoundingSphere();
    group.add(rInst);
  }

  // =========================================================================
  // 6. COMPOSITE MULTI-PART 3D WILDLIFE ANIMAL RIGS (45 LIVELY ACTORS, 14 SPECIES!)
  // =========================================================================
  const eyeMat = track(new THREE.MeshStandardMaterial({ color: 0x101014, roughness: 0.1, metalness: 0.25 }));
  const pantherEyeMat = track(
    new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x84cc16, emissiveIntensity: 1.4, roughness: 0.15 })
  );
  const shadowGeo = track(new THREE.PlaneGeometry(2.4, 2.8));
  shadowGeo.rotateX(-Math.PI * 0.5);
  const shadowMat = track(
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false, opacity: 0.65 })
  );

  const buildAnimalRig = (actor: WildlifeIslandActor): AnimalRig => {
    const spec = getWildlifeIslandSpecies(actor.speciesId);
    const id = actor.speciesId;
    const root = new THREE.Group();
    const body = new THREE.Group();
    const head = new THREE.Group();
    const legs: THREE.Object3D[] = [];
    let tail: THREE.Object3D | undefined;
    let trunk: THREE.Object3D | undefined;
    let ears: THREE.Object3D[] | undefined;
    let leftWing: THREE.Object3D | undefined;
    let rightWing: THREE.Object3D | undefined;

    const coatMap =
      id === 'zebra'
        ? zebraTex
        : id === 'giraffe'
        ? giraffeTex
        : id === 'bengal_tiger'
        ? tigerTex
        : id === 'spotted_deer'
        ? deerTex
        : null;

    const primaryMat = track(
      new THREE.MeshStandardMaterial({
        color: coatMap ? 0xffffff : spec.primaryHex,
        map: coatMap,
        roughness: id === 'nile_crocodile' ? 0.45 : 0.82,
        metalness: 0.04,
      })
    );
    const secondaryMat = track(
      new THREE.MeshStandardMaterial({ color: spec.secondaryHex, roughness: 0.84, metalness: 0.04 })
    );
    const accentMat = track(
      new THREE.MeshStandardMaterial({ color: spec.accentHex, roughness: 0.44, metalness: 0.08 })
    );

    let baseBodyY = 0;

    if (id === 'golden_eagle') {
      // Soaring Golden Eagle (body, golden head, hooked beak, fanned tail, 2 wide flapping wings)
      const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.28, 0.72, 4, 8)), primaryMat);
      torso.rotation.x = Math.PI * 0.5;
      body.add(torso);

      head.position.set(0, 0.14, 0.58);
      const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.22, 8, 8)), secondaryMat);
      const beak = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.28, 5)), accentMat);
      beak.rotation.x = Math.PI * 0.55;
      beak.position.set(0, -0.02, 0.24);
      head.add(skull, beak);
      body.add(head);

      const tailFan = new THREE.Mesh(track(new THREE.ConeGeometry(0.36, 0.65, 5)), secondaryMat);
      tailFan.rotation.x = -Math.PI * 0.5;
      tailFan.scale.set(1.3, 1, 0.18);
      tailFan.position.set(0, 0.02, -0.68);
      body.add(tailFan);
      tail = tailFan;

      const wingGeo = track(new THREE.BoxGeometry(1.65, 0.07, 0.58));
      const lPivot = new THREE.Group();
      lPivot.position.set(-0.22, 0.08, 0.05);
      const lMesh = new THREE.Mesh(wingGeo, primaryMat);
      lMesh.position.x = -0.82;
      lPivot.add(lMesh);

      const rPivot = new THREE.Group();
      rPivot.position.set(0.22, 0.08, 0.05);
      const rMesh = new THREE.Mesh(wingGeo, primaryMat);
      rMesh.position.x = 0.82;
      rPivot.add(rMesh);

      body.add(lPivot, rPivot);
      leftWing = lPivot;
      rightWing = rPivot;
    } else if (id === 'pink_flamingo') {
      // Tall wading Pink Flamingo (slender stilt legs, pink feathered oval body, S-neck, curved beak)
      baseBodyY = 1.12;
      body.position.y = baseBodyY;
      const torso = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 10, 8)), primaryMat);
      torso.scale.set(0.85, 0.88, 1.35);
      body.add(torso);

      const legGeo = track(new THREE.CylinderGeometry(0.025, 0.022, 1.15, 5));
      for (const sx of [-0.1, 0.1]) {
        const legPivot = new THREE.Group();
        legPivot.position.set(sx, 1.05, 0);
        const legMesh = new THREE.Mesh(legGeo, secondaryMat);
        legMesh.position.y = -0.56;
        legPivot.add(legMesh);
        root.add(legPivot);
        legs.push(legPivot);
      }

      head.position.set(0, 0.18, 0.34);
      const neck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.055, 0.075, 0.85, 6)), primaryMat);
      neck.position.set(0, 0.38, 0.1);
      neck.rotation.x = 0.25;
      const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.12, 8, 8)), primaryMat);
      skull.position.set(0, 0.82, 0.24);
      const beak = new THREE.Mesh(track(new THREE.ConeGeometry(0.055, 0.24, 5)), accentMat);
      beak.position.set(0, 0.74, 0.38);
      beak.rotation.x = Math.PI * 0.72;
      head.add(neck, skull, beak);
      body.add(head);
    } else if (id === 'nile_crocodile') {
      // Armored Emerald Lagoon Crocodile (long ridge-scaled hull, wide snout, swishing swim tail)
      baseBodyY = 0.36;
      body.position.y = baseBodyY;
      const torso = new THREE.Mesh(track(new THREE.BoxGeometry(0.82, 0.38, 2.3)), primaryMat);
      body.add(torso);
      // Dorsal armor scutes
      const scuteGeo = track(new THREE.ConeGeometry(0.12, 0.2, 4));
      for (let s = -0.8; s <= 0.8; s += 0.4) {
        const sc = new THREE.Mesh(scuteGeo, secondaryMat);
        sc.position.set(0, 0.24, s);
        body.add(sc);
      }
      head.position.set(0, 0.04, 1.25);
      const jaw = new THREE.Mesh(track(new THREE.BoxGeometry(0.56, 0.24, 1.15)), primaryMat);
      jaw.position.set(0, -0.02, 0.52);
      head.add(jaw);
      for (const sx of [-0.22, 0.22]) {
        const eye = new THREE.Mesh(track(new THREE.SphereGeometry(0.06, 6, 6)), eyeMat);
        eye.position.set(sx, 0.14, 0.18);
        head.add(eye);
      }
      body.add(head);

      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0, -1.15);
      const tailMesh = new THREE.Mesh(track(new THREE.ConeGeometry(0.32, 1.9, 6)), secondaryMat);
      tailMesh.rotation.x = -Math.PI * 0.5;
      tailMesh.position.z = -0.95;
      tailPivot.add(tailMesh);
      body.add(tailPivot);
      tail = tailPivot;

      const legGeo = track(new THREE.CylinderGeometry(0.09, 0.08, 0.42, 6));
      for (const [sx, sz] of [
        [-0.46, 0.72],
        [0.46, 0.72],
        [-0.46, -0.72],
        [0.46, -0.72],
      ]) {
        const lp = new THREE.Group();
        lp.position.set(sx, 0.34, sz);
        const lm = new THREE.Mesh(legGeo, secondaryMat);
        lm.position.y = -0.18;
        lp.add(lm);
        root.add(lp);
        legs.push(lp);
      }
    } else if (id === 'silverback_gorilla') {
      // Broad-shouldered Silverback Gorilla (silver saddle back, muscular forearms, expressive brow)
      baseBodyY = 1.05;
      body.position.y = baseBodyY;
      const torso = new THREE.Mesh(track(new THREE.CapsuleGeometry(0.55, 0.65, 5, 8)), primaryMat);
      torso.rotation.x = 0.48;
      body.add(torso);
      const saddle = new THREE.Mesh(track(new THREE.SphereGeometry(0.48, 8, 8)), secondaryMat);
      saddle.scale.set(1.05, 0.58, 1.15);
      saddle.position.set(0, 0.26, -0.15);
      body.add(saddle);

      head.position.set(0, 0.62, 0.48);
      const skull = new THREE.Mesh(track(new THREE.SphereGeometry(0.32, 8, 8)), primaryMat);
      const face = new THREE.Mesh(track(new THREE.BoxGeometry(0.34, 0.26, 0.22)), accentMat);
      face.position.set(0, -0.04, 0.22);
      head.add(skull, face);
      body.add(head);

      const armGeo = track(new THREE.CylinderGeometry(0.16, 0.14, 1.25, 6));
      const legGeo = track(new THREE.CylinderGeometry(0.17, 0.15, 0.88, 6));
      for (const sx of [-0.54, 0.54]) {
        const armP = new THREE.Group();
        armP.position.set(sx, 1.22, 0.42);
        const armM = new THREE.Mesh(armGeo, primaryMat);
        armM.position.y = -0.6;
        armP.add(armM);
        root.add(armP);
        legs.push(armP);
      }
      for (const sx of [-0.36, 0.36]) {
        const legP = new THREE.Group();
        legP.position.set(sx, 0.86, -0.36);
        const legM = new THREE.Mesh(legGeo, primaryMat);
        legM.position.y = -0.42;
        legP.add(legM);
        root.add(legP);
        legs.push(legP);
      }
    } else {
      // Rich Anatomical Quadrupeds (Elephant, Giraffe, Zebra, Lion, Rhino, Tiger, Panther, Deer, Wolf, Bear)
      const dims =
        id === 'savanna_elephant'
          ? { bw: 1.5, bh: 1.55, bl: 2.55, legH: 1.55, legR: 0.25, neckY: 0.45, neckZ: 1.38, headR: 0.62 }
          : id === 'giraffe'
          ? { bw: 0.78, bh: 0.92, bl: 1.72, legH: 1.85, legR: 0.095, neckY: 0.65, neckZ: 0.85, headR: 0.28 }
          : id === 'white_rhino'
          ? { bw: 1.18, bh: 1.15, bl: 2.35, legH: 0.95, legR: 0.2, neckY: 0.18, neckZ: 1.24, headR: 0.48 }
          : id === 'zebra'
          ? { bw: 0.66, bh: 0.72, bl: 1.62, legH: 1.05, legR: 0.085, neckY: 0.48, neckZ: 0.82, headR: 0.26 }
          : id === 'african_lion'
          ? { bw: 0.72, bh: 0.68, bl: 1.75, legH: 0.78, legR: 0.115, neckY: 0.26, neckZ: 0.94, headR: 0.32 }
          : id === 'bengal_tiger' || id === 'black_panther'
          ? { bw: 0.64, bh: 0.62, bl: 1.76, legH: 0.74, legR: 0.105, neckY: 0.22, neckZ: 0.95, headR: 0.28 }
          : id === 'grizzly_bear'
          ? { bw: 0.92, bh: 0.88, bl: 1.72, legH: 0.68, legR: 0.16, neckY: 0.22, neckZ: 0.9, headR: 0.34 }
          : id === 'spotted_deer'
          ? { bw: 0.54, bh: 0.58, bl: 1.38, legH: 0.92, legR: 0.07, neckY: 0.45, neckZ: 0.72, headR: 0.22 }
          : /* timber_wolf */ { bw: 0.5, bh: 0.52, bl: 1.32, legH: 0.72, legR: 0.075, neckY: 0.28, neckZ: 0.72, headR: 0.22 };

      baseBodyY = dims.legH + dims.bh * 0.42;
      body.position.y = baseBodyY;

      const torso = new THREE.Mesh(
        track(new THREE.CapsuleGeometry(dims.bw * 0.5, dims.bl * 0.52, 5, 10)),
        primaryMat
      );
      torso.rotation.x = Math.PI * 0.5;
      torso.scale.set(1.0, 1.0, dims.bh / dims.bw);
      body.add(torso);

      // Head & Neck assembly
      head.position.set(0, dims.neckY, dims.neckZ);

      if (id === 'giraffe') {
        const longNeck = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.3, 2.35, 7)), primaryMat);
        longNeck.position.set(0, 1.05, 0.24);
        longNeck.rotation.x = 0.26;
        head.add(longNeck);
        const skull = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 0.28, 0.58)), primaryMat);
        skull.position.set(0, 2.22, 0.68);
        head.add(skull);
        for (const sx of [-0.1, 0.1]) {
          const oss = new THREE.Mesh(track(new THREE.CylinderGeometry(0.03, 0.04, 0.26, 5)), secondaryMat);
          oss.position.set(sx, 2.44, 0.52);
          head.add(oss);
        }
      } else {
        const skull = new THREE.Mesh(track(new THREE.SphereGeometry(dims.headR, 10, 8)), primaryMat);
        head.add(skull);
        const snout = new THREE.Mesh(
          track(new THREE.BoxGeometry(dims.headR * 0.9, dims.headR * 0.7, dims.headR * 1.1)),
          id === 'african_lion' || id === 'timber_wolf' ? accentMat : primaryMat
        );
        snout.position.set(0, -dims.headR * 0.14, dims.headR * 0.72);
        head.add(snout);

        const activeEyeMat = id === 'black_panther' ? pantherEyeMat : eyeMat;
        for (const sx of [-dims.headR * 0.48, dims.headR * 0.48]) {
          const eye = new THREE.Mesh(track(new THREE.SphereGeometry(dims.headR * 0.14, 6, 6)), activeEyeMat);
          eye.position.set(sx, dims.headR * 0.16, dims.headR * 0.78);
          head.add(eye);
        }
      }

      // Species signature accents (Elephant trunk/ears/tusks, Lion mane, Rhino horns, Deer antlers, Zebra mane)
      if (id === 'savanna_elephant') {
        const trunkPivot = new THREE.Group();
        trunkPivot.position.set(0, -0.15, 0.58);
        const tUpper = new THREE.Mesh(track(new THREE.CylinderGeometry(0.18, 0.13, 1.05, 7)), primaryMat);
        tUpper.position.set(0, -0.45, 0.22);
        tUpper.rotation.x = 0.28;
        const tLower = new THREE.Mesh(track(new THREE.CylinderGeometry(0.13, 0.08, 0.78, 7)), primaryMat);
        tLower.position.set(0, -1.2, 0.32);
        tLower.rotation.x = -0.18;
        trunkPivot.add(tUpper, tLower);
        head.add(trunkPivot);
        trunk = trunkPivot;

        const earList: THREE.Object3D[] = [];
        const earGeo = track(new THREE.BoxGeometry(0.1, 0.92, 0.75));
        for (const side of [-1, 1]) {
          const ep = new THREE.Group();
          ep.position.set(side * 0.58, 0.08, -0.05);
          const em = new THREE.Mesh(earGeo, secondaryMat);
          em.position.set(side * 0.32, 0, -0.18);
          ep.add(em);
          head.add(ep);
          earList.push(ep);
        }
        ears = earList;

        const tuskGeo = track(new THREE.ConeGeometry(0.085, 1.08, 6));
        for (const side of [-1, 1]) {
          const tusk = new THREE.Mesh(tuskGeo, accentMat);
          tusk.position.set(side * 0.28, -0.28, 0.76);
          tusk.rotation.x = Math.PI * 0.38;
          tusk.rotation.z = side * -0.15;
          head.add(tusk);
        }
      } else if (id === 'african_lion') {
        const mane = new THREE.Mesh(track(new THREE.DodecahedronGeometry(0.48, 1)), secondaryMat);
        mane.scale.set(1.05, 1.12, 0.82);
        mane.position.set(0, 0.02, -0.12);
        head.add(mane);
      } else if (id === 'white_rhino') {
        const frontHorn = new THREE.Mesh(track(new THREE.ConeGeometry(0.11, 0.82, 6)), accentMat);
        frontHorn.position.set(0, 0.22, 0.84);
        frontHorn.rotation.x = 0.35;
        const backHorn = new THREE.Mesh(track(new THREE.ConeGeometry(0.08, 0.42, 6)), accentMat);
        backHorn.position.set(0, 0.2, 0.48);
        backHorn.rotation.x = 0.22;
        head.add(frontHorn, backHorn);
      } else if (id === 'spotted_deer') {
        const antlerGeo = track(new THREE.CylinderGeometry(0.022, 0.032, 0.68, 5));
        for (const side of [-1, 1]) {
          const main = new THREE.Mesh(antlerGeo, accentMat);
          main.position.set(side * 0.14, 0.42, -0.04);
          main.rotation.z = side * -0.42;
          const tine = new THREE.Mesh(track(new THREE.CylinderGeometry(0.015, 0.022, 0.34, 4)), accentMat);
          tine.position.set(side * 0.26, 0.56, 0.06);
          tine.rotation.x = 0.55;
          head.add(main, tine);
        }
      } else if (id === 'zebra') {
        const maneRidge = new THREE.Mesh(track(new THREE.BoxGeometry(0.12, 0.26, 0.68)), secondaryMat);
        maneRidge.position.set(0, 0.26, -0.26);
        head.add(maneRidge);
      } else {
        // Pointed/rounded ears for Tiger, Panther, Wolf, Bear
        const eGeo = track(new THREE.ConeGeometry(dims.headR * 0.28, dims.headR * 0.42, 5));
        for (const side of [-1, 1]) {
          const eMesh = new THREE.Mesh(eGeo, secondaryMat);
          eMesh.position.set(side * dims.headR * 0.52, dims.headR * 0.78, -0.04);
          head.add(eMesh);
        }
      }
      body.add(head);

      // Swishing tail
      const tailLen =
        id === 'bengal_tiger' || id === 'black_panther' || id === 'african_lion'
          ? 1.15
          : id === 'savanna_elephant' || id === 'giraffe' || id === 'zebra'
          ? 0.88
          : 0.48;
      const tailPivot = new THREE.Group();
      tailPivot.position.set(0, 0.08, -dims.bl * 0.48);
      const tailMesh = new THREE.Mesh(track(new THREE.CylinderGeometry(0.045, 0.03, tailLen, 5)), secondaryMat);
      tailMesh.position.set(0, -tailLen * 0.42, -0.14);
      tailMesh.rotation.x = -0.35;
      tailPivot.add(tailMesh);
      body.add(tailPivot);
      tail = tailPivot;

      // 4 Articulated Legs
      const legGeo = track(new THREE.CylinderGeometry(dims.legR, dims.legR * 0.82, dims.legH, 6));
      const legOffsets: Array<[number, number]> = [
        [-dims.bw * 0.36, dims.bl * 0.34],
        [dims.bw * 0.36, dims.bl * 0.34],
        [-dims.bw * 0.36, -dims.bl * 0.34],
        [dims.bw * 0.36, -dims.bl * 0.34],
      ];
      for (const [lx, lz] of legOffsets) {
        const lp = new THREE.Group();
        lp.position.set(lx, dims.legH, lz);
        const lm = new THREE.Mesh(legGeo, id === 'zebra' ? primaryMat : secondaryMat);
        lm.position.y = -dims.legH * 0.5;
        lp.add(lm);
        root.add(lp);
        legs.push(lp);
      }
    }

    root.add(body);

    // Soft ground contact shadow for grounded animals
    if (!spec.isAirborne) {
      const sh = new THREE.Mesh(shadowGeo, shadowMat);
      sh.position.y = 0.04;
      sh.scale.set(spec.scale * 0.9, 1, spec.scale * 1.15);
      root.add(sh);
    }

    root.scale.setScalar(spec.scale);
    root.position.set(actor.x, actor.y, actor.z);
    root.rotation.y = actor.heading;
    group.add(root);

    return {
      uid: actor.uid,
      speciesId: id,
      root,
      body,
      head,
      legs,
      tail,
      trunk,
      ears,
      leftWing,
      rightWing,
      baseBodyY,
    };
  };

  const rigMap = new Map<string, AnimalRig>();
  for (const actor of initialActors) {
    rigMap.set(actor.uid, buildAnimalRig(actor));
  }

  // =========================================================================
  // 7. FLOATING SUNLIT FOREST POLLEN & FIREFLIES (ZERO ALLOCATIONS IN LOOP)
  // =========================================================================
  const moteCount = isSoftwareGl ? 60 : 120;
  const motePos = new Float32Array(moteCount * 3);
  for (let i = 0; i < moteCount; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = 10 + Math.sqrt((i + 0.5) / moteCount) * 86;
    const wx = cx + Math.cos(a) * r;
    const wz = cz + Math.sin(a) * r;
    const wy = applyWildlifeIslandTerrainHeight(wx, wz, 2.5);
    motePos[i * 3] = wx;
    motePos[i * 3 + 1] = wy + 1.4 + (i % 5) * 1.1;
    motePos[i * 3 + 2] = wz;
  }
  const moteGeo = track(new THREE.BufferGeometry());
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = track(
    new THREE.PointsMaterial({
      color: 0xfef08a,
      size: 0.42,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
  );
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  return {
    group,
    update(actors: WildlifeIslandActor[], elapsed: number, isNight: boolean) {
      // Animate waterfall foam & shimmering lagoon
      foamRing.scale.setScalar(1 + Math.sin(elapsed * 4.2) * 0.14);
      foamRing.rotation.z = elapsed * 0.6;
      for (let i = 0; i < wfRibbons.length; i++) {
        wfRibbons[i].position.y = 9.4 + Math.sin(elapsed * 7.5 + i * 1.9) * 0.25;
      }
      flameMesh.scale.set(
        1 + Math.sin(elapsed * 11) * 0.14,
        1 + Math.cos(elapsed * 13) * 0.18,
        1 + Math.sin(elapsed * 9) * 0.14
      );
      moteMat.opacity = isNight ? 0.92 : 0.48;
      motes.position.y = Math.sin(elapsed * 0.85) * 0.45;

      // Update all 45 animated wildlife rigs
      for (let i = 0; i < actors.length; i++) {
        const a = actors[i];
        const rig = rigMap.get(a.uid);
        if (!rig) continue;

        rig.root.position.set(a.x, a.y, a.z);
        rig.root.rotation.y = a.heading;

        const g = a.gaitPhase;
        const moving =
          a.behavior === 'roaming' ||
          a.behavior === 'sprinting' ||
          a.behavior === 'playful' ||
          a.behavior === 'prowling';
        const amp =
          a.behavior === 'sprinting' || a.behavior === 'playful'
            ? 0.58
            : a.behavior === 'prowling'
            ? 0.34
            : moving
            ? 0.38
            : 0.04;

        // Articulated 4-leg stride or stilt wade
        if (rig.legs.length >= 4) {
          rig.legs[0].rotation.x = Math.sin(g) * amp;
          rig.legs[1].rotation.x = Math.sin(g + Math.PI) * amp;
          rig.legs[2].rotation.x = Math.sin(g + Math.PI) * amp;
          rig.legs[3].rotation.x = Math.sin(g) * amp;
        } else if (rig.legs.length === 2) {
          rig.legs[0].rotation.x = Math.sin(g) * amp * 0.6;
          rig.legs[1].rotation.x = Math.sin(g + Math.PI) * amp * 0.6;
        }

        // Lively playful bounce & predator crouch
        if (rig.baseBodyY > 0) {
          const bounce =
            a.behavior === 'playful' || a.behavior === 'sprinting'
              ? Math.abs(Math.sin(g)) * 0.24
              : a.behavior === 'prowling'
              ? -0.14 + Math.sin(g * 2) * 0.04
              : Math.abs(Math.sin(g)) * (moving ? 0.07 : 0.015);
          rig.body.position.y = rig.baseBodyY + bounce;
        }

        // Expressive head nod (grazing/drinking dips head down; alert perks up!)
        if (a.behavior === 'grazing' || a.behavior === 'drinking') {
          rig.head.rotation.x = 0.42 + Math.sin(elapsed * 2.2 + a.phase) * 0.14;
        } else if (a.behavior === 'alert') {
          rig.head.rotation.x = -0.16 + Math.sin(elapsed * 4.5 + a.phase) * 0.08;
        } else {
          rig.head.rotation.x = Math.sin(g * 0.5) * 0.06;
        }

        // Elephant swinging trunk & flapping ears!
        if (rig.trunk) {
          rig.trunk.rotation.x =
            a.behavior === 'alert'
              ? -0.85 + Math.sin(elapsed * 5.2 + a.phase) * 0.25
              : Math.sin(elapsed * 2.1 + a.phase) * 0.24;
        }
        if (rig.ears) {
          const flap = Math.sin(elapsed * (a.behavior === 'alert' ? 6.5 : 2.6) + a.phase) * 0.28;
          rig.ears[0].rotation.y = 0.25 + flap;
          rig.ears[1].rotation.y = -0.25 - flap;
        }

        // Tail swish (crocodiles whip laterally while swimming!)
        if (rig.tail) {
          rig.tail.rotation.y = Math.sin(elapsed * (a.speciesId === 'nile_crocodile' ? 4.8 : 3.2) + a.phase) * 0.36;
        }

        // Soaring Golden Eagle wingbeat & bank angle
        if (rig.leftWing && rig.rightWing) {
          const flap = Math.sin(g) * 0.48;
          rig.leftWing.rotation.z = flap;
          rig.rightWing.rotation.z = -flap;
          rig.body.rotation.z = Math.sin(elapsed * 0.6 + a.phase) * 0.22;
        }
      }
    },
    dispose() {
      for (const d of disposables) {
        d.dispose();
      }
    },
  };
}
