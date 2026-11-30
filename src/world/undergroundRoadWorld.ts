import * as THREE from 'three';
import {
  UNDERGROUND_ROAD_CEILING_Y,
  UNDERGROUND_ROAD_FLOOR_Y,
  UNDERGROUND_ROAD_PORTALS,
  UNDERGROUND_ROAD_SEGMENTS,
} from '../game/undergroundRoad';
import {
  UNDERGROUND_JUNCTIONS,
  isPointInsideOtherUndergroundSegment,
} from '../game/undergroundHub';
import { walkableHeightAt } from '../game/terrain';

export interface UndergroundRoadWorld {
  /** Visible on the surface: 5 architectural travertine & brass Tri-Modal (Land · Rail · Air) portals */
  surfacePortalsGroup: THREE.Group;
  /** Visible when driving, riding rail, flying, or walking inside the Luxury Subterranean Boulevard */
  tunnelInteriorGroup: THREE.Group;
  update: (time: number) => void;
  dispose: () => void;
}

function createTunnelSignTexture(
  title: string,
  subtitle: string,
  accentHex = '#fbbf24'
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 768, 160);
  grad.addColorStop(0, '#0f172a');
  grad.addColorStop(0.5, '#1e293b');
  grad.addColorStop(1, '#0f172a');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 768, 160);

  // Double gold/accent architectural frame
  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 6;
  ctx.strokeRect(6, 6, 756, 148);
  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = 2;
  ctx.strokeRect(15, 15, 738, 130);

  ctx.fillStyle = '#fffbeb';
  ctx.font = 'bold 34px system-ui, -apple-system, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(title, 384, 56);

  ctx.fillStyle = accentHex;
  ctx.font = '700 22px system-ui, -apple-system, sans-serif';
  ctx.fillText(subtitle, 384, 112);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTravertineWallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ddd2be';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle horizontal travertine stone courses + warm champagne veining
  const rows = 8;
  const rowH = 512 / rows;
  for (let r = 0; r < rows; r++) {
    const y = r * rowH;
    const tone = r % 2 === 0 ? '#e3d8c5' : '#d6cab4';
    ctx.fillStyle = tone;
    ctx.fillRect(0, y, 512, rowH);

    // Subtle vertical architectural flutes
    for (let x = 0; x < 512; x += 32) {
      ctx.fillStyle = 'rgba(130, 112, 86, 0.08)';
      ctx.fillRect(x, y, 6, rowH);
      ctx.fillStyle = 'rgba(255, 250, 240, 0.14)';
      ctx.fillRect(x + 6, y, 4, rowH);
    }

    // Horizontal course mortar line
    ctx.fillStyle = 'rgba(92, 78, 60, 0.22)';
    ctx.fillRect(0, y, 512, 3);
  }

  // Warm lower dado wainscot band
  ctx.fillStyle = 'rgba(72, 62, 52, 0.18)';
  ctx.fillRect(0, 392, 512, 120);
  ctx.fillStyle = '#c59b52';
  ctx.fillRect(0, 388, 512, 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBoulevardAsphaltTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#1e2532';
  ctx.fillRect(0, 0, 512, 512);

  // Fine satin asphalt aggregate micro-grain
  for (let i = 0; i < 4500; i++) {
    const x = (i * 73) % 512;
    const y = (i * 137) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, y, 2, 2);
  }

  // Crisp double architectural edge striping (warm ivory + champagne)
  ctx.fillStyle = '#f1f5f9';
  ctx.fillRect(28, 0, 8, 512);
  ctx.fillRect(476, 0, 8, 512);
  ctx.fillStyle = '#eab308';
  ctx.fillRect(194, 0, 6, 512);
  ctx.fillRect(312, 0, 6, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTerrazzoWalkwayTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#ebe4d6';
  ctx.fillRect(0, 0, 256, 256);

  // Subtle tile joints
  ctx.strokeStyle = 'rgba(130, 118, 96, 0.25)';
  ctx.lineWidth = 2;
  for (let g = 0; g <= 256; g += 64) {
    ctx.beginPath();
    ctx.moveTo(g, 0);
    ctx.lineTo(g, 256);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, g);
    ctx.lineTo(256, g);
    ctx.stroke();
  }

  // Polished terrazzo stone chips
  const chipColors = ['#b48a4e', '#7c8a99', '#cbd5e1', '#a67c52', '#ffffff'];
  for (let i = 0; i < 320; i++) {
    ctx.fillStyle = chipColors[i % chipColors.length];
    const x = (i * 53) % 250;
    const y = (i * 97) % 250;
    ctx.fillRect(x, y, 4 + (i % 3), 3 + (i % 4));
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createBacklitWaterfallTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, '#67e8f9');
  grad.addColorStop(0.5, '#0ea5e9');
  grad.addColorStop(1, '#38bdf8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 512);

  for (let i = 0; i < 42; i++) {
    const x = (i * 29) % 256;
    const y = (i * 71) % 512;
    const h = 55 + (i % 5) * 26;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,255,255,0.52)' : 'rgba(224,242,254,0.28)';
    ctx.fillRect(x, y, 5 + (i % 4), h);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

/**
 * Builds the redesigned Luxury Architectural Subterranean Boulevard:
 * 1) 5 Monumental Travertine & Brushed-Brass Surface Entry Portals with sakura planters & golden uplighting.
 * 2) The 28m-wide × 24m-tall Subterranean Boulevard Network (y = -28m to -4m):
 *    - Fluted travertine-stone cavern walls with curved champagne-bronze cathedral vault arch ribs
 *    - Overhead luminous skylight oculus lightwells & continuous warm golden architectural cove lighting
 *    - Satin lane-marked asphalt carriageways with glowing sapphire & amber cat's-eye road studs
 *    - Elevated terrazzo-marble pedestrian promenades with tinted glass & brass balustrades
 *    - Dedicated central polished steel rail corridor with emerald trackside guidance
 *    - Illuminated Subterranean Botanical Atrium Alcoves with glowing sakura ferns, crystal pillars & backlit turquoise waterfalls!
 */
export function buildUndergroundRoadWorld(): UndergroundRoadWorld {
  const surfacePortalsGroup = new THREE.Group();
  surfacePortalsGroup.name = 'underground_road_surface_portals';

  const tunnelInteriorGroup = new THREE.Group();
  tunnelInteriorGroup.name = 'underground_road_interior';
  tunnelInteriorGroup.visible = false;

  const disposables: Array<{ dispose: () => void }> = [];
  const track = <T extends { dispose: () => void }>(item: T): T => {
    disposables.push(item);
    return item;
  };

  // Procedural Architectural Textures
  const travertineTex = track(createTravertineWallTexture());
  const asphaltTex = track(createBoulevardAsphaltTexture());
  const terrazzoTex = track(createTerrazzoWalkwayTexture());
  const waterfallTex = track(createBacklitWaterfallTexture());

  // Shared Luxury Architectural PBR Materials
  const asphaltMat = track(
    new THREE.MeshStandardMaterial({
      map: asphaltTex,
      roughness: 0.72,
      metalness: 0.14,
    })
  );
  const travertineMat = track(
    new THREE.MeshStandardMaterial({
      map: travertineTex,
      roughness: 0.68,
      metalness: 0.08,
    })
  );
  const terrazzoMat = track(
    new THREE.MeshStandardMaterial({
      map: terrazzoTex,
      roughness: 0.36,
      metalness: 0.16,
    })
  );
  const darkSlateTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x243042,
      roughness: 0.56,
      metalness: 0.32,
    })
  );
  const vaultCeilingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x2a364a,
      roughness: 0.65,
      metalness: 0.18,
    })
  );
  const brushedBrassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xd4af62,
      roughness: 0.28,
      metalness: 0.82,
    })
  );
  const glassBalustradeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      roughness: 0.12,
      metalness: 0.18,
      transparent: true,
      opacity: 0.34,
    })
  );
  const ballastMat = track(
    new THREE.MeshStandardMaterial({ color: 0x2d3748, roughness: 0.9, metalness: 0.06 })
  );
  const sleeperMat = track(
    new THREE.MeshStandardMaterial({ color: 0x5c4632, roughness: 0.84, metalness: 0.06 })
  );
  const steelRailMat = track(
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.2, metalness: 0.92 })
  );
  const warmCoveLightMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff7ed,
      emissive: 0xf59e0b,
      emissiveIntensity: 1.9,
      roughness: 0.18,
    })
  );
  const skylightDomeMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf0f9ff,
      emissive: 0xbae6fd,
      emissiveIntensity: 2.1,
      roughness: 0.14,
    })
  );
  const catEyeBlueMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x7dd3fc,
      emissive: 0x0ea5e9,
      emissiveIntensity: 2.2,
      roughness: 0.2,
    })
  );
  const catEyeAmberMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfde68a,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.0,
      roughness: 0.2,
    })
  );
  const airRingMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x67e8f9,
      emissive: 0x06b6d4,
      emissiveIntensity: 1.75,
      roughness: 0.2,
      metalness: 0.45,
    })
  );
  const portalBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x86efac,
      emissive: 0x22c55e,
      emissiveIntensity: 1.9,
      roughness: 0.2,
    })
  );
  const exitBeaconMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfef3c7,
      emissive: 0xf59e0b,
      emissiveIntensity: 2.1,
      roughness: 0.2,
    })
  );
  const waterfallMat = track(
    new THREE.MeshStandardMaterial({
      map: waterfallTex,
      emissive: 0x0284c7,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      transparent: true,
      opacity: 0.9,
    })
  );
  const atriumFernMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x22c55e,
      emissive: 0x15803d,
      emissiveIntensity: 0.38,
      roughness: 0.65,
    })
  );
  const atriumBlossomMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0xec4899,
      emissiveIntensity: 0.35,
      roughness: 0.55,
    })
  );
  const crystalPillarMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xa5f3fc,
      emissive: 0x22d3ee,
      emissiveIntensity: 1.4,
      roughness: 0.14,
      metalness: 0.25,
      transparent: true,
      opacity: 0.88,
    })
  );
  const darkVoidMat = track(new THREE.MeshBasicMaterial({ color: 0x09101c }));

  // =========================================================================
  // 1. FIVE MONUMENTAL TRAVERTINE & BRASS SURFACE ENTRY PORTALS
  // =========================================================================
  const surfaceArchGeo = track(new THREE.TorusGeometry(8.2, 0.36, 12, 36, Math.PI));
  const planterShrubGeo = track(new THREE.DodecahedronGeometry(0.95, 1));
  for (const portal of UNDERGROUND_ROAD_PORTALS) {
    const sy = Math.max(0.2, walkableHeightAt(portal.surfaceX, portal.surfaceZ));
    const pGroup = new THREE.Group();
    pGroup.position.set(portal.surfaceX, sy, portal.surfaceZ);
    pGroup.rotation.y = portal.surfaceHeading;

    // Satin asphalt apron + terrazzo side curbs + central rail spur
    const apron = new THREE.Mesh(track(new THREE.BoxGeometry(20.6, 0.24, 16.0)), asphaltMat);
    apron.position.set(0, 0.08, 1.0);
    pGroup.add(apron);

    const railBed = new THREE.Mesh(track(new THREE.BoxGeometry(3.2, 0.28, 16.2)), ballastMat);
    railBed.position.set(0, 0.11, 1.0);
    pGroup.add(railBed);

    for (const rSide of [-0.72, 0.72]) {
      const rail = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.16, 16.2)), steelRailMat);
      rail.position.set(rSide, 0.28, 1.0);
      pGroup.add(rail);
    }

    // Twin fluted travertine & brushed-brass portal piers + entrance cherry-blossom planters
    for (const side of [-1, 1]) {
      const pillar = new THREE.Mesh(track(new THREE.BoxGeometry(2.4, 14.2, 5.6)), travertineMat);
      pillar.position.set(side * 10.1, 7.1, -2.0);
      pGroup.add(pillar);

      const brassBand = new THREE.Mesh(track(new THREE.BoxGeometry(2.62, 0.45, 5.82)), brushedBrassMat);
      brassBand.position.set(side * 10.1, 11.4, -2.0);
      pGroup.add(brassBand);

      const cap = new THREE.Mesh(track(new THREE.BoxGeometry(2.9, 1.0, 6.2)), darkSlateTrimMat);
      cap.position.set(side * 10.1, 14.6, -2.0);
      pGroup.add(cap);

      const stripe = new THREE.Mesh(track(new THREE.BoxGeometry(0.26, 11.8, 0.36)), warmCoveLightMat);
      stripe.position.set(side * 8.82, 6.4, 0.85);
      pGroup.add(stripe);

      // Architectural landscaped wing planter with lush green fern + blossom canopy
      const wingPlanter = new THREE.Mesh(track(new THREE.BoxGeometry(1.5, 1.25, 7.6)), travertineMat);
      wingPlanter.position.set(side * 10.1, 0.62, 4.2);
      pGroup.add(wingPlanter);

      for (const pz of [1.8, 4.2, 6.6]) {
        const shrub = new THREE.Mesh(
          planterShrubGeo,
          pz === 4.2 ? atriumBlossomMat : atriumFernMat
        );
        shrub.position.set(side * 10.1, 1.72, pz);
        shrub.scale.set(0.85, 0.72, 0.85);
        pGroup.add(shrub);
      }
    }

    // Grand travertine cornice beam with brass molding
    const lintel = new THREE.Mesh(track(new THREE.BoxGeometry(23.0, 2.5, 5.8)), travertineMat);
    lintel.position.set(0, 14.4, -2.0);
    pGroup.add(lintel);

    const brassCornice = new THREE.Mesh(track(new THREE.BoxGeometry(23.4, 0.35, 6.1)), brushedBrassMat);
    brassCornice.position.set(0, 13.05, -2.0);
    pGroup.add(brassCornice);

    // Sweeping illuminated arch halo for Land, Rail & Air entry
    const airEntryArch = new THREE.Mesh(surfaceArchGeo, airRingMat);
    airEntryArch.position.set(0, 5.2, 0.88);
    pGroup.add(airEntryArch);

    const mouthVoid = new THREE.Mesh(track(new THREE.BoxGeometry(17.6, 12.8, 2.4)), darkVoidMat);
    mouthVoid.position.set(0, 6.4, -3.4);
    pGroup.add(mouthVoid);

    const signTex = track(
      createTunnelSignTexture(
        'SUBTERRANEAN BOULEVARD · LAND · RAIL · AIR',
        `${portal.regionLabel.toUpperCase()} · SCENIC UNDERGROUND AVENUE`,
        '#fbbf24'
      )
    );
    const signMat = track(new THREE.MeshBasicMaterial({ map: signTex, side: THREE.DoubleSide }));
    const signMesh = new THREE.Mesh(track(new THREE.PlaneGeometry(17.4, 3.2)), signMat);
    signMesh.position.set(0, 14.5, 1.02);
    pGroup.add(signMesh);

    surfacePortalsGroup.add(pGroup);
  }

  // =========================================================================
  // 2. LUXURY ARCHITECTURAL SUBTERRANEAN BOULEVARD (y = -28.0m to -4.0m)
  // =========================================================================
  const floorY = UNDERGROUND_ROAD_FLOOR_Y;
  const ceilY = UNDERGROUND_ROAD_CEILING_Y;
  const wallH = ceilY - floorY; // 24.0m soaring vaulted cavern

  // Warm inviting gallery illumination (bright golden-ivory skylight + warm travertine bounce)
  const hemi = new THREE.HemisphereLight(0xfffbeb, 0x475569, 1.85);
  tunnelInteriorGroup.add(hemi);
  const dir = new THREE.DirectionalLight(0xfff7ed, 1.12);
  dir.position.set(45, 36, 25);
  tunnelInteriorGroup.add(dir);
  const fillDir = new THREE.DirectionalLight(0xbae6fd, 0.55);
  fillDir.position.set(-40, 22, -30);
  tunnelInteriorGroup.add(fillDir);

  const skylightMatrices: THREE.Matrix4[] = [];
  const skylightFrameMatrices: THREE.Matrix4[] = [];
  const vaultArchMatrices: THREE.Matrix4[] = [];
  const catEyeBlueMatrices: THREE.Matrix4[] = [];
  const catEyeAmberMatrices: THREE.Matrix4[] = [];
  const sleeperMatrices: THREE.Matrix4[] = [];
  const airRingMatrices: THREE.Matrix4[] = [];
  const railGuideMatrices: THREE.Matrix4[] = [];
  const fernClusterMatrices: THREE.Matrix4[] = [];
  const blossomClusterMatrices: THREE.Matrix4[] = [];
  const crystalMatrices: THREE.Matrix4[] = [];
  const waterfallMatrices: THREE.Matrix4[] = [];
  const alcoveFrameMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();

  for (const seg of UNDERGROUND_ROAD_SEGMENTS) {
    const dx = seg.x1 - seg.x0;
    const dz = seg.z1 - seg.z0;
    const segRealLen = Math.hypot(dx, dz);
    const len = segRealLen + seg.halfWidth * 1.45;
    const cx = (seg.x0 + seg.x1) * 0.5;
    const cz = (seg.z0 + seg.z1) * 0.5;
    const yaw = Math.atan2(dx, dz);
    const roadW = seg.halfWidth * 2; // 28.0m

    const segGroup = new THREE.Group();
    segGroup.position.set(cx, floorY, cz);
    segGroup.rotation.y = yaw;

    // 28m-wide Satin Lane-Marked Asphalt Carriageway + High Vaulted Ceiling
    const roadDeck = new THREE.Mesh(track(new THREE.BoxGeometry(roadW, 0.4, len)), asphaltMat);
    roadDeck.position.y = -0.2;
    const ceiling = new THREE.Mesh(
      track(new THREE.BoxGeometry(roadW + 2.2, 0.7, len)),
      vaultCeilingMat
    );
    ceiling.position.y = wallH + 0.35;
    segGroup.add(roadDeck, ceiling);

    // Central Polished Steel Rail Spine flanked by brass trim strips
    const railStrip = new THREE.Mesh(track(new THREE.BoxGeometry(3.4, 0.08, len)), ballastMat);
    railStrip.position.set(0, 0.03, 0);
    segGroup.add(railStrip);

    for (const rOff of [-0.72, 0.72]) {
      const railBeam = new THREE.Mesh(track(new THREE.BoxGeometry(0.14, 0.14, len)), steelRailMat);
      railBeam.position.set(rOff, 0.11, 0);
      segGroup.add(railBeam);
    }

    // Fluted Travertine Cavern Walls + Elevated Terrazzo Promenades + Glass & Brass Balustrades
    // Subdivided along each segment so every T-junction & corner is carved 100% OPEN with ZERO blocking walls!
    const perpSegX = Math.cos(yaw);
    const perpSegZ = -Math.sin(yaw);
    const fwdSegX = Math.sin(yaw);
    const fwdSegZ = Math.cos(yaw);
    const wallSpanStart = -len * 0.5;
    const wallPanelStep = 4.0;
    const panelCount = Math.max(2, Math.ceil(len / wallPanelStep));
    const actualPanelLen = len / panelCount;

    for (const side of [-1, 1]) {
      // Collect contiguous runs of panels that do NOT overlap any intersecting corridor
      let runStartIdx = -1;
      const emitRun = (startIdx: number, endIdx: number) => {
        const runPanels = endIdx - startIdx;
        if (runPanels <= 0) return;
        const runLen = runPanels * actualPanelLen;
        const localZ = wallSpanStart + (startIdx + runPanels * 0.5) * actualPanelLen;

        const wall = new THREE.Mesh(track(new THREE.BoxGeometry(0.95, wallH, runLen)), travertineMat);
        wall.position.set(side * (seg.halfWidth + 0.48), wallH * 0.5, localZ);

        const wallBrassRail = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.24, 0.28, runLen)),
          brushedBrassMat
        );
        wallBrassRail.position.set(side * (seg.halfWidth - 0.05), 4.6, localZ);

        const upperCornice = new THREE.Mesh(
          track(new THREE.BoxGeometry(1.45, 1.15, runLen)),
          darkSlateTrimMat
        );
        upperCornice.position.set(side * (seg.halfWidth - 0.45), wallH - 1.1, localZ);

        const coveLight = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.32, 0.36, runLen)),
          warmCoveLightMat
        );
        coveLight.position.set(side * (seg.halfWidth - 1.05), wallH - 1.55, localZ);

        const promenade = new THREE.Mesh(track(new THREE.BoxGeometry(2.3, 0.38, runLen)), terrazzoMat);
        promenade.position.set(side * (seg.halfWidth - 1.15), 0.19, localZ);

        const glassRail = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.08, 1.05, runLen)),
          glassBalustradeMat
        );
        glassRail.position.set(side * (seg.halfWidth - 2.26), 0.92, localZ);

        const brassHandrail = new THREE.Mesh(
          track(new THREE.BoxGeometry(0.14, 0.1, runLen)),
          brushedBrassMat
        );
        brassHandrail.position.set(side * (seg.halfWidth - 2.26), 1.48, localZ);

        segGroup.add(
          wall,
          wallBrassRail,
          upperCornice,
          coveLight,
          promenade,
          glassRail,
          brassHandrail
        );
      };

      for (let pIdx = 0; pIdx < panelCount; pIdx++) {
        const localZ = wallSpanStart + (pIdx + 0.5) * actualPanelLen;
        const sideDist = side * seg.halfWidth;
        const wx = cx + fwdSegX * localZ + perpSegX * sideDist;
        const wz = cz + fwdSegZ * localZ + perpSegZ * sideDist;
        const blockedByOther = isPointInsideOtherUndergroundSegment(wx, wz, seg.id, 1.2);
        if (!blockedByOther) {
          if (runStartIdx < 0) runStartIdx = pIdx;
        } else if (runStartIdx >= 0) {
          emitRun(runStartIdx, pIdx);
          runStartIdx = -1;
        }
      }
      if (runStartIdx >= 0) {
        emitRun(runStartIdx, panelCount);
      }
    }

    tunnelInteriorGroup.add(segGroup);

    const perpX = Math.cos(yaw);
    const perpZ = -Math.sin(yaw);

    // Sculpted Cathedral Vault Arch Ribs + Overhead Luminous Skylight Oculus Lightwells (every 18m)
    const archSteps = Math.max(2, Math.floor(segRealLen / 18));
    for (let s = 0; s <= archSteps; s++) {
      const f = s / archSteps;
      const wx = seg.x0 + dx * f;
      const wz = seg.z0 + dz * f;

      // Sweeping curved brass-and-slate cathedral vault arch spanning the 28m boulevard
      dummy.position.set(wx, floorY + wallH - 12.2, wz);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 0.85, 1);
      dummy.updateMatrix();
      vaultArchMatrices.push(dummy.matrix.clone());

      // Overhead luminous skylight oculus dome + brass frame ring
      dummy.position.set(wx, ceilY - 0.16, wz);
      dummy.rotation.set(Math.PI * 0.5, 0, yaw);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      skylightMatrices.push(dummy.matrix.clone());
      skylightFrameMatrices.push(dummy.matrix.clone());

      // Glowing Cat's-Eye Road Studs (amber along lane centers, sapphire along promenade curbs)
      for (const laneSign of [-1, 1]) {
        dummy.position.set(wx + perpX * (laneSign * 7.2), floorY + 0.05, wz + perpZ * (laneSign * 7.2));
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        catEyeAmberMatrices.push(dummy.matrix.clone());

        dummy.position.set(
          wx + perpX * (laneSign * (seg.halfWidth - 2.55)),
          floorY + 0.06,
          wz + perpZ * (laneSign * (seg.halfWidth - 2.55))
        );
        dummy.updateMatrix();
        catEyeBlueMatrices.push(dummy.matrix.clone());
      }

      // Emerald rail guidance beacons flanking the central steel tracks
      for (const gSign of [-1, 1]) {
        dummy.position.set(wx + perpX * (gSign * 1.95), floorY + 0.08, wz + perpZ * (gSign * 1.95));
        dummy.rotation.set(0, yaw, 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        railGuideMatrices.push(dummy.matrix.clone());
      }
    }

    // Illuminated Subterranean Botanical Atrium Alcoves (every ~42m on alternating/both walls)
    const alcoveSteps = Math.max(1, Math.floor(segRealLen / 42));
    for (let s = 1; s < alcoveSteps; s++) {
      const f = s / alcoveSteps;
      const wx = seg.x0 + dx * f;
      const wz = seg.z0 + dz * f;

      for (const side of [-1, 1]) {
        const wallOffset = side * (seg.halfWidth - 0.42);
        const ax = wx + perpX * wallOffset;
        const az = wz + perpZ * wallOffset;
        // Never place a wall-mounted botanical alcove across an open corridor junction
        if (isPointInsideOtherUndergroundSegment(ax, az, seg.id, 3.8)) {
          continue;
        }

        // Brass recessed frame + backlit shimmering turquoise waterfall panel
        dummy.position.set(ax, floorY + 5.2, az);
        dummy.rotation.set(0, yaw + (side > 0 ? -Math.PI * 0.5 : Math.PI * 0.5), 0);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        waterfallMatrices.push(dummy.matrix.clone());
        alcoveFrameMatrices.push(dummy.matrix.clone());

        // Glowing botanical planter cluster (ferns + sakura blooms + crystal pillars) right on the promenade edge
        const gardenOffset = side * (seg.halfWidth - 1.1);
        const gx = wx + perpX * gardenOffset;
        const gz = wz + perpZ * gardenOffset;

        dummy.position.set(gx, floorY + 1.1, gz);
        dummy.rotation.set(0, yaw + s * 0.8, 0);
        dummy.scale.set(1.05, 0.9, 1.05);
        dummy.updateMatrix();
        fernClusterMatrices.push(dummy.matrix.clone());

        dummy.position.set(gx + Math.sin(yaw) * 2.1, floorY + 1.95, gz + Math.cos(yaw) * 2.1);
        dummy.rotation.set(0, yaw + s * 1.1, 0);
        dummy.scale.set(0.95, 0.95, 0.95);
        dummy.updateMatrix();
        blossomClusterMatrices.push(dummy.matrix.clone());

        dummy.position.set(gx - Math.sin(yaw) * 2.0, floorY + 1.65, gz - Math.cos(yaw) * 2.0);
        dummy.rotation.set(0.08 * side, yaw, -0.06 * side);
        dummy.scale.set(1, 1, 1);
        dummy.updateMatrix();
        crystalMatrices.push(dummy.matrix.clone());
      }
    }

    // Instanced railway sleepers spaced every 2.4m along central rail spine
    const sleeperSteps = Math.max(2, Math.floor(segRealLen / 2.4));
    for (let s = 0; s <= sleeperSteps; s++) {
      const f = s / sleeperSteps;
      dummy.position.set(seg.x0 + dx * f, floorY + 0.07, seg.z0 + dz * f);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      sleeperMatrices.push(dummy.matrix.clone());
    }

    // Sleek glowing cyan Aerial Flight Corridor Guide Rings spaced every 32m overhead
    const ringSteps = Math.max(1, Math.floor(segRealLen / 32));
    for (let s = 1; s < ringSteps; s++) {
      const f = s / ringSteps;
      dummy.position.set(seg.x0 + dx * f, floorY + 13.8, seg.z0 + dz * f);
      dummy.rotation.set(0, yaw, 0);
      dummy.scale.set(1, 1, 1);
      dummy.updateMatrix();
      airRingMatrices.push(dummy.matrix.clone());
    }
  }

  const makeInstanced = (
    geo: THREE.BufferGeometry,
    mat: THREE.Material,
    matrices: THREE.Matrix4[]
  ): THREE.InstancedMesh | null => {
    if (matrices.length === 0) return null;
    const mesh = new THREE.InstancedMesh(geo, mat, matrices.length);
    matrices.forEach((m, i) => mesh.setMatrixAt(i, m));
    mesh.instanceMatrix.needsUpdate = true;
    mesh.computeBoundingSphere();
    return mesh;
  };

  const instancedMeshes = [
    makeInstanced(
      track(new THREE.TorusGeometry(14.1, 0.42, 8, 28, Math.PI)),
      brushedBrassMat,
      vaultArchMatrices
    ),
    makeInstanced(
      track(new THREE.CircleGeometry(3.4, 20)),
      skylightDomeMat,
      skylightMatrices
    ),
    makeInstanced(
      track(new THREE.TorusGeometry(3.52, 0.2, 8, 24)),
      brushedBrassMat,
      skylightFrameMatrices
    ),
    makeInstanced(
      track(new THREE.BoxGeometry(0.32, 0.07, 1.35)),
      catEyeAmberMat,
      catEyeAmberMatrices
    ),
    makeInstanced(
      track(new THREE.BoxGeometry(0.26, 0.08, 1.05)),
      catEyeBlueMat,
      catEyeBlueMatrices
    ),
    makeInstanced(
      track(new THREE.BoxGeometry(2.55, 0.08, 0.34)),
      sleeperMat,
      sleeperMatrices
    ),
    makeInstanced(
      track(new THREE.BoxGeometry(0.18, 0.12, 2.2)),
      portalBeaconMat,
      railGuideMatrices
    ),
    makeInstanced(
      track(new THREE.TorusGeometry(6.8, 0.2, 10, 28)),
      airRingMat,
      airRingMatrices
    ),
    makeInstanced(
      track(new THREE.PlaneGeometry(5.6, 8.2)),
      waterfallMat,
      waterfallMatrices
    ),
    makeInstanced(
      track(new THREE.BoxGeometry(6.1, 8.7, 0.24)),
      brushedBrassMat,
      alcoveFrameMatrices
    ),
    makeInstanced(
      track(new THREE.DodecahedronGeometry(1.15, 1)),
      atriumFernMat,
      fernClusterMatrices
    ),
    makeInstanced(
      track(new THREE.DodecahedronGeometry(1.05, 1)),
      atriumBlossomMat,
      blossomClusterMatrices
    ),
    makeInstanced(
      track(new THREE.OctahedronGeometry(0.75, 0)),
      crystalPillarMat,
      crystalMatrices
    ),
  ];

  for (const inst of instancedMeshes) {
    if (inst) tunnelInteriorGroup.add(inst);
  }

  // Tall 14.5m Illuminated Golden Brass Exit Portal Arches at all 5 Biome Hubs
  const exitRingGeo = track(new THREE.TorusGeometry(6.8, 0.28, 10, 28, Math.PI));
  for (const portal of UNDERGROUND_ROAD_PORTALS) {
    const exitGroup = new THREE.Group();
    exitGroup.position.set(portal.undergroundX, floorY, portal.undergroundZ);
    exitGroup.rotation.y = portal.undergroundHeading;

    for (const side of [-1, 1]) {
      const post = new THREE.Mesh(track(new THREE.BoxGeometry(1.1, 14.0, 1.1)), brushedBrassMat);
      post.position.set(side * 8.8, 7.0, 0);
      const glowStrip = new THREE.Mesh(track(new THREE.BoxGeometry(0.32, 13.0, 1.2)), exitBeaconMat);
      glowStrip.position.set(side * 8.35, 6.8, 0);
      exitGroup.add(post, glowStrip);
    }
    const bar = new THREE.Mesh(track(new THREE.BoxGeometry(18.8, 1.0, 1.1)), brushedBrassMat);
    bar.position.set(0, 14.0, 0);
    exitGroup.add(bar);

    const exitAirRing = new THREE.Mesh(exitRingGeo, exitBeaconMat);
    exitAirRing.position.set(0, 7.2, 0.18);
    exitGroup.add(exitAirRing);

    const exitTex = track(
      createTunnelSignTexture(
        `EXIT TO ${portal.regionLabel.toUpperCase()}`,
        'DRIVE, RAIL OR FLY THROUGH GOLDEN ARCH · OR PRESS E',
        '#fbbf24'
      )
    );
    const exitSign = new THREE.Mesh(
      track(new THREE.PlaneGeometry(15.2, 2.9)),
      track(new THREE.MeshBasicMaterial({ map: exitTex, side: THREE.DoubleSide }))
    );
    exitSign.position.set(0, 11.4, 0.62);
    exitGroup.add(exitSign);

    // Solid architectural travertine end-cap bulkhead wall behind every portal so zero tunnel ends open into void
    const bulkheadZ = portal.id === 'sky_bridge_coast' ? -13.6 : -8.2;
    const bulkheadWall = new THREE.Mesh(
      track(new THREE.BoxGeometry(31.2, wallH + 1.2, 1.4)),
      travertineMat
    );
    bulkheadWall.position.set(0, wallH * 0.5, bulkheadZ);
    const bulkheadMouth = new THREE.Mesh(
      track(new THREE.BoxGeometry(17.6, 13.4, 0.45)),
      darkVoidMat
    );
    bulkheadMouth.position.set(0, 6.7, bulkheadZ + 0.78);
    const bulkheadBrassFrame = new THREE.Mesh(
      track(new THREE.BoxGeometry(18.6, 0.45, 0.55)),
      brushedBrassMat
    );
    bulkheadBrassFrame.position.set(0, 13.5, bulkheadZ + 0.8);
    exitGroup.add(bulkheadWall, bulkheadMouth, bulkheadBrassFrame);

    tunnelInteriorGroup.add(exitGroup);
  }

  // Illuminated Grand Open-Span Junction Rotundas & Directional Wayfinding Gantries at ALL 5 Intersections
  const medallionOuterGeo = track(new THREE.RingGeometry(8.8, 9.6, 40));
  const medallionInnerGeo = track(new THREE.RingGeometry(4.4, 4.85, 32));
  const ceilingOculusGeo = track(new THREE.CircleGeometry(6.8, 32));
  for (const jct of UNDERGROUND_JUNCTIONS) {
    const jGroup = new THREE.Group();
    jGroup.position.set(jct.x, floorY, jct.z);

    const outerRing = new THREE.Mesh(medallionOuterGeo, brushedBrassMat);
    outerRing.rotation.x = -Math.PI * 0.5;
    outerRing.position.y = 0.05;
    const innerRing = new THREE.Mesh(medallionInnerGeo, catEyeBlueMat);
    innerRing.rotation.x = -Math.PI * 0.5;
    innerRing.position.y = 0.06;

    const grandOculus = new THREE.Mesh(ceilingOculusGeo, skylightDomeMat);
    grandOculus.rotation.x = Math.PI * 0.5;
    grandOculus.position.y = wallH - 0.14;

    const jTex = track(
      createTunnelSignTexture(
        jct.label.toUpperCase(),
        jct.directionsText,
        '#38bdf8'
      )
    );
    const jMat = track(new THREE.MeshBasicMaterial({ map: jTex, side: THREE.DoubleSide }));
    const signA = new THREE.Mesh(track(new THREE.PlaneGeometry(18.0, 3.1)), jMat);
    signA.position.set(0, 15.2, 0);
    const signB = new THREE.Mesh(track(new THREE.PlaneGeometry(18.0, 3.1)), jMat);
    signB.position.set(0, 15.2, 0);
    signB.rotation.y = Math.PI * 0.5;

    jGroup.add(outerRing, innerRing, grandOculus, signA, signB);
    tunnelInteriorGroup.add(jGroup);
  }

  const update = (time: number) => {
    const pulse = 0.8 + 0.2 * Math.sin(time * 2.6);
    portalBeaconMat.emissiveIntensity = 1.55 + pulse * 0.7;
    exitBeaconMat.emissiveIntensity = 1.7 + pulse * 0.75;
    airRingMat.emissiveIntensity = 1.45 + 0.45 * Math.sin(time * 2.1);
    crystalPillarMat.emissiveIntensity = 1.15 + 0.45 * Math.sin(time * 1.8);
    // Gentle luminous cascading scroll for the subterranean backlit waterfall panels
    waterfallTex.offset.y = (time * 0.32) % 1;
  };

  return {
    surfacePortalsGroup,
    tunnelInteriorGroup,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
