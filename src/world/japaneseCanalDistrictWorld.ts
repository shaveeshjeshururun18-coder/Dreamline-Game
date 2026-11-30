import * as THREE from 'three';
import {
  DEFAULT_CANAL_CONFIG,
  sampleCanalCenterline,
  sampleCanalCrossSection,
  validateCanalConfig,
  type CanalCrossSection,
  type CanalDistrictConfig,
} from '../game/japaneseCanalDistrict';
import {
  buildSakuraMultiTrainsWorld,
  type SakuraMultiTrainsWorldHandle,
} from './sakuraMultiTrains3D';

export interface JapaneseCanalDistrictWorldHandle {
  group: THREE.Group;
  getConfig: () => CanalDistrictConfig;
  rebuild: (nextConfig: Partial<CanalDistrictConfig>) => CanalDistrictConfig;
  update: (
    dt: number,
    elapsed: number,
    skyColorHex: number,
    sunDir: THREE.Vector3,
    nightFactor: number
  ) => { trainSpeedKmh: number; trainStatus: string };
  dispose: () => void;
}

/** Deterministic PRNG (Mulberry32) so procedural foliage & architecture never jump across reloads. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Weathered Japanese stone/concrete masonry retaining wall texture with varied block lengths & damp waterline staining. */
function createRetainingWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(4109);

  // Warm muted stone-concrete base
  ctx.fillStyle = '#8b8880';
  ctx.fillRect(0, 0, 512, 512);

  // Varied stone block courses (horizontal rows with staggered variable block lengths)
  const rows = 14;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    let x = -(rand() * 48);
    while (x < 512) {
      const w = 48 + rand() * 54;
      const tone = 124 + Math.floor((rand() - 0.5) * 26);
      const warm = Math.floor((rand() - 0.5) * 8);
      ctx.fillStyle = `rgb(${tone + warm}, ${tone}, ${tone - 5})`;
      ctx.fillRect(x + 2, y + 2, w - 3, rowH - 3);

      // Subtle mineral grain inside each block
      for (let g = 0; g < 12; g++) {
        const gx = x + 4 + rand() * Math.max(4, w - 8);
        const gy = y + 3 + rand() * Math.max(4, rowH - 6);
        const alpha = 0.05 + rand() * 0.08;
        ctx.fillStyle = rand() > 0.5 ? `rgba(255,252,245,${alpha})` : `rgba(38,40,36,${alpha})`;
        ctx.fillRect(gx, gy, 3 + rand() * 5, 2 + rand() * 3);
      }

      // Restrained mortar joint shadow
      ctx.strokeStyle = 'rgba(42, 44, 42, 0.52)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, w - 2, rowH - 2);
      x += w;
    }
  }

  // Subtle vertical weathering streaks from coping down
  for (let s = 0; s < 36; s++) {
    const sx = rand() * 512;
    const sw = 4 + rand() * 14;
    const sh = 90 + rand() * 220;
    const grad = ctx.createLinearGradient(sx, 0, sx, sh);
    grad.addColorStop(0, 'rgba(38, 42, 38, 0.22)');
    grad.addColorStop(1, 'rgba(38, 42, 38, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(sx, 0, sw, sh);
  }

  // Damp moss & waterline darkening on lower masonry courses (bottom 42% of UV v=0..0.42)
  const dampGrad = ctx.createLinearGradient(0, 512, 0, 512 * 0.52);
  dampGrad.addColorStop(0, 'rgba(24, 38, 34, 0.72)');
  dampGrad.addColorStop(0.45, 'rgba(36, 52, 44, 0.42)');
  dampGrad.addColorStop(0.72, 'rgba(48, 56, 48, 0.16)');
  dampGrad.addColorStop(1, 'rgba(48, 56, 48, 0.0)');
  ctx.fillStyle = dampGrad;
  ctx.fillRect(0, 512 * 0.52, 512, 512 * 0.48);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  return tex;
}

/** Granular crushed-granite railway ballast texture. */
function createBallastTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(9911);

  ctx.fillStyle = '#6c6862';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = rand() * 256;
    const y = rand() * 256;
    const shade = 75 + Math.floor(rand() * 75);
    ctx.fillStyle = `rgb(${shade + 3}, ${shade}, ${shade - 4})`;
    ctx.fillRect(x, y, 2 + rand() * 3, 2 + rand() * 3);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 52);
  return tex;
}

/** Japanese bilingual Horikawa Station signboard texture. */
function createStationSignTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 160);
  // Classic Japanese railway green/sakura station stripe
  ctx.fillStyle = '#15803d';
  ctx.fillRect(0, 108, 512, 22);
  ctx.fillStyle = '#f472b6';
  ctx.fillRect(0, 130, 512, 8);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 8;
  ctx.strokeRect(4, 4, 504, 152);

  ctx.fillStyle = '#0f172a';
  ctx.font = '700 44px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('堀川駅', 256, 48);

  ctx.fillStyle = '#334155';
  ctx.font = '600 22px sans-serif';
  ctx.fillText('HORIKAWA CANAL STATION', 256, 86);

  ctx.fillStyle = '#ffffff';
  ctx.font = '700 14px sans-serif';
  ctx.fillText('◀ Sakura Wharf        Horikawa Arch ▶', 256, 119);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Stone paved promenade & subtle canal bed texture. */
function createPavingTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  const rand = mulberry32(2207);

  ctx.fillStyle = '#9b968e';
  ctx.fillRect(0, 0, 256, 256);

  const cols = 4;
  const rows = 8;
  const cw = 256 / cols;
  const rh = 256 / rows;
  for (let r = 0; r < rows; r++) {
    const offset = (r % 2) * (cw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 142 + Math.floor((rand() - 0.5) * 20);
      ctx.fillStyle = `rgb(${shade + 4}, ${shade + 1}, ${shade - 4})`;
      ctx.fillRect(c * cw + offset + 1, r * rh + 1, cw - 2, rh - 2);
      ctx.strokeStyle = 'rgba(60, 58, 54, 0.35)';
      ctx.lineWidth = 1.5;
      ctx.strokeRect(c * cw + offset + 0.5, r * rh + 0.5, cw - 1, rh - 1);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 28);
  return tex;
}

/**
 * Custom GLSL urban canal water shader (PDF Section 6):
 * - Depth-graded blue-green tint (shallower near walls, deeper blue-green toward center)
 * - Gentle downstream flow & calm low-amplitude ripples (not ocean waves)
 * - Fresnel sky reflection + wall-edge contact shadow darkening + soft solar specular
 */
function createCanalWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uSkyColor: { value: new THREE.Color(0x7cc4f5) },
      uSunDir: { value: new THREE.Vector3(0.45, 0.72, -0.52).normalize() },
      uNightFactor: { value: 0 },
    },
    vertexShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;

      uniform float uTime;

      void main() {
        vUv = uv;
        vec3 pos = position;
        // Very calm urban canal micro-undulation (0.014m max amplitude)
        float flow = pos.z * 0.45 - uTime * 1.15;
        pos.y += (sin(flow + pos.x * 1.3) * 0.008 + cos(pos.z * 0.9 - uTime * 1.65 - pos.x * 1.9) * 0.006);
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: `
      varying vec2 vUv;
      varying vec3 vWorldPos;

      uniform float uTime;
      uniform vec3 uSkyColor;
      uniform vec3 uSunDir;
      uniform float uNightFactor;

      float waveHeight(vec2 p, float t) {
        float w1 = sin(p.y * 1.85 - t * 1.25 + p.x * 0.95) * 0.45;
        float w2 = cos(p.y * 3.4 - t * 1.85 - p.x * 2.15) * 0.30;
        float w3 = sin((p.x * 4.2 + p.y * 2.7) - t * 2.2) * 0.18;
        return w1 + w2 + w3;
      }

      void main() {
        // vUv.x = 0 (West wall) .. 1 (East wall), vUv.y = 0..1 along canal +Z
        float edgeDist = min(vUv.x, 1.0 - vUv.x) * 2.0; // 0 at walls, 1 at centerline

        // Analytical ripple normal perturbation
        vec2 wp = vWorldPos.xz;
        float eps = 0.08;
        float h0 = waveHeight(wp, uTime);
        float hx = waveHeight(wp + vec2(eps, 0.0), uTime);
        float hz = waveHeight(wp + vec2(0.0, eps), uTime);
        vec3 n = normalize(vec3((h0 - hx) * 0.38, 1.0, (h0 - hz) * 0.38));

        vec3 viewDir = normalize(cameraPosition - vWorldPos);
        float ndotv = max(0.0, dot(n, viewDir));
        float fresnel = pow(1.0 - ndotv, 3.2);

        // Depth-responsive urban blue-green canal palette
        vec3 shallowTint = mix(vec3(0.16, 0.50, 0.52), vec3(0.05, 0.14, 0.19), uNightFactor);
        vec3 deepTint = mix(vec3(0.05, 0.28, 0.38), vec3(0.02, 0.08, 0.14), uNightFactor);
        vec3 waterBase = mix(shallowTint, deepTint, smoothstep(0.08, 0.78, edgeDist));

        // Darker reflection & contact ambient occlusion directly beside tall retaining walls
        float wallShadow = smoothstep(0.0, 0.24, edgeDist);
        vec3 wallReflect = mix(vec3(0.07, 0.13, 0.16), uSkyColor, wallShadow * 0.85 + 0.15);

        // Balanced Fresnel sky reflection (never mirror-flat chrome)
        float reflStrength = clamp(0.14 + fresnel * 0.56, 0.0, 0.72);
        vec3 col = mix(waterBase, wallReflect, reflStrength);

        // Crisp subtle waterline darkening right against stone walls
        col *= mix(0.66, 1.0, smoothstep(0.0, 0.11, edgeDist));

        // Soft solar / moonlight sparkle glints on calm ripples
        vec3 halfVec = normalize(normalize(uSunDir) + viewDir);
        float spec = pow(max(0.0, dot(n, halfVec)), 72.0) * (1.0 - uNightFactor * 0.55);
        col += vec3(0.95, 0.97, 1.0) * spec * 0.42;

        // Slight arch-end passage shadow fade near far +Z end (vUv.y > 0.91)
        float archFade = 1.0 - smoothstep(0.90, 0.99, vUv.y) * 0.72;
        col *= archFade;

        gl_FragColor = vec4(col, 0.92);
      }
    `,
    transparent: true,
    depthWrite: true,
    side: THREE.FrontSide,
  });
}

/**
 * Helper to create a swept ribbon BufferGeometry along localZ samples.
 * Each point pair (p0, p1) sweeps forward along +Z; flipWinding reverses face normals.
 */
