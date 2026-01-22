import { Notification, UserNotification, NotificationLog } from '../types';
import { broadcaster } from './broadcasterService';

// In-memory notification storage (persistence should be handled server-side).
const templatesCache: Notification[] = [];
const inboxCache: Record<string, UserNotification[]> = {};
const logsCache: NotificationLog[] = [];

export const notificationStorageService = {
  fetchTemplates: (): Notification[] => {
    return templatesCache.slice();
  },

  saveTemplates: (templates: Notification[]) => {
    templatesCache.splice(0, templatesCache.length, ...templates);
    broadcaster.emit('NOTIF_TEMPLATES_UPDATED', templatesCache.length);
  },

  fetchInbox: (userId: string): UserNotification[] => {
    return (inboxCache[userId] || []).slice();
  },

  saveInbox: (userId: string, notifications: UserNotification[]) => {
    inboxCache[userId] = notifications.slice();
    broadcaster.emit('USER_INBOX_UPDATED', { userId, count: inboxCache[userId].length });
  },

  fetchLogs: (): NotificationLog[] => {
    return logsCache.slice();
  },

  saveLog: (log: NotificationLog) => {
    logsCache.unshift(log);
    if (logsCache.length > 500) logsCache.length = 500;
    broadcaster.emit('NOTIF_LOG_CREATED', log.id);
  },

  migrateToBackend: () => {
    console.info('[NotifMigration] Local in-memory migration stub — persistence disabled until backend is available.');
  }
};