import { adminAuthService } from './adminAuthService';
import { roleService } from './roleService';
import { UserRole } from '../types';

/**
 * AccessControlService
 * Evaluates authority vectors for UI gating and simulated API authorization.
 */
export const accessControlService = {
  /**
   * Evaluates if the current session possesses the required permission.
   */
  hasPermission: (permissionKey: string): boolean => {
    const session = adminAuthService.getSession();
    if (!session) return false;

    // Master Key Protection
    if (session.role === 'owner') return true;

    const roles = roleService.getRoles();
    const activeRole = roles.find(r => r.name === session.role.toUpperCase());

    if (!activeRole) return false;

    // SUPER_ADMIN also bypasses most checks except owner-only settings
    if (activeRole.name === 'SUPER_ADMIN' && permissionKey !== 'manage_security') return true;

    return activeRole.permissions.includes(permissionKey);
  },

  /**
   * Hierarchy Enforcement: Evaluates if action can be taken against a target user.
   * Logic: Actor Level must be STRICTLY GREATER THAN Target Level.
   */
  canModifyUser: (targetRole: UserRole): boolean => {
    const session = adminAuthService.getSession();
    if (!session) return false;

    const hierarchy = roleService.getRoleHierarchy();
    const actorLevel = hierarchy[session.role.toUpperCase()] || 0;
    const targetLevel = hierarchy[targetRole.toUpperCase()] || 0;

    return actorLevel > targetLevel;
  },

  /**
   * Feature-level access evaluator.
   */
  canAccessFeature: (feature: 'USER_MANAGEMENT' | 'FINANCIAL' | 'SECURITY' | 'CONTENT' | 'ADMIN_MGMT'): boolean => {
    switch (feature) {
      case 'ADMIN_MGMT': return accessControlService.hasPermission('manage_roles');
      case 'USER_MANAGEMENT': return accessControlService.hasPermission('manage_users');
      case 'FINANCIAL': return accessControlService.hasPermission('manage_payments');
      case 'SECURITY': return accessControlService.hasPermission('manage_security');
      case 'CONTENT': return accessControlService.hasPermission('delete_posts');
      default: return false;
    }
  }
};