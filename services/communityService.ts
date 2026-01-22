import { CommunityPost, PostCategory, User } from '../types';
import { moderationMetaService } from './moderationMetaService';
import { reportService } from './reportService';
import { broadcaster } from './broadcasterService';

const API_BASE = 'http://localhost:5000/api';
const FALLBACK_STORAGE_KEY = 'wegogym_community_posts';

const getAuthHeaders = () => {
  const token = localStorage.getItem('wegogym_access_token');
  const headers: Record<string,string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

// In-memory cache for synchronous compatibility
let postsCache: CommunityPost[] = [];

// Persistent storage using localStorage fallback
const saveCacheToStorage = () => {
  try {
    localStorage.setItem(FALLBACK_STORAGE_KEY, JSON.stringify(postsCache));
  } catch (e) {
    console.warn('[communityService] Failed to save cache to storage', e);
  }
};

const loadCacheFromStorage = () => {
  try {
    const stored = localStorage.getItem(FALLBACK_STORAGE_KEY);
    if (stored) {
      postsCache = JSON.parse(stored);
      return true;
    }
  } catch (e) {
    console.warn('[communityService] Failed to load cache from storage', e);
  }
  return false;
};

// Utility to generate unique IDs
function generateId() {
  return `post_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

const defaultReactionCounts = () => ({ '❤️': 0, '🔥': 0, '👏': 0 });

export const communityService = {
  // Async HTTP-backed APIs with fallback support
  getPublicFeed: async (opts?: { page?: number; limit?: number; q?: string }) : Promise<CommunityPost[]> => {
    try {
      const q = opts?.q ? `&q=${encodeURIComponent(opts.q)}` : '';
      const page = opts?.page || 1;
      const limit = opts?.limit || 20;
      const res = await fetch(`${API_BASE}/community/posts?page=${page}&limit=${limit}${q}`, { headers: getAuthHeaders() });
      if (!res.ok) throw new Error('API returned ' + res.status);
      const data = await res.json();
      if (Array.isArray(data)) {
        postsCache = data;
        saveCacheToStorage();
        broadcaster.emit('POST_CHANGE', { type: 'SYNC', count: postsCache.length });
      }
      return data;
    } catch (err: any) {
      console.warn('[communityService] getPublicFeed failed, using fallback:', err.message);
      // Load from localStorage fallback
      loadCacheFromStorage();
      return postsCache;
    }
  },

  addPost: async (user: User, content: string, category: PostCategory, isAnonymous: boolean) => {
    const post: CommunityPost = {
      id: generateId(),
      createdBy: user.id,
      username: isAnonymous ? 'Anonymous' : user.username,
      content: content.trim(),
      category,
      isAnonymous,
      createdAt: new Date().toISOString(),
      accountRate: 'Beginner',
      subscriptionType: user.subscriptionPlan || 'Free',
      isHidden: false,
      isPinned: false,
      isDeleted: false,
      commentsDisabled: false,
      reportCount: 0,
      likeCount: 0
    };

    try {
      const res = await fetch(`${API_BASE}/community/posts`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ content: post.content, category: post.category, isAnonymous: post.isAnonymous }) });
      if (!res.ok) throw new Error('API returned ' + res.status);
      const created = await res.json();
      postsCache.unshift(created);
      saveCacheToStorage();
      broadcaster.emit('POST_CHANGE', { type: 'CREATED', id: created.id });
      return created;
    } catch (err: any) {
      console.warn('[communityService] addPost failed, using fallback:', err.message);
      // Fallback: use local post
      postsCache.unshift(post);
      saveCacheToStorage();
      broadcaster.emit('POST_CHANGE', { type: 'CREATED', id: post.id });
      return post;
    }
  },

  deletePost: async (postId: string, userId: string) => {
    try {
      const res = await fetch(`${API_BASE}/community/posts/${postId}`, { method: 'DELETE', headers: getAuthHeaders() });
      if (!res.ok) throw new Error('API returned ' + res.status);
      postsCache = postsCache.filter(p => p.id !== postId);
      saveCacheToStorage();
      broadcaster.emit('POST_CHANGE', { type: 'DELETED', id: postId });
      return true;
    } catch (err: any) {
      console.warn('[communityService] deletePost failed, using fallback:', err.message);
      // Fallback: delete locally
      postsCache = postsCache.filter(p => p.id !== postId);
      saveCacheToStorage();
      broadcaster.emit('POST_CHANGE', { type: 'DELETED', id: postId });
      return true;
    }
  },

  getReactions: async (postId: string) => {
    const res = await fetch(`${API_BASE}/community/posts/${postId}/reactions`, { headers: getAuthHeaders() });
    if (!res.ok) {
      const errorBody = await res.text();
      console.error('Failed to fetch reactions:', res.status, errorBody);
      throw new Error('Failed to fetch reactions');
    }
    return await res.json();
  },

  toggleReaction: async (postId: string, userId: string, emoji: string) => {
    const res = await fetch(`${API_BASE}/community/posts/${postId}/reactions`, { method: 'POST', headers: getAuthHeaders(), body: JSON.stringify({ type: emoji }) });
    if (!res.ok) throw new Error('Failed to toggle reaction');
    const updated = await res.json();
    // update in-memory counts cache if present
    try {
      // store updated counts in-memory only
      (countsMap as any)[postId] = updated.counts || defaultReactionCounts();
    } catch {}
    broadcaster.emit('POST_CHANGE', { type: 'REACTION', id: postId });
    return updated;
  },

  getDailyMotivation: (): string => {
    const quotes = [
      "The best version of you is one habit away.",
      "Consistency is the silent engine of greatness.",
      "Your biological potential is a field waiting for your discipline.",
      "Sync with your goals, not your excuses.",
      "Every repetition is a vote for the person you are becoming."
    ];
    const dayOfYear = Math.floor(Date.now() / (1000 * 60 * 60 * 24));
    return quotes[dayOfYear % quotes.length];
  },

  // Compatibility synchronous / local-cache helpers used by legacy components
  getAllPostsInternal: (): CommunityPost[] => {
    if (!postsCache || postsCache.length === 0) loadCacheFromStorage();
    return postsCache || [];
  },

  // Back-compat: restore a no-op loader (persistence removed)
  generateDailyWinPost: async (user: User, value?: any) => {
    try {
      const message = `${user.username || 'Someone'} just hit a daily win! ${value || ''}`.trim();
      // Post as anonymous to the lifestyle category
      await communityService.addPost(user, message, 'lifestyle', true);
    } catch (e) {
      // non-fatal
      console.warn('[communityService] generateDailyWinPost failed', e);
    }
  },

  moderatePost: (postId: string, opts: { isDeleted?: boolean; isHidden?: boolean; commentsDisabled?: boolean }) => {
    try {
      const idx = postsCache.findIndex(p => p.id === postId);
      if (idx !== -1) {
        const p = postsCache[idx];
        if (opts.isDeleted !== undefined) (p as any).isDeleted = opts.isDeleted;
        if (opts.isHidden !== undefined) (p as any).isHidden = opts.isHidden;
        if (opts.commentsDisabled !== undefined) (p as any).commentsDisabled = opts.commentsDisabled;
        postsCache[idx] = p;
        broadcaster.emit('POST_CHANGE', { type: 'MODERATED', id: postId });
        broadcaster.emit('MODERATION_CHANGE', { target: 'POST', id: postId });
      }
    } catch (e) {
      console.warn('[communityService] moderatePost failed', e);
    }
  },

  // Lightweight in-memory reaction tracking (no localStorage)
  getPostReactions: (postId: string) => {
    return (countsMap as any)[postId] || defaultReactionCounts();
  },

  getUserReactionForPost: (postId: string, userId: string) => {
    return (reactionsMap as any)[postId]?.[userId] || null;
  },

  addOrUpdateReaction: (postId: string, userId: string, emoji: string) => {
    // Fire-and-forget: call backend then update in-memory map optimistically
    communityService.toggleReaction(postId, userId, emoji).catch(() => {});
    try {
      (reactionsMap as any)[postId] = (reactionsMap as any)[postId] || {};
      (reactionsMap as any)[postId][userId] = emoji;
      (countsMap as any)[postId] = (countsMap as any)[postId] || defaultReactionCounts();
      (countsMap as any)[postId][emoji] = ((countsMap as any)[postId][emoji] || 0) + 1;
    } catch {}
    broadcaster.emit('POST_CHANGE', { type: 'REACTION_LOCAL', id: postId });
  },

  syncUserSession: (user: User) => {
    // keep session sync in-memory only (no localStorage)
    try { /* no-op persistence for session */ } catch {}
  },

  resetDailyFeed: () => {
    postsCache = [];
  }
};

// In-memory maps for reactions and counts
const reactionsMap: Record<string, Record<string, string>> = {};
const countsMap: Record<string, Record<string, number>> = {};