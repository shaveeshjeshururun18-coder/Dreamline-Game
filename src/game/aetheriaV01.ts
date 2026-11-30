import { groundHeightAt, isWaterAt, walkableHeightWithFloor, WATER_LEVEL } from './terrain';
import {
  stepGenericVehicleVaultTunnel,
  vaultFloorYAt,
} from './homeUndergroundVault';
import { computeLookToFlyVerticalRate } from './lookToFly';

export type AetheriaMode =
  | 'ground'
  | 'transforming_to_flight'
  | 'flight'
  | 'transforming_to_ground'
  | 'submarine';

export type AetheriaFinishId = 'aether' | 'obsidian' | 'sapphire' | 'crimson';

export interface AetheriaFinishSpec {
  id: AetheriaFinishId;
  label: string;
  colorHex: number;
  swatchHex: string;
  accentGlowHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
}

export const AETHERIA_FINISHES: Record<AetheriaFinishId, AetheriaFinishSpec> = {
  aether: {
    id: 'aether',
    label: 'Aether',
    colorHex: 0xcbd5e1,
    swatchHex: '#cbd5e1',
    accentGlowHex: 0x7dd3fc,
    metalness: 0.88,
    roughness: 0.14,
    clearcoat: 1.0,
  },
  obsidian: {
    id: 'obsidian',
    label: 'Obsidian Black',
    colorHex: 0x0e121c,
    swatchHex: '#111827',
    accentGlowHex: 0x818cf8,
    metalness: 0.92,
    roughness: 0.15,
    clearcoat: 1.0,
  },
  sapphire: {
    id: 'sapphire',
    label: 'Sapphire Blue',
    colorHex: 0x1248b8,
    swatchHex: '#2563eb',
    accentGlowHex: 0x38bdf8,
    metalness: 0.86,
    roughness: 0.14,
    clearcoat: 1.0,
  },
  crimson: {
    id: 'crimson',
    label: 'Crimson Red',
    colorHex: 0xb8142c,
    swatchHex: '#e11d48',
    accentGlowHex: 0xff3b5c,
    metalness: 0.84,
    roughness: 0.15,
    clearcoat: 1.0,
  },
};

export const AETHERIA_FINISH_ORDER: readonly AetheriaFinishId[] = [
  'aether',
  'obsidian',
  'sapphire',
  'crimson',
];

/** Signature repeating Red -> Blue -> Black chameleon cycle for AETHERIA V-01 */
export const AETHERIA_RGB_CYCLE_SEQUENCE: readonly AetheriaFinishId[] = [
  'crimson',
  'sapphire',
  'obsidian',
];

/** Full 4-color repeating cycle used when Aether Silver is selected */
export const AETHERIA_FULL_CYCLE_SEQUENCE: readonly AetheriaFinishId[] = [
  'aether',
  'crimson',
  'sapphire',
  'obsidian',
];

/** Car colour holds constant and drastically shifts to the next colour once every 10 minutes (600s) */
export const AETHERIA_COLOR_CHANGE_INTERVAL_SEC = 600;
/** Crisp 1.6-second dramatic chameleon colour morph right at each 10-minute mark */
export const AETHERIA_COLOR_SHIFT_DURATION_SEC = 1.6;

/** Quick speed presets (km/h) for AETHERIA V-01 top-speed selector */
export const AETHERIA_SPEED_PRESETS_KMH = [260, 600, 1200, 2500] as const;

export const AETHERIA_V01_SPAWN = {
  x: -36.5,
  z: 36.2,
  heading: -Math.PI * 0.25,
} as const;

export interface AetheriaDynamicPaintSample {
  colorHex: number;
  accentGlowHex: number;
  metalness: number;
  roughness: number;
  clearcoat: number;
  activeFinishId: AetheriaFinishId;
  swatchHex: string;
}

export interface AetheriaV01State {
  x: number;
  y: number;
  z: number;
  heading: number;
  pitch: number;
  roll: number;
  speed: number; // signed m/s
  speedKmh: number;
  steerAngle: number;
  wheelSpin: number;
  mode: AetheriaMode;
  flightMorph: number; // 0 = ground hypercar, 1 = full VTOL flight config
  doorsOpen: boolean;
  doorProgress: number; // 0..1
  powerOn: boolean;
  braking: boolean;
  propulsionPower: number; // 0..1
  hoverPhase: number;
  altitudeM: number;
  finish: AetheriaFinishId;
  colorCycleActive: boolean;
  colorCyclePhase: number; // smoothly wraps across colorCycleSequence.length
  colorCycleSequence: AetheriaFinishId[];
  colorCycleSpeed: number; // stops per second (1/600 = drastically shifts colour once every 10 minutes)
  onWater: boolean;
  submerged: boolean;
  depthM: number;
  waterWakeIntensity: number;
  topSpeedKmh: number;
  unlimitedSpeed: boolean;
  inVault: boolean;
}

