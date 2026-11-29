import { VEHICLE_CATALOGUE, type CatalogueVehicleId } from './vehicleCatalogue';

export type VehicleHotkeyMap = Partial<Record<string, CatalogueVehicleId>>;

export type SkyTaxiCraftId = CatalogueVehicleId | 'dl787_airliner';

export interface SkyTaxiCraftOption {
  id: SkyTaxiCraftId;
  name: string;
  tamilName: string;
  tagline: string;
  isAutoTaxi?: boolean;
}

export const VEHICLE_HOTKEYS_STORAGE_KEY = 'dreamline_vehicle_hotkeys_v1';

/** Core WASD locomotion keys are protected so players never lose walking/driving control. */
export const RESERVED_MOVEMENT_KEYS = new Set<string>(['KeyW', 'KeyA', 'KeyS', 'KeyD']);

/** One-tap quick letter chips shown inside the Phone Vehicle Hotkey Configurator. */
export const QUICK_HOTKEY_CODES = [
  'KeyK',
  'KeyB',
  'KeyG',
  'KeyJ',
  'KeyU',
  'KeyY',
  'KeyZ',
] as const;

/** Handy optional 1-tap preset for players who want instant K / B / J / G / U vehicle hotkeys. */
export const PRESET_VEHICLE_HOTKEYS: VehicleHotkeyMap = {
  KeyK: 'dirt_bike_49cc',
  KeyB: 'batmobile',
  KeyJ: 'safari_jeep',
  KeyG: 'hover_glider',
  KeyU: 'vtol_aircraft',
  KeyY: 'aetheria_v01',
};

/** Featured Sky Taxi aircraft & aerial craft options (plus users can toggle All Vehicles). */
export const SKY_TAXI_AIRCRAFT_OPTIONS: readonly SkyTaxiCraftOption[] = [
  {
    id: 'aetheria_v01',
    name: 'AETHERIA V-01 Sky Hypercar',
    tamilName: 'எத்தீரியா V-01 பறக்கும் ஹைப்பர்கார்',
    tagline: 'Transforming ground hypercar ↔ VTOL gull-wing jet (F)',
  },
  {
    id: 'sky_explorer',
    name: 'SSJ Sky Explorer Taxi',
    tamilName: 'வானூர்தி டாக்ஸி',
    tagline: 'Auto-pilot rooftop pickup & dropoff',
    isAutoTaxi: true,
  },
  {
    id: 'vtol_aircraft',
    name: 'Aurelia VTOL Aircraft',
    tamilName: 'ஆரேலியா VTOL விமானம்',
    tagline: 'Vertical takeoff tilt-rotor jet + GPS',
  },
  {
    id: 'orange_heli',
    name: 'SSJ Orange Rescue Heli',
    tamilName: 'ஆரஞ்சு மீட்பு ஹெலிகாப்டர்',
    tagline: 'Twin-blade helicopter + GPS',
  },
  {
    id: 'hover_glider',
    name: 'Aero-Ti Hoverboard Glider',
    tamilName: 'பறக்கும் ஹோவர்போர்டு',
    tagline: 'Agile standing air glider + GPS',
  },
  {
    id: 'dl787_airliner',
    name: 'DL-787 Passenger Jet',
    tamilName: 'DL-787 பயணிகள் ஜெட்',
    tagline: 'Long-range commercial airliner + GPS',
  },
] as const;

const VALID_VEHICLE_IDS = new Set<string>(VEHICLE_CATALOGUE.map((v) => v.id));

/**
 * Normalizes a keyboard key or event.code (e.g. 'k', 'K', 'KeyK') into 'KeyK'.
 * Rejects non-letters and protected WASD locomotion keys.
 */
export function normalizeHotkeyCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  let code: string | null = null;
  if (/^Key[A-Z]$/.test(trimmed)) {
    code = trimmed;
  } else if (/^key[a-z]$/i.test(trimmed)) {
    code = `Key${trimmed.slice(3).toUpperCase()}`;
  } else if (/^[a-zA-Z]$/.test(trimmed)) {
    code = `Key${trimmed.toUpperCase()}`;
  }

  if (!code || RESERVED_MOVEMENT_KEYS.has(code)) {
    return null;
  }
  return code;
}

/** Converts 'KeyK' -> 'K' for clean badge display. */
export function formatHotkeyLetter(code: string): string {
  if (/^Key[A-Z]$/.test(code)) return code.slice(3);
  return code.toUpperCase();
}

/**
 * Assigns a 1-to-1 hotkey binding: removes any prior vehicle on that key
 * AND removes any prior key previously assigned to the same vehicle.
 */
export function setVehicleHotkey(
  map: VehicleHotkeyMap,
  keyInput: string,
  vehicleId: CatalogueVehicleId
): VehicleHotkeyMap {
  const code = normalizeHotkeyCode(keyInput);
  if (!code || !VALID_VEHICLE_IDS.has(vehicleId)) return { ...map };

  const next: VehicleHotkeyMap = {};
  for (const [existingCode, existingVeh] of Object.entries(map)) {
    if (!existingVeh) continue;
    if (existingCode === code || existingVeh === vehicleId) continue;
    next[existingCode] = existingVeh;
  }
  next[code] = vehicleId;
  return next;
}

export function clearVehicleHotkey(map: VehicleHotkeyMap, keyInput: string): VehicleHotkeyMap {
  const code = normalizeHotkeyCode(keyInput);
  if (!code) return { ...map };
  const next: VehicleHotkeyMap = { ...map };
  delete next[code];
  return next;
}

export function clearHotkeyForVehicle(
  map: VehicleHotkeyMap,
  vehicleId: CatalogueVehicleId
): VehicleHotkeyMap {
  const next: VehicleHotkeyMap = {};
  for (const [code, veh] of Object.entries(map)) {
    if (veh && veh !== vehicleId) {
      next[code] = veh;
    }
  }
  return next;
}

export function getHotkeyForVehicle(
  map: VehicleHotkeyMap,
  vehicleId: CatalogueVehicleId
): string | null {
  for (const [code, veh] of Object.entries(map)) {
    if (veh === vehicleId) return code;
  }
  return null;
}

export function loadVehicleHotkeys(): VehicleHotkeyMap {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(VEHICLE_HOTKEYS_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    if (!parsed || typeof parsed !== 'object') return {};
    let clean: VehicleHotkeyMap = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'string' && VALID_VEHICLE_IDS.has(v)) {
        clean = setVehicleHotkey(clean, k, v as CatalogueVehicleId);
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function saveVehicleHotkeys(map: VehicleHotkeyMap): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(VEHICLE_HOTKEYS_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage quota / private mode errors
  }
}
