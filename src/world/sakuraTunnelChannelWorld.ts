import * as THREE from 'three';
import type { AabbCollider } from '../game/terrain';
import type { InteractableItem } from '../game/types';
import {
  SAKURA_CHANNEL_BOUNDS,
  SAKURA_CHANNEL_BRIDGE,
  SAKURA_COMBINED_EAST_TUNNEL,
  SAKURA_COMBINED_WEST_TUNNEL,
  SAKURA_TUNNEL_PORTAL_POS,
  sampleSakuraChannelBoat,
} from '../game/sakuraTunnelChannel';
import type { ProceduralTextureSet } from './textures';

export interface SakuraTunnelChannelWorld {
  group: THREE.Group;
  colliders: AabbCollider[];
  interactables: InteractableItem[];
  update: (dt: number, elapsed: number, lanternStrength: number) => void;
  dispose: () => void;
}

function createCombinedPlaqueTexture(title: string, subtitle: string): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 192;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 1024, 192);
    grad.addColorStop(0, '#171226');
    grad.addColorStop(0.5, '#2b1c40');
    grad.addColorStop(1, '#171226');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 1024, 192);

    ctx.strokeStyle = '#f9a8d4';
    ctx.lineWidth = 7;
    ctx.strokeRect(7, 7, 1010, 178);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 2.5;
    ctx.strokeRect(18, 18, 988, 156);

    ctx.fillStyle = '#fff7ed';
    ctx.font = 'bold 42px system-ui, -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 512, 70);

    ctx.fillStyle = '#fbcfe8';
    ctx.font = '700 24px system-ui, -apple-system, sans-serif';
    ctx.fillText(subtitle, 512, 132);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createStoneMasonryTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    ctx.fillStyle = '#5f646e';
    ctx.fillRect(0, 0, 512, 256);

    const rows = 8;
    const rowH = 256 / rows;
    for (let r = 0; r < rows; r++) {
      const y = r * rowH;
      const offset = (r % 2) * 32;
      for (let x = -64; x < 576; x += 64) {
        const shade = 86 + ((r * 19 + x * 7) & 31);
        ctx.fillStyle = `rgb(${shade}, ${shade + 2}, ${shade + 7})`;
        ctx.fillRect(x + offset + 2, y + 2, 60, rowH - 4);
      }
    }

    // Damp moss & waterline darkening along bottom third
    const moss = ctx.createLinearGradient(0, 150, 0, 256);
    moss.addColorStop(0, 'rgba(30, 58, 52, 0)');
    moss.addColorStop(1, 'rgba(20, 44, 42, 0.52)');
    ctx.fillStyle = moss;
    ctx.fillRect(0, 150, 512, 106);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

function createSakuraChannelWaterMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: false,
    uniforms: {
      uTime: { value: 0 },
      uLanternStrength: { value: 0.8 },
    },
    vertexShader: /* glsl */ `
      uniform float uTime;
      varying vec2 vUv;
      varying vec3 vWorldPos;
      void main() {
        vUv = uv;
        vec3 pos = position;
        vec4 wp = modelMatrix * vec4(pos, 1.0);
        wp.y += sin(wp.x * 0.85 + uTime * 2.1) * 0.015 + cos(wp.z * 2.4 - uTime * 1.7) * 0.012;
        vWorldPos = wp.xyz;
        gl_Position = projectionMatrix * viewMatrix * wp;
      }
    `,
    fragmentShader: /* glsl */ `
      precision highp float;
      uniform float uTime;
      uniform float uLanternStrength;
      varying vec2 vUv;
      varying vec3 vWorldPos;

      float hash21(vec2 p) {
        p = fract(p * vec2(127.1, 311.7));
        p += dot(p, p + 34.5);
        return fract(p.x * p.y);
      }

      float noise2D(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
          mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      void main() {
        vec2 flowUv = vec2(vWorldPos.x * 0.42 - uTime * 0.28, vWorldPos.z * 0.72);
        float r1 = noise2D(flowUv * 2.4 + vec2(uTime * 0.25, 0.0));
        float r2 = noise2D(flowUv * 5.2 - vec2(uTime * 0.4, uTime * 0.18));
        float ripple = r1 * 0.6 + r2 * 0.4;

        // Edge bank darkening & deep teal-jade urban Japanese canal water
        float edgeDist = min(vUv.y, 1.0 - vUv.y);
        vec3 shallowCol = vec3(0.11, 0.36, 0.42);
        vec3 deepCol = vec3(0.05, 0.19, 0.28);
        vec3 baseWater = mix(shallowCol, deepCol, smoothstep(0.04, 0.38, edgeDist));

        // Sky & sakura twilight reflection shimmer
        vec3 sakuraSkyTint = vec3(0.68, 0.44, 0.66);
        vec3 waterCol = mix(baseWater, sakuraSkyTint, 0.24 + ripple * 0.16);

        // Glowing sakura-pink & cyan tunnel interior water reflections at West (-29..-15) & East (+17.5..+28)
        float inWestTun = smoothstep(-13.5, -16.5, vWorldPos.x);
        float inEastTun = smoothstep(16.0, 19.0, vWorldPos.x);
        float tunMask = max(inWestTun, inEastTun);
        float ribPulse = 0.5 + 0.5 * sin(vWorldPos.x * 1.35 + uTime * 1.4);
        vec3 tunGlow = mix(vec3(0.95, 0.45, 0.72), vec3(0.22, 0.76, 0.96), ribPulse);
        waterCol = mix(waterCol, waterCol * 0.55 + tunGlow * (0.28 + 0.22 * ripple), tunMask * (0.55 + 0.35 * uLanternStrength));

        // Warm chochin lantern reflections shimmering along the stone walls
        float lanternBand = exp(-edgeDist * 11.0) * (0.5 + 0.5 * sin(vWorldPos.x * 0.78));
        waterCol += vec3(1.0, 0.74, 0.42) * lanternBand * (0.26 + 0.24 * ripple) * (0.35 + 0.65 * uLanternStrength);

        // Delicate drifting pink sakura petals floating on the water surface
        float petalNoise = noise2D(vec2(vWorldPos.x * 2.2 - uTime * 0.55, vWorldPos.z * 3.1 + sin(vWorldPos.x * 0.4) * 0.4));
        float petalMask = smoothstep(0.84, 0.92, petalNoise);
        waterCol = mix(waterCol, vec3(0.99, 0.74, 0.85), petalMask * 0.82);

        // Specular sparkle crest
        float sparkle = pow(clamp(ripple, 0.0, 1.0), 5.0) * 0.26;
        waterCol += vec3(0.96, 0.88, 0.95) * sparkle;

        gl_FragColor = vec4(waterCol, 1.0);
      }
    `,
  });
}

/**
 * Builds the Combined Sakura Tunnel-Channel directly along the north front of
 * Sakuragawa Main Station, combining:
 * 1. Shimmering Sakura Horikawa Waterway Channel (x = -29..+28, z = 5.0)
 * 2. West Combined Twin-Arch Sakura Grand Tunnel (x = -29..-15) uniting Canal + Mainline Railway
 * 3. East Sakura Canal Arch Tunnel (x = +17.5..+28)
 * 4. Central Walkable Vermilion Sakura Arch Footbridge (x = 0, z = 2..8)
 * 5. Animated Traditional Sakura Canal Boat + Hanging Chochin Lanterns + Blooming Sakura Trees
 */
