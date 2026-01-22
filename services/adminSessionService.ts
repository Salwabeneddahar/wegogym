import { adminAuthService } from './adminAuthService';

/**
 * AdminSessionService
 * Handles inactivity tracking and heartbeat synchronization without blocking the main UI.
 */
class AdminSessionService {
  private checkInterval: number | null = null;
  private inactivityThreshold = 20 * 60 * 1000; // 20 minutes
  private lastInputTime = Date.now();

  constructor() {
    this.setupListeners();
  }

  private setupListeners() {
    if (typeof window === 'undefined') return;

    const events = ['mousedown', 'keydown', 'touchstart', 'scroll'];
    events.forEach(evt => {
      window.addEventListener(evt, () => {
        this.lastInputTime = Date.now();
        // Silent heartbeat to auth service
        adminAuthService.heartbeat();
      }, { passive: true });
    });
  }

  public startMonitoring() {
    if (this.checkInterval) return;

    this.checkInterval = window.setInterval(() => {
      this.runSafetyCheck();
    }, 30000); // Check every 30 seconds
  }

  public stopMonitoring() {
    if (this.checkInterval) {
      clearInterval(this.checkInterval);
      this.checkInterval = null;
    }
  }

  private runSafetyCheck() {
    if (!adminAuthService.isAuthenticated()) {
      return;
    }

    const idleTime = Date.now() - this.lastInputTime;
    
    // 1. Check absolute session expiry (handled inside isAuthenticated, but verified here)
    const session = adminAuthService.getSession();
    if (!session) return;

    const expiryTime = new Date(session.expiresAt).getTime();
    const isActuallyExpired = Date.now() > expiryTime;

    // 2. Check inactivity
    const isInactive = idleTime > this.inactivityThreshold;

    if (isActuallyExpired || isInactive) {
      console.log(`[Security Overlay] Terminating session: ${isInactive ? 'Inactivity' : 'Absolute Timeout'}`);
      adminAuthService.logout();
      window.dispatchEvent(new CustomEvent('admin_session_terminated', { 
        detail: { reason: isInactive ? 'INACTIVITY' : 'TIMEOUT' } 
      }));
    }
  }
}

export const adminSessionService = new AdminSessionService();