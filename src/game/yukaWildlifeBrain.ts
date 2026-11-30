import * as YUKA from 'yuka';
import type { WildlifeBehaviorState, WildlifeIslandSpeciesId } from './wildlifeIsland';

/**
 * 7-State Autonomous Wildlife FSM powered by Yuka steering behaviors.
 * REST -> GRAZE -> DRINK -> ROAM -> ALERT -> FLEE -> RETURN_HOME
 */
export type YukaWildlifeStateId =
  | 'REST'
  | 'GRAZE'
  | 'DRINK'
  | 'ROAM'
  | 'ALERT'
  | 'FLEE'
  | 'RETURN_HOME';

export interface YukaWildlifeContext {
  uid: string;
  speciesId: WildlifeIslandSpeciesId;
  isShy: boolean;
  isPredator: boolean;
  isAquatic: boolean;
  baseSpeed: number;
  hearingRadius: number;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  lagoonX: number;
  lagoonZ: number;
  playerX: number;
  playerZ: number;
  playerDist: number;
  playerOnIsland: boolean;
  stateDuration: number;
  stateElapsed: number;
  phase: number;
  currentStateId: YukaWildlifeStateId;
  desiredSpeedScale: number;
  migrating: boolean;
}

class WildlifeAgentEntity extends YUKA.Vehicle {
  public readonly ctx: YukaWildlifeContext;
  public readonly stateMachine: YUKA.StateMachine<WildlifeAgentEntity>;
  public readonly wanderBehavior: YUKA.WanderBehavior;
  public readonly seekBehavior: YUKA.SeekBehavior;
  public readonly fleeBehavior: YUKA.FleeBehavior;
  public readonly arriveBehavior: YUKA.ArriveBehavior;
  public lodAccumulator = 0;

  constructor(ctx: YukaWildlifeContext) {
    super();
    this.ctx = ctx;
    this.maxSpeed = Math.max(0.8, ctx.baseSpeed);
    this.maxForce = Math.max(4.0, ctx.baseSpeed * 2.6);
    this.position.set(ctx.homeX, 0, ctx.homeZ);

    this.wanderBehavior = new YUKA.WanderBehavior(3.2, 5.5, 2.2);
    this.wanderBehavior.active = false;
    this.seekBehavior = new YUKA.SeekBehavior(new YUKA.Vector3(ctx.targetX, 0, ctx.targetZ));
    this.seekBehavior.active = false;
    this.fleeBehavior = new YUKA.FleeBehavior(new YUKA.Vector3(ctx.playerX, 0, ctx.playerZ), 26);
    this.fleeBehavior.active = false;
    this.arriveBehavior = new YUKA.ArriveBehavior(new YUKA.Vector3(ctx.homeX, 0, ctx.homeZ), 3.0, 1.0);
    this.arriveBehavior.active = false;

    this.steering.add(this.wanderBehavior);
    this.steering.add(this.seekBehavior);
    this.steering.add(this.fleeBehavior);
    this.steering.add(this.arriveBehavior);

    this.stateMachine = new YUKA.StateMachine(this);
  }

  public disableAllSteering(): void {
    this.wanderBehavior.active = false;
    this.seekBehavior.active = false;
    this.fleeBehavior.active = false;
    this.arriveBehavior.active = false;
  }
}

function nextDuration(phase: number, base: number, span: number, stepBias: number): number {
  const frac = Math.abs(Math.sin(phase * 1.73 + stepBias * 2.11));
  return base + frac * span;
}

class RestState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'REST';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = nextDuration(entity.ctx.phase, 3.2, 3.8, 1);
    entity.ctx.desiredSpeedScale = 0.08;
    entity.disableAllSteering();
    entity.velocity.multiplyScalar(0.15);
  }
  execute(entity: WildlifeAgentEntity): void {
    if (entity.ctx.playerOnIsland && entity.ctx.playerDist < entity.ctx.hearingRadius) {
      entity.stateMachine.changeTo(entity.ctx.isShy ? 'FLEE' : 'ALERT');
      return;
    }
    if (entity.ctx.migrating) {
      entity.stateMachine.changeTo('ROAM');
      return;
    }
    if (entity.ctx.stateElapsed >= entity.ctx.stateDuration) {
      entity.stateMachine.changeTo('GRAZE');
    }
  }
}

