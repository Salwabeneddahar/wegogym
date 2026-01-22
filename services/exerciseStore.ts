// Thin façade over backend vault APIs. Delegates CRUD to apiService and broadcasts change events
// so dependent views (library, workout builder, admin vault) can refresh without manual fetches.
import { VaultExercise } from '../types';
import { apiService } from './apiService';
import { broadcaster } from './broadcasterService';

// Exercise store now delegates to backend API (no localStorage)
export const exerciseStore = {
  getAll: async (): Promise<VaultExercise[]> => {
    const all = await apiService.getExercises();
    return (all || []) as VaultExercise[];
  },

  getById: async (id: string): Promise<VaultExercise | null> => {
    const ex = await apiService.getExerciseById(id);
    return ex || null;
  },

  upsert: async (exercise: VaultExercise): Promise<void> => {
    await apiService.saveVaultExercise(exercise);
    // Notify UI consumers
    broadcaster.emit('EXERCISE_CHANGE', { id: exercise.id });
  },

  delete: async (id: string): Promise<void> => {
    await apiService.deleteVaultExercise(id);
    broadcaster.emit('EXERCISE_CHANGE', { id, deleted: true });
  }
};