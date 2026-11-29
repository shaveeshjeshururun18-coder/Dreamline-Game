import type { WeatherType } from './types';
import type { OceanBiomeId } from './gerstnerOcean';

export interface DynamicClimateState {
  enabled: boolean;
  /** Seconds remaining until the next natural weather transition. */
  nextTransitionInSec: number;
  /** Seconds of user-requested manual hold remaining (pauses auto-changes after user clicks a weather). */
  manualHoldSec: number;
  /** Count of automatic climate shifts completed this session. */
  transitionCount: number;
  /** Deterministic PRNG state for reproducible climate rhythms. */
  seed: number;
}

export interface DynamicClimateStepResult {
  changed: boolean;
  nextWeather: WeatherType;
  notice: string | null;
}

export interface OceanSurfaceClimateOverlay {
  biomeId: OceanBiomeId;
  fogTintHex: number;
  skyTintHex: number;
  sunIntensityMul: number;
  fogDensityMul: number;
  blendStrength: number; // 0 on land -> up to 0.55 over open ocean
}

function nextRand(state: DynamicClimateState): number {
  state.seed = (state.seed * 1664525 + 1013904223) >>> 0;
  return state.seed / 4294967296;
}

export function createInitialDynamicClimateState(seed = 20261128): DynamicClimateState {
  return {
    enabled: true,
    // Enjoy long stretches of clear skies first (~3.5 minutes) before checking for an occasional passing shower
    nextTransitionInSec: 210,
    manualHoldSec: 0,
    transitionCount: 0,
    seed: seed >>> 0,
  };
}

export function notifyManualWeatherPick(
  state: DynamicClimateState,
  holdSeconds = 300
): void {
  state.manualHoldSec = Math.max(0, holdSeconds);
}

export function setDynamicClimateEnabled(
  state: DynamicClimateState,
  enabled: boolean
): void {
  state.enabled = enabled;
  if (enabled) {
    state.manualHoldSec = 0;
    if (state.nextTransitionInSec <= 0 || state.nextTransitionInSec > 320) {
      state.nextTransitionInSec = 180;
    }
  }
}

function pickNextWeatherForContext(
  state: DynamicClimateState,
  currentWeather: WeatherType,
  inOcean: boolean,
  oceanBiome: OceanBiomeId | null
): { weather: WeatherType; durationSec: number; notice: string } {
  const r = nextRand(state);
  const currentlyWet =
    currentWeather === 'rain' ||
    currentWeather === 'heavy_rain' ||
    currentWeather === 'thunderstorm' ||
    currentWeather === 'snow';

  // After a brief shower passes, return to long clear/calm weather (4 to 6.5 minutes dry!)
  if (currentlyWet) {
    if (inOcean && oceanBiome === 'arctic_ice_sea') {
      const next: WeatherType = r < 0.6 ? 'clear' : r < 0.85 ? 'breeze' : 'fog';
      return {
        weather: next,
        durationSec: 220 + Math.round(nextRand(state) * 140),
        notice:
          next === 'fog'
            ? 'Arctic Ice Sea · Passing polar flurry easing into glacial mist'
            : 'Arctic Ice Sea · Crisp clear skies returning over the ice floes',
      };
    }
    const next: WeatherType = r < 0.62 ? 'clear' : r < 0.88 ? 'breeze' : 'cloudy';
    return {
      weather: next,
      durationSec: 240 + Math.round(nextRand(state) * 150),
      notice:
        next === 'clear'
          ? 'Passing rain cleared — bright sunlit skies returning'
          : next === 'breeze'
            ? 'Rain cleared into a fresh sunny breeze'
            : 'Rain easing into calm drifting clouds',
    };
  }

  // Dry weather: stay dry most of the time, and ONLY SOMETIMES bring a brief passing rain/snow shower!
  if (inOcean && oceanBiome === 'arctic_ice_sea') {
    if (r < 0.24) {
      return {
        weather: 'snow',
        durationSec: 28 + Math.round(nextRand(state) * 18),
        notice: 'Arctic Ice Sea · Occasional polar snow flurry drifting across the icebergs',
      };
    }
    if (r < 0.30) {
      return {
        weather: 'rain',
        durationSec: 24 + Math.round(nextRand(state) * 14),
        notice: 'Arctic Ice Sea · Brief cold ocean shower passing through',
      };
    }
    const calm: WeatherType = r < 0.68 ? 'clear' : 'breeze';
    return {
      weather: calm,
      durationSec: 200 + Math.round(nextRand(state) * 120),
      notice: 'Arctic Ice Sea · Crisp sunlit polar air across the ice sea',
    };
  }

  if (inOcean && oceanBiome === 'deep_trench') {
    if (r < 0.22) {
      return {
        weather: 'rain',
        durationSec: 28 + Math.round(nextRand(state) * 16),
        notice: 'Deep-Sea Trench · Occasional sea rain drifting over the abyssal swells',
      };
    }
    if (r < 0.30) {
      return {
        weather: 'heavy_rain',
        durationSec: 24 + Math.round(nextRand(state) * 14),
        notice: 'Deep-Sea Trench · Brief ocean rain squall passing overhead',
      };
    }
    const calm: WeatherType = r < 0.65 ? 'breeze' : 'cloudy';
    return {
      weather: calm,
      durationSec: 195 + Math.round(nextRand(state) * 120),
      notice: 'Deep-Sea Trench · Calm twilight sea breeze over the deep trench',
    };
  }

  if (inOcean && oceanBiome === 'coral_reef') {
    if (r < 0.20) {
      return {
        weather: 'rain',
        durationSec: 26 + Math.round(nextRand(state) * 14),
        notice: 'Coral Reef Sea · Brief warm tropical rain shower over the turquoise reef',
      };
    }
    if (r < 0.25) {
      return {
        weather: 'heavy_rain',
        durationSec: 22 + Math.round(nextRand(state) * 12),
        notice: 'Coral Reef Sea · Quick passing tropical shower over Kadalkarai reef',
      };
    }
    const calm: WeatherType = r < 0.68 ? 'clear' : 'breeze';
    return {
      weather: calm,
      durationSec: 210 + Math.round(nextRand(state) * 130),
      notice: 'Coral Reef Sea · Bright tropical sunshine across the sunlit lagoon',
    };
  }

  // Land / Valley natural climate: mostly clear/pleasant, ONLY SOMETIMES a brief rain shower (~28% chance, 24-44s)
  if (r < 0.20) {
    return {
      weather: 'rain',
      durationSec: 28 + Math.round(nextRand(state) * 16),
      notice: 'Occasional Rain · Gentle passing rainfall arriving across the valley',
    };
  }
  if (r < 0.26) {
    return {
      weather: 'heavy_rain',
      durationSec: 24 + Math.round(nextRand(state) * 14),
      notice: 'Occasional Rain · Brief passing rain shower rolling through',
    };
  }
  if (r < 0.28) {
    return {
      weather: 'thunderstorm',
      durationSec: 20 + Math.round(nextRand(state) * 12),
      notice: 'Occasional Rain · Rare passing thunder shower drifting by',
    };
  }
  const dryNext: WeatherType = r < 0.68 ? 'clear' : r < 0.9 ? 'breeze' : 'cloudy';
  return {
    weather: dryNext,
    durationSec: 210 + Math.round(nextRand(state) * 130),
    notice:
      dryNext === 'clear'
        ? 'Bright sunlit skies stretching over the valley'
        : dryNext === 'breeze'
          ? 'Gentle clear breeze drifting across the hills'
          : 'Soft fair-weather clouds floating overhead',
  };
}

