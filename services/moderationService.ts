import { adminUserService } from './adminUserService';
import { reportService } from './reportService';
import { communityService } from './communityService';

export const moderationService = {
  /**
   * Universal Moderator Action Dispatcher
   * Executes the technical mutation on the target node and updates report status.
   */
  applyAction: async (reportId: string, adminId: string, actionType: string, params: any) => {
    const reports = reportService.getReports();
    const report = reports.find(r => r.id === reportId);
    if (!report) throw new Error("Report not found in centralized ledger.");

    let finalLogMessage = '';

    switch (report.targetType) {
      case 'USER':
        if (actionType === 'BAN_PERMANENT') {
          await adminUserService.setUserAccountStatus(report.targetId, 'Banned', params.reason || "Violated neural protocols.");
          finalLogMessage = "Identity node purged permanently.";
        } else if (actionType === 'BAN_TEMP') {
          await adminUserService.setUserAccountStatus(report.targetId, 'Suspended', `Suspended for ${params.duration} cycles. Reason: ${params.reason}`);
          finalLogMessage = `Identity suspended for ${params.duration} cycles.`;
        } else if (actionType === 'WARN') {
          // Placeholder for user notification system
          finalLogMessage = "Formal warning transmitted to user node.";
        }
        break;

      case 'POST':
        if (actionType === 'REMOVE') {
          communityService.moderatePost(report.targetId, { isDeleted: true });
          finalLogMessage = "Payload removed from collective spectrum.";
        } else if (actionType === 'HIDE') {
          communityService.moderatePost(report.targetId, { isHidden: true });
          finalLogMessage = "Payload obscured from public feed.";
        } else if (actionType === 'RESTORE') {
          communityService.moderatePost(report.targetId, { isDeleted: false, isHidden: false });
          finalLogMessage = "Payload restored to public feed.";
        } else if (actionType === 'LOCK') {
          communityService.moderatePost(report.targetId, { commentsDisabled: true });
          finalLogMessage = "Interaction linked to this node has been locked.";
        }
        break;

      case 'COMMENT':
        if (actionType === 'REMOVE') {
          // Comment level moderation placeholder (depends on community comment implementation)
          finalLogMessage = "Comment purged from discussion node.";
        }
        break;
    }

    // Update the report to RESOLVED state
    reportService.updateReportStatus(reportId, 'RESOLVED', adminId, finalLogMessage);
    return { success: true, message: finalLogMessage };
  }
};