import { AdminRole, RoleAssignment } from '../types';
import { auditLogService } from './auditLogService';

const ROLES_KEY = 'wegogym_admin_roles';
const ASSIGNMENTS_KEY = 'wegogym_admin_role_assignments';

const DEFAULT_ROLES: AdminRole[] = [
  { 
    id: 'r-owner', 
    name: 'OWNER', 
    description: 'Master Identity. Immutable authority with full subsystem oversight and security calibration.', 
    isSystemRole: true, 
    createdAt: new Date().toISOString(),
    permissions: ['manage_users', 'delete_posts', 'manage_payments', 'send_notifications', 'view_audit_logs', 'manage_roles', 'manage_vault', 'manage_system_settings', 'manage_security']
  },
  { 
    id: 'r-super', 
    name: 'SUPER_ADMIN', 
    description: 'Absolute operational authority. Can manage admins and platform content.', 
    isSystemRole: true, 
    createdAt: new Date().toISOString(),
    permissions: ['manage_users', 'delete_posts', 'manage_payments', 'send_notifications', 'view_audit_logs', 'manage_vault']
  },
  { 
    id: 'r-admin', 
    name: 'ADMIN', 
    description: 'Standard operational access for user management and content monitoring.', 
    isSystemRole: true, 
    createdAt: new Date().toISOString(),
    permissions: ['manage_users', 'delete_posts', 'manage_vault']
  },
  { 
    id: 'r-mod', 
    name: 'MODERATOR', 
    description: 'Content oversight and basic community moderation.', 
    isSystemRole: true, 
    createdAt: new Date().toISOString(),
    permissions: ['delete_posts']
  }
];

export const roleService = {
  getRoles: (): AdminRole[] => {
    const stored = localStorage.getItem(ROLES_KEY);
    if (!stored) {
      localStorage.setItem(ROLES_KEY, JSON.stringify(DEFAULT_ROLES));
      return DEFAULT_ROLES;
    }
    return JSON.parse(stored);
  },

  getRoleHierarchy: (): Record<string, number> => {
    return {
      'OWNER': 100,
      'SUPER_ADMIN': 50,
      'ADMIN': 10,
      'MODERATOR': 5,
      'VIEWER': 1
    };
  },

  createRole: (name: string, description: string): AdminRole => {
    const roles = roleService.getRoles();
    const newRole: AdminRole = {
      id: `r-${Date.now()}`,
      name: name.toUpperCase().replace(/\s/g, '_'),
      description,
      isSystemRole: false,
      createdAt: new Date().toISOString(),
      permissions: []
    };
    const updated = [...roles, newRole];
    localStorage.setItem(ROLES_KEY, JSON.stringify(updated));
    auditLogService.logAction('ROLE_CREATED', newRole.id, `Role initialized: ${name}`);
    return newRole;
  },

  updateRole: (id: string, updates: Partial<AdminRole>): AdminRole => {
    const roles = roleService.getRoles();
    const idx = roles.findIndex(r => r.id === id);
    if (idx === -1) throw new Error("Authority node not found.");
    
    // Core Role Protection
    if (roles[idx].name === 'OWNER') {
      throw new Error("System Guard: OWNER role is immutable.");
    }

    roles[idx] = { ...roles[idx], ...updates };
    localStorage.setItem(ROLES_KEY, JSON.stringify(roles));
    auditLogService.logAction('ROLE_MUTATED', id, `Attributes updated.`);
    return roles[idx];
  },

  deleteRole: (id: string) => {
    const roles = roleService.getRoles();
    const role = roles.find(r => r.id === id);
    if (!role) return;
    if (role.isSystemRole) throw new Error("System Protection: Core roles cannot be terminated.");
    
    const filtered = roles.filter(r => r.id !== id);
    localStorage.setItem(ROLES_KEY, JSON.stringify(filtered));
    auditLogService.logAction('ROLE_TERMINATED', id, `Authority node purged.`);
  },

  getAssignments: (): RoleAssignment[] => {
    return JSON.parse(localStorage.getItem(ASSIGNMENTS_KEY) || '[]');
  },

  assignRoleToAdmin: (adminId: string, roleId: string, assignedBy: string) => {
    const assignments = roleService.getAssignments();
    const idx = assignments.findIndex(a => a.adminId === adminId);
    
    const newAssignment: RoleAssignment = {
      adminId,
      roleId,
      assignedAt: new Date().toISOString(),
      assignedBy
    };

    if (idx !== -1) {
      assignments[idx] = newAssignment;
    } else {
      assignments.push(newAssignment);
    }

    localStorage.setItem(ASSIGNMENTS_KEY, JSON.stringify(assignments));
    auditLogService.logAction('ROLE_ASSIGNMENT_MUTATED', adminId, `Role assigned: ${roleId}`);
  }
};