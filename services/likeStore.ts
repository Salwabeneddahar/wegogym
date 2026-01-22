import { LikeRecord } from '../types';

const API_BASE = 'http://localhost:5000/api';

async function rawRequest(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts));
  if (res.status === 204) return null;
  return await res.json().catch(() => null);
}

export const likeStore = {
  // Toggle like on backend
  toggleLike: async (exerciseId: string, userId?: string): Promise<{ isLiked: boolean; count: number }> => {
    try {
      const body = await rawRequest(`/exercises/${exerciseId}/likes/toggle`, { method: 'POST' });
      return body || { isLiked: false, count: 0 };
    } catch (err) {
      console.warn('[likeStore] toggleLike failed', err);
      return { isLiked: false, count: 0 };
    }
  },

  isLiked: async (exerciseId: string, userId?: string): Promise<boolean> => {
    try {
      const body = await rawRequest(`/exercises/${exerciseId}/likes/me`);
      return !!(body && body.isLiked);
    } catch {
      return false;
    }
  },

  getLikeCount: async (exerciseId: string): Promise<number> => {
    try {
      const body = await rawRequest(`/exercises/${exerciseId}/likes`);
      return (body && (body.count ?? body.total ?? 0)) || 0;
    } catch {
      return 0;
    }
  },

  getAllCounts: async (): Promise<Record<string, number>> => {
    try {
      const body = await rawRequest('/exercises/likes/counts');
      return body || {};
    } catch {
      return {};
    }
  }
};