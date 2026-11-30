import RBush from 'rbush';
import { createNoise2D, type NoiseFunction2D } from 'simplex-noise';

/**
 * Deterministic Mulberry32 PRNG for reproducible world seeds, biome scattering, and noise fields.
 */
export function createMulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Creates a deterministic 2D Simplex noise function seeded via Mulberry32.
 */
export function createSeededNoise2D(seed: number): NoiseFunction2D {
  return createNoise2D(createMulberry32(seed));
}

/**
 * Multi-octave deterministic FBM detail sampler for terrain micro-relief & biome variation.
 */
export function sampleDeterministicDetail(
  x: number,
  z: number,
  noise2D: NoiseFunction2D,
  octaves = 3,
  baseFreq = 0.015
): number {
  let sum = 0;
  let amp = 0.55;
  let freq = baseFreq;
  let norm = 0;
  for (let i = 0; i < octaves; i++) {
    sum += noise2D(x * freq, z * freq) * amp;
    norm += amp;
    freq *= 2.06;
    amp *= 0.48;
  }
  return norm > 0 ? sum / norm : 0;
}

export interface SpatialRecord<T> {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  x: number;
  z: number;
  radius: number;
  data: T;
}

/**
 * High-speed 2D XZ spatial index powered by RBush (R-Tree).
 * Provides O(log N) range queries for landmarks, interactables, wildlife habitats, and props.
 */
export class WorldSpatialIndex<T> {
  private readonly tree = new RBush<SpatialRecord<T>>(9);
  private count = 0;

  public get size(): number {
    return this.count;
  }

  public clear(): void {
    this.tree.clear();
    this.count = 0;
  }

  public insert(x: number, z: number, radius: number, data: T): void {
    const r = Math.max(0.01, radius);
    this.tree.insert({
      minX: x - r,
      minY: z - r,
      maxX: x + r,
      maxY: z + r,
      x,
      z,
      radius: r,
      data,
    });
    this.count++;
  }

  public loadMany(items: ReadonlyArray<{ x: number; z: number; radius?: number; data: T }>): void {
    const records: SpatialRecord<T>[] = new Array(items.length);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      const r = Math.max(0.01, it.radius ?? 1);
      records[i] = {
        minX: it.x - r,
        minY: it.z - r,
        maxX: it.x + r,
        maxY: it.z + r,
        x: it.x,
        z: it.z,
        radius: r,
        data: it.data,
      };
    }
    this.tree.load(records);
    this.count += records.length;
  }

  public queryBox(minX: number, minZ: number, maxX: number, maxZ: number): T[] {
    const hits = this.tree.search({ minX, minY: minZ, maxX, maxY: maxZ });
    const out: T[] = new Array(hits.length);
    for (let i = 0; i < hits.length; i++) {
      out[i] = hits[i].data;
    }
    return out;
  }

  public queryRadius(x: number, z: number, radius: number): Array<{ data: T; distance: number }> {
    const r = Math.max(0, radius);
    const hits = this.tree.search({
      minX: x - r,
      minY: z - r,
      maxX: x + r,
      maxY: z + r,
    });
    const out: Array<{ data: T; distance: number }> = [];
    const rSq = r * r;
    for (let i = 0; i < hits.length; i++) {
      const rec = hits[i];
      const dx = rec.x - x;
      const dz = rec.z - z;
      const dSq = dx * dx + dz * dz;
      const effR = r + rec.radius;
      if (dSq <= Math.max(rSq, effR * effR)) {
        out.push({ data: rec.data, distance: Math.sqrt(dSq) });
      }
    }
    out.sort((a, b) => a.distance - b.distance);
    return out;
  }

  public nearest(x: number, z: number, maxRadius: number): { data: T; distance: number } | null {
    const hits = this.queryRadius(x, z, maxRadius);
    return hits.length > 0 ? hits[0] : null;
  }
}

export type ChunkLodTier = 'near' | 'mid' | 'far';

export interface ChunkCoord {
  cx: number;
  cz: number;
  key: string;
}

export interface ChunkScheduleUpdate {
  centerKey: string;
  activeChunks: Map<string, ChunkLodTier>;
  toLoad: Array<{ cx: number; cz: number; key: string; lod: ChunkLodTier }>;
  toCancel: string[];
  toEvict: string[];
}

