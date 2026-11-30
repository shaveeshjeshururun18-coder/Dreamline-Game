import * as THREE from 'three';
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js';

export type CreatureLodTier = 'high' | 'medium' | 'low';

export interface CreatureModelManifestEntry {
  speciesId: string;
  displayName: string;
  preferredGltfUrl: string;
  expectedFormat: 'glb';
  expectedRigJoints: readonly string[];
  expectedAnimations: readonly string[];
  expectedTextureMaps: readonly ('albedo' | 'normal' | 'roughness' | 'ao')[];
  realWorldHeightM: number;
  realWorldLengthM: number;
  licenceRequirement: string;
  currentSource: 'procedural_anatomical_fallback' | 'licensed_glb';
}

/**
 * Validated creature asset manifest documenting exact GLB/glTF requirements
 * for future licensed hero models while powering our Stage 1+ anatomical procedural rigs.
 */
export const CREATURE_MODEL_MANIFEST: Record<string, CreatureModelManifestEntry> = {
  trex: {
    speciesId: 'trex',
    displayName: 'Tyrannosaurus rex',
    preferredGltfUrl: '/assets/models/creatures/trex.glb',
    expectedFormat: 'glb',
    expectedRigJoints: [
      'pelvis',
      'spine_mid',
      'neck_base',
      'head',
      'jaw_lower',
      'arm_l',
      'arm_r',
      'hip_l',
      'knee_l',
      'ankle_l',
      'hip_r',
      'knee_r',
      'ankle_r',
      'tail_01',
      'tail_02',
      'tail_03',
    ],
    expectedAnimations: ['idle', 'walk', 'run', 'roar', 'eat', 'turn_left', 'turn_right'],
    expectedTextureMaps: ['albedo', 'normal', 'roughness', 'ao'],
    realWorldHeightM: 4.1,
    realWorldLengthM: 12.2,
    licenceRequirement: 'CC0 or commercial-redistribution-cleared royalty-free GLB with documented licence',
    currentSource: 'procedural_anatomical_fallback',
  },
};

