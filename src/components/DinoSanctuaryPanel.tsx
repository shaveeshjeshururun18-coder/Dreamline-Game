import React, { useMemo, useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Drumstick,
  Heart,
  Leaf,
  Navigation,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Waves,
  X,
  Zap,
} from 'lucide-react';
import {
  DINO_SANCTUARY_SPECIES,
  isDinosaurIslandAllowedSpecies,
  type DinoSanctuaryHudState,
  type SanctuaryCategory,
} from '../game/dinoSanctuaryCatalog';
import type {
  DinoIslandTourHudState,
  DinoTourVehicleId,
} from '../game/dinoIslandTour';

interface DinoSanctuaryPanelProps {
  sanctuary: DinoSanctuaryHudState;
  dinoTour?: DinoIslandTourHudState;
  nearestGateName?: string;
  nearestGateOpen?: boolean;
  onSpawnSpecies: (speciesId: string) => void;
  onVisitSpecies?: (speciesId: string) => void;
  onDropFood: (kind: 'leaves' | 'meat') => void;
  onPetCreature: (creatureId?: string) => void;
  onFeedCreature: (creatureId?: string) => void;
  onInspectNearest: () => void;
  onCloseInspector: () => void;
  onResetSanctuary: () => void;
  onRefreshPopulation?: () => void;
  onRebalanceWildlife?: () => void;
  onBoardDinoTour?: (vehicleId: DinoTourVehicleId) => void;
  onStartRidingExploringDinoIsland?: () => void;
  onExitDinoTour?: () => void;
  onToggleGate?: () => void;
  onGoToNorthBridge?: () => void;
  onTriggerWave?: () => void;
  onToggleAutoWaves?: (enabled: boolean) => void;
}

type SanctuaryTabId = 'all' | Exclude<SanctuaryCategory, 'wildlife'>;

const CATEGORY_TABS: readonly { id: SanctuaryTabId; label: string; count: number }[] = [
  { id: 'all', label: 'All Dinos', count: 30 },
  { id: 'dino', label: 'Land Dinos', count: 26 },
  { id: 'ocean', label: 'Prehistoric Sea', count: 4 },
];