export interface ChunkStreamOptions {
  chunkSize?: number;
  nearRing?: number;
  midRing?: number;
  farRing?: number;
  maxCachedChunks?: number;
}

export function chunkKey(cx: number, cz: number): string {
  return `${cx},${cz}`;
}

/**
 * Deterministic 3-ring LOD chunk streaming scheduler with bounded LRU cache and obsolete-job cancellation.
 */
export class ChunkStreamScheduler {
  public readonly chunkSize: number;
  public readonly nearRing: number;
  public readonly midRing: number;
  public readonly farRing: number;
  public readonly maxCachedChunks: number;

  private readonly loadedOrder = new Map<string, ChunkLodTier>();
  private readonly inFlight = new Map<string, ChunkLodTier>();
  private lastCenterKey = '';

  constructor(options: ChunkStreamOptions = {}) {
    this.chunkSize = options.chunkSize ?? 128;
    this.nearRing = options.nearRing ?? 1;
    this.midRing = options.midRing ?? 2;
    this.farRing = options.farRing ?? 3;
    this.maxCachedChunks = Math.max(16, options.maxCachedChunks ?? 64);
  }

  public worldToChunk(x: number, z: number): ChunkCoord {
    const cx = Math.floor(x / this.chunkSize);
    const cz = Math.floor(z / this.chunkSize);
    return { cx, cz, key: chunkKey(cx, cz) };
  }

  public markLoaded(key: string, lod: ChunkLodTier): void {
    this.inFlight.delete(key);
    this.loadedOrder.delete(key);
    this.loadedOrder.set(key, lod);
  }

  public getCachedCount(): number {
    return this.loadedOrder.size;
  }

  public getInFlightCount(): number {
    return this.inFlight.size;
  }

  public update(playerX: number, playerZ: number): ChunkScheduleUpdate {
    const center = this.worldToChunk(playerX, playerZ);
    const activeChunks = new Map<string, ChunkLodTier>();
    const toLoad: Array<{ cx: number; cz: number; key: string; lod: ChunkLodTier }> = [];

    for (let dz = -this.farRing; dz <= this.farRing; dz++) {
      for (let dx = -this.farRing; dx <= this.farRing; dx++) {
        const cheb = Math.max(Math.abs(dx), Math.abs(dz));
        const lod: ChunkLodTier =
          cheb <= this.nearRing ? 'near' : cheb <= this.midRing ? 'mid' : 'far';
        const cx = center.cx + dx;
        const cz = center.cz + dz;
        const key = chunkKey(cx, cz);
        activeChunks.set(key, lod);

        const loadedLod = this.loadedOrder.get(key);
        if (loadedLod === lod) {
          // Touch LRU entry (re-insert at MRU tail)
          this.loadedOrder.delete(key);
          this.loadedOrder.set(key, lod);
        } else if (this.inFlight.get(key) !== lod) {
          this.inFlight.set(key, lod);
          toLoad.push({ cx, cz, key, lod });
        }
      }
    }

    // Prioritize near chunks first for crisp immediate streaming
    toLoad.sort((a, b) => {
      const da = Math.abs(a.cx - center.cx) + Math.abs(a.cz - center.cz);
      const db = Math.abs(b.cx - center.cx) + Math.abs(b.cz - center.cz);
      return da - db;
    });

    // Cancel obsolete in-flight jobs that fell outside the active horizon
    const toCancel: string[] = [];
    for (const [key] of this.inFlight) {
      if (!activeChunks.has(key)) {
        toCancel.push(key);
        this.inFlight.delete(key);
      }
    }

    // Bounded LRU eviction for cached chunks outside active horizon when over budget
    const toEvict: string[] = [];
    if (this.loadedOrder.size > this.maxCachedChunks) {
      for (const [key] of this.loadedOrder) {
        if (this.loadedOrder.size - toEvict.length <= this.maxCachedChunks) break;
        if (!activeChunks.has(key)) {
          toEvict.push(key);
        }
      }
      for (let i = 0; i < toEvict.length; i++) {
        this.loadedOrder.delete(toEvict[i]);
      }
    }

    this.lastCenterKey = center.key;
    return {
      centerKey: this.lastCenterKey,
      activeChunks,
      toLoad,
      toCancel,
      toEvict,
    };
  }
}