/**
 * Advances the living climate cycle. Periodically brings natural rain climates
 * (and arctic snow flurries over the Arctic Ice Sea) unless disabled or under manual hold.
 */
export function stepDynamicClimate(
  state: DynamicClimateState,
  dt: number,
  currentWeather: WeatherType,
  inOcean: boolean,
  oceanBiome: OceanBiomeId | null
): DynamicClimateStepResult {
  const safeDt = Math.max(0, Math.min(2, dt));
  if (!state.enabled) {
    return { changed: false, nextWeather: currentWeather, notice: null };
  }
  // Never override extreme manual disasters (flood / tsunami / ferocious_rain) while active
  if (
    currentWeather === 'flood' ||
    currentWeather === 'tsunami' ||
    currentWeather === 'ferocious_rain'
  ) {
    return { changed: false, nextWeather: currentWeather, notice: null };
  }

  if (state.manualHoldSec > 0) {
    state.manualHoldSec = Math.max(0, state.manualHoldSec - safeDt);
    return { changed: false, nextWeather: currentWeather, notice: null };
  }

  state.nextTransitionInSec -= safeDt;
  if (state.nextTransitionInSec > 0) {
    return { changed: false, nextWeather: currentWeather, notice: null };
  }

  const pick = pickNextWeatherForContext(state, currentWeather, inOcean, oceanBiome);
  state.nextTransitionInSec = pick.durationSec;
  state.transitionCount += 1;
  return {
    changed: pick.weather !== currentWeather,
    nextWeather: pick.weather,
    notice: pick.notice,
  };
}

/**
 * Computes distinctive above-water atmospheric lighting & fog nuance for each of
 * the 3 climate-specific ocean environments so sailing/flying across them feels unmistakably different.
 */
export function computeOceanSurfaceClimateOverlay(
  inOcean: boolean,
  oceanBiome: OceanBiomeId | null,
  nightDarkness: number
): OceanSurfaceClimateOverlay {
  if (!inOcean || !oceanBiome) {
    return {
      biomeId: 'coral_reef',
      fogTintHex: 0x84a5c2,
      skyTintHex: 0x709ec9,
      sunIntensityMul: 1.0,
      fogDensityMul: 1.0,
      blendStrength: 0,
    };
  }
  const dayFactor = Math.max(0.2, 1 - nightDarkness * 0.78);
  if (oceanBiome === 'coral_reef') {
    return {
      biomeId: 'coral_reef',
      fogTintHex: 0x6dd5d8, // warm tropical aqua horizon
      skyTintHex: 0x5cc9e6,
      sunIntensityMul: 1.0 + 0.1 * dayFactor,
      fogDensityMul: 0.9,
      blendStrength: 0.24 * dayFactor,
    };
  }
  if (oceanBiome === 'deep_trench') {
    return {
      biomeId: 'deep_trench',
      fogTintHex: 0x1c2847, // brooding mysterious abyssal indigo mist
      skyTintHex: 0x26345c,
      sunIntensityMul: 0.76,
      fogDensityMul: 1.38,
      blendStrength: 0.44 * dayFactor,
    };
  }
  // arctic_ice_sea
  return {
    biomeId: 'arctic_ice_sea',
    fogTintHex: 0xb8d9f0, // crisp harsh glacial ice haze
    skyTintHex: 0x9bc8e8,
    sunIntensityMul: 0.9,
    fogDensityMul: 1.24,
    blendStrength: 0.38 * dayFactor,
  };
}
