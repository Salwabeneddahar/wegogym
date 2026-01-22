import { Notification, NotificationChannel, NotificationTarget, NotificationLog, UserNotification, User, LifestyleTask } from '../types';
import { notificationStorageService } from './notificationStorageService';
import { adminUserService } from './adminUserService';
import { auditLogService } from './auditLogService';

export const notificationService = {
  /**
   * Admin-facing: Orchestrates the creation and immediate/delayed dispatch of a system-wide notification.
   */
  dispatch: async (
    title: string, 
    message: string, 
    channel: NotificationChannel, 
    target: NotificationTarget,
    scheduledAt?: string,
    targetUserId?: string
  ): Promise<Notification> => {
    const newNotif: Notification = {
      id: `NTF-${Date.now()}`,
      title,
      message,
      channel,
      target,
      targetUserId,
      priority: 'medium',
      status: scheduledAt ? 'scheduled' : 'sent',
      scheduledAt,
      createdAt: new Date().toISOString(),
      sentAt: scheduledAt ? undefined : new Date().toISOString()
    };

    const templates = notificationStorageService.fetchTemplates();
    notificationStorageService.saveTemplates([newNotif, ...templates]);

    if (!scheduledAt) {
      await notificationService.deliver(newNotif);
    }

    auditLogService.logAction('NOTIFICATION_CREATED', newNotif.id, `Target: ${target}`);
    return newNotif;
  },

  /**
   * Internal: Executes the physical fan-out to targeted user inboxes.
   */
  deliver: async (notification: Notification) => {
    const users = await adminUserService.getAllUsers();
    let recipients: User[] = [];

    if (notification.target === 'all') {
      recipients = users;
    } else if (notification.target === 'specific' && notification.targetUserId) {
      recipients = users.filter(u => u.id === notification.targetUserId);
    } else if (notification.target === 'premium') {
      recipients = users.filter(u => u.subscriptionPlan !== 'Free');
    }

    recipients.forEach(user => {
      const inbox = notificationStorageService.fetchInbox(user.id);
      const userNotif: UserNotification = {
        id: `UNTF-${Date.now()}-${user.id.slice(-4)}`,
        userId: user.id,
        notificationId: notification.id,
        title: notification.title,
        message: notification.message,
        isRead: false,
        receivedAt: new Date().toISOString(),
        channel: notification.channel
      };
      notificationStorageService.saveInbox(user.id, [userNotif, ...inbox]);
    });

    const log: NotificationLog = {
      id: `LOG-${Date.now()}`,
      notificationId: notification.id,
      status: 'sent',
      sentAt: new Date().toISOString(),
      recipientsCount: recipients.length
    };
    notificationStorageService.saveLog(log);
  },

  /**
   * System-facing: Handles individual task alerts triggered by the TimeWatcher.
   */
  triggerNotification: (task: LifestyleTask, user: User, callback?: (t: LifestyleTask) => void) => {
    // 1. Trigger In-App visual callback
    if (callback) callback(task);

    // 2. Play audible alert
    const audioSrc = notificationService.getAudioSource(user);
    const audio = new Audio(audioSrc);
    audio.play().catch(e => console.warn("[System] Audio playback blocked by browser policy.", e));

    // 3. Create persistent inbox entry for the user
    const inbox = notificationStorageService.fetchInbox(user.id);
    const userNotif: UserNotification = {
      id: `UNTF-TASK-${Date.now()}`,
      userId: user.id,
      notificationId: 'SYSTEM_TASK_ALERT',
      title: 'Protocol Reminder',
      message: `Time to execute: ${task.text}`,
      isRead: false,
      receivedAt: new Date().toISOString(),
      channel: 'in-app'
    };
    notificationStorageService.saveInbox(user.id, [userNotif, ...inbox]);
  },

  getAudioSource: (user: User): string => {
    if (user.alarmSoundId === 'custom' && user.customAlarmData) return user.customAlarmData;
    switch (user.alarmSoundId) {
      case 'zen': return 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';
      case 'cyber': return 'https://assets.mixkit.co/active_storage/sfx/2568/2568-preview.mp3';
      case 'nature': return 'https://assets.mixkit.co/active_storage/sfx/2437/2437-preview.mp3';
      default: return 'https://assets.mixkit.co/active_storage/sfx/2571/2571-preview.mp3';
    }
  },

  getHistory: (): Notification[] => {
    return notificationStorageService.fetchTemplates();
  },

  getLogs: (): NotificationLog[] => {
    return notificationStorageService.fetchLogs();
  },

  requestPermission: async (): Promise<boolean> => {
    if (!('Notification' in window)) return false;
    const permission = await window.Notification.requestPermission();
    return permission === 'granted';
  }
};