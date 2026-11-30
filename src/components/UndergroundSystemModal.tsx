import React, { useMemo, useState } from 'react';
import {
  Car,
  Compass,
  Footprints,
  Layers,
  MapPin,
  MountainSnow,
  Navigation,
  Plane,
  Shield,
  Sparkles,
  TrainFront,
  X,
} from 'lucide-react';
import type { HudSnapshot } from '../game/types';
import {
  UNDERGROUND_ROAD_PORTALS,
  UNDERGROUND_ROAD_SEGMENTS,
  type UndergroundPortalId,
} from '../game/undergroundRoad';
import {
  UNDERGROUND_JUNCTIONS,
  UNDERGROUND_TRAVEL_PRESETS,
  getPortalShortName,
  getUndergroundPortalDistances,
  projectUndergroundToSvg,
  type UndergroundTravelPresetId,
} from '../game/undergroundHub';

type UndergroundTab = 'boulevard' | 'metro' | 'vault' | 'caverns';

interface UndergroundSystemModalProps {
  hud: HudSnapshot;
  onLaunchUndergroundBoulevard: (
    entryPortalId: UndergroundPortalId,
    destinationPortalId?: UndergroundPortalId,
    vehicleId?: string
  ) => void;
  onExitUndergroundRoad: (portalId?: UndergroundPortalId) => void;
  onEnterUndergroundMetro: (stationId?: 'metro_central' | 'metro_airport') => void;
  onExitUndergroundMetro: () => void;
  onJumpCombinedTrainSubway: () => void;
  onOpenHouseSecretTunnel: () => void;
  onEnterHouseSecretVault: () => void;
  onExitHouseSecretVault: () => void;
  onEnterCaves: () => void;
  onExitCaves: () => void;
  onClose: () => void;
}

