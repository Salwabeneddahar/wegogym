import { User, AdminLog, UserRole, AccountStatus, ActivityLogEntry, SubscriptionPlan } from '../types';
import { adminAuthService } from './adminAuthService';
import { auditLogService } from './auditLogService';
import { localDataStore } from './localDataStore';
import { broadcaster } from './broadcasterService';

export interface UserFilterOptions {
  search?: string;
  role?: UserRole | 'all';
  status?: AccountStatus | 'all';
  subscription?: SubscriptionPlan | 'all';
  dateRange?: { start: string; end: string };
  lastActiveRange?: { start: string; end: string };
}

export interface UserSortOptions {
  field: 'newest' | 'oldest' | 'most_active' | 'recently_active' | 'subscription';
  direction: 'asc' | 'desc';
}

export const adminUserService = {
  getAllUsers: async (): Promise<User[]> => {
    if (!adminAuthService.isAuthenticated()) throw new Error("Unauthorized access to user registry.");
    // Use unified localDataStore
    return localDataStore.getUsers().map(u => ({
      ...u,
      status: u.status || 'Active',
      role: u.role || 'user',
      activityHistory: u.activityHistory || [],
      created_at: u.created_at || new Date().toISOString(),
    }));
  },

  getPaginatedUsers: async (
    page: number, 
    limit: number, 
    filters: UserFilterOptions, 
    sort: UserSortOptions
  ): Promise<{ users: User[]; total: number }> => {
    let users = await adminUserService.getAllUsers();

    // 1. Filtering Logic
    if (filters.search) {
      const q = filters.search.toLowerCase();
      users = users.filter(u => 
        u.username.toLowerCase().includes(q) || 
        u.email.toLowerCase().includes(q) || 
        u.id.toLowerCase().includes(q)
      );
    }
    if (filters.role && filters.role !== 'all') {
      users = users.filter(u => u.role === filters.role);
    }
    if (filters.status && filters.status !== 'all') {
      users = users.filter(u => u.status === filters.status);
    }
    if (filters.subscription && filters.subscription !== 'all') {
      users = users.filter(u => u.subscriptionPlan === filters.subscription);
    }

    // 2. Sorting Logic
    users.sort((a, b) => {
      let comparison = 0;
      switch (sort.field) {
        case 'newest':
          comparison = new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
          break;
        case 'oldest':
          comparison = new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
          break;
        case 'recently_active':
          comparison = new Date(b.lastActiveDate || 0).getTime() - new Date(a.lastActiveDate || 0).getTime();
          break;
        case 'most_active':
          const aActivity = (a.meals?.length || 0) + (a.lifestyleTasks?.length || 0) + (a.formScores?.length || 0);
          const bActivity = (b.meals?.length || 0) + (b.lifestyleTasks?.length || 0) + (b.formScores?.length || 0);
          comparison = bActivity - aActivity;
          break;
        case 'subscription':
          const tiers: Record<string, number> = { 'Premium': 3, 'Pro': 2, 'Free': 1 };
          comparison = (tiers[b.subscriptionPlan] || 0) - (tiers[a.subscriptionPlan] || 0);
          break;
      }
      return sort.direction === 'desc' ? comparison : -comparison;
    });

    const total = users.length;
    const startIndex = (page - 1) * limit;
    const paginatedUsers = users.slice(startIndex, startIndex + limit);

    return { users: paginatedUsers, total };
  },

  updateUserInformation: async (userId: string, updates: Partial<User>): Promise<User> => {
    const session = adminAuthService.getSession();
    if (!session) throw new Error("Unauthorized");
    const user = localDataStore.getUserById(userId);
    if (!user) throw new Error("User node not found.");
    localDataStore.updateUser(userId, updates);
    // Internal user-facing log
    const historyEntry: ActivityLogEntry = {
      id: `EVT-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      action: 'ADMIN_METADATA_UPDATE',
      details: `Profile recalibrated by operator. Fields: ${Object.keys(updates).join(', ')}`
    };
    const updated = localDataStore.getUserById(userId);
    if (updated) {
      updated.activityHistory = [historyEntry, ...(updated.activityHistory || [])];
      localDataStore.updateUser(userId, { activityHistory: updated.activityHistory });
    }
    // Security Audit Log
    auditLogService.logAction('USER_METADATA_MUTATION', userId, `Admin changed fields: ${Object.keys(updates).join(', ')}`);
    
    // Emit account change event
    broadcaster.emit('USER_METADATA_CHANGED', {
      userId,
      changes: updates,
      timestamp: new Date().toISOString(),
      adminId: session.adminId
    });

    return localDataStore.getUserById(userId)!;
  },

  setUserAccountStatus: async (userId: string, newStatus: AccountStatus, reason: string): Promise<User> => {
    const session = adminAuthService.getSession();
    if (!session) throw new Error("Unauthorized");
    const user = localDataStore.getUserById(userId);
    if (!user) throw new Error("User node not found.");
    const oldStatus = user.status;
    localDataStore.updateUser(userId, { status: newStatus });
    const historyEntry: ActivityLogEntry = {
      id: `EVT-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      action: `ACCOUNT_${newStatus.toUpperCase()}`,
      details: `Status protocol: ${oldStatus} -> ${newStatus}. Context: ${reason}`
    };
    const updated = localDataStore.getUserById(userId);
    if (updated) {
      updated.activityHistory = [historyEntry, ...(updated.activityHistory || [])];
      localDataStore.updateUser(userId, { activityHistory: updated.activityHistory });
    }
    auditLogService.logAction('ACCOUNT_STATUS_OVERRIDE', userId, `Status: ${oldStatus}->${newStatus} | Reason: ${reason}`, newStatus === 'Banned' ? 'WARNING' : 'INFO');
    
    // Emit status change event
    const eventType = newStatus === 'Banned' ? 'USER_BANNED' : newStatus === 'Suspended' ? 'USER_SUSPENDED' : 'ACCOUNT_CHANGE';
    broadcaster.emit(eventType, {
      userId,
      action: `ACCOUNT_${newStatus.toUpperCase()}`,
      statusBefore: oldStatus,
      statusAfter: newStatus,
      reason,
      timestamp: new Date().toISOString(),
      adminId: session.adminId
    });

    return localDataStore.getUserById(userId)!;
  },

  changeUserRole: async (userId: string, newRole: UserRole): Promise<User> => {
    const session = adminAuthService.getSession();
    if (!session) throw new Error("Unauthorized");
    const user = localDataStore.getUserById(userId);
    if (!user) throw new Error("User node not found.");
    // RBAC: Authority Breach Protection
    if (user.role === 'super_admin' && session.role !== 'super_admin') {
      auditLogService.logAction('UNAUTHORIZED_ROLE_MUTATION_ATTEMPT', userId, 'Attempted to downgrade a SuperAdmin', 'SECURITY');
      throw new Error("Authority Breach: Only a Super Admin can modify another Super Admin node.");
    }
    const oldRole = user.role;
    localDataStore.updateUser(userId, { role: newRole });
    auditLogService.logAction('AUTHORITY_LEVEL_CALIBRATION', userId, `Role: ${oldRole} -> ${newRole}`, 'WARNING');
    return localDataStore.getUserById(userId)!;
  },

  resetUserPassword: async (userId: string): Promise<void> => {
    const session = adminAuthService.getSession();
    if (!session) throw new Error("Unauthorized");
    const user = localDataStore.getUserById(userId);
    if (!user) throw new Error("User node not found.");
    auditLogService.logAction('PASSWORD_FORCE_INVALIDATION', userId, 'Forced termination of current credentials', 'WARNING');
    const historyEntry: ActivityLogEntry = {
      id: `EVT-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
      timestamp: new Date().toISOString(),
      action: 'SECURITY_PASS_RESET',
      details: 'Operator forced credential reset. Verification required on next link.'
    };
    const updated = localDataStore.getUserById(userId);
    if (updated) {
      updated.activityHistory = [historyEntry, ...(updated.activityHistory || [])];
      localDataStore.updateUser(userId, { activityHistory: updated.activityHistory });
    }
  }
};

// Legacy Export maintained for backward compatibility with components using it directly
export const adminLogService = {
  getLogs: (): AdminLog[] => {
    return auditLogService.getLogs();
  },
  logAction: (action: string, targetId?: string, details?: string) => {
    auditLogService.logAction(action, targetId, details);
  }
};