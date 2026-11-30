import type { GraphicsQuality } from './types';

export interface GraphicsQualityProfile {
  quality: GraphicsQuality;
  pixelRatio: number;
  minDynamicDpr: number;
  shadowsEnabled: boolean;
  shadowMapSize: number;
  shadowFrustumHalf: number;
  shadowUpdateInterval: number;
  softShadows: boolean;
  bloomEnabled: boolean;
  bloomBaseStrength: number;
  bloomNightStrength: number;
  bloomThreshold: number;
  bloomRadius: number;
  msaaSamples: number;
  maxAnisotropy: number;
  envIntensityBoost: number;
  rimLightIntensity: number;
  toneMappingExposureBase: number;
}

export function resolveGraphicsProfile(params: {
  quality: GraphicsQuality;
  isSoftwareGl: boolean;
  devicePixelRatio: number;
  resolutionScale: number;
  dynamicDprScale: number;
}): GraphicsQualityProfile {
  const { quality, isSoftwareGl, devicePixelRatio, resolutionScale, dynamicDprScale } = params;
  const safeDpr = Number.isFinite(devicePixelRatio) && devicePixelRatio > 0 ? devicePixelRatio : 1;
  const safeRes = Math.min(1.25, Math.max(0.6, resolutionScale || 1));
  const safeDyn = Math.min(1.0, Math.max(0.6, dynamicDprScale || 1));

  if (quality === 'low') {
    const targetDpr = isSoftwareGl
      ? 0.55
      : Math.max(0.6, Math.min(safeDpr, 0.95) * safeRes * 0.85 * safeDyn);
    return {
      quality,
      pixelRatio: targetDpr,
      minDynamicDpr: 0.62,
      shadowsEnabled: false,
      shadowMapSize: 512,
      shadowFrustumHalf: 32,
      shadowUpdateInterval: 4,
      softShadows: false,
      bloomEnabled: false,
      bloomBaseStrength: 0,
      bloomNightStrength: 0,
      bloomThreshold: 1.32,
      bloomRadius: 0.32,
      msaaSamples: 0,
      maxAnisotropy: 2,
      envIntensityBoost: 0.22,
      rimLightIntensity: 0.05,
      toneMappingExposureBase: 0.79,
    };
  }

  if (quality === 'medium') {
    const targetDpr = isSoftwareGl
      ? 0.60
      : Math.max(0.85, Math.min(safeDpr, 1.35) * safeRes * safeDyn);
    return {
      quality,
      pixelRatio: targetDpr,
      minDynamicDpr: 0.72,
      shadowsEnabled: !isSoftwareGl,
      shadowMapSize: 1024,
      shadowFrustumHalf: 48,
      shadowUpdateInterval: 2,
      softShadows: true,
      bloomEnabled: !isSoftwareGl,
      bloomBaseStrength: 0.03,
      bloomNightStrength: 0.14,
      bloomThreshold: 1.18,
      bloomRadius: 0.36,
      msaaSamples: 0,
      maxAnisotropy: 8,
      envIntensityBoost: 0.42,
      rimLightIntensity: 0.12,
      toneMappingExposureBase: 0.82,
    };
  }

  if (quality === 'high') {
    const targetDpr = isSoftwareGl
      ? 0.65
      : Math.max(1.0, Math.min(safeDpr, 1.8) * safeRes * safeDyn);
    return {
      quality,
      pixelRatio: targetDpr,
      minDynamicDpr: 0.82,
      shadowsEnabled: !isSoftwareGl,
      shadowMapSize: 2048,
      shadowFrustumHalf: 68,
      shadowUpdateInterval: 2,
      softShadows: true,
      bloomEnabled: !isSoftwareGl,
      bloomBaseStrength: 0.04,
      bloomNightStrength: 0.16,
      bloomThreshold: 1.14,
      bloomRadius: 0.40,
      msaaSamples: 0,
      maxAnisotropy: 12,
      envIntensityBoost: 0.54,
      rimLightIntensity: 0.16,
      toneMappingExposureBase: 0.84,
    };
  }

  // Ultra quality: Crisp up to 2.0x DPR, 2048px PCFSoftShadowMap every frame, cinematic lighting & reflections
  const targetDpr = isSoftwareGl
    ? 0.65
    : Math.max(1.0, Math.min(safeDpr, 2.0) * safeRes * safeDyn);
  return {
    quality: 'ultra',
    pixelRatio: targetDpr,
    minDynamicDpr: 0.88,
    shadowsEnabled: !isSoftwareGl,
    shadowMapSize: 2048,
    shadowFrustumHalf: 82,
    shadowUpdateInterval: 1,
    softShadows: true,
    bloomEnabled: !isSoftwareGl,
    bloomBaseStrength: 0.06,
    bloomNightStrength: 0.18,
    bloomThreshold: 1.10,
    bloomRadius: 0.42,
    msaaSamples: 0,
    maxAnisotropy: 16,
    envIntensityBoost: 0.62,
    rimLightIntensity: 0.20,
    toneMappingExposureBase: 0.86,
  };
}

/**
 * Computes time-of-day aware bloom strength so daytime stays crisp & natural
 * while sunset, twilight, lanterns, train headlights, and hero suit pods glow cinematically.
 */
export function computeDynamicBloomStrength(
  profile: GraphicsQualityProfile,
  nightDarkness: number,
  inInteriorVaultOrMetro: boolean
): number {
  if (!profile.bloomEnabled) return 0;
  if (inInteriorVaultOrMetro) {
    return profile.bloomBaseStrength * 1.35;
  }
  const t = Math.min(1, Math.max(0, nightDarkness));
  return profile.bloomBaseStrength + (profile.bloomNightStrength - profile.bloomBaseStrength) * t;
}
