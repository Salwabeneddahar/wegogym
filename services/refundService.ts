import { Refund, Payment, FinancialLedgerEntry } from '../types';
import { paymentService } from './paymentService';
import { invoiceService } from './invoiceService';
import { auditLogService } from './auditLogService';
import { adminBillingService } from './adminBillingService';
import { notificationService } from './notificationService';
import { broadcaster } from './broadcasterService';

const STORAGE_KEY = 'wegogym_refunds';

export const refundService = {
  getRefunds: (): Refund[] => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  },

  requestRefund: async (paymentId: string, userId: string, reason: string, metadata?: Partial<Refund>): Promise<Refund> => {
    const newRefund: Refund = {
      id: `RFD-${Date.now()}`,
      paymentId,
      userId,
      reason,
      status: 'pending',
      requestedAt: new Date().toISOString(),
      refund_status: 'REQUESTED',
      ...metadata
    };

    const refunds = refundService.getRefunds();
    localStorage.setItem(STORAGE_KEY, JSON.stringify([newRefund, ...refunds]));
    
    paymentService.logAction(paymentId, userId, 'refunded', { reason, step: 'request', ...metadata });
    return newRefund;
  },

  approveRefund: async (refundId: string, adminId: string): Promise<void> => {
    const refunds = refundService.getRefunds();
    const idx = refunds.findIndex(r => r.id === refundId);
    
    // 1. Validation Logic
    if (idx === -1) {
      console.error("[RefundService] approval failed: request not found", refundId);
      throw new Error("Refund request not found.");
    }

    const refund = refunds[idx];
    if (refund.status !== 'pending') {
      console.warn("[RefundService] approval failed: already processed", refundId);
      throw new Error("Refund has already been processed.");
    }

    console.log("[RefundService] Executing fiscal reversal for node:", refund.userId);

    // 2. Execution logic
    refund.status = 'approved';
    refund.refund_status = 'APPROVED';
    refund.resolvedAt = new Date().toISOString();
    refund.refund_decision_at = new Date().toISOString();
    refund.refund_decision_by = adminId;
    
    // 3. User Identity Protocol Revert
    // Rely on backend billing metadata and account state; no client-side user-store fallback.

    // 4. Billing Metadata Update
    adminBillingService.saveMetadata(
      refund.userId, 
      { currentPlan: 'Free', status: 'expired', trialEndsAt: undefined }, 
      'REFUND_APPROVED', 
      adminId
    );

    // 5. Financial Ledger Ingress
    const ledgerEntry: FinancialLedgerEntry = {
      ledger_id: `LDG-RFD-EXEC-${Date.now()}`,
      user_id: refund.userId,
      username: refund.username || 'unknown',
      event_type: 'REFUND',
      plan_before: refund.plan || 'Pro',
      plan_after: 'Free',
      amount: -(refund.amount || 0),
      currency: 'USD',
      payment_method: 'card',
      status: 'COMPLETED',
      billing_cycle: 'monthly',
      source: 'Admin Approval',
      timestamp: new Date().toISOString(),
      reason: refund.reason,
      feedback: refund.feedback_text
    };
    paymentService.logToLedger(ledgerEntry);

    // 6. Transaction & Invoice Finalization
    paymentService.updatePaymentStatus(refund.paymentId, 'refunded');
    invoiceService.updateInvoiceStatus(refund.paymentId, 'refunded');
    paymentService.logAction(refund.paymentId, refund.userId, 'refunded', { adminId, status: 'approved' });
    
    // 7. Store Persistence
    localStorage.setItem(STORAGE_KEY, JSON.stringify(refunds));
    
    // 8. User Notification Dispatch
    await notificationService.dispatch(
      "Refund Approved",
      "Your refund has been approved. Your account has been reverted to the Free plan and funds have been returned to your original payment method.",
      "in-app",
      "specific",
      undefined,
      refund.userId
    );

    // 9. Security & Synchronization Pulse
    auditLogService.logAction('REFUND_APPROVED', refundId, `Execution confirmed for node: ${refund.userId}`, 'WARNING');
    broadcaster.emit('FINANCIAL_CHANGE', { type: 'REFUND_APPROVED', id: refundId });
    broadcaster.emit('ACCOUNT_CHANGE', { type: 'PLAN_REVERT', id: refund.userId });
    
    console.log("[RefundService] Fiscal reversal complete.");
  },

  rejectRefund: async (refundId: string, adminId: string, rejectionReason?: string): Promise<void> => {
    const refunds = refundService.getRefunds();
    const idx = refunds.findIndex(r => r.id === refundId);
    if (idx === -1) return;

    const refund = refunds[idx];
    refund.status = 'rejected';
    refund.refund_status = 'REJECTED';
    refund.resolvedAt = new Date().toISOString();
    refund.refund_decision_at = new Date().toISOString();
    refund.refund_decision_by = adminId;
    refund.refund_rejection_reason = rejectionReason || "Your refund request was declined.";
    
    // Update User Status
    // No client-side user-store update; backend holds authoritative user refund status.
    
    localStorage.setItem(STORAGE_KEY, JSON.stringify(refunds));
    
    // Notify User of Rejection
    await notificationService.dispatch(
      "Refund Request Update",
      `Your refund request was reviewed and declined. Reason: ${refund.refund_rejection_reason}`,
      "in-app",
      "specific",
      undefined,
      refund.userId
    );

    auditLogService.logAction('REFUND_REJECTED', refundId, `Admin: ${adminId}`);
    broadcaster.emit('FINANCIAL_CHANGE', { type: 'REFUND_REJECTED', id: refundId });
  }
};