import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import {
  CREATOR_WORKSHOP_POS,
  type CreatorBlueprint,
  type CreatorBlueprintPart,
  type SpawnedCreationSummary,
} from '../game/creatorStudio';
import {
  computeAutoRiderPlanForVehicle,
  type AutoVehicleCategory,
} from '../game/livingVehicleRiders';
import { groundHeightAt, walkableHeightAt, WATER_LEVEL } from '../game/terrain';
import {
  attachAutoRidersToVehicleGroup,
  type AttachedVehicleRidersHandle,
} from './livingVehicleRiders3D';

interface MountedCreation {
  summary: SpawnedCreationSummary;
  group: THREE.Group;
  mixer: THREE.AnimationMixer | null;
  blueprint?: CreatorBlueprint;
  ridersHandle?: AttachedVehicleRidersHandle;
  vehicleCruise?: {
    category: AutoVehicleCategory;
    anchorX: number;
    anchorY: number;
    anchorZ: number;
    radiusM: number;
    speedMps: number;
    phase: number;
  };
}

export interface CreatorStudioWorldHandle {
  group: THREE.Group;
  spawnBlueprint: (bp: CreatorBlueprint) => SpawnedCreationSummary;
  spawnGlbFromBuffer: (
    buffer: ArrayBuffer,
    fileName: string,
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    targetHeightM: number
  ) => Promise<SpawnedCreationSummary>;
  removeCreation: (id: string) => boolean;
  clearAllCreations: () => void;
  getSummaries: () => SpawnedCreationSummary[];
  getBlueprints: () => CreatorBlueprint[];
  update: (dt: number, elapsed: number) => void;
  dispose: () => void;
}

function disposeObject3D(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      const mesh = obj as THREE.Mesh;
      mesh.geometry?.dispose();
      const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
      for (const m of mats) {
        if (m) m.dispose();
      }
    }
  });
}

