import type { GameSettings, PostcardRecord, SaveData } from './types';
import {
  CURRENT_SAVE_SCHEMA_VERSION,
  DEFAULT_GAME_SETTINGS,
  parseAndMigrateSaveData,
  parseAndSanitizePostcards,
  parseAndSanitizeSettings,
} from './saveSchemas';

const SETTINGS_KEY = 'dreamline_settings_v1';
const SAVE_KEY = 'dreamline_save_v1';
const POSTCARDS_KEY = 'dreamline_postcards_v1';

export const DEFAULT_SETTINGS: GameSettings = { ...DEFAULT_GAME_SETTINGS };

export function loadSettings(): GameSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed: unknown = JSON.parse(raw);
    return parseAndSanitizeSettings(parsed);
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    const sanitized = parseAndSanitizeSettings(settings);
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadJourneySave(): SaveData | null {
  try {
    const raw = window.localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parseAndMigrateSaveData(parsed);
  } catch {
    return null;
  }
}

export function saveJourney(data: SaveData): void {
  try {
    const migrated = parseAndMigrateSaveData({
      ...data,
      version: CURRENT_SAVE_SCHEMA_VERSION,
    });
    window.localStorage.setItem(SAVE_KEY, JSON.stringify(migrated ?? { ...data, version: CURRENT_SAVE_SCHEMA_VERSION }));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearJourneySave(): void {
  try {
    window.localStorage.removeItem(SAVE_KEY);
  } catch {
    // Ignore
  }
}

export function loadPostcards(): PostcardRecord[] {
  try {
    const raw = window.localStorage.getItem(POSTCARDS_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return parseAndSanitizePostcards(parsed);
  } catch {
    return [];
  }
}

export function savePostcards(cards: PostcardRecord[]): void {
  try {
    // Keep at most 12 validated latest postcards to stay comfortably inside localStorage limits
    const sanitized = parseAndSanitizePostcards(cards);
    window.localStorage.setItem(POSTCARDS_KEY, JSON.stringify(sanitized));
  } catch {
    // Ignore storage quota errors
  }
}
