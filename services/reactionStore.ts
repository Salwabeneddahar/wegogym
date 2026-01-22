import { CommentReactionRecord, ReactionSummary } from '../types';

const API_BASE = 'http://localhost:5000/api';

const SUPPORTED_REACTIONS = [
  { key: 'like', emoji: '👍' },
  { key: 'heart', emoji: '❤️' },
  { key: 'laugh', emoji: '😂' },
  { key: 'fire', emoji: '🔥' },
  { key: 'clap', emoji: '👏' },
  { key: 'wow', emoji: '😮' }
];

async function rawRequest(path: string, opts: RequestInit = {}) {
  const res = await fetch(`${API_BASE}${path}`, Object.assign({ headers: { 'Content-Type': 'application/json' } }, opts));
  if (res.status === 204) return null;
  return await res.json().catch(() => null);
}

export const reactionStore = {
  // Returns supported reactions (local constant)
  getSupported: () => SUPPORTED_REACTIONS,

  // Toggle a reaction on the backend; callers should await this
  toggle: async (commentId: string, userId: string, reactionKey: string): Promise<void> => {
    try {
      await rawRequest(`/comments/${commentId}/reactions`, { method: 'POST', body: JSON.stringify({ reactionKey }) });
    } catch (err) {
      // noop fallback: ignore (UI should re-sync via getComments)
      console.warn('[reactionStore] toggle failed, will rely on eventual sync', err);
    }
  },

  // Retrieve summary for a comment from backend
  getSummary: async (commentId: string): Promise<ReactionSummary[]> => {
    try {
      const body = await rawRequest(`/comments/${commentId}/reactions`);
      return body?.summary || [];
    } catch {
      return [];
    }
  },

  // Purge reactions for a comment (admin/cleanup)
  purgeForComment: async (commentId: string): Promise<void> => {
    try {
      await rawRequest(`/comments/${commentId}/reactions/purge`, { method: 'POST' });
    } catch (err) {
      console.warn('[reactionStore] purge failed', err);
    }
  }
};