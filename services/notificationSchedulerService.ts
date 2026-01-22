import { notificationStorageService } from './notificationStorageService';
import { notificationService } from './notificationService';

let schedulerInterval: number | null = null;

export const notificationSchedulerService = {
  /**
   * Initializes the checking loop for pending scheduled notifications.
   */
  startScheduler: () => {
    if (schedulerInterval) return;

    schedulerInterval = window.setInterval(async () => {
      await notificationSchedulerService.checkPendingNotifications();
    }, 60000); // Check every minute
    
    console.info("[SchedulerService] Notification daemon initialized.");
  },

  stopScheduler: () => {
    if (schedulerInterval) {
      clearInterval(schedulerInterval);
      schedulerInterval = null;
    }
  },

  checkPendingNotifications: async () => {
    const now = new Date();
    const allNotifs = notificationStorageService.fetchTemplates();
    
    const pending = allNotifs.filter(n => 
      n.status === 'scheduled' && 
      n.scheduledAt && 
      new Date(n.scheduledAt) <= now
    );

    for (const notif of pending) {
      console.log(`[Scheduler] Dispatching scheduled notif: ${notif.id}`);
      await notificationService.deliver(notif);
      
      // Update template status
      notif.status = 'sent';
      notif.sentAt = new Date().toISOString();
    }

    if (pending.length > 0) {
      notificationStorageService.saveTemplates(allNotifs);
    }
  }
};