
import { User, LifestyleTask } from '../types';
import { notificationService } from './notificationService';
import { apiService } from './apiService';

let checkInterval: number | null = null;
let currentTasks: LifestyleTask[] = [];
let currentUser: User | null = null;
let updateCallback: ((u: User) => void) | null = null;
let notifyCallback: ((t: LifestyleTask) => void) | null = null;

export const timeWatcherService = {
  /**
   * Syncs the watcher with the latest user state without restarting the interval.
   */
  sync: (user: User, onUpdateUser: (u: User) => void, onInAppNotify: (t: LifestyleTask) => void) => {
    currentUser = user;
    currentTasks = user.lifestyleTasks || [];
    updateCallback = onUpdateUser;
    notifyCallback = onInAppNotify;

    if (!checkInterval) {
      timeWatcherService.start();
    }
  },

  start: () => {
    if (checkInterval) clearInterval(checkInterval);

    console.log("[System] Initializing Neural TimeWatcher Engine...");

    checkInterval = window.setInterval(async () => {
      if (!currentUser || !currentTasks.length) return;

      const now = new Date();
      const currentHHmm = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
      
      let hasChanges = false;
      const updatedTasks = currentTasks.map(task => {
        // Condition: Time match AND reminder on AND not already notified AND not completed
        if (
          task.reminderEnabled && 
          !task.notified && 
          !task.completed && 
          task.time === currentHHmm
        ) {
          console.log(`[Neural Link] Time reached: ${currentHHmm} for task: ${task.text}`);
          // CHANGED: Passing currentUser to the notification trigger
          notificationService.triggerNotification(task, currentUser, notifyCallback || undefined);
          hasChanges = true;
          return { ...task, notified: true };
        }
        return task;
      });

      if (hasChanges && updateCallback && currentUser) {
        currentTasks = updatedTasks;
        const finalUser = { ...currentUser, lifestyleTasks: updatedTasks };
        
        try {
          // Persist the notified state immediately to local storage via API
          await apiService.updateLifestyleTasks(currentUser.id, updatedTasks);
          updateCallback(finalUser);
        } catch (err) {
          console.error("[Watcher] Persist failed", err);
        }
      }
    }, 15000); // Check every 15 seconds
  },

  stop: () => {
    if (checkInterval) {
      clearInterval(checkInterval);
      checkInterval = null;
    }
    currentUser = null;
    currentTasks = [];
  }
};
