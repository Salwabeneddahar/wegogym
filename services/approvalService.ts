
import { ApprovalRequest, ApprovalActionType, ApprovalStatus, AdminSession } from '../types';
import { auditLogService } from './auditLogService';

const STORAGE_KEY = 'wegogym_approvals';

export const approvalService = {
  /**
   * Fetches all approval requests from local storage.
   */
  getRequests: (): ApprovalRequest[] => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  /**
   * Submits a new sensitive action for review.
   */
  submitRequest: (
    requester: AdminSession,
    actionType: ApprovalActionType,
    targetId: string,
    payload: any
  ): ApprovalRequest => {
    const requests = approvalService.getRequests();
    const newRequest: ApprovalRequest = {
      id: `REQ-${Date.now()}-${Math.random().toString(36).substr(2, 4).toUpperCase()}`,
      requesterId: requester.adminId,
      requesterEmail: requester.email,
      actionType,
      targetId,
      payload,
      status: 'PENDING',
      createdAt: new Date().toISOString()
    };

    localStorage.setItem(STORAGE_KEY, JSON.stringify([newRequest, ...requests]));
    auditLogService.logAction(
      'APPROVAL_REQUEST_SUBMITTED',
      newRequest.id,
      `Action: ${actionType} on Target: ${targetId}`,
      'MEDIUM'
    );
    return newRequest;
  },

  /**
   * Processes a request (APPROVE or REJECT).
   */
  processRequest: async (
    requestId: string,
    reviewer: AdminSession,
    status: 'APPROVED' | 'REJECTED',
    reason?: string
  ): Promise<ApprovalRequest> => {
    const requests = approvalService.getRequests();
    const index = requests.findIndex(r => r.id === requestId);
    
    if (index === -1) throw new Error("Request not found in ledger.");
    if (requests[index].status !== 'PENDING') throw new Error("Protocol Error: Request already finalized.");
    
    // Hierarchy Check
    if (reviewer.role !== 'owner' && reviewer.role !== 'super_admin') {
      throw new Error("Authority Breach: Only SuperAdmins or Owners can sign off on protocols.");
    }

    requests[index].status = status;
    requests[index].reviewerId = reviewer.adminId;
    requests[index].reviewedAt = new Date().toISOString();
    requests[index].rejectionReason = reason;

    localStorage.setItem(STORAGE_KEY, JSON.stringify(requests));
    
    auditLogService.logAction(
      status === 'APPROVED' ? 'APPROVAL_GRANTED' : 'APPROVAL_REJECTED',
      requestId,
      `Reviewer: ${reviewer.email}. Outcome: ${status}${reason ? ` Reason: ${reason}` : ''}`,
      status === 'APPROVED' ? 'HIGH' : 'MEDIUM'
    );

    return requests[index];
  }
};
