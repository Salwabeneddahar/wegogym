
import { adminAuthService } from './adminAuthService';
import { AdminLog, LogSeverity, UserRole } from '../types';

const AUDIT_STORAGE_KEY = 'wegogym_audit_ledger_v1';

export const auditLogService = {
  /**
   * Captures an administrative action with high-fidelity metadata.
   */
  logAction: (
    action: string, 
    targetId?: string, 
    details?: string, 
    severity: LogSeverity = 'LOW'
  ) => {
    try {
      const session = adminAuthService.getSession();
      const logs: AdminLog[] = auditLogService.getLogs();
      
      const newLog: AdminLog = {
        id: `AUD-${Date.now()}-${Math.random().toString(36).substr(2, 5).toUpperCase()}`,
        adminId: session?.adminId || 'AUTOMATED_SYS',
        adminEmail: session?.email || 'core@wegogym.ai',
        adminRole: (session?.role || 'user') as UserRole,
        action,
        targetId,
        timestamp: new Date().toISOString(),
        ipAddress: session?.ipAddress || '127.0.0.1',
        details,
        severity
      };

      const updatedLogs = [newLog, ...logs].slice(0, 5000); // Enterprise depth
      localStorage.setItem(AUDIT_STORAGE_KEY, JSON.stringify(updatedLogs));
    } catch (err) {
      console.error("Critical Security Failure: Audit Chain Interrupted", err);
    }
  },

  getLogs: (): AdminLog[] => {
    try {
      const stored = localStorage.getItem(AUDIT_STORAGE_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  },

  /**
   * Simulates an export to CSV for compliance audits.
   */
  exportToCSV: (logs: AdminLog[]): string => {
    const headers = ['ID', 'Timestamp', 'Admin', 'Role', 'Action', 'Target', 'Severity', 'Details'];
    const rows = logs.map(l => [
      l.id,
      l.timestamp,
      l.adminEmail,
      l.adminRole,
      l.action,
      l.targetId || 'N/A',
      l.severity,
      `"${(l.details || '').replace(/"/g, '""')}"`
    ]);
    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }
};
