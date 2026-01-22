import { UserNotification } from '../types';
import { notificationStorageService } from './notificationStorageService';

export const userNotificationService = {
  getUserNotifications: (userId: string): UserNotification[] => {
    return notificationStorageService.fetchInbox(userId);
  },

  markAsRead: (userId: string, notificationId: string): UserNotification[] => {
    const inbox = notificationStorageService.fetchInbox(userId);
    const updated = inbox.map(n => 
      n.id === notificationId ? { ...n, isRead: true } : n
    );
    notificationStorageService.saveInbox(userId, updated);
    return updated;
  },

  markAllAsRead: (userId: string): UserNotification[] => {
    const inbox = notificationStorageService.fetchInbox(userId);
    const updated = inbox.map(n => ({ ...n, isRead: true }));
    notificationStorageService.saveInbox(userId, updated);
    return updated;
  }
};