function buildCompositePart(part: CreatorBlueprintPart, castShadow: boolean): THREE.Group {
  const partGroup = new THREE.Group();
  partGroup.position.set(part.x, part.y, part.z);
  partGroup.rotation.y = part.rotY ?? 0;

  const baseMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(part.colorHex),
    roughness: part.roughness,
    metalness: part.metalness,
    emissive: part.emissiveHex ? new THREE.Color(part.emissiveHex) : new THREE.Color(0x000000),
    emissiveIntensity: part.emissiveIntensity ?? 0,
  });

  const addMesh = (geo: THREE.BufferGeometry, mat: THREE.Material, px = 0, py = 0, pz = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(px, py, pz);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    partGroup.add(m);
    return m;
  };

  switch (part.kind) {
    case 'cylinder':
      addMesh(new THREE.CylinderGeometry(part.sx * 0.5, part.sx * 0.5, part.sy, 16), baseMat, 0, part.sy * 0.5, 0);
      break;
    case 'sphere':
      addMesh(new THREE.SphereGeometry(0.5, 18, 14), baseMat, 0, part.sy * 0.5, 0).scale.set(part.sx, part.sy, part.sz);
      break;
    case 'cone':
      addMesh(new THREE.ConeGeometry(part.sx * 0.55, part.sy, 12), baseMat, 0, part.sy * 0.5, 0);
      break;
    case 'torus': {
      const m = addMesh(new THREE.TorusGeometry(part.sx * 0.45, Math.max(0.18, part.sy * 0.35), 10, 24), baseMat, 0, part.sy * 0.5, 0);
      m.rotation.x = Math.PI * 0.5;
      break;
    }
    case 'arch': {
      const pillarW = Math.max(0.35, part.sx * 0.16);
      const pillarH = part.sy * 0.78;
      addMesh(new THREE.BoxGeometry(pillarW, pillarH, part.sz), baseMat, -part.sx * 0.5 + pillarW * 0.5, pillarH * 0.5, 0);
      addMesh(new THREE.BoxGeometry(pillarW, pillarH, part.sz), baseMat, part.sx * 0.5 - pillarW * 0.5, pillarH * 0.5, 0);
      addMesh(new THREE.BoxGeometry(part.sx + 0.4, part.sy * 0.22, part.sz * 1.15), baseMat, 0, pillarH + part.sy * 0.11, 0);
      break;
    }
    case 'ramp': {
      const shape = new THREE.Shape();
      const halfL = part.sz * 0.5;
      shape.moveTo(-halfL, 0);
      shape.lineTo(halfL, 0);
      shape.lineTo(halfL, part.sy);
      shape.lineTo(-halfL, 0);
      const geo = new THREE.ExtrudeGeometry(shape, { depth: part.sx, bevelEnabled: false });
      geo.translate(0, 0, -part.sx * 0.5);
      geo.rotateY(-Math.PI * 0.5);
      addMesh(geo, baseMat, 0, 0, 0);
      break;
    }
    case 'lantern': {
      const poleMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.45, metalness: 0.75 });
      const glowMat = new THREE.MeshStandardMaterial({
        color: 0xfef08a,
        emissive: new THREE.Color(part.emissiveHex ?? '#f59e0b'),
        emissiveIntensity: part.emissiveIntensity ?? 1.0,
        roughness: 0.2,
      });
      addMesh(new THREE.CylinderGeometry(0.14, 0.22, part.sy * 0.78, 8), poleMat, 0, part.sy * 0.39, 0);
      addMesh(new THREE.BoxGeometry(part.sx * 0.65, part.sy * 0.24, part.sz * 0.65), glowMat, 0, part.sy * 0.85, 0);
      addMesh(new THREE.ConeGeometry(part.sx * 0.58, part.sy * 0.16, 4), poleMat, 0, part.sy * 1.02, 0);
      break;
    }
    case 'tree': {
      const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.88, metalness: 0.02 });
      addMesh(new THREE.CylinderGeometry(part.sx * 0.1, part.sx * 0.16, part.sy * 0.48, 8), trunkMat, 0, part.sy * 0.24, 0);
      addMesh(new THREE.DodecahedronGeometry(part.sx * 0.52, 1), baseMat, 0, part.sy * 0.64, 0);
      addMesh(new THREE.DodecahedronGeometry(part.sx * 0.38, 1), baseMat, part.sx * 0.24, part.sy * 0.76, part.sz * 0.15);
      break;
    }
    case 'crystal': {
      addMesh(new THREE.OctahedronGeometry(0.5, 0), baseMat, 0, part.sy * 0.5, 0).scale.set(part.sx, part.sy, part.sz);
      const rimMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.7, metalness: 0.3 });
      addMesh(new THREE.CylinderGeometry(part.sx * 0.45, part.sx * 0.62, Math.min(0.65, part.sy * 0.15), 6), rimMat, 0, 0.22, 0);
      break;
    }
    case 'fountain': {
      const waterMat = new THREE.MeshStandardMaterial({
        color: 0x38bdf8,
        emissive: new THREE.Color(part.emissiveHex ?? '#0ea5e9'),
        emissiveIntensity: 0.5,
        roughness: 0.14,
        metalness: 0.1,
      });
      addMesh(new THREE.CylinderGeometry(part.sx * 0.52, part.sx * 0.58, part.sy * 0.35, 16), baseMat, 0, part.sy * 0.175, 0);
      addMesh(new THREE.CylinderGeometry(part.sx * 0.46, part.sx * 0.46, part.sy * 0.12, 16), waterMat, 0, part.sy * 0.34, 0);
      addMesh(new THREE.CylinderGeometry(part.sx * 0.14, part.sx * 0.2, part.sy * 0.75, 10), baseMat, 0, part.sy * 0.52, 0);
      addMesh(new THREE.SphereGeometry(part.sx * 0.18, 12, 10), waterMat, 0, part.sy * 0.95, 0);
      break;
    }
    default:
      addMesh(new THREE.BoxGeometry(part.sx, part.sy, part.sz), baseMat, 0, part.sy * 0.5, 0);
      break;
  }

  return partGroup;
}

