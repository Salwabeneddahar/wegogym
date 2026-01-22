import { Report, ReportTargetType, ReportStatus, ReportPriority, ReportReason, User, FlagEvent, ModerationSettings } from '../types';
import { adminLogService } from './adminUserService';
import { broadcaster } from './broadcasterService';

// In-memory only report storage for client-side UI; submission uses backend endpoint.
const reportsCache: Report[] = [];
let reasonsCache: ReportReason[] = [
  { code: 'SPAM', label: 'Spam / Commercial', description: 'Unsolicited commercial content or repetitive nodes.', severityWeight: 1, isActive: true },
  { code: 'HARASSMENT', label: 'Harassment', description: 'Targeted hostility against individuals.', severityWeight: 3, isActive: true },
  { code: 'INAPPROPRIATE', label: 'Inappropriate Content', description: 'NSFW or prohibited bio-materials.', severityWeight: 2, isActive: true },
  { code: 'MISINFORMATION', label: 'Medical Misinformation', description: 'Dangerous health advice or protocol distortions.', severityWeight: 4, isActive: true }
];

let settingsCache: ModerationSettings = {
  autoFlagThreshold: 3,
  autoHideEnabled: true,
  trustWeightingEnabled: true,
  escalationSlaHours: 24
};

const flagsCache: FlagEvent[] = [];

const API_BASE = 'http://localhost:5000/api';
const STORAGE_KEY = 'wegogym_reports_v1';

function loadStoredReports() {
  try {
    if (typeof window === 'undefined') return;
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const arr = JSON.parse(raw) as Report[];
    if (Array.isArray(arr) && arr.length) {
      // hydrate into cache (preserve ordering)
      arr.forEach(r => reportsCache.push(r));
    }
  } catch (e) {
    console.warn('[reportService] failed to load stored reports', e);
  }
}

function saveStoredReports() {
  try {
    if (typeof window === 'undefined') return;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(reportsCache));
  } catch (e) {
    console.warn('[reportService] failed to persist reports', e);
  }
}

// Initialize from storage
loadStoredReports();

// If no reports exist (dev/demo), seed a couple of sample reports for the admin UI
try {
  if (typeof window !== 'undefined' && reportsCache.length === 0) {
    const sample1: Report = {
      id: `REP-EX-1`, reporterId: 'local-dev-user', reporterUsername: 'dev', targetType: 'POST', targetId: 'post-demo-1', reasonCode: 'SPAM', reasonLabelSnapshot: 'Spam / Commercial', reasonText: 'Suspicious commercial link', status: 'PENDING', priority: 'LOW', evidenceSnapshot: { username: 'spammer', content: 'Buy cheap supplements here', title: 'Spam post', timestamp: new Date().toISOString() }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    } as any;
    const sample2: Report = {
      id: `REP-EX-2`, reporterId: 'local-dev-user', reporterUsername: 'dev', targetType: 'COMMENT', targetId: 'comment-demo-1', reasonCode: 'HARASSMENT', reasonLabelSnapshot: 'Harassment', reasonText: 'Offensive language', status: 'PENDING', priority: 'HIGH', evidenceSnapshot: { username: 'abuser', content: 'You are worthless', title: 'Abusive comment', timestamp: new Date().toISOString() }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString()
    } as any;
    reportsCache.unshift(sample2, sample1);
    saveStoredReports();
  }
} catch (e) {
  // ignore
}

