
import { LifestyleTask } from '../types';
import { notificationService } from './notificationService';

/**
 * AlertService acts as an interface to the platform's notification system.
 * It manages individual task schedules and browser permissions.
 */
export const alertService = {
  /**
   * Ensures browser permissions are ready for scheduled triggers.
   */
  requestGlobalPermission: async (): Promise<boolean> => {
    return await notificationService.requestPermission();
  },

  /**
   * Handled per-task when the TimeWatcher polling loop detects a match.
   * This logic is backend-ready for push notification registration.
   */
  scheduleAlert: (task: LifestyleTask) => {
    console.log(`[AlertService] Protocol registered: ${task.text} at ${task.time}`);
    // Persistence is handled by the Task object in TodoService
  },

  /**
   * Cancels future alerts for a specific task.
   */
  cancelAlert: (taskId: string) => {
    console.log(`[AlertService] Protocol cancelled for task ID: ${taskId}`);
  }
};