export function buildCreatorStudioWorld(isSoftwareGl: boolean): CreatorStudioWorldHandle {
  const group = new THREE.Group();
  group.name = 'DreamlineCreatorStudioWorld';

  const creationsRoot = new THREE.Group();
  creationsRoot.name = 'DynamicUserCreations';
  group.add(creationsRoot);

  const mounted = new Map<string, MountedCreation>();
  const gltfLoader = new GLTFLoader();

  // Build the In-World Creator Workshop Plinth near Central Station (-12, 24)
  const workshop = new THREE.Group();
  const wy = groundHeightAt(CREATOR_WORKSHOP_POS.x, CREATOR_WORKSHOP_POS.z);
  workshop.position.set(CREATOR_WORKSHOP_POS.x, wy, CREATOR_WORKSHOP_POS.z);

  const plinthMat = new THREE.MeshStandardMaterial({ color: 0x262338, roughness: 0.45, metalness: 0.55 });
  const trimMat = new THREE.MeshStandardMaterial({ color: 0xf4be98, roughness: 0.28, metalness: 0.72 });
  const holoMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.9,
    wireframe: true,
  });

  const basePad = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.36, 16), plinthMat);
  basePad.position.y = 0.18;
  const trimRing = new THREE.Mesh(new THREE.TorusGeometry(3.25, 0.09, 8, 28), trimMat);
  trimRing.rotation.x = Math.PI * 0.5;
  trimRing.position.y = 0.38;
  const pedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.85, 1.3, 12), plinthMat);
  pedestal.position.y = 0.95;
  const holoCore = new THREE.Mesh(new THREE.IcosahedronGeometry(0.72, 0), holoMat);
  holoCore.position.y = 2.45;
  workshop.add(basePad, trimRing, pedestal, holoCore);
  group.add(workshop);

  const spawnBlueprint = (bp: CreatorBlueprint): SpawnedCreationSummary => {
    const root = new THREE.Group();
    root.name = `CreatorBlueprint_${bp.id}`;

    const partsHolder = new THREE.Group();
    for (const part of bp.parts) {
      partsHolder.add(buildCompositePart(part, !isSoftwareGl));
    }
    root.add(partsHolder);

    // Measure blueprint bounding box before adding shadow disc so vehicle auto-rider seat math is exact
    const bpBox = new THREE.Box3().setFromObject(partsHolder);
    const bpSize = new THREE.Vector3();
    bpBox.getSize(bpSize);

    const riderPlan = computeAutoRiderPlanForVehicle(
      bpSize.x || 2.1,
      bpSize.y || 1.5,
      bpSize.z || 4.0,
      bp.name,
      bp.description,
      bp.prompt
    );

    // Subtle grounding contact shadow disc (scaled to object footprint)
    const shadowRadius = riderPlan.isVehicle
      ? Math.max(2.2, Math.max(bpSize.x, bpSize.z) * 0.62)
      : 5.5;
    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(shadowRadius, 20),
      new THREE.MeshBasicMaterial({
        color: 0x0b0a14,
        transparent: true,
        opacity: 0.28,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI * 0.5;
    shadowDisc.position.y = 0.03;
    root.add(shadowDisc);

    let ridersHandle: AttachedVehicleRidersHandle | undefined;
    let vehicleCruise: MountedCreation['vehicleCruise'];
    if (riderPlan.isVehicle && riderPlan.seats.length > 0) {
      ridersHandle = attachAutoRidersToVehicleGroup(root, riderPlan, 0.96);
      vehicleCruise = {
        category: riderPlan.category,
        anchorX: bp.anchorX,
        anchorY: bp.anchorY,
        anchorZ: bp.anchorZ,
        radiusM: riderPlan.cruiseLoopRadiusM,
        speedMps: riderPlan.cruiseSpeedMps,
        phase: (mounted.size * 1.37) % (Math.PI * 2),
      };
    }

    root.position.set(bp.anchorX, bp.anchorY, bp.anchorZ);
    creationsRoot.add(root);

    const summary: SpawnedCreationSummary = {
      id: bp.id,
      kind: 'ai_blueprint',
      name: bp.name,
      tamilName: bp.tamilName,
      description:
        ridersHandle && ridersHandle.riderCount > 0
          ? `${bp.description} (${ridersHandle.riderCount} people riding aboard!)`
          : bp.description,
      x: bp.anchorX,
      y: bp.anchorY,
      z: bp.anchorZ,
      partCount: bp.parts.length,
      scale: 1,
      hasAnimation: Boolean(ridersHandle),
      isVehicle: riderPlan.isVehicle,
      riderCount: ridersHandle?.riderCount ?? 0,
      createdAt: bp.createdAt,
    };
    mounted.set(bp.id, {
      summary,
      group: root,
      mixer: null,
      blueprint: bp,
      ridersHandle,
      vehicleCruise,
    });
    return summary;
  };

  const spawnGlbFromBuffer = async (
    buffer: ArrayBuffer,
    fileName: string,
    anchorX: number,
    anchorY: number,
    anchorZ: number,
    targetHeightM: number
  ): Promise<SpawnedCreationSummary> => {
    const gltf = await new Promise<{ scene: THREE.Group; animations: THREE.AnimationClip[] }>(
      (resolve, reject) => {
        gltfLoader.parse(buffer, '', resolve, reject);
      }
    );

    const modelRoot = new THREE.Group();
    const cleanName = fileName.replace(/\.(glb|gltf)$/i, '').slice(0, 42) || 'Custom 3D Model';
    const id = `glb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    modelRoot.name = `GlbModel_${id}`;

    const modelScene = gltf.scene;
    let meshCount = 0;
    modelScene.traverse((child) => {
      if ((child as THREE.Mesh).isMesh) {
        meshCount += 1;
        const mesh = child as THREE.Mesh;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = !isSoftwareGl;
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) {
          if (m && 'envMapIntensity' in m) {
            (m as THREE.MeshStandardMaterial).envMapIntensity = 0.85;
          }
        }
      }
    });

    // Normalize bounding box to targetHeightM & pivot flush at bottom-center
    const box = new THREE.Box3().setFromObject(modelScene);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const safeHeight = Math.max(0.001, size.y || Math.max(size.x, size.z, 1));
    const scaleFactor = Math.max(0.1, Math.min(40, targetHeightM / safeHeight));
    modelScene.scale.setScalar(scaleFactor);
    modelScene.position.set(
      -center.x * scaleFactor,
      -box.min.y * scaleFactor,
      -center.z * scaleFactor
    );

    modelRoot.add(modelScene);

    // Automatically detect if the imported .GLB/.GLTF file is a vehicle and seat lively riders inside it!
    const normX = Math.max(0.8, size.x * scaleFactor);
    const normY = Math.max(0.8, size.y * scaleFactor);
    const normZ = Math.max(1.2, size.z * scaleFactor);
    const riderPlan = computeAutoRiderPlanForVehicle(normX, normY, normZ, cleanName, fileName, '');

    let ridersHandle: AttachedVehicleRidersHandle | undefined;
    let vehicleCruise: MountedCreation['vehicleCruise'];
    if (riderPlan.isVehicle && riderPlan.seats.length > 0) {
      ridersHandle = attachAutoRidersToVehicleGroup(modelRoot, riderPlan, 0.96);
      vehicleCruise = {
        category: riderPlan.category,
        anchorX,
        anchorY,
        anchorZ,
        radiusM: riderPlan.cruiseLoopRadiusM,
        speedMps: riderPlan.cruiseSpeedMps,
        phase: (mounted.size * 1.51) % (Math.PI * 2),
      };
    }

    modelRoot.position.set(anchorX, anchorY, anchorZ);
    creationsRoot.add(modelRoot);

    let mixer: THREE.AnimationMixer | null = null;
    if (gltf.animations && gltf.animations.length > 0) {
      mixer = new THREE.AnimationMixer(modelScene);
      for (const clip of gltf.animations) {
        mixer.clipAction(clip).play();
      }
    }

    const summary: SpawnedCreationSummary = {
      id,
      kind: 'glb_model',
      name: cleanName,
      description:
        ridersHandle && ridersHandle.riderCount > 0
          ? `Imported 3D vehicle (${meshCount} meshes) — ${ridersHandle.riderCount} people riding aboard!`
          : `Imported 3D .GLB model (${meshCount} meshes${mixer ? ', animated' : ''}).`,
      x: anchorX,
      y: anchorY,
      z: anchorZ,
      partCount: Math.max(1, meshCount),
      scale: targetHeightM,
      hasAnimation: Boolean(mixer || ridersHandle),
      isVehicle: riderPlan.isVehicle,
      riderCount: ridersHandle?.riderCount ?? 0,
      createdAt: Date.now(),
    };
    mounted.set(id, { summary, group: modelRoot, mixer, ridersHandle, vehicleCruise });
    return summary;
  };

  const removeCreation = (id: string): boolean => {
    const entry = mounted.get(id);
    if (!entry) return false;
    entry.ridersHandle?.dispose();
    creationsRoot.remove(entry.group);
    disposeObject3D(entry.group);
    mounted.delete(id);
    return true;
  };

  const clearAllCreations = () => {
    for (const entry of mounted.values()) {
      entry.ridersHandle?.dispose();
      creationsRoot.remove(entry.group);
      disposeObject3D(entry.group);
    }
    mounted.clear();
  };

  return {
    group,
    spawnBlueprint,
    spawnGlbFromBuffer,
    removeCreation,
    clearAllCreations,
    getSummaries: () => Array.from(mounted.values()).map((e) => e.summary),
    getBlueprints: () =>
      Array.from(mounted.values())
        .map((e) => e.blueprint)
        .filter((b): b is CreatorBlueprint => Boolean(b)),
    update(dt: number, elapsed: number) {
      const safeDt = Math.min(dt, 0.05);
      holoCore.rotation.y = elapsed * 0.9;
      holoCore.rotation.x = Math.sin(elapsed * 0.7) * 0.35;
      holoCore.position.y = 2.45 + Math.sin(elapsed * 2.2) * 0.16;
      for (const entry of mounted.values()) {
        if (entry.mixer) {
          entry.mixer.update(safeDt);
        }
        if (entry.vehicleCruise) {
          const vc = entry.vehicleCruise;
          const angSpeed = vc.speedMps / Math.max(5, vc.radiusM);
          vc.phase = (vc.phase + angSpeed * safeDt) % (Math.PI * 2);
          const cx = vc.anchorX + Math.cos(vc.phase) * vc.radiusM;
          const cz = vc.anchorZ + Math.sin(vc.phase) * vc.radiusM;
          const dx = -Math.sin(vc.phase) * vc.radiusM;
          const dz = Math.cos(vc.phase) * vc.radiusM;
          const heading = Math.atan2(dx, dz);
          const cy =
            vc.category === 'boat'
              ? Math.max(WATER_LEVEL + 0.06, vc.anchorY) + Math.sin(elapsed * 2.4 + vc.phase) * 0.06
              : Math.max(0.18, walkableHeightAt(cx, cz)) + 0.04;
          entry.group.position.set(cx, cy, cz);
          entry.group.rotation.y = heading;
          if (vc.category === 'boat') {
            entry.group.rotation.z = Math.sin(elapsed * 2.0) * 0.04;
          }
        }
        if (entry.ridersHandle) {
          entry.ridersHandle.update(elapsed, 1.0, elapsed * 6.5);
        }
      }
    },
    dispose() {
      clearAllCreations();
      disposeObject3D(workshop);
    },
  };
}