export const reportService = {
  getReports: (): Report[] => {
    const now = new Date();
    return reportsCache.map(r => {
      if (r.status === 'PENDING') {
        const hoursOld = (now.getTime() - new Date(r.createdAt).getTime()) / (1000 * 60 * 60);
        if (hoursOld > settingsCache.escalationSlaHours) r.priority = 'URGENT';
      }
      return r;
    });
  },

  getCountForTarget: (targetId: string): number => {
    return reportsCache.filter(r => r.targetId === targetId && r.status !== 'REJECTED').length;
  },

  getReasons: (): ReportReason[] => {
    return reasonsCache.slice();
  },

  saveReason: (reason: ReportReason) => {
    const idx = reasonsCache.findIndex(r => r.code === reason.code);
    if (idx !== -1) reasonsCache[idx] = reason;
    else reasonsCache.push(reason);
  },

  getSettings: (): ModerationSettings => settingsCache,

  updateSettings: (settings: ModerationSettings) => { settingsCache = settings; },

  getFlagEvents: (): FlagEvent[] => flagsCache.slice(),

  submitReport: async (
    reporter: User,
    targetType: ReportTargetType,
    targetId: string,
    reasonCode: string,
    reasonText?: string,
    snapshot?: any
  ): Promise<void> => {
    // Validate reason locally before sending
    const reason = reasonsCache.find(r => r.code === reasonCode);
    if (!reason || !reason.isActive) throw new Error('INVALID_REASON: Selected violation protocol is inactive.');

    const existing = reportsCache.find(r => r.reporterId === reporter.id && r.targetId === targetId && r.status === 'PENDING');
    if (existing) throw new Error('REPORT_EXISTS: Feedback for this node is already in the queue.');

    // Try sending to backend; if backend is unreachable, fall back to local-only storage
    const payload: any = { postId: targetId, reasonCode, details: reasonText || '' };
    const token = localStorage.getItem('wegogym_access_token');
    const headers: Record<string,string> = { 'Content-Type': 'application/json' };
    if (token) headers['Authorization'] = `Bearer ${token}`;

    // Try backend, but do not fail hard — fallback to local append
    let backendOk = false;
    try {
      const res = await fetch(`${API_BASE}/community/reports`, { method: 'POST', headers, body: JSON.stringify(payload) });
      if (res.ok) backendOk = true;
      else {
        const body = await res.json().catch(() => null);
        console.warn('[reportService] backend returned error for report submission', body);
      }
    } catch (e) {
      console.warn('[reportService] backend unreachable, falling back to local reports', e);
    }

    // Optimistic local append for UI responsiveness (always append)
    const newReport: Report = {
      id: `REP-${Math.random().toString(36).substr(2, 9).toUpperCase()}`,
      reporterId: reporter.id,
      reporterUsername: reporter.username,
      targetType,
      targetId,
      reasonCode,
      reasonLabelSnapshot: reason.label,
      reasonText: reasonText?.slice(0, 1000),
      status: 'PENDING',
      priority: reason.severityWeight >= 3 ? 'HIGH' : 'LOW',
      evidenceSnapshot: {
        username: snapshot?.username,
        content: snapshot?.content || 'No text payload provided.',
        title: snapshot?.title,
        timestamp: new Date().toISOString(),
        targetUserInfo: snapshot?.targetUserInfo
      },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    reportsCache.unshift(newReport);
    saveStoredReports();
    broadcaster.emit('REPORT_CHANGE', { type: 'CREATED', id: newReport.id, persisted: backendOk });
    reportService.runAutoFlagEngine(targetId, targetType);
  },

  runAutoFlagEngine: (targetId: string, targetType: ReportTargetType) => {
    const targetReports = reportsCache.filter(r => r.targetId === targetId && r.status === 'PENDING');
    if (targetReports.length >= settingsCache.autoFlagThreshold) {
      reportsCache.forEach((r, i) => {
        if (r.targetId === targetId && r.status === 'PENDING') {
          reportsCache[i] = { ...r, priority: 'HIGH' as ReportPriority, status: 'IN_REVIEW' as ReportStatus };
        }
      });
      saveStoredReports();
      const newEvent: FlagEvent = {
        id: `FLG-${Date.now()}`,
        targetId,
        targetType,
        triggerReason: `Threshold reached: ${targetReports.length} reports.`,
        actionTaken: settingsCache.autoHideEnabled ? 'AUTO_HIDE_INITIATED' : 'ESCALATED_TO_HIGH',
        timestamp: new Date().toISOString()
      };
      flagsCache.unshift(newEvent);
      broadcaster.emit('REPORT_CHANGE', { type: 'AUTO_FLAG', id: targetId });
    }
  },

  updateReportStatus: (reportId: string, status: ReportStatus, adminId: string, action?: string) => {
    const index = reportsCache.findIndex(r => r.id === reportId);
    if (index === -1) return;
    reportsCache[index] = {
      ...reportsCache[index],
      status,
      assignedAdminId: adminId,
      resolutionAction: action,
      resolvedAt: status === 'RESOLVED' || status === 'REJECTED' ? new Date().toISOString() : undefined,
      updatedAt: new Date().toISOString()
    };
    saveStoredReports();
    adminLogService.logAction('REPORT_STATUS_UPDATE', reportId, `Status: ${status} | Resolution: ${action || 'None'}`);
    broadcaster.emit('REPORT_CHANGE', { type: 'RESOLVED', id: reportId });
  },

  exportReports: (filters: { status: string, type: string }): string => {
    const reports = reportService.getReports().filter(r => {
      const sMatch = filters.status === 'ALL' || r.status === filters.status;
      const tMatch = filters.type === 'ALL' || r.targetType === filters.type;
      return sMatch && tMatch;
    });

    const headers = [
      'report_id', 'created_at', 'status', 'priority', 'target_type', 'target_id',
      'reason_label', 'reason_text', 'reporter_username', 'assigned_admin_id',
      'resolved_at', 'resolution_action'
    ];

    const rows = reports.map(r => [
      r.id,
      r.createdAt,
      r.status,
      r.priority,
      r.targetType,
      r.targetId,
      `"${r.reasonLabelSnapshot}"`,
      `"${(r.reasonText || '').replace(/"/g, '""')}"`,
      `"${r.reporterUsername}"`,
      r.assignedAdminId || '',
      r.resolvedAt || '',
      `"${(r.resolutionAction || '').replace(/"/g, '""')}"`
    ]);

    return [headers.join(','), ...rows.map(r => r.join(','))].join('\n');
  }
};