export interface AetheriaV01Input {
  forward: number; // -1..1
  turn: number; // -1..1 (+1 = left, -1 = right)
  ascend: boolean;
  descend: boolean;
  boost: boolean;
  brake: boolean;
  /** Optional camera vertical look pitch (radians, positive = looking up) for Look-to-Fly */
  lookPitchRad?: number;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function lerpHexColor(hexA: number, hexB: number, t: number): number {
  const k = clamp(t, 0, 1);
  const rA = (hexA >> 16) & 0xff;
  const gA = (hexA >> 8) & 0xff;
  const bA = hexA & 0xff;
  const rB = (hexB >> 16) & 0xff;
  const gB = (hexB >> 8) & 0xff;
  const bB = hexB & 0xff;
  const r = Math.round(rA + (rB - rA) * k);
  const g = Math.round(gA + (gB - gA) * k);
  const b = Math.round(bA + (bB - bA) * k);
  return (r << 16) | (g << 8) | b;
}

function hexToCssString(hex: number): string {
  return `#${(hex & 0xffffff).toString(16).padStart(6, '0')}`;
}

export function createInitialAetheriaV01State(): AetheriaV01State {
  const gy = groundHeightAt(AETHERIA_V01_SPAWN.x, AETHERIA_V01_SPAWN.z);
  return {
    x: AETHERIA_V01_SPAWN.x,
    y: gy,
    z: AETHERIA_V01_SPAWN.z,
    heading: AETHERIA_V01_SPAWN.heading,
    pitch: 0,
    roll: 0,
    speed: 0,
    speedKmh: 0,
    steerAngle: 0,
    wheelSpin: 0,
    mode: 'ground',
    flightMorph: 0,
    doorsOpen: false,
    doorProgress: 0,
    powerOn: true,
    braking: false,
    propulsionPower: 0.14,
    hoverPhase: 0,
    altitudeM: 0,
    finish: 'crimson',
    colorCycleActive: true,
    colorCyclePhase: 0,
    colorCycleSequence: [...AETHERIA_RGB_CYCLE_SEQUENCE],
    colorCycleSpeed: 1 / AETHERIA_COLOR_CHANGE_INTERVAL_SEC,
    onWater: false,
    submerged: false,
    depthM: 0,
    waterWakeIntensity: 0,
    topSpeedKmh: 320,
    unlimitedSpeed: false,
    inVault: false,
  };
}

/**
 * Sets a player-defined top speed (in km/h) for AETHERIA V-01 with NO upper cap (minimum 60 km/h).
 */
export function setAetheriaTopSpeedState(
  state: AetheriaV01State,
  topSpeedKmh: number
): { topSpeedKmh: number; unlimitedSpeed: boolean; message: string } {
  const safeKmh = Number.isFinite(topSpeedKmh) ? Math.max(60, Math.round(topSpeedKmh)) : 320;
  state.topSpeedKmh = safeKmh;
  state.unlimitedSpeed = false;
  return {
    topSpeedKmh: safeKmh,
    unlimitedSpeed: false,
    message: `AETHERIA V-01 · Top Speed set to ${safeKmh.toLocaleString()} km/h`,
  };
}

/**
 * Steps AETHERIA V-01 top speed up or down by deltaKmh (minimum 60 km/h, NO upper cap).
 */
export function adjustAetheriaTopSpeedState(
  state: AetheriaV01State,
  deltaKmh: number
): { topSpeedKmh: number; unlimitedSpeed: boolean; message: string } {
  const base = state.topSpeedKmh || 320;
  const nextKmh = Math.max(60, Math.round(base + deltaKmh));
  state.topSpeedKmh = nextKmh;
  state.unlimitedSpeed = false;
  return {
    topSpeedKmh: nextKmh,
    unlimitedSpeed: false,
    message: `AETHERIA V-01 · Top Speed ${deltaKmh >= 0 ? 'increased' : 'set'} to ${nextKmh.toLocaleString()} km/h`,
  };
}

/**
 * Toggles Unlimited Speed mode on AETHERIA V-01 (removes the top-speed limiter across Land, Water & Air).
 */
export function toggleAetheriaUnlimitedSpeedState(
  state: AetheriaV01State,
  forceUnlimited?: boolean
): { unlimitedSpeed: boolean; message: string } {
  const next = typeof forceUnlimited === 'boolean' ? forceUnlimited : !state.unlimitedSpeed;
  state.unlimitedSpeed = next;
  return {
    unlimitedSpeed: next,
    message: next
      ? 'AETHERIA V-01 · UNLIMITED SPEED ENGAGED (No Top Speed Limit across Land, Water & Sky!)'
      : `AETHERIA V-01 · Top Speed Limiter set to ${state.topSpeedKmh.toLocaleString()} km/h`,
  };
}

/**
 * Selects a colour finish and schedules the continuous 10-minute drastic colour shift starting from that colour
 * (Red -> Blue -> Black -> Red, or Aether Silver -> Red -> Blue -> Black -> Silver).
 */
export function selectAetheriaFinishState(
  state: AetheriaV01State,
  finish: AetheriaFinishId
): { message: string } {
  const spec = AETHERIA_FINISHES[finish];
  state.finish = finish;
  state.colorCycleActive = true;
  state.colorCycleSpeed = 1 / AETHERIA_COLOR_CHANGE_INTERVAL_SEC;
  if (finish === 'aether') {
    state.colorCycleSequence = [...AETHERIA_FULL_CYCLE_SEQUENCE];
    state.colorCyclePhase = 0;
    return {
      message: `AETHERIA V-01 · ${spec.label} (Drastically shifts colour once every 10 min)`,
    };
  }
  state.colorCycleSequence = [...AETHERIA_RGB_CYCLE_SEQUENCE];
  const idx = state.colorCycleSequence.indexOf(finish);
  state.colorCyclePhase = idx >= 0 ? idx : 0;
  return {
    message: `AETHERIA V-01 · ${spec.label} (Drastically shifts Red ↔ Blue ↔ Black once every 10 min)`,
  };
}

/**
 * Toggles between automatic 10-minute drastic colour shifting and static finish lock.
 */
export function toggleAetheriaColorCycleState(
  state: AetheriaV01State
): { active: boolean; message: string } {
  state.colorCycleActive = !state.colorCycleActive;
  const spec = AETHERIA_FINISHES[state.finish];
  return {
    active: state.colorCycleActive,
    message: state.colorCycleActive
      ? `AETHERIA V-01 · 10-Minute Drastic Colour Shift ON (Red ↔ Blue ↔ Black)`
      : `AETHERIA V-01 · Colour Locked on ${spec.label}`,
  };
}

/**
 * Returns remaining seconds until the next 10-minute drastic colour shift.
 */
export function getAetheriaNextColorShiftSec(state: AetheriaV01State): number {
  if (!state.colorCycleActive || state.colorCycleSequence.length <= 1 || state.colorCycleSpeed <= 0) {
    return 0;
  }
  const n = state.colorCycleSequence.length;
  const wrapped = ((state.colorCyclePhase % n) + n) % n;
  const frac = wrapped - Math.floor(wrapped);
  return Math.max(0, Math.ceil((1 - frac) / state.colorCycleSpeed));
}

/**
 * Computes the live metallic paint & plasma accent glow for AETHERIA V-01.
 * Holds each vivid colour steadily for the full 10-minute window, then executes a crisp,
 * drastic chameleon morph straight into the next colour in the repeating sequence.
 */
export function sampleAetheriaDynamicPaint(state: AetheriaV01State): AetheriaDynamicPaintSample {
  if (!state.colorCycleActive || state.colorCycleSequence.length <= 1) {
    const spec = AETHERIA_FINISHES[state.finish] ?? AETHERIA_FINISHES.crimson;
    return {
      colorHex: spec.colorHex,
      accentGlowHex: spec.accentGlowHex,
      metalness: spec.metalness,
      roughness: spec.roughness,
      clearcoat: spec.clearcoat,
      activeFinishId: spec.id,
      swatchHex: spec.swatchHex,
    };
  }
  const seq = state.colorCycleSequence;
  const n = seq.length;
  const wrapped = ((state.colorCyclePhase % n) + n) % n;
  const idxA = Math.floor(wrapped) % n;
  const idxB = (idxA + 1) % n;
  const frac = wrapped - Math.floor(wrapped);
  // Hold vivid solid colour for 598.4s, then execute a dramatic 1.6s colour morph at the 10-minute mark
  const shiftFrac = Math.min(
    0.25,
    AETHERIA_COLOR_SHIFT_DURATION_SEC * Math.max(1e-6, state.colorCycleSpeed)
  );
  const holdFrac = 1 - shiftFrac;
  const rawBlend = frac <= holdFrac ? 0 : (frac - holdFrac) / Math.max(1e-6, shiftFrac);
  const blend = rawBlend * rawBlend * (3 - 2 * rawBlend);

  const specA = AETHERIA_FINISHES[seq[idxA]];
  const specB = AETHERIA_FINISHES[seq[idxB]];
  const colorHex = lerpHexColor(specA.colorHex, specB.colorHex, blend);
  const accentGlowHex = lerpHexColor(specA.accentGlowHex, specB.accentGlowHex, blend);

  return {
    colorHex,
    accentGlowHex,
    metalness: specA.metalness + (specB.metalness - specA.metalness) * blend,
    roughness: specA.roughness + (specB.roughness - specA.roughness) * blend,
    clearcoat: specA.clearcoat + (specB.clearcoat - specA.clearcoat) * blend,
    activeFinishId: blend < 0.5 ? specA.id : specB.id,
    swatchHex: hexToCssString(colorHex),
  };
}

/**
 * Initiates smooth mechanical transformation between Ground Hypercar and VTOL Sky Flight.
 */
export function toggleAetheriaFlightModeState(
  state: AetheriaV01State,
  blockFlight = false
): { changed: boolean; message: string } {
  if (
    state.mode === 'ground' ||
    state.mode === 'transforming_to_ground' ||
    state.mode === 'submarine'
  ) {
    if (blockFlight) {
      return {
        changed: false,
        message: 'VTOL Flight requires open sky — exit the Underground Highway to take off!',
      };
    }
    state.powerOn = true;
    state.doorsOpen = false;
    if (state.mode === 'submarine') {
      // Rapidly breach the ocean surface before igniting VTOL thrusters!
      state.y = Math.max(state.y, WATER_LEVEL + 0.35);
      state.submerged = false;
      state.depthM = 0;
    }
    state.mode = 'transforming_to_flight';
    return {
      changed: true,
      message: 'AETHERIA V-01 · Deploying Swept Wings & 90° VTOL Lift Thrusters!',
    };
  }
  state.mode = 'transforming_to_ground';
  return {
    changed: true,
    message: 'AETHERIA V-01 · Reconfiguring for Ground Hyperdrive Mode',
  };
}

/**
 * Engages or surfaces AETHERIA V-01 Submarine Underwater Dive Mode!
 * Works over any deep ocean or lake water; surfaces cleanly back to Amphibious Hydro-Skim.
 */
export function toggleAetheriaSubmarineModeState(
  state: AetheriaV01State
): { changed: boolean; submerged: boolean; message: string } {
  if (state.mode === 'submarine') {
    state.mode = 'ground';
    state.submerged = false;
    state.depthM = 0;
    state.y = Math.max(state.y, WATER_LEVEL + 0.24);
    state.pitch = 0;
    state.roll = 0;
    return {
      changed: true,
      submerged: false,
      message: 'AETHERIA V-01 · Surfacing to Amphibious Hydro-Skim Mode!',
    };
  }

  const seabed = groundHeightAt(state.x, state.z);
  const overDeepWater = isWaterAt(state.x, state.z) && seabed < WATER_LEVEL - 0.55;
  if (!overDeepWater) {
    return {
      changed: false,
      submerged: false,
      message: 'Drive or fly AETHERIA V-01 over ocean or lake water to engage Submarine Dive!',
    };
  }

  state.powerOn = true;
  state.doorsOpen = false;
  state.mode = 'submarine';
  state.submerged = true;
  state.onWater = true;
  const startDiveY = Math.max(seabed + 1.25, WATER_LEVEL - 2.6);
  state.y = Math.min(state.y, startDiveY);
  state.depthM = Math.max(0.5, WATER_LEVEL - state.y);
  state.altitudeM = 0;
  return {
    changed: true,
    submerged: true,
    message: 'AETHERIA V-01 · SUBMARINE DIVE ENGAGED (Space = Surface · Ctrl/C = Dive Deeper)',
  };
}

/**
 * Toggles the animated Dihedral Butterfly Doors (available while stationary on ground).
 */
export function toggleAetheriaDoorsState(state: AetheriaV01State): {
  changed: boolean;
  message: string;
} {
  if (state.mode !== 'ground' || Math.abs(state.speed) > 2.2) {
    return {
      changed: false,
      message: 'Bring AETHERIA V-01 to a stop on ground to open dihedral doors',
    };
  }
  state.doorsOpen = !state.doorsOpen;
  return {
    changed: true,
    message: state.doorsOpen
      ? 'AETHERIA V-01 · Opening Dihedral Canopy Doors'
      : 'AETHERIA V-01 · Closing Dihedral Canopy Doors',
  };
}

/**
 * Advances AETHERIA V-01 dual-mode Ground Hypercar & VTOL Sky Flight physics.
 */
export function stepAetheriaV01(
  state: AetheriaV01State,
  input: AetheriaV01Input,
  dt: number,
  occupied: boolean,
  inUndergroundRoad = false,
  undergroundFloorY = -28.0,
  undergroundCeilingY = -4.0
): { enteredVault: boolean; exitedToSurface: boolean } {
  const safeDt = clamp(dt, 0.001, 0.06);
  let enteredVault = false;
  let exitedToSurface = false;

  // 1. Dihedral butterfly door animation
  const targetDoor = state.doorsOpen && state.mode === 'ground' ? 1 : 0;
  state.doorProgress += (targetDoor - state.doorProgress) * Math.min(1, safeDt * 5.0);

  // Surface floor calculation (supports Underground Road, Secret Vault, Grand Sky Bridge, and Ocean hover)
  const getFloorY = (x: number, z: number, refY: number): number => {
    if (inUndergroundRoad) return undergroundFloorY;
    if (state.inVault) return vaultFloorYAt(x, z);
    const surf = walkableHeightWithFloor(x, z, refY);
    if (isWaterAt(x, z) && surf < WATER_LEVEL + 0.05) {
      return WATER_LEVEL + 0.18;
    }
    return surf;
  };

  // 2. Flight Transformation State Machine (matches AETHERIA V-01 cinematic sequence)
  if (state.mode === 'transforming_to_flight') {
    state.speed *= Math.max(0, 1 - safeDt * 3.2);
    state.flightMorph = Math.min(1, state.flightMorph + safeDt * 0.72);
    if (state.flightMorph > 0.42) {
      state.y += safeDt * 5.2;
    }
    if (state.flightMorph >= 1) {
      state.mode = 'flight';
    }
  } else if (state.mode === 'transforming_to_ground') {
    state.speed *= Math.max(0, 1 - safeDt * 2.8);
    const floorY = getFloorY(state.x, state.z, state.y);
    if (state.y > floorY + 0.35) {
      const descentRate = Math.max(14.0, (state.y - floorY) * 1.35);
      state.y = Math.max(floorY + 0.08, state.y - safeDt * descentRate);
    } else {
      state.y = floorY;
      state.flightMorph = Math.max(0, state.flightMorph - safeDt * 0.85);
      if (state.flightMorph <= 0) {
        state.mode = 'ground';
      }
    }
  }

  // Clamp ascent during flight transformation so AETHERIA V-01 never clips through the Underground Path ceiling
  if (inUndergroundRoad && state.mode === 'transforming_to_flight') {
    state.y = Math.min(undergroundCeilingY - 2.8, state.y);
  }

  const fwd = occupied ? input.forward : 0;
  const turn = occupied ? input.turn : 0;
  const boost = occupied && input.boost;
  const brake = occupied && input.brake;
  state.braking = brake || fwd < -0.1;

  // 3. Driving, Amphibious Hydro-Skim Water Transport & VTOL Flight Kinematics
  if (state.mode === 'ground') {
    if (occupied && state.doorsOpen && Math.abs(fwd) > 0.15) {
      // Auto-close dihedral doors smoothly when driver accelerates
      state.doorsOpen = false;
    }

    // Detect if AETHERIA V-01 is currently gliding over ocean, lake, or river water
    const surfNow =
      !inUndergroundRoad && !state.inVault
        ? walkableHeightWithFloor(state.x, state.z, state.y)
        : 999;
    const isOverWater =
      !inUndergroundRoad &&
      !state.inVault &&
      isWaterAt(state.x, state.z) &&
      surfNow < WATER_LEVEL + 0.08;
    state.onWater = isOverWater;

    // Player-customizable & Unlimited Top Speed for both Ground Hypercar and Amphibious Hydro-Skim Water Transport
    const customTopMs = Math.max(16, (state.topSpeedKmh || 320) / 3.6);
    const waterScale = isOverWater ? 0.88 : 1.0;
    const maxForward = state.unlimitedSpeed
      ? Infinity
      : customTopMs * waterScale * (boost ? 1.25 : 1.0);

    // Scale acceleration smoothly with higher top speeds & unlimited warp thrust
    const speedScale = state.unlimitedSpeed
      ? 1 + Math.abs(state.speed) * 0.018
      : Math.max(1, customTopMs / 62);
    const baseAccel = isOverWater
      ? fwd > 0
        ? boost
          ? 32
          : 22
        : fwd < 0
          ? 18
          : 0
      : fwd > 0
        ? boost
          ? 42
          : 28
        : fwd < 0
          ? 24
          : 0;
    const accel = baseAccel * (fwd > 0 ? speedScale : 1);
    const dragRate = isOverWater ? 1.55 : 2.1;

    if (brake) {
      state.speed *= Math.max(0, 1 - safeDt * (isOverWater ? 4.5 : 5.8));
    } else if (fwd !== 0) {
      state.speed += fwd * accel * safeDt;
    } else {
      state.speed *= Math.max(0, 1 - safeDt * dragRate);
    }
    const maxReverse = isOverWater ? -16 : -20;
    if (state.unlimitedSpeed) {
      if (state.speed < maxReverse) state.speed = maxReverse;
    } else {
      state.speed = clamp(state.speed, maxReverse, maxForward);
    }

    // Steering response scales cleanly on road and engages agile hydro-rudder carving on water
    state.steerAngle += (turn * 0.44 - state.steerAngle) * Math.min(1, safeDt * 8.5);
    if (Math.abs(state.speed) > 0.15) {
      const turnFactor = isOverWater ? 2.35 : 2.1;
      const turnRate =
        state.steerAngle *
        Math.min(turnFactor, Math.abs(state.speed) * (isOverWater ? 0.19 : 0.16)) *
        (state.speed >= 0 ? 1 : -1);
      state.heading += turnRate * safeDt;
    } else if (isOverWater && Math.abs(turn) > 0.05) {
      // Twin hydro-jet thrusters allow smooth in-place pivot steering on water!
      state.heading += turn * 0.95 * safeDt;
    }

    const nextX = state.x + Math.sin(state.heading) * state.speed * safeDt;
    const nextZ = state.z + Math.cos(state.heading) * state.speed * safeDt;

    // World boundary clamp (-920..920)
    state.x = clamp(nextX, -920, 920);
    state.z = clamp(nextZ, -920, 920);

    // Secret Home Underground Vault seamless ramp support
    if (!inUndergroundRoad) {
      const vaultStep = stepGenericVehicleVaultTunnel({
        x: state.x,
        z: state.z,
        heading: state.heading,
        speed: state.speed,
        inVault: state.inVault,
        hatchOpenProgress: 1,
        exitGateProgress: 1,
      });
      state.x = vaultStep.x;
      state.z = vaultStep.z;
      state.inVault = vaultStep.inVault;
      enteredVault = vaultStep.enteredVault;
      exitedToSurface = vaultStep.exitedToSurface;
    }

    // Re-evaluate water state at the new position for instant beach-to-ocean transition
    const nextSurf =
      !inUndergroundRoad && !state.inVault
        ? walkableHeightWithFloor(state.x, state.z, state.y)
        : 999;
    const nextOverWater =
      !inUndergroundRoad &&
      !state.inVault &&
      isWaterAt(state.x, state.z) &&
      nextSurf < WATER_LEVEL + 0.08;
    state.onWater = nextOverWater;

    const floorY = getFloorY(state.x, state.z, state.y);
    if (nextOverWater) {
      // Buoyant hydro-skim wave ride slightly lifted on turquoise water-repulsor cushion
      const waveHeave = Math.sin(state.hoverPhase * 1.45) * 0.075;
      const targetWaterY = WATER_LEVEL + 0.24 + waveHeave;
      state.y += (targetWaterY - state.y) * Math.min(1, safeDt * 10);
      state.altitudeM = 0;

      // Hydro-planing bow lift + sporty marine carving bank roll
      const planingPitch =
        -Math.min(0.085, Math.max(0, state.speed) * 0.0024) +
        Math.cos(state.hoverPhase * 1.15) * 0.014;
      const marineRoll = turn * Math.min(0.11, Math.abs(state.speed) * 0.0034);
      state.pitch += (planingPitch - state.pitch) * Math.min(1, safeDt * 5.5);
      state.roll += (marineRoll - state.roll) * Math.min(1, safeDt * 5.5);
      state.waterWakeIntensity = clamp(0.28 + Math.abs(state.speed) / 36, 0.22, 1.0);
    } else {
      state.y += (floorY - state.y) * Math.min(1, safeDt * 14);
      state.altitudeM = Math.max(0, state.y - floorY);

      // Suspension squat & cornering roll on land
      state.pitch += (-fwd * 0.028 - state.pitch) * Math.min(1, safeDt * 6.5);
      state.roll +=
        (turn * Math.min(0.06, Math.abs(state.speed) * 0.0022) - state.roll) *
        Math.min(1, safeDt * 6.5);
      state.waterWakeIntensity = 0;
    }

    state.submerged = false;
    state.depthM = 0;
    state.wheelSpin += state.speed * safeDt * (nextOverWater ? 1.4 : 2.65);
    const powerDenom = Number.isFinite(maxForward) ? Math.max(36, maxForward) : 120;
    state.propulsionPower = clamp(0.14 + Math.abs(state.speed) / powerDenom, 0.12, 1.0);
  } else if (state.mode === 'submarine') {
    // 4th Mode: Deep-Sea Hydrodynamic Submarine Dive!
    state.doorsOpen = false;
    state.flightMorph = Math.max(0, state.flightMorph - safeDt * 1.4);
    state.onWater = true;
    state.submerged = true;

    const customTopMs = Math.max(14, (state.topSpeedKmh || 320) / 3.6);
    const maxSubSpeed = state.unlimitedSpeed
      ? Infinity
      : Math.max(22, customTopMs * 0.65 * (boost ? 1.25 : 1.0));

    if (brake) {
      state.speed *= Math.max(0, 1 - safeDt * 4.8);
    } else if (state.unlimitedSpeed && fwd > 0) {
      const subAccel = (boost ? 48 : 28) + Math.abs(state.speed) * (boost ? 0.34 : 0.18);
      state.speed += fwd * subAccel * safeDt;
    } else if (fwd !== 0) {
      const targetSpeed = fwd > 0 ? maxSubSpeed * fwd : -14 * Math.abs(fwd);
      state.speed += (targetSpeed - state.speed) * Math.min(1, safeDt * 2.4);
    } else {
      state.speed *= Math.max(0, 1 - safeDt * 1.85);
    }

    state.steerAngle += (turn * 0.48 - state.steerAngle) * Math.min(1, safeDt * 7.5);
    state.heading += turn * (Math.abs(state.speed) > 0.6 ? 1.65 : 1.05) * safeDt;

    // Combine Look-to-Dive camera pitch + Space (ascend) / Ctrl-C (descend)
    const lookRes = computeLookToFlyVerticalRate(input.lookPitchRad, fwd > 0 ? fwd : 0, {
      maxClimbRate: boost ? 14 : 9.5,
      maxDiveRate: boost ? 14 : 9.5,
    });
    let vertSpeed = lookRes.verticalRate * 0.72;
    if (input.ascend) vertSpeed = Math.max(vertSpeed, boost ? 14 : 9.5);
    if (input.descend) vertSpeed = Math.min(vertSpeed, -(boost ? 14 : 9.5));

    const nextX = clamp(state.x + Math.sin(state.heading) * state.speed * safeDt, -920, 920);
    const nextZ = clamp(state.z + Math.cos(state.heading) * state.speed * safeDt, -920, 920);
    state.x = nextX;
    state.z = nextZ;

    const seabed = groundHeightAt(state.x, state.z);
    if (seabed >= WATER_LEVEL - 0.35) {
      // Seamlessly emerge onto beach/land as Ground Hypercar!
      state.mode = 'ground';
      state.submerged = false;
      state.onWater = false;
      state.depthM = 0;
      state.y = Math.max(seabed, WATER_LEVEL + 0.15);
      state.pitch = 0;
      state.roll = 0;
    } else {
      const minSubY = seabed + 1.15;
      const maxSubY = WATER_LEVEL - 0.45;
      const clampedMin = Math.min(minSubY, maxSubY);
      state.y = clamp(state.y + vertSpeed * safeDt, clampedMin, maxSubY);
      state.depthM = Math.max(0.4, WATER_LEVEL - state.y);
      state.altitudeM = 0;

      const targetPitch = clamp(-vertSpeed * 0.032, -0.36, 0.36);
      const targetRoll = -turn * Math.min(0.24, 0.08 + Math.abs(state.speed) * 0.004);
      state.pitch += (targetPitch - state.pitch) * Math.min(1, safeDt * 5.2);
      state.roll += (targetRoll - state.roll) * Math.min(1, safeDt * 5.2);
      state.waterWakeIntensity = clamp(0.35 + Math.abs(state.speed) / 28, 0.3, 1.0);
      state.propulsionPower = clamp(0.3 + Math.abs(state.speed) / 48, 0.25, 1.0);
    }
  } else if (state.mode === 'flight') {
    state.onWater = false;
    state.submerged = false;
    state.depthM = 0;
    state.waterWakeIntensity = 0;
    const customTopMs = Math.max(24, (state.topSpeedKmh || 320) / 3.6);
    const maxCruise = state.unlimitedSpeed
      ? Infinity
      : Math.max(boost ? 92 : 64, customTopMs * (boost ? 1.25 : 1.0));

    if (brake) {
      state.speed *= Math.max(0, 1 - safeDt * 4.2);
    } else if (state.unlimitedSpeed && fwd > 0) {
      const flightAccel = (boost ? 76 : 46) + Math.abs(state.speed) * (boost ? 0.52 : 0.30);
      state.speed += fwd * flightAccel * safeDt;
    } else if (fwd !== 0) {
      const targetSpeed = fwd > 0 ? maxCruise : -20;
      const blend = Math.min(1, safeDt * (boost ? 2.4 : 1.95));
      state.speed += (targetSpeed - state.speed) * blend;
    } else {
      state.speed *= Math.max(0, 1 - safeDt * 1.35);
    }

    state.steerAngle += (turn * 0.48 - state.steerAngle) * Math.min(1, safeDt * 6.5);
    state.heading += turn * 1.55 * safeDt;

    // Combine explicit Space/Shift vertical thrust + Camera-Directed 3D Look-to-Fly!
    const lookRes = computeLookToFlyVerticalRate(input.lookPitchRad, fwd > 0 ? fwd : 0, {
      maxClimbRate: boost ? 28 : 22,
      maxDiveRate: boost ? 26 : 20,
    });
    let vertSpeed = lookRes.verticalRate;
    if (input.ascend) vertSpeed = Math.max(vertSpeed, boost ? 32 : 24);
    if (input.descend) vertSpeed = Math.min(vertSpeed, -(boost ? 32 : 24));

    state.x = clamp(state.x + Math.sin(state.heading) * state.speed * safeDt, -920, 920);
    state.z = clamp(state.z + Math.cos(state.heading) * state.speed * safeDt, -920, 920);

    const floorY = getFloorY(state.x, state.z, state.y);
    const minAlt = inUndergroundRoad
      ? floorY + 1.1
      : state.inVault
        ? floorY + 0.8
        : Math.max(WATER_LEVEL + 1.0, floorY + 1.2);
    const maxAlt = inUndergroundRoad
      ? undergroundCeilingY - 2.6
      : state.inVault
        ? floorY + 16.0
        : 210.0;
    state.y = clamp(state.y + vertSpeed * safeDt, minAlt, maxAlt);
    state.altitudeM = Math.max(0, state.y - floorY);

    // Aerodynamic banking roll & climb/dive pitch
    const targetRoll = -turn * (0.28 + Math.min(0.32, Math.abs(state.speed) * 0.005));
    const targetPitch = clamp(fwd * 0.075 - vertSpeed * 0.012, -0.42, 0.42);
    state.roll += (targetRoll - state.roll) * Math.min(1, safeDt * 4.8);
    state.pitch += (targetPitch - state.pitch) * Math.min(1, safeDt * 4.8);
    const cruiseDenom = Number.isFinite(maxCruise) ? Math.max(64, maxCruise) : 140;
    state.propulsionPower = clamp(
      0.42 + (Math.abs(state.speed) / cruiseDenom) * 0.45 + (Math.abs(vertSpeed) / 30) * 0.25,
      0.38,
      1.0
    );
  } else {
    state.pitch *= Math.max(0, 1 - safeDt * 5);
    state.roll *= Math.max(0, 1 - safeDt * 5);
    state.propulsionPower = clamp(0.28 + state.flightMorph * 0.45, 0.2, 0.85);
  }

  // 4. Advance repeating 10-minute drastic colour shift clock (Red -> Blue -> Black -> Red)
  if (state.colorCycleActive && state.colorCycleSequence.length > 1) {
    const seqLen = state.colorCycleSequence.length;
    const colorDt = Math.max(0, Math.min(dt, AETHERIA_COLOR_CHANGE_INTERVAL_SEC));
    state.colorCyclePhase = (state.colorCyclePhase + colorDt * state.colorCycleSpeed) % seqLen;
    state.finish = sampleAetheriaDynamicPaint(state).activeFinishId;
  }

  state.hoverPhase += safeDt * 2.5;
  state.speedKmh = Math.round(Math.abs(state.speed) * 3.6);

  return { enteredVault, exitedToSurface };
}
