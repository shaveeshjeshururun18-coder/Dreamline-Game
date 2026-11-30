/**
 * Real-Time Bounded Kelvin Boat & Watercraft Wake Disturbance Field
 *
 * Maintains a fixed-size zero-GC ring buffer (MAX_WAKE_STAMPS = 16) of recent
 * moving watercraft stamps (boats, Jet Skis, surfacing submarine, AETHERIA V-01
 * water mode, swimming player) that feed directly into the Gerstner Ocean Shader
 * for crisp V-shaped Kelvin wake waves, perturbed normals, and frothy prop wash.
 */

export const MAX_WAKE_STAMPS = 16;
export const WAKE_LIFETIME_SEC = 5.5;

export interface WakeStamp {
  active: boolean;
  x: number;
  z: number;
  dirX: number;
  dirZ: number;
  age: number;
  strength: number;
  radius: number;
}

interface CraftEmitState {
  lastX: number;
  lastZ: number;
  cooldown: number;
}

export interface WakeSampleCPU {
  heightOffset: number;
  foam: number;
}

export class OceanWakeField {
  public readonly stamps: WakeStamp[];
  private writeCursor = 0;
  private readonly craftTrackers = new Map<string, CraftEmitState>();

  constructor() {
    this.stamps = new Array(MAX_WAKE_STAMPS);
    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      this.stamps[i] = {
        active: false,
        x: 0,
        z: 0,
        dirX: 0,
        dirZ: 1,
        age: WAKE_LIFETIME_SEC,
        strength: 0,
        radius: 3.5,
      };
    }
  }

  public clear(): void {
    this.writeCursor = 0;
    this.craftTrackers.clear();
    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      const s = this.stamps[i];
      s.active = false;
      s.age = WAKE_LIFETIME_SEC;
      s.strength = 0;
    }
  }

  public getActiveCount(): number {
    let count = 0;
    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      if (this.stamps[i].active) count++;
    }
    return count;
  }

  /**
   * Emits a new wake disturbance stamp when a moving watercraft travels past spacing threshold.
   */
  public emitCraftWake(
    craftId: string,
    x: number,
    z: number,
    heading: number,
    speedMps: number,
    hullRadius = 2.8,
    dt = 0.016
  ): boolean {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(speedMps)) {
      return false;
    }
    const absSpeed = Math.abs(speedMps);
    if (absSpeed < 0.85) return false;

    let tracker = this.craftTrackers.get(craftId);
    if (!tracker) {
      tracker = { lastX: x - 10, lastZ: z - 10, cooldown: 0 };
      this.craftTrackers.set(craftId, tracker);
    }

    tracker.cooldown = Math.max(0, tracker.cooldown - dt);
    const movedDist = Math.hypot(x - tracker.lastX, z - tracker.lastZ);
    const minSpacing = Math.max(2.6, hullRadius * 1.15);
    if (movedDist < minSpacing && tracker.cooldown > 0) {
      return false;
    }

    const dirX = Math.sin(heading);
    const dirZ = Math.cos(heading);
    const strength = Math.min(1.0, Math.max(0.18, absSpeed / 14.0));
    const slot = this.stamps[this.writeCursor];
    slot.active = true;
    slot.x = x;
    slot.z = z;
    slot.dirX = dirX;
    slot.dirZ = dirZ;
    slot.age = 0;
    slot.strength = strength;
    slot.radius = Math.max(2.0, Math.min(8.5, hullRadius));

    this.writeCursor = (this.writeCursor + 1) % MAX_WAKE_STAMPS;
    tracker.lastX = x;
    tracker.lastZ = z;
    tracker.cooldown = 0.16;
    return true;
  }

  /**
   * Advances wake age and fades out expired stamps cleanly with zero allocations.
   */
  public step(dt: number): void {
    const safeDt = Math.max(0, Math.min(0.25, dt));
    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      const s = this.stamps[i];
      if (!s.active) continue;
      s.age += safeDt;
      if (s.age >= WAKE_LIFETIME_SEC) {
        s.active = false;
        s.strength = 0;
      }
    }
  }

  /**
   * Writes current wake stamp state into pre-allocated Vector4 uniform arrays for Three.js shaders.
   */
  public syncUniformVectors(
    posVectors: Array<{ set(x: number, y: number, z: number, w: number): unknown }>,
    metaVectors: Array<{ set(x: number, y: number, z: number, w: number): unknown }>
  ): void {
    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      const s = this.stamps[i];
      if (s.active) {
        posVectors[i].set(s.x, s.z, s.dirX, s.dirZ);
        metaVectors[i].set(s.age, s.strength, s.radius, 1.0);
      } else {
        posVectors[i].set(0, 0, 0, 1);
        metaVectors[i].set(WAKE_LIFETIME_SEC, 0, 1, 0);
      }
    }
  }

  /**
   * Deterministic CPU evaluator matching the Gerstner Ocean Shader's Kelvin V-wake waves & foam.
   */
  public evaluateWakeAt(x: number, z: number): WakeSampleCPU {
    let heightOffset = 0;
    let foam = 0;

    for (let i = 0; i < MAX_WAKE_STAMPS; i++) {
      const s = this.stamps[i];
      if (!s.active || s.strength <= 0.001) continue;

      const lifeT = Math.min(1, s.age / WAKE_LIFETIME_SEC);
      const decay = (1 - lifeT) * (1 - lifeT);
      const dx = x - s.x;
      const dz = z - s.z;
      const dist = Math.hypot(dx, dz);
      const expandR = s.radius + s.age * 4.4;
      const maxRange = expandR + 5.0;
      if (dist > maxRange) continue;

      // Project onto craft heading to accentuate Kelvin V-arms (~19.5 deg half-angle) behind stern
      const along = dx * s.dirX + dz * s.dirZ;
      const lateral = Math.abs(-dx * s.dirZ + dz * s.dirX);
      const ringDelta = dist - expandR;
      const ringEnv = Math.exp(-(ringDelta * ringDelta) / (2.4 + s.age * 1.1));
      const vArmBias = along <= 1.2 ? 1.0 + 0.55 * Math.exp(-Math.pow(lateral - Math.abs(along) * 0.36, 2) * 0.25) : 0.45;
      const amp = 0.26 * s.strength * decay * vArmBias;

      heightOffset += Math.sin(ringDelta * 2.15) * ringEnv * amp;
      const propWash = Math.exp(-dist * 0.32) * (1 - Math.min(1, s.age * 0.45));
      foam += (ringEnv * 0.55 + propWash * 0.72) * s.strength * decay;
    }

    return {
      heightOffset: Math.max(-0.45, Math.min(0.45, heightOffset)),
      foam: Math.min(1.0, foam),
    };
  }
}
