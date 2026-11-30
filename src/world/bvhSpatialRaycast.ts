import * as THREE from 'three';
import {
  acceleratedRaycast,
  computeBoundsTree,
  disposeBoundsTree,
  MeshBVH,
} from 'three-mesh-bvh';

let bvhPatched = false;

/**
 * Patches Three.js BufferGeometry and Mesh prototypes once with three-mesh-bvh accelerated raycasting.
 */
export function enableBvhAcceleration(): void {
  if (bvhPatched) return;
  const geomProto = THREE.BufferGeometry.prototype as THREE.BufferGeometry & {
    computeBoundsTree?: typeof computeBoundsTree;
    disposeBoundsTree?: typeof disposeBoundsTree;
  };
  geomProto.computeBoundsTree = computeBoundsTree;
  geomProto.disposeBoundsTree = disposeBoundsTree;
  THREE.Mesh.prototype.raycast = acceleratedRaycast;
  bvhPatched = true;
}

export interface BvhRayHit {
  point: THREE.Vector3;
  distance: number;
  mesh: THREE.Mesh;
}

/**
 * Accelerated static-world BVH raycaster for fast ground height probes and camera wall-clearance checks.
 * Tracks every BufferGeometry whose boundsTree it builds so dispose() leaves zero leaked BVH memory.
 */
export class BvhWorldRaycaster {
  private readonly meshes: THREE.Mesh[] = [];
  private readonly ownedGeometries = new Set<THREE.BufferGeometry>();
  private readonly raycaster = new THREE.Raycaster();
  private readonly _origin = new THREE.Vector3();
  private readonly _dir = new THREE.Vector3();
  private readonly _hits: THREE.Intersection[] = [];

  constructor() {
    enableBvhAcceleration();
    this.raycaster.firstHitOnly = true;
  }

  public get meshCount(): number {
    return this.meshes.length;
  }

  public get boundsTreeCount(): number {
    return this.ownedGeometries.size;
  }

  /**
   * Registers a single mesh or traverses an Object3D subtree, building MeshBVH trees on static meshes.
   */
  public registerObject(root: THREE.Object3D, minTriangles = 12): number {
    let added = 0;
    root.traverse((obj) => {
      if (!(obj instanceof THREE.Mesh)) return;
      if (obj instanceof THREE.InstancedMesh) return;
      const geom = obj.geometry;
      if (!(geom instanceof THREE.BufferGeometry)) return;
      const posAttr = geom.getAttribute('position');
      if (!posAttr || posAttr.count < minTriangles * 3) return;

      const bvhGeom = geom as THREE.BufferGeometry & { boundsTree?: MeshBVH };
      if (!bvhGeom.boundsTree) {
        try {
          bvhGeom.boundsTree = new MeshBVH(geom);
          this.ownedGeometries.add(geom);
        } catch {
          return;
        }
      }
      this.meshes.push(obj);
      added++;
    });
    return added;
  }

  /**
   * Performs a fast BVH-accelerated downward raycast for ground/deck/roof elevation probing.
   */
  public raycastDown(x: number, z: number, startY = 80, maxDistance = 140): BvhRayHit | null {
    if (this.meshes.length === 0) return null;
    this._origin.set(x, startY, z);
    this._dir.set(0, -1, 0);
    this.raycaster.set(this._origin, this._dir);
    this.raycaster.near = 0.05;
    this.raycaster.far = maxDistance;
    this._hits.length = 0;
    this.raycaster.intersectObjects(this.meshes, false, this._hits);
    if (this._hits.length === 0) return null;
    const hit = this._hits[0];
    return {
      point: hit.point.clone(),
      distance: hit.distance,
      mesh: hit.object as THREE.Mesh,
    };
  }

  /**
   * Checks line-of-sight clearance from focus point to desired camera position to avoid wall clipping.
   */
  public raycastCameraClearance(
    focusPoint: THREE.Vector3,
    desiredCameraPos: THREE.Vector3,
    wallPadding = 0.45,
    out?: THREE.Vector3
  ): THREE.Vector3 | null {
    if (this.meshes.length === 0) return null;
    this._dir.subVectors(desiredCameraPos, focusPoint);
    const totalDist = this._dir.length();
    if (totalDist < 0.25) return null;
    this._dir.multiplyScalar(1 / totalDist);

    this.raycaster.set(focusPoint, this._dir);
    this.raycaster.near = 0.15;
    this.raycaster.far = totalDist;
    this._hits.length = 0;
    this.raycaster.intersectObjects(this.meshes, false, this._hits);
    if (this._hits.length === 0) return null;

    const safeDist = Math.max(0.35, this._hits[0].distance - wallPadding);
    const target = out ?? new THREE.Vector3();
    return target.copy(focusPoint).addScaledVector(this._dir, safeDist);
  }

  public dispose(): void {
    for (const geom of this.ownedGeometries) {
      const bvhGeom = geom as THREE.BufferGeometry & {
        boundsTree?: MeshBVH;
        disposeBoundsTree?: () => void;
      };
      if (typeof bvhGeom.disposeBoundsTree === 'function') {
        bvhGeom.disposeBoundsTree();
      } else {
        bvhGeom.boundsTree = undefined;
      }
    }
    this.ownedGeometries.clear();
    this.meshes.length = 0;
    this._hits.length = 0;
  }
}