function buildSweptQuadStrip(
  samples: Array<{
    p0: [number, number, number];
    p1: [number, number, number];
    u0: number;
    u1: number;
    v: number;
  }>,
  flipWinding = false
): THREE.BufferGeometry {
  const n = samples.length;
  const positions = new Float32Array(n * 2 * 3);
  const uvs = new Float32Array(n * 2 * 2);
  const indices: number[] = [];

  for (let i = 0; i < n; i++) {
    const s = samples[i];
    const vi = i * 6;
    positions[vi] = s.p0[0];
    positions[vi + 1] = s.p0[1];
    positions[vi + 2] = s.p0[2];
    positions[vi + 3] = s.p1[0];
    positions[vi + 4] = s.p1[1];
    positions[vi + 5] = s.p1[2];

    const ui = i * 4;
    uvs[ui] = s.u0;
    uvs[ui + 1] = s.v;
    uvs[ui + 2] = s.u1;
    uvs[ui + 3] = s.v;

    if (i < n - 1) {
      const a = i * 2;
      const b = a + 1;
      const c = a + 2;
      const d = a + 3;
      if (!flipWinding) {
        indices.push(a, c, b, b, c, d);
      } else {
        indices.push(a, b, c, b, d, c);
      }
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/** Builds a single multi-part Japanese machiya townhouse / shopfront module (grounded at y=0). */
function buildJapaneseMachiyaHouse(
  width: number,
  depth: number,
  floors: number,
  wallHex: number,
  roofHex: number,
  accentHex: number,
  seed: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  isSoftwareGl: boolean
): THREE.Group {
  const rand = mulberry32(seed);
  const g = new THREE.Group();
  const h = floors === 2 ? 6.4 : 4.1;

  const plasterMat = trackMat(new THREE.MeshStandardMaterial({ color: wallHex, roughness: 0.86, metalness: 0.02 }));
  const timberMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x382820, roughness: 0.72, metalness: 0.05 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: roofHex, roughness: 0.64, metalness: 0.18 }));
  const windowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x22303c,
      emissive: 0xffd292,
      emissiveIntensity: 0.25 + rand() * 0.25,
      roughness: 0.22,
      metalness: 0.35,
    })
  );
  const accentMat = trackMat(new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.78, metalness: 0.04 }));

  // 1. Stone plinth foundation
  const plinth = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.2, 0.36, depth + 0.2)), timberMat);
  plinth.position.y = 0.18;
  g.add(plinth);

  // 2. Main plaster & dark timber wall body
  const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width, h, depth)), plasterMat);
  body.position.y = 0.36 + h * 0.5;
  body.castShadow = !isSoftwareGl;
  body.receiveShadow = !isSoftwareGl;
  g.add(body);

  // Dark vertical corner timber posts & floor belt course
  for (const sx of [-1, 1]) {
    for (const sz of [-1, 1]) {
      const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, h + 0.1, 0.24)), timberMat);
      post.position.set(sx * (width * 0.5), 0.36 + h * 0.5, sz * (depth * 0.5));
      g.add(post);
    }
  }
  if (floors === 2) {
    const belt = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.3, 0.22, depth + 0.3)), timberMat);
    belt.position.y = 0.36 + 3.2;
    g.add(belt);
    // Lower storefront projecting eave canopy (hisashi)
    const eave = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width + 0.6, 0.18, 1.35)), roofMat);
    eave.position.set(0, 0.36 + 3.05, depth * 0.5 + 0.48);
    eave.rotation.x = 0.24;
    g.add(eave);
  }

  // 3. Pitched Kawara tiled gabled roof (extruded triangle profile)
  const roofOverhangX = width * 0.5 + 0.75;
  const roofOverhangZ = depth + 1.3;
  const ridgeH = 1.9 + rand() * 0.45;
  const roofShape = new THREE.Shape();
  roofShape.moveTo(-roofOverhangX, 0);
  roofShape.lineTo(0, ridgeH);
  roofShape.lineTo(roofOverhangX, 0);
  roofShape.closePath();

  const roofGeo = trackGeo(
    new THREE.ExtrudeGeometry(roofShape, {
      depth: roofOverhangZ,
      bevelEnabled: false,
    })
  );
  roofGeo.translate(0, 0, -roofOverhangZ * 0.5);
  const roof = new THREE.Mesh(roofGeo, roofMat);
  roof.position.y = 0.36 + h - 0.08;
  roof.castShadow = !isSoftwareGl;
  g.add(roof);

  // Decorative ridge beam (kawara munegawara)
  const ridge = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.32, 0.28, roofOverhangZ + 0.25)), timberMat);
  ridge.position.y = 0.36 + h + ridgeH - 0.02;
  g.add(ridge);

  // 4. Shopfront sliding door + noren curtain + upper shoji/koushi windows on +Z front face
  const frontZ = depth * 0.5 + 0.04;
  const doorFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 2.35, 0.12)), timberMat);
  doorFrame.position.set(-width * 0.18, 0.36 + 1.18, frontZ);
  g.add(doorFrame);

  const doorGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.9, 2.1, 0.14)), windowMat);
  doorGlass.position.set(-width * 0.18, 0.36 + 1.18, frontZ + 0.01);
  g.add(doorGlass);

  // Noren fabric curtain panels above storefront doorway
  for (let n = 0; n < 3; n++) {
    const noren = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.56, 0.68, 0.05)), accentMat);
    noren.position.set(-width * 0.18 - 0.64 + n * 0.64, 0.36 + 2.12, frontZ + 0.14);
    g.add(noren);
  }

  // Timber lattice side window
  const sideWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(width * 0.34, 1.45, 0.12)), windowMat);
  sideWin.position.set(width * 0.24, 0.36 + 1.55, frontZ);
  g.add(sideWin);

  if (floors === 2) {
    for (const wx of [-width * 0.24, width * 0.24]) {
      const uWin = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 1.35, 0.12)), windowMat);
      uWin.position.set(wx, 0.36 + 4.65, frontZ);
      g.add(uWin);
    }
  }

  return g;
}

/** Builds a 2-car Japanese local commuter train (Horikawa Canal Line) whose wheels sit cleanly on rail heads. */
function buildJapaneseCanalTrain(
  trackGauge: number,
  trackGeo: <T extends THREE.BufferGeometry>(g: T) => T,
  trackMat: <T extends THREE.Material>(m: T) => T,
  isSoftwareGl: boolean
): THREE.Group {
  const trainGroup = new THREE.Group();
  trainGroup.name = 'HorikawaCommuterTrain';

  const bodyCreamMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 0.42, metalness: 0.14 }));
  const stripeGreenMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1e6b45, roughness: 0.46, metalness: 0.18 }));
  const stripeSakuraMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf29cb8, roughness: 0.45, metalness: 0.12 }));
  const roofMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x646b73, roughness: 0.62, metalness: 0.28 }));
  const underframeMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x262a30, roughness: 0.72, metalness: 0.45 }));
  const wheelMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x454d58, roughness: 0.35, metalness: 0.78 }));
  const glassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x16222c,
      emissive: 0xffd79b,
      emissiveIntensity: 0.26,
      roughness: 0.16,
      metalness: 0.45,
    })
  );
  const headlightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff8dc,
      emissive: 0xffe4a0,
      emissiveIntensity: 1.4,
      roughness: 0.2,
    })
  );

  const carLen = 13.8;
  const carW = 2.68;
  const carH = 2.82;
  const wheelR = 0.42;
  const floorY = wheelR * 2 + 0.18; // Wheels touch y=0 (rail head top) cleanly!

  for (let carIdx = 0; carIdx < 2; carIdx++) {
    const car = new THREE.Group();
    const cz = carIdx === 0 ? 7.35 : -7.35;
    car.position.z = cz;

    // 1. Bogies & steel wheels resting directly on rail heads (y = 0)
    for (const bz of [-4.4, 4.4]) {
      const bogieFrame = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(trackGauge + 0.55, 0.32, 2.3)), underframeMat);
      bogieFrame.position.set(0, wheelR + 0.1, bz);
      car.add(bogieFrame);

      for (const az of [-0.72, 0.72]) {
        const axle = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.07, 0.07, trackGauge + 0.2, 8)),
          wheelMat
        );
        axle.rotation.z = Math.PI * 0.5;
        axle.position.set(0, wheelR, bz + az);
        car.add(axle);

        for (const side of [-1, 1]) {
          const wheel = new THREE.Mesh(
            trackGeo(new THREE.CylinderGeometry(wheelR, wheelR, 0.12, 14)),
            wheelMat
          );
          wheel.rotation.z = Math.PI * 0.5;
          wheel.position.set(side * (trackGauge * 0.5), wheelR, bz + az);
          car.add(wheel);
        }
      }
    }

    // 2. Underfloor equipment skirt
    const under = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(carW - 0.25, 0.34, carLen - 0.6)), underframeMat);
    under.position.y = floorY - 0.16;
    car.add(under);

    // 3. Main carbody shell
    const shell = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(carW, carH, carLen)), bodyCreamMat);
    shell.position.y = floorY + carH * 0.5;
    shell.castShadow = !isSoftwareGl;
    shell.receiveShadow = !isSoftwareGl;
    car.add(shell);

    // Lower Horikawa cedar-green livery band + sakura pinstripe
    const greenBand = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(carW + 0.03, 0.66, carLen + 0.02)),
      stripeGreenMat
    );
    greenBand.position.y = floorY + 0.55;
    car.add(greenBand);

    const pinkStripe = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(carW + 0.04, 0.13, carLen + 0.03)),
      stripeSakuraMat
    );
    pinkStripe.position.y = floorY + 0.94;
    car.add(pinkStripe);

    // 4. Side panoramic passenger windows & sliding doors
    for (let w = -2; w <= 2; w++) {
      const win = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(carW + 0.05, 0.96, 1.65)), glassMat);
      win.position.set(0, floorY + 1.82, w * 2.42);
      car.add(win);
    }

    // 5. Rounded roof + HVAC rooftop units
    const roof = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(carW - 0.14, 0.24, carLen - 0.2)), roofMat);
    roof.position.y = floorY + carH + 0.11;
    car.add(roof);

    for (const acZ of [-3.2, 3.2]) {
      const hvac = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.45, 0.28, 2.1)), roofMat);
      hvac.position.set(0, floorY + carH + 0.34, acZ);
      car.add(hvac);
    }

    // 6. Diamond pantograph on leading car reaching overhead contact wire
    if (carIdx === 0) {
      const pantoBase = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.95, 0.14, 0.95)), underframeMat);
      pantoBase.position.set(0, floorY + carH + 0.28, -1.2);
      car.add(pantoBase);

      for (const dir of [-1, 1]) {
        const lowerArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.06, 0.72, 0.06)), wheelMat);
        lowerArm.position.set(0, floorY + carH + 0.62, -1.2 + dir * 0.26);
        lowerArm.rotation.x = dir * 0.52;
        car.add(lowerArm);

        const upperArm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.05, 0.72, 0.05)), wheelMat);
        upperArm.position.set(0, floorY + carH + 1.18, -1.2 + dir * 0.26);
        upperArm.rotation.x = -dir * 0.52;
        car.add(upperArm);
      }

      const collector = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.38, 0.06, 0.16)), wheelMat);
      collector.position.set(0, floorY + carH + 1.52, -1.2);
      car.add(collector);
    }

    // 7. Cab front windshield & twin headlamps at outer ends
    const noseSign = carIdx === 0 ? 1 : -1;
    const noseZ = noseSign * (carLen * 0.5 + 0.03);
    const cabGlass = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(carW - 0.42, 0.95, 0.08)), glassMat);
    cabGlass.position.set(0, floorY + 1.88, noseZ);
    car.add(cabGlass);

    for (const hx of [-0.82, 0.82]) {
      const lamp = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 10)), headlightMat);
      lamp.rotation.x = Math.PI * 0.5;
      lamp.position.set(hx, floorY + 0.65, noseZ + noseSign * 0.02);
      car.add(lamp);
    }

    trainGroup.add(car);
  }

  // Flexible gangway bellows coupling between the 2 cars
  const coupler = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.65, 2.25, 0.95)), underframeMat);
  coupler.position.y = floorY + 1.25;
  trainGroup.add(coupler);

  return trainGroup;
}