export const UndergroundSystemModal: React.FC<UndergroundSystemModalProps> = ({
  hud,
  onLaunchUndergroundBoulevard,
  onExitUndergroundRoad,
  onEnterUndergroundMetro,
  onExitUndergroundMetro,
  onJumpCombinedTrainSubway,
  onOpenHouseSecretTunnel,
  onEnterHouseSecretVault,
  onExitHouseSecretVault,
  onEnterCaves,
  onExitCaves,
  onClose,
}) => {
  const initialTab: UndergroundTab = hud.inUndergroundMetro
    ? 'metro'
    : hud.homeVault.inVault
      ? 'vault'
      : hud.inUndergroundCave
        ? 'caverns'
        : 'boulevard';

  const [activeTab, setActiveTab] = useState<UndergroundTab>(initialTab);
  const [selectedEntryPortal, setSelectedEntryPortal] =
    useState<UndergroundPortalId>('central_valley');
  const [selectedDestPortal, setSelectedDestPortal] =
    useState<UndergroundPortalId>('airport_terminal');
  const [selectedPresetId, setSelectedPresetId] =
    useState<UndergroundTravelPresetId>('land_jeep');
  const [domainFilter, setDomainFilter] = useState<'all' | 'land' | 'rail' | 'air'>('all');

  const selectedPreset = useMemo(
    () =>
      UNDERGROUND_TRAVEL_PRESETS.find((p) => p.id === selectedPresetId) ??
      UNDERGROUND_TRAVEL_PRESETS[0],
    [selectedPresetId]
  );

  const filteredPresets = useMemo(
    () =>
      domainFilter === 'all'
        ? UNDERGROUND_TRAVEL_PRESETS
        : UNDERGROUND_TRAVEL_PRESETS.filter((p) => p.domain === domainFilter),
    [domainFilter]
  );

  const portalDistances = useMemo(
    () => getUndergroundPortalDistances(hud.playerX, hud.playerZ),
    [hud.playerX, hud.playerZ]
  );

  const playerSvg = useMemo(
    () => projectUndergroundToSvg(hud.playerX, hud.playerZ),
    [hud.playerX, hud.playerZ]
  );

  const entryPortalObj =
    UNDERGROUND_ROAD_PORTALS.find((p) => p.id === selectedEntryPortal) ??
    UNDERGROUND_ROAD_PORTALS[0];
  const destPortalObj =
    UNDERGROUND_ROAD_PORTALS.find((p) => p.id === selectedDestPortal) ??
    UNDERGROUND_ROAD_PORTALS[4];

  const isAnyUndergroundActive =
    Boolean(hud.inUndergroundRoad) ||
    Boolean(hud.inUndergroundMetro) ||
    Boolean(hud.homeVault.inVault) ||
    Boolean(hud.inUndergroundCave);

  const handlePrimaryLaunch = () => {
    const destArg = selectedDestPortal !== selectedEntryPortal ? selectedDestPortal : undefined;
    onLaunchUndergroundBoulevard(selectedEntryPortal, destArg, selectedPreset.vehicleId);
    onClose();
  };

  return (
    <div
      data-testid="underground-system-modal"
      role="dialog"
      aria-modal="true"
      aria-label="DREAMLINE Underground System Control Hub"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/82 p-3 sm:p-5 overflow-y-auto"
    >
      <div className="relative w-full max-w-5xl rounded-2xl bg-[#0d1422] border border-amber-400/40 shadow-2xl text-slate-100 overflow-hidden my-auto">
        {/* Top Architectural Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 sm:px-6 py-4 bg-gradient-to-r from-[#131d31] via-[#17233a] to-[#11192b] border-b border-amber-400/25">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-amber-400/15 border border-amber-300/45 flex items-center justify-center shrink-0">
              <Layers className="w-5 h-5 text-amber-300" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-amber-50 truncate">
                Underground Transit &amp; Tunnel System
              </h2>
              <p className="text-xs text-slate-300 truncate">
                28m-wide Open-Junction Subterranean Boulevard · Metro M1 · 1 KM Home Vault · Crystal Caverns
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {hud.inUndergroundRoad && (
              <button
                type="button"
                data-testid="underground-modal-exit-surface-btn"
                onClick={() => {
                  onExitUndergroundRoad();
                  onClose();
                }}
                className="px-3 py-2 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer transition-colors"
              >
                Return to Surface
              </button>
            )}
            <button
              type="button"
              aria-label="Close Underground System"
              data-testid="underground-modal-close-btn"
              onClick={onClose}
              className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600/60 text-slate-200 hover:text-white cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Network Selector Tabs */}
        <div
          role="tablist"
          aria-label="Underground Networks"
          className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 px-4 sm:px-6 py-2.5 bg-[#0a101b] border-b border-slate-800"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'boulevard'}
            data-testid="underground-tab-boulevard"
            onClick={() => setActiveTab('boulevard')}
            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'boulevard'
                ? 'bg-amber-400 text-slate-950 shadow'
                : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <Compass className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Tri-Modal Boulevard</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'metro'}
            data-testid="underground-tab-metro"
            onClick={() => setActiveTab('metro')}
            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'metro'
                ? 'bg-cyan-400 text-slate-950 shadow'
                : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <TrainFront className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Metro Line M1</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'vault'}
            data-testid="underground-tab-vault"
            onClick={() => setActiveTab('vault')}
            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'vault'
                ? 'bg-indigo-400 text-slate-950 shadow'
                : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <Shield className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">1 KM Home Vault</span>
          </button>

          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'caverns'}
            data-testid="underground-tab-caverns"
            onClick={() => setActiveTab('caverns')}
            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
              activeTab === 'caverns'
                ? 'bg-sky-400 text-slate-950 shadow'
                : 'bg-slate-900/90 text-slate-300 hover:bg-slate-800 border border-slate-700/70'
            }`}
          >
            <MountainSnow className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">Crystal Caverns</span>
          </button>
        </div>

        {/* Main Body */}
        <div className="p-4 sm:p-6 max-h-[76vh] overflow-y-auto">
          {activeTab === 'boulevard' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* LEFT: Interactive Subterranean Schematic Map */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300 truncate">
                    Interactive Underground Network Map
                  </h3>
                  <span className="text-[11px] font-mono-tabular text-slate-400 shrink-0 whitespace-nowrap">
                    Depth: -28m · 24m Vault Ceiling
                  </span>
                </div>

                <div className="rounded-xl bg-[#070c16] border border-slate-700/80 p-3">
                  <svg
                    viewBox="0 0 400 280"
                    className="w-full h-auto block select-none"
                    aria-label="Subterranean Boulevard Interactive Map"
                  >
                    {/* Subtle Architectural Grid */}
                    <defs>
                      <pattern id="ug-grid" width="25" height="25" patternUnits="userSpaceOnUse">
                        <path
                          d="M 25 0 L 0 0 0 25"
                          fill="none"
                          stroke="#1e293b"
                          strokeWidth="0.7"
                        />
                      </pattern>
                    </defs>
                    <rect x="0" y="0" width="400" height="280" fill="url(#ug-grid)" rx="8" />

                    {/* Tunnel Corridors (Outer Casing + Asphalt + Central Steel Rail) */}
                    {UNDERGROUND_ROAD_SEGMENTS.map((seg) => {
                      const a = projectUndergroundToSvg(seg.x0, seg.z0);
                      const b = projectUndergroundToSvg(seg.x1, seg.z1);
                      return (
                        <g key={seg.id}>
                          <line
                            x1={a.sx}
                            y1={a.sy}
                            x2={b.sx}
                            y2={b.sy}
                            stroke="#334155"
                            strokeWidth="16"
                            strokeLinecap="round"
                          />
                          <line
                            x1={a.sx}
                            y1={a.sy}
                            x2={b.sx}
                            y2={b.sy}
                            stroke="#1e293b"
                            strokeWidth="12"
                            strokeLinecap="round"
                          />
                          <line
                            x1={a.sx}
                            y1={a.sy}
                            x2={b.sx}
                            y2={b.sy}
                            stroke="#fbbf24"
                            strokeWidth="1.5"
                            strokeDasharray="4 4"
                            opacity="0.75"
                          />
                        </g>
                      );
                    })}

                    {/* Open-Span Junction Rotundas */}
                    {UNDERGROUND_JUNCTIONS.map((jct) => {
                      const pt = projectUndergroundToSvg(jct.x, jct.z);
                      return (
                        <circle
                          key={jct.id}
                          cx={pt.sx}
                          cy={pt.sy}
                          r="7"
                          fill="#0f172a"
                          stroke="#38bdf8"
                          strokeWidth="1.8"
                        />
                      );
                    })}

                    {/* Active Route Line (Entry -> Destination) */}
                    {selectedEntryPortal !== selectedDestPortal && (() => {
                      const ePt = projectUndergroundToSvg(
                        entryPortalObj.undergroundX,
                        entryPortalObj.undergroundZ
                      );
                      const dPt = projectUndergroundToSvg(
                        destPortalObj.undergroundX,
                        destPortalObj.undergroundZ
                      );
                      return (
                        <line
                          x1={ePt.sx}
                          y1={ePt.sy}
                          x2={dPt.sx}
                          y2={dPt.sy}
                          stroke="#34d399"
                          strokeWidth="2.2"
                          strokeDasharray="5 4"
                          opacity="0.85"
                        />
                      );
                    })()}

                    {/* Clickable Biome Hub Portals */}
                    {UNDERGROUND_ROAD_PORTALS.map((portal) => {
                      const pt = projectUndergroundToSvg(
                        portal.undergroundX,
                        portal.undergroundZ
                      );
                      const isEntry = portal.id === selectedEntryPortal;
                      const isDest = portal.id === selectedDestPortal;
                      const labelOffsetY =
                        portal.id === 'snow_summit' || portal.id === 'airport_terminal'
                          ? -14
                          : 20;
                      return (
                        <g
                          key={portal.id}
                          onClick={() => setSelectedEntryPortal(portal.id)}
                          className="cursor-pointer"
                        >
                          <circle
                            cx={pt.sx}
                            cy={pt.sy}
                            r={isEntry ? 11 : isDest ? 9.5 : 8}
                            fill={isEntry ? '#fbbf24' : isDest ? '#34d399' : '#0ea5e9'}
                            stroke="#0f172a"
                            strokeWidth="2.5"
                          />
                          <text
                            x={pt.sx}
                            y={pt.sy + labelOffsetY}
                            textAnchor="middle"
                            fill={isEntry ? '#fde68a' : isDest ? '#a7f3d0' : '#e2e8f0'}
                            fontSize="10"
                            fontWeight="700"
                          >
                            {getPortalShortName(portal.id)}
                          </text>
                        </g>
                      );
                    })}

                    {/* Live Player Position Pin when Underground */}
                    {hud.inUndergroundRoad && (
                      <g>
                        <circle
                          cx={playerSvg.sx}
                          cy={playerSvg.sy}
                          r="7"
                          fill="#f43f5e"
                          stroke="#ffffff"
                          strokeWidth="2"
                        />
                      </g>
                    )}
                  </svg>

                  {/* Map Legend */}
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 border-t border-slate-800 pt-2">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 inline-block" />
                      Entry Hub: <strong className="text-amber-200">{getPortalShortName(selectedEntryPortal)}</strong>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 inline-block" />
                      GPS Target: <strong className="text-emerald-200">{getPortalShortName(selectedDestPortal)}</strong>
                    </span>
                  </div>
                </div>

                {/* Quick Portal Directory List */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    All 5 Biome Portals — One-Click Entry or GPS Route
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5">
                    {portalDistances.map(({ portal, distanceM }) => {
                      const isEntry = portal.id === selectedEntryPortal;
                      const isDest = portal.id === selectedDestPortal;
                      return (
                        <div
                          key={portal.id}
                          className={`rounded-lg p-2 border flex items-center justify-between gap-2 ${
                            isEntry
                              ? 'bg-amber-400/12 border-amber-400/55'
                              : 'bg-slate-900/80 border-slate-700/70'
                          }`}
                        >
                          <button
                            type="button"
                            data-testid={`ug-select-entry-${portal.id}`}
                            onClick={() => setSelectedEntryPortal(portal.id)}
                            className="text-left min-w-0 flex-1 cursor-pointer"
                          >
                            <div className="text-xs font-bold text-white truncate flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-amber-300 shrink-0" />
                              {getPortalShortName(portal.id)}
                            </div>
                            <div className="text-[10px] text-slate-400 font-mono-tabular">
                              {hud.inUndergroundRoad ? `${distanceM}m away` : portal.regionLabel}
                            </div>
                          </button>
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              data-testid={`ug-set-dest-${portal.id}`}
                              onClick={() => setSelectedDestPortal(portal.id)}
                              className={`px-2 py-1 rounded text-[10px] font-semibold cursor-pointer ${
                                isDest
                                  ? 'bg-emerald-400 text-slate-950'
                                  : 'bg-slate-800 hover:bg-slate-700 text-emerald-200 border border-emerald-400/30'
                              }`}
                            >
                              GPS
                            </button>
                            <button
                              type="button"
                              data-testid={`ug-direct-go-${portal.id}`}
                              onClick={() => {
                                onLaunchUndergroundBoulevard(
                                  portal.id,
                                  selectedDestPortal !== portal.id ? selectedDestPortal : undefined,
                                  selectedPreset.vehicleId
                                );
                                onClose();
                              }}
                              className="px-2 py-1 rounded bg-amber-400 hover:bg-amber-300 text-slate-950 text-[10px] font-bold cursor-pointer"
                            >
                              Go
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* RIGHT: Mode & Vehicle Launch Console */}
              <div className="lg:col-span-6 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                      Choose Travel Mode &amp; Vehicle
                    </h3>
                    <div className="flex items-center gap-1">
                      {(
                        [
                          { id: 'all', label: 'All' },
                          { id: 'land', label: 'Road' },
                          { id: 'rail', label: 'Rail' },
                          { id: 'air', label: 'Air' },
                        ] as const
                      ).map((f) => (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => setDomainFilter(f.id)}
                          className={`px-2 py-0.5 rounded text-[10px] font-semibold cursor-pointer ${
                            domainFilter === f.id
                              ? 'bg-amber-400 text-slate-950'
                              : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                          }`}
                        >
                          {f.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {filteredPresets.map((preset) => {
                      const active = preset.id === selectedPresetId;
                      const Icon =
                        preset.domain === 'rail'
                          ? TrainFront
                          : preset.domain === 'air'
                            ? Plane
                            : preset.vehicleId === 'none'
                              ? Footprints
                              : Car;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          data-testid={`ug-preset-${preset.id}`}
                          onClick={() => setSelectedPresetId(preset.id)}
                          className={`flex items-start gap-2.5 p-2.5 rounded-xl border text-left cursor-pointer transition-colors ${
                            active
                              ? 'bg-amber-400/18 border-amber-400 text-white'
                              : 'bg-slate-900/85 border-slate-700/80 text-slate-200 hover:bg-slate-800'
                          }`}
                        >
                          <div
                            className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 ${
                              preset.domain === 'rail'
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : preset.domain === 'air'
                                  ? 'bg-sky-500/20 text-sky-300'
                                  : 'bg-amber-500/20 text-amber-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{preset.label}</div>
                            <div className="text-[10px] text-slate-400 truncate">
                              {preset.tagline}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Clear Driving / Navigation Guide Card */}
                  <div className="rounded-xl bg-[#111c30] border border-sky-400/25 p-3 text-xs text-slate-200 space-y-1">
                    <div className="font-semibold text-sky-200 flex items-center gap-1.5">
                      <Navigation className="w-3.5 h-3.5 text-sky-300" />
                      How the Open-Junction Underground Boulevard Works
                    </div>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      Every intersection is a wide, open-span rotunda with glowing directional signs.
                      Drive cars on the 2-lane asphalt avenue, pilot DL-402 on the central steel rail
                      (press A/D at junctions to branch), or fly through the 24m vaulted ceiling.
                      Use the bottom bar anytime to switch vehicles or surface cleanly.
                    </p>
                  </div>
                </div>

                {/* Primary Launch & Surface Action Footer */}
                <div className="space-y-2 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    data-testid="ug-launch-boulevard-btn"
                    onClick={handlePrimaryLaunch}
                    className="w-full py-3 px-4 rounded-xl bg-amber-400 hover:bg-amber-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 cursor-pointer shadow-lg transition-colors"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>
                      {hud.inUndergroundRoad ? 'Deploy' : 'Enter Underground'} with{' '}
                      {selectedPreset.label} at {getPortalShortName(selectedEntryPortal)}
                    </span>
                  </button>

                  {hud.inUndergroundRoad && (
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onExitUndergroundRoad(selectedDestPortal);
                          onClose();
                        }}
                        className="py-2 px-3 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-400/45 text-emerald-100 text-xs font-semibold cursor-pointer"
                      >
                        Surface at {getPortalShortName(selectedDestPortal)}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          onExitUndergroundRoad();
                          onClose();
                        }}
                        className="py-2 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 text-xs font-semibold cursor-pointer"
                      >
                        Surface at Nearest Hub
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'metro' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="rounded-xl bg-[#0b1829] border border-cyan-400/35 p-4 space-y-3">
                <div className="flex items-center gap-2 text-cyan-200 font-bold text-sm">
                  <TrainFront className="w-4 h-4" />
                  Underground Metro Line M1 (Central ↔ International Airport)
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  Two-level subterranean metro concourse with escalators, departure boards, and live
                  express subway shuttles connecting Central Blossom Valley directly to International
                  Airport Terminal 1.
                </p>
                <div className="rounded-lg bg-slate-950/70 border border-cyan-400/20 px-3 py-2 text-xs text-cyan-100 font-mono-tabular">
                  Live Status: <strong className="text-amber-300">{hud.subwayTrainStatus}</strong>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button
                    type="button"
                    data-testid="ug-metro-central-btn"
                    onClick={() => {
                      onEnterUndergroundMetro('metro_central');
                      onClose();
                    }}
                    className="py-2.5 px-3 rounded-lg bg-cyan-400 hover:bg-cyan-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Enter Central Metro
                  </button>
                  <button
                    type="button"
                    data-testid="ug-metro-airport-btn"
                    onClick={() => {
                      onEnterUndergroundMetro('metro_airport');
                      onClose();
                    }}
                    className="py-2.5 px-3 rounded-lg bg-cyan-500/25 hover:bg-cyan-500/40 border border-cyan-300/50 text-cyan-100 font-bold text-xs cursor-pointer"
                  >
                    Enter Airport T1 Metro
                  </button>
                </div>
              </div>

              <div className="rounded-xl bg-[#0d1c24] border border-emerald-400/35 p-4 space-y-3 flex flex-col justify-between">
                <div className="space-y-2">
                  <div className="text-emerald-200 font-bold text-sm">
                    Seamless Combined Rail (Subway → Surface → Sakura Grand Tunnel)
                  </div>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Board DL-402 inside the Underground Metro Subway Tunnel and ride seamlessly up
                    into daylight, across the 36.5m Sky Bridge, and straight through the Joined
                    Sakura Grand Tunnel alongside the Indian Express, Maglev, and Shinkansen!
                  </p>
                </div>
                <div className="space-y-2">
                  <button
                    type="button"
                    data-testid="ug-metro-combined-train-btn"
                    onClick={() => {
                      onJumpCombinedTrainSubway();
                      onClose();
                    }}
                    className="w-full py-2.5 px-4 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Board DL-402 in Subway Tunnel
                  </button>
                  {hud.inUndergroundMetro && (
                    <button
                      type="button"
                      onClick={() => {
                        onExitUndergroundMetro();
                        onClose();
                      }}
                      className="w-full py-2 px-4 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-100 font-semibold text-xs cursor-pointer"
                    >
                      Exit Metro to Surface
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'vault' && (
            <div className="rounded-xl bg-[#11152c] border border-indigo-400/35 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-indigo-200">
                    Secret 1.00 KM Underground Home Vault &amp; Superhero Garage
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Drive the Batmobile or any vehicle down your house&apos;s secret blast-gate tunnel
                    into the 1 KM subterranean mega-chamber &amp; hero costume armory.
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-md bg-indigo-500/20 border border-indigo-300/40 text-xs font-mono-tabular text-indigo-100">
                  {hud.homeVault.inVault ? 'Inside Vault' : 'Vault Ready'}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <button
                  type="button"
                  data-testid="ug-vault-enter-btn"
                  onClick={() => {
                    onEnterHouseSecretVault();
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-lg bg-indigo-400 hover:bg-indigo-300 text-slate-950 font-bold text-xs cursor-pointer"
                >
                  Enter 1 KM Secret Vault
                </button>
                <button
                  type="button"
                  data-testid="ug-vault-open-tunnel-btn"
                  onClick={() => {
                    onOpenHouseSecretTunnel();
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-lg bg-amber-400/20 hover:bg-amber-400/35 border border-amber-300/45 text-amber-100 font-bold text-xs cursor-pointer"
                >
                  Open Secret Blast Tunnel
                </button>
                <button
                  type="button"
                  data-testid="ug-vault-exit-btn"
                  onClick={() => {
                    onExitHouseSecretVault();
                    onClose();
                  }}
                  className="py-2.5 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-600 text-slate-100 font-semibold text-xs cursor-pointer"
                >
                  Elevator Up to House
                </button>
              </div>
            </div>
          )}

          {activeTab === 'caverns' && (
            <div className="rounded-xl bg-[#0d1c2e] border border-sky-400/35 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-sky-200">
                    Frozen Kingdom 6-Area Subterranean Crystal Caverns
                  </h3>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Explore 6 glowing subterranean chambers linked by 9 luminous ice-crystal passages
                    beneath Panimalai Snow Summit.
                  </p>
                </div>
                {hud.caveAreaName && (
                  <span className="px-2.5 py-1 rounded-md bg-sky-500/20 border border-sky-300/40 text-xs font-semibold text-sky-100">
                    {hud.caveAreaName}
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2.5">
                {!hud.inUndergroundCave ? (
                  <button
                    type="button"
                    data-testid="ug-caverns-enter-btn"
                    onClick={() => {
                      onEnterCaves();
                      onClose();
                    }}
                    className="py-2.5 px-5 rounded-lg bg-sky-400 hover:bg-sky-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Descend Into Crystal Caverns
                  </button>
                ) : (
                  <button
                    type="button"
                    data-testid="ug-caverns-exit-btn"
                    onClick={() => {
                      onExitCaves();
                      onClose();
                    }}
                    className="py-2.5 px-5 rounded-lg bg-emerald-400 hover:bg-emerald-300 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    Return to Frozen Kingdom Surface
                  </button>
                )}
              </div>
            </div>
          )}

          {!isAnyUndergroundActive && activeTab === 'boulevard' && (
            <div className="mt-4 pt-3 border-t border-slate-800/90 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-400">
              <span>Tip: You can also drive, ride the train, or fly directly into any of the 5 golden surface tunnel portals.</span>
              <span className="text-amber-300 font-semibold">Zero blocking walls · Safe portal spawn</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
