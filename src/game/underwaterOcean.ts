import { groundHeightAt, isOceanAt, WATER_LEVEL } from './terrain';
import {
  getOceanBiomeAt,
  OCEAN_BIOMES,
  type OceanBiomeId,
} from './gerstnerOcean';

export interface UnderwaterAtmosphere {
  submerged: boolean;
  depthM: number; // positive meters below WATER_LEVEL (0 when above)
  submersionBlend: number; // 0 = dry air, 1 = fully underwater
  biomeId: OceanBiomeId;
  biomeName: string;
  fogHex: number;
  fogR: number;
  fogG: number;
  fogB: number;
  fogDensity: number;
  ambientSkyHex: number;
  ambientGroundHex: number;
  sunIntensityScale: number; // Beer-Lambert absorption (1.0 surface -> 0.22 deep)
  causticsStrength: number; // 0..1 strong in sunlit shallows, fades with depth/night
  godRayStrength: number; // 0..1 volumetric sunlight shafts
  causticTintHex: number;
  godRayTintHex: number;
  particleTintHex: number;
  vignetteTintRgb: string;
  vignetteAlpha: number; // 0..0.55 subtle edge immersion tint
}

export type MarineCreatureKind =
  | 'tropical_fish'
  | 'manta_ray'
  | 'sea_turtle'
  | 'jellyfish'
  | 'reef_shark'
  | 'whale'
  | 'anglerfish'
  | 'giant_squid'
  | 'orca'
  | 'narwhal'
  | 'beluga'
  | 'arctic_penguin';

export interface MarineCreatureActor {
  id: string;
  kind: MarineCreatureKind;
  biomeId: OceanBiomeId;
  name: string;
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  speed: number;
  orbitCenterX: number;
  orbitCenterZ: number;
  orbitRadius: number;
  baseDepthM: number; // target meters below WATER_LEVEL
  phase: number;
  scale: number;
  colorHex: number;
  accentHex: number;
  schoolId: number;
  fleeTimer: number;
}

export interface OceanReefZone {
  id: string;
  biomeId: OceanBiomeId;
  name: string;
  x: number;
  z: number;
  radius: number;
  kind:
    | 'coral_garden'
    | 'kelp_cathedral'
    | 'sunken_galleon'
    | 'deep_trench'
    | 'hydrothermal_vents'
    | 'arctic_icebergs'
    | 'glacial_arch';
}

export const OCEAN_REEF_ZONES: readonly OceanReefZone[] = [
  // 1. Vibrant Coral Reef Sea (Kadalkarai Coastal Shelf)
  {
    id: 'kadalkarai_coral_garden',
    biomeId: 'coral_reef',
    name: 'Kadalkarai Coral Garden',
    x: 136,
    z: 66,
    radius: 26,
    kind: 'coral_garden',
  },
  {
    id: 'emerald_kelp_cathedral',
    biomeId: 'coral_reef',
    name: 'Emerald Kelp Cathedral',
    x: 152,
    z: 98,
    radius: 28,
    kind: 'kelp_cathedral',
  },
  {
    id: 'sunken_galleon_reef',
    biomeId: 'coral_reef',
    name: 'Sunken Galleon Reef',
    x: 162,
    z: 126,
    radius: 24,
    kind: 'sunken_galleon',
  },
  {
    id: 'azure_canyon_reef',
    biomeId: 'coral_reef',
    name: 'Azure Coral Canyon',
    x: 146,
    z: 158,
    radius: 26,
    kind: 'coral_garden',
  },

  // 2. Mysterious Deep-Sea Trench (Eastern & Southern Abyssal Chasm)
  {
    id: 'leviathan_deep_trench',
    biomeId: 'deep_trench',
    name: 'Leviathan Deep Trench',
    x: 214,
    z: 118,
    radius: 38,
    kind: 'deep_trench',
  },
  {
    id: 'abyssal_hydrothermal_chasm',
    biomeId: 'deep_trench',
    name: 'Abyssal Hydrothermal Chasm',
    x: 294,
    z: 232,
    radius: 44,
    kind: 'hydrothermal_vents',
  },
  {
    id: 'bathysphere_abyss',
    biomeId: 'deep_trench',
    name: 'Sunken Bathysphere Station',
    x: 274,
    z: 204,
    radius: 30,
    kind: 'deep_trench',
  },

  // 3. Harsh Arctic Ice Sea (Northern Polar Waters)
  {
    id: 'arctic_iceberg_alley',
    biomeId: 'arctic_ice_sea',
    name: 'Arctic Iceberg Alley',
    x: 235,
    z: 34,
    radius: 40,
    kind: 'arctic_icebergs',
  },
  {
    id: 'sub_ice_glacial_arch',
    biomeId: 'arctic_ice_sea',
    name: 'Glacial Sub-Ice Crystal Arch',
    x: 204,
    z: 46,
    radius: 28,
    kind: 'glacial_arch',
  },
  {
    id: 'sunken_polar_wreck',
    biomeId: 'arctic_ice_sea',
    name: 'Polar Icebreaker Wreck',
    x: 268,
    z: 52,
    radius: 28,
    kind: 'arctic_icebergs',
  },
];

