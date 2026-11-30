declare module 'yuka' {
  export class Vector3 {
    x: number;
    y: number;
    z: number;
    constructor(x?: number, y?: number, z?: number);
    set(x: number, y: number, z: number): this;
    copy(v: Vector3): this;
    clone(): Vector3;
    multiplyScalar(s: number): this;
    length(): number;
    squaredLength(): number;
  }

  export class SteeringBehavior {
    active: boolean;
    weight: number;
  }

  export class WanderBehavior extends SteeringBehavior {
    radius: number;
    distance: number;
    jitter: number;
    constructor(radius?: number, distance?: number, jitter?: number);
  }

  export class SeekBehavior extends SteeringBehavior {
    target: Vector3;
    constructor(target?: Vector3);
  }

  export class FleeBehavior extends SteeringBehavior {
    target: Vector3;
    panicDistance: number;
    constructor(target?: Vector3, panicDistance?: number);
  }

  export class ArriveBehavior extends SteeringBehavior {
    target: Vector3;
    deceleration: number;
    tolerance: number;
    constructor(target?: Vector3, deceleration?: number, tolerance?: number);
  }

  export class SteeringManager {
    behaviors: SteeringBehavior[];
    add(behavior: SteeringBehavior): this;
    remove(behavior: SteeringBehavior): this;
    clear(): this;
  }

  export class GameEntity {
    position: Vector3;
    update(delta: number): this;
  }

  export class MovingEntity extends GameEntity {
    velocity: Vector3;
    maxSpeed: number;
    update(delta: number): this;
  }

  export class Vehicle extends MovingEntity {
    maxForce: number;
    steering: SteeringManager;
    constructor();
    update(delta: number): this;
  }

  export class State<T = unknown> {
    enter(owner: T): void;
    execute(owner: T): void;
    exit(owner: T): void;
  }

  export class StateMachine<T = unknown> {
    owner: T;
    currentState: State<T> | null;
    previousState: State<T> | null;
    globalState: State<T> | null;
    states: Map<string, State<T>>;
    constructor(owner: T);
    add(id: string, state: State<T>): this;
    remove(id: string): this;
    get(id: string): State<T> | null;
    changeTo(id: string): this;
    revert(): this;
    update(): this;
  }
}
