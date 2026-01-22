
import { PostModerationMeta } from '../types';
import { broadcaster } from './broadcasterService';

const metaCache: Record<string, PostModerationMeta> = {};

const DEFAULT_META: PostModerationMeta = {
  isHidden: false,
  isPinned: false,
  isDeleted: false,
  commentsDisabled: false
};

async function fetchAndCache(postId: string) {
  try {
    const token = localStorage.getItem('wegogym_access_token');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;
    const res = await fetch(`http://localhost:5000/api/community/posts/${postId}`, { headers });
    if (!res.ok) return;
    const post = await res.json().catch(() => null);
    if (!post) return;
    const meta: PostModerationMeta = {
      isHidden: !!post.is_hidden,
      isPinned: !!post.is_pinned,
      isDeleted: !!post.is_hidden,
      commentsDisabled: !!post.commentsDisabled
    };
    metaCache[postId] = meta;
  } catch (e) {
    // ignore network errors; keep defaults
  }
}

export const moderationMetaService = {
  getMeta: (): Record<string, PostModerationMeta> => ({ ...metaCache }),

  // synchronous getter: returns cached meta or defaults and hydrates cache in background
  getPostMeta: (postId: string): PostModerationMeta => {
    if (metaCache[postId]) return metaCache[postId];
    // hydrate asynchronously for next reads
    void fetchAndCache(postId);
    return { ...DEFAULT_META };
  },

  // persist moderation changes to backend, update cache and emit events
  updatePostMeta: async (postId: string, updates: Partial<PostModerationMeta>) => {
    const token = localStorage.getItem('wegogym_access_token');
    const headers: Record<string, string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    const res = await fetch(`http://localhost:5000/api/community/posts/${postId}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify(updates)
    });

    if (!res.ok) throw new Error('Failed to update post moderation');
    const post = await res.json().catch(() => null);

    const meta: PostModerationMeta = post ? {
      isHidden: !!post.is_hidden,
      isPinned: !!post.is_pinned,
      isDeleted: !!post.is_hidden,
      commentsDisabled: !!post.commentsDisabled
    } : { ...DEFAULT_META, ...updates };

    metaCache[postId] = meta;
    broadcaster.emit('MODERATION_CHANGE', { target: 'POST', id: postId });
    return meta;
  },

  // clear in-memory cache for a post
  purgeMeta: (postId: string) => {
    delete metaCache[postId];
    broadcaster.emit('MODERATION_CHANGE', { target: 'POST', id: postId });
  }
};
