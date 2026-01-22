
import { AdminSession, UserRole } from '../types';
import { roleService } from './roleService';
import { demoAuthService } from './demoAuthService';

const ADMIN_STORAGE_KEY = 'wegogym_admin_session';
const SECURITY_METADATA_KEY = 'enhanced_security_layer';

// Session constants
const SESSION_TTL_HOURS = 8;
const INACTIVITY_LIMIT_MINUTES = 30;

// DEVELOPMENT TOGGLE
export const DEMO_MODE = true;

export const adminAuthService = {
  /**
   * Universal Login Handler with Demo Interception
   */
  login: async (email: string, password: string): Promise<AdminSession> => {
    // Artificial delay for realism
    await new Promise(r => setTimeout(r, 800));

    // 1. Check Demo Registry first if in Demo Mode
    if (DEMO_MODE) {
      const demoAdmin = demoAuthService.authenticate(email, password);
      if (demoAdmin) {
        const session = demoAuthService.createDemoSession(demoAdmin);
        localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(session));
        demoAuthService.logDemoAction(email, 'DEMO_SESSION_START', 'Identity verified via demo registry.');
        return session;
      }
    }

    // 2. Production Demo Fallback Logic (Mock DB)
    const validDemoEmails = ['owner@wegogym.ai', 'admin@wegogym.ai', 'superadmin@wegogym.ai', 'mod@wegogym.ai'];
    if (validDemoEmails.includes(email) && password === 'wegopower2025') {
      const now = new Date();
      const expires = new Date(now.getTime() + SESSION_TTL_HOURS * 60 * 60 * 1000);
      
      const session: AdminSession = {
        adminId: 'ADM-PRIME-01',
        email: email,
        role: 'admin', 
        token: 'MOCK_JWT_ADMIN_' + Math.random().toString(36).substr(2),
        loginTime: now.toISOString(),
        ipAddress: '192.168.1.' + Math.floor(Math.random() * 254),
        lastActivity: now.toISOString(),
        expiresAt: expires.toISOString(),
        sessionIntegrityToken: btoa(Math.random().toString(36))
      };

      if (email === 'owner@wegogym.ai') session.role = 'owner';
      if (email === 'superadmin@wegogym.ai') session.role = 'super_admin';
      if (email === 'mod@wegogym.ai') session.role = 'moderator';

      localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(session));
      return session;
    }

    throw new Error("Access Denied: Administrative credentials rejected by core.");
  },

  /**
   * Dev-Only Feature: Force a specific role session
   */
  switchDemoRole: (newRole: UserRole) => {
    if (!DEMO_MODE) return;
    
    const session = adminAuthService.getSession();
    const targetEmail = `${newRole.toLowerCase()}@demo.app`;
    const demoAdmin = {
      email: targetEmail,
      pass: 'N/A',
      role: newRole,
      displayName: `Demo ${newRole.replace('_', ' ')}`
    };

    const newSession = demoAuthService.createDemoSession(demoAdmin);
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify(newSession));
    demoAuthService.logDemoAction(session?.email || 'unknown', 'DEMO_ROLE_SWITCH', `Morphed into ${newRole.toUpperCase()}`);
    
    window.location.reload();
  },

  logout: () => {
    localStorage.removeItem(ADMIN_STORAGE_KEY);
    localStorage.removeItem(SECURITY_METADATA_KEY);
  },

  getSession: (): AdminSession | null => {
    const stored = localStorage.getItem(ADMIN_STORAGE_KEY);
    if (!stored) return null;

    try {
      const session = JSON.parse(stored);
      if (!session.expiresAt) {
        session.expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();
      }
      return session;
    } catch {
      return null;
    }
  },

  isAuthenticated: (): boolean => {
    const session = adminAuthService.getSession();
    if (!session) return false;

    const expiry = new Date(session.expiresAt).getTime();
    if (Date.now() > expiry) {
      adminAuthService.logout();
      return false;
    }

    return true;
  },

  heartbeat: () => {
    const session = adminAuthService.getSession();
    if (!session) return;
    const now = new Date().toISOString();
    localStorage.setItem(ADMIN_STORAGE_KEY, JSON.stringify({ ...session, lastActivity: now }));
  }
};
