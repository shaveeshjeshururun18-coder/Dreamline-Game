import React, { useEffect, useState } from 'react';
import { Check, Keyboard, Phone, RotateCcw, Smartphone, Snowflake, Trash2, X } from 'lucide-react';
import type {
  DayCyclePreference,
  GameSettings,
  GraphicsQuality,
  HudSnapshot,
  SeasonType,
  SizeMode,
  WeatherType,
} from '../game/types';
import { SEASON_LABELS, WEATHER_LABELS } from '../game/timeWeather';
import {
  getCatalogueVehicleById,
  VEHICLE_CATALOGUE,
  type CatalogueVehicleId,
} from '../game/vehicleCatalogue';
import {
  clearHotkeyForVehicle,
  clearVehicleHotkey,
  formatHotkeyLetter,
  getHotkeyForVehicle,
  normalizeHotkeyCode,
  PRESET_VEHICLE_HOTKEYS,
  QUICK_HOTKEY_CODES,
  setVehicleHotkey,
  type VehicleHotkeyMap,
} from '../game/vehicleHotkeys';

interface PauseSettingsModalProps {
  isTitleSettingsOnly: boolean;
  settings: GameSettings;
  hud: HudSnapshot;
  vehicleHotkeys: VehicleHotkeyMap;
  onUpdateVehicleHotkeys: (next: VehicleHotkeyMap) => void;
  onUpdateSettings: (next: GameSettings) => void;
  onChangeWeather: (weather: WeatherType) => void;
  onChangeSeason: (season: SeasonType) => void;
  onSetSizeMode: (mode: SizeMode) => void;
  onToggleGiantSmall: () => void;
  onSetSnowmanRescueEnabled?: (enabled: boolean) => void;
  onOpenMobilePhone?: () => void;
  onOpenAndroidApp: () => void;
  onResume: () => void;
  onSaveJourney: () => void;
  onReturnToTitle: () => void;
}

