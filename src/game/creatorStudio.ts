/**
 * Dreamline In-World AI Creator Studio & Real 3D (.GLB/.GLTF) Model Registry
 *
 * Pure data schemas, sanitization, localStorage persistence, and curated
 * architectural starter blueprints (inspired by ohmygame / opengame / scenoco-three).
 */

export type CreatorPartKind =
  | 'box'
  | 'cylinder'
  | 'sphere'
  | 'cone'
  | 'torus'
  | 'arch'
  | 'ramp'
  | 'lantern'
  | 'tree'
  | 'crystal'
  | 'fountain';

export interface CreatorBlueprintPart {
  readonly kind: CreatorPartKind;
  readonly label?: string;
  readonly x: number; // local offset meters (-35..35)
  readonly y: number; // local height above ground (0..32)
  readonly z: number; // local offset meters (-35..35)
  readonly sx: number; // scale X (0.25..24)
  readonly sy: number; // scale Y (0.25..28)
  readonly sz: number; // scale Z (0.25..24)
  readonly rotY?: number; // radians
  readonly colorHex: string; // #RRGGBB
  readonly roughness: number; // 0.05..0.98
  readonly metalness: number; // 0..0.95
  readonly emissiveHex?: string;
  readonly emissiveIntensity?: number;
}

export interface CreatorBlueprint {
  readonly id: string;
  readonly name: string;
  readonly tamilName: string;
  readonly description: string;
  readonly prompt: string;
  readonly anchorX: number;
  readonly anchorY: number;
  readonly anchorZ: number;
  readonly parts: CreatorBlueprintPart[];
  readonly createdAt: number;
  readonly source: 'ai_gemini' | 'starter_blueprint';
}

export interface SpawnedCreationSummary {
  readonly id: string;
  readonly kind: 'ai_blueprint' | 'glb_model';
  readonly name: string;
  readonly tamilName?: string;
  readonly description: string;
  readonly x: number;
  readonly y: number;
  readonly z: number;
  readonly partCount: number;
  readonly scale: number;
  readonly hasAnimation?: boolean;
  readonly isVehicle?: boolean;
  readonly riderCount?: number;
  readonly createdAt: number;
}

export const CREATOR_WORKSHOP_POS = { x: -12, z: 24 } as const;

const VALID_KINDS = new Set<CreatorPartKind>([
  'box',
  'cylinder',
  'sphere',
  'cone',
  'torus',
  'arch',
  'ramp',
  'lantern',
  'tree',
  'crystal',
  'fountain',
]);

const CREATIONS_STORAGE_KEY = 'dreamline_creator_blueprints_v1';
const MAX_SAVED_BLUEPRINTS = 16;

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}

function sanitizeHex(raw: unknown, fallback = '#d6c3a5'): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) return trimmed;
  if (/^[0-9a-fA-F]{6}$/.test(trimmed)) return `#${trimmed}`;
  return fallback;
}