export const DinoSanctuaryPanel: React.FC<DinoSanctuaryPanelProps> = ({
  sanctuary,
  dinoTour,
  nearestGateName,
  nearestGateOpen,
  onSpawnSpecies,
  onVisitSpecies,
  onDropFood,
  onPetCreature,
  onFeedCreature,
  onInspectNearest,
  onCloseInspector,
  onResetSanctuary,
  onRefreshPopulation,
  onRebalanceWildlife,
  onBoardDinoTour,
  onStartRidingExploringDinoIsland,
  onExitDinoTour,
  onToggleGate,
  onGoToNorthBridge,
  onTriggerWave,
  onToggleAutoWaves,
}) => {
  const [spawnDrawerOpen, setSpawnDrawerOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<SanctuaryTabId>('all');
  const [query, setQuery] = useState('');

  const filteredSpecies = useMemo(() => {
    const q = query.trim().toLowerCase();
    return DINO_SANCTUARY_SPECIES.filter((s) => {
      if (!isDinosaurIslandAllowedSpecies(s)) return false;
      if (activeTab !== 'all' && s.category !== activeTab) return false;
      if (!q) return true;
      return s.speciesName.toLowerCase().includes(q) || s.id.toLowerCase().includes(q);
    });
  }, [activeTab, query]);

  const selected = sanctuary.selectedCreature;

  return (
    <div
      data-testid="dino-sanctuary-panel"
      className="mt-1.5 pt-1.5 border-t border-emerald-400/30 flex flex-col gap-1.5 pointer-events-auto"
    >
      {/* Compact Sanctuary Header + Strict Prehistoric Breakdown */}
      <div className="flex flex-wrap items-center justify-between gap-1.5 text-[11px]">
        <div className="flex items-center gap-1.5 min-w-0">
          <Sparkles className="w-3.5 h-3.5 text-emerald-300 shrink-0" />
          <span className="font-semibold text-emerald-200 truncate">
            Pure Dinosaur Sanctuary
          </span>
          <span className="font-mono-tabular px-1.5 py-0.5 rounded bg-emerald-950/90 border border-emerald-400/35 text-emerald-200 text-[10px]">
            {sanctuary.population} Living
          </span>
        </div>
        <span className="font-mono-tabular text-[10px] text-emerald-200/80">
          {sanctuary.dinoCount} Dinosaurs · {sanctuary.oceanCount} Marine Reptiles
        </span>
      </div>

      {/* Live Seasonal Migration Banner */}
      {sanctuary.migration && (
        <div
          data-testid="dino-migration-bar"
          className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#10221C] border border-teal-400/35 text-[10px]"
        >
          <span className="font-semibold text-teal-200">
            {sanctuary.migration.headline} · {sanctuary.migration.weatherModifierLabel}
          </span>
          <span className="text-amber-200/90">
            {sanctuary.migration.detail}
          </span>
        </div>
      )}

      {/* Real-Time Procedural Wave Status & Clearing Coverage */}
      <div
        data-testid="sanctuary-wave-bar"
        className="flex flex-wrap items-center justify-between gap-1.5 px-2 py-1 rounded bg-[#0E1E18] border border-amber-400/30 text-[10px]"
      >
        <div className="flex flex-wrap items-center gap-1.5 text-amber-200/95">
          <span className="font-semibold text-amber-300">
            Wave #{sanctuary.wave.waveNumber}
          </span>
          <span className="text-rose-200/90 font-mono-tabular">
            {sanctuary.wave.predatorCount} Predators
          </span>
          <span className="text-emerald-200/90 font-mono-tabular">
            {sanctuary.wave.herbivoreCount} Herbivores
          </span>
          <span className="text-sky-200/85 font-mono-tabular">
            Clearings {sanctuary.wave.filledClearings}/{sanctuary.wave.totalClearings}
          </span>
        </div>
        <div className="flex items-center gap-1">
          {onTriggerWave && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="sanctuary-spawn-wave-btn"
              onClick={(e) => {
                e.stopPropagation();
                onTriggerWave();
              }}
              className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/40 border border-amber-300/50 text-amber-100 font-semibold cursor-pointer"
            >
              <Zap className="w-3 h-3" />
              <span>Spawn Wave</span>
            </button>
          )}
          {onToggleAutoWaves && (
            <button
              type="button"
              tabIndex={-1}
              data-testid="sanctuary-auto-waves-btn"
              onClick={(e) => {
                e.stopPropagation();
                onToggleAutoWaves(!sanctuary.wave.enabled);
              }}
              className={`px-1.5 py-0.5 rounded border font-semibold cursor-pointer font-mono-tabular ${
                sanctuary.wave.enabled
                  ? 'bg-emerald-500/25 border-emerald-300/55 text-emerald-100'
                  : 'bg-slate-800/80 border-slate-500/45 text-slate-300'
              }`}
            >
              {sanctuary.wave.enabled
                ? `Auto ${sanctuary.wave.nextWaveInSec}s`
                : 'Auto OFF'}
            </button>
          )}
        </div>
      </div>

      {/* Live Guided Island Tourism Bar (Tour Train · Safari Tour Bus · Guided Tour Car) */}
      {dinoTour && (
        <div
          data-testid="dino-tour-guide-bar"
          className="flex flex-col gap-1 px-2 py-1.5 rounded bg-[#0C1D24] border border-sky-400/35 text-[10px]"
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <span className="font-semibold text-sky-200">
              Tour Guide · Stop {dinoTour.activeStopOrder}/{dinoTour.totalStops}:{' '}
              <span className="text-amber-300">{dinoTour.activeStopName}</span>
            </span>
            <span className="font-mono-tabular text-sky-300/80">
              Next: {dinoTour.nextStopName} ({dinoTour.nextStopDistanceM}m)
            </span>
          </div>
          <p className="text-[10px] leading-snug text-slate-200/90">
            {dinoTour.activeGuideText}
          </p>
          <div className="flex flex-wrap items-center gap-1 pt-0.5">
            {onStartRidingExploringDinoIsland && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="dino-riding-exploring-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  if (dinoTour.ridingVehicleId && dinoTour.slowScenicExplore) {
                    onExitDinoTour?.();
                  } else {
                    onStartRidingExploringDinoIsland();
                  }
                }}
                className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                  dinoTour.ridingVehicleId && dinoTour.slowScenicExplore
                    ? 'bg-emerald-400 text-slate-950 border-emerald-100'
                    : 'bg-amber-500/90 hover:bg-amber-400 text-slate-950 border-amber-200'
                }`}
              >
                {dinoTour.ridingVehicleId && dinoTour.slowScenicExplore
                  ? 'Exit Scenic Ride'
                  : 'Riding and Exploring the Dinosaur Island'}
              </button>
            )}
            {dinoTour.vehicles.map((v) => {
              const active = dinoTour.ridingVehicleId === v.id && !dinoTour.slowScenicExplore;
              return (
                <button
                  key={v.id}
                  type="button"
                  tabIndex={-1}
                  data-testid={`dino-tour-board-${v.id}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (dinoTour.ridingVehicleId === v.id) {
                      onExitDinoTour?.();
                    } else {
                      onBoardDinoTour?.(v.id);
                    }
                  }}
                  className={`px-2 py-0.5 rounded border font-semibold cursor-pointer ${
                    active
                      ? 'bg-amber-400 text-slate-950 border-amber-200'
                      : 'bg-sky-950/90 hover:bg-sky-900 text-sky-100 border-sky-400/45'
                  }`}
                >
                  {dinoTour.ridingVehicleId === v.id ? `Exit ${v.shortLabel}` : `Ride ${v.shortLabel}`}
                </button>
              );
            })}
            {onRebalanceWildlife && (
              <button
                type="button"
                tabIndex={-1}
                data-testid="sanctuary-rebalance-wildlife-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  onRebalanceWildlife();
                }}
                className="px-2 py-0.5 rounded border bg-emerald-950/90 hover:bg-emerald-900 text-emerald-200 border-emerald-400/45 font-semibold cursor-pointer"
              >
                Spread Dinos
              </button>
            )}
          </div>
        </div>
      )}

      {/* Quick Action Row */}
      <div className="flex flex-wrap items-center gap-1">
        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-toggle-spawn-btn"
          onClick={(e) => {
            e.stopPropagation();
            setSpawnDrawerOpen((v) => !v);
          }}
          className={`inline-flex items-center gap-1 px-2 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
            spawnDrawerOpen
              ? 'bg-emerald-500 text-[#0B1F16] border-emerald-300'
              : 'bg-[#12261D] hover:bg-[#193528] text-emerald-100 border-emerald-400/40'
          }`}
        >
          <Plus className="w-3 h-3" />
          <span>All 30 Dinosaurs</span>
          {spawnDrawerOpen ? (
            <ChevronUp className="w-3 h-3" />
          ) : (
            <ChevronDown className="w-3 h-3" />
          )}
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-drop-leaves-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDropFood('leaves');
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#18301E] hover:bg-[#22452B] border border-lime-400/40 text-lime-200 text-[10px] font-semibold cursor-pointer"
        >
          <Leaf className="w-3 h-3" />
          <span>Leaves</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-drop-meat-btn"
          onClick={(e) => {
            e.stopPropagation();
            onDropFood('meat');
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#331B1A] hover:bg-[#472422] border border-rose-400/40 text-rose-200 text-[10px] font-semibold cursor-pointer"
        >
          <Drumstick className="w-3 h-3" />
          <span>Meat</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-inspect-btn"
          onClick={(e) => {
            e.stopPropagation();
            onInspectNearest();
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#1A2836] hover:bg-[#24384C] border border-sky-400/40 text-sky-200 text-[10px] font-semibold cursor-pointer"
        >
          <Search className="w-3 h-3" />
          <span>Inspect</span>
        </button>

        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-pet-btn"
          onClick={(e) => {
            e.stopPropagation();
            onPetCreature(selected?.id);
          }}
          className="inline-flex items-center gap-1 px-2 py-1 rounded bg-[#331B2A] hover:bg-[#49253B] border border-pink-400/40 text-pink-200 text-[10px] font-semibold cursor-pointer"
        >
          <Heart className="w-3 h-3" />
          <span>Pet</span>
        </button>

        {onRefreshPopulation && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="refresh-population-btn"
            onClick={(e) => {
              e.stopPropagation();
              onRefreshPopulation();
            }}
            title="Instantly repopulate animals walking and running along paths nearby"
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-emerald-600/35 hover:bg-emerald-500/45 border border-emerald-300/60 text-emerald-100 text-[10px] font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3 h-3" />
            <span>Refresh Population</span>
          </button>
        )}

        {onToggleGate && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="dino-gate-switch-btn"
            onClick={(e) => {
              e.stopPropagation();
              onToggleGate();
            }}
            title={`Switch ${nearestGateName ?? 'Jurassic Grand Gate'} Open / Close`}
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-amber-600/30 hover:bg-amber-500/40 border border-amber-300/55 text-amber-100 text-[10px] font-semibold cursor-pointer"
          >
            <DoorOpen className="w-3 h-3" />
            <span>{nearestGateOpen ? 'Close Gate' : 'Open Gate'}</span>
          </button>
        )}

        {onGoToNorthBridge && (
          <button
            type="button"
            tabIndex={-1}
            data-testid="dino-north-bridge-btn"
            onClick={(e) => {
              e.stopPropagation();
              onGoToNorthBridge();
            }}
            title="Visit the North Grand Water Gate & Backside Ocean Water Bridge"
            className="inline-flex items-center gap-1 px-2 py-1 rounded bg-sky-600/30 hover:bg-sky-500/40 border border-sky-300/55 text-sky-100 text-[10px] font-semibold cursor-pointer"
          >
            <Waves className="w-3 h-3" />
            <span>North Bridge</span>
          </button>
        )}

        <button
          type="button"
          tabIndex={-1}
          data-testid="sanctuary-reset-btn"
          onClick={(e) => {
            e.stopPropagation();
            onResetSanctuary();
          }}
          title="Restore all 75 Sanctuary species"
          className="inline-flex items-center gap-1 px-1.5 py-1 rounded bg-[#1A2126] hover:bg-[#263038] border border-slate-500/40 text-slate-200 text-[10px] font-medium cursor-pointer"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Selected Creature Inspector Card */}
      {selected && (
        <div
          data-testid="sanctuary-inspector-card"
          className="rounded-md bg-[#0E1A16] border border-amber-300/45 p-2 text-[11px] text-[#F5EFEA] flex flex-col gap-1"
        >
          <div className="flex items-start justify-between gap-2">
            <div className="min-w-0">
              <div className="font-semibold text-amber-200 truncate">
                {selected.name}{' '}
                <span className="font-normal text-emerald-200/90">
                  · {selected.speciesName}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5 text-[10px]">
                <span className="px-1.5 py-0.5 rounded bg-emerald-950 border border-emerald-400/35 text-emerald-200 uppercase tracking-wide">
                  {selected.category === 'dino'
                    ? 'Dinosaur'
                    : selected.category === 'ocean'
                    ? 'Ocean'
                    : 'Wildlife'}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-950/80 border border-amber-400/35 text-amber-200">
                  {selected.diet === 'herbivore' ? 'Herbivore' : 'Carnivore'}
                </span>
                <span className="text-sky-200 font-medium">{selected.mood}</span>
                <span className="font-mono-tabular text-slate-300">
                  {selected.distanceM}m
                </span>
              </div>
            </div>
            <button
              type="button"
              tabIndex={-1}
              aria-label="Close creature inspector"
              onClick={(e) => {
                e.stopPropagation();
                onCloseInspector();
              }}
              className="p-0.5 rounded hover:bg-slate-800 text-slate-300 cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <p className="text-[10px] text-[#E6DDD4]/85 leading-snug">{selected.fact}</p>
          <div className="flex items-center gap-1.5 pt-0.5">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onPetCreature(selected.id);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-pink-500/25 hover:bg-pink-500/35 border border-pink-300/45 text-pink-100 text-[10px] font-semibold cursor-pointer"
            >
              <Heart className="w-3 h-3" />
              <span>Pet</span>
            </button>
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.stopPropagation();
                onFeedCreature(selected.id);
              }}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/25 hover:bg-amber-500/35 border border-amber-300/45 text-amber-100 text-[10px] font-semibold cursor-pointer"
            >
              {selected.diet === 'herbivore' ? (
                <Leaf className="w-3 h-3" />
              ) : (
                <Drumstick className="w-3 h-3" />
              )}
              <span>Feed Treat</span>
            </button>
          </div>
        </div>
      )}

      {/* Open-by-default 75-Species Sanctuary Animal Roster (Spawn right here OR Visit live on Island!) */}
      {spawnDrawerOpen && (
        <div
          data-testid="sanctuary-spawn-drawer"
          className="rounded-md bg-[#0D1714] border border-emerald-400/40 p-2 flex flex-col gap-1.5"
        >
          <div className="flex items-center gap-1">
            {CATEGORY_TABS.map((tab) => (
              <button
                key={tab.id}
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTab(tab.id);
                }}
                className={`flex-1 px-1.5 py-1 rounded text-[10px] font-semibold border cursor-pointer ${
                  activeTab === tab.id
                    ? 'bg-emerald-500/30 border-emerald-300/70 text-emerald-100'
                    : 'bg-[#13201C] border-emerald-500/20 text-slate-300 hover:text-emerald-100'
                }`}
              >
                {tab.label} ({tab.count})
              </button>
            ))}
          </div>
          <div className="flex items-center gap-1.5">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.stopPropagation()}
              placeholder="Filter dinosaurs (T-Rex, Raptor, Mosasaurus...)"
              className="w-full px-2 py-1 rounded bg-[#13211C] border border-emerald-500/25 text-[10px] text-[#ECF7F2] placeholder:text-slate-400 focus:outline-none focus:border-emerald-300/60"
            />
            {query && (
              <button
                type="button"
                tabIndex={-1}
                onClick={(e) => {
                  e.stopPropagation();
                  setQuery('');
                }}
                className="px-1.5 py-1 rounded bg-[#182923] border border-emerald-500/25 text-slate-300 hover:text-white text-[10px] cursor-pointer"
              >
                Clear
              </button>
            )}
          </div>
          <div className="text-[9px] text-emerald-200/75 flex items-center justify-between">
            <span>Click name to spawn right in front of you</span>
            {onVisitSpecies && <span>Arrow = Visit live animal</span>}
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1 max-h-40 overflow-y-auto pr-0.5">
            {filteredSpecies.map((spec) => (
              <div
                key={spec.id}
                className="flex items-stretch rounded bg-[#15241F] border border-emerald-400/25 overflow-hidden"
              >
                <button
                  type="button"
                  tabIndex={-1}
                  onClick={(e) => {
                    e.stopPropagation();
                    onSpawnSpecies(spec.id);
                  }}
                  className="flex-1 min-w-0 text-left px-1.5 py-1 hover:bg-[#1E362E] text-[10px] text-[#ECF7F2] truncate cursor-pointer"
                  title={`Spawn ${spec.speciesName} right here (${spec.diet})`}
                >
                  {spec.speciesName}
                </button>
                {onVisitSpecies && (
                  <button
                    type="button"
                    tabIndex={-1}
                    onClick={(e) => {
                      e.stopPropagation();
                      onVisitSpecies(spec.id);
                    }}
                    className="px-1.5 hover:bg-amber-500/30 border-l border-emerald-400/20 text-amber-200 flex items-center justify-center cursor-pointer shrink-0"
                    title={`Visit living ${spec.speciesName} on Dinosaur Island`}
                    aria-label={`Visit ${spec.speciesName}`}
                  >
                    <Navigation className="w-2.5 h-2.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
