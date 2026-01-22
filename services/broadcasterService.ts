/**
 * Broadcaster Service
 * Centralized Event Bus for cross-page and cross-service synchronization.
 * Follows a strict emit/subscribe pattern to maintain data consistency.
 * 
 * Sync Events:
 * - SUBSCRIPTION_UPDATED: Admin or user changes subscription plan
 * - PLAN_CHANGED: Subscription plan changed (upgrade/downgrade/cancel)
 * - USER_SUSPENDED: Admin suspended user account
 * - USER_BANNED: Admin banned user account
 * - PAYMENT_PROCESSED: Payment completed (success/failure)
 * - BALANCE_UPDATED: Account balance or credits changed
 * - ADMIN_OVERRIDE_APPLIED: Admin applied override (status, plan, trial, etc.)
 * - ACCOUNT_CHANGE: User account updated (profile, settings, email, etc.)
 * - NOTIFICATION_RECEIVED: New notification for user
 * - USER_METADATA_CHANGED: User metadata updated (avatar, bio, preferences)
 */

export type AppEventType = 
  | 'POST_CHANGE' 
  | 'COMMENT_CHANGE' 
  | 'REPORT_CHANGE' 
  | 'MODERATION_CHANGE' 
  | 'EXERCISE_CHANGE'
  | 'ACCOUNT_CHANGE'
  | 'FINANCIAL_CHANGE'
  | 'SUBSCRIPTION_UPDATED'
  | 'PLAN_CHANGED'
  | 'USER_SUSPENDED'
  | 'USER_BANNED'
  | 'PAYMENT_PROCESSED'
  | 'BALANCE_UPDATED'
  | 'ADMIN_OVERRIDE_APPLIED'
  | 'USER_METADATA_CHANGED';

  // Extended events used across services
  export type ExtendedAppEvent = AppEventType | 'NOTIF_TEMPLATES_UPDATED' | 'USER_INBOX_UPDATED' | 'NOTIF_LOG_CREATED' | 'PREFS_UPDATED';

export const broadcaster = {
  /**
   * Dispatches a global event with optional payload.
   * Payload typically contains:
   * - userId: User being affected
   * - action: Type of action (UPGRADE, DOWNGRADE, CANCEL, SUSPEND, BAN, etc.)
   * - changes: What changed (plan, status, balance, etc.)
   * - timestamp: When the change occurred
   * - adminId: Admin who made the change (for admin actions)
   */
  emit: (event: ExtendedAppEvent, payload?: any) => {
    const customEvent = new CustomEvent(event, { 
      detail: payload,
      bubbles: true,
      cancelable: true 
    });
    window.dispatchEvent(customEvent);
    console.debug(`[Broadcaster] Signal Emitted: ${event}`, payload);
  },

  /**
   * Registers a listener for a specific event type.
   * Returns an unsubscribe function for cleanup.
   */
  subscribe: (event: ExtendedAppEvent, callback: (payload?: any) => void) => {
    const handler = (e: any) => callback(e.detail);
    window.addEventListener(event, handler);
    return () => window.removeEventListener(event, handler);
  }
};