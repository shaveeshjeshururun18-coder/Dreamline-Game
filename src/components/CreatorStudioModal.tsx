import React, { useRef, useState } from 'react';
import {
  Binoculars,
  Box,
  Cpu,
  Flag,
  Layers,
  Loader2,
  Sparkles,
  Trash2,
  Upload,
  Wand2,
  Waves,
  X,
} from 'lucide-react';
import {
  STARTER_BLUEPRINTS,
  sanitizeCreatorBlueprint,
  type CreatorBlueprint,
  type SpawnedCreationSummary,
  type StarterBlueprintTemplate,
} from '../game/creatorStudio';

interface CreatorStudioModalProps {
  playerX: number;
  playerY: number;
  playerZ: number;
  playerHeading: number;
  summaries: SpawnedCreationSummary[];
  onSpawnBlueprint: (blueprint: CreatorBlueprint) => void;
  onImportGlb: (file: File, targetHeightM: number) => Promise<void>;
  onRemoveItem: (id: string) => void;
  onClearAll: () => void;
  onTeleportGrandPrix: (spawnRacer?: boolean) => void;
  onTeleportVoxelSky: () => void;
  onTeleportCanalDistrict?: () => void;
  onTeleportWildlifeIsland?: () => void;
  onClose: () => void;
}

type StudioTab = 'ai' | 'glb' | 'list';