export const SUNKEN_GALLEON_POS = { x: 162, z: 126, heading: 0.65 } as const;
export const BATHYSPHERE_WRECK_POS = { x: 274, z: 204, heading: -0.45 } as const;
export const ARCTIC_ICE_ARCH_POS = { x: 204, z: 46, heading: 0.35 } as const;
export const POLAR_WRECK_POS = { x: 268, z: 52, heading: 1.1 } as const;

export interface HydrothermalVentSpec {
  id: string;
  x: number;
  z: number;
  height: number;
  glowHex: number;
}

export const HYDROTHERMAL_VENT_SPECS: readonly HydrothermalVentSpec[] = [
  { id: 'vent_0', x: 286, z: 224, height: 6.8, glowHex: 0xff5a1f },
  { id: 'vent_1', x: 298, z: 236, height: 8.4, glowHex: 0xf97316 },
  { id: 'vent_2', x: 308, z: 222, height: 6.2, glowHex: 0xfb923c },
  { id: 'vent_3', x: 284, z: 246, height: 7.4, glowHex: 0xff4500 },
  { id: 'vent_4', x: 218, z: 124, height: 5.6, glowHex: 0xf97316 },
  { id: 'vent_5', x: 208, z: 112, height: 5.1, glowHex: 0xff6b2b },
];

export interface ArcticIcebergSpec {
  id: string;
  x: number;
  z: number;
  radius: number;
  aboveHeight: number;
  keelDepth: number;
  rotationY: number;
  kind: 'spire' | 'tabular' | 'floe';
}

export const ARCTIC_ICEBERG_SPECS: readonly ArcticIcebergSpec[] = [
  { id: 'berg_0', x: 226, z: 24, radius: 11.5, aboveHeight: 11.0, keelDepth: 11.5, rotationY: 0.4, kind: 'spire' },
  { id: 'berg_1', x: 254, z: 32, radius: 14.0, aboveHeight: 6.2, keelDepth: 10.2, rotationY: 1.2, kind: 'tabular' },
  { id: 'berg_2', x: 190, z: 28, radius: 9.8, aboveHeight: 8.8, keelDepth: 9.4, rotationY: 2.1, kind: 'spire' },
  { id: 'berg_3', x: 284, z: 38, radius: 12.6, aboveHeight: 9.6, keelDepth: 11.0, rotationY: 0.85, kind: 'spire' },
  { id: 'berg_4', x: 218, z: 58, radius: 8.5, aboveHeight: 4.5, keelDepth: 7.8, rotationY: 1.75, kind: 'tabular' },
  { id: 'berg_5', x: 248, z: 62, radius: 9.2, aboveHeight: 3.4, keelDepth: 6.5, rotationY: 2.6, kind: 'floe' },
  { id: 'berg_6', x: 172, z: 38, radius: 7.4, aboveHeight: 2.6, keelDepth: 5.2, rotationY: 0.2, kind: 'floe' },
  { id: 'berg_7', x: 306, z: 24, radius: 15.2, aboveHeight: 12.4, keelDepth: 12.5, rotationY: 1.5, kind: 'spire' },
  { id: 'berg_8', x: 238, z: 14, radius: 10.4, aboveHeight: 5.4, keelDepth: 8.6, rotationY: 2.9, kind: 'tabular' },
];

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function rgbToHex(r: number, g: number, b: number): number {
  const ri = clamp(Math.round(r * 255), 0, 255);
  const gi = clamp(Math.round(g * 255), 0, 255);
  const bi = clamp(Math.round(b * 255), 0, 255);
  return (ri << 16) | (gi << 8) | bi;
}