export const PauseSettingsModal: React.FC<PauseSettingsModalProps> = ({
  isTitleSettingsOnly,
  settings,
  hud,
  vehicleHotkeys,
  onUpdateVehicleHotkeys,
  onUpdateSettings,
  onChangeWeather,
  onChangeSeason,
  onSetSizeMode,
  onToggleGiantSmall,
  onSetSnowmanRescueEnabled,
  onOpenMobilePhone,
  onOpenAndroidApp,
  onResume,
  onSaveJourney,
  onReturnToTitle,
}) => {
  const [tab, setTab] = useState<'menu' | 'settings' | 'keys'>(
    isTitleSettingsOnly ? 'settings' : 'menu'
  );
  const [savedToast, setSavedToast] = useState(false);
  const [capturingVehicleId, setCapturingVehicleId] = useState<CatalogueVehicleId | null>(null);
  const [hotkeyNotice, setHotkeyNotice] = useState<string | null>(null);

  useEffect(() => {
    if (!capturingVehicleId) return;
    const onKeyDown = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopPropagation();
      if (e.code === 'Escape') {
        setCapturingVehicleId(null);
        setHotkeyNotice(null);
        return;
      }
      const normalized = normalizeHotkeyCode(e.code) ?? normalizeHotkeyCode(e.key);
      if (!normalized) {
        setHotkeyNotice('Pick any letter A–Z except W, A, S, or D.');
        return;
      }
      const next = setVehicleHotkey(vehicleHotkeys, normalized, capturingVehicleId);
      onUpdateVehicleHotkeys(next);
      const vehicleName = getCatalogueVehicleById(capturingVehicleId)?.name ?? capturingVehicleId;
      setHotkeyNotice(`Bound key ${formatHotkeyLetter(normalized)} → ${vehicleName}`);
      setCapturingVehicleId(null);
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [capturingVehicleId, vehicleHotkeys, onUpdateVehicleHotkeys]);

  const activeHotkeyEntries = Object.entries(vehicleHotkeys).filter(
    (entry): entry is [string, CatalogueVehicleId] => Boolean(entry[1])
  );

  const patch = (partial: Partial<GameSettings>) => {
    onUpdateSettings({ ...settings, ...partial });
  };

  const handleSave = () => {
    onSaveJourney();
    setSavedToast(true);
    window.setTimeout(() => setSavedToast(false), 2000);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tab === 'menu' ? 'Journey Paused' : tab === 'keys' ? 'Vehicle Keys Settings' : 'Settings'}
      className="fixed inset-0 z-30 flex items-center justify-center bg-[#120E20]/82 p-4"
    >
      <div
        className={`w-full ${
          tab === 'keys' ? 'max-w-xl' : 'max-w-lg'
        } rounded-xl bg-[#1A152C] border border-[#F5D6C0]/25 text-[#FAF5EF] shadow-2xl overflow-hidden transition-[max-width] duration-150`}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-[#F5D6C0]/15">
          <div>
            <h2 className="font-display text-xl font-semibold">
              {tab === 'menu' ? 'Journey Paused' : 'Settings'}
            </h2>
            <p className="text-xs text-[#DFC8BC] mt-0.5">
              {tab === 'keys'
                ? 'Assign K, B, or any letter A–Z to spawn & enter any vehicle instantly'
                : tab === 'settings'
                  ? 'Graphics, camera feel, audio balance, atmosphere, and vehicle keys'
                  : `${hud.location.name} · ${hud.timeFormatted}`}
            </p>
          </div>
          <button
            type="button"
            aria-label="Close Menu"
            onClick={onResume}
            className="w-9 h-9 flex items-center justify-center rounded-md hover:bg-[#2A2242] text-[#FAF5EF] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Settings Sub-Tabs (General vs Vehicle Keys) */}
        {tab !== 'menu' && (
          <div className="flex items-center gap-1.5 px-6 pt-3 pb-2 bg-[#151025] border-b border-[#F5D6C0]/12">
            <button
              type="button"
              data-testid="settings-tab-general"
              onClick={() => {
                setCapturingVehicleId(null);
                setTab('settings');
              }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                tab === 'settings'
                  ? 'bg-[#F4BE98] text-[#1D162E] font-semibold'
                  : 'bg-[#221B36] text-[#DFC8BC] hover:text-white'
              }`}
            >
              General &amp; World
            </button>
            <button
              type="button"
              data-testid="settings-tab-vehicle-keys"
              onClick={() => setTab('keys')}
              className={`px-3 py-1.5 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                tab === 'keys'
                  ? 'bg-[#F4BE98] text-[#1D162E] font-semibold'
                  : 'bg-[#221B36] text-[#DFC8BC] hover:text-white'
              }`}
            >
              <Keyboard className="w-3.5 h-3.5" />
              <span>Vehicle Keys (K, B, A–Z)</span>
              <span
                className={`px-1.5 py-0.5 rounded text-[10px] font-mono-tabular font-semibold ${
                  tab === 'keys' ? 'bg-[#1D162E]/20 text-[#1D162E]' : 'bg-[#120E20] text-[#F4BE98]'
                }`}
              >
                {activeHotkeyEntries.length}
              </span>
            </button>
          </div>
        )}

        {tab === 'menu' ? (
          <div className="p-6 space-y-5">
            {/* Compact journey stat summary */}
            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="p-3 rounded-lg bg-[#221B36] border border-[#F5D6C0]/14">
                <div className="text-xs text-[#D5C0B7]">Time</div>
                <div className="font-mono-tabular text-base font-medium mt-0.5">
                  {hud.timeFormatted}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#221B36] border border-[#F5D6C0]/14">
                <div className="text-xs text-[#D5C0B7]">Scenic Spots</div>
                <div className="font-mono-tabular text-base font-medium mt-0.5">
                  {hud.discoveredSpotIds.length} / 6
                </div>
              </div>
              <div className="p-3 rounded-lg bg-[#221B36] border border-[#F5D6C0]/14">
                <div className="text-xs text-[#D5C0B7]">Weather</div>
                <div className="text-sm font-medium mt-1 truncate">
                  {WEATHER_LABELS[hud.weather].name}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                aria-pressed={hud.iceland.isGiant}
                onClick={onToggleGiantSmall}
                className={`w-full py-2.5 px-4 rounded-md border text-sm font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                  hud.iceland.isGiant
                    ? 'bg-[#1D354A] hover:bg-[#24425B] border-[#8DE4FF]/65 text-[#D8F6FF]'
                    : 'bg-[#251E3C] hover:bg-[#31284F] border-[#F5D6C0]/20 text-[#FAF5EF]'
                }`}
              >
                <span className="inline-flex items-center gap-2">
                  <Snowflake className="w-4 h-4 text-[#8DE4FF]" />
                  <span>
                    {hud.iceland.isGiant
                      ? 'Switch to Small Form (1.68m) [I]'
                      : 'Switch to Giant Form (23.5m) [I]'}
                  </span>
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-xs font-mono-tabular font-semibold ${
                    hud.iceland.isGiant
                      ? 'bg-[#8DE4FF] text-[#112233]'
                      : 'bg-[#151124] text-[#C8B9D4]'
                  }`}
                >
                  {hud.iceland.isGiant ? 'GIANT · 23.5m' : 'SMALL · 1.68m'}
                </span>
              </button>

              <button
                type="button"
                onClick={onResume}
                className="w-full py-2.5 px-4 rounded-md bg-[#F4BE98] hover:bg-[#FAD2B4] text-[#1D162E] text-sm font-semibold transition-colors cursor-pointer"
              >
                Resume Journey
              </button>

              <button
                type="button"
                onClick={handleSave}
                className="w-full py-2.5 px-4 rounded-md bg-[#251E3C] hover:bg-[#31284F] border border-[#F5D6C0]/20 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                {savedToast ? (
                  <>
                    <Check className="w-4 h-4 text-[#9AF0D6]" />
                    <span>Journey Saved</span>
                  </>
                ) : (
                  <span>Save Journey Progress</span>
                )}
              </button>

              {onOpenMobilePhone && (
                <button
                  type="button"
                  data-testid="pause-mobile-phone-btn"
                  onClick={onOpenMobilePhone}
                  className="w-full py-2.5 px-4 rounded-md bg-[#122628] hover:bg-[#1A383B] border border-emerald-400/45 text-emerald-100 text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Phone className="w-4 h-4 text-emerald-300" />
                  <span>Dreamline Mobile Phone (P)</span>
                </button>
              )}

              <button
                type="button"
                onClick={onOpenAndroidApp}
                className="w-full py-2.5 px-4 rounded-md bg-[#1D2D42] hover:bg-[#253A54] border border-[#8DE4FF]/38 text-[#D8F5FF] text-sm font-medium flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Smartphone className="w-4 h-4 text-[#8DE4FF]" />
                <span>Download Android App / APK</span>
              </button>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setTab('settings')}
                  className="w-full py-2.5 px-4 rounded-md bg-[#251E3C] hover:bg-[#31284F] border border-[#F5D6C0]/20 text-sm font-medium transition-colors cursor-pointer"
                >
                  Settings
                </button>
                <button
                  type="button"
                  data-testid="pause-vehicle-keys-btn"
                  onClick={() => setTab('keys')}
                  className="w-full py-2.5 px-3 rounded-md bg-[#281F3D] hover:bg-[#342952] border border-[#F4BE98]/38 text-[#FCE6D4] text-sm font-medium inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Keyboard className="w-4 h-4 text-[#F4BE98]" />
                  <span>Vehicle Keys</span>
                </button>
              </div>

              <button
                type="button"
                onClick={onReturnToTitle}
                className="w-full py-2.5 px-4 rounded-md text-[#E6CBC0] hover:text-[#FAF5EF] hover:bg-[#251E3C] text-sm transition-colors cursor-pointer"
              >
                Return to Title Screen
              </button>
            </div>
          </div>
        ) : tab === 'keys' ? (
          <div className="p-5 space-y-4 max-h-[72vh] overflow-y-auto text-sm">
            {/* Top Controls & Quick Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-[#DFC8BC]">
                Press any letter <span className="text-[#F4BE98] font-semibold">A–Z</span> (except W/A/S/D) while playing to spawn that vehicle.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  data-testid="settings-hotkeys-presets"
                  onClick={() => {
                    onUpdateVehicleHotkeys({ ...PRESET_VEHICLE_HOTKEYS });
                    setCapturingVehicleId(null);
                    setHotkeyNotice('Loaded quick presets (K, B, V, N, J, X, G, H, U).');
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#2A2242] hover:bg-[#382D57] border border-[#F4BE98]/35 text-[#FCE6D4] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-[#F4BE98]" />
                  <span>Load Presets</span>
                </button>
                <button
                  type="button"
                  data-testid="settings-hotkeys-clear"
                  onClick={() => {
                    onUpdateVehicleHotkeys({});
                    setCapturingVehicleId(null);
                    setHotkeyNotice('Cleared all custom vehicle keys.');
                  }}
                  className="px-2.5 py-1.5 rounded-md bg-[#2A1B2E] hover:bg-[#3B233F] border border-rose-400/35 text-rose-200 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Clear All</span>
                </button>
              </div>
            </div>

            {hotkeyNotice && (
              <div className="px-3 py-2 rounded-md bg-[#24322F] border border-emerald-400/35 text-emerald-100 text-xs flex items-center justify-between gap-2">
                <span>{hotkeyNotice}</span>
                <button
                  type="button"
                  onClick={() => setHotkeyNotice(null)}
                  className="text-emerald-200/80 hover:text-white cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Quick Key Slots (K, B, V, N, J, X, G, H, U, Y) */}
            <div className="rounded-lg bg-[#141024] border border-[#F5D6C0]/16 p-3.5 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#F4BE98]">
                  Quick Letter Slots (K, B &amp; More)
                </div>
                <span className="text-[11px] text-[#BFB0CA]">Pick a vehicle for each key</span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {QUICK_HOTKEY_CODES.map((code) => {
                  const letter = formatHotkeyLetter(code);
                  const assignedId = vehicleHotkeys[code] ?? '';
                  return (
                    <label
                      key={code}
                      className="flex items-center gap-2 bg-[#1E1833] border border-[#F5D6C0]/14 rounded-md px-2.5 py-1.5"
                    >
                      <span className="w-7 h-7 rounded bg-[#F4BE98]/18 border border-[#F4BE98]/45 text-[#FCE6D4] font-mono-tabular text-xs font-bold flex items-center justify-center shrink-0">
                        {letter}
                      </span>
                      <select
                        aria-label={`Vehicle for key ${letter}`}
                        data-testid={`settings-hotkey-slot-${letter}`}
                        value={assignedId}
                        onChange={(e) => {
                          const val = e.target.value as CatalogueVehicleId | '';
                          if (!val) {
                            onUpdateVehicleHotkeys(clearVehicleHotkey(vehicleHotkeys, code));
                            setHotkeyNotice(`Cleared key ${letter}`);
                          } else {
                            onUpdateVehicleHotkeys(setVehicleHotkey(vehicleHotkeys, code, val));
                            const vName = getCatalogueVehicleById(val)?.name ?? val;
                            setHotkeyNotice(`Bound key ${letter} → ${vName}`);
                          }
                        }}
                        className="flex-1 min-w-0 bg-[#141024] border border-[#F5D6C0]/18 rounded px-2 py-1 text-xs text-[#FAF5EF]"
                      >
                        <option value="">— Default / Unbound —</option>
                        {VEHICLE_CATALOGUE.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </label>
                  );
                })}
              </div>
            </div>

            {/* Bind Any Letter A-Z to Any Vehicle */}
            <div className="rounded-lg bg-[#141024] border border-[#F5D6C0]/16 p-3.5 space-y-2">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold uppercase tracking-wider text-[#F4BE98]">
                  All Vehicles — Bind Any Letter (A–Z)
                </div>
                <span className="text-[11px] text-[#BFB0CA]">
                  {capturingVehicleId ? 'Press any letter key (Esc to cancel)' : `${VEHICLE_CATALOGUE.length} vehicles`}
                </span>
              </div>
              <div className="space-y-1.5 max-h-60 overflow-y-auto pr-1">
                {VEHICLE_CATALOGUE.map((v) => {
                  const boundCode = getHotkeyForVehicle(vehicleHotkeys, v.id);
                  const isCapturing = capturingVehicleId === v.id;
                  return (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-md bg-[#1E1833] border border-[#F5D6C0]/12"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-[#FAF5EF] truncate">{v.name}</div>
                        <div className="text-[11px] text-[#BFB0CA] truncate">{v.tagline}</div>
                      </div>
                      <div className="flex items-center gap-1.5 shrink-0">
                        {boundCode && (
                          <span className="px-2 py-0.5 rounded bg-[#F4BE98] text-[#1D162E] font-mono-tabular text-xs font-bold">
                            {formatHotkeyLetter(boundCode)}
                          </span>
                        )}
                        <button
                          type="button"
                          data-testid={`settings-bind-vehicle-${v.id}`}
                          onClick={() => {
                            setHotkeyNotice(null);
                            setCapturingVehicleId(isCapturing ? null : v.id);
                          }}
                          className={`px-2.5 py-1 rounded text-xs font-medium cursor-pointer transition-colors ${
                            isCapturing
                              ? 'bg-amber-400 text-[#1D162E] font-semibold'
                              : 'bg-[#2B2246] hover:bg-[#3B305E] text-[#FAF5EF] border border-[#F5D6C0]/20'
                          }`}
                        >
                          {isCapturing ? 'Press A–Z…' : boundCode ? 'Change Key' : 'Set Key'}
                        </button>
                        {boundCode && (
                          <button
                            type="button"
                            aria-label={`Remove key for ${v.name}`}
                            onClick={() => {
                              onUpdateVehicleHotkeys(clearHotkeyForVehicle(vehicleHotkeys, v.id));
                              setHotkeyNotice(`Removed key for ${v.name}`);
                            }}
                            className="w-6 h-6 rounded flex items-center justify-center bg-[#2A1B2E] hover:bg-[#3E2444] text-rose-200 cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="pt-3 flex items-center justify-between gap-3 border-t border-[#F5D6C0]/15">
              {!isTitleSettingsOnly ? (
                <button
                  type="button"
                  onClick={() => {
                    setCapturingVehicleId(null);
                    setTab('menu');
                  }}
                  className="px-4 py-2 text-sm rounded-md bg-[#251E3C] hover:bg-[#31284F] text-[#FAF5EF] cursor-pointer"
                >
                  Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setCapturingVehicleId(null);
                    setTab('settings');
                  }}
                  className="px-4 py-2 text-sm rounded-md bg-[#251E3C] hover:bg-[#31284F] text-[#FAF5EF] cursor-pointer"
                >
                  General Settings
                </button>
              )}
              <button
                type="button"
                onClick={onResume}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#F4BE98] hover:bg-[#FAD2B4] text-[#1D162E] cursor-pointer"
              >
                {isTitleSettingsOnly ? 'Done' : 'Resume'}
              </button>
            </div>
          </div>
        ) : (
          <div className="p-6 space-y-4 max-h-[72vh] overflow-y-auto text-sm">
            {/* Graphics Quality */}
            <div className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Graphics Quality</span>
              <div className="flex items-center gap-1 bg-[#120E20] p-1 rounded-md border border-[#F5D6C0]/14">
                {(['low', 'medium', 'high', 'ultra'] as GraphicsQuality[]).map((q) => (
                  <button
                    key={q}
                    type="button"
                    data-testid={`settings-quality-${q}`}
                    onClick={() => patch({ graphicsQuality: q })}
                    className={`px-2.5 py-1 text-xs rounded capitalize cursor-pointer ${
                      settings.graphicsQuality === q
                        ? 'bg-[#F4BE98] text-[#1D162E] font-medium'
                        : 'text-[#D6C7DC] hover:text-white'
                    }`}
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Resolution Scale */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Resolution Scale</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.6}
                  max={1.25}
                  step={0.05}
                  value={settings.resolutionScale}
                  onChange={(e) => patch({ resolutionScale: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {Math.round(settings.resolutionScale * 100)}%
                </span>
              </div>
            </label>

            {/* Brightness */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Brightness</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.75}
                  max={1.35}
                  step={0.05}
                  value={settings.brightness}
                  onChange={(e) => patch({ brightness: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {Math.round(settings.brightness * 100)}%
                </span>
              </div>
            </label>

            {/* Mouse Sensitivity */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Mouse Sensitivity</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={settings.mouseSensitivity}
                  onChange={(e) => patch({ mouseSensitivity: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {settings.mouseSensitivity.toFixed(1)}x
                </span>
              </div>
            </label>

            {/* Camera Sensitivity */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Camera Sensitivity</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0.3}
                  max={2.0}
                  step={0.1}
                  value={settings.cameraSensitivity}
                  onChange={(e) => patch({ cameraSensitivity: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {settings.cameraSensitivity.toFixed(1)}x
                </span>
              </div>
            </label>

            {/* Sound Volume */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Ambient Sound Volume</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.soundVolume}
                  onChange={(e) => patch({ soundVolume: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {Math.round(settings.soundVolume * 100)}%
                </span>
              </div>
            </label>

            {/* Music Volume */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Peaceful Music Volume</span>
              <div className="flex items-center gap-3">
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={settings.musicVolume}
                  onChange={(e) => patch({ musicVolume: parseFloat(e.target.value) })}
                  className="w-32 dreamline-slider"
                />
                <span className="font-mono-tabular text-xs w-10 text-right">
                  {Math.round(settings.musicVolume * 100)}%
                </span>
              </div>
            </label>

            {/* Day/Night Cycle Preference */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <span className="text-[#E6D3C8]">Day / Night Flow</span>
              <div className="flex items-center gap-1 bg-[#120E20] p-1 rounded-md border border-[#F5D6C0]/14">
                {(['slow', 'dynamic', 'frozen'] as DayCyclePreference[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => patch({ dayCycleMode: mode })}
                    className={`px-2.5 py-1 text-xs rounded cursor-pointer whitespace-nowrap ${
                      settings.dayCycleMode === mode
                        ? 'bg-[#F4BE98] text-[#1D162E] font-medium'
                        : 'text-[#D6C7DC] hover:text-white'
                    }`}
                  >
                    {mode === 'slow' ? 'Gentle' : mode === 'dynamic' ? 'Live' : 'Hold'}
                  </button>
                ))}
              </div>
            </div>

            {/* Player Size Mode (works in Snow Place & everywhere!) */}
            <div className="flex items-center justify-between gap-4 pt-1">
              <div className="min-w-0">
                <div className="text-[#E6D3C8]">Player Size (Snow Place &amp; World)</div>
                <div className="text-[11px] text-[#BFB0CA]">
                  Be Giant (23.5m) or Small (1.68m) anywhere — including Panimalai Snow Peaks
                </div>
              </div>
              <div className="flex items-center gap-1 bg-[#120E20] p-1 rounded-md border border-[#F5D6C0]/14 shrink-0">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'giant', label: 'Giant' },
                    { id: 'small', label: 'Small' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => onSetSizeMode(opt.id)}
                    className={`px-2.5 py-1 text-xs rounded cursor-pointer whitespace-nowrap ${
                      hud.iceland.sizeMode === opt.id
                        ? 'bg-[#8DE4FF] text-[#112233] font-semibold'
                        : 'text-[#D6C7DC] hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Season Quick Select */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Season</span>
              <select
                aria-label="Season Preference"
                value={hud.season}
                onChange={(e) => onChangeSeason(e.target.value as SeasonType)}
                className="px-3 py-1.5 text-xs rounded-md bg-[#231C38] border border-[#F5D6C0]/20 text-[#FAF5EF]"
              >
                {(Object.keys(SEASON_LABELS) as SeasonType[]).map((s) => (
                  <option key={s} value={s}>
                    {SEASON_LABELS[s].name} ({SEASON_LABELS[s].tamil})
                  </option>
                ))}
              </select>
            </label>

            {/* Weather Quick Select */}
            <label className="flex items-center justify-between gap-4">
              <span className="text-[#E6D3C8]">Weather</span>
              <select
                aria-label="Weather Preference"
                value={hud.weather}
                onChange={(e) => onChangeWeather(e.target.value as WeatherType)}
                className="px-3 py-1.5 text-xs rounded-md bg-[#231C38] border border-[#F5D6C0]/20 text-[#FAF5EF]"
              >
                {(Object.keys(WEATHER_LABELS) as WeatherType[]).map((w) => (
                  <option key={w} value={w}>
                    {WEATHER_LABELS[w].name} ({WEATHER_LABELS[w].jp})
                  </option>
                ))}
              </select>
            </label>

            {/* Ocean Rescue Snowman Toggle */}
            {onSetSnowmanRescueEnabled && (
              <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#F5D6C0]/12">
                <div className="min-w-0">
                  <div className="text-[#E6D3C8]">Ocean Rescue Snowman</div>
                  <div className="text-[11px] text-[#BFB0CA]">
                    {hud.snowmanRescue.enabled !== false
                      ? 'Auto Jet Ski pickup after 30s swimming in ocean water'
                      : 'Stopped — swim & dive underwater freely without rescue pickup'}
                  </div>
                </div>
                <button
                  type="button"
                  data-testid="settings-snowman-rescue-toggle"
                  aria-pressed={hud.snowmanRescue.enabled !== false}
                  onClick={() => onSetSnowmanRescueEnabled(hud.snowmanRescue.enabled === false)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-md border shrink-0 cursor-pointer transition-colors ${
                    hud.snowmanRescue.enabled !== false
                      ? 'bg-[#281F3D] hover:bg-[#3A2238] border-rose-300/45 text-rose-200'
                      : 'bg-sky-400/20 hover:bg-sky-400/35 border-sky-300/50 text-sky-100'
                  }`}
                >
                  {hud.snowmanRescue.enabled !== false ? 'Stop Rescue Snowman' : 'Turn Rescue On'}
                </button>
              </div>
            )}

            {/* Vehicle Spawn Keys Shortcut Row */}
            <div className="flex items-center justify-between gap-4 pt-2 border-t border-[#F5D6C0]/12">
              <div className="min-w-0">
                <div className="text-[#E6D3C8]">Vehicle Spawn Keys (K, B, A–Z)</div>
                <div className="text-[11px] text-[#BFB0CA]">
                  {activeHotkeyEntries.length > 0
                    ? `${activeHotkeyEntries.length} custom letter ${activeHotkeyEntries.length === 1 ? 'key' : 'keys'} bound`
                    : 'Assign K, B, or any letter A–Z to instantly spawn any vehicle'}
                </div>
              </div>
              <button
                type="button"
                data-testid="settings-open-vehicle-keys"
                onClick={() => setTab('keys')}
                className="px-3 py-1.5 text-xs font-medium rounded-md bg-[#281F3D] hover:bg-[#362A52] border border-[#F4BE98]/40 text-[#FCE6D4] inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <Keyboard className="w-3.5 h-3.5 text-[#F4BE98]" />
                <span>Configure Keys</span>
              </button>
            </div>

            <div className="pt-4 flex items-center justify-between gap-3 border-t border-[#F5D6C0]/15">
              {!isTitleSettingsOnly ? (
                <button
                  type="button"
                  onClick={() => setTab('menu')}
                  className="px-4 py-2 text-sm rounded-md bg-[#251E3C] hover:bg-[#31284F] text-[#FAF5EF] cursor-pointer"
                >
                  Back
                </button>
              ) : (
                <div />
              )}
              <button
                type="button"
                onClick={onResume}
                className="px-5 py-2 text-sm font-medium rounded-md bg-[#F4BE98] hover:bg-[#FAD2B4] text-[#1D162E] cursor-pointer"
              >
                {isTitleSettingsOnly ? 'Done' : 'Resume'}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