class GrazeState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'GRAZE';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = nextDuration(entity.ctx.phase, 3.5, 4.2, 2);
    entity.ctx.desiredSpeedScale = 0.18;
    entity.disableAllSteering();
    entity.wanderBehavior.active = true;
    entity.maxSpeed = Math.max(0.45, entity.ctx.baseSpeed * 0.22);
  }
  execute(entity: WildlifeAgentEntity): void {
    if (entity.ctx.playerOnIsland && entity.ctx.playerDist < entity.ctx.hearingRadius) {
      entity.stateMachine.changeTo(entity.ctx.isShy ? 'FLEE' : 'ALERT');
      return;
    }
    if (entity.ctx.migrating) {
      entity.stateMachine.changeTo('ROAM');
      return;
    }
    if (entity.ctx.stateElapsed >= entity.ctx.stateDuration) {
      entity.stateMachine.changeTo(entity.ctx.isAquatic ? 'DRINK' : 'ROAM');
    }
  }
}

class DrinkState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'DRINK';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = nextDuration(entity.ctx.phase, 3.0, 3.4, 3);
    entity.ctx.desiredSpeedScale = 0.25;
    entity.disableAllSteering();
    entity.arriveBehavior.target.set(entity.ctx.lagoonX, 0, entity.ctx.lagoonZ);
    entity.arriveBehavior.active = true;
    entity.maxSpeed = Math.max(0.6, entity.ctx.baseSpeed * 0.42);
  }
  execute(entity: WildlifeAgentEntity): void {
    if (entity.ctx.playerOnIsland && entity.ctx.playerDist < entity.ctx.hearingRadius) {
      entity.stateMachine.changeTo(entity.ctx.isShy ? 'FLEE' : 'ALERT');
      return;
    }
    if (entity.ctx.stateElapsed >= entity.ctx.stateDuration) {
      entity.stateMachine.changeTo('ROAM');
    }
  }
}

class RoamState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'ROAM';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = nextDuration(entity.ctx.phase, 4.5, 5.0, 4);
    entity.ctx.desiredSpeedScale = entity.ctx.isPredator ? 0.72 : 1.0;
    entity.disableAllSteering();
    entity.seekBehavior.target.set(entity.ctx.targetX, 0, entity.ctx.targetZ);
    entity.seekBehavior.active = true;
    entity.wanderBehavior.active = true;
    entity.wanderBehavior.weight = 0.35;
    entity.seekBehavior.weight = 1.0;
    entity.maxSpeed = Math.max(1.0, entity.ctx.baseSpeed * entity.ctx.desiredSpeedScale);
  }
  execute(entity: WildlifeAgentEntity): void {
    entity.seekBehavior.target.set(entity.ctx.targetX, 0, entity.ctx.targetZ);
    if (entity.ctx.playerOnIsland && entity.ctx.playerDist < entity.ctx.hearingRadius) {
      entity.stateMachine.changeTo(entity.ctx.isShy ? 'FLEE' : 'ALERT');
      return;
    }
    if (!entity.ctx.migrating && entity.ctx.stateElapsed >= entity.ctx.stateDuration) {
      const distHome = Math.hypot(
        entity.position.x - entity.ctx.homeX,
        entity.position.z - entity.ctx.homeZ
      );
      if (distHome > 42) {
        entity.stateMachine.changeTo('RETURN_HOME');
      } else {
        entity.stateMachine.changeTo(entity.ctx.isPredator ? 'REST' : 'GRAZE');
      }
    }
  }
}

class AlertState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'ALERT';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = 2.6;
    entity.ctx.desiredSpeedScale = entity.ctx.isPredator ? 0.45 : 0.1;
    entity.disableAllSteering();
    if (entity.ctx.isPredator) {
      entity.seekBehavior.target.set(entity.ctx.targetX, 0, entity.ctx.targetZ);
      entity.seekBehavior.active = true;
      entity.maxSpeed = Math.max(0.9, entity.ctx.baseSpeed * 0.55);
    } else {
      entity.velocity.multiplyScalar(0.15);
      entity.maxSpeed = Math.max(0.35, entity.ctx.baseSpeed * 0.15);
    }
  }
  execute(entity: WildlifeAgentEntity): void {
    if (!entity.ctx.playerOnIsland || entity.ctx.playerDist > entity.ctx.hearingRadius * 1.35) {
      entity.stateMachine.changeTo('ROAM');
      return;
    }
    if (entity.ctx.isShy && entity.ctx.playerDist < entity.ctx.hearingRadius * 0.85) {
      entity.stateMachine.changeTo('FLEE');
      return;
    }
    if (entity.ctx.isPredator) {
      entity.seekBehavior.target.set(entity.ctx.targetX, 0, entity.ctx.targetZ);
    }
  }
}

