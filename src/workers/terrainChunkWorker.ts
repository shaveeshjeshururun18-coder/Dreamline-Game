import { createSeededNoise2D, sampleDeterministicDetail } from '../game/worldSpatialEngine';

export interface TerrainChunkRequest {
  requestId: number;
  cx: number;
  cz: number;
  chunkSize: number;
  gridResolution: number;
  seed: number;
}

export interface TerrainChunkResult {
  requestId: number;
  cx: number;
  cz: number;
  gridResolution: number;
  heights: Float32Array;
  moisture: Float32Array;
}

/**
 * Pure deterministic chunk elevation & biome moisture generator.
 * Safe to run inside a Web Worker or directly on the main thread / Node tests.
 */
export function computeTerrainChunkBuffers(req: TerrainChunkRequest): TerrainChunkResult {
  const res = Math.max(4, Math.min(65, Math.floor(req.gridResolution)));
  const total = res * res;
  const heights = new Float32Array(total);
  const moisture = new Float32Array(total);
  const elevationNoise = createSeededNoise2D(req.seed);
  const moistureNoise = createSeededNoise2D(req.seed ^ 0x9e3779b9);

  const originX = req.cx * req.chunkSize;
  const originZ = req.cz * req.chunkSize;
  const step = req.chunkSize / (res - 1);

  for (let iz = 0; iz < res; iz++) {
    const wz = originZ + iz * step;
    const rowOffset = iz * res;
    for (let ix = 0; ix < res; ix++) {
      const wx = originX + ix * step;
      heights[rowOffset + ix] = sampleDeterministicDetail(wx, wz, elevationNoise, 3, 0.012);
      moisture[rowOffset + ix] =
        0.5 + 0.5 * sampleDeterministicDetail(wx, wz, moistureNoise, 2, 0.008);
    }
  }

  return {
    requestId: req.requestId,
    cx: req.cx,
    cz: req.cz,
    gridResolution: res,
    heights,
    moisture,
  };
}

// Worker runtime handler (only attaches when executing inside a Web Worker global scope)
const workerSelf =
  typeof self !== 'undefined' && typeof (self as unknown as Worker).postMessage === 'function' && typeof window === 'undefined'
    ? (self as unknown as {
        onmessage: ((ev: MessageEvent<TerrainChunkRequest>) => void) | null;
        postMessage: (msg: TerrainChunkResult, transfer: Transferable[]) => void;
      })
    : null;

if (workerSelf) {
  workerSelf.onmessage = (event: MessageEvent<TerrainChunkRequest>) => {
    const result = computeTerrainChunkBuffers(event.data);
    workerSelf.postMessage(result, [result.heights.buffer, result.moisture.buffer]);
  };
}