export const CreatorStudioModal: React.FC<CreatorStudioModalProps> = ({
  playerX,
  playerY,
  playerZ,
  playerHeading,
  summaries,
  onSpawnBlueprint,
  onImportGlb,
  onRemoveItem,
  onClearAll,
  onTeleportGrandPrix,
  onTeleportVoxelSky,
  onTeleportCanalDistrict,
  onTeleportWildlifeIsland,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('ai');
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [glbHeightM, setGlbHeightM] = useState(4.5);
  const [isImportingGlb, setIsImportingGlb] = useState(false);
  const [glbError, setGlbError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const computeFrontAnchor = () => {
    const dist = 12;
    return {
      x: Math.round((playerX + Math.sin(playerHeading) * dist) * 10) / 10,
      y: Math.round(Math.max(0, playerY) * 10) / 10,
      z: Math.round((playerZ + Math.cos(playerHeading) * dist) * 10) / 10,
    };
  };

  const handleGenerateAi = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = prompt.trim();
    if (!cleaned || isGenerating) return;
    setIsGenerating(true);
    setAiError(null);
    setStatusMessage(null);

    try {
      const response = await fetch('/api/creator/generate-blueprint', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: cleaned }),
      });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) {
        const msg =
          typeof payload?.error === 'string' && payload.error.trim().length > 0
            ? payload.error
            : `Blueprint service returned HTTP ${response.status}.`;
        setAiError(msg);
        return;
      }

      const rawBlueprint = payload?.blueprint ?? payload;
      const anchor = computeFrontAnchor();
      const blueprint = sanitizeCreatorBlueprint(
        rawBlueprint,
        anchor.x,
        anchor.y,
        anchor.z,
        cleaned,
        'ai_gemini'
      );
      onSpawnBlueprint(blueprint);
      setStatusMessage(`Spawned "${blueprint.name}" (${blueprint.parts.length} parts) ahead of you.`);
      setPrompt('');
    } catch (err) {
      setAiError(
        err instanceof Error
          ? err.message
          : 'Could not reach the 3D Creator Studio backend service.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSpawnStarter = (template: StarterBlueprintTemplate) => {
    setAiError(null);
    const anchor = computeFrontAnchor();
    const blueprint = sanitizeCreatorBlueprint(
      {
        name: template.name,
        tamilName: template.tamilName,
        description: template.description,
        parts: template.parts,
      },
      anchor.x,
      anchor.y,
      anchor.z,
      template.name,
      'starter_blueprint'
    );
    onSpawnBlueprint(blueprint);
    setStatusMessage(`Built "${blueprint.name}" right in front of you.`);
  };

  const handleGlbFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setGlbError(null);
    setStatusMessage(null);
    setIsImportingGlb(true);
    try {
      await onImportGlb(file, glbHeightM);
      setStatusMessage(`Imported "${file.name}" scaled to ${glbHeightM.toFixed(1)}m ahead of you.`);
      setActiveTab('list');
    } catch (err) {
      setGlbError(
        err instanceof Error
          ? err.message
          : 'Failed to parse 3D model. Make sure it is a valid .glb or .gltf file.'
      );
    } finally {
      setIsImportingGlb(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  return (
    <div
      data-testid="creator-studio-modal"
      role="dialog"
      aria-modal="true"
      aria-label="DREAMLINE 3D Creator Studio"
      className="fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 sm:p-6"
    >
      <div className="w-full max-w-3xl max-h-[88vh] flex flex-col rounded-xl bg-[#161124] border border-[#F5D6C0]/28 text-[#FAF5EF] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#1E1731] border-b border-[#F5D6C0]/18">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-lg bg-[#2C2248] border border-amber-300/40 flex items-center justify-center shrink-0">
              <Wand2 className="w-5 h-5 text-[#F4BE98]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-lg font-semibold tracking-wide text-[#FAF5EF] truncate">
                3D Creator Studio
              </h2>
              <p className="text-xs text-[#D9C6BA] truncate">
                Generate live 3D structures, import .GLB/.GLTF meshes, or visit creator worlds
              </p>
            </div>
          </div>
          <button
            type="button"
            data-testid="creator-close-btn"
            aria-label="Close Creator Studio"
            onClick={onClose}
            className="min-h-[40px] w-10 h-10 flex items-center justify-center rounded-md bg-[#2A2143] hover:bg-[#382C59] border border-[#F5D6C0]/20 text-[#FAF5EF] transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Tabs */}
        <div
          role="tablist"
          aria-label="Creator Studio Sections"
          className="flex items-center gap-1.5 px-5 py-2.5 bg-[#1B152C] border-b border-[#F5D6C0]/14"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'ai'}
            data-testid="creator-tab-ai"
            onClick={() => setActiveTab('ai')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'ai'
                ? 'bg-[#F4BE98] text-[#1D162E]'
                : 'bg-[#261F3E] text-[#E6D7CE] hover:bg-[#322952]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>AI 3D Builder</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'glb'}
            data-testid="creator-tab-glb"
            onClick={() => setActiveTab('glb')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'glb'
                ? 'bg-[#F4BE98] text-[#1D162E]'
                : 'bg-[#261F3E] text-[#E6D7CE] hover:bg-[#322952]'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Import .GLB / .GLTF</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'list'}
            data-testid="creator-tab-list"
            onClick={() => setActiveTab('list')}
            className={`min-h-[38px] px-3.5 py-1.5 rounded-md text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer ${
              activeTab === 'list'
                ? 'bg-[#F4BE98] text-[#1D162E]'
                : 'bg-[#261F3E] text-[#E6D7CE] hover:bg-[#322952]'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            <span>My Creations ({summaries.length})</span>
          </button>
        </div>

        {/* Status Banner */}
        {statusMessage && (
          <div
            role="status"
            data-testid="creator-status-banner"
            className="mx-5 mt-3 px-3.5 py-2 rounded-md bg-emerald-950 border border-emerald-400/45 text-xs text-emerald-100 flex items-center justify-between gap-2"
          >
            <span>{statusMessage}</span>
            <button
              type="button"
              onClick={onClose}
              className="px-2.5 py-1 rounded bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-semibold text-[11px] cursor-pointer shrink-0"
            >
              View in World
            </button>
          </div>
        )}

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {activeTab === 'ai' && (
            <>
              <form onSubmit={handleGenerateAi} className="space-y-3">
                <label
                  htmlFor="creator-ai-prompt"
                  className="block text-xs font-semibold uppercase tracking-wider text-[#F4C9AD]"
                >
                  Describe a 3D Landmark or Structure
                </label>
                <textarea
                  id="creator-ai-prompt"
                  data-testid="creator-ai-prompt"
                  rows={3}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="Example: A brass coastal lighthouse with twin lanterns, spiral observation ring, and glowing cyan crystal spire"
                  className="w-full rounded-lg bg-[#100C1B] border border-[#F5D6C0]/24 px-3.5 py-2.5 text-sm text-[#FAF5EF] placeholder:text-[#9A8CA8] focus:outline-none focus:border-[#F4BE98]"
                />
                {aiError && (
                  <div
                    role="alert"
                    data-testid="creator-ai-error"
                    className="px-3.5 py-2 rounded-md bg-rose-950 border border-rose-400/45 text-xs text-rose-100"
                  >
                    {aiError}
                  </div>
                )}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] text-[#B8A7C2]">
                    Spawns 12m ahead of your current position and saves automatically.
                  </span>
                  <button
                    type="submit"
                    data-testid="creator-generate-btn"
                    disabled={isGenerating || prompt.trim().length === 0}
                    className="min-h-[40px] px-4 py-2 rounded-md bg-[#F4BE98] hover:bg-[#FAD1B2] disabled:opacity-45 disabled:cursor-not-allowed text-[#1D162E] text-xs font-bold flex items-center gap-2 transition-colors cursor-pointer"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Designing Blueprint...</span>
                      </>
                    ) : (
                      <>
                        <Cpu className="w-4 h-4" />
                        <span>Generate &amp; Spawn in 3D</span>
                      </>
                    )}
                  </button>
                </div>
              </form>

              <div className="border-t border-[#F5D6C0]/16 pt-4 space-y-3">
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4C9AD]">
                    Instant Starter Blueprints
                  </h3>
                  <span className="text-[11px] text-[#B8A7C2]">Works offline, 1-click spawn</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {STARTER_BLUEPRINTS.map((tpl) => (
                    <div
                      key={tpl.id}
                      className="rounded-lg bg-[#1F1934] border border-[#F5D6C0]/18 p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-baseline justify-between gap-2">
                          <h4 className="font-display text-sm font-semibold text-[#FAF5EF]">
                            {tpl.name}
                          </h4>
                          <span className="text-[10px] font-mono-tabular text-[#D9C6BA]">
                            {tpl.parts.length} parts
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#C9B8C8] leading-relaxed">
                          {tpl.description}
                        </p>
                      </div>
                      <button
                        type="button"
                        data-testid={`creator-starter-btn-${tpl.id}`}
                        onClick={() => handleSpawnStarter(tpl)}
                        className="min-h-[36px] px-3 py-1.5 rounded-md bg-[#2E244C] hover:bg-[#3D3063] border border-[#F4BE98]/35 text-[#FCE2C8] text-xs font-semibold transition-colors cursor-pointer text-center"
                      >
                        Spawn Ahead
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </>
          )}

          {activeTab === 'glb' && (
            <div className="space-y-4">
              <div className="rounded-lg bg-[#1F1934] border border-[#F5D6C0]/20 p-4 space-y-3">
                <h3 className="font-display text-sm font-semibold text-[#FAF5EF]">
                  Import Custom .GLB or .GLTF 3D Model
                </h3>
                <p className="text-xs text-[#CFC0CE] leading-relaxed">
                  Load any local Three.js-compatible .glb or .gltf asset directly into the open world.
                  Models are automatically grounded, normalized to your chosen height, and skeletal
                  animations play automatically.
                </p>

                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between text-xs">
                    <label htmlFor="glb-height-range" className="font-medium text-[#FCE2C8]">
                      Target Model Height
                    </label>
                    <span className="font-mono-tabular font-semibold text-[#F4BE98]">
                      {glbHeightM.toFixed(1)} m
                    </span>
                  </div>
                  <input
                    id="glb-height-range"
                    data-testid="creator-glb-height-slider"
                    type="range"
                    min={1.5}
                    max={16}
                    step={0.5}
                    value={glbHeightM}
                    onChange={(e) => setGlbHeightM(Number(e.target.value))}
                    className="w-full accent-[#F4BE98] cursor-pointer"
                  />
                </div>

                <div className="pt-2">
                  <label
                    htmlFor="creator-glb-file-input"
                    className="inline-flex min-h-[42px] px-4 py-2 rounded-md bg-[#F4BE98] hover:bg-[#FAD1B2] text-[#1D162E] text-xs font-bold items-center gap-2 transition-colors cursor-pointer"
                  >
                    {isImportingGlb ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Parsing 3D Mesh...</span>
                      </>
                    ) : (
                      <>
                        <Upload className="w-4 h-4" />
                        <span>Choose .GLB / .GLTF File</span>
                      </>
                    )}
                  </label>
                  <input
                    ref={fileInputRef}
                    id="creator-glb-file-input"
                    data-testid="creator-glb-file-input"
                    type="file"
                    accept=".glb,.gltf"
                    disabled={isImportingGlb}
                    onChange={handleGlbFileSelected}
                    className="sr-only"
                  />
                </div>

                {glbError && (
                  <div
                    role="alert"
                    data-testid="creator-glb-error"
                    className="px-3.5 py-2 rounded-md bg-rose-950 border border-rose-400/45 text-xs text-rose-100"
                  >
                    {glbError}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'list' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#F4C9AD]">
                  Active World Creations ({summaries.length})
                </h3>
                {summaries.length > 0 && (
                  <button
                    type="button"
                    data-testid="creator-clear-all-btn"
                    onClick={onClearAll}
                    className="min-h-[34px] px-3 py-1 rounded-md bg-rose-950 hover:bg-rose-900 border border-rose-400/45 text-rose-100 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Clear All</span>
                  </button>
                )}
              </div>

              {summaries.length === 0 ? (
                <div className="rounded-lg bg-[#1F1934] border border-[#F5D6C0]/16 p-6 text-center space-y-2">
                  <p className="text-sm font-medium text-[#EAE0D8]">
                    No custom 3D creations spawned yet
                  </p>
                  <p className="text-xs text-[#B8A7C2]">
                    Use AI 3D Builder, pick a starter blueprint, or import a .GLB file to place
                    structures in the world.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {summaries.map((item) => (
                    <div
                      key={item.id}
                      data-testid={`creator-item-${item.id}`}
                      className="rounded-lg bg-[#1F1934] border border-[#F5D6C0]/18 px-4 py-3 flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-display text-sm font-semibold text-[#FAF5EF] truncate">
                            {item.name}
                          </span>
                          <span className="text-[10px] font-mono-tabular uppercase tracking-wide px-1.5 py-0.5 rounded bg-[#2D234A] text-[#F4C9AD]">
                            {item.kind === 'glb_model' ? '.GLB Mesh' : `${item.partCount} parts`}
                          </span>
                          {item.hasAnimation && (
                            <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/40 text-emerald-200">
                              Animated
                            </span>
                          )}
                        </div>
                        <div className="mt-0.5 text-[11px] text-[#C4B4CE] font-mono-tabular">
                          Pos ({Math.round(item.x)}, {Math.round(item.y)}, {Math.round(item.z)}) ·{' '}
                          {item.description}
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name}`}
                        onClick={() => onRemoveItem(item.id)}
                        className="min-h-[36px] px-2.5 py-1.5 rounded-md bg-rose-950/90 hover:bg-rose-900 border border-rose-400/40 text-rose-100 text-xs font-semibold flex items-center gap-1 cursor-pointer shrink-0"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        <span>Remove</span>
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Always-Visible Footer: Quick Jump to New Playable 3D Worlds */}
        <div className="px-5 py-3 bg-[#1B152C] border-t border-[#F5D6C0]/16 flex flex-wrap items-center justify-between gap-2.5">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#F4C9AD]">
            Playable 3D Worlds
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              data-testid="creator-teleport-gp-btn"
              onClick={() => {
                onTeleportGrandPrix(true);
                onClose();
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#2A1D2B] hover:bg-[#3A273B] border border-amber-400/50 text-amber-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Flag className="w-4 h-4 text-amber-300 shrink-0" />
              <span>Vega Grand Prix Circuit</span>
            </button>

            <button
              type="button"
              data-testid="creator-teleport-voxel-btn"
              onClick={() => {
                onTeleportVoxelSky();
                onClose();
              }}
              className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#162738] hover:bg-[#1E364D] border border-cyan-400/50 text-cyan-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
            >
              <Box className="w-4 h-4 text-cyan-300 shrink-0" />
              <span>Vaanam Voxel Sky Isles</span>
            </button>
            {onTeleportCanalDistrict && (
              <button
                type="button"
                data-testid="creator-teleport-canal-btn"
                onClick={() => {
                  onTeleportCanalDistrict();
                  onClose();
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#2B1B2E] hover:bg-[#3D2542] border border-pink-400/50 text-pink-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Waves className="w-4 h-4 text-pink-300 shrink-0" />
                <span>Sakura Horikawa Canal</span>
              </button>
            )}
            {onTeleportWildlifeIsland && (
              <button
                type="button"
                data-testid="creator-teleport-wildlife-btn"
                onClick={() => {
                  onTeleportWildlifeIsland();
                  onClose();
                }}
                className="min-h-[38px] px-3.5 py-1.5 rounded-md bg-[#122B1E] hover:bg-[#193D2A] border border-emerald-400/50 text-emerald-200 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer"
              >
                <Binoculars className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Vana Wildlife Island</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