class FleeState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'FLEE';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = 3.2;
    entity.ctx.desiredSpeedScale = 1.52;
    entity.disableAllSteering();
    entity.fleeBehavior.target.set(entity.ctx.playerX, 0, entity.ctx.playerZ);
    entity.fleeBehavior.active = true;
    entity.maxSpeed = Math.max(2.0, entity.ctx.baseSpeed * 1.52);
  }
  execute(entity: WildlifeAgentEntity): void {
    entity.fleeBehavior.target.set(entity.ctx.playerX, 0, entity.ctx.playerZ);
    if (!entity.ctx.playerOnIsland || entity.ctx.playerDist > entity.ctx.hearingRadius * 1.65) {
      entity.stateMachine.changeTo('RETURN_HOME');
    }
  }
}

class ReturnHomeState extends YUKA.State<WildlifeAgentEntity> {
  enter(entity: WildlifeAgentEntity): void {
    entity.ctx.currentStateId = 'RETURN_HOME';
    entity.ctx.stateElapsed = 0;
    entity.ctx.stateDuration = 6.0;
    entity.ctx.desiredSpeedScale = 0.88;
    entity.disableAllSteering();
    entity.arriveBehavior.target.set(entity.ctx.homeX, 0, entity.ctx.homeZ);
    entity.arriveBehavior.active = true;
    entity.maxSpeed = Math.max(1.0, entity.ctx.baseSpeed * 0.88);
  }
  execute(entity: WildlifeAgentEntity): void {
    if (entity.ctx.playerOnIsland && entity.ctx.playerDist < entity.ctx.hearingRadius) {
      entity.stateMachine.changeTo(entity.ctx.isShy ? 'FLEE' : 'ALERT');
      return;
    }
    const distHome = Math.hypot(
      entity.position.x - entity.ctx.homeX,
      entity.position.z - entity.ctx.homeZ
    );
    if (distHome < 6.0 || entity.ctx.stateElapsed >= entity.ctx.stateDuration) {
      entity.stateMachine.changeTo('GRAZE');
    }
  }
}

const SHARED_STATES = {
  REST: new RestState(),
  GRAZE: new GrazeState(),
  DRINK: new DrinkState(),
  ROAM: new RoamState(),
  ALERT: new AlertState(),
  FLEE: new FleeState(),
  RETURN_HOME: new ReturnHomeState(),
} as const;

export type WildlifeLodTier = 0 | 1 | 2;

export function resolveWildlifeLodTier(distanceToPlayer: number): WildlifeLodTier {
  if (distanceToPlayer < 45) return 0; // 60Hz full steering
  if (distanceToPlayer < 110) return 1; // 15Hz medium steering
  return 2; // 3Hz distant low-cost steering
}

export function mapYukaStateToBehavior(
  stateId: YukaWildlifeStateId,
  speciesId: WildlifeIslandSpeciesId,
  isPredator: boolean,
  migrating: boolean
): WildlifeBehaviorState {
  if (migrating && (stateId === 'ROAM' || stateId === 'RETURN_HOME')) {
    return 'migrating';
  }
  switch (stateId) {
    case 'REST':
      return speciesId === 'nile_crocodile' ? 'sunning' : 'grazing';
    case 'GRAZE':
      return isPredator ? 'prowling' : 'grazing';
    case 'DRINK':
      return 'drinking';
    case 'ALERT':
      return 'alert';
    case 'FLEE':
      return 'sprinting';
    case 'RETURN_HOME':
    case 'ROAM':
    default:
      return isPredator ? 'prowling' : 'roaming';
  }
}

export interface YukaStepInput {
  uid: string;
  speciesId: WildlifeIslandSpeciesId;
  x: number;
  z: number;
  heading: number;
  baseSpeed: number;
  isShy: boolean;
  isPredator: boolean;
  isAquatic: boolean;
  homeX: number;
  homeZ: number;
  targetX: number;
  targetZ: number;
  lagoonX: number;
  lagoonZ: number;
  playerX: number;
  playerZ: number;
  playerOnIsland: boolean;
  migrating: boolean;
  phase: number;
  dt: number;
}

export interface YukaStepOutput {
  stateId: YukaWildlifeStateId;
  behavior: WildlifeBehaviorState;
  lodTier: WildlifeLodTier;
  updatedThisTick: boolean;
  vx: number;
  vz: number;
  desiredHeading: number;
  speedScale: number;
}

/**
 * Manages Yuka Steering + 7-State FSM brains for all autonomous wildlife agents with distance-tiered LOD throttling.
 */
export class YukaWildlifeBrainRegistry {
  private readonly agents = new Map<string, WildlifeAgentEntity>();

  public clear(): void {
    this.agents.clear();
  }