export function buildJapaneseCanalDistrictWorld(
  isSoftwareGl: boolean,
  initialConfig: Partial<CanalDistrictConfig> = DEFAULT_CANAL_CONFIG
): JapaneseCanalDistrictWorldHandle {
  const rootGroup = new THREE.Group();
  rootGroup.name = 'JapaneseRailwayCanalDistrict';

  let activeConfig = validateCanalConfig(initialConfig);

  let disposableGeos: THREE.BufferGeometry[] = [];
  let disposableMats: THREE.Material[] = [];
  let disposableTex: THREE.Texture[] = [];

  let waterMat: THREE.ShaderMaterial | null = null;
  let trainGroup: THREE.Group | null = null;
  let sakuraMultiTrains: SakuraMultiTrainsWorldHandle | null = null;
  let petalInst: THREE.InstancedMesh | null = null;
  let petalSeeds: Array<{ localZ: number; lateralFrac: number; phase: number; speed: number; scale: number }> = [];
  let canalBoats: Array<{
    group: THREE.Group;
    localZ: number;
    dir: 1 | -1;
    speed: number;
    lateralFrac: number;
    phase: number;
  }> = [];
  let canalPeople: Array<{
    root: THREE.Group;
    leftLeg?: THREE.Mesh;
    rightLeg?: THREE.Mesh;
    head: THREE.Mesh;
    seated: boolean;
    baseLocalZ: number;
    lateralOff: number;
    walkRange: number;
    speed: number;
    phase: number;
  }> = [];
  const _petalDummy = new THREE.Object3D();

  // Train animation state along parallel rail corridor
  let trainLocalZ = -58;
  let trainDir = 1;
  let trainSpeedMps = 8.5;
  let trainDwellTimer = 0;

  const disposeCurrent = () => {
    while (rootGroup.children.length > 0) {
      rootGroup.remove(rootGroup.children[0]);
    }
    for (const g of disposableGeos) g.dispose();
    for (const m of disposableMats) m.dispose();
    for (const t of disposableTex) t.dispose();
    disposableGeos = [];
    disposableMats = [];
    disposableTex = [];
    waterMat = null;
    trainGroup = null;
    if (sakuraMultiTrains) {
      sakuraMultiTrains.dispose();
      sakuraMultiTrains = null;
    }
    petalInst = null;
    petalSeeds = [];
    canalBoats = [];
    canalPeople = [];
  };

  const buildAll = (cfg: CanalDistrictConfig) => {
    disposeCurrent();
    activeConfig = cfg;

    const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
      disposableGeos.push(g);
      return g;
    };
    const trackMat = <T extends THREE.Material>(m: T): T => {
      disposableMats.push(m);
      return m;
    };
    const trackTex = <T extends THREE.Texture>(t: T): T => {
      disposableTex.push(t);
      return t;
    };

    // Scene Graph Hierarchy (PDF Section 5 D1)
    const canalSystem = new THREE.Group();
    canalSystem.name = 'CanalSystem';
    const railwaySystem = new THREE.Group();
    railwaySystem.name = 'RailwaySystem';
    const stationDistrict = new THREE.Group();
    stationDistrict.name = 'StationDistrict';
    const natureGroup = new THREE.Group();
    natureGroup.name = 'Nature';

    rootGroup.add(canalSystem, railwaySystem, stationDistrict, natureGroup);

    // Shared procedural PBR textures & materials
    const wallTex = trackTex(createRetainingWallTexture());
    wallTex.repeat.set(Math.round(cfg.canalLength / 5.5), 1);
    const ballastTex = trackTex(createBallastTexture());
    const pavingTex = trackTex(createPavingTexture());
    const stationSignTex = trackTex(createStationSignTexture());

    const wallMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: wallTex,
        color: 0xffffff,
        roughness: 0.86,
        metalness: 0.04,
      })
    );
    const copingMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xc2bdb2,
        roughness: 0.64,
        metalness: 0.06,
      })
    );
    const canalBedMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x3b4844,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const pavingMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: pavingTex,
        color: 0xd8d3c9,
        roughness: 0.82,
        metalness: 0.04,
      })
    );
    const steelDarkMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x2d343d,
        roughness: 0.42,
        metalness: 0.68,
      })
    );
    const railSteelMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x4b5563,
        roughness: 0.3,
        metalness: 0.78,
      })
    );
    const sleeperMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0x5c4738,
        roughness: 0.88,
        metalness: 0.04,
      })
    );
    const ballastMat = trackMat(
      new THREE.MeshStandardMaterial({
        map: ballastTex,
        color: 0xffffff,
        roughness: 0.94,
        metalness: 0.02,
      })
    );
    const warmLampGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff3d1,
        emissive: 0xffc978,
        emissiveIntensity: 1.15,
        roughness: 0.25,
      })
    );

    const halfLen = cfg.canalLength * 0.5;
    const segs = 76;
    const crossSections: CanalCrossSection[] = [];
    for (let i = 0; i <= segs; i++) {
      const lz = -halfLen + (i / segs) * cfg.canalLength;
      crossSections.push(sampleCanalCrossSection(lz, cfg));
    }

    // =========================================================================
    // 1. CANAL SYSTEM: CanalBed, LeftRetainingWall, RightRetainingWall, WaterSurface
    // =========================================================================
    const bedStrip = crossSections.map((cs, idx) => {
      const v = idx / segs;
      const hw = cs.innerToeHalfW + 0.35;
      return {
        p0: [cs.center.x - cs.center.nx * hw, cs.bedY, cs.center.z - cs.center.nz * hw] as [number, number, number],
        p1: [cs.center.x + cs.center.nx * hw, cs.bedY, cs.center.z + cs.center.nz * hw] as [number, number, number],
        u0: 0,
        u1: 1,
        v: v * 20,
      };
    });
    const canalBedMesh = new THREE.Mesh(trackGeo(buildSweptQuadStrip(bedStrip, false)), canalBedMat);
    canalBedMesh.name = 'CanalBed';
    canalBedMesh.receiveShadow = !isSoftwareGl;
    canalSystem.add(canalBedMesh);

    // Helper to build continuous watertight battered retaining wall + beveled top coping
    const buildRetainingWall = (side: -1 | 1, name: string) => {
      const wallGroup = new THREE.Group();
      wallGroup.name = name;
      const isEast = side === 1;

      // Inner battered wall face (facing INTO the canal water)
      // For West (-1): p0=toe, p1=top -> v=0 at bottom (damp moss), v=1 at top
      const innerStrip = crossSections.map((cs, idx) => {
        const u = idx / segs;
        const toeX = cs.center.x + side * cs.center.nx * cs.innerToeHalfW;
        const toeZ = cs.center.z + side * cs.center.nz * cs.innerToeHalfW;
        const topX = cs.center.x + side * cs.center.nx * cs.innerTopHalfW;
        const topZ = cs.center.z + side * cs.center.nz * cs.innerTopHalfW;
        return {
          p0: [toeX, cs.bedY, toeZ] as [number, number, number],
          p1: [topX, cs.wallTopY, topZ] as [number, number, number],
          u0: 0,
          u1: 1,
          v: u,
        };
      });

      // Remap UVs so U runs horizontally along canal length and V runs bottom(0)->top(1) for damp staining!
      // In buildSweptQuadStrip: flipWinding=true faces +X (East), flipWinding=false faces -X (West).
      // So West inner wall (isEast=false) needs flipWinding=true (!isEast) to face +X into the canal,
      // and East inner wall (isEast=true) needs flipWinding=false (!isEast) to face -X into the canal!
      const innerGeo = trackGeo(buildSweptQuadStrip(innerStrip, !isEast));
      const uvAttr = innerGeo.attributes.uv as THREE.BufferAttribute;
      for (let i = 0; i < uvAttr.count; i++) {
        const oldU = uvAttr.getX(i); // 0=bottom, 1=top
        const oldV = uvAttr.getY(i); // 0..1 along canal
        uvAttr.setXY(i, oldV, oldU);
      }
      uvAttr.needsUpdate = true;
      const innerMesh = new THREE.Mesh(innerGeo, wallMat);
      innerMesh.castShadow = !isSoftwareGl;
      innerMesh.receiveShadow = !isSoftwareGl;
      wallGroup.add(innerMesh);

      // Outer retaining wall face (structural thickness so walls are never paper-thin)
      const outerStrip = crossSections.map((cs, idx) => {
        const u = idx / segs;
        const ox = cs.center.x + side * cs.center.nx * cs.outerTopHalfW;
        const oz = cs.center.z + side * cs.center.nz * cs.outerTopHalfW;
        return {
          p0: [ox, cs.bedY, oz] as [number, number, number],
          p1: [ox, cs.wallTopY, oz] as [number, number, number],
          u0: u,
          u1: u,
          v: 0,
        };
      });
      const outerMesh = new THREE.Mesh(trackGeo(buildSweptQuadStrip(outerStrip, isEast)), wallMat);
      wallGroup.add(outerMesh);

      // Raised beveled top Coping Course (clean overhanging cap stone)
      const copeInOff = csVal(cs => cs.innerTopHalfW - 0.08);
      const copeOutOff = csVal(cs => cs.innerTopHalfW - 0.08 + cfg.copingWidth);
      function csVal(fn: (c: typeof crossSections[0]) => number) {
        return crossSections.map(fn);
      }

      const copingTopStrip = crossSections.map((cs, idx) => {
        const aOff = isEast ? copeInOff[idx] : -copeOutOff[idx];
        const bOff = isEast ? copeOutOff[idx] : -copeInOff[idx];
        return {
          p0: [cs.center.x + cs.center.nx * aOff, cs.copingTopY, cs.center.z + cs.center.nz * aOff] as [number, number, number],
          p1: [cs.center.x + cs.center.nx * bOff, cs.copingTopY, cs.center.z + cs.center.nz * bOff] as [number, number, number],
          u0: 0,
          u1: 1,
          v: (idx / segs) * 28,
        };
      });
      const copingTopMesh = new THREE.Mesh(trackGeo(buildSweptQuadStrip(copingTopStrip, false)), copingMat);
      copingTopMesh.receiveShadow = !isSoftwareGl;
      wallGroup.add(copingTopMesh);

      // Coping inner vertical edge lip facing water
      const copingInnerEdge = crossSections.map((cs, idx) => {
        const off = side * copeInOff[idx];
        return {
          p0: [cs.center.x + cs.center.nx * off, cs.wallTopY, cs.center.z + cs.center.nz * off] as [number, number, number],
          p1: [cs.center.x + cs.center.nx * off, cs.copingTopY, cs.center.z + cs.center.nz * off] as [number, number, number],
          u0: 0,
          u1: 1,
          v: idx / segs,
        };
      });
      wallGroup.add(new THREE.Mesh(trackGeo(buildSweptQuadStrip(copingInnerEdge, !isEast)), copingMat));

      // Coping outer vertical edge lip facing promenade/rail
      const copingOuterEdge = crossSections.map((cs, idx) => {
        const off = side * copeOutOff[idx];
        return {
          p0: [cs.center.x + cs.center.nx * off, cs.wallTopY, cs.center.z + cs.center.nz * off] as [number, number, number],
          p1: [cs.center.x + cs.center.nx * off, cs.copingTopY, cs.center.z + cs.center.nz * off] as [number, number, number],
          u0: 0,
          u1: 1,
          v: idx / segs,
        };
      });
      wallGroup.add(new THREE.Mesh(trackGeo(buildSweptQuadStrip(copingOuterEdge, isEast)), copingMat));

      return wallGroup;
    };

    canalSystem.add(buildRetainingWall(-1, 'LeftRetainingWall'));
    canalSystem.add(buildRetainingWall(1, 'RightRetainingWall'));

    // Paved West Sakura Promenade & East Railside Walkway strips flanking both walls
    // Extended cleanly across the recessed terrain basin so zero coarse grass ever leaks through!
    const westPromenadeStrip = crossSections.map((cs, idx) => {
      const aOff = -(cs.outerTopHalfW + 28.0);
      const bOff = -(cs.outerTopHalfW - 0.15);
      return {
        p0: [cs.center.x + cs.center.nx * aOff, cfg.deckY + 0.03, cs.center.z + cs.center.nz * aOff] as [number, number, number],
        p1: [cs.center.x + cs.center.nx * bOff, cfg.deckY + 0.03, cs.center.z + cs.center.nz * bOff] as [number, number, number],
        u0: 0,
        u1: 2.2,
        v: idx / segs,
      };
    });
    const westPromenade = new THREE.Mesh(trackGeo(buildSweptQuadStrip(westPromenadeStrip, false)), pavingMat);
    westPromenade.receiveShadow = !isSoftwareGl;
    stationDistrict.add(westPromenade);

    const eastWalkwayStrip = crossSections.map((cs, idx) => {
      const aOff = cs.outerTopHalfW - 0.15;
      const bOff = cs.platformOuterN + 22.0;
      return {
        p0: [cs.center.x + cs.center.nx * aOff, cfg.deckY + 0.02, cs.center.z + cs.center.nz * aOff] as [number, number, number],
        p1: [cs.center.x + cs.center.nx * bOff, cfg.deckY + 0.02, cs.center.z + cs.center.nz * bOff] as [number, number, number],
        u0: 0,
        u1: 2.6,
        v: idx / segs,
      };
    });
    const eastWalkway = new THREE.Mesh(trackGeo(buildSweptQuadStrip(eastWalkwayStrip, false)), pavingMat);
    eastWalkway.receiveShadow = !isSoftwareGl;
    stationDistrict.add(eastWalkway);

    // Water Surface Mesh (strictly contained inside battered inner walls, -0.04m inset for zero Z-fighting)
    const waterStrip = crossSections.map((cs, idx) => {
      const hw = cs.waterMeshHalfW;
      return {
        p0: [cs.center.x - cs.center.nx * hw, cs.waterSurfaceY, cs.center.z - cs.center.nz * hw] as [number, number, number],
        p1: [cs.center.x + cs.center.nx * hw, cs.waterSurfaceY, cs.center.z + cs.center.nz * hw] as [number, number, number],
        u0: 0,
        u1: 1,
        v: idx / segs,
      };
    });
    waterMat = trackMat(createCanalWaterMaterial());
    const waterMesh = new THREE.Mesh(trackGeo(buildSweptQuadStrip(waterStrip, false)), waterMat);
    waterMesh.name = 'WaterSurface';
    canalSystem.add(waterMesh);

    // Subtle floating sakura petals drifting along the canal surface (optional gentle props)
    const petalCount = 46;
    const petalGeo = trackGeo(new THREE.CircleGeometry(0.14, 5));
    petalGeo.rotateX(-Math.PI * 0.5);
    const petalMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffc0d6,
        roughness: 0.7,
        metalness: 0.0,
        side: THREE.DoubleSide,
      })
    );
    petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
    petalInst.frustumCulled = false;
    const pRand = mulberry32(7331);
    for (let i = 0; i < petalCount; i++) {
      petalSeeds.push({
        localZ: -halfLen + pRand() * cfg.canalLength,
        lateralFrac: (pRand() - 0.5) * 1.45,
        phase: pRand() * Math.PI * 2,
        speed: 0.45 + pRand() * 0.45,
        scale: 0.75 + pRand() * 0.7,
      });
    }
    canalSystem.add(petalInst);

    // =========================================================================
    // 2. CROSSINGS: Transverse Japanese Stone-and-Steel Bridge
    // =========================================================================
    const crossingsGroup = new THREE.Group();
    crossingsGroup.name = 'Crossings';
    {
      const csB = sampleCanalCrossSection(cfg.crossingLocalZ, cfg);
      const bridgeGroup = new THREE.Group();
      bridgeGroup.position.set(csB.center.x, cfg.deckY, csB.center.z);
      bridgeGroup.rotation.y = csB.center.heading;

      const spanW = (csB.outerTopHalfW + 2.6) * 2;
      const deckW = cfg.crossingDeckWidth;

      // Structural concrete/stone bridge deck slab with real thickness (0.64m)
      const deckSlab = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.56, deckW)), copingMat);
      deckSlab.position.y = -0.06;
      deckSlab.castShadow = !isSoftwareGl;
      deckSlab.receiveShadow = !isSoftwareGl;
      bridgeGroup.add(deckSlab);

      // Paved road/pedestrian surface cap
      const deckRoad = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(spanW - 0.2, 0.14, deckW - 1.1)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x4b515a, roughness: 0.84, metalness: 0.05 }))
      );
      deckRoad.position.y = 0.25;
      bridgeGroup.add(deckRoad);

      // Twin steel I-beam underside structural girders spanning bank-to-bank
      for (const gz of [-deckW * 0.36, 0, deckW * 0.36]) {
        const girder = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW - 1.6, 0.48, 0.28)), steelDarkMat);
        girder.position.set(0, -0.52, gz);
        bridgeGroup.add(girder);
      }

      // Battered stone abutments seated down to canal bed & tied seamlessly into wall returns
      for (const side of [-1, 1]) {
        const abut = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(2.1, cfg.wallHeight + 0.35, deckW + 1.4)),
          wallMat
        );
        abut.position.set(side * (csB.innerTopHalfW + 0.85), -cfg.wallHeight * 0.5, 0);
        bridgeGroup.add(abut);
      }

      // Continuous bridge stone curbs, steel parapets & vermilion/bronze rail posts
      const railPostMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b424c, roughness: 0.45, metalness: 0.6 }));
      for (const zSide of [-1, 1]) {
        const pz = zSide * (deckW * 0.5 - 0.22);
        const curb = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.36, 0.42)), copingMat);
        curb.position.set(0, 0.38, pz);
        bridgeGroup.add(curb);

        const topRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.12, 0.18)), railPostMat);
        topRail.position.set(0, 1.16, pz);
        bridgeGroup.add(topRail);

        const midRail = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(spanW, 0.07, 0.1)), railPostMat);
        midRail.position.set(0, 0.82, pz);
        bridgeGroup.add(midRail);

        const postCount = 9;
        for (let p = 0; p < postCount; p++) {
          const px = -spanW * 0.48 + (p / (postCount - 1)) * (spanW * 0.96);
          const isEndPillar = p === 0 || p === postCount - 1;
          const post = new THREE.Mesh(
            trackGeo(new THREE.BoxGeometry(isEndPillar ? 0.48 : 0.14, isEndPillar ? 1.25 : 0.78, isEndPillar ? 0.48 : 0.14)),
            isEndPillar ? copingMat : railPostMat
          );
          post.position.set(px, isEndPillar ? 0.82 : 0.78, pz);
          bridgeGroup.add(post);

          // Traditional bronze lantern globe atop all 4 corner bridge newel posts
          if (isEndPillar) {
            const lanternCap = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18, 0.22, 0.34, 8)), warmLampGlowMat);
            lanternCap.position.set(px, 1.62, pz);
            bridgeGroup.add(lanternCap);
            const roofHat = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(0.32, 0.2, 4)), steelDarkMat);
            roofHat.rotation.y = Math.PI * 0.25;
            roofHat.position.set(px, 1.88, pz);
            bridgeGroup.add(roofHat);
          }
        }
      }

      crossingsGroup.add(bridgeGroup);
    }
    canalSystem.add(crossingsGroup);

    // =========================================================================
    // 3. ARCH PORTAL: Arched Masonry Waterway Passage with Barrel Depth & Dark Interior
    // =========================================================================
    const archGroup = new THREE.Group();
    archGroup.name = 'ArchPortal';
    {
      const csA = sampleCanalCrossSection(cfg.archPortalLocalZ, cfg);
      const portal = new THREE.Group();
      portal.position.set(csA.center.x, csA.bedY, csA.center.z);
      portal.rotation.y = csA.center.heading;

      const archHalfSpan = csA.innerWaterHalfW - 0.15;
      const springY = cfg.waterDepth + 1.05;
      const archRise = Math.max(1.4, cfg.archCrownAboveWater - 1.05);
      const headwallW = (csA.outerTopHalfW + 3.2) * 2;
      const headwallH = Math.max(cfg.wallHeight + 1.9, springY + archRise + 1.35);

      // Build extruded solid masonry headwall WITH semicircular/elliptical arched opening cut out!
      const wallShape = new THREE.Shape();
      wallShape.moveTo(-headwallW * 0.5, 0);
      wallShape.lineTo(-archHalfSpan, 0);
      wallShape.lineTo(-archHalfSpan, springY);
      const arcSegs = 20;
      for (let i = 0; i <= arcSegs; i++) {
        const theta = Math.PI - (i / arcSegs) * Math.PI;
        wallShape.lineTo(Math.cos(theta) * archHalfSpan, springY + Math.sin(theta) * archRise);
      }
      wallShape.lineTo(archHalfSpan, 0);
      wallShape.lineTo(headwallW * 0.5, 0);
      wallShape.lineTo(headwallW * 0.5, headwallH);
      wallShape.lineTo(-headwallW * 0.5, headwallH);
      wallShape.closePath();

      const portalExtrudeGeo = trackGeo(
        new THREE.ExtrudeGeometry(wallShape, {
          depth: cfg.archDepth,
          bevelEnabled: false,
        })
      );
      const portalMesh = new THREE.Mesh(portalExtrudeGeo, wallMat);
      portalMesh.castShadow = !isSoftwareGl;
      portalMesh.receiveShadow = !isSoftwareGl;
      portal.add(portalMesh);

      // Decorative stepped stone coping parapet along top of the arch headwall
      const headParapet = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(headwallW + 0.5, 0.36, cfg.archDepth + 0.45)),
        copingMat
      );
      headParapet.position.set(0, headwallH + 0.16, cfg.archDepth * 0.5);
      portal.add(headParapet);

      // Sculpted radial stone voussoir ring blocks & prominent keystone framing the arch face!
      const voussoirCount = 13;
      const voussoirMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xbcb5a8, roughness: 0.72, metalness: 0.05 }));
      for (let v = 0; v < voussoirCount; v++) {
        const frac = (v + 0.5) / voussoirCount;
        const theta = Math.PI - frac * Math.PI;
        const isKeystone = v === Math.floor(voussoirCount / 2);
        const vx = Math.cos(theta) * (archHalfSpan + 0.3);
        const vy = springY + Math.sin(theta) * (archRise + 0.3);
        const vBlock = new THREE.Mesh(
          trackGeo(
            new THREE.BoxGeometry(
              isKeystone ? 0.68 : 0.56,
              isKeystone ? 0.92 : 0.72,
              0.46
            )
          ),
          isKeystone ? copingMat : voussoirMat
        );
        vBlock.position.set(vx, vy, -0.08);
        vBlock.rotation.z = theta - Math.PI * 0.5;
        portal.add(vBlock);
      }

      // Dark interior depth-fog attenuation curtains inside the barrel vault
      const shadowDepthMat = trackMat(
        new THREE.MeshBasicMaterial({ color: 0x070b10, side: THREE.DoubleSide })
      );
      const backPlug = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(archHalfSpan * 2.1, springY + archRise + 0.5)),
        shadowDepthMat
      );
      backPlug.position.set(0, (springY + archRise) * 0.5, cfg.archDepth - 0.12);
      portal.add(backPlug);

      // Mid-barrel semi-dark depth veil for gradual shadow falloff
      const fogVeilMat = trackMat(
        new THREE.MeshBasicMaterial({
          color: 0x0c141c,
          transparent: true,
          opacity: 0.56,
          depthWrite: false,
          side: THREE.DoubleSide,
        })
      );
      const midVeil = new THREE.Mesh(
        trackGeo(new THREE.PlaneGeometry(archHalfSpan * 2.02, springY + archRise + 0.2)),
        fogVeilMat
      );
      midVeil.position.set(0, (springY + archRise) * 0.5, cfg.archDepth * 0.45);
      portal.add(midVeil);

      archGroup.add(portal);
    }
    canalSystem.add(archGroup);

    // =========================================================================
    // 4. RAILWAY SYSTEM: TrackBed, Rails, Sleepers, OverheadPower, Train
    // =========================================================================
    const trackBedY = cfg.deckY + 0.16;
    const railTopY = trackBedY + 0.16;

    // 4A. Ballast track bed ribbon
    const ballastStrip = crossSections.map((cs, idx) => {
      const cOff = cs.trackOffsetN;
      const bw = cfg.trackGauge * 0.5 + 0.95;
      return {
        p0: [cs.center.x + cs.center.nx * (cOff - bw), trackBedY, cs.center.z + cs.center.nz * (cOff - bw)] as [number, number, number],
        p1: [cs.center.x + cs.center.nx * (cOff + bw), trackBedY, cs.center.z + cs.center.nz * (cOff + bw)] as [number, number, number],
        u0: 0,
        u1: 1,
        v: idx / segs,
      };
    });
    const trackBedMesh = new THREE.Mesh(trackGeo(buildSweptQuadStrip(ballastStrip, false)), ballastMat);
    trackBedMesh.name = 'TrackBed';
    trackBedMesh.receiveShadow = !isSoftwareGl;
    railwaySystem.add(trackBedMesh);

    // 4B. Twin Continuous Steel Rails (left & right rails spaced by cfg.trackGauge)
    const railsGroup = new THREE.Group();
    railsGroup.name = 'Rails';
    for (const side of [-1, 1]) {
      const rOff = side * (cfg.trackGauge * 0.5);
      const pts: THREE.Vector3[] = crossSections.map(
        (cs) =>
          new THREE.Vector3(
            cs.center.x + cs.center.nx * (cs.trackOffsetN + rOff),
            railTopY - 0.04,
            cs.center.z + cs.center.nz * (cs.trackOffsetN + rOff)
          )
      );
      const railCurve = new THREE.CatmullRomCurve3(pts);
      const railMesh = new THREE.Mesh(
        trackGeo(new THREE.TubeGeometry(railCurve, 120, 0.055, 6, false)),
        railSteelMat
      );
      railsGroup.add(railMesh);
    }
    railwaySystem.add(railsGroup);

    // 4C. Instanced Sleepers / Ties along rail spline
    const sleeperCount = Math.floor(cfg.canalLength / cfg.sleeperSpacing);
    const sleeperGeo = trackGeo(new THREE.BoxGeometry(cfg.trackGauge + 0.85, 0.12, 0.22));
    const sleeperInst = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
    sleeperInst.name = 'Sleepers';
    const dummy = new THREE.Object3D();
    for (let i = 0; i < sleeperCount; i++) {
      const lz = -halfLen + 0.5 + i * cfg.sleeperSpacing;
      const cs = sampleCanalCrossSection(lz, cfg);
      dummy.position.set(
        cs.center.x + cs.center.nx * cs.trackOffsetN,
        trackBedY + 0.04,
        cs.center.z + cs.center.nz * cs.trackOffsetN
      );
      dummy.rotation.set(0, cs.center.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperInst.setMatrixAt(i, dummy.matrix);
    }
    sleeperInst.instanceMatrix.needsUpdate = true;
    sleeperInst.computeBoundingSphere();
    railwaySystem.add(sleeperInst);

    // 4D. Overhead Power System (Catenary Masts, Crossarms, Ceramic Insulators & Dual Overhead Wires)
    const overheadGroup = new THREE.Group();
    overheadGroup.name = 'OverheadPower';
    const contactWireY = railTopY + 5.15;
    const messengerWireY = contactWireY + 0.72;
    const mastInterval = 18;
    const mastCount = Math.floor(cfg.canalLength / mastInterval);
    const mastMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x525b66, roughness: 0.48, metalness: 0.62 }));
    const insulatorMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xdbeafe, roughness: 0.25, metalness: 0.15 }));

    for (let m = 0; m <= mastCount; m++) {
      const lz = -halfLen + 6 + m * mastInterval;
      if (lz > halfLen - 4) break;
      const cs = sampleCanalCrossSection(lz, cfg);
      const mast = new THREE.Group();
      mast.position.set(
        cs.center.x + cs.center.nx * (cs.trackOffsetN - 1.95),
        cfg.deckY,
        cs.center.z + cs.center.nz * (cs.trackOffsetN - 1.95)
      );
      mast.rotation.y = cs.center.heading;

      // Vertical H-beam pole
      const poleH = messengerWireY - cfg.deckY + 0.55;
      const pole = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.24, poleH, 0.24)), mastMat);
      pole.position.y = poleH * 0.5;
      pole.castShadow = !isSoftwareGl;
      mast.add(pole);

      // Cantilevered horizontal crossarm spanning out over track center
      const armLen = 2.6;
      const arm = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(armLen, 0.12, 0.12)), mastMat);
      arm.position.set(armLen * 0.5, messengerWireY - cfg.deckY, 0);
      mast.add(arm);

      // Diagonal tension brace
      const brace = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(2.2, 0.08, 0.08)), mastMat);
      brace.position.set(1.05, contactWireY - cfg.deckY + 0.28, 0);
      brace.rotation.z = 0.34;
      mast.add(brace);

      // Ceramic insulator & dropper clamp directly over rail center
      const ins = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.28, 8)), insulatorMat);
      ins.position.set(1.95, messengerWireY - cfg.deckY - 0.18, 0);
      mast.add(ins);

      const dropper = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.025, 0.025, 0.56, 6)), mastMat);
      dropper.position.set(1.95, contactWireY - cfg.deckY + 0.28, 0);
      mast.add(dropper);

      overheadGroup.add(mast);
    }

    // Continuous contact wire + messenger catenary wire following rail spline
    const wireMat = trackMat(new THREE.MeshBasicMaterial({ color: 0x1e242b }));
    for (const wy of [contactWireY, messengerWireY]) {
      const wPts = crossSections.map(
        (cs) =>
          new THREE.Vector3(
            cs.center.x + cs.center.nx * cs.trackOffsetN,
            wy,
            cs.center.z + cs.center.nz * cs.trackOffsetN
          )
      );
      const wCurve = new THREE.CatmullRomCurve3(wPts);
      overheadGroup.add(new THREE.Mesh(trackGeo(new THREE.TubeGeometry(wCurve, 96, 0.024, 5, false)), wireMat));
    }
    railwaySystem.add(overheadGroup);

    // 4E. Animated Japanese 2-Car Commuter Train
    trainGroup = buildJapaneseCanalTrain(cfg.trackGauge, trackGeo, trackMat, isSoftwareGl);
    railwaySystem.add(trainGroup);

    // =========================================================================
    // 5. STATION DISTRICT: Platforms, Shelters, Buildings, StreetFurniture
    // =========================================================================
    const platformsGroup = new THREE.Group();
    platformsGroup.name = 'Platforms';
    const sheltersGroup = new THREE.Group();
    sheltersGroup.name = 'Shelters';
    {
      // Horikawa Station Platform along localZ [-10..+34] on East side of track
      const platLen = 44;
      const platCenterZ = 12;
      const csP = sampleCanalCrossSection(platCenterZ, cfg);
      const platGroup = new THREE.Group();
      const platMidN = (csP.platformInnerN + csP.platformOuterN) * 0.5;
      platGroup.position.set(
        csP.center.x + csP.center.nx * platMidN,
        cfg.deckY,
        csP.center.z + csP.center.nz * platMidN
      );
      platGroup.rotation.y = csP.center.heading;

      const platConcreteMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xb7b2a8, roughness: 0.84, metalness: 0.04 }));
      const tactileYellowMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.62, metalness: 0.04 }));

      // Main platform body
      const platSlab = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(cfg.platformWidth, cfg.platformHeight, platLen)),
        platConcreteMat
      );
      platSlab.position.y = cfg.platformHeight * 0.5;
      platSlab.receiveShadow = !isSoftwareGl;
      platGroup.add(platSlab);

      // Platform cantilevered safety coping edge
      const edgeLip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.42, 0.14, platLen)),
        copingMat
      );
      edgeLip.position.set(-cfg.platformWidth * 0.5 + 0.16, cfg.platformHeight + 0.02, 0);
      platGroup.add(edgeLip);

      // Yellow Japanese tactile paving warning strip (tenji blocks)
      const yellowStrip = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.32, 0.03, platLen - 1.2)),
        tactileYellowMat
      );
      yellowStrip.position.set(-cfg.platformWidth * 0.5 + 0.62, cfg.platformHeight + 0.03, 0);
      platGroup.add(yellowStrip);

      // Back station safety wall / picket fence
      const backWall = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(0.22, 1.18, platLen)),
        steelDarkMat
      );
      backWall.position.set(cfg.platformWidth * 0.5 - 0.12, cfg.platformHeight + 0.58, 0);
      platGroup.add(backWall);

      // Wooden waiting benches on platform
      const benchWoodMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x8a5a36, roughness: 0.74 }));
      for (const bz of [-8, 0, 8, 15]) {
        const seat = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.62, 0.1, 2.2)), benchWoodMat);
        seat.position.set(0.6, cfg.platformHeight + 0.48, bz);
        platGroup.add(seat);
        const back = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.1, 0.48, 2.2)), benchWoodMat);
        back.position.set(0.88, cfg.platformHeight + 0.74, bz);
        platGroup.add(back);
      }

      // Bilingual Horikawa Station Signboard
      const signMat = trackMat(new THREE.MeshStandardMaterial({ map: stationSignTex, roughness: 0.45 }));
      const signBoard = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.12, 0.88, 2.85)), signMat);
      signBoard.position.set(-0.2, cfg.platformHeight + 2.35, 2.0);
      platGroup.add(signBoard);
      for (const sz of [-1.0, 1.0]) {
        const sPost = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.05, 0.05, 2.4, 8)), steelDarkMat);
        sPost.position.set(-0.2, cfg.platformHeight + 1.2, 2.0 + sz);
        platGroup.add(sPost);
      }

      platformsGroup.add(platGroup);

      // Station Waiting Shelter (pitched roof, steel H-posts, diagonal support brackets & warm lamps)
      const shelter = new THREE.Group();
      shelter.position.copy(platGroup.position);
      shelter.rotation.copy(platGroup.rotation);
      const canopyLen = 28;
      const canopyH = 3.15;
      const canopyRoof = new THREE.Mesh(
        trackGeo(new THREE.BoxGeometry(cfg.platformWidth + 0.4, 0.18, canopyLen)),
        trackMat(new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.56, metalness: 0.35 }))
      );
      canopyRoof.position.set(0.15, cfg.platformHeight + canopyH, 1.5);
      canopyRoof.rotation.z = -0.09;
      canopyRoof.castShadow = !isSoftwareGl;
      shelter.add(canopyRoof);

      for (let p = 0; p < 5; p++) {
        const pz = -10.5 + p * 6.0;
        const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, canopyH, 0.18)), steelDarkMat);
        post.position.set(0.45, cfg.platformHeight + canopyH * 0.5, pz);
        shelter.add(post);

        // Visible diagonal structural support brackets
        const bracket = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(1.5, 0.1, 0.1)), steelDarkMat);
        bracket.position.set(-0.25, cfg.platformHeight + canopyH - 0.38, pz);
        bracket.rotation.z = 0.42;
        shelter.add(bracket);

        // Warm station under-canopy tube light
        const tube = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 0.08, 1.6)), warmLampGlowMat);
        tube.position.set(-0.25, cfg.platformHeight + canopyH - 0.12, pz);
        shelter.add(tube);
      }
      sheltersGroup.add(shelter);
    }
    stationDistrict.add(platformsGroup, sheltersGroup);

    // 5C. Traditional Japanese Machiya Townhouses & Station Shopfronts framing both flanks
    const buildingsGroup = new THREE.Group();
    buildingsGroup.name = 'Buildings';
    const bRand = mulberry32(5521);
    const plasterPalette = [0xeee6d8, 0xe5dac6, 0xdcd2c2, 0xf2ece1];
    const roofPalette = [0x333a44, 0x2b323b, 0x3d3531, 0x2a3d42];
    const norenPalette = [0x1e3a5f, 0x7c2d12, 0x164e63, 0x831843, 0x14532d];

    // West Bank Machiya Streetscape (facing +X toward the canal!)
    for (let i = 0; i < 10; i++) {
      const lz = -66 + i * 14.2 + (bRand() - 0.5) * 1.4;
      if (Math.abs(lz - cfg.crossingLocalZ) < 6.5) continue; // Keep bridge landing open!
      const cs = sampleCanalCrossSection(lz, cfg);
      const w = 7.4 + bRand() * 2.8;
      const d = 6.2 + bRand() * 2.0;
      const floors = bRand() > 0.32 ? 2 : 1;
      const house = buildJapaneseMachiyaHouse(
        w,
        d,
        floors,
        plasterPalette[i % plasterPalette.length],
        roofPalette[i % roofPalette.length],
        norenPalette[i % norenPalette.length],
        600 + i * 17,
        trackGeo,
        trackMat,
        isSoftwareGl
      );
      const offsetN = -(cs.outerTopHalfW + 8.6 + d * 0.5);
      house.position.set(
        cs.center.x + cs.center.nx * offsetN,
        cfg.deckY,
        cs.center.z + cs.center.nz * offsetN
      );
      house.rotation.y = cs.center.heading + Math.PI * 0.5; // Front shopfront faces East (+X) toward canal!
      buildingsGroup.add(house);
    }

    // East Station District Shopfronts (behind platform, facing West toward station)
    for (let i = 0; i < 6; i++) {
      const lz = -56 + i * 21.5;
      const cs = sampleCanalCrossSection(lz, cfg);
      const w = 8.4 + bRand() * 2.6;
      const d = 6.8 + bRand() * 1.6;
      const house = buildJapaneseMachiyaHouse(
        w,
        d,
        2,
        plasterPalette[(i + 2) % plasterPalette.length],
        roofPalette[(i + 1) % roofPalette.length],
        norenPalette[(i + 3) % norenPalette.length],
        900 + i * 29,
        trackGeo,
        trackMat,
        isSoftwareGl
      );
      const offsetN = cs.platformOuterN + 5.8 + d * 0.5;
      house.position.set(
        cs.center.x + cs.center.nx * offsetN,
        cfg.deckY,
        cs.center.z + cs.center.nz * offsetN
      );
      house.rotation.y = cs.center.heading - Math.PI * 0.5; // Faces West (-X) toward station & canal
      buildingsGroup.add(house);
    }
    stationDistrict.add(buildingsGroup);

    // 5D. Street Furniture: Continuous Safety Fence Posts along East & West Canal Edges + Retro Globe Lamps
    const furnitureGroup = new THREE.Group();
    furnitureGroup.name = 'StreetFurniture';
    const fencePositions: Array<{ x: number; y: number; z: number; heading: number }> = [];
    for (let lz = -halfLen + 4; lz <= halfLen - 12; lz += 3.2) {
      if (Math.abs(lz - cfg.crossingLocalZ) < cfg.crossingDeckWidth * 0.5 + 1.2) continue;
      const cs = sampleCanalCrossSection(lz, cfg);
      for (const side of [-1, 1] as const) {
        const off = side * (cs.innerTopHalfW + cfg.copingWidth * 0.5);
        fencePositions.push({
          x: cs.center.x + cs.center.nx * off,
          y: cs.copingTopY,
          z: cs.center.z + cs.center.nz * off,
          heading: cs.center.heading,
        });
      }
    }
    const fencePostGeo = trackGeo(new THREE.BoxGeometry(0.08, 0.96, 0.08));
    const fencePostInst = new THREE.InstancedMesh(fencePostGeo, steelDarkMat, fencePositions.length);
    const fenceRailGeo = trackGeo(new THREE.BoxGeometry(0.05, 0.06, 3.22));
    const fenceRailInst = new THREE.InstancedMesh(fenceRailGeo, steelDarkMat, fencePositions.length);
    for (let i = 0; i < fencePositions.length; i++) {
      const fp = fencePositions[i];
      dummy.position.set(fp.x, fp.y + 0.48, fp.z);
      dummy.rotation.set(0, fp.heading, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      fencePostInst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(fp.x, fp.y + 0.88, fp.z);
      dummy.updateMatrix();
      fenceRailInst.setMatrixAt(i, dummy.matrix);
    }
    fencePostInst.instanceMatrix.needsUpdate = true;
    fenceRailInst.instanceMatrix.needsUpdate = true;
    fencePostInst.computeBoundingSphere();
    fenceRailInst.computeBoundingSphere();
    furnitureGroup.add(fencePostInst, fenceRailInst);

    // Retro Japanese Promenade Streetlamps along West Bank
    for (let lz = -halfLen + 10; lz <= halfLen - 16; lz += 16) {
      if (Math.abs(lz - cfg.crossingLocalZ) < 5) continue;
      const cs = sampleCanalCrossSection(lz, cfg);
      const off = -(cs.outerTopHalfW + 1.4);
      const lamp = new THREE.Group();
      lamp.position.set(cs.center.x + cs.center.nx * off, cfg.deckY, cs.center.z + cs.center.nz * off);
      const pole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.06, 0.1, 3.6, 8)), steelDarkMat);
      pole.position.y = 1.8;
      lamp.add(pole);
      const globe = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.24, 10, 10)), warmLampGlowMat);
      globe.position.y = 3.74;
      lamp.add(globe);
      furnitureGroup.add(lamp);
    }

    // Trackside railway signal post & relay cabinet
    const csSig = sampleCanalCrossSection(-24, cfg);
    const sigOff = csSig.trackOffsetN - 1.7;
    const signalPost = new THREE.Group();
    signalPost.position.set(csSig.center.x + csSig.center.nx * sigOff, cfg.deckY, csSig.center.z + csSig.center.nz * sigOff);
    const sigPole = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.07, 0.08, 3.4, 8)), steelDarkMat);
    sigPole.position.y = 1.7;
    signalPost.add(sigPole);
    const sigBox = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.92, 0.28)), steelDarkMat);
    sigBox.position.y = 3.35;
    signalPost.add(sigBox);
    const greenAspect = new THREE.Mesh(
      trackGeo(new THREE.SphereGeometry(0.11, 8, 8)),
      trackMat(new THREE.MeshBasicMaterial({ color: 0x22c55e }))
    );
    greenAspect.position.set(0, 3.55, -0.14);
    signalPost.add(greenAspect);
    const relayCabinet = new THREE.Mesh(
      trackGeo(new THREE.BoxGeometry(0.85, 1.35, 0.65)),
      trackMat(new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.58, metalness: 0.22 }))
    );
    relayCabinet.position.set(-0.9, 0.68, 0.4);
    signalPost.add(relayCabinet);
    furnitureGroup.add(signalPost);
    stationDistrict.add(furnitureGroup);

    // =========================================================================
    // 6. NATURE: Deterministic Multi-Part Branching Cherry Blossom Trees & Planters
    // =========================================================================
    const cherryGroup = new THREE.Group();
    cherryGroup.name = 'CherryTrees';
    const shrubsGroup = new THREE.Group();
    shrubsGroup.name = 'ShrubsAndFlowers';

    const barkMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x4b362b, roughness: 0.9, metalness: 0.02 }));
    const blossomMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffffff,
        roughness: 0.78,
        metalness: 0.0,
      })
    );
    const shrubMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x3b6e44, roughness: 0.88 }));

    const tRand = mulberry32(8842);
    const blossomClusters: Array<{ x: number; y: number; z: number; sx: number; sy: number; sz: number; color: THREE.Color }> = [];
    const blossomTones = [
      new THREE.Color(0xf9b7ce),
      new THREE.Color(0xf59ab9),
      new THREE.Color(0xfde1eb),
      new THREE.Color(0xf085ab),
    ];

    const addCherryTree = (wx: number, wy: number, wz: number, leanDirX: number, leanDirZ: number) => {
      const tree = new THREE.Group();
      tree.position.set(wx, wy, wz);
      const scale = 0.84 + tRand() * 0.42;
      const trunkH = 3.0 * scale;

      // Grounded planter ring / root flare
      const flare = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.28 * scale, 0.46 * scale, 0.45, 7)), barkMat);
      flare.position.y = 0.22;
      tree.add(flare);

      // Gently leaning main trunk
      const trunk = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.18 * scale, 0.3 * scale, trunkH, 7)), barkMat);
      trunk.position.set(leanDirX * 0.35, trunkH * 0.5, leanDirZ * 0.35);
      trunk.rotation.z = -leanDirX * 0.16;
      trunk.rotation.x = leanDirZ * 0.16;
      trunk.castShadow = !isSoftwareGl;
      tree.add(trunk);

      const crownBaseX = wx + leanDirX * 0.65;
      const crownBaseY = wy + trunkH - 0.15;
      const crownBaseZ = wz + leanDirZ * 0.65;

      // 4 angled primary boughs + clustered multi-tone pink foliage puffs
      const boughCount = 4;
      for (let b = 0; b < boughCount; b++) {
        const a = (b / boughCount) * Math.PI * 2 + tRand() * 0.55;
        const bLen = (1.6 + tRand() * 0.9) * scale;
        const bx = Math.cos(a) * bLen * 0.72 + leanDirX * 0.45;
        const bz = Math.sin(a) * bLen * 0.72 + leanDirZ * 0.45;
        const by = 0.65 + tRand() * 0.65;

        const bough = new THREE.Mesh(
          trackGeo(new THREE.CylinderGeometry(0.07 * scale, 0.13 * scale, bLen, 6)),
          barkMat
        );
        bough.position.set(leanDirX * 0.55 + bx * 0.5, trunkH - 0.15 + by * 0.5, leanDirZ * 0.55 + bz * 0.5);
        bough.lookAt(wx + leanDirX * 0.55 + bx, wy + trunkH + by, wz + leanDirZ * 0.55 + bz);
        bough.rotateX(Math.PI * 0.5);
        tree.add(bough);

        // 5 varied lighter blossom puffs per branch for airy layered Japanese sakura silhouette
        for (let p = 0; p < 5; p++) {
          const puffR = (0.56 + tRand() * 0.42) * scale;
          blossomClusters.push({
            x: crownBaseX + bx + (tRand() - 0.5) * 1.75,
            y: crownBaseY + by + 0.25 + (tRand() - 0.35) * 0.85,
            z: crownBaseZ + bz + (tRand() - 0.5) * 1.75,
            sx: puffR * (1.12 + tRand() * 0.25),
            sy: puffR * (0.56 + tRand() * 0.18),
            sz: puffR * (1.12 + tRand() * 0.25),
            color: blossomTones[Math.floor(tRand() * blossomTones.length)],
          });
        }
      }

      // Crown apex blossom cluster (delicate flattened sakura umbrella)
      blossomClusters.push({
        x: crownBaseX + leanDirX * 0.25,
        y: crownBaseY + 1.25 * scale,
        z: crownBaseZ + leanDirZ * 0.25,
        sx: 1.15 * scale,
        sy: 0.65 * scale,
        sz: 1.15 * scale,
        color: blossomTones[0],
      });

      cherryGroup.add(tree);
    };

    // Place 19 cherry blossom trees along the expanded West promenade leaning gracefully toward the canal
    const treeSpanStart = -halfLen + 12;
    const treeSpanEnd = halfLen - 14;
    const treeCount = 19;
    for (let i = 0; i < treeCount; i++) {
      const lz = treeSpanStart + (i / (treeCount - 1)) * (treeSpanEnd - treeSpanStart) + (tRand() - 0.5) * 1.4;
      if (Math.abs(lz - cfg.crossingLocalZ) < 5.5 || Math.abs(lz - 44) < 5.5) continue;
      const cs = sampleCanalCrossSection(lz, cfg);
      const off = -(cs.outerTopHalfW + 2.4 + tRand() * 1.4);
      addCherryTree(
        cs.center.x + cs.center.nx * off,
        cfg.deckY,
        cs.center.z + cs.center.nz * off,
        cs.center.nx * 0.75,
        cs.center.nz * 0.75
      );

      // Stone planter & manicured shrub beside tree
      const shrub = new THREE.Mesh(
        trackGeo(new THREE.DodecahedronGeometry(0.62 + tRand() * 0.25, 0)),
        shrubMat
      );
      shrub.scale.set(1.2, 0.72, 1.2);
      shrub.position.set(
        cs.center.x + cs.center.nx * (off - 0.9),
        cfg.deckY + 0.35,
        cs.center.z + cs.center.nz * (off - 0.9) + 1.8
      );
      shrubsGroup.add(shrub);
    }

    // Place 7 accent cherry blossom trees along outer East railway flank outside station zone
    for (const lz of [-84, -62, -42, 42, 60, 76, 90]) {
      if (Math.abs(lz) > halfLen - 8) continue;
      const cs = sampleCanalCrossSection(lz, cfg);
      const off = cs.trackOffsetN + 4.4;
      addCherryTree(
        cs.center.x + cs.center.nx * off,
        cfg.deckY,
        cs.center.z + cs.center.nz * off,
        -cs.center.nx * 0.45,
        -cs.center.nz * 0.45
      );
    }

    // Instanced blossom canopy clusters for ultra-low draw calls & rich varied pink tones
    const puffGeo = trackGeo(new THREE.IcosahedronGeometry(1.0, 1));
    const puffInst = new THREE.InstancedMesh(puffGeo, blossomMat, blossomClusters.length);
    for (let i = 0; i < blossomClusters.length; i++) {
      const c = blossomClusters[i];
      dummy.position.set(c.x, c.y, c.z);
      dummy.rotation.set(i * 0.3, i * 0.7, 0);
      dummy.scale.set(c.sx, c.sy, c.sz);
      dummy.updateMatrix();
      puffInst.setMatrixAt(i, dummy.matrix);
      puffInst.setColorAt(i, c.color);
    }
    puffInst.instanceMatrix.needsUpdate = true;
    if (puffInst.instanceColor) puffInst.instanceColor.needsUpdate = true;
    puffInst.computeBoundingSphere();
    cherryGroup.add(puffInst);

    natureGroup.add(cherryGroup, shrubsGroup);

    // =========================================================================
    // 6. EXPANDED SAKURA HORIKAWA CANAL ATTRACTIONS:
    //    - Second Arched Vermilion Timber Pedestrian Bridge (localZ = +44)
    //    - Iconic Glowing Red Torii Water Gate (localZ = +68)
    //    - Warm Paper Lantern Festoons Draped Over the Canal
    //    - 2 Riverside Matcha Teahouses with Glowing Shoji Screens
    //    - 3 Animated Wooden Sightseeing Canal Boats
    //    - 26 Lively Seated & Strolling People Along Embankments, Steps & Bridges
    // =========================================================================
    const vermilionMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0xc82829, roughness: 0.48, metalness: 0.08 })
    );
    const cedarMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x6b4226, roughness: 0.78, metalness: 0.04 })
    );
    const darkRoofMat = trackMat(
      new THREE.MeshStandardMaterial({ color: 0x1f2733, roughness: 0.65, metalness: 0.2 })
    );
    const shojiGlowMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xfff4d6,
        emissive: 0xffba5c,
        emissiveIntensity: 0.95,
        roughness: 0.35,
      })
    );
    const paperLanternMat = trackMat(
      new THREE.MeshStandardMaterial({
        color: 0xffead0,
        emissive: 0xff8c42,
        emissiveIntensity: 1.5,
        roughness: 0.3,
      })
    );

    // A. Second Arched Vermilion Timber Footbridge (localZ = +44)
    if (cfg.archPortalLocalZ > 54) {
      const csB2 = sampleCanalCrossSection(44, cfg);
      const footG = new THREE.Group();
      footG.position.set(csB2.center.x, cfg.deckY, csB2.center.z);
      footG.rotation.y = csB2.center.heading;
      const spanW2 = (csB2.outerTopHalfW + 2.2) * 2;
      const deckW2 = 4.2;
      const plankSegs = 12;
      for (let k = 0; k < plankSegs; k++) {
        const u = (k + 0.5) / plankSegs;
        const px = -spanW2 * 0.5 + u * spanW2;
        const archH = Math.sin(u * Math.PI) * 1.15;
        const plank = new THREE.Mesh(
          trackGeo(new THREE.BoxGeometry(spanW2 / plankSegs + 0.08, 0.28, deckW2)),
          cedarMat
        );
        plank.position.set(px, archH + 0.08, 0);
        footG.add(plank);
        for (const zSide of [-1, 1]) {
          const post = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 1.05, 0.14)), vermilionMat);
          post.position.set(px, archH + 0.65, zSide * (deckW2 * 0.46));
          footG.add(post);
          if (k === 0 || k === plankSegs - 1 || k === Math.floor(plankSegs / 2)) {
            const cap = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.18, 8, 8)), paperLanternMat);
            cap.position.set(px, archH + 1.32, zSide * (deckW2 * 0.46));
            footG.add(cap);
          }
        }
      }
      canalSystem.add(footG);
    }

    // B. Iconic Red Torii Water Gate rising from the Canal (localZ = +68)
    if (cfg.archPortalLocalZ > 74) {
      const csT = sampleCanalCrossSection(68, cfg);
      const toriiG = new THREE.Group();
      toriiG.position.set(csT.center.x, csT.bedY, csT.center.z);
      toriiG.rotation.y = csT.center.heading;
      const gateHalf = csT.innerWaterHalfW * 0.72;
      const pillarH = cfg.wallHeight + 5.2;
      for (const side of [-1, 1]) {
        const pil = new THREE.Mesh(trackGeo(new THREE.CylinderGeometry(0.32, 0.38, pillarH, 12)), vermilionMat);
        pil.position.set(side * gateHalf, pillarH * 0.5, 0);
        toriiG.add(pil);
      }
      const kasagi = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateHalf * 2.75, 0.56, 0.72)), vermilionMat);
      kasagi.position.set(0, pillarH + 0.12, 0);
      toriiG.add(kasagi);
      const kasagiCap = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateHalf * 2.86, 0.22, 0.84)), darkRoofMat);
      kasagiCap.position.set(0, pillarH + 0.48, 0);
      toriiG.add(kasagiCap);
      const nuki = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(gateHalf * 2.38, 0.36, 0.42)), vermilionMat);
      nuki.position.set(0, pillarH - 1.25, 0);
      toriiG.add(nuki);
      const plaque = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.92, 1.15, 0.22)), darkRoofMat);
      plaque.position.set(0, pillarH - 0.56, 0);
      toriiG.add(plaque);
      canalSystem.add(toriiG);
    }

    // C. Glowing Overhead Paper Lantern Festoons Draped Across the Canal
    const festoonZs = [-68, -42, 8, 28, 56];
    const lanternBulbGeo = trackGeo(new THREE.CylinderGeometry(0.18, 0.18, 0.36, 10));
    for (const fz of festoonZs) {
      if (Math.abs(fz) > halfLen - 12) continue;
      const csF = sampleCanalCrossSection(fz, cfg);
      const spanHalf = csF.outerTopHalfW + 1.8;
      for (let li = 0; li <= 6; li++) {
        const u = li / 6;
        const lat = -spanHalf + u * (spanHalf * 2);
        const sag = Math.sin(u * Math.PI) * 1.1;
        const lx = csF.center.x + csF.center.nx * lat;
        const lz = csF.center.z + csF.center.nz * lat;
        const ly = cfg.deckY + 4.8 - sag;
        const lantern = new THREE.Mesh(lanternBulbGeo, paperLanternMat);
        lantern.position.set(lx, ly, lz);
        stationDistrict.add(lantern);
      }
    }

    // D. 2 Cozy Riverside Matcha Teahouses with Glowing Shoji Windows & Waterfront Decks (West Bank)
    for (const tz of [-52, 22]) {
      const csH = sampleCanalCrossSection(tz, cfg);
      const off = -(csH.outerTopHalfW + 7.2);
      const teaG = new THREE.Group();
      teaG.position.set(
        csH.center.x + csH.center.nx * off,
        cfg.deckY,
        csH.center.z + csH.center.nz * off
      );
      teaG.rotation.y = csH.center.heading;

      const deck = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(7.2, 0.32, 9.6)), cedarMat);
      deck.position.set(1.2, 0.16, 0);
      teaG.add(deck);
      const body = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(5.6, 3.3, 8.2)), cedarMat);
      body.position.set(-0.2, 1.9, 0);
      teaG.add(body);
      const shoji = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.18, 2.2, 6.4)), shojiGlowMat);
      shoji.position.set(2.62, 1.8, 0);
      teaG.add(shoji);
      const roof = new THREE.Mesh(trackGeo(new THREE.ConeGeometry(6.2, 2.2, 4)), darkRoofMat);
      roof.rotation.y = Math.PI * 0.25;
      roof.position.set(0.1, 4.6, 0);
      teaG.add(roof);
      // Warm noren curtain & hanging lantern
      const noren = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.14, 0.85, 2.4)), vermilionMat);
      noren.position.set(3.4, 2.55, 0);
      teaG.add(noren);
      const porchLantern = new THREE.Mesh(lanternBulbGeo, paperLanternMat);
      porchLantern.position.set(3.8, 2.5, -2.6);
      teaG.add(porchLantern);
      stationDistrict.add(teaG);
    }

    // E. 3 Animated Wooden Sightseeing Canal Boats Gliding Gently Along the Water
    const boatHullGeo = trackGeo(new THREE.BoxGeometry(1.55, 0.48, 4.8));
    const boatCanopyGeo = trackGeo(new THREE.BoxGeometry(1.48, 0.14, 2.6));
    const boatPoleGeo = trackGeo(new THREE.CylinderGeometry(0.04, 0.04, 1.35, 6));
    const boatSeeds = [
      { localZ: -52, dir: 1 as const, speed: 2.3, lateralFrac: -0.26, phase: 0.2 },
      { localZ: 6, dir: -1 as const, speed: 1.95, lateralFrac: 0.26, phase: 2.1 },
      { localZ: 54, dir: 1 as const, speed: 2.15, lateralFrac: -0.18, phase: 4.3 },
    ];
    for (const bs of boatSeeds) {
      const bG = new THREE.Group();
      const hull = new THREE.Mesh(boatHullGeo, cedarMat);
      hull.position.y = 0.22;
      bG.add(hull);
      for (const sx of [-0.66, 0.66]) {
        for (const sz of [-1.05, 1.05]) {
          const pole = new THREE.Mesh(boatPoleGeo, cedarMat);
          pole.position.set(sx, 1.05, sz);
          bG.add(pole);
        }
      }
      const canopy = new THREE.Mesh(boatCanopyGeo, darkRoofMat);
      canopy.position.set(0, 1.76, 0);
      bG.add(canopy);
      const bowLantern = new THREE.Mesh(lanternBulbGeo, paperLanternMat);
      bowLantern.position.set(0, 1.32, 2.15);
      bG.add(bowLantern);
      // 2 seated sightseeing passengers inside the canal boat!
      const pShirtA = trackMat(new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.65 }));
      const pShirtB = trackMat(new THREE.MeshStandardMaterial({ color: 0x2563eb, roughness: 0.65 }));
      const pSkin = trackMat(new THREE.MeshStandardMaterial({ color: 0xf1c27d, roughness: 0.68 }));
      for (const [idxP, pz] of [[-0.55], [0.55]].entries()) {
        const torso = new THREE.Mesh(trackGeo(new THREE.BoxGeometry(0.38, 0.48, 0.24)), idxP === 0 ? pShirtA : pShirtB);
        torso.position.set(idxP === 0 ? -0.25 : 0.25, 0.72, pz[0]);
        bG.add(torso);
        const head = new THREE.Mesh(trackGeo(new THREE.SphereGeometry(0.15, 8, 8)), pSkin);
        head.position.set(idxP === 0 ? -0.25 : 0.25, 1.12, pz[0]);
        bG.add(head);
      }
      canalSystem.add(bG);
      canalBoats.push({
        group: bG,
        localZ: bs.localZ,
        dir: bs.dir,
        speed: bs.speed,
        lateralFrac: bs.lateralFrac,
        phase: bs.phase,
      });
    }

    // F. 26 Lively Seated & Strolling People Along the Sakura Canal, Benches, Teahouses & Station!
    const peopleShirtColors = [
      0xe11d48, 0x2563eb, 0xf59e0b, 0x10b981, 0x8b5cf6, 0xec4899, 0x0ea5e9, 0xd97706, 0x14b8a6, 0x6366f1,
    ];
    const pSkinMat = trackMat(new THREE.MeshStandardMaterial({ color: 0xf0c4a0, roughness: 0.66 }));
    const pHairMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1b1922, roughness: 0.72 }));
    const pPantsMat = trackMat(new THREE.MeshStandardMaterial({ color: 0x1f2937, roughness: 0.82 }));
    const pTorsoGeo = trackGeo(new THREE.BoxGeometry(0.42, 0.56, 0.24));
    const pHeadGeo = trackGeo(new THREE.SphereGeometry(0.16, 10, 8));
    const pLegGeo = trackGeo(new THREE.CylinderGeometry(0.072, 0.064, 0.62, 8));
    const pThighGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.068, 0.42, 8));
    const pShinGeo = trackGeo(new THREE.CylinderGeometry(0.064, 0.056, 0.44, 8));
    const benchSeatGeo = trackGeo(new THREE.BoxGeometry(1.9, 0.12, 0.56));
    const benchLegGeo = trackGeo(new THREE.BoxGeometry(0.14, 0.46, 0.46));

    const canalPersonSpecs: Array<{
      localZ: number;
      bankSide: -1 | 1;
      extraOff: number;
      seated: boolean;
      walkRange: number;
      speed: number;
    }> = [
      // 14 Seated Visitors on waterfront benches, teahouse decks & station benches!
      { localZ: -64, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: -54, bankSide: -1, extraOff: 4.5, seated: true, walkRange: 0, speed: 0 },
      { localZ: -48, bankSide: -1, extraOff: 4.5, seated: true, walkRange: 0, speed: 0 },
      { localZ: -32, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: -6, bankSide: -1, extraOff: 2.3, seated: true, walkRange: 0, speed: 0 },
      { localZ: 8, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: 18, bankSide: -1, extraOff: 4.4, seated: true, walkRange: 0, speed: 0 },
      { localZ: 24, bankSide: -1, extraOff: 4.4, seated: true, walkRange: 0, speed: 0 },
      { localZ: 34, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: 58, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: 74, bankSide: -1, extraOff: 2.2, seated: true, walkRange: 0, speed: 0 },
      { localZ: 4, bankSide: 1, extraOff: 8.6, seated: true, walkRange: 0, speed: 0 },
      { localZ: 14, bankSide: 1, extraOff: 8.6, seated: true, walkRange: 0, speed: 0 },
      { localZ: 20, bankSide: 1, extraOff: 8.6, seated: true, walkRange: 0, speed: 0 },
      // 12 Strolling Visitors enjoying the cherry blossom promenade & bridges!
      { localZ: -74, bankSide: -1, extraOff: 3.1, seated: false, walkRange: 10, speed: 0.42 },
      { localZ: -44, bankSide: -1, extraOff: 2.8, seated: false, walkRange: 12, speed: 0.36 },
      { localZ: -26, bankSide: -1, extraOff: 3.4, seated: false, walkRange: 8, speed: 0.44 },
      { localZ: -4, bankSide: -1, extraOff: 3.0, seated: false, walkRange: 11, speed: 0.38 },
      { localZ: 14, bankSide: -1, extraOff: 2.7, seated: false, walkRange: 9, speed: 0.41 },
      { localZ: 32, bankSide: -1, extraOff: 3.2, seated: false, walkRange: 10, speed: 0.35 },
      { localZ: 54, bankSide: -1, extraOff: 2.8, seated: false, walkRange: 12, speed: 0.4 },
      { localZ: 78, bankSide: -1, extraOff: 3.0, seated: false, walkRange: 9, speed: 0.37 },
      { localZ: -38, bankSide: 1, extraOff: 1.6, seated: false, walkRange: 11, speed: 0.39 },
      { localZ: -4, bankSide: 1, extraOff: 1.8, seated: false, walkRange: 10, speed: 0.34 },
      { localZ: 28, bankSide: 1, extraOff: 1.7, seated: false, walkRange: 10, speed: 0.41 },
      { localZ: 62, bankSide: 1, extraOff: 1.8, seated: false, walkRange: 11, speed: 0.36 },
    ];

    canalPersonSpecs.forEach((ps, idx) => {
      if (Math.abs(ps.localZ) > halfLen - 10) return;
      const csP = sampleCanalCrossSection(ps.localZ, cfg);
      const lateralOff = ps.bankSide * (csP.outerTopHalfW + ps.extraOff);
      const px = csP.center.x + csP.center.nx * lateralOff;
      const pz = csP.center.z + csP.center.nz * lateralOff;
      const onPlatform = ps.bankSide === 1 && ps.extraOff > 7;
      const baseY = onPlatform ? cfg.deckY + cfg.platformHeight : cfg.deckY + 0.04;

      // Add wooden waterfront bench underneath seated people!
      if (ps.seated) {
        const bG = new THREE.Group();
        bG.position.set(px, baseY, pz);
        bG.rotation.y = csP.center.heading + (ps.bankSide === -1 ? Math.PI * 0.5 : -Math.PI * 0.5);
        const seat = new THREE.Mesh(benchSeatGeo, cedarMat);
        seat.position.y = 0.46;
        bG.add(seat);
        for (const lx of [-0.72, 0.72]) {
          const leg = new THREE.Mesh(benchLegGeo, steelDarkMat);
          leg.position.set(lx, 0.23, 0);
          bG.add(leg);
        }
        stationDistrict.add(bG);
      }

      const personRoot = new THREE.Group();
      personRoot.position.set(px, baseY, pz);
      personRoot.rotation.y =
        csP.center.heading + (ps.bankSide === -1 ? Math.PI * 0.5 : -Math.PI * 0.5);

      const sMat = trackMat(
        new THREE.MeshStandardMaterial({
          color: peopleShirtColors[idx % peopleShirtColors.length],
          roughness: 0.68,
        })
      );
      const torso = new THREE.Mesh(pTorsoGeo, sMat);
      const head = new THREE.Mesh(pHeadGeo, pSkinMat);
      const hair = new THREE.Mesh(pHeadGeo, pHairMat);
      hair.scale.set(1.06, 0.68, 1.06);
      hair.position.set(0, 0.06, -0.02);
      head.add(hair);

      let leftLeg: THREE.Mesh | undefined;
      let rightLeg: THREE.Mesh | undefined;

      if (ps.seated) {
        torso.position.set(0, 0.78, -0.04);
        head.position.set(0, 1.22, -0.02);
        for (const sx of [-0.11, 0.11]) {
          const thigh = new THREE.Mesh(pThighGeo, pPantsMat);
          thigh.rotation.x = Math.PI * 0.5;
          thigh.position.set(sx, 0.51, 0.18);
          personRoot.add(thigh);
          const shin = new THREE.Mesh(pShinGeo, pPantsMat);
          shin.position.set(sx, 0.26, 0.36);
          personRoot.add(shin);
        }
      } else {
        torso.position.set(0, 1.02, 0);
        head.position.set(0, 1.46, 0);
        leftLeg = new THREE.Mesh(pLegGeo, pPantsMat);
        leftLeg.position.set(-0.11, 0.35, 0);
        rightLeg = new THREE.Mesh(pLegGeo, pPantsMat);
        rightLeg.position.set(0.11, 0.35, 0);
        personRoot.add(leftLeg, rightLeg);
      }

      personRoot.add(torso, head);
      stationDistrict.add(personRoot);
      canalPeople.push({
        root: personRoot,
        leftLeg,
        rightLeg,
        head,
        seated: ps.seated,
        baseLocalZ: ps.localZ,
        lateralOff,
        walkRange: ps.walkRange,
        speed: ps.speed,
        phase: idx * 1.13,
      });
    });

    // Mount Joined & Expanded Sakura Grand Tunnel + Parallel Maglev Track + 3 Simultaneous Express Trains
    // (Indian Express, Maglev Aero, Japanese Shinkansen running alongside DL-402!)
    if (trainGroup) {
      trainGroup.visible = false;
    }
    sakuraMultiTrains = buildSakuraMultiTrainsWorld(cfg);
    rootGroup.add(sakuraMultiTrains.group);
  };

  buildAll(activeConfig);

  return {
    group: rootGroup,
    getConfig: () => activeConfig,
    rebuild: (nextPartial: Partial<CanalDistrictConfig>) => {
      const merged = validateCanalConfig({ ...activeConfig, ...nextPartial });
      buildAll(merged);
      return merged;
    },
    update: (dt, elapsed, skyColorHex, sunDir, nightFactor) => {
      const cfg = activeConfig;
      const halfLen = cfg.canalLength * 0.5;

      // 1. Update animated canal water shader uniforms (zero allocations!)
      if (waterMat) {
        waterMat.uniforms.uTime.value = elapsed;
        waterMat.uniforms.uSkyColor.value.setHex(skyColorHex);
        waterMat.uniforms.uSunDir.value.copy(sunDir).normalize();
        waterMat.uniforms.uNightFactor.value = nightFactor;
      }

      // 2. Drift floating sakura petals gently downstream (+Z)
      if (petalInst && petalSeeds.length > 0) {
        const waterY = cfg.deckY - cfg.wallHeight + cfg.waterDepth;
        for (let i = 0; i < petalSeeds.length; i++) {
          const p = petalSeeds[i];
          p.localZ += p.speed * dt;
          if (p.localZ > cfg.archPortalLocalZ + 2) {
            p.localZ = -halfLen + 2;
          }
          const cs = sampleCanalCrossSection(p.localZ, cfg);
          const lat = p.lateralFrac * (cs.waterMeshHalfW * 0.58);
          _petalDummy.position.set(
            cs.center.x + cs.center.nx * lat,
            waterY + 0.025 + Math.sin(elapsed * 2.1 + p.phase) * 0.01,
            cs.center.z + cs.center.nz * lat
          );
          _petalDummy.rotation.set(0, elapsed * 0.4 + p.phase, 0);
          _petalDummy.scale.setScalar(p.scale);
          _petalDummy.updateMatrix();
          petalInst.setMatrixAt(i, _petalDummy.matrix);
        }
        petalInst.instanceMatrix.needsUpdate = true;
      }

      // 3. Animate Joined & Expanded Sakura Grand Tunnel Multi-Style Express Trains
      //    (Indian Express + Maglev Aero + Japanese Shinkansen running 2+ simultaneously alongside DL-402!)
      let trainStatus = 'Indian Express · Maglev · Shinkansen + DL-402';
      let reportedSpeedKmh = Math.round(trainSpeedMps * 3.6);
      if (sakuraMultiTrains) {
        const multiSummary = sakuraMultiTrains.update(dt, elapsed, cfg);
        reportedSpeedKmh = multiSummary.fastestKmh;
        trainStatus = multiSummary.statusHeadline;
      } else if (trainGroup) {
        const stationStopZ = 12;
        const minZ = -halfLen + 18;
        const maxZ = halfLen - 18;

        if (trainDwellTimer > 0) {
          trainDwellTimer = Math.max(0, trainDwellTimer - dt);
          trainSpeedMps = 0;
          trainStatus = 'Boarding at Horikawa Station';
        } else {
          const distToStop = Math.abs(trainLocalZ - stationStopZ);
          const approachingStop =
            (trainDir > 0 && trainLocalZ < stationStopZ && distToStop < 16) ||
            (trainDir < 0 && trainLocalZ > stationStopZ && distToStop < 16);

          const targetSpeed = approachingStop
            ? Math.max(1.2, (distToStop / 16) * 9.5)
            : 9.8;
          trainSpeedMps += (targetSpeed - trainSpeedMps) * Math.min(1, dt * 2.5);

          const prevZ = trainLocalZ;
          trainLocalZ += trainDir * trainSpeedMps * dt;

          if (
            (trainDir > 0 && prevZ < stationStopZ && trainLocalZ >= stationStopZ) ||
            (trainDir < 0 && prevZ > stationStopZ && trainLocalZ <= stationStopZ)
          ) {
            trainLocalZ = stationStopZ;
            trainSpeedMps = 0;
            trainDwellTimer = 4.2;
            trainStatus = 'Stopped at Horikawa Station';
          }

          if (trainLocalZ >= maxZ) {
            trainLocalZ = maxZ;
            trainDir = -1;
          } else if (trainLocalZ <= minZ) {
            trainLocalZ = minZ;
            trainDir = 1;
          }
        }

        const csTrain = sampleCanalCrossSection(trainLocalZ, cfg);
        const railTopY = cfg.deckY + 0.32;
        trainGroup.position.set(
          csTrain.center.x + csTrain.center.nx * csTrain.trackOffsetN,
          railTopY,
          csTrain.center.z + csTrain.center.nz * csTrain.trackOffsetN
        );
        trainGroup.rotation.y = csTrain.center.heading + (trainDir < 0 ? Math.PI : 0);
        reportedSpeedKmh = Math.round(trainSpeedMps * 3.6);
      }

      // 4. Animate sightseeing wooden canal boats gliding gently along the water
      const boatWaterY = cfg.deckY - cfg.wallHeight + cfg.waterDepth;
      const boatMinZ = -halfLen + 10;
      const boatMaxZ = Math.min(halfLen - 12, cfg.archPortalLocalZ - 6);
      for (let i = 0; i < canalBoats.length; i++) {
        const b = canalBoats[i];
        b.localZ += b.dir * b.speed * dt;
        if (b.localZ >= boatMaxZ) {
          b.localZ = boatMaxZ;
          b.dir = -1;
        } else if (b.localZ <= boatMinZ) {
          b.localZ = boatMinZ;
          b.dir = 1;
        }
        const csB = sampleCanalCrossSection(b.localZ, cfg);
        const lat = b.lateralFrac * csB.waterMeshHalfW;
        b.group.position.set(
          csB.center.x + csB.center.nx * lat,
          boatWaterY + Math.sin(elapsed * 2.2 + b.phase) * 0.04,
          csB.center.z + csB.center.nz * lat
        );
        b.group.rotation.y = csB.center.heading + (b.dir < 0 ? Math.PI : 0);
        b.group.rotation.z = Math.sin(elapsed * 1.8 + b.phase) * 0.03;
      }

      // 5. Animate seated & strolling visitors along Sakura Horikawa Canal
      for (let i = 0; i < canalPeople.length; i++) {
        const p = canalPeople[i];
        if (p.seated) {
          p.head.rotation.y = Math.sin(elapsed * 0.75 + p.phase) * 0.34;
          p.head.rotation.x = Math.sin(elapsed * 0.5 + p.phase) * 0.08;
        } else {
          const offset = Math.sin(elapsed * p.speed + p.phase) * p.walkRange;
          const vel = Math.cos(elapsed * p.speed + p.phase);
          const lz = Math.max(-halfLen + 6, Math.min(halfLen - 6, p.baseLocalZ + offset));
          const csP = sampleCanalCrossSection(lz, cfg);
          p.root.position.set(
            csP.center.x + csP.center.nx * p.lateralOff,
            cfg.deckY + 0.04,
            csP.center.z + csP.center.nz * p.lateralOff
          );
          p.root.rotation.y = csP.center.heading + (vel < 0 ? Math.PI : 0);
          const stride = Math.sin(elapsed * 5.2 + p.phase) * 0.42;
          if (p.leftLeg) p.leftLeg.rotation.x = stride;
          if (p.rightLeg) p.rightLeg.rotation.x = -stride;
          p.head.rotation.y = Math.sin(elapsed * 1.1 + p.phase) * 0.16;
        }
      }

      return {
        trainSpeedKmh: reportedSpeedKmh,
        trainStatus,
      };
    },
    dispose: disposeCurrent,
  };
}