export function sanitizeCreatorBlueprint(
  raw: unknown,
  anchorX: number,
  anchorY: number,
  anchorZ: number,
  prompt: string,
  source: 'ai_gemini' | 'starter_blueprint' = 'ai_gemini'
): CreatorBlueprint {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const rawParts = Array.isArray(obj.parts) ? obj.parts : [];

  const parts: CreatorBlueprintPart[] = rawParts.slice(0, 24).map((p) => {
    const rec = (p && typeof p === 'object' ? p : {}) as Record<string, unknown>;
    const rawKind = String(rec.kind ?? 'box').toLowerCase() as CreatorPartKind;
    const kind: CreatorPartKind = VALID_KINDS.has(rawKind) ? rawKind : 'box';
    const emissiveHex =
      typeof rec.emissiveHex === 'string' && /^#?[0-9a-fA-F]{6}$/.test(rec.emissiveHex.trim())
        ? sanitizeHex(rec.emissiveHex, '#000000')
        : undefined;

    return {
      kind,
      label: typeof rec.label === 'string' ? rec.label.slice(0, 40) : undefined,
      x: clamp(Number(rec.x ?? 0), -35, 35),
      y: clamp(Number(rec.y ?? 0), 0, 32),
      z: clamp(Number(rec.z ?? 0), -35, 35),
      sx: clamp(Number(rec.sx ?? 2), 0.25, 24),
      sy: clamp(Number(rec.sy ?? 2), 0.25, 28),
      sz: clamp(Number(rec.sz ?? 2), 0.25, 24),
      rotY: Number.isFinite(Number(rec.rotY)) ? Number(rec.rotY) : 0,
      colorHex: sanitizeHex(rec.colorHex, '#d6c3a5'),
      roughness: clamp(Number(rec.roughness ?? 0.65), 0.05, 0.98),
      metalness: clamp(Number(rec.metalness ?? 0.12), 0, 0.95),
      emissiveHex,
      emissiveIntensity: emissiveHex
        ? clamp(Number(rec.emissiveIntensity ?? 0.6), 0, 2.5)
        : undefined,
    };
  });

  if (parts.length === 0) {
    parts.push(
      {
        kind: 'cylinder',
        x: 0,
        y: 0,
        z: 0,
        sx: 4.5,
        sy: 0.6,
        sz: 4.5,
        colorHex: '#d8c5a3',
        roughness: 0.78,
        metalness: 0.08,
      },
      {
        kind: 'crystal',
        x: 0,
        y: 0.6,
        z: 0,
        sx: 1.8,
        sy: 5.5,
        sz: 1.8,
        colorHex: '#38bdf8',
        roughness: 0.18,
        metalness: 0.25,
        emissiveHex: '#0ea5e9',
        emissiveIntensity: 0.8,
      }
    );
  }

  return {
    id: `cr_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name:
      typeof obj.name === 'string' && obj.name.trim().length > 0
        ? obj.name.trim().slice(0, 48)
        : 'Custom 3D Landmark',
    tamilName:
      typeof obj.tamilName === 'string' && obj.tamilName.trim().length > 0
        ? obj.tamilName.trim().slice(0, 48)
        : 'புதிய 3D படைப்பு',
    description:
      typeof obj.description === 'string' && obj.description.trim().length > 0
        ? obj.description.trim().slice(0, 140)
        : 'AI-designed 3D structure placed live in DREAMLINE.',
    prompt: prompt.trim().slice(0, 240),
    anchorX,
    anchorY,
    anchorZ,
    parts,
    createdAt: Date.now(),
    source,
  };
}

export interface StarterBlueprintTemplate {
  readonly id: string;
  readonly name: string;
  readonly tamilName: string;
  readonly description: string;
  readonly parts: CreatorBlueprintPart[];
}

export const STARTER_BLUEPRINTS: readonly StarterBlueprintTemplate[] = [
  {
    id: 'solar_observatory',
    name: 'Solar Observatory Tower',
    tamilName: 'சூரிய வானாய்வு கோபுரம்',
    description: 'Stepped travertine observatory with bronze dome, glowing spire, and twin lanterns.',
    parts: [
      { kind: 'cylinder', x: 0, y: 0, z: 0, sx: 8.5, sy: 1.1, sz: 8.5, colorHex: '#d9c6a5', roughness: 0.82, metalness: 0.05 },
      { kind: 'cylinder', x: 0, y: 1.1, z: 0, sx: 5.6, sy: 9.0, sz: 5.6, colorHex: '#ebe1cf', roughness: 0.72, metalness: 0.08 },
      { kind: 'torus', x: 0, y: 10.0, z: 0, sx: 6.2, sy: 0.65, sz: 6.2, colorHex: '#d99b38', roughness: 0.25, metalness: 0.85 },
      { kind: 'sphere', x: 0, y: 10.2, z: 0, sx: 5.2, sy: 4.6, sz: 5.2, colorHex: '#2c5364', roughness: 0.22, metalness: 0.78 },
      { kind: 'crystal', x: 0, y: 14.5, z: 0, sx: 0.9, sy: 3.4, sz: 0.9, colorHex: '#38bdf8', roughness: 0.14, metalness: 0.25, emissiveHex: '#38bdf8', emissiveIntensity: 0.95 },
      { kind: 'arch', x: 0, y: 1.1, z: 4.2, sx: 3.2, sy: 4.0, sz: 1.4, colorHex: '#c8a97e', roughness: 0.75, metalness: 0.08 },
      { kind: 'lantern', x: -3.6, y: 1.1, z: 4.4, sx: 0.9, sy: 3.0, sz: 0.9, colorHex: '#374151', roughness: 0.4, metalness: 0.7, emissiveHex: '#f59e0b', emissiveIntensity: 0.9 },
      { kind: 'lantern', x: 3.6, y: 1.1, z: 4.4, sx: 0.9, sy: 3.0, sz: 0.9, colorHex: '#374151', roughness: 0.4, metalness: 0.7, emissiveHex: '#f59e0b', emissiveIntensity: 0.9 },
    ],
  },
  {
    id: 'sakura_tea_pavilion',
    name: 'Sakura Lantern Pavilion',
    tamilName: 'மலர் தேநீர் மண்டபம்',
    description: 'Timber courtyard pavilion flanked by flowering trees, glowing lanterns, and a central fountain.',
    parts: [
      { kind: 'box', x: 0, y: 0, z: 0, sx: 10.5, sy: 0.8, sz: 10.5, colorHex: '#b99c7b', roughness: 0.82, metalness: 0.04 },
      { kind: 'cylinder', x: -4.2, y: 0.8, z: -4.2, sx: 0.55, sy: 4.6, sz: 0.55, colorHex: '#7c2d12', roughness: 0.68, metalness: 0.08 },
      { kind: 'cylinder', x: 4.2, y: 0.8, z: -4.2, sx: 0.55, sy: 4.6, sz: 0.55, colorHex: '#7c2d12', roughness: 0.68, metalness: 0.08 },
      { kind: 'cylinder', x: -4.2, y: 0.8, z: 4.2, sx: 0.55, sy: 4.6, sz: 0.55, colorHex: '#7c2d12', roughness: 0.68, metalness: 0.08 },
      { kind: 'cylinder', x: 4.2, y: 0.8, z: 4.2, sx: 0.55, sy: 4.6, sz: 0.55, colorHex: '#7c2d12', roughness: 0.68, metalness: 0.08 },
      { kind: 'cone', x: 0, y: 5.4, z: 0, sx: 12.8, sy: 3.4, sz: 12.8, colorHex: '#334155', roughness: 0.6, metalness: 0.25 },
      { kind: 'fountain', x: 0, y: 0.8, z: 0, sx: 3.4, sy: 2.2, sz: 3.4, colorHex: '#e2e8f0', roughness: 0.3, metalness: 0.15, emissiveHex: '#38bdf8', emissiveIntensity: 0.45 },
      { kind: 'tree', x: -7.5, y: 0, z: 3.0, sx: 3.2, sy: 6.2, sz: 3.2, colorHex: '#f472b6', roughness: 0.84, metalness: 0.02 },
      { kind: 'tree', x: 7.5, y: 0, z: -3.0, sx: 3.0, sy: 5.8, sz: 3.0, colorHex: '#f9a8d4', roughness: 0.84, metalness: 0.02 },
      { kind: 'lantern', x: 0, y: 0.8, z: 5.2, sx: 0.9, sy: 2.8, sz: 0.9, colorHex: '#1f2937', roughness: 0.45, metalness: 0.65, emissiveHex: '#fbbf24', emissiveIntensity: 0.95 },
    ],
  },
  {
    id: 'stunt_megaramp_arena',
    name: 'Stunt Megaramp Gate',
    tamilName: 'சாகச மெகா ராம்ப்',
    description: 'High-visibility twin stunt ramp with illuminated finish arch and spectator pylons.',
    parts: [
      { kind: 'ramp', x: 0, y: 0, z: -2, sx: 7.0, sy: 4.2, sz: 14.0, rotY: 0, colorHex: '#f59e0b', roughness: 0.42, metalness: 0.35 },
      { kind: 'arch', x: 0, y: 0, z: 9, sx: 11.0, sy: 8.5, sz: 2.0, colorHex: '#ef4444', roughness: 0.35, metalness: 0.5, emissiveHex: '#f97316', emissiveIntensity: 0.45 },
      { kind: 'crystal', x: -5.5, y: 8.5, z: 9, sx: 1.1, sy: 2.5, sz: 1.1, colorHex: '#38bdf8', roughness: 0.15, metalness: 0.25, emissiveHex: '#38bdf8', emissiveIntensity: 1.0 },
      { kind: 'crystal', x: 5.5, y: 8.5, z: 9, sx: 1.1, sy: 2.5, sz: 1.1, colorHex: '#38bdf8', roughness: 0.15, metalness: 0.25, emissiveHex: '#38bdf8', emissiveIntensity: 1.0 },
      { kind: 'box', x: -6.5, y: 0, z: -2, sx: 1.2, sy: 1.6, sz: 14.0, colorHex: '#1e293b', roughness: 0.55, metalness: 0.4 },
      { kind: 'box', x: 6.5, y: 0, z: -2, sx: 1.2, sy: 1.6, sz: 14.0, colorHex: '#1e293b', roughness: 0.55, metalness: 0.4 },
    ],
  },
  {
    id: 'crystal_monolith_garden',
    name: 'Aether Crystal Garden',
    tamilName: 'படிகத் தோட்டம்',
    description: 'Radiant cluster of faceted aether crystals around a stone sanctuary pool.',
    parts: [
      { kind: 'fountain', x: 0, y: 0, z: 0, sx: 6.2, sy: 2.6, sz: 6.2, colorHex: '#cbd5e1', roughness: 0.35, metalness: 0.2, emissiveHex: '#2dd4bf', emissiveIntensity: 0.55 },
      { kind: 'crystal', x: 0, y: 1.8, z: 0, sx: 2.0, sy: 7.4, sz: 2.0, colorHex: '#38bdf8', roughness: 0.14, metalness: 0.22, emissiveHex: '#0284c7', emissiveIntensity: 0.9 },
      { kind: 'crystal', x: -4.8, y: 0, z: -3.2, sx: 1.4, sy: 4.8, sz: 1.4, rotY: 0.5, colorHex: '#a78bfa', roughness: 0.16, metalness: 0.2, emissiveHex: '#7c3aed', emissiveIntensity: 0.75 },
      { kind: 'crystal', x: 4.8, y: 0, z: -3.2, sx: 1.4, sy: 5.2, sz: 1.4, rotY: -0.4, colorHex: '#2dd4bf', roughness: 0.16, metalness: 0.2, emissiveHex: '#0d9488', emissiveIntensity: 0.75 },
      { kind: 'crystal', x: 0, y: 0, z: -6.0, sx: 1.8, sy: 6.0, sz: 1.8, rotY: 0.2, colorHex: '#f472b6', roughness: 0.18, metalness: 0.2, emissiveHex: '#db2777', emissiveIntensity: 0.7 },
      { kind: 'tree', x: -7.5, y: 0, z: 4.5, sx: 2.8, sy: 5.5, sz: 2.8, colorHex: '#34d399', roughness: 0.85, metalness: 0.02 },
      { kind: 'tree', x: 7.5, y: 0, z: 4.5, sx: 2.8, sy: 5.5, sz: 2.8, colorHex: '#34d399', roughness: 0.85, metalness: 0.02 },
    ],
  },
  {
    id: 'creator_turbo_roadster',
    name: 'Turbo Convertible Roadster',
    tamilName: 'டர்போ ஸ்போர்ட்ஸ் கார்',
    description: 'Open-top crimson sports roadster — people automatically hop in and drive it on a lively cruise!',
    parts: [
      { kind: 'box', x: 0, y: 0.35, z: 0, sx: 2.1, sy: 0.65, sz: 4.4, colorHex: '#e11d48', roughness: 0.24, metalness: 0.55 },
      { kind: 'box', x: 0, y: 0.85, z: 1.35, sx: 1.9, sy: 0.32, sz: 1.35, colorHex: '#be123c', roughness: 0.22, metalness: 0.58 },
      { kind: 'box', x: 0, y: 0.92, z: -1.65, sx: 2.0, sy: 0.24, sz: 0.55, colorHex: '#1e293b', roughness: 0.35, metalness: 0.65 },
      { kind: 'cylinder', x: -1.05, y: 0, z: 1.35, sx: 0.78, sy: 0.36, sz: 0.78, colorHex: '#171717', roughness: 0.88, metalness: 0.1 },
      { kind: 'cylinder', x: 1.05, y: 0, z: 1.35, sx: 0.78, sy: 0.36, sz: 0.78, colorHex: '#171717', roughness: 0.88, metalness: 0.1 },
      { kind: 'cylinder', x: -1.05, y: 0, z: -1.35, sx: 0.78, sy: 0.36, sz: 0.78, colorHex: '#171717', roughness: 0.88, metalness: 0.1 },
      { kind: 'cylinder', x: 1.05, y: 0, z: -1.35, sx: 0.78, sy: 0.36, sz: 0.78, colorHex: '#171717', roughness: 0.88, metalness: 0.1 },
      { kind: 'box', x: -0.68, y: 0.65, z: 2.22, sx: 0.38, sy: 0.16, sz: 0.12, colorHex: '#fef9c3', roughness: 0.15, metalness: 0.2, emissiveHex: '#facc15', emissiveIntensity: 1.1 },
      { kind: 'box', x: 0.68, y: 0.65, z: 2.22, sx: 0.38, sy: 0.16, sz: 0.12, colorHex: '#fef9c3', roughness: 0.15, metalness: 0.2, emissiveHex: '#facc15', emissiveIntensity: 1.1 },
    ],
  },
  {
    id: 'creator_safari_buggy',
    name: 'All-Terrain Safari Buggy',
    tamilName: 'சஃபாரி பக்கி வாகனம்',
    description: 'Golden expedition dune buggy with roll-bar lights — riders climb aboard and cruise automatically!',
    parts: [
      { kind: 'box', x: 0, y: 0.45, z: 0, sx: 2.15, sy: 0.58, sz: 3.9, colorHex: '#f59e0b', roughness: 0.45, metalness: 0.3 },
      { kind: 'arch', x: 0, y: 0.95, z: -0.35, sx: 1.95, sy: 1.15, sz: 0.24, colorHex: '#1e293b', roughness: 0.5, metalness: 0.7 },
      { kind: 'cylinder', x: -1.12, y: 0, z: 1.25, sx: 0.92, sy: 0.44, sz: 0.92, colorHex: '#18181b', roughness: 0.92, metalness: 0.08 },
      { kind: 'cylinder', x: 1.12, y: 0, z: 1.25, sx: 0.92, sy: 0.44, sz: 0.92, colorHex: '#18181b', roughness: 0.92, metalness: 0.08 },
      { kind: 'cylinder', x: -1.12, y: 0, z: -1.25, sx: 0.96, sy: 0.46, sz: 0.96, colorHex: '#18181b', roughness: 0.92, metalness: 0.08 },
      { kind: 'cylinder', x: 1.12, y: 0, z: -1.25, sx: 0.96, sy: 0.46, sz: 0.96, colorHex: '#18181b', roughness: 0.92, metalness: 0.08 },
      { kind: 'sphere', x: -0.45, y: 2.05, z: -0.32, sx: 0.28, sy: 0.28, sz: 0.24, colorHex: '#fef08a', roughness: 0.15, metalness: 0.2, emissiveHex: '#fde047', emissiveIntensity: 1.2 },
      { kind: 'sphere', x: 0.45, y: 2.05, z: -0.32, sx: 0.28, sy: 0.28, sz: 0.24, colorHex: '#fef08a', roughness: 0.15, metalness: 0.2, emissiveHex: '#fde047', emissiveIntensity: 1.2 },
    ],
  },
  {
    id: 'creator_harbour_speedboat',
    name: 'Harbour Speedboat',
    tamilName: 'துறைமுக விரைவுப் படகு',
    description: 'Sleek coastal speedboat with turquoise hull — captain and waving guest board automatically!',
    parts: [
      { kind: 'box', x: 0, y: 0.15, z: -0.2, sx: 2.0, sy: 0.68, sz: 4.2, colorHex: '#0284c7', roughness: 0.26, metalness: 0.35 },
      { kind: 'cone', x: 0, y: 0.22, z: 2.4, sx: 1.9, sy: 1.5, sz: 1.8, colorHex: '#f8fafc', roughness: 0.28, metalness: 0.25 },
      { kind: 'box', x: 0, y: 0.78, z: -0.1, sx: 1.82, sy: 0.18, sz: 3.7, colorHex: '#f8fafc', roughness: 0.35, metalness: 0.18 },
      { kind: 'box', x: 0, y: 1.05, z: 0.72, sx: 1.62, sy: 0.42, sz: 0.14, colorHex: '#38bdf8', roughness: 0.12, metalness: 0.3, emissiveHex: '#0ea5e9', emissiveIntensity: 0.45 },
      { kind: 'box', x: 0, y: 0.45, z: -2.4, sx: 0.56, sy: 0.85, sz: 0.42, colorHex: '#1e293b', roughness: 0.45, metalness: 0.65 },
    ],
  },
];

export function loadSavedCreatorBlueprints(): CreatorBlueprint[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(CREATIONS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((b): b is CreatorBlueprint => b && typeof b.id === 'string' && Array.isArray(b.parts))
      .slice(0, MAX_SAVED_BLUEPRINTS);
  } catch {
    return [];
  }
}

export function saveCreatorBlueprints(list: readonly CreatorBlueprint[]): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(CREATIONS_STORAGE_KEY, JSON.stringify(list.slice(0, MAX_SAVED_BLUEPRINTS)));
  } catch {
    // ignore storage errors
  }
}
