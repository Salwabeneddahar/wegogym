// userPreferenceService: manages vision/workout preferences (movement, coaching level, voice) with in-memory cache,
// backend persistence via apiService, and broadcaster notifications. Defaults are used if backend is unreachable.
import { CoachingLevel } from '../types';
import { apiService } from './apiService';
import { broadcaster } from './broadcasterService';

export interface VisionPreferences {
  selectedMovementId: string;
  coachingLevel: CoachingLevel;
  voiceEnabled: boolean;
}

const DEFAULT_PREFS: VisionPreferences = {
  selectedMovementId: 'bench-press',
  coachingLevel: 'Beginner',
  voiceEnabled: true
};

let prefsCache: VisionPreferences = DEFAULT_PREFS;
let hydrated = false;

export const userPreferenceService = {
  // Synchronous read (returns in-memory cache); triggers background hydrate from backend on first call.
  loadPreferences: (): VisionPreferences => {
    if (!hydrated) {
      hydrated = true;
      (async () => {
        try {
          const res = await apiService.getPreferences();
          if (res) {
            prefsCache = res as VisionPreferences;
            broadcaster.emit('PREFS_UPDATED', prefsCache);
          }
        } catch (e) {
          // keep defaults on error
        }
      })();
    }
    return prefsCache;
  },

  // Persist preferences to backend and update cache; emits PREFS_UPDATED regardless of network success.
  savePreferences: async (prefs: VisionPreferences) => {
    prefsCache = prefs;
    try {
      await apiService.updatePreferences(prefs);
    } catch (e) {
      // Best-effort: keep in-memory cache even if backend fails
    }
    broadcaster.emit('PREFS_UPDATED', prefsCache);
  },

  updatePreference: async (updates: Partial<VisionPreferences>) => {
    // Merge partial updates, save, and emit.
    const current = userPreferenceService.loadPreferences();
    const merged = { ...current, ...updates } as VisionPreferences;
    await userPreferenceService.savePreferences(merged);
  }
};