export interface ReptilePbrMaterialSet {
  skinMat: THREE.MeshStandardMaterial;
  underbellyMat: THREE.MeshStandardMaterial;
  clawMat: THREE.MeshStandardMaterial;
  toothMat: THREE.MeshStandardMaterial;
  mouthMat: THREE.MeshStandardMaterial;
  eyeIrisMat: THREE.MeshStandardMaterial;
  eyePupilMat: THREE.MeshStandardMaterial;
  dispose: () => void;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Generates procedural organic PBR canvas textures for reptilian skin:
 * - Albedo: natural dorsal-to-ventral tonal variation, subtle tiger mottling & pebble scales
 * - Bump: fine polygonal pebbly scale micro-relief (avoids noisy over-texturing)
 * - Roughness: matte organic dermal variation (0.72..0.90) with zero plastic sheen
 */
export function createReptilePbrMaterialSet(
  options: {
    dorsalHex: number;
    flankHex: number;
    stripeHex: number;
    bellyHex: number;
    eyeHex?: number;
    seed?: number;
  }
): ReptilePbrMaterialSet {
  const {
    dorsalHex,
    flankHex,
    stripeHex,
    bellyHex,
    eyeHex = 0xe8a828,
    seed = 7712,
  } = options;

  const canCreateCanvas = typeof document !== 'undefined' && typeof document.createElement === 'function';
  let albedoTex: THREE.CanvasTexture | null = null;
  let bumpTex: THREE.CanvasTexture | null = null;
  let roughTex: THREE.CanvasTexture | null = null;

  if (canCreateCanvas) {
    const size = 256;
    const rand = mulberry32(seed);

    const dorsal = new THREE.Color(dorsalHex);
    const flank = new THREE.Color(flankHex);
    const stripe = new THREE.Color(stripeHex);
    const belly = new THREE.Color(bellyHex);

    const aCanvas = document.createElement('canvas');
    aCanvas.width = size;
    aCanvas.height = size;
    const aCtx = aCanvas.getContext('2d');

    const bCanvas = document.createElement('canvas');
    bCanvas.width = size;
    bCanvas.height = size;
    const bCtx = bCanvas.getContext('2d');

    const rCanvas = document.createElement('canvas');
    rCanvas.width = size;
    rCanvas.height = size;
    const rCtx = rCanvas.getContext('2d');

    if (aCtx && bCtx && rCtx) {
      // 1. Dorsal -> Flank -> Ventral natural countershading gradient
      const grad = aCtx.createLinearGradient(0, 0, 0, size);
      grad.addColorStop(0.0, `#${dorsal.getHexString()}`);
      grad.addColorStop(0.45, `#${flank.getHexString()}`);
      grad.addColorStop(0.82, `#${belly.getHexString()}`);
      grad.addColorStop(1.0, `#${belly.getHexString()}`);
      aCtx.fillStyle = grad;
      aCtx.fillRect(0, 0, size, size);

      // 2. Subtle organic tiger-bar / dorsal saddle markings
      aCtx.fillStyle = `#${stripe.getHexString()}`;
      for (let s = 0; s < 11; s++) {
        const sx = (s / 11) * size + (rand() - 0.5) * 14;
        const sw = 8 + rand() * 14;
        const sh = 75 + rand() * 95;
        aCtx.globalAlpha = 0.22 + rand() * 0.16;
        aCtx.beginPath();
        aCtx.ellipse(sx, sh * 0.42, sw, sh * 0.55, (rand() - 0.5) * 0.35, 0, Math.PI * 2);
        aCtx.fill();
      }
      aCtx.globalAlpha = 1.0;

      // 3. Base bump & matte roughness canvases
      bCtx.fillStyle = '#707070';
      bCtx.fillRect(0, 0, size, size);

      rCtx.fillStyle = '#cfcfcf'; // ~0.81 matte roughness baseline
      rCtx.fillRect(0, 0, size, size);

      // 4. Fine organic reptilian pebble scales + crease folds
      for (let i = 0; i < 1150; i++) {
        const x = rand() * size;
        const y = rand() * size;
        const rx = 2.0 + rand() * 3.8;
        const ry = 1.6 + rand() * 3.0;
        const rot = rand() * Math.PI;

        // Subtle warm/cool tonal speckling on albedo
        aCtx.fillStyle = rand() > 0.5 ? 'rgba(255,244,220,0.06)' : 'rgba(18,16,14,0.08)';
        aCtx.beginPath();
        aCtx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
        aCtx.fill();

        // Scale bump dome with dark inter-scale groove
        bCtx.fillStyle = 'rgba(42,42,42,0.42)';
        bCtx.beginPath();
        bCtx.ellipse(x, y, rx + 0.7, ry + 0.7, rot, 0, Math.PI * 2);
        bCtx.fill();

        const bVal = 155 + Math.floor(rand() * 60);
        bCtx.fillStyle = `rgb(${bVal},${bVal},${bVal})`;
        bCtx.beginPath();
        bCtx.ellipse(x, y, rx * 0.78, ry * 0.78, rot, 0, Math.PI * 2);
        bCtx.fill();

        // Roughness variation (raised scale tops slightly less rough than creases)
        const rVal = 185 + Math.floor(rand() * 48);
        rCtx.fillStyle = `rgb(${rVal},${rVal},${rVal})`;
        rCtx.beginPath();
        rCtx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
        rCtx.fill();
      }

      // Subtle vertical skin tension folds along flanks
      bCtx.strokeStyle = 'rgba(30,30,30,0.22)';
      bCtx.lineWidth = 2.2;
      for (let f = 0; f < 16; f++) {
        const fx = rand() * size;
        bCtx.beginPath();
        bCtx.moveTo(fx, 18);
        bCtx.quadraticCurveTo(fx + (rand() - 0.5) * 16, size * 0.5, fx + (rand() - 0.5) * 10, size - 22);
        bCtx.stroke();
      }

      albedoTex = new THREE.CanvasTexture(aCanvas);
      albedoTex.colorSpace = THREE.SRGBColorSpace;
      albedoTex.wrapS = THREE.RepeatWrapping;
      albedoTex.wrapT = THREE.ClampToEdgeWrapping;
      albedoTex.repeat.set(2, 1);

      bumpTex = new THREE.CanvasTexture(bCanvas);
      bumpTex.wrapS = THREE.RepeatWrapping;
      bumpTex.wrapT = THREE.ClampToEdgeWrapping;
      bumpTex.repeat.set(2, 1);

      roughTex = new THREE.CanvasTexture(rCanvas);
      roughTex.wrapS = THREE.RepeatWrapping;
      roughTex.wrapT = THREE.ClampToEdgeWrapping;
      roughTex.repeat.set(2, 1);
    }
  }

  const skinMat = new THREE.MeshStandardMaterial({
    color: albedoTex ? 0xffffff : flankHex,
    map: albedoTex,
    bumpMap: bumpTex,
    bumpScale: 0.045,
    roughnessMap: roughTex,
    roughness: 0.84,
    metalness: 0.02,
  });

  const underbellyMat = new THREE.MeshStandardMaterial({
    color: bellyHex,
    bumpMap: bumpTex,
    bumpScale: 0.025,
    roughness: 0.86,
    metalness: 0.02,
  });

  const clawMat = new THREE.MeshStandardMaterial({
    color: 0x26211d,
    roughness: 0.42,
    metalness: 0.08,
  });

  const toothMat = new THREE.MeshStandardMaterial({
    color: 0xf1ead6,
    roughness: 0.34,
    metalness: 0.04,
  });

  const mouthMat = new THREE.MeshStandardMaterial({
    color: 0x7a3034,
    roughness: 0.52,
    metalness: 0.03,
  });

  const eyeIrisMat = new THREE.MeshStandardMaterial({
    color: eyeHex,
    emissive: eyeHex,
    emissiveIntensity: 0.28,
    roughness: 0.18,
    metalness: 0.08,
  });

  const eyePupilMat = new THREE.MeshStandardMaterial({
    color: 0x0b0b0c,
    roughness: 0.12,
    metalness: 0.1,
  });

  return {
    skinMat,
    underbellyMat,
    clawMat,
    toothMat,
    mouthMat,
    eyeIrisMat,
    eyePupilMat,
    dispose: () => {
      albedoTex?.dispose();
      bumpTex?.dispose();
      roughTex?.dispose();
      skinMat.dispose();
      underbellyMat.dispose();
      clawMat.dispose();
      toothMat.dispose();
      mouthMat.dispose();
      eyeIrisMat.dispose();
      eyePupilMat.dispose();
    },
  };
}

/**
 * Pure LOD tier selector with hysteresis to prevent popping between tiers at boundary distances.
 */
export function selectCreatureLodTier(
  distanceM: number,
  currentTier: CreatureLodTier = 'high'
): CreatureLodTier {
  if (currentTier === 'high') {
    if (distanceM > 175) return 'low';
    if (distanceM > 72) return 'medium';
    return 'high';
  }
  if (currentTier === 'medium') {
    if (distanceM < 62) return 'high';
    if (distanceM > 175) return 'low';
    return 'medium';
  }
  // currentTier === 'low'
  if (distanceM < 62) return 'high';
  if (distanceM < 155) return 'medium';
  return 'low';
}

/**
 * Advances leg stride phase strictly from real horizontal displacement so feet grip the ground
 * without visible foot sliding, while gently settling phase during idle pauses.
 */
export function advanceStrideLockedPhase(
  prevX: number,
  prevZ: number,
  nextX: number,
  nextZ: number,
  prevPhase: number,
  strideLengthM: number
): { phase: number; speedEstimate: number; movedDist: number } {
  const dx = nextX - prevX;
  const dz = nextZ - prevZ;
  const movedDist = Math.hypot(dx, dz);
  if (movedDist < 1e-4) {
    return { phase: prevPhase, speedEstimate: 0, movedDist: 0 };
  }
  // Ignore instant teleports (> 12m in one frame) so phase never jumps erratically
  if (movedDist > 12.0) {
    return { phase: prevPhase, speedEstimate: 0, movedDist: 0 };
  }
  const safeStride = Math.max(0.8, strideLengthM);
  const deltaPhase = (movedDist / safeStride) * Math.PI * 2;
  return {
    phase: prevPhase + deltaPhase,
    speedEstimate: movedDist,
    movedDist,
  };
}

/**
 * Builds a smooth, anatomically contoured lofted BufferGeometry from ordered elliptical cross-sections.
 * Produces organic ribcages, muscular tails, thighs, necks, and snouts without visible primitive seams.
 */
export interface LoftRingSpec {
  z: number;
  y: number;
  rx: number; // half-width
  ryTop: number; // dorsal radius
  ryBottom: number; // ventral radius
  dorsalRidge?: number; // optional subtle neural spine crest
}

export function buildOrganicLoftGeometry(
  rings: readonly LoftRingSpec[],
  radialSegs = 14
): THREE.BufferGeometry {
  const ringCount = rings.length;
  const cols = radialSegs + 1;
  const positions = new Float32Array(ringCount * cols * 3);
  const uvs = new Float32Array(ringCount * cols * 2);
  const indices: number[] = [];

  for (let r = 0; r < ringCount; r++) {
    const spec = rings[r];
    const u = ringCount > 1 ? r / (ringCount - 1) : 0;
    for (let c = 0; c <= radialSegs; c++) {
      const frac = c / radialSegs;
      const theta = frac * Math.PI * 2; // 0 = top (+Y), PI/2 = +X, PI = bottom (-Y)
      const sinT = Math.sin(theta);
      const cosT = Math.cos(theta);
      const ry = cosT >= 0 ? spec.ryTop : spec.ryBottom;
      const ridge =
        spec.dorsalRidge && cosT > 0.72
          ? Math.pow((cosT - 0.72) / 0.28, 2) * spec.dorsalRidge
          : 0;

      const vx = sinT * spec.rx;
      const vy = spec.y + cosT * ry + ridge;
      const vz = spec.z;

      const idx = r * cols + c;
      positions[idx * 3] = vx;
      positions[idx * 3 + 1] = vy;
      positions[idx * 3 + 2] = vz;

      // V maps dorsal (0) -> flank (0.5) -> belly (1) so countershading textures wrap naturally!
      uvs[idx * 2] = u;
      uvs[idx * 2 + 1] = Math.abs(frac - 0.5) * 2.0 < 0.001 ? 1.0 : 1.0 - Math.abs(1.0 - frac * 2.0);
    }
  }

  for (let r = 0; r < ringCount - 1; r++) {
    for (let c = 0; c < radialSegs; c++) {
      const a = r * cols + c;
      const b = a + cols;
      const d = b + 1;
      const e = a + 1;
      indices.push(a, b, e);
      indices.push(b, d, e);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

const sharedGltfLoader = new GLTFLoader();
const missingAssetWarned = new Set<string>();

/**
 * Validated non-blocking GLB loader hook for licensed hero creatures.
 * Safely resolves null when a GLB file is not yet bundled in public/assets/models/creatures/,
 * preserving the anatomical fallback without runtime exceptions.
 */
export async function tryLoadLicensedCreatureGltf(speciesId: string): Promise<GLTF | null> {
  const entry = CREATURE_MODEL_MANIFEST[speciesId];
  if (!entry || entry.currentSource !== 'licensed_glb') {
    return null;
  }
  try {
    return await sharedGltfLoader.loadAsync(entry.preferredGltfUrl);
  } catch (err) {
    if (!missingAssetWarned.has(speciesId)) {
      missingAssetWarned.add(speciesId);
      console.warn(
        `[CreatureModelPipeline] Optional GLB asset missing for "${speciesId}" (${entry.preferredGltfUrl}); using anatomical procedural fallback.`,
        err
      );
    }
    return null;
  }
}