  public get size(): number {
    return this.agents.size;
  }

  public getStateId(uid: string): YukaWildlifeStateId | null {
    return this.agents.get(uid)?.ctx.currentStateId ?? null;
  }

  private getOrCreate(input: YukaStepInput): WildlifeAgentEntity {
    let agent = this.agents.get(input.uid);
    if (!agent) {
      const ctx: YukaWildlifeContext = {
        uid: input.uid,
        speciesId: input.speciesId,
        isShy: input.isShy,
        isPredator: input.isPredator,
        isAquatic: input.isAquatic,
        baseSpeed: input.baseSpeed,
        hearingRadius: input.isShy ? 19 : input.isPredator ? 21 : 14.5,
        homeX: input.homeX,
        homeZ: input.homeZ,
        targetX: input.targetX,
        targetZ: input.targetZ,
        lagoonX: input.lagoonX,
        lagoonZ: input.lagoonZ,
        playerX: input.playerX,
        playerZ: input.playerZ,
        playerDist: Math.hypot(input.x - input.playerX, input.z - input.playerZ),
        playerOnIsland: input.playerOnIsland,
        stateDuration: 4.0,
        stateElapsed: 0,
        phase: input.phase,
        currentStateId: 'ROAM',
        desiredSpeedScale: 1.0,
        migrating: input.migrating,
      };
      agent = new WildlifeAgentEntity(ctx);
      agent.position.set(input.x, 0, input.z);
      agent.velocity.set(Math.sin(input.heading) * 0.4, 0, Math.cos(input.heading) * 0.4);
      agent.stateMachine.add('REST', SHARED_STATES.REST);
      agent.stateMachine.add('GRAZE', SHARED_STATES.GRAZE);
      agent.stateMachine.add('DRINK', SHARED_STATES.DRINK);
      agent.stateMachine.add('ROAM', SHARED_STATES.ROAM);
      agent.stateMachine.add('ALERT', SHARED_STATES.ALERT);
      agent.stateMachine.add('FLEE', SHARED_STATES.FLEE);
      agent.stateMachine.add('RETURN_HOME', SHARED_STATES.RETURN_HOME);
      agent.stateMachine.changeTo(input.isAquatic ? 'DRINK' : 'ROAM');
      this.agents.set(input.uid, agent);
    }
    return agent;
  }

  public step(input: YukaStepInput): YukaStepOutput {
    const agent = this.getOrCreate(input);
    const playerDist = Math.hypot(input.x - input.playerX, input.z - input.playerZ);
    const lodTier = resolveWildlifeLodTier(playerDist);

    // Always sync position & world context
    agent.position.set(input.x, 0, input.z);
    agent.ctx.homeX = input.homeX;
    agent.ctx.homeZ = input.homeZ;
    agent.ctx.targetX = input.targetX;
    agent.ctx.targetZ = input.targetZ;
    agent.ctx.lagoonX = input.lagoonX;
    agent.ctx.lagoonZ = input.lagoonZ;
    agent.ctx.playerX = input.playerX;
    agent.ctx.playerZ = input.playerZ;
    agent.ctx.playerDist = playerDist;
    agent.ctx.playerOnIsland = input.playerOnIsland;
    agent.ctx.migrating = input.migrating;

    const minInterval = lodTier === 0 ? 0 : lodTier === 1 ? 1 / 15 : 1 / 3;
    agent.lodAccumulator += input.dt;
    let updatedThisTick = false;

    if (agent.lodAccumulator >= minInterval) {
      const simDt = Math.min(0.25, agent.lodAccumulator);
      agent.lodAccumulator = 0;
      agent.ctx.stateElapsed += simDt;
      agent.stateMachine.update();
      agent.update(simDt);
      updatedThisTick = true;
    }

    const vx = Number.isFinite(agent.velocity.x) ? agent.velocity.x : 0;
    const vz = Number.isFinite(agent.velocity.z) ? agent.velocity.z : 0;
    const speedSq = vx * vx + vz * vz;
    const desiredHeading =
      speedSq > 0.0025 ? Math.atan2(vx, vz) : input.heading;

    return {
      stateId: agent.ctx.currentStateId,
      behavior: mapYukaStateToBehavior(
        agent.ctx.currentStateId,
        input.speciesId,
        input.isPredator,
        input.migrating
      ),
      lodTier,
      updatedThisTick,
      vx,
      vz,
      desiredHeading,
      speedScale: agent.ctx.desiredSpeedScale,
    };
  }
}

export const sharedWildlifeBrainRegistry = new YukaWildlifeBrainRegistry();