/**
 * Computes physically motivated Beer-Lambert underwater ocean atmosphere tailored to
 * each of DREAMLINE's 3 climate-specific ocean environments:
 *   - coral_reef     : Sunlit warm turquoise reef water, bright golden-cyan caustics & vivid god rays
 *   - deep_trench    : Mysterious dark abyssal indigo-violet, rapid light attenuation & eerie deep glow
 *   - arctic_ice_sea : Harsh glacial sapphire-ice lighting, crisp silvery-blue light shafts under sea ice
 */
export function computeUnderwaterAtmosphere(
  cameraY: number,
  inOceanWater: boolean,
  nightDarkness: number,
  waterLevel = WATER_LEVEL,
  cameraX?: number,
  cameraZ?: number,
  biomeOverride?: OceanBiomeId
): UnderwaterAtmosphere {
  const resolvedBiomeId: OceanBiomeId =
    biomeOverride ??
    (typeof cameraX === 'number' && typeof cameraZ === 'number'
      ? getOceanBiomeAt(cameraX, cameraZ).id
      : 'coral_reef');
  const biomeSpec = OCEAN_BIOMES[resolvedBiomeId];

  const rawDepth = waterLevel - cameraY;
  const submerged = inOceanWater && rawDepth > 0.04;
  if (!submerged) {
    return {
      submerged: false,
      depthM: 0,
      submersionBlend: 0,
      biomeId: resolvedBiomeId,
      biomeName: biomeSpec.name,
      fogHex: 0x0a5d75,
      fogR: 0.04,
      fogG: 0.36,
      fogB: 0.46,
      fogDensity: 0.004,
      ambientSkyHex: 0x38bdf8,
      ambientGroundHex: 0x072d44,
      sunIntensityScale: 1.0,
      causticsStrength: 0,
      godRayStrength: 0,
      causticTintHex: 0x67e8f9,
      godRayTintHex: 0x73ebfa,
      particleTintHex: 0xcffafe,
      vignetteTintRgb: '4, 58, 86',
      vignetteAlpha: 0,
    };
  }

  const depthM = Math.max(0, rawDepth);
  const submersionBlend = clamp(depthM / 0.65, 0, 1);
  const depthT = clamp(depthM / 18.0, 0, 1);
  const dayFactor = clamp(1 - nightDarkness * 0.82, 0.16, 1.0);

  // Climate-specific optical color palettes
  let shallowR = 0.036;
  let shallowG = 0.40;
  let shallowB = 0.47;
  let midR = 0.020;
  let midG = 0.25;
  let midB = 0.38;
  let deepR = 0.010;
  let deepG = 0.11;
  let deepB = 0.22;
  let minFogDens = 0.0155;
  let maxFogDens = 0.027;
  let absorptionK = 0.088;
  let causticBase = 1.0;
  let godRayBase = 0.96;
  let causticTintHex = 0x67f5e8;
  let godRayTintHex = 0x7df9ff;
  let particleTintHex = 0xd9f99d;
  let vignetteTintRgb = '6, 82, 96';
  let skyShallow: [number, number, number] = [0.16, 0.74, 0.78];
  let skyDeep: [number, number, number] = [0.04, 0.30, 0.46];
  let gndShallow: [number, number, number] = [0.04, 0.22, 0.25];
  let gndDeep: [number, number, number] = [0.02, 0.09, 0.16];

  if (resolvedBiomeId === 'deep_trench') {
    // Mysterious pitch-indigo / violet abyssal chasm
    shallowR = 0.014;
    shallowG = 0.075;
    shallowB = 0.205;
    midR = 0.008;
    midG = 0.036;
    midB = 0.125;
    deepR = 0.004;
    deepG = 0.012;
    deepB = 0.052;
    minFogDens = 0.026;
    maxFogDens = 0.044;
    absorptionK = 0.145;
    causticBase = 0.28;
    godRayBase = 0.26;
    causticTintHex = 0x6366f1;
    godRayTintHex = 0x4f46e5;
    particleTintHex = 0xa78bfa;
    vignetteTintRgb = '12, 10, 42';
    skyShallow = [0.06, 0.20, 0.48];
    skyDeep = [0.04, 0.07, 0.24];
    gndShallow = [0.04, 0.04, 0.14];
    gndDeep = [0.05, 0.02, 0.08];
  } else if (resolvedBiomeId === 'arctic_ice_sea') {
    // Crisp frigid glacial-sapphire & crystalline polar cyan
    shallowR = 0.055;
    shallowG = 0.295;
    shallowB = 0.465;
    midR = 0.032;
    midG = 0.185;
    midB = 0.345;
    deepR = 0.015;
    deepG = 0.092;
    deepB = 0.215;
    minFogDens = 0.019;
    maxFogDens = 0.032;
    absorptionK = 0.102;
    causticBase = 0.72;
    godRayBase = 0.78;
    causticTintHex = 0xbae6fd;
    godRayTintHex = 0xe0f2fe;
    particleTintHex = 0xf0f9ff;
    vignetteTintRgb = '14, 58, 96';
    skyShallow = [0.34, 0.72, 0.92];
    skyDeep = [0.10, 0.32, 0.56];
    gndShallow = [0.08, 0.20, 0.32];
    gndDeep = [0.03, 0.09, 0.18];
  }

  let fogR: number;
  let fogG: number;
  let fogB: number;
  if (depthT < 0.45) {
    const u = depthT / 0.45;
    fogR = lerp(shallowR, midR, u) * dayFactor;
    fogG = lerp(shallowG, midG, u) * dayFactor;
    fogB = lerp(shallowB, midB, u) * dayFactor;
  } else {
    const u = (depthT - 0.45) / 0.55;
    fogR = lerp(midR, deepR, u) * dayFactor;
    fogG = lerp(midG, deepG, u) * dayFactor;
    fogB = lerp(midB, deepB, u) * dayFactor;
  }

  const fogDensity = lerp(minFogDens, maxFogDens, depthT) * lerp(1.0, 1.18, nightDarkness);
  const sunIntensityScale = Math.exp(-depthM * absorptionK) * dayFactor;
  const causticsStrength = clamp((1 - depthT * 0.74) * dayFactor * causticBase, 0.04, 1.0);
  const godRayStrength = clamp((1 - depthT * 0.62) * dayFactor * godRayBase, 0.03, 0.96);
  const vignetteAlpha =
    clamp(
      (resolvedBiomeId === 'deep_trench' ? 0.26 : 0.18) + depthT * 0.26,
      0.16,
      0.52
    ) * submersionBlend;

  return {
    submerged: true,
    depthM,
    submersionBlend,
    biomeId: resolvedBiomeId,
    biomeName: biomeSpec.name,
    fogHex: rgbToHex(fogR, fogG, fogB),
    fogR,
    fogG,
    fogB,
    fogDensity,
    ambientSkyHex: rgbToHex(
      lerp(skyShallow[0], skyDeep[0], depthT) * dayFactor,
      lerp(skyShallow[1], skyDeep[1], depthT) * dayFactor,
      lerp(skyShallow[2], skyDeep[2], depthT) * dayFactor
    ),
    ambientGroundHex: rgbToHex(
      lerp(gndShallow[0], gndDeep[0], depthT) * dayFactor,
      lerp(gndShallow[1], gndDeep[1], depthT) * dayFactor,
      lerp(gndShallow[2], gndDeep[2], depthT) * dayFactor
    ),
    sunIntensityScale,
    causticsStrength,
    godRayStrength,
    causticTintHex,
    godRayTintHex,
    particleTintHex,
    vignetteTintRgb,
    vignetteAlpha,
  };
}

