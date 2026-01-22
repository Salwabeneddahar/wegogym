import { Permission } from '../types';

const STORAGE_KEY = 'wegogym_system_permissions';

const DEFAULT_PERMISSIONS: Permission[] = [
  { id: 'p1', key: 'manage_users', description: 'Modify node status, authority, and biometric metadata.', category: 'User Management' },
  { id: 'p2', key: 'delete_posts', description: 'Purge community transmissions and interactions.', category: 'Content' },
  { id: 'p3', key: 'manage_payments', description: 'Process refunds and audit financial ledgers.', category: 'Financial' },
  { id: 'p4', key: 'send_notifications', description: 'Dispatch global system broadcasts and pulse alerts.', category: 'System' },
  { id: 'p5', key: 'view_audit_logs', description: 'Interrogate administrative transaction history.', category: 'Security' },
  { id: 'p6', key: 'manage_roles', description: 'Configure authority matrices and RBAC assignments.', category: 'Security' },
  { id: 'p7', key: 'manage_vault', description: 'Modify movement blueprints and kinetic intelligence.', category: 'System' }
];

export const permissionService = {
  getPermissions: (): Permission[] => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_PERMISSIONS));
      return DEFAULT_PERMISSIONS;
    }
    return JSON.parse(stored);
  },

  createPermission: (data: Omit<Permission, 'id'>): Permission => {
    const permissions = permissionService.getPermissions();
    const newPermission = { ...data, id: `p-${Date.now()}` };
    const updated = [...permissions, newPermission];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return newPermission;
  },

  updatePermission: (id: string, updates: Partial<Permission>): Permission => {
    const permissions = permissionService.getPermissions();
    const idx = permissions.findIndex(p => p.id === id);
    if (idx === -1) throw new Error("Permission definition not found.");
    
    permissions[idx] = { ...permissions[idx], ...updates };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(permissions));
    return permissions[idx];
  }
};