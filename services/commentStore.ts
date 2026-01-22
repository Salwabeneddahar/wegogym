// Local comment persistence for vault exercises. Persists to localStorage, enriches with
// reactions, and broadcasts mutations so other tabs/views stay in sync during offline/local mode.
import { VaultComment, ReactionSummary } from '../types';
import { reactionStore } from './reactionStore';
import { broadcaster } from './broadcasterService';

const STORAGE_KEY = 'wegogym_comments_v1';

export const commentStore = {
  /**
   * Fetches validated comments for a specific exercise node.
   * Filters out soft-deleted and hidden items.
   */
  getCommentsByExercise: async (exerciseId: string): Promise<VaultComment[]> => {
    const all = commentStore.getAllRaw();
    const filtered = all.filter(c => c.exerciseId === exerciseId && !c.deletedAt && !c.isHidden);
    // Resolve async reaction summaries for each comment
    const result = await Promise.all(filtered.map(async c => ({
      ...c,
      reactions: await reactionStore.getSummary(c.id)
    })));
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Returns raw array with self-healing ID integrity check.
   */
  getAllRaw: (): VaultComment[] => {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    
    let comments: VaultComment[] = [];
    try {
      comments = JSON.parse(raw);
    } catch {
      return [];
    }

    // Integrity Guard: Ensure every comment has a unique ID
    let migrationRequired = false;
    const validated = comments.map(c => {
      if (!c.id) {
        c.id = `CMT-MIG-${Math.random().toString(36).substr(2, 9)}`;
        migrationRequired = true;
      }
      return c;
    });

    if (migrationRequired) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(validated));
    }

    return validated;
  },

  addComment: (exerciseId: string, userId: string, username: string, avatar: string | null | undefined, content: string): VaultComment => {
    const all = commentStore.getAllRaw();
    const newComment: VaultComment = {
      id: `CMT-${Date.now()}-${Math.random().toString(36).substr(2, 5)}`,
      exerciseId,
      userId,
      username,
      userAvatar: avatar,
      content,
      isEdited: false,
      isHidden: false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newComment, ...all]));
    
    // BROADCAST: Signal creation
    broadcaster.emit('COMMENT_CHANGE', { type: 'CREATED', id: newComment.id, exerciseId });
    
    return newComment;
  },

  /**
   * Soft-deletes a comment by setting deletedAt.
   * Enforces strict ownership validation.
   */
  deleteComment: (commentId: string, userId: string, isAdmin = false): void => {
    const all = commentStore.getAllRaw();
    const index = all.findIndex(c => c.id === commentId);
    
    if (index !== -1) {
      const comment = all[index];
      
      // Ownership Authorization Protocol
      if (isAdmin || comment.userId === userId) {
        // Apply Soft Delete strategy for backend readiness
        all[index].deletedAt = new Date().toISOString();
        all[index].updatedAt = new Date().toISOString();
        
        localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
        
        // Purge linked reactions to avoid orphaned reaction entries
        reactionStore.purgeForComment(commentId);
        
        // BROADCAST: Global synchronization pulse
        broadcaster.emit('COMMENT_CHANGE', { 
          type: 'DELETED', 
          id: commentId, 
          exerciseId: comment.exerciseId 
        });
        
        console.debug(`[CommentStore] Protocol: Comment ${commentId} soft-deleted by user ${userId}`);
      } else {
        console.warn(`[CommentStore] Access Denied: User ${userId} attempted to purge unauthorized node ${commentId}`);
        throw new Error("UNAUTHORIZED_ACCESS");
      }
    } else {
      console.warn(`[CommentStore] Protocol Failure: Target node ${commentId} not found in ledger.`);
      throw new Error("NODE_NOT_FOUND");
    }
  },

  updateComment: (commentId: string, userId: string, content: string): void => {
    const all = commentStore.getAllRaw();
    const idx = all.findIndex(c => c.id === commentId && c.userId === userId);
    if (idx !== -1) {
      all[idx].content = content;
      all[idx].isEdited = true;
      all[idx].updatedAt = new Date().toISOString();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      
      // BROADCAST: Signal edit
      broadcaster.emit('COMMENT_CHANGE', { type: 'UPDATED', id: commentId, exerciseId: all[idx].exerciseId });
    }
  },

  moderate: (commentId: string, isHidden: boolean): void => {
    const all = commentStore.getAllRaw();
    const idx = all.findIndex(c => c.id === commentId);
    if (idx !== -1) {
      all[idx].isHidden = isHidden;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
      
      // BROADCAST: Signal moderation
      broadcaster.emit('COMMENT_CHANGE', { type: 'MODERATED', id: commentId, exerciseId: all[idx].exerciseId });
      broadcaster.emit('MODERATION_CHANGE', { target: 'COMMENT', id: commentId });
    }
  }
};