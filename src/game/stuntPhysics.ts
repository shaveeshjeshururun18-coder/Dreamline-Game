/**
 * 3D Stunt, Launch Ramp, Nitro Boost & Jump Pad Physics Engine
 * Pure, deterministic, allocation-free physics state machine shared by
 * Vega Grand Prix Island, Vaanam Voxel Sky Isles, and open-world vehicles.
 */

export interface StuntPhysicsState {
  boostMultiplier: number; // 1.0 = normal, up to 1.95x
  boostTimer: number; // seconds remaining
  airtimeSec: number;
  isAirborneFromStunt: boolean;
  stuntVerticalVel: number;
  stuntOffsetY: number;
  lastStuntScore: number;
  totalStuntScore: number;
  comboCount: number;
  comboTimer: number;
  activeStuntBanner: string | null;
  bannerTimer: number;
  rampCooldown: number;
  boostCooldown: number;
  jumpPadCooldown: number;
}

export interface StuntPhysicsStepInput {
  dt: number;
  speedKmh: number;
  onBoostPad: boolean;
  boostPadStrength?: number;
  onLaunchRampLip: boolean;
  rampLaunchVy?: number;
  rampName?: string;
  onJumpPad: boolean;
  jumpPadVy?: number;
  jumpPadName?: string;
  gravity?: number;
}

export interface StuntPhysicsStepResult {
  state: StuntPhysicsState;
  triggeredBoost: boolean;
  triggeredLaunch: boolean;
  triggeredJumpPad: boolean;
  landedStuntPoints: number;
  launchVy: number;
}

export function createInitialStuntPhysicsState(): StuntPhysicsState {
  return {
    boostMultiplier: 1.0,
    boostTimer: 0,
    airtimeSec: 0,
    isAirborneFromStunt: false,
    stuntVerticalVel: 0,
    stuntOffsetY: 0,
    lastStuntScore: 0,
    totalStuntScore: 0,
    comboCount: 0,
    comboTimer: 0,
    activeStuntBanner: null,
    bannerTimer: 0,
    rampCooldown: 0,
    boostCooldown: 0,
    jumpPadCooldown: 0,
  };
}

export function stepStuntPhysics(
  prev: StuntPhysicsState,
  input: StuntPhysicsStepInput
): StuntPhysicsStepResult {
  const dt = Math.min(Math.max(input.dt, 0), 0.05);
  const gravity = input.gravity ?? 21.5;

  let boostMultiplier = prev.boostMultiplier;
  let boostTimer = Math.max(0, prev.boostTimer - dt);
  let airtimeSec = prev.airtimeSec;
  let isAirborneFromStunt = prev.isAirborneFromStunt;
  let stuntVerticalVel = prev.stuntVerticalVel;
  let stuntOffsetY = prev.stuntOffsetY;
  let lastStuntScore = prev.lastStuntScore;
  let totalStuntScore = prev.totalStuntScore;
  let comboCount = prev.comboCount;
  let comboTimer = Math.max(0, prev.comboTimer - dt);
  let activeStuntBanner = prev.activeStuntBanner;
  let bannerTimer = Math.max(0, prev.bannerTimer - dt);
  let rampCooldown = Math.max(0, prev.rampCooldown - dt);
  let boostCooldown = Math.max(0, prev.boostCooldown - dt);
  let jumpPadCooldown = Math.max(0, prev.jumpPadCooldown - dt);

  let triggeredBoost = false;
  let triggeredLaunch = false;
  let triggeredJumpPad = false;
  let landedStuntPoints = 0;
  let launchVy = 0;

  if (comboTimer <= 0 && !isAirborneFromStunt) {
    comboCount = 0;
  }

  if (bannerTimer <= 0) {
    activeStuntBanner = null;
  }

  // Nitro Boost Pad trigger
  if (input.onBoostPad && boostCooldown <= 0) {
    const strength = Math.max(1.25, Math.min(1.95, input.boostPadStrength ?? 1.72));
    boostMultiplier = Math.max(boostMultiplier, strength);
    boostTimer = Math.max(boostTimer, 2.4);
    boostCooldown = 0.75;
    triggeredBoost = true;
    comboCount = Math.min(8, comboCount + 1);
    comboTimer = 6.0;
    const boostPts = 120 * comboCount;
    lastStuntScore = boostPts;
    totalStuntScore += boostPts;
    activeStuntBanner = `NITRO SURGE ×${comboCount} (+${boostPts})`;
    bannerTimer = 2.0;
  }

  // Exponential decay of boost multiplier after timer expires
  if (boostTimer <= 0 && boostMultiplier > 1.0) {
    const decay = 1 - Math.exp(-3.4 * dt);
    boostMultiplier = boostMultiplier + (1.0 - boostMultiplier) * decay;
    if (boostMultiplier < 1.01) boostMultiplier = 1.0;
  }

  // Stunt Ramp Launch impulse
  if (input.onLaunchRampLip && rampCooldown <= 0 && !isAirborneFromStunt) {
    const speedFactor = Math.max(0.55, Math.min(1.65, input.speedKmh / 55));
    launchVy = (input.rampLaunchVy ?? 12.2) * speedFactor;
    stuntVerticalVel = launchVy;
    stuntOffsetY = Math.max(stuntOffsetY, 0.25);
    isAirborneFromStunt = true;
    airtimeSec = 0;
    rampCooldown = 1.1;
    triggeredLaunch = true;
    activeStuntBanner = `${input.rampName ?? 'STUNT LAUNCH'}!`;
    bannerTimer = 2.2;
  }

  // Kinetic Jump Pad trigger (Vaanam Sky Isles)
  if (input.onJumpPad && jumpPadCooldown <= 0) {
    launchVy = input.jumpPadVy ?? 15.8;
    stuntVerticalVel = launchVy;
    stuntOffsetY = Math.max(stuntOffsetY, 0.35);
    isAirborneFromStunt = true;
    airtimeSec = 0;
    jumpPadCooldown = 0.85;
    triggeredJumpPad = true;
    activeStuntBanner = `${input.jumpPadName ?? 'SKY JUMP PAD'}!`;
    bannerTimer = 2.0;
  }

  // Integrate airborne parabolic arc
  if (isAirborneFromStunt) {
    airtimeSec += dt;
    stuntVerticalVel -= gravity * dt;
    stuntOffsetY += stuntVerticalVel * dt;

    if (stuntOffsetY <= 0) {
      stuntOffsetY = 0;
      stuntVerticalVel = 0;
      isAirborneFromStunt = false;
      if (airtimeSec >= 0.35) {
        comboCount = Math.min(8, comboCount + 1);
        comboTimer = 6.5;
        landedStuntPoints = Math.round(airtimeSec * 260 * comboCount);
        lastStuntScore = landedStuntPoints;
        totalStuntScore += landedStuntPoints;
        activeStuntBanner = `CLEAN LANDING · ${airtimeSec.toFixed(1)}s AIR ×${comboCount} (+${landedStuntPoints})`;
        bannerTimer = 2.6;
      }
      airtimeSec = 0;
    }
  }

  return {
    state: {
      boostMultiplier,
      boostTimer,
      airtimeSec,
      isAirborneFromStunt,
      stuntVerticalVel,
      stuntOffsetY,
      lastStuntScore,
      totalStuntScore,
      comboCount,
      comboTimer,
      activeStuntBanner,
      bannerTimer,
      rampCooldown,
      boostCooldown,
      jumpPadCooldown,
    },
    triggeredBoost,
    triggeredLaunch,
    triggeredJumpPad,
    landedStuntPoints,
    launchVy,
  };
}
