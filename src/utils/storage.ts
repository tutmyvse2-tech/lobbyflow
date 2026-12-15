import type {
  SavedPromptItem,
  TrackBlueprint,
  TrackProductionRecord,
} from '../types/music';

const KEY_SAVED_PROMPTS = 'lobbyflow_saved_prompts_v1';
const KEY_SAVED_TRACKS = 'lobbyflow_saved_tracks_v1';
const KEY_QC_STATE = 'lobbyflow_qc_state_v1';
const KEY_PRODUCTION_MAP = 'lobbyflow_production_map_v1';

export function loadSavedPrompts(): SavedPromptItem[] {
  try {
    const raw = window.localStorage.getItem(KEY_SAVED_PROMPTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function savePromptsToStorage(items: SavedPromptItem[]): void {
  try {
    window.localStorage.setItem(KEY_SAVED_PROMPTS, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadSavedTracks(): TrackBlueprint[] {
  try {
    const raw = window.localStorage.getItem(KEY_SAVED_TRACKS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    // миграция: старые записи получают пустые R2-поля для playlist.json
    return parsed.map((t: TrackBlueprint) => ({
      ...t,
      audioKey: t.audioKey ?? '',
      audioUrl: t.audioUrl ?? '',
    }));
  } catch {
    return [];
  }
}

export function saveTracksToStorage(items: TrackBlueprint[]): void {
  try {
    window.localStorage.setItem(KEY_SAVED_TRACKS, JSON.stringify(items));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadQcState(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(KEY_QC_STATE);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveQcStateToStorage(state: Record<string, boolean>): void {
  try {
    window.localStorage.setItem(KEY_QC_STATE, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadProductionMap(): Record<string, TrackProductionRecord> {
  try {
    const raw = window.localStorage.getItem(KEY_PRODUCTION_MAP);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

export function saveProductionMapToStorage(
  map: Record<string, TrackProductionRecord>
): void {
  try {
    window.localStorage.setItem(KEY_PRODUCTION_MAP, JSON.stringify(map));
  } catch {
    // Ignore storage quota errors
  }
}