function seededRand(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/**
 * Spawns climate-specific 3D marine wildlife distributed across all 3 distinct oceans:
 *   - Coral Reef Sea: Tropical Fish Schools, Manta Rays, Green Sea Turtles, Blacktip Reef Sharks
 *   - Deep-Sea Trench: Bioluminescent Anglerfish, Giant Abyssal Squid, Deep Moon Jellyfish, Blue Whales
 *   - Arctic Ice Sea: Orcas (Killer Whales), Spiraled-Tusk Narwhals, Beluga Whales, Diving Arctic Penguins
 */
export function createMarineLifeActors(): MarineCreatureActor[] {
  const rand = seededRand(20261124);
  const actors: MarineCreatureActor[] = [];

  // =========================================================================
  // BIOME 1: VIBRANT CORAL REEF SEA
  // =========================================================================
  const schoolConfigs = [
    { cx: 136, cz: 66, r: 9.5, depth: 3.4, color: 0xfacc15, accent: 0x0f172a, name: 'Golden Reef Tang' },
    { cx: 150, cz: 94, r: 11.5, depth: 5.2, color: 0x38bdf8, accent: 0x1d4ed8, name: 'Royal Blue Damselfish' },
    { cx: 162, cz: 124, r: 10.0, depth: 6.4, color: 0xf97316, accent: 0xffffff, name: 'Coral Clownfish' },
  ];
  schoolConfigs.forEach((sc, sIdx) => {
    for (let i = 0; i < 16; i++) {
      const ang = (i / 16) * Math.PI * 2 + rand() * 0.4;
      const rad = sc.r * (0.45 + rand() * 0.72);
      const x = sc.cx + Math.cos(ang) * rad;
      const z = sc.cz + Math.sin(ang) * rad;
      const d = sc.depth + (rand() - 0.5) * 2.2;
      actors.push({
        id: `fish_${sIdx}_${i}`,
        kind: 'tropical_fish',
        biomeId: 'coral_reef',
        name: sc.name,
        x,
        y: WATER_LEVEL - d,
        z,
        heading: ang + Math.PI * 0.5,
        pitch: 0,
        speed: 2.2 + rand() * 1.4,
        orbitCenterX: sc.cx,
        orbitCenterZ: sc.cz,
        orbitRadius: rad,
        baseDepthM: d,
        phase: rand() * Math.PI * 2,
        scale: 0.78 + rand() * 0.52,
        colorHex: sc.color,
        accentHex: sc.accent,
        schoolId: sIdx,
        fleeTimer: 0,
      });
    }
  });

  const mantaCenters: Array<[number, number, number, number]> = [
    [138, 72, 16, 4.6],
    [154, 102, 20, 6.2],
    [164, 130, 18, 7.0],
    [146, 156, 19, 5.5],
    [186, 114, 22, 7.6],
    [176, 84, 18, 5.8],
  ];
  mantaCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = (i / mantaCenters.length) * Math.PI * 2;
    actors.push({
      id: `manta_${i}`,
      kind: 'manta_ray',
      biomeId: 'coral_reef',
      name: 'Oceanic Manta Ray',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 2.8 + (i % 3) * 0.45,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.15,
      scale: 0.95 + (i % 3) * 0.22,
      colorHex: 0x1e293b,
      accentHex: 0xdbeafe,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  const turtleCenters: Array<[number, number, number, number]> = [
    [132, 62, 12, 3.0],
    [144, 84, 14, 4.2],
    [158, 122, 13, 5.4],
    [148, 152, 15, 4.0],
    [172, 106, 14, 4.8],
  ];
  turtleCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * 1.3;
    actors.push({
      id: `turtle_${i}`,
      kind: 'sea_turtle',
      biomeId: 'coral_reef',
      name: 'Green Sea Turtle',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 1.55 + (i % 2) * 0.35,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.6,
      scale: 0.9 + (i % 3) * 0.16,
      colorHex: 0x3f6212,
      accentHex: 0xa3b18a,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  const sharkCenters: Array<[number, number, number, number]> = [
    [166, 108, 22, 8.2],
    [186, 134, 24, 9.5],
    [154, 168, 22, 8.6],
    [206, 100, 26, 10.2],
  ];
  sharkCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * 1.57;
    actors.push({
      id: `shark_${i}`,
      kind: 'reef_shark',
      biomeId: 'coral_reef',
      name: 'Blacktip Reef Shark',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 4.2 + (i % 2) * 0.7,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 0.9,
      scale: 1.0 + (i % 2) * 0.18,
      colorHex: 0x475569,
      accentHex: 0xe2e8f0,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // =========================================================================
  // BIOME 2: MYSTERIOUS DEEP-SEA TRENCH
  // =========================================================================
  const trenchZones = OCEAN_REEF_ZONES.filter((z) => z.biomeId === 'deep_trench');
  const jellyColors = [0x38bdf8, 0xc084fc, 0x2dd4bf, 0xf472b6, 0x818cf8];
  for (let i = 0; i < 16; i++) {
    const zone =
      i < 10
        ? trenchZones[i % trenchZones.length]
        : OCEAN_REEF_ZONES[i % OCEAN_REEF_ZONES.length];
    const ang = rand() * Math.PI * 2;
    const dist = 6 + rand() * 20;
    const depth = zone.biomeId === 'deep_trench' ? 9.5 + rand() * 8.5 : 5.5 + rand() * 5.0;
    actors.push({
      id: `jelly_${i}`,
      kind: 'jellyfish',
      biomeId: zone.biomeId,
      name: 'Bioluminescent Abyssal Jelly',
      x: zone.x + Math.cos(ang) * dist,
      y: WATER_LEVEL - depth,
      z: zone.z + Math.sin(ang) * dist,
      heading: rand() * Math.PI * 2,
      pitch: 0,
      speed: 0.35 + rand() * 0.25,
      orbitCenterX: zone.x,
      orbitCenterZ: zone.z,
      orbitRadius: dist,
      baseDepthM: depth,
      phase: rand() * Math.PI * 2,
      scale: 0.85 + rand() * 0.65,
      colorHex: jellyColors[i % jellyColors.length],
      accentHex: 0xe0f2fe,
      schoolId: -1,
      fleeTimer: 0,
    });
  }

  // Bioluminescent Deep-Sea Anglerfish patrolling near the hydrothermal vents & bathysphere
  const anglerCenters: Array<[number, number, number, number, number]> = [
    [290, 228, 14, 15.2, 0x22d3ee],
    [304, 238, 16, 16.8, 0x38bdf8],
    [276, 208, 15, 14.5, 0xa855f7],
    [282, 248, 14, 17.4, 0x34d399],
    [216, 122, 16, 13.8, 0x22d3ee],
    [296, 214, 15, 15.6, 0xfbbf24],
  ];
  anglerCenters.forEach(([cx, cz, r, depth, lureHex], i) => {
    const ang = i * 1.1;
    actors.push({
      id: `angler_${i}`,
      kind: 'anglerfish',
      biomeId: 'deep_trench',
      name: 'Bioluminescent Abyssal Anglerfish',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 1.9 + (i % 3) * 0.35,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.35,
      scale: 1.0 + (i % 3) * 0.18,
      colorHex: 0x1e1b2e,
      accentHex: lureHex,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // Giant Abyssal Squid cruising silently through the dark trench chasm
  const squidCenters: Array<[number, number, number, number]> = [
    [294, 232, 24, 14.2],
    [268, 212, 22, 13.5],
    [220, 126, 22, 12.8],
  ];
  squidCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * 2.1;
    actors.push({
      id: `squid_${i}`,
      kind: 'giant_squid',
      biomeId: 'deep_trench',
      name: 'Giant Abyssal Squid',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 2.6 + i * 0.3,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.9,
      scale: 1.05 + i * 0.15,
      colorHex: 0x7f1d3a,
      accentHex: 0x38bdf8,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // Deep-Ocean Humpback / Abyssal Blue Whales
  const whaleSpecs: Array<[number, number, number, number]> = [
    [212, 118, 34, 9.8],
    [288, 226, 36, 12.5],
  ];
  whaleSpecs.forEach(([cx, cz, r, depth], i) => {
    const ang = i * Math.PI;
    actors.push({
      id: `whale_${i}`,
      kind: 'whale',
      biomeId: 'deep_trench',
      name: 'Abyssal Blue Whale',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 2.3 + i * 0.35,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 2.1,
      scale: 1.15 - i * 0.15,
      colorHex: 0x1e3a5f,
      accentHex: 0x94a3b8,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // =========================================================================
  // BIOME 3: HARSH ARCTIC ICE SEA
  // =========================================================================
  // Arctic Orcas (Killer Whales) patrolling between the floating icebergs
  const orcaCenters: Array<[number, number, number, number]> = [
    [235, 36, 26, 4.8],
    [264, 44, 24, 6.2],
    [206, 42, 22, 5.4],
  ];
  orcaCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * 2.0;
    actors.push({
      id: `orca_${i}`,
      kind: 'orca',
      biomeId: 'arctic_ice_sea',
      name: 'Arctic Orca',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 3.6 + i * 0.35,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.4,
      scale: 1.0 + (i % 2) * 0.16,
      colorHex: 0x0f172a,
      accentHex: 0xf8fafc,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // Spiraled-Tusk Arctic Narwhals gliding through the sub-ice glacial arch
  const narwhalCenters: Array<[number, number, number, number]> = [
    [208, 46, 18, 6.8],
    [244, 30, 20, 7.6],
    [274, 52, 18, 7.2],
  ];
  narwhalCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * 1.85;
    actors.push({
      id: `narwhal_${i}`,
      kind: 'narwhal',
      biomeId: 'arctic_ice_sea',
      name: 'Arctic Narwhal',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 2.9 + i * 0.25,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 1.7,
      scale: 0.95 + (i % 2) * 0.15,
      colorHex: 0x64748b,
      accentHex: 0xfef3c7,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // Snow-white Beluga Whales singing in the icy northern currents
  const belugaCenters: Array<[number, number, number, number]> = [
    [224, 54, 19, 5.2],
    [256, 26, 21, 5.8],
  ];
  belugaCenters.forEach(([cx, cz, r, depth], i) => {
    const ang = i * Math.PI + 0.5;
    actors.push({
      id: `beluga_${i}`,
      kind: 'beluga',
      biomeId: 'arctic_ice_sea',
      name: 'Arctic Beluga Whale',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 2.4 + i * 0.3,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 2.2,
      scale: 1.0 + i * 0.12,
      colorHex: 0xf1f5f9,
      accentHex: 0xbae6fd,
      schoolId: -1,
      fleeTimer: 0,
    });
  });

  // Agile Diving Arctic Penguins darting beneath the floating ice floes
  for (let i = 0; i < 8; i++) {
    const cx = i < 4 ? 228 : 256;
    const cz = i < 4 ? 32 : 52;
    const r = 10 + (i % 4) * 3.5;
    const ang = (i / 8) * Math.PI * 2;
    const depth = 2.6 + (i % 3) * 1.2;
    actors.push({
      id: `penguin_${i}`,
      kind: 'arctic_penguin',
      biomeId: 'arctic_ice_sea',
      name: 'Diving Emperor Penguin',
      x: cx + Math.cos(ang) * r,
      y: WATER_LEVEL - depth,
      z: cz + Math.sin(ang) * r,
      heading: ang + Math.PI * 0.5,
      pitch: 0,
      speed: 3.8 + (i % 3) * 0.45,
      orbitCenterX: cx,
      orbitCenterZ: cz,
      orbitRadius: r,
      baseDepthM: depth,
      phase: i * 0.9,
      scale: 0.9 + (i % 2) * 0.15,
      colorHex: 0x0f172a,
      accentHex: 0xffffff,
      schoolId: 10,
      fleeTimer: 0,
    });
  }

  return actors;
}

/**
 * Advances all underwater marine creatures smoothly in-place with zero per-frame allocations,
 * keeping every creature safely between the ocean surface and seabed while reacting to the Submarine.
 */
export function stepMarineLifeActors(
  actors: MarineCreatureActor[],
  dt: number,
  elapsed: number,
  subX: number,
  subY: number,
  subZ: number,
  subActive: boolean
): void {
  const safeDt = Math.min(0.08, Math.max(0.001, dt));
  for (let i = 0; i < actors.length; i++) {
    const a = actors[i];
    const angularVel = a.speed / Math.max(6, a.orbitRadius);
    const orbitAngle = elapsed * angularVel + a.phase;

    if (a.kind === 'jellyfish') {
      const driftX = a.orbitCenterX + Math.cos(orbitAngle * 0.35) * a.orbitRadius;
      const driftZ = a.orbitCenterZ + Math.sin(orbitAngle * 0.35) * a.orbitRadius;
      const pulseY = Math.sin(elapsed * 1.45 + a.phase) * 0.95;
      a.x += (driftX - a.x) * Math.min(1, safeDt * 1.2);
      a.z += (driftZ - a.z) * Math.min(1, safeDt * 1.2);
      const floorY = groundHeightAt(a.x, a.z) + 1.8;
      a.y = clamp(WATER_LEVEL - a.baseDepthM + pulseY, floorY, WATER_LEVEL - 1.5);
      a.heading = orbitAngle * 0.2;
      continue;
    }

    let speedMul = 1.0;
    let radialBoost = 0;
    if (subActive && (a.kind === 'tropical_fish' || a.kind === 'arctic_penguin')) {
      const dx = a.x - subX;
      const dy = a.y - subY;
      const dz = a.z - subZ;
      const distSq = dx * dx + dy * dy + dz * dz;
      if (distSq < 64) {
        a.fleeTimer = 1.6;
      }
    }
    if (a.fleeTimer > 0) {
      a.fleeTimer = Math.max(0, a.fleeTimer - safeDt);
      speedMul = 2.15;
      radialBoost = 3.5;
    }

    const r = a.orbitRadius + radialBoost + Math.sin(elapsed * 0.55 + a.phase) * 1.6;
    const targetX = a.orbitCenterX + Math.cos(orbitAngle) * r;
    const targetZ = a.orbitCenterZ + Math.sin(orbitAngle) * r;
    const bobAmp =
      a.kind === 'whale' || a.kind === 'orca'
        ? 1.4
        : a.kind === 'manta_ray' || a.kind === 'giant_squid'
          ? 1.15
          : 0.65;
    const targetDepth = a.baseDepthM + Math.sin(elapsed * 0.72 + a.phase * 1.7) * bobAmp;

    const dx = targetX - a.x;
    const dz = targetZ - a.z;
    const followRate = Math.min(
      1,
      safeDt * (a.kind === 'tropical_fish' || a.kind === 'arctic_penguin' ? 3.4 : 1.8) * speedMul
    );
    const nextX = a.x + dx * followRate;
    const nextZ = a.z + dz * followRate;

    if (isOceanAt(nextX, nextZ)) {
      const moveX = nextX - a.x;
      const moveZ = nextZ - a.z;
      if (moveX * moveX + moveZ * moveZ > 1e-6) {
        a.heading = Math.atan2(moveX, moveZ);
      }
      a.x = nextX;
      a.z = nextZ;
    }

    const seabedY = groundHeightAt(a.x, a.z);
    const minY = seabedY + (a.kind === 'whale' || a.kind === 'orca' ? 3.2 : 1.5);
    const maxY = WATER_LEVEL - (a.kind === 'whale' ? 3.2 : 1.2);
    const desiredY = clamp(WATER_LEVEL - targetDepth, minY, Math.max(minY, maxY));
    const dy = desiredY - a.y;
    a.y += dy * Math.min(1, safeDt * 2.2);
    a.pitch = clamp(dy * 0.18, -0.35, 0.35);
  }
}