export function buildSakuraTunnelChannelWorld(
  textures: ProceduralTextureSet,
  isSoftwareGl: boolean
): SakuraTunnelChannelWorld {
  const group = new THREE.Group();
  group.name = 'SakuragawaCombinedTunnelChannel';
  const colliders: AabbCollider[] = [];
  const interactables: InteractableItem[] = [];
  const disposables: Array<{ dispose: () => void }> = [];

  const track = <T extends { dispose: () => void }>(res: T): T => {
    disposables.push(res);
    return res;
  };

  const b = SAKURA_CHANNEL_BOUNDS;
  const br = SAKURA_CHANNEL_BRIDGE;
  const wt = SAKURA_COMBINED_WEST_TUNNEL;
  const et = SAKURA_COMBINED_EAST_TUNNEL;
  const totalLen = b.maxX - b.minX;
  const midX = (b.minX + b.maxX) * 0.5;

  // Shared materials
  const stoneWallTex = track(createStoneMasonryTexture());
  stoneWallTex.repeat.set(Math.round(totalLen / 4.2), 1);

  const masonryMat = track(
    new THREE.MeshStandardMaterial({
      map: stoneWallTex,
      roughness: 0.88,
      metalness: 0.04,
      color: 0xd0d4dc,
    })
  );
  const stoneTrimMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x8d95a3,
      roughness: 0.82,
      metalness: 0.06,
    })
  );
  const tunnelVaultMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x3b4254,
      roughness: 0.84,
      metalness: 0.08,
    })
  );
  const canalBedMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x223238,
      roughness: 0.96,
    })
  );
  const darkTimberMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodAlbedo,
      color: 0x432b20,
      roughness: 0.84,
    })
  );
  const vermilionMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xc93b32,
      roughness: 0.56,
      metalness: 0.08,
    })
  );
  const deckWoodMat = track(
    new THREE.MeshStandardMaterial({
      map: textures.woodAlbedo,
      color: 0x8d6346,
      roughness: 0.78,
    })
  );
  const brassMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xe6b85c,
      roughness: 0.32,
      metalness: 0.72,
    })
  );
  const sakuraGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfbcfe8,
      emissive: new THREE.Color(0xf472b6),
      emissiveIntensity: 1.55,
      roughness: 0.24,
    })
  );
  const cyanGlowMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xbae6fd,
      emissive: new THREE.Color(0x38bdf8),
      emissiveIntensity: 1.45,
      roughness: 0.24,
    })
  );
  const lanternMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xfff3d6,
      emissive: new THREE.Color(0xff9f4a),
      emissiveIntensity: 1.75,
      roughness: 0.3,
    })
  );
  const blossomMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: new THREE.Color(0x7c2d52),
      emissiveIntensity: 0.16,
      roughness: 0.86,
    })
  );
  const blossomDeepMat = track(
    new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      emissive: new THREE.Color(0x6b2144),
      emissiveIntensity: 0.14,
      roughness: 0.88,
    })
  );
  const barkMat = track(
    new THREE.MeshStandardMaterial({
      color: 0x4b3529,
      roughness: 0.92,
    })
  );

  const addBox = (
    parent: THREE.Object3D,
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const mesh = new THREE.Mesh(track(new THREE.BoxGeometry(w, h, d)), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow && !isSoftwareGl;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // =========================================================================
  // 1. SAKURA WATERWAY CHANNEL (Bed, Retaining Walls, Stone Coping, Water)
  // =========================================================================
  const bedMesh = addBox(
    group,
    totalLen,
    0.2,
    b.waterHalfWidth * 2 + 0.6,
    canalBedMat,
    midX,
    b.bedY - 0.1,
    b.centerZ,
    false,
    true
  );
  bedMesh.name = 'SakuraChannelBed';

  const wallH = b.copingY - b.bedY;
  const wallT = b.wallOuterHalfWidth - b.waterHalfWidth;
  for (const side of [-1, 1]) {
    const wz = b.centerZ + side * (b.waterHalfWidth + wallT * 0.5);
    addBox(group, totalLen, wallH, wallT, masonryMat, midX, b.bedY + wallH * 0.5, wz, true, true);
    // Top granite coping stone strip
    addBox(
      group,
      totalLen + 0.2,
      0.16,
      wallT + 0.18,
      stoneTrimMat,
      midX,
      b.copingY + 0.06,
      wz,
      false,
      true
    );
  }

  // Animated Reflective Sakura Canal Water Plane
  const waterMat = track(createSakuraChannelWaterMaterial());
  const waterGeo = track(
    new THREE.PlaneGeometry(totalLen - 0.1, b.waterHalfWidth * 2 + 0.12, isSoftwareGl ? 36 : 72, 6)
  );
  waterGeo.rotateX(-Math.PI / 2);
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(midX, b.waterY, b.centerZ);
  waterMesh.name = 'SakuraChannelWater';
  group.add(waterMesh);

  // North Bank Traditional Timber Railing + Hanging Warm Chochin Paper Lanterns
  // (leaves open entrance onto the Central Sakura Arch Bridge at x = -2.25..+2.25 and overhead footbridge at x = 13.0..16.0)
  const railZ = b.centerZ - b.wallOuterHalfWidth - 0.05;
  const railSpans: Array<[number, number]> = [
    [-14.6, -3.4],
    [3.4, 12.8],
    [16.0, 17.3],
  ];
  const postGeo = track(new THREE.BoxGeometry(0.14, 1.08, 0.14));
  const lanternBulbGeo = track(new THREE.SphereGeometry(0.18, 10, 10));
  const lanternCapGeo = track(new THREE.CylinderGeometry(0.13, 0.16, 0.07, 10));

  for (const [xStart, xEnd] of railSpans) {
    const segLen = xEnd - xStart;
    if (segLen < 0.6) continue;
    const cx = (xStart + xEnd) * 0.5;
    addBox(group, segLen, 0.09, 0.11, darkTimberMat, cx, b.copingY + 0.92, railZ);
    addBox(group, segLen, 0.07, 0.09, darkTimberMat, cx, b.copingY + 0.5, railZ);
    const posts = Math.max(2, Math.round(segLen / 2.6));
    for (let i = 0; i <= posts; i++) {
      const px = xStart + (i / posts) * segLen;
      const post = new THREE.Mesh(postGeo, darkTimberMat);
      post.position.set(px, b.copingY + 0.54, railZ);
      group.add(post);

      if (i % 2 === 1 && segLen > 4.0) {
        // Tall Japanese lantern post with hanging glowing chochin paper lantern
        addBox(group, 0.1, 1.5, 0.1, darkTimberMat, px, b.copingY + 1.55, railZ, false, false);
        addBox(group, 0.1, 0.08, 0.52, darkTimberMat, px, b.copingY + 2.24, railZ + 0.22, false, false);
        const bulb = new THREE.Mesh(lanternBulbGeo, lanternMat);
        bulb.scale.set(0.88, 1.28, 0.88);
        bulb.position.set(px, b.copingY + 1.94, railZ + 0.42);
        group.add(bulb);
        const topCap = new THREE.Mesh(lanternCapGeo, darkTimberMat);
        topCap.position.set(px, b.copingY + 2.16, railZ + 0.42);
        group.add(topCap);
      }
    }
  }

  // =========================================================================
  // 2. CENTRAL WALKABLE VERMILION SAKURA ARCH FOOTBRIDGE (x = -2.25..+2.25)
  // =========================================================================
  const bridgeGroup = new THREE.Group();
  bridgeGroup.name = 'SakuraChannelArchBridge';
  const bridgeSpan = br.maxZ - br.minZ;
  const plankCount = 14;
  const plankDepth = bridgeSpan / plankCount + 0.06;

  for (let i = 0; i < plankCount; i++) {
    const t = (i + 0.5) / plankCount;
    const pz = br.minZ + t * bridgeSpan;
    const py = br.endY + (br.crownY - br.endY) * Math.sin(t * Math.PI);
    const slope = Math.cos(t * Math.PI) * ((br.crownY - br.endY) * Math.PI / bridgeSpan);

    const plank = addBox(
      bridgeGroup,
      br.halfWidthX * 2,
      0.16,
      plankDepth,
      deckWoodMat,
      br.centerX,
      py - 0.08,
      pz,
      true,
      true
    );
    plank.rotation.x = -Math.atan(slope);

    // Side vermilion girder trim & handrail segments
    for (const side of [-1, 1]) {
      const rx = br.centerX + side * (br.halfWidthX - 0.12);
      const beam = addBox(
        bridgeGroup,
        0.16,
        0.22,
        plankDepth,
        vermilionMat,
        rx,
        py - 0.12,
        pz,
        false,
        false
      );
      beam.rotation.x = -Math.atan(slope);

      const topRail = addBox(
        bridgeGroup,
        0.11,
        0.09,
        plankDepth + 0.02,
        vermilionMat,
        rx,
        py + 0.92,
        pz,
        false,
        false
      );
      topRail.rotation.x = -Math.atan(slope);

      if (i % 3 === 0 || i === plankCount - 1) {
        addBox(bridgeGroup, 0.12, 0.96, 0.12, vermilionMat, rx, py + 0.46, pz, false, false);
        const cap = new THREE.Mesh(track(new THREE.SphereGeometry(0.085, 8, 8)), brassMat);
        cap.position.set(rx, py + 0.99, pz);
        bridgeGroup.add(cap);
      }
    }
  }
  // 4 Corner Japanese Bridge Newel Lantern Pillars
  for (const side of [-1, 1]) {
    for (const endZ of [br.minZ + 0.15, br.maxZ - 0.15]) {
      const rx = br.centerX + side * (br.halfWidthX - 0.12);
      addBox(bridgeGroup, 0.22, 1.38, 0.22, vermilionMat, rx, br.endY + 0.68, endZ);
      const bulb = new THREE.Mesh(lanternBulbGeo, lanternMat);
      bulb.scale.set(0.85, 1.1, 0.85);
      bulb.position.set(rx, br.endY + 1.52, endZ);
      bridgeGroup.add(bulb);
      const cap = new THREE.Mesh(lanternCapGeo, darkTimberMat);
      cap.position.set(rx, br.endY + 1.72, endZ);
      bridgeGroup.add(cap);
    }
  }
  group.add(bridgeGroup);

  // =========================================================================
  // 3. WEST COMBINED TWIN-ARCH SAKURA GRAND TUNNEL (x = -29..-15)
  //    Unites BOTH the Sakura Canal Waterway Arch (z = 5.0) AND the Mainline
  //    Railway Arch (z = 9.6, 6.8m headroom for DL-402 Express) under ONE
  //    continuous Japanese masonry grand tunnel with open colonnade divider!
  // =========================================================================
  const westTunnelGroup = new THREE.Group();
  westTunnelGroup.name = 'SakuraCombinedWestGrandTunnel';
  const wtLen = wt.maxX - wt.minX;
  const wtMidX = (wt.minX + wt.maxX) * 0.5;
  const wtMidZ = (wt.minZ + wt.maxZ) * 0.5;
  const wtSpanZ = wt.maxZ - wt.minZ;

  // Unified Continuous Masonry Roof Deck spanning BOTH Canal + Mainline Railway!
  addBox(
    westTunnelGroup,
    wtLen + 0.4,
    wt.roofThicknessM,
    wtSpanZ + 0.6,
    masonryMat,
    wtMidX,
    wt.innerHeightM + wt.roofThicknessM * 0.5,
    wtMidZ,
    true,
    true
  );
  // Subtle dark interior ceiling liner
  addBox(
    westTunnelGroup,
    wtLen,
    0.2,
    wtSpanZ - 0.6,
    tunnelVaultMat,
    wtMidX,
    wt.innerHeightM - 0.08,
    wtMidZ,
    false,
    false
  );
  // Outer North Wall (north of Sakura Canal, z = wt.minZ)
  addBox(
    westTunnelGroup,
    wtLen,
    wt.innerHeightM + 0.6,
    0.85,
    masonryMat,
    wtMidX,
    wt.innerHeightM * 0.5,
    wt.minZ + 0.25,
    true,
    true
  );
  // Outer South Wall (south of Main Railway Track, z = wt.maxZ)
  addBox(
    westTunnelGroup,
    wtLen,
    wt.innerHeightM + 0.6,
    0.85,
    masonryMat,
    wtMidX,
    wt.innerHeightM * 0.5,
    wt.maxZ - 0.25,
    true,
    true
  );
  // Open Stone Colonnade Divider Piers between Canal Vault (z = 5.0) and Rail Vault (z = 9.6)
  // so players and train passengers see the glowing Sakura Waterway right beside the track!
  const dividerZ = 7.25;
  for (let px = wt.minX + 1.2; px <= wt.maxX - 0.8; px += 3.2) {
    addBox(
      westTunnelGroup,
      0.85,
      wt.innerHeightM,
      0.65,
      stoneTrimMat,
      px,
      wt.innerHeightM * 0.5,
      dividerZ,
      true,
      true
    );
  }
  // Colliders for outer north/south walls (leaving BOTH canal water AND rail track 100% open!)
  colliders.push(
    {
      id: 'sakura_wtunnel_north_wall',
      minX: wt.minX,
      maxX: wt.maxX,
      minZ: wt.minZ - 0.25,
      maxZ: wt.minZ + 0.72,
    },
    {
      id: 'sakura_wtunnel_south_wall',
      minX: wt.minX,
      maxX: wt.maxX,
      minZ: wt.maxZ - 0.72,
      maxZ: wt.maxZ + 0.25,
    }
  );

  // Illuminated Sakura-Pink & Cyan Interior Arch Ribs inside BOTH Combined Vaults!
  const canalRibGeo = track(new THREE.TorusGeometry(2.1, 0.12, 8, 18, Math.PI));
  const railRibGeo = track(new THREE.TorusGeometry(2.45, 0.14, 8, 20, Math.PI));
  for (let idx = 0; idx < 5; idx++) {
    const rx = wt.minX + 1.4 + idx * 2.8;
    const mat = idx % 2 === 0 ? sakuraGlowMat : cyanGlowMat;

    const cRib = new THREE.Mesh(canalRibGeo, mat);
    cRib.position.set(rx, 2.35, wt.canalCenterZ);
    cRib.rotation.y = Math.PI * 0.5;
    westTunnelGroup.add(cRib);

    const rRib = new THREE.Mesh(railRibGeo, mat);
    rRib.position.set(rx, 4.15, wt.railCenterZ);
    rRib.rotation.y = Math.PI * 0.5;
    westTunnelGroup.add(rRib);
  }

  // Monumental Combined Twin-Arch Portal Facades at BOTH East Mouth (facing Sakuragawa Station!) & West Mouth
  const plaqueTex = track(
    createCombinedPlaqueTexture(
      'SAKURA TUNNEL & CHANNEL · சகுரா சுரங்கக் கால்வாய்',
      'COMBINED WATERWAY & RAIL GALLERY · 桜川トンネル運河'
    )
  );
  const plaqueMat = track(new THREE.MeshBasicMaterial({ map: plaqueTex, side: THREE.DoubleSide }));

  for (const portalX of [wt.maxX, wt.minX]) {
    const isEastFace = portalX === wt.maxX;
    const faceSign = isEastFace ? 1 : -1;
    const pG = new THREE.Group();
    pG.position.set(portalX, 0, 0);

    // Grand stone entablature lintel spanning BOTH vaults
    addBox(pG, 1.35, 2.05, wtSpanZ + 1.1, stoneTrimMat, 0, wt.innerHeightM + 1.05, wtMidZ);
    // 3 Grand Portal Pilasters (North, Center Colonnade, South) supporting the entablature cleanly from below
    for (const pz of [wt.minZ + 0.15, dividerZ, wt.maxZ - 0.15]) {
      addBox(pG, 1.48, wt.innerHeightM, 0.95, stoneTrimMat, 0, wt.innerHeightM * 0.5, pz);
    }

    // Glowing Sakura Arch Halos framing BOTH the Canal Arch and the Railway Arch!
    const canalHalo = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.15, 0.15, 8, 22, Math.PI)),
      sakuraGlowMat
    );
    canalHalo.position.set(faceSign * 0.72, 2.35, wt.canalCenterZ);
    canalHalo.rotation.y = Math.PI * 0.5;
    pG.add(canalHalo);

    const railHalo = new THREE.Mesh(
      track(new THREE.TorusGeometry(2.55, 0.16, 8, 24, Math.PI)),
      cyanGlowMat
    );
    railHalo.position.set(faceSign * 0.72, 4.15, wt.railCenterZ);
    railHalo.rotation.y = Math.PI * 0.5;
    pG.add(railHalo);

    // Bilingual Combined Sakura Tunnel-Channel Sign Plaque mounted cleanly proud of the entablature
    const plaque = new THREE.Mesh(track(new THREE.PlaneGeometry(9.6, 1.75)), plaqueMat);
    plaque.position.set(faceSign * 0.8, wt.innerHeightM + 1.08, wtMidZ);
    plaque.rotation.y = isEastFace ? Math.PI * 0.5 : -Math.PI * 0.5;
    pG.add(plaque);

    westTunnelGroup.add(pG);
  }
  group.add(westTunnelGroup);

  // =========================================================================
  // 4. EAST SAKURA CANAL ARCH TUNNEL PORTAL (x = +17.5..+28.0, z = 5.0)
  // =========================================================================
  const eastTunnelGroup = new THREE.Group();
  eastTunnelGroup.name = 'SakuraCombinedEastCanalTunnel';
  const etLen = et.maxX - et.minX;
  const etMidX = (et.minX + et.maxX) * 0.5;
  const etSpanZ = et.maxZ - et.minZ;

  addBox(
    eastTunnelGroup,
    etLen + 0.3,
    et.roofThicknessM,
    etSpanZ + 0.5,
    masonryMat,
    etMidX,
    et.innerHeightM + et.roofThicknessM * 0.5,
    et.centerZ
  );
  addBox(
    eastTunnelGroup,
    etLen,
    et.innerHeightM + 0.4,
    0.75,
    masonryMat,
    etMidX,
    et.innerHeightM * 0.5,
    et.minZ + 0.25
  );
  addBox(
    eastTunnelGroup,
    etLen,
    et.innerHeightM + 0.4,
    0.75,
    masonryMat,
    etMidX,
    et.innerHeightM * 0.5,
    et.maxZ - 0.25
  );
  colliders.push(
    {
      id: 'sakura_etunnel_north_wall',
      minX: et.minX,
      maxX: et.maxX,
      minZ: et.minZ - 0.2,
      maxZ: et.minZ + 0.65,
    },
    {
      id: 'sakura_etunnel_south_wall',
      minX: et.minX,
      maxX: et.maxX,
      minZ: et.maxZ - 0.65,
      maxZ: et.maxZ + 0.2,
    }
  );
  // Glowing arch ribs & portal halo on East Canal Tunnel
  for (let i = 0; i < 4; i++) {
    const rx = et.minX + 0.6 + i * 3.1;
    const rib = new THREE.Mesh(canalRibGeo, i % 2 === 0 ? sakuraGlowMat : cyanGlowMat);
    rib.position.set(rx, 2.25, et.centerZ);
    rib.rotation.y = Math.PI * 0.5;
    eastTunnelGroup.add(rib);
  }
  const eastSignTex = track(
    createCombinedPlaqueTexture('SAKURA CANAL ARCH · 桜運河アーチ', 'EAST WATERWAY CHANNEL TUNNEL')
  );
  const eastSignMat = track(new THREE.MeshBasicMaterial({ map: eastSignTex, side: THREE.DoubleSide }));
  const eastPlaque = new THREE.Mesh(track(new THREE.PlaneGeometry(5.2, 0.95)), eastSignMat);
  eastPlaque.position.set(et.minX - 0.22, et.innerHeightM + 0.48, et.centerZ);
  eastPlaque.rotation.y = -Math.PI * 0.5;
  eastTunnelGroup.add(eastPlaque);
  group.add(eastTunnelGroup);

  // =========================================================================
  // 5. OVERHANGING BLOOMING SAKURA TREES ALONG THE CANAL PROMENADE & TUNNELS
  // =========================================================================
  const trunkGeo = track(new THREE.CylinderGeometry(0.18, 0.28, 3.2, 8));
  const crownGeo = track(new THREE.DodecahedronGeometry(1.55, 1));
  const sakuraTreeSpots: Array<{ x: number; z: number; leanZ: number; scale: number }> = [
    { x: -13.2, z: 1.5, leanZ: 0.22, scale: 1.15 },
    { x: -6.4, z: 1.3, leanZ: 0.28, scale: 1.05 },
    { x: 6.4, z: 1.3, leanZ: 0.26, scale: 1.12 },
    { x: 11.4, z: 1.4, leanZ: 0.2, scale: 0.96 },
    { x: 18.6, z: 1.2, leanZ: 0.18, scale: 1.18 },
    { x: -20.5, z: 1.1, leanZ: 0.12, scale: 1.25 },
  ];
  for (let i = 0; i < sakuraTreeSpots.length; i++) {
    const t = sakuraTreeSpots[i];
    const tg = new THREE.Group();
    tg.position.set(t.x, 0.05, t.z);
    const trunk = new THREE.Mesh(trunkGeo, barkMat);
    trunk.position.set(0, 1.5, 0);
    trunk.rotation.x = t.leanZ;
    tg.add(trunk);

    const c1 = new THREE.Mesh(crownGeo, i % 2 === 0 ? blossomMat : blossomDeepMat);
    c1.scale.set(1.2 * t.scale, 0.78 * t.scale, 1.15 * t.scale);
    c1.position.set(0, 3.45, t.leanZ * 3.1);
    tg.add(c1);

    const c2 = new THREE.Mesh(crownGeo, i % 2 === 0 ? blossomDeepMat : blossomMat);
    c2.scale.set(0.85 * t.scale, 0.62 * t.scale, 0.9 * t.scale);
    c2.position.set(0.85, 3.05, t.leanZ * 4.4);
    tg.add(c2);

    group.add(tg);
  }

  // =========================================================================
  // 6. ANIMATED TRADITIONAL JAPANESE SAKURA CANAL SKIFF BOAT
  // =========================================================================
  const boatGroup = new THREE.Group();
  boatGroup.name = 'SakuraChannelSkiffBoat';
  addBox(boatGroup, 1.15, 0.34, 3.6, darkTimberMat, 0, 0.16, 0);
  addBox(boatGroup, 1.02, 0.08, 3.2, deckWoodMat, 0, 0.24, 0, false, false);
  // Vermilion canopy frame & warm glowing bow lantern
  addBox(boatGroup, 0.96, 0.08, 1.45, vermilionMat, 0, 1.18, -0.15, false, false);
  for (const sx of [-0.45, 0.45]) {
    for (const sz of [-0.8, 0.5]) {
      addBox(boatGroup, 0.06, 0.92, 0.06, darkTimberMat, sx, 0.72, sz, false, false);
    }
  }
  const boatBowLantern = new THREE.Mesh(lanternBulbGeo, lanternMat);
  boatBowLantern.scale.set(0.75, 0.95, 0.75);
  boatBowLantern.position.set(0, 0.68, 1.72);
  boatGroup.add(boatBowLantern);
  group.add(boatGroup);

  // =========================================================================
  // 7. INTERACTIVE TUNNEL-CHANNEL PORTAL KIOSK (Direct Travel to South Sakura Canal)
  // =========================================================================
  const px = SAKURA_TUNNEL_PORTAL_POS.x;
  const pz = SAKURA_TUNNEL_PORTAL_POS.z;
  addBox(group, 1.4, 2.15, 0.26, darkTimberMat, px, 1.08, pz);
  addBox(group, 1.18, 1.15, 0.3, sakuraGlowMat, px, 1.38, pz, false, false);
  addBox(group, 1.65, 0.18, 0.62, vermilionMat, px, 2.22, pz);

  interactables.push({
    id: 'sakura_tunnel_channel_portal',
    kind: 'sakura_tunnel_portal',
    label: 'Enter Sakura Tunnel-Channel Express',
    sublabel: 'Travel through the Combined Sakura Tunnel to Horikawa Canal District · Press [E]',
    x: px,
    y: 1.2,
    z: pz,
    radius: 3.4,
    locationId: 'sakuragawa_station',
  });

  // Subtle floating falling sakura petals (instanced zero-GC)
  const petalCount = isSoftwareGl ? 36 : 72;
  const petalGeo = track(new THREE.PlaneGeometry(0.16, 0.11));
  const petalMat = track(
    new THREE.MeshBasicMaterial({
      color: 0xfbcfe8,
      side: THREE.DoubleSide,
    })
  );
  const petalInst = new THREE.InstancedMesh(petalGeo, petalMat, petalCount);
  petalInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  group.add(petalInst);

  const petalDummy = new THREE.Object3D();
  const petalSeeds = Array.from({ length: petalCount }, (_, i) => ({
    x0: b.minX + 6 + ((i * 19.37) % (totalLen - 12)),
    z0: b.centerZ - 2.4 + ((i * 3.13) % 4.8),
    phase: i * 1.47,
    speed: 0.45 + (i % 5) * 0.14,
  }));

  const update = (_dt: number, elapsed: number, lanternStrength: number): void => {
    waterMat.uniforms.uTime.value = elapsed;
    waterMat.uniforms.uLanternStrength.value = lanternStrength;

    const pulse = 0.5 + 0.5 * Math.sin(elapsed * 2.2);
    sakuraGlowMat.emissiveIntensity = 1.25 + lanternStrength * 0.75 + pulse * 0.25;
    cyanGlowMat.emissiveIntensity = 1.15 + lanternStrength * 0.7 + (1 - pulse) * 0.25;
    lanternMat.emissiveIntensity = 1.2 + lanternStrength * 1.1;

    // Glide the traditional Sakura Canal Skiff boat through BOTH tunnels & under the central arch bridge
    const pose = sampleSakuraChannelBoat(elapsed);
    boatGroup.position.set(pose.x, pose.y, pose.z);
    boatGroup.rotation.set(pose.bobPitch, pose.heading, pose.bobRoll);

    // Gentle falling sakura blossoms over the canal water
    for (let i = 0; i < petalCount; i++) {
      const p = petalSeeds[i];
      const fallT = ((elapsed * p.speed + p.phase) % 4.2) / 4.2;
      const py = 3.9 - fallT * 4.05;
      const pxCur = p.x0 + Math.sin(elapsed * 0.9 + p.phase) * 1.2;
      const pzCur = p.z0 + Math.cos(elapsed * 0.8 + p.phase) * 0.65;
      petalDummy.position.set(pxCur, py, pzCur);
      petalDummy.rotation.set(elapsed * 1.4 + p.phase, elapsed * 1.1, elapsed * 0.9);
      petalDummy.updateMatrix();
      petalInst.setMatrixAt(i, petalDummy.matrix);
    }
    petalInst.instanceMatrix.needsUpdate = true;
  };

  update(0.016, 0, 0.85);

  return {
    group,
    colliders,
    interactables,
    update,
    dispose: () => {
      disposables.forEach((d) => d.dispose());
    },
  };
}
