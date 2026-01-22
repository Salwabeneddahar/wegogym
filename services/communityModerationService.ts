import { CommunityPost, VaultComment, Report, AdminSession } from '../types';
import { communityService } from './communityService';
import { apiService } from './apiService';
import { reportService } from './reportService';
import { auditLogService } from './auditLogService';
import { moderationMetaService } from './moderationMetaService';
import { adminUserService } from './adminUserService';
import { broadcaster } from './broadcasterService';

export const communityModerationService = {
  /**
   * Authority Gated Post Retrieval - synced from communityService
   */
  getPosts: (): CommunityPost[] => {
    // Get posts from the community service cache (which includes both API and fallback data)
    const posts = communityService.getAllPostsInternal();
    const metaStore = moderationMetaService.getMeta();
    
    // Merge moderation metadata and report counts
    return posts.map(p => ({
      ...p,
      ...metaStore[p.id],
      content: metaStore[p.id]?.contentOverride || p.content,
      reportCount: reportService.getCountForTarget(p.id)
    }));
  },

  updatePost: async (postId: string, admin: AdminSession, updates: Partial<CommunityPost>) => {
    const posts = communityService.getAllPostsInternal();
    const post = posts.find(p => p.id === postId);
    if (!post) throw new Error("Post node not found.");

    // Update the authoritative meta-layer
    moderationMetaService.updatePostMeta(postId, {
      contentOverride: updates.content,
      isHidden: updates.isHidden,
      isPinned: updates.isPinned,
      isDeleted: updates.isDeleted,
      commentsDisabled: updates.commentsDisabled
    });

    auditLogService.logAction(
      'COMMUNITY_POST_MODERATED',
      postId,
      `Admin: ${admin.email} | Mutation: ${Object.keys(updates).join(', ')}`,
      'MEDIUM'
    );

    // BROADCAST: Dual-pulse for general updates and specific moderation subscribers
    broadcaster.emit('POST_CHANGE', { type: 'MODERATED', id: postId });
    broadcaster.emit('MODERATION_CHANGE', { target: 'POST', id: postId });

    return true;
  },

  /**
   * Comment Moderation (Supports both Community and Vault comments)
   */
  getComments: async (): Promise<VaultComment[]> => {
    const allComments = await apiService.getAllCommentsAdmin();

    return allComments.map(c => {
      return {
        ...c,
        // DYNAMIC: Source of truth for report counts
        reportCount: reportService.getCountForTarget(c.id)
      };
    });
  },

  updateComment: async (commentId: string, admin: AdminSession, updates: Partial<VaultComment>) => {
    if (updates.isHidden !== undefined) {
      await apiService.moderateComment(commentId, updates.isHidden);
    }
    
    if (updates.deletedAt !== undefined) {
      await apiService.deleteComment(commentId, 'ADMIN', true);
    }

    auditLogService.logAction(
      'COMMUNITY_COMMENT_MODERATED',
      commentId,
      `Admin: ${admin.email} | Mutation: ${Object.keys(updates).join(', ')}`,
      'LOW'
    );

    // BROADCAST: Signal changes to both Library and Moderation views
    broadcaster.emit('COMMENT_CHANGE', { type: 'MODERATED', id: commentId });
    broadcaster.emit('MODERATION_CHANGE', { target: 'COMMENT', id: commentId });

    return true;
  },

  /**
   * Report Management
   */
  getReports: (): Report[] => {
    return reportService.getReports();
  },

  resolveReport: async (reportId: string, admin: AdminSession, resolution: 'RESOLVED' | 'REJECTED', notes?: string) => {
    reportService.updateReportStatus(reportId, resolution, admin.adminId, notes);
    // BROADCAST is handled inside reportService.updateReportStatus
  },

  /**
   * User Sanctions
   */
  sanctionUser: async (userId: string, admin: AdminSession, sanction: 'WARN' | 'TEMP_BAN' | 'PERMA_BAN', reason: string) => {
    if (admin.role === 'admin' && sanction !== 'WARN') {
      throw new Error("Authority Breach: Standard Admins can only issue Warn protocols.");
    }

    if (sanction === 'PERMA_BAN') {
      await adminUserService.setUserAccountStatus(userId, 'Banned', reason);
    } else if (sanction === 'TEMP_BAN') {
      await adminUserService.setUserAccountStatus(userId, 'Suspended', reason);
    } else {
      auditLogService.logAction('USER_WARNING_ISSUED', userId, `Reason: ${reason}`);
    }

    auditLogService.logAction(
      'USER_SANCTION_EXECUTED',
      userId,
      `Sanction: ${sanction} | Initiator: ${admin.email}`,
      sanction === 'WARN' ? 'MEDIUM' : 'CRITICAL'
    );
    
    // BROADCAST: Signal account mutation for session invalidation/UI updates
    broadcaster.emit('ACCOUNT_CHANGE', { id: userId, type: sanction });
  }
};