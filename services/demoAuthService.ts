
import { AdminSession, UserRole } from '../types';
import { roleService } from './roleService';

const DEMO_ADMINS_KEY = 'wegogym_demo_admins';
const DEMO_LOGS_KEY = 'wegogym_demo_audit_logs';

export interface DemoAdmin {
  email: string;
  pass: string;
  role: UserRole;
  displayName: string;
}

const DEFAULT_DEMO_ACCOUNTS: DemoAdmin[] = [
  { email: 'owner@demo.app', pass: 'owner123', role: 'owner', displayName: 'System Creator' },
  { email: 'superadmin@demo.app', pass: 'super123', role: 'super_admin', displayName: 'Global Overseer' },
  { email: 'admin@demo.app', pass: 'admin123', role: 'admin', displayName: 'Regional Node' }
];

export const demoAuthService = {
  /**
   * Initializes demo accounts if missing.
   */
  init: () => {
    if (!localStorage.getItem(DEMO_ADMINS_KEY)) {
      localStorage.setItem(DEMO_ADMINS_KEY, JSON.stringify(DEFAULT_DEMO_ACCOUNTS));
    }
  },

  /**
   * Attempts to match credentials against demo registry.
   */
  authenticate: (email: string, pass: string): DemoAdmin | null => {
    const admins: DemoAdmin[] = JSON.parse(localStorage.getItem(DEMO_ADMINS_KEY) || '[]');
    return admins.find(a => a.email === email && a.pass === pass) || null;
  },

  /**
   * Logs an action to the demo-only ledger.
   */
  logDemoAction: (adminEmail: string, action: string, details?: string) => {
    const logs = JSON.parse(localStorage.getItem(DEMO_LOGS_KEY) || '[]');
    const newLog = {
      id: `DEMO-${Date.now()}`,
      adminEmail,
      action,
      details,
      timestamp: new Date().toISOString()
    };
    localStorage.setItem(DEMO_LOGS_KEY, JSON.stringify([newLog, ...logs].slice(0, 50)));
  },

  /**
   * Generates a fully qualified demo session.
   */
  createDemoSession: (admin: DemoAdmin): AdminSession => {
    const now = new Date();
    return {
      adminId: `DEMO-${admin.role.toUpperCase()}-01`,
      email: admin.email,
      role: admin.role,
      token: `DEMO_JWT_${Math.random().toString(36).substr(2)}`,
      loginTime: now.toISOString(),
      ipAddress: '127.0.0.1 (DEV_MESH)',
      lastActivity: now.toISOString(),
      expiresAt: new Date(now.getTime() + 8 * 60 * 60 * 1000).toISOString(),
      sessionIntegrityToken: 'DEMO_SAFE_BYPASS',
      isDemoAccount: true
    };
  },

  getAvailableRoles: (): UserRole[] => ['owner', 'super_admin', 'admin']
};
