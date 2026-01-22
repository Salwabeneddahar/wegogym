import { BillingMetadata, SubscriptionPlan, BillingStatus, BillingHistoryEntry, BillingInfo } from '../types';
import { broadcaster } from './broadcasterService';

const STORAGE_KEY = 'subscriptions';
const BILLING_INFO_KEY = 'wegogym_billing_info';

export const adminBillingService = {
  /**
   * Reads all subscription metadata from the isolated storage.
   */
  getAllMetadata: (): Record<string, BillingMetadata> => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  },

  /**
   * Retrieves billing data for a specific user, defaulting to Free/Active if not found.
   */
  getMetadataForUser: (userId: string, currentPlan: SubscriptionPlan = 'Free'): BillingMetadata => {
    const all = adminBillingService.getAllMetadata();
    if (all[userId]) return all[userId];

    return {
      userId,
      currentPlan,
      status: 'active',
      history: []
    };
  },

  /**
   * Persists changes to a user's subscription metadata and logs the mutation.
   */
  saveMetadata: (
    userId: string, 
    updates: Partial<Omit<BillingMetadata, 'history'>>, 
    actionLabel: string,
    adminId?: string
  ): BillingMetadata => {
    const all = adminBillingService.getAllMetadata();
    const current = adminBillingService.getMetadataForUser(userId);

    const historyItem: BillingHistoryEntry = {
      date: new Date().toISOString(),
      action: actionLabel,
      oldPlan: current.currentPlan,
      newPlan: updates.currentPlan || current.currentPlan,
      adminId
    };

    const updated: BillingMetadata = {
      ...current,
      ...updates,
      history: [historyItem, ...current.history].slice(0, 50) // Keep last 50 mutations
    };

    all[userId] = updated;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(all));
    
    // Emit sync event for clients to listen
    if (updates.currentPlan && updates.currentPlan !== current.currentPlan) {
      broadcaster.emit('PLAN_CHANGED', {
        userId,
        action: actionLabel,
        planBefore: current.currentPlan,
        planAfter: updates.currentPlan,
        timestamp: new Date().toISOString(),
        adminId
      });
    }

    if (updates.status && updates.status !== current.status) {
      broadcaster.emit('SUBSCRIPTION_UPDATED', {
        userId,
        action: actionLabel,
        statusBefore: current.status,
        statusAfter: updates.status,
        timestamp: new Date().toISOString(),
        adminId
      });
    }

    broadcaster.emit('ADMIN_OVERRIDE_APPLIED', {
      userId,
      action: actionLabel,
      changes: updates,
      timestamp: new Date().toISOString(),
      adminId
    });

    return updated;
  },

  /**
   * Sets a trial window for a user.
   */
  startTrial: (userId: string, days: number = 15, adminId?: string): BillingMetadata => {
    const expiry = new Date();
    expiry.setDate(expiry.getDate() + days);
    const expiryStr = expiry.toISOString();

    // Auto-generate billing info for the trial
    adminBillingService.saveBillingInfo(userId, {
      cardBrand: 'Visa',
      last4: '4242',
      billingEmail: 'node-' + userId.slice(0, 4) + '@wegogym.ai',
      country: 'US',
      nextBillingDate: expiryStr,
      price: 12.00,
      currency: 'USD',
      status: 'trial'
    });

    const result = adminBillingService.saveMetadata(
      userId, 
      { 
        status: 'trial', 
        trialEndsAt: expiryStr,
        currentPlan: 'Pro' 
      }, 
      `TRIAL_INITIALIZED_${days}D`, 
      adminId
    );

    // Emit trial-specific event
    broadcaster.emit('SUBSCRIPTION_UPDATED', {
      userId,
      action: 'TRIAL_STARTED',
      plan: 'Pro',
      trialEndsAt: expiryStr,
      timestamp: new Date().toISOString(),
      adminId
    });

    return result;
  },

  /**
   * Additive: Fetches detailed billing information for a user.
   */
  getBillingInfo: (userId: string): BillingInfo | null => {
    try {
      const all = JSON.parse(localStorage.getItem(BILLING_INFO_KEY) || '{}');
      return all[userId] || null;
    } catch {
      return null;
    }
  },

  /**
   * Additive: Saves billing information.
   */
  saveBillingInfo: (userId: string, info: BillingInfo) => {
    try {
      const all = JSON.parse(localStorage.getItem(BILLING_INFO_KEY) || '{}');
      all[userId] = info;
      localStorage.setItem(BILLING_INFO_KEY, JSON.stringify(all));
    } catch (e) {
      console.error("Billing Info Sync Error", e);
    }
  },

  /**
   * Additive: Cancels a user's subscription and clears billing schedules.
   */
  cancelSubscription: (userId: string, adminId?: string): BillingMetadata => {
    const currentInfo = adminBillingService.getBillingInfo(userId);
    if (currentInfo) {
      adminBillingService.saveBillingInfo(userId, {
        ...currentInfo,
        status: 'expired',
        nextBillingDate: undefined
      });
    }

    const result = adminBillingService.saveMetadata(
      userId,
      { 
        status: 'expired', 
        currentPlan: 'Free',
        trialEndsAt: undefined
      },
      'SUBSCRIPTION_TERMINATED',
      adminId
    );

    // Emit cancellation event
    broadcaster.emit('PLAN_CHANGED', {
      userId,
      action: 'SUBSCRIPTION_CANCELLED',
      planBefore: result.history[0]?.oldPlan || 'Unknown',
      planAfter: 'Free',
      timestamp: new Date().toISOString(),
      adminId
    });

    return result;
  }
};
