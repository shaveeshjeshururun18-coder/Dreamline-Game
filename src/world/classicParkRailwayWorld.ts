import * as THREE from 'three';
import {
  CLASSIC_PARK_CENTER,
  CLASSIC_PARK_COTTAGES,
  CLASSIC_PARK_FOOTBRIDGES,
  CLASSIC_PARK_LITTLE_TREES,
  CLASSIC_PARK_OCEAN_BRIDGE,
  CLASSIC_PARK_RAIL_LENGTH_M,
  CLASSIC_PARK_RIVER_END_LZ,
  CLASSIC_PARK_RIVER_START_LZ,
  CLASSIC_PARK_STATION_LOCAL,
  CLASSIC_PARK_STATION_PLATFORM,
  CLASSIC_PARK_STATION_POS,
  classicParkBridgeHeightAt,
  classicParkRiverHalfWidth,
  classicParkRiverLocalX,
  classicParkRiverWaterY,
  sampleClassicParkRail,
  type ClassicParkState,
} from '../game/classicParkRailway';
import { WATER_LEVEL, groundHeightAt, type AabbCollider } from '../game/terrain';
import type { InteractableItem } from '../game/types';

export interface ClassicParkRailwayWorld {
  group: THREE.Group;
  colliders: AabbCollider[];
  interactables: InteractableItem[];
  update: (state: ClassicParkState, elapsed: number, dt: number, lanternStrength: number) => void;
  dispose: () => void;
}

function makeClassicSignTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    // Heritage cream & forest-green enamel station sign
    ctx.fillStyle = '#18382b';
    ctx.fillRect(0, 0, 512, 160);
    ctx.strokeStyle = '#e5c16c';
    ctx.lineWidth = 8;
    ctx.strokeRect(10, 10, 492, 140);
    ctx.strokeStyle = '#f5e6be';
    ctx.lineWidth = 2;
    ctx.strokeRect(20, 20, 472, 120);

    ctx.fillStyle = '#fff5dc';
    ctx.font = 'bold 34px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 68);

    ctx.fillStyle = '#e8c97a';
    ctx.font = '600 18px Georgia, serif';
    ctx.fillText(subtitle, 256, 112);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeClockFaceTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#fff8e6';
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#2c2218';
    ctx.lineWidth = 6;
    ctx.stroke();

    ctx.fillStyle = '#2c2218';
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.arc(64 + Math.cos(a) * 46, 64 + Math.sin(a) * 46, i % 3 === 0 ? 4 : 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = '#1e1812';
    ctx.lineCap = 'round';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(64, 30);
    ctx.stroke();
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(64, 64);
    ctx.lineTo(90, 64);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function buildExtrudedRibbonGeometry(
  samples: Array<{ x: number; y: number; z: number; rx: number; rz: number }>,
  halfWidth: number,
  thickness: number,
  closed: boolean
): THREE.BufferGeometry {
  const n = samples.length;
  const positions: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const s = samples[i];
    const u = i / Math.max(1, n - 1);
    // Left top, right top, left bottom, right bottom
    positions.push(
      s.x - s.rx * halfWidth, s.y, s.z - s.rz * halfWidth,
      s.x + s.rx * halfWidth, s.y, s.z + s.rz * halfWidth,
      s.x - s.rx * halfWidth, s.y - thickness, s.z - s.rz * halfWidth,
      s.x + s.rx * halfWidth, s.y - thickness, s.z + s.rz * halfWidth
    );
    uvs.push(0, u, 1, u, 0, u, 1, u);
  }

  const segCount = closed ? n : n - 1;
  for (let i = 0; i < segCount; i++) {
    const a = i * 4;
    const b = ((i + 1) % n) * 4;
    // Top face
    indices.push(a, b, a + 1, a + 1, b, b + 1);
    // Left side
    indices.push(a + 2, b + 2, a, a, b + 2, b);
    // Right side
    indices.push(a + 1, b + 1, a + 3, a + 3, b + 1, b + 3);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

export function buildClassicParkRailwayWorld(castShadows: boolean): ClassicParkRailwayWorld {
  const group = new THREE.Group();
  group.name = 'ClassicParkRailwayWorld';

  const colliders: AabbCollider[] = [];
  const disposables: Array<{ dispose: () => void }> = [];
  const trackDisposable = <T extends { dispose: () => void }>(d: T): T => {
    disposables.push(d);
    return d;
  };

  // =========================================================================
  // SHARED MATERIALS
  // =========================================================================
  const railSteelMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xb6bec8, roughness: 0.34, metalness: 0.78 })
  );
  const sleeperWoodMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x5d3d28, roughness: 0.88 })
  );
  const ballastMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x7b756b, roughness: 0.96 })
  );
  const redIronMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xa62c24, roughness: 0.48, metalness: 0.45 })
  );
  const stoneMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x9c9589, roughness: 0.9 })
  );
  const darkStoneMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.92 })
  );
  const mossyRockMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x5c6d56, roughness: 0.94 })
  );
  const warmTimberMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x9b683f, roughness: 0.82 })
  );
  const darkTimberMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x533522, roughness: 0.84 })
  );
  const creamTrimMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xf6ebd7, roughness: 0.76 })
  );
  const heritageGreenMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x204d39, roughness: 0.68 })
  );
  const brassMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xdcb352, roughness: 0.28, metalness: 0.82 })
  );
  const locoBlackMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x1e2228, roughness: 0.42, metalness: 0.55 })
  );
  const coachCrimsonMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x9e2528, roughness: 0.46, metalness: 0.14 })
  );
  const coachCreamMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xf7e8c9, roughness: 0.62 })
  );
  const stationRoofMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xb54b35, roughness: 0.72 })
  );
  const fenceWhiteMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xf4efe5, roughness: 0.82 })
  );
  const brickMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0x994a3a, roughness: 0.88 })
  );
  const lampGlowMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xfff0c4,
      emissive: 0xffb84d,
      emissiveIntensity: 1.0,
      roughness: 0.25,
    })
  );
  const windowGlowMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xffe7ad,
      emissive: 0xffa73b,
      emissiveIntensity: 0.85,
      roughness: 0.22,
    })
  );
  const steamPuffMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xf6f8fb,
      roughness: 0.95,
      transparent: true,
      opacity: 0.78,
      depthWrite: false,
    })
  );
  const chimneySmokeMat = trackDisposable(
    new THREE.MeshStandardMaterial({
      color: 0xeaeef2,
      roughness: 0.96,
      transparent: true,
      opacity: 0.52,
      depthWrite: false,
    })
  );

  // =========================================================================
  // 1. FLOWING PARK RIVER (CUSTOM ANIMATED GLSL FLOWING WATER) + MOSSY WATERFALL
  // =========================================================================
  const riverUniforms = {
    uTime: { value: 0 },
    uLantern: { value: 0.3 },
  };

  const riverMat = trackDisposable(
    new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      uniforms: riverUniforms,
      vertexShader: /* glsl */ `
        uniform float uTime;
        varying vec2 vUv;
        varying vec3 vWorldPos;
        void main() {
          vUv = uv;
          vec3 p = position;
          float ripple = sin(uv.y * 54.0 - uTime * 4.4 + uv.x * 9.0) * 0.032;
          p.y += ripple * sin(uv.x * 3.14159);
          vec4 wp = modelMatrix * vec4(p, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: /* glsl */ `
        precision highp float;
        uniform float uTime;
        uniform float uLantern;
        varying vec2 vUv;
        varying vec3 vWorldPos;

        float hash21(vec2 p) {
          p = fract(p * vec2(127.1, 311.7));
          p += dot(p, p + 34.5);
          return fract(p.x * p.y);
        }

        float noise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        void main() {
          // Strong visibly flowing downstream current (vUv.y runs 0 -> 1 from spring to ocean!)
          vec2 flow1 = vec2(vUv.x * 4.2, vUv.y * 22.0 - uTime * 1.95);
          vec2 flow2 = vec2(vUv.x * 7.5 + 1.3, vUv.y * 36.0 - uTime * 2.85);
          float n1 = noise(flow1);
          float n2 = noise(flow2);
          float currentRibbon = smoothstep(0.56, 0.84, n1 * 0.62 + n2 * 0.38);

          // Center deeper emerald-turquoise -> sparkling cyan edges -> ocean merge at mouth
          float bankDist = abs(vUv.x - 0.5) * 2.0;
          vec3 deepRiver = vec3(0.05, 0.44, 0.52);
          vec3 brightShallow = vec3(0.18, 0.72, 0.74);
          vec3 col = mix(deepRiver, brightShallow, smoothstep(0.25, 0.92, bankDist));

          // Sunlit sparkling ripples & white current streaks
          float shimmer = smoothstep(0.68, 0.94, noise(vec2(vUv.x * 11.0, vUv.y * 44.0 - uTime * 3.4)));
          col += vec3(0.26, 0.36, 0.38) * currentRibbon * 0.65;
          col = mix(col, vec3(0.92, 0.98, 1.0), shimmer * 0.45);

          // Bank foam + waterfall plunge foam at vUv.y < 0.08
          float bankFoam = smoothstep(0.76, 0.97, bankDist) * (0.45 + 0.55 * n2);
          float plungeFoam = smoothstep(0.09, 0.0, vUv.y) * (0.6 + 0.4 * n1);
          col = mix(col, vec3(0.95, 0.99, 1.0), clamp(bankFoam * 0.72 + plungeFoam * 0.85, 0.0, 0.92));

          // Soft twilight tint when lanterns turn on
          col *= mix(1.0, 0.68, clamp(uLantern * 0.6, 0.0, 0.45));

          // Fade smoothly right at the banks and ocean mouth seam
          float edgeAlpha = smoothstep(1.0, 0.84, bankDist);
          float mouthFade = smoothstep(1.0, 0.92, vUv.y);
          gl_FragColor = vec4(col, clamp(edgeAlpha * mouthFade * 0.90, 0.0, 0.92));
        }
      `,
    })
  );

  // Build continuous curved river surface ribbon mesh from northern waterfall spring straight out into the ocean
  const riverSteps = 96;
  const riverVerts: number[] = [];
  const riverUvs: number[] = [];
  const riverIndices: number[] = [];
  for (let i = 0; i <= riverSteps; i++) {
    const frac = i / riverSteps;
    const lz =
      CLASSIC_PARK_RIVER_START_LZ +
      frac * (CLASSIC_PARK_RIVER_END_LZ - CLASSIC_PARK_RIVER_START_LZ);
    const cx = CLASSIC_PARK_CENTER.x + classicParkRiverLocalX(lz);
    const hw = classicParkRiverHalfWidth(lz) + 0.65;
    const wy = classicParkRiverWaterY(lz) + 0.04;
    const wz = CLASSIC_PARK_CENTER.z + lz;
    riverVerts.push(cx - hw, wy, wz, cx + hw, wy, wz);
    riverUvs.push(0, frac, 1, frac);
    if (i < riverSteps) {
      const a = i * 2;
      const b = a + 2;
      riverIndices.push(a, b, a + 1, a + 1, b, b + 1);
    }
  }
  const riverGeo = trackDisposable(new THREE.BufferGeometry());
  riverGeo.setAttribute('position', new THREE.Float32BufferAttribute(riverVerts, 3));
  riverGeo.setAttribute('uv', new THREE.Float32BufferAttribute(riverUvs, 2));
  riverGeo.setIndex(riverIndices);
  riverGeo.computeVertexNormals();
  const riverMesh = new THREE.Mesh(riverGeo, riverMat);
  riverMesh.renderOrder = 2;
  group.add(riverMesh);

  // Mossy Spring Waterfall Rocks & Cascading Water Curtain at northern headwaters (local -4, -58)
  const waterfallGroup = new THREE.Group();
  const wfX = CLASSIC_PARK_CENTER.x + classicParkRiverLocalX(CLASSIC_PARK_RIVER_START_LZ);
  const wfZ = CLASSIC_PARK_CENTER.z + CLASSIC_PARK_RIVER_START_LZ - 3.5;
  waterfallGroup.position.set(wfX, 0, wfZ);

  const rockGeo = trackDisposable(new THREE.DodecahedronGeometry(1, 1));
  const rockConfigs: Array<[number, number, number, number, number, number]> = [
    [-4.8, 3.4, -2.6, 4.4, 3.6, 3.8],
    [4.6, 3.2, -2.4, 4.2, 3.4, 3.6],
    [0.0, 4.8, -4.4, 5.8, 3.4, 3.6],
    [-6.2, 1.8, 1.2, 2.8, 1.8, 2.6],
    [6.0, 1.8, 1.0, 2.8, 1.8, 2.6],
    [-2.4, 1.2, 1.6, 1.6, 1.1, 1.5],
    [2.6, 1.1, 1.8, 1.7, 1.0, 1.5],
  ];
  for (const [rx, ry, rz, sx, sy, sz] of rockConfigs) {
    const r = new THREE.Mesh(rockGeo, mossyRockMat);
    r.position.set(rx, ry, rz);
    r.scale.set(sx, sy, sz);
    r.rotation.set(rx * 0.2, rz * 0.3, ry * 0.15);
    r.castShadow = castShadows;
    r.receiveShadow = true;
    waterfallGroup.add(r);
  }

  // Animated cascading waterfall sheet pouring from mossy spring ledge into river headwaters
  const cascadeGeo = trackDisposable(new THREE.PlaneGeometry(5.6, 5.2, 10, 16));
  const cascadePos = cascadeGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < cascadePos.count; i++) {
    const y = cascadePos.getY(i);
    const t = (2.6 - y) / 5.2; // 0 top -> 1 bottom
    cascadePos.setZ(i, Math.pow(t, 1.45) * 2.1);
  }
  cascadeGeo.computeVertexNormals();
  const cascadeMesh = new THREE.Mesh(cascadeGeo, riverMat);
  cascadeMesh.position.set(0, 3.3, -1.5);
  waterfallGroup.add(cascadeMesh);

  // Waterfall mist foam ring at plunge base
  const foamRingGeo = trackDisposable(new THREE.CylinderGeometry(3.4, 4.0, 0.16, 20));
  const foamRingMesh = new THREE.Mesh(foamRingGeo, steamPuffMat);
  foamRingMesh.position.set(0, classicParkRiverWaterY(CLASSIC_PARK_RIVER_START_LZ) + 0.1, 1.5);
  waterfallGroup.add(foamRingMesh);
  group.add(waterfallGroup);

  // =========================================================================
  // 2. CLASSIC PARK HERITAGE RAILWAY TRACK, SLEEPERS, RIVER ARCH BRIDGES & OCEAN TRESTLE
  // =========================================================================
  const TRACK_SAMPLES = 260;
  const trackSamples: Array<{
    x: number;
    y: number;
    z: number;
    rx: number;
    rz: number;
    heading: number;
    pitch: number;
    overRiverBridge: boolean;
    overOceanTrestle: boolean;
  }> = [];

  for (let i = 0; i < TRACK_SAMPLES; i++) {
    const s = sampleClassicParkRail(i / TRACK_SAMPLES);
    const hLen = Math.hypot(s.tx, s.tz) || 1;
    const rx = s.tz / hLen;
    const rz = -s.tx / hLen;
    trackSamples.push({
      x: s.x,
      y: s.y,
      z: s.z,
      rx,
      rz,
      heading: s.heading,
      pitch: s.pitch,
      overRiverBridge: s.overRiverBridge,
      overOceanTrestle: s.overOceanTrestle,
    });
  }

  // Dual brushed-iron rails (gauge = 1.44m -> ±0.72m)
  const leftRailSamples = trackSamples.map((s) => ({
    x: s.x - s.rx * 0.72,
    y: s.y + 0.14,
    z: s.z - s.rz * 0.72,
    rx: s.rx,
    rz: s.rz,
  }));
  const rightRailSamples = trackSamples.map((s) => ({
    x: s.x + s.rx * 0.72,
    y: s.y + 0.14,
    z: s.z + s.rz * 0.72,
    rx: s.rx,
    rz: s.rz,
  }));
  const ballastSamples = trackSamples.map((s) => ({
    x: s.x,
    y: s.y - 0.03,
    z: s.z,
    rx: s.rx,
    rz: s.rz,
  }));

  const leftRailGeo = trackDisposable(buildExtrudedRibbonGeometry(leftRailSamples, 0.075, 0.13, true));
  const rightRailGeo = trackDisposable(buildExtrudedRibbonGeometry(rightRailSamples, 0.075, 0.13, true));
  const ballastGeo = trackDisposable(buildExtrudedRibbonGeometry(ballastSamples, 1.48, 0.32, true));

  const leftRailMesh = new THREE.Mesh(leftRailGeo, railSteelMat);
  const rightRailMesh = new THREE.Mesh(rightRailGeo, railSteelMat);
  const ballastMesh = new THREE.Mesh(ballastGeo, ballastMat);
  ballastMesh.receiveShadow = true;
  group.add(leftRailMesh, rightRailMesh, ballastMesh);

  // Instanced wooden sleepers all around the park railway circuit
  const SLEEPER_COUNT = Math.round(CLASSIC_PARK_RAIL_LENGTH_M / 1.15);
  const sleeperGeo = trackDisposable(new THREE.BoxGeometry(2.25, 0.12, 0.24));
  const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperWoodMat, SLEEPER_COUNT);
  sleeperInst.receiveShadow = true;
  const dummy = new THREE.Object3D();
  for (let i = 0; i < SLEEPER_COUNT; i++) {
    const s = sampleClassicParkRail(i / SLEEPER_COUNT);
    dummy.position.set(s.x, s.y + 0.02, s.z);
    dummy.rotation.set(-s.pitch, s.heading, 0, 'YXZ');
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    sleeperInst.setMatrixAt(i, dummy.matrix);
  }
  sleeperInst.instanceMatrix.needsUpdate = true;
  group.add(sleeperInst);

  // Railway Bridge Viaduct Piers, Red-Iron Side Truss Arches (over Flowing River) & Ocean Trestle Piers!
  const pierColGeo = trackDisposable(new THREE.CylinderGeometry(0.62, 0.86, 1, 10));
  const trussPostGeo = trackDisposable(new THREE.BoxGeometry(0.18, 2.1, 0.18));
  const trussBarGeo = trackDisposable(new THREE.BoxGeometry(0.16, 0.18, 3.2));
  const globeLampGeo = trackDisposable(new THREE.SphereGeometry(0.24, 10, 8));

  for (let i = 0; i < TRACK_SAMPLES; i += 4) {
    const s = trackSamples[i];
    const gY = groundHeightAt(s.x, s.z);
    const clearance = s.y - Math.max(gY, WATER_LEVEL - 2.5);

    if (s.overRiverBridge || s.overOceanTrestle || clearance > 1.15) {
      // Support piers plunging cleanly to riverbed / ocean seabed
      const pierBottom = Math.min(gY - 1.2, WATER_LEVEL - 4.5);
      const pierH = Math.max(1.2, s.y - 0.24 - pierBottom);
      const pier = new THREE.Mesh(pierColGeo, s.overOceanTrestle ? darkStoneMat : stoneMat);
      pier.position.set(s.x, pierBottom + pierH * 0.5, s.z);
      pier.scale.set(1, pierH, 1);
      pier.castShadow = castShadows;
      pier.receiveShadow = true;
      group.add(pier);

      // Classic Red-Iron Side Truss Girders & Lamps along River Arch Bridges and Ocean Trestle!
      if (s.overRiverBridge || s.overOceanTrestle) {
        const trussMat = s.overRiverBridge ? redIronMat : darkTimberMat;
        for (const side of [-1, 1] as const) {
          const ox = s.x + s.rx * side * 1.72;
          const oz = s.z + s.rz * side * 1.72;
          const post = new THREE.Mesh(trussPostGeo, trussMat);
          post.position.set(ox, s.y + 0.92, oz);
          post.rotation.y = s.heading;
          post.castShadow = castShadows;
          group.add(post);

          const topRail = new THREE.Mesh(trussBarGeo, trussMat);
          topRail.position.set(ox, s.y + 1.92, oz);
          topRail.rotation.set(-s.pitch, s.heading, 0, 'YXZ');
          group.add(topRail);

          if (i % 12 === 0) {
            const lamp = new THREE.Mesh(globeLampGeo, lampGlowMat);
            lamp.position.set(ox, s.y + 2.18, oz);
            group.add(lamp);
          }
        }
      }
    }
  }

  // Signature Iconic Red-Iron Twin Arch Ribs on the Main South River Railway Bridge (lz ≈ 56)
  const mainBridgeCenterX = CLASSIC_PARK_CENTER.x + classicParkRiverLocalX(56);
  const mainBridgeCenterZ = CLASSIC_PARK_CENTER.z + 56;
  const archSpan = 24;
  const archSegGeo = trackDisposable(new THREE.BoxGeometry(2.15, 0.34, 0.3));
  const archHangerGeo = trackDisposable(new THREE.CylinderGeometry(0.06, 0.06, 1, 6));
  for (const sideZ of [-1.85, 1.85]) {
    for (let k = 0; k <= 14; k++) {
      const u = (k / 14) * 2 - 1; // -1..1
      const ax = mainBridgeCenterX + u * (archSpan * 0.5);
      const archH = Math.cos(u * Math.PI * 0.5) * 4.4;
      const ay = 4.2 + archH;
      const slope = -Math.sin(u * Math.PI * 0.5) * 0.52;
      const seg = new THREE.Mesh(archSegGeo, redIronMat);
      seg.position.set(ax, ay, mainBridgeCenterZ + sideZ);
      seg.rotation.z = slope;
      seg.castShadow = castShadows;
      group.add(seg);

      if (k > 1 && k < 13 && k % 2 === 0) {
        const hanger = new THREE.Mesh(archHangerGeo, redIronMat);
        hanger.position.set(ax, 4.15 + archH * 0.5, mainBridgeCenterZ + sideZ);
        hanger.scale.set(1, Math.max(0.4, archH), 1);
        group.add(hanger);
      }
    }
  }

  // =========================================================================
  // 3. TWO WALKABLE ARCHED RIVER FOOTBRIDGES + WALKABLE OCEAN BRIDGE & LOOKOUT GAZEBO
  // =========================================================================
  const plankGeo = trackDisposable(new THREE.BoxGeometry(1.15, 0.24, 1));
  const railPostGeo = trackDisposable(new THREE.BoxGeometry(0.16, 1.15, 0.16));

  for (const fb of CLASSIC_PARK_FOOTBRIDGES) {
    const fbGroup = new THREE.Group();
    const deckMat = fb.style === 'timber' ? warmTimberMat : stoneMat;
    const railMat = fb.style === 'timber' ? darkTimberMat : redIronMat;
    const segs = 22;
    for (let s = 0; s <= segs; s++) {
      const u = (s / segs) * 2 - 1;
      const lx = fb.centerLocalX + u * fb.spanHalfX;
      const wx = CLASSIC_PARK_CENTER.x + lx;
      const wz = CLASSIC_PARK_CENTER.z + fb.localZ;
      const wy = classicParkBridgeHeightAt(wx, wz) ?? fb.deckBaseY;
      const slope = -Math.sin(u * Math.PI * 0.5) * (fb.archLiftY / fb.spanHalfX) * 1.4;

      const deck = new THREE.Mesh(plankGeo, deckMat);
      deck.position.set(wx, wy - 0.12, wz);
      deck.scale.set(1.1, 1, fb.halfWidthZ * 2);
      deck.rotation.z = slope;
      deck.castShadow = castShadows;
      deck.receiveShadow = true;
      fbGroup.add(deck);

      if (s % 3 === 0) {
        for (const side of [-1, 1] as const) {
          const pz = wz + side * (fb.halfWidthZ - 0.14);
          const post = new THREE.Mesh(railPostGeo, railMat);
          post.position.set(wx, wy + 0.55, pz);
          post.castShadow = castShadows;
          fbGroup.add(post);

          if (s === 0 || s === segs || s === Math.floor(segs / 2)) {
            const lamp = new THREE.Mesh(globeLampGeo, lampGlowMat);
            lamp.position.set(wx, wy + 1.24, pz);
            fbGroup.add(lamp);
          }
        }
      }
    }

    // Stone bank abutments anchoring each footbridge cleanly into the grassy riverbanks
    const abutGeo = trackDisposable(new THREE.BoxGeometry(2.2, 2.8, fb.halfWidthZ * 2.15));
    for (const endSide of [-1, 1] as const) {
      const abut = new THREE.Mesh(abutGeo, stoneMat);
      abut.position.set(
        CLASSIC_PARK_CENTER.x + fb.centerLocalX + endSide * (fb.spanHalfX - 0.6),
        fb.deckBaseY - 1.35,
        CLASSIC_PARK_CENTER.z + fb.localZ
      );
      abut.receiveShadow = true;
      fbGroup.add(abut);
    }

    group.add(fbGroup);
  }

  // Walkable Classic Park Ocean Bridge & Octagonal Coastal Lookout Gazebo (north over turquoise Ocean!)
  const ob = CLASSIC_PARK_OCEAN_BRIDGE;
  const oceanBridgeGroup = new THREE.Group();
  const obSegs = 36;
  const obDeckGeo = trackDisposable(new THREE.BoxGeometry(ob.halfWidthX * 2, 0.28, 1.95));
  const obPilingGeo = trackDisposable(new THREE.CylinderGeometry(0.38, 0.48, 1, 10));

  for (let i = 0; i <= obSegs; i++) {
    const t = i / obSegs;
    const lz = ob.startLocalZ + t * (ob.endLocalZ - ob.startLocalZ);
    const wx = CLASSIC_PARK_CENTER.x + ob.centerLocalX;
    const wz = CLASSIC_PARK_CENTER.z + lz;
    const wy = classicParkBridgeHeightAt(wx, wz) ?? ob.baseDeckY;
    const nextWz = wz - 1.2;
    const nextWy = classicParkBridgeHeightAt(wx, nextWz) ?? wy;
    const pitch = Math.atan2(nextWy - wy, 1.2);

    const deck = new THREE.Mesh(obDeckGeo, warmTimberMat);
    deck.position.set(wx, wy - 0.14, wz);
    deck.rotation.x = pitch;
    deck.castShadow = castShadows;
    deck.receiveShadow = true;
    oceanBridgeGroup.add(deck);

    // Side rails & brass globe lamps
    if (i % 3 === 0) {
      for (const side of [-1, 1] as const) {
        const px = wx + side * (ob.halfWidthX - 0.18);
        const post = new THREE.Mesh(railPostGeo, redIronMat);
        post.position.set(px, wy + 0.56, wz);
        post.castShadow = castShadows;
        oceanBridgeGroup.add(post);

        if (i % 6 === 0) {
          const lamp = new THREE.Mesh(globeLampGeo, lampGlowMat);
          lamp.position.set(px, wy + 1.26, wz);
          oceanBridgeGroup.add(lamp);
        }
      }
    }

    // Twin stone/timber ocean pilings descending cleanly into the ocean depths
    if (i % 5 === 0) {
      const seaFloorY = Math.min(groundHeightAt(wx, wz) - 1.5, WATER_LEVEL - 8.5);
      const pileH = Math.max(2.0, wy - 0.15 - seaFloorY);
      for (const side of [-1, 1] as const) {
        const pile = new THREE.Mesh(obPilingGeo, darkStoneMat);
        pile.position.set(wx + side * (ob.halfWidthX - 0.55), seaFloorY + pileH * 0.5, wz);
        pile.scale.set(1, pileH, 1);
        oceanBridgeGroup.add(pile);
      }
    }
  }

  // Octagonal Ocean Lookout Gazebo at the end of the Classic Park Ocean Bridge
  const gzX = CLASSIC_PARK_CENTER.x + ob.gazeboCenterLocalX;
  const gzZ = CLASSIC_PARK_CENTER.z + ob.gazeboCenterLocalZ;
  const gzY = ob.gazeboDeckY;
  const gazeboGroup = new THREE.Group();
  gazeboGroup.position.set(gzX, gzY, gzZ);

  const gzFloor = new THREE.Mesh(
    trackDisposable(new THREE.CylinderGeometry(ob.gazeboRadius, ob.gazeboRadius + 0.3, 0.42, 8)),
    warmTimberMat
  );
  gzFloor.position.y = -0.21;
  gzFloor.receiveShadow = true;
  gazeboGroup.add(gzFloor);

  // Gazebo under-deck ocean foundation piers
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const px = Math.cos(a) * (ob.gazeboRadius - 1.1);
    const pz = Math.sin(a) * (ob.gazeboRadius - 1.1);
    const pile = new THREE.Mesh(obPilingGeo, darkStoneMat);
    pile.position.set(px, -5.5, pz);
    pile.scale.set(1.15, 11.0, 1.15);
    gazeboGroup.add(pile);

    // Gazebo decorative perimeter timber columns
    const col = new THREE.Mesh(
      trackDisposable(new THREE.CylinderGeometry(0.16, 0.2, 4.2, 8)),
      creamTrimMat
    );
    col.position.set(px, 2.1, pz);
    col.castShadow = castShadows;
    gazeboGroup.add(col);

    // Warm brass globe lamp on every other gazebo column
    if (i % 2 === 0) {
      const lamp = new THREE.Mesh(globeLampGeo, lampGlowMat);
      lamp.position.set(px, 4.35, pz);
      gazeboGroup.add(lamp);
    }
  }

  // Pagoda-style pitched heritage octagonal gazebo roof + brass finial
  const gzRoof = new THREE.Mesh(
    trackDisposable(new THREE.ConeGeometry(ob.gazeboRadius + 0.85, 3.3, 8)),
    heritageGreenMat
  );
  gzRoof.position.y = 5.85;
  gzRoof.castShadow = castShadows;
  gazeboGroup.add(gzRoof);

  const gzFinial = new THREE.Mesh(
    trackDisposable(new THREE.SphereGeometry(0.38, 10, 8)),
    brassMat
  );
  gzFinial.position.y = 7.65;
  gazeboGroup.add(gzFinial);

  // Two ocean-view wooden benches inside the gazebo
  const benchGeo = trackDisposable(new THREE.BoxGeometry(2.6, 0.45, 0.72));
  for (const angle of [0, Math.PI * 0.5, -Math.PI * 0.5]) {
    const bench = new THREE.Mesh(benchGeo, darkTimberMat);
    bench.position.set(Math.sin(angle) * 4.8, 0.26, -Math.cos(angle) * 4.8);
    bench.rotation.y = angle;
    gazeboGroup.add(bench);
  }
  oceanBridgeGroup.add(gazeboGroup);
  group.add(oceanBridgeGroup);

  // =========================================================================
  // 4. CLASSIC PARK HERITAGE RAILWAY STATION
  // =========================================================================
  const stationGroup = new THREE.Group();
  const stPlatform = CLASSIC_PARK_STATION_PLATFORM;
  const platW = stPlatform.maxLocalX - stPlatform.minLocalX;
  const platL = stPlatform.maxLocalZ - stPlatform.minLocalZ;
  const platCenterX = CLASSIC_PARK_CENTER.x + (stPlatform.minLocalX + stPlatform.maxLocalX) * 0.5;
  const platCenterZ = CLASSIC_PARK_CENTER.z + (stPlatform.minLocalZ + stPlatform.maxLocalZ) * 0.5;

  const platformMesh = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(platW, 0.72, platL)),
    warmTimberMat
  );
  platformMesh.position.set(platCenterX, stPlatform.deckY - 0.36, platCenterZ);
  platformMesh.receiveShadow = true;
  platformMesh.castShadow = castShadows;
  stationGroup.add(platformMesh);

  // Heritage safety yellow-cream platform edge strip facing the railway track (west side)
  const edgeStrip = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(0.28, 0.04, platL - 0.4)),
    creamTrimMat
  );
  edgeStrip.position.set(
    CLASSIC_PARK_CENTER.x + stPlatform.minLocalX + 0.35,
    stPlatform.deckY + 0.02,
    platCenterZ
  );
  stationGroup.add(edgeStrip);

  // Walk-up steps on east, north & south sides of platform
  const stepMeshE = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(1.1, 0.32, 6.2)),
    stoneMat
  );
  stepMeshE.position.set(
    CLASSIC_PARK_CENTER.x + stPlatform.maxLocalX + 0.55,
    stPlatform.deckY - 0.46,
    platCenterZ
  );
  stationGroup.add(stepMeshE);

  // Classic gabled wooden station building & canopy on east half of platform
  const stHouseX = CLASSIC_PARK_CENTER.x + CLASSIC_PARK_STATION_LOCAL.x + 1.4;
  const stHouseZ = CLASSIC_PARK_CENTER.z + CLASSIC_PARK_STATION_LOCAL.z;
  const stHouseY = stPlatform.deckY;

  const stBody = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(5.4, 3.8, 12.6)),
    creamTrimMat
  );
  stBody.position.set(stHouseX, stHouseY + 1.9, stHouseZ);
  stBody.castShadow = castShadows;
  stBody.receiveShadow = true;
  stationGroup.add(stBody);

  // Collider for the station building (leaves generous open platform walkway on the west side!)
  colliders.push({
    id: 'classic_park_station_house',
    minX: stHouseX - 2.85,
    maxX: stHouseX + 2.85,
    minZ: stHouseZ - 6.45,
    maxZ: stHouseZ + 6.45,
  });

  // Forest-green lower wainscoting band & pitched terracotta gabled roof
  const stWainscot = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(5.52, 1.15, 12.74)),
    heritageGreenMat
  );
  stWainscot.position.set(stHouseX, stHouseY + 0.58, stHouseZ);
  stationGroup.add(stWainscot);

  const stRoof = new THREE.Mesh(
    trackDisposable(new THREE.ConeGeometry(8.8, 2.9, 4)),
    stationRoofMat
  );
  stRoof.position.set(stHouseX - 0.6, stHouseY + 5.15, stHouseZ);
  stRoof.rotation.y = Math.PI * 0.25;
  stRoof.scale.set(0.76, 1, 1.38);
  stRoof.castShadow = castShadows;
  stationGroup.add(stRoof);

  // Canopy overhang & timber columns shading the boarding platform
  const canopy = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(4.4, 0.22, 16.5)),
    heritageGreenMat
  );
  canopy.position.set(stHouseX - 3.6, stHouseY + 3.55, stHouseZ);
  canopy.rotation.z = 0.14;
  canopy.castShadow = castShadows;
  stationGroup.add(canopy);

  const canopyPostGeo = trackDisposable(new THREE.CylinderGeometry(0.12, 0.14, 3.5, 8));
  for (const dz of [-7.2, -2.4, 2.4, 7.2]) {
    const col = new THREE.Mesh(canopyPostGeo, darkTimberMat);
    col.position.set(stHouseX - 5.3, stHouseY + 1.72, stHouseZ + dz);
    col.castShadow = castShadows;
    stationGroup.add(col);

    const lamp = new THREE.Mesh(globeLampGeo, lampGlowMat);
    lamp.position.set(stHouseX - 5.3, stHouseY + 3.3, stHouseZ + dz);
    stationGroup.add(lamp);
  }

  // Glowing station ticket windows
  const stWinGeo = trackDisposable(new THREE.BoxGeometry(0.14, 1.35, 1.8));
  for (const dz of [-3.6, 0, 3.6]) {
    for (const sideX of [-2.74, 2.74]) {
      const win = new THREE.Mesh(stWinGeo, windowGlowMat);
      win.position.set(stHouseX + sideX, stHouseY + 2.25, stHouseZ + dz);
      stationGroup.add(win);
    }
  }

  // Crisp Vintage Signboard ("CLASSIC PARK RAILWAY") facing both track & park plaza
  const signTex = trackDisposable(makeClassicSignTexture('CLASSIC PARK RAILWAY', 'HERITAGE STEAM LINE · EST. 1894'));
  const signMat = trackDisposable(new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }));
  const signGeo = trackDisposable(new THREE.BoxGeometry(0.18, 1.35, 5.2));
  const signWest = new THREE.Mesh(signGeo, signMat);
  signWest.position.set(stHouseX - 5.45, stHouseY + 3.95, stHouseZ);
  stationGroup.add(signWest);
  const signEast = new THREE.Mesh(signGeo, signMat);
  signEast.position.set(stHouseX + 2.86, stHouseY + 3.55, stHouseZ);
  stationGroup.add(signEast);

  // Brass Station Clock + Interactive Brass Station Bell Post
  const clockTex = trackDisposable(makeClockFaceTexture());
  const clockMat = trackDisposable(new THREE.MeshStandardMaterial({ map: clockTex, roughness: 0.35 }));
  const clockMesh = new THREE.Mesh(trackDisposable(new THREE.CylinderGeometry(0.65, 0.65, 0.14, 18)), clockMat);
  clockMesh.rotation.z = Math.PI * 0.5;
  clockMesh.position.set(stHouseX - 2.82, stHouseY + 3.45, stHouseZ);
  stationGroup.add(clockMesh);

  const bellPostX = CLASSIC_PARK_STATION_POS.x - 3.6;
  const bellPostZ = CLASSIC_PARK_STATION_POS.z + 8.6;
  const bellStand = new THREE.Mesh(
    trackDisposable(new THREE.CylinderGeometry(0.11, 0.14, 1.9, 8)),
    darkTimberMat
  );
  bellStand.position.set(bellPostX, stHouseY + 0.95, bellPostZ);
  stationGroup.add(bellStand);
  const brassBellMesh = new THREE.Mesh(
    trackDisposable(new THREE.ConeGeometry(0.32, 0.46, 12)),
    brassMat
  );
  brassBellMesh.position.set(bellPostX, stHouseY + 1.85, bellPostZ);
  stationGroup.add(brassBellMesh);

  group.add(stationGroup);

  // =========================================================================
  // 5. ANIMATED VINTAGE STEAM TRAIN (LOCOMOTIVE + 2 PASSENGER COACHES)
  // =========================================================================
  const spinningWheels: THREE.Mesh[] = [];
  const wheelGeoBig = trackDisposable(new THREE.CylinderGeometry(0.56, 0.56, 0.16, 14));
  wheelGeoBig.rotateZ(Math.PI * 0.5);
  const wheelGeoSmall = trackDisposable(new THREE.CylinderGeometry(0.38, 0.38, 0.14, 12));
  wheelGeoSmall.rotateZ(Math.PI * 0.5);
  const wheelRimMat = trackDisposable(
    new THREE.MeshStandardMaterial({ color: 0xb82924, roughness: 0.4, metalness: 0.45 })
  );

  // -- 5A. VINTAGE STEAM LOCOMOTIVE --
  const locoGroup = new THREE.Group();
  const locoChassis = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(2.15, 0.48, 6.8)),
    locoBlackMat
  );
  locoChassis.position.set(0, 0.72, 0);
  locoChassis.castShadow = castShadows;
  locoGroup.add(locoChassis);

  // Red front buffer beam & iconic angled iron cowcatcher
  const bufferBeam = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(2.3, 0.36, 0.32)),
    redIronMat
  );
  bufferBeam.position.set(0, 0.72, 3.45);
  locoGroup.add(bufferBeam);

  const cowcatcher = new THREE.Mesh(
    trackDisposable(new THREE.ConeGeometry(1.15, 1.25, 4)),
    redIronMat
  );
  cowcatcher.rotation.x = Math.PI * 0.5;
  cowcatcher.rotation.z = Math.PI * 0.25;
  cowcatcher.scale.set(1.0, 1.0, 0.52);
  cowcatcher.position.set(0, 0.46, 3.92);
  locoGroup.add(cowcatcher);

  // Cylindrical black boiler with gleaming brass bands, steam dome & flared smokestack
  const boilerGeo = trackDisposable(new THREE.CylinderGeometry(0.88, 0.88, 4.15, 18));
  boilerGeo.rotateX(Math.PI * 0.5);
  const boiler = new THREE.Mesh(boilerGeo, locoBlackMat);
  boiler.position.set(0, 1.72, 1.05);
  boiler.castShadow = castShadows;
  locoGroup.add(boiler);

  const brassBandGeo = trackDisposable(new THREE.TorusGeometry(0.9, 0.045, 8, 20));
  for (const bz of [-0.45, 0.95, 2.35]) {
    const band = new THREE.Mesh(brassBandGeo, brassMat);
    band.position.set(0, 1.72, bz);
    locoGroup.add(band);
  }

  const steamDome = new THREE.Mesh(
    trackDisposable(new THREE.SphereGeometry(0.42, 14, 10)),
    brassMat
  );
  steamDome.position.set(0, 2.62, 0.85);
  locoGroup.add(steamDome);

  const chimney = new THREE.Mesh(
    trackDisposable(new THREE.CylinderGeometry(0.32, 0.22, 1.25, 12)),
    locoBlackMat
  );
  chimney.position.set(0, 3.02, 2.55);
  chimney.castShadow = castShadows;
  locoGroup.add(chimney);

  const chimneyLip = new THREE.Mesh(
    trackDisposable(new THREE.TorusGeometry(0.32, 0.055, 8, 16)),
    brassMat
  );
  chimneyLip.rotation.x = Math.PI * 0.5;
  chimneyLip.position.set(0, 3.62, 2.55);
  locoGroup.add(chimneyLip);

  // Warm glowing brass headlamp at boiler nose
  const headlampHousing = new THREE.Mesh(
    trackDisposable(new THREE.CylinderGeometry(0.28, 0.32, 0.42, 12)),
    brassMat
  );
  headlampHousing.rotation.x = Math.PI * 0.5;
  headlampHousing.position.set(0, 2.24, 3.22);
  locoGroup.add(headlampHousing);
  const headlampLens = new THREE.Mesh(
    trackDisposable(new THREE.CircleGeometry(0.25, 12)),
    lampGlowMat
  );
  headlampLens.position.set(0, 2.24, 3.44);
  locoGroup.add(headlampLens);

  // Engineer Cab (crimson & black with arched warm windows & dark overhanging roof)
  const cabLower = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(2.35, 1.4, 2.35)),
    coachCrimsonMat
  );
  cabLower.position.set(0, 1.66, -2.05);
  cabLower.castShadow = castShadows;
  locoGroup.add(cabLower);

  const cabUpper = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(2.26, 1.1, 2.26)),
    windowGlowMat
  );
  cabUpper.position.set(0, 2.75, -2.05);
  locoGroup.add(cabUpper);

  const cabRoof = new THREE.Mesh(
    trackDisposable(new THREE.BoxGeometry(2.68, 0.2, 2.75)),
    locoBlackMat
  );
  cabRoof.position.set(0, 3.38, -2.05);
  cabRoof.castShadow = castShadows;
  locoGroup.add(cabRoof);

  // 6 large spoked red driving wheels + 4 small front wheels
  for (const wz of [-2.2, -0.4, 1.25]) {
    for (const side of [-1, 1] as const) {
      const w = new THREE.Mesh(wheelGeoBig, wheelRimMat);
      w.position.set(side * 0.92, 0.56, wz);
      locoGroup.add(w);
      spinningWheels.push(w);
    }
  }
  for (const wz of [2.45]) {
    for (const side of [-1, 1] as const) {
      const w = new THREE.Mesh(wheelGeoSmall, wheelRimMat);
      w.position.set(side * 0.9, 0.38, wz);
      locoGroup.add(w);
      spinningWheels.push(w);
    }
  }

  // Animated rising white steam puffs emitted from the smokestack
  const steamPuffGeo = trackDisposable(new THREE.SphereGeometry(0.36, 9, 8));
  const steamPuffs: Array<{ mesh: THREE.Mesh; phase: number }> = [];
  for (let i = 0; i < 12; i++) {
    const puff = new THREE.Mesh(steamPuffGeo, steamPuffMat);
    locoGroup.add(puff);
    steamPuffs.push({ mesh: puff, phase: i / 12 });
  }
  group.add(locoGroup);

  // -- 5B. TWO VINTAGE CRIMSON-AND-CREAM WOODEN PARK PASSENGER COACHES --
  const buildPassengerCoach = (): THREE.Group => {
    const cg = new THREE.Group();
    const underframe = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(2.25, 0.36, 6.4)),
      locoBlackMat
    );
    underframe.position.set(0, 0.64, 0);
    cg.add(underframe);

    const lowerBody = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(2.38, 1.15, 5.5)),
      coachCrimsonMat
    );
    lowerBody.position.set(0, 1.38, 0);
    lowerBody.castShadow = castShadows;
    cg.add(lowerBody);

    const windowBand = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(2.32, 0.92, 5.35)),
      windowGlowMat
    );
    windowBand.position.set(0, 2.38, 0);
    cg.add(windowBand);

    // Cream window mullions along both sides so the coach looks genuinely vintage
    const mullionGeo = trackDisposable(new THREE.BoxGeometry(0.08, 0.96, 0.18));
    for (let m = -2; m <= 2; m++) {
      for (const side of [-1, 1] as const) {
        const mul = new THREE.Mesh(mullionGeo, coachCreamMat);
        mul.position.set(side * 1.18, 2.38, m * 1.15);
        cg.add(mul);
      }
    }

    const roofMain = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(2.58, 0.24, 6.45)),
      darkTimberMat
    );
    roofMain.position.set(0, 2.98, 0);
    roofMain.castShadow = castShadows;
    cg.add(roofMain);

    const clerestory = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(1.48, 0.28, 5.4)),
      coachCreamMat
    );
    clerestory.position.set(0, 3.22, 0);
    cg.add(clerestory);

    // Brass end balcony railings
    const railEndGeo = trackDisposable(new THREE.BoxGeometry(2.2, 0.08, 0.08));
    for (const ez of [-3.15, 3.15]) {
      const r = new THREE.Mesh(railEndGeo, brassMat);
      r.position.set(0, 1.65, ez);
      cg.add(r);
    }

    for (const wz of [-2.1, -1.2, 1.2, 2.1]) {
      for (const side of [-1, 1] as const) {
        const w = new THREE.Mesh(wheelGeoSmall, wheelRimMat);
        w.position.set(side * 0.92, 0.38, wz);
        cg.add(w);
        spinningWheels.push(w);
      }
    }

    return cg;
  };

  const coach1Group = buildPassengerCoach();
  const coach2Group = buildPassengerCoach();
  group.add(coach1Group, coach2Group);

  // =========================================================================
  // 6. 10 LITTLE STORYBOOK COTTAGES / PARK HOUSES (WITH CHIMNEY SMOKE & PICKET FENCES)
  // =========================================================================
  const chimneySmokePuffs: Array<{
    mesh: THREE.Mesh;
    baseX: number;
    baseY: number;
    baseZ: number;
    phase: number;
  }> = [];

  const cottageRoofGeo = trackDisposable(new THREE.ConeGeometry(3.45, 2.35, 4));
  const cottageBodyGeo = trackDisposable(new THREE.BoxGeometry(4.4, 2.65, 3.8));
  const cottagePlinthGeo = trackDisposable(new THREE.BoxGeometry(4.75, 0.5, 4.15));
  const cottageDoorGeo = trackDisposable(new THREE.BoxGeometry(0.88, 1.55, 0.14));
  const cottageWinGeo = trackDisposable(new THREE.BoxGeometry(0.82, 0.82, 0.14));
  const chimneyGeo = trackDisposable(new THREE.BoxGeometry(0.58, 1.85, 0.58));
  const fenceRailGeo = trackDisposable(new THREE.BoxGeometry(5.6, 0.72, 0.1));
  const smokeGeo = trackDisposable(new THREE.SphereGeometry(0.26, 7, 6));

  for (const c of CLASSIC_PARK_COTTAGES) {
    const wx = CLASSIC_PARK_CENTER.x + c.localX;
    const wz = CLASSIC_PARK_CENTER.z + c.localZ;
    const wy = groundHeightAt(wx, wz);

    const cg = new THREE.Group();
    cg.position.set(wx, wy, wz);
    cg.rotation.y = c.rotY;
    cg.scale.setScalar(c.scale);

    const wallMat = trackDisposable(new THREE.MeshStandardMaterial({ color: c.wallHex, roughness: 0.84 }));
    const roofMat = trackDisposable(new THREE.MeshStandardMaterial({ color: c.roofHex, roughness: 0.74 }));
    const trimMat = trackDisposable(new THREE.MeshStandardMaterial({ color: c.trimHex, roughness: 0.82 }));

    const plinth = new THREE.Mesh(cottagePlinthGeo, stoneMat);
    plinth.position.y = 0.25;
    plinth.receiveShadow = true;
    cg.add(plinth);

    const body = new THREE.Mesh(cottageBodyGeo, wallMat);
    body.position.y = 1.82;
    body.castShadow = castShadows;
    body.receiveShadow = true;
    cg.add(body);

    const roof = new THREE.Mesh(cottageRoofGeo, roofMat);
    roof.position.y = 4.25;
    roof.rotation.y = Math.PI * 0.25;
    roof.scale.set(1.08, 1.0, 0.96);
    roof.castShadow = castShadows;
    cg.add(roof);

    // Front timber door & cozy doorstep
    const door = new THREE.Mesh(cottageDoorGeo, trimMat);
    door.position.set(0, 1.28, 1.92);
    cg.add(door);

    const porch = new THREE.Mesh(
      trackDisposable(new THREE.BoxGeometry(1.5, 0.22, 0.85)),
      warmTimberMat
    );
    porch.position.set(0, 0.42, 2.35);
    cg.add(porch);

    // Warm glowing front & side cottage windows
    for (const wxOff of [-1.3, 1.3]) {
      const winF = new THREE.Mesh(cottageWinGeo, windowGlowMat);
      winF.position.set(wxOff, 1.95, 1.92);
      cg.add(winF);
    }
    for (const sideX of [-2.22, 2.22]) {
      const winS = new THREE.Mesh(cottageWinGeo, windowGlowMat);
      winS.rotation.y = Math.PI * 0.5;
      winS.position.set(sideX, 1.95, 0);
      cg.add(winS);
    }

    // Brick chimney
    const chim = new THREE.Mesh(chimneyGeo, brickMat);
    chim.position.set(1.25, 4.45, -0.75);
    chim.castShadow = castShadows;
    cg.add(chim);

    // Charming white front garden fence flanking the doorway
    const fenceL = new THREE.Mesh(fenceRailGeo, fenceWhiteMat);
    fenceL.scale.set(0.36, 1, 1);
    fenceL.position.set(-1.85, 0.36, 3.15);
    cg.add(fenceL);
    const fenceR = new THREE.Mesh(fenceRailGeo, fenceWhiteMat);
    fenceR.scale.set(0.36, 1, 1);
    fenceR.position.set(1.85, 0.36, 3.15);
    cg.add(fenceR);

    group.add(cg);

    // Register compact AABB collider so player walks cleanly around little houses
    const halfBox = 2.4 * c.scale;
    colliders.push({
      id: c.id,
      minX: wx - halfBox,
      maxX: wx + halfBox,
      minZ: wz - halfBox,
      maxZ: wz + halfBox,
    });

    // Gentle rising hearth smoke puffs from active chimneys
    if (c.hasChimneySmoke) {
      const cosR = Math.cos(c.rotY);
      const sinR = Math.sin(c.rotY);
      const cxLocal = 1.25 * c.scale;
      const czLocal = -0.75 * c.scale;
      const smokeWorldX = wx + cxLocal * cosR + czLocal * sinR;
      const smokeWorldZ = wz - cxLocal * sinR + czLocal * cosR;
      const smokeWorldY = wy + 5.45 * c.scale;
      for (let p = 0; p < 3; p++) {
        const sm = new THREE.Mesh(smokeGeo, chimneySmokeMat);
        group.add(sm);
        chimneySmokePuffs.push({
          mesh: sm,
          baseX: smokeWorldX,
          baseY: smokeWorldY,
          baseZ: smokeWorldZ,
          phase: (p / 3 + Math.abs(c.localX * 0.03)) % 1,
        });
      }
    }
  }

  // =========================================================================
  // 7. 38 DAINTY LITTLE ORNAMENTAL PARK TREES (COMPACT, AIRY, SCULPTED)
  // =========================================================================
  const barkMat = trackDisposable(new THREE.MeshStandardMaterial({ color: 0x6e4e37, roughness: 0.92 }));
  const cherryLeafMat = trackDisposable(new THREE.MeshStandardMaterial({ color: 0xf6b7cd, roughness: 0.85 }));
  const oakLeafMat = trackDisposable(new THREE.MeshStandardMaterial({ color: 0x3b874b, roughness: 0.86 }));
  const cypressLeafMat = trackDisposable(new THREE.MeshStandardMaterial({ color: 0x2a6946, roughness: 0.88 }));
  const willowLeafMat = trackDisposable(new THREE.MeshStandardMaterial({ color: 0x5ca45e, roughness: 0.86 }));

  const trunkGeo = trackDisposable(new THREE.CylinderGeometry(0.11, 0.19, 1.55, 7));
  const puffGeo = trackDisposable(new THREE.IcosahedronGeometry(0.88, 1));
  const cypressConeGeo = trackDisposable(new THREE.ConeGeometry(0.68, 2.85, 8));
  const willowFrondGeo = trackDisposable(new THREE.ConeGeometry(0.45, 1.65, 6));

  for (const t of CLASSIC_PARK_LITTLE_TREES) {
    const wx = CLASSIC_PARK_CENTER.x + t.localX;
    const wz = CLASSIC_PARK_CENTER.z + t.localZ;
    const wy = groundHeightAt(wx, wz);

    const tg = new THREE.Group();
    tg.position.set(wx, wy, wz);
    tg.rotation.y = t.yaw;
    tg.scale.setScalar(t.scale);

    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.y = 0.76;
    trunk.castShadow = castShadows;
    tg.add(trunk);

    if (t.kind === 'cypress') {
      const c1 = new THREE.Mesh(cypressConeGeo, cypressLeafMat);
      c1.position.y = 2.35;
      c1.castShadow = castShadows;
      tg.add(c1);
      const c2 = new THREE.Mesh(cypressConeGeo, cypressLeafMat);
      c2.position.y = 3.25;
      c2.scale.set(0.68, 0.72, 0.68);
      tg.add(c2);
    } else if (t.kind === 'willow') {
      const crown = new THREE.Mesh(puffGeo, willowLeafMat);
      crown.position.set(0, 2.15, 0);
      crown.scale.set(1.35, 0.88, 1.35);
      crown.castShadow = castShadows;
      tg.add(crown);
      for (let f = 0; f < 5; f++) {
        const a = (f / 5) * Math.PI * 2;
        const frond = new THREE.Mesh(willowFrondGeo, willowLeafMat);
        frond.position.set(Math.cos(a) * 0.95, 1.35, Math.sin(a) * 0.95);
        frond.rotation.z = Math.PI; // Drooping weeping fronds
        tg.add(frond);
      }
    } else {
      const leafMat = t.kind === 'cherry' ? cherryLeafMat : oakLeafMat;
      const puffs: Array<[number, number, number, number]> = [
        [0, 2.25, 0, 1.12],
        [-0.68, 1.85, 0.35, 0.82],
        [0.65, 1.9, -0.32, 0.84],
        [0.12, 2.75, 0.14, 0.74],
      ];
      for (const [px, py, pz, ps] of puffs) {
        const pf = new THREE.Mesh(puffGeo, leafMat);
        pf.position.set(px, py, pz);
        pf.scale.setScalar(ps);
        pf.castShadow = castShadows;
        tg.add(pf);
      }
    }

    group.add(tg);
  }

  // =========================================================================
  // 8. INTERACTABLES (BOARD CLASSIC PARK STEAM TRAIN + RING BRASS STATION BELL)
  // =========================================================================
  const stationBoardInteractable: InteractableItem = {
    id: 'classic_park_station_board',
    kind: 'classic_park_train_ride',
    label: 'Board Classic Park Steam Train',
    sublabel: 'Ride the vintage locomotive over the Red-Iron River Bridge & Ocean Trestle [E]',
    x: CLASSIC_PARK_STATION_POS.x - 1.8,
    y: CLASSIC_PARK_STATION_PLATFORM.deckY + 0.5,
    z: CLASSIC_PARK_STATION_POS.z,
    radius: 7.5,
    locationId: 'classic_park_railway',
  };

  const trainDynamicInteractable: InteractableItem = {
    id: 'classic_park_train_dynamic_board',
    kind: 'classic_park_train_ride',
    label: 'Board Vintage Park Steam Train',
    sublabel: 'Hop into the open-window crimson passenger coach [E]',
    x: CLASSIC_PARK_STATION_POS.x - 9.5,
    y: CLASSIC_PARK_STATION_PLATFORM.deckY + 0.5,
    z: CLASSIC_PARK_STATION_POS.z,
    radius: 6.2,
    locationId: 'classic_park_railway',
  };

  const stationBellInteractable: InteractableItem = {
    id: 'classic_park_station_bell',
    kind: 'classic_park_bell',
    label: 'Ring Classic Brass Station Bell',
    sublabel: 'Sound the vintage park steam whistle & platform bell [E]',
    x: bellPostX,
    y: CLASSIC_PARK_STATION_PLATFORM.deckY + 1.2,
    z: bellPostZ,
    radius: 3.4,
    locationId: 'classic_park_railway',
  };

  const interactables: InteractableItem[] = [
    stationBoardInteractable,
    trainDynamicInteractable,
    stationBellInteractable,
  ];

  // =========================================================================
  // 9. PER-FRAME ANIMATION UPDATE (ZERO GC ALLOCATIONS)
  // =========================================================================
  const update = (
    state: ClassicParkState,
    elapsed: number,
    _dt: number,
    lanternStrength: number
  ): void => {
    riverUniforms.uTime.value = elapsed;
    riverUniforms.uLantern.value = lanternStrength;

    // Warm station lamps, gazebo globes & cottage windows brighten gracefully at dusk/night
    lampGlowMat.emissiveIntensity = 0.65 + lanternStrength * 1.45;
    windowGlowMat.emissiveIntensity = 0.45 + lanternStrength * 1.25;

    // Position Vintage Steam Locomotive + 2 Crimson-and-Cream Coaches smoothly along the railway loop
    const locoSample = sampleClassicParkRail(state.trainT);
    locoGroup.position.set(state.locoX, state.locoY + 0.12, state.locoZ);
    locoGroup.rotation.set(-locoSample.pitch, state.locoHeading, 0, 'YXZ');

    const c1Sample = sampleClassicParkRail(state.trainT - 8.4 / CLASSIC_PARK_RAIL_LENGTH_M);
    coach1Group.position.set(state.coach1X, state.coach1Y + 0.12, state.coach1Z);
    coach1Group.rotation.set(-c1Sample.pitch, state.coach1Heading, 0, 'YXZ');

    const c2Sample = sampleClassicParkRail(state.trainT - 16.0 / CLASSIC_PARK_RAIL_LENGTH_M);
    coach2Group.position.set(state.coach2X, state.coach2Y + 0.12, state.coach2Z);
    coach2Group.rotation.set(-c2Sample.pitch, state.coach2Heading, 0, 'YXZ');

    // Keep dynamic boarding trigger right beside Coach #1
    trainDynamicInteractable.x = state.coach1X;
    trainDynamicInteractable.y = state.coach1Y + 1.2;
    trainDynamicInteractable.z = state.coach1Z;

    // Spin locomotive & coach wheels according to distance traveled
    for (let i = 0; i < spinningWheels.length; i++) {
      spinningWheels[i].rotation.x = state.wheelPhase;
    }

    // Animate puffing white steam clouds from the vintage locomotive's chimney
    const puffBoost = state.whistleTimer > 0 ? 1.55 : state.atStation ? 0.58 : 1.05;
    for (let i = 0; i < steamPuffs.length; i++) {
      const p = steamPuffs[i];
      const life = (elapsed * (0.55 + (state.atStation ? 0 : 0.35)) + p.phase) % 1;
      const rise = life * 3.4 * puffBoost;
      const driftBack = -life * (state.atStation ? 0.6 : 3.2);
      const swayX = Math.sin(elapsed * 2.4 + i * 1.3) * 0.28 * life;
      p.mesh.position.set(swayX, 3.72 + rise, 2.55 + driftBack);
      const s = (0.35 + life * 1.45) * puffBoost;
      p.mesh.scale.setScalar(s);
    }

    // Gentle rising chimney smoke from little storybook cottages
    for (let i = 0; i < chimneySmokePuffs.length; i++) {
      const sm = chimneySmokePuffs[i];
      const life = (elapsed * 0.28 + sm.phase) % 1;
      sm.mesh.position.set(
        sm.baseX + Math.sin(elapsed * 0.9 + i) * 0.45 * life,
        sm.baseY + life * 2.8,
        sm.baseZ + life * 0.65
      );
      sm.mesh.scale.setScalar(0.55 + life * 1.25);
    }

    // Gentle swing on the brass station bell when rung
    if (state.whistleTimer > 0) {
      brassBellMesh.rotation.z = Math.sin(elapsed * 18.0) * 0.35 * Math.min(1, state.whistleTimer);
    } else {
      brassBellMesh.rotation.z = 0;
    }
  };

  return {
    group,
    colliders,
    interactables,
    update,
    dispose: () => {
      for (let i = 0; i < disposables.length; i++) {
        disposables[i].dispose();
      }
    },
  };
}
