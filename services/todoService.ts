
import { LifestyleTask, User } from '../types';
import { apiService } from './apiService';
import { alertService } from './alertService';

export const todoService = {
  /**
   * Fetches tasks from persistent storage.
   */
  getTasks: async (userId: string): Promise<LifestyleTask[]> => {
    return await apiService.getLifestyleTasks(userId);
  },

  /**
   * Generates a high-entropy unique ID and adds a task.
   */
  addTask: async (userId: string, taskData: Partial<LifestyleTask>): Promise<LifestyleTask> => {
    const newTask: LifestyleTask = {
      id: `task_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      text: taskData.text || 'Untitled Mission',
      time: taskData.time || '08:00',
      category: taskData.category || 'routine',
      priority: taskData.priority || 'medium',
      completed: false,
      reminderEnabled: taskData.reminderEnabled ?? true,
      pointsAwarded: 0,
      notified: false
    };

    const currentTasks = await apiService.getLifestyleTasks(userId);
    const updatedTasks = [...currentTasks, newTask].sort((a, b) => a.time.localeCompare(b.time));
    await apiService.updateLifestyleTasks(userId, updatedTasks);
    
    if (newTask.reminderEnabled) {
      alertService.scheduleAlert(newTask);
    }
    
    return newTask;
  },

  /**
   * Deletes a task by ID. Uses strict filtering to prevent bulk deletion.
   */
  deleteTask: async (userId: string, taskId: string): Promise<LifestyleTask[]> => {
    const currentTasks = await apiService.getLifestyleTasks(userId);
    const updatedTasks = currentTasks.filter(t => t.id !== taskId);
    await apiService.updateLifestyleTasks(userId, updatedTasks);
    alertService.cancelAlert(taskId);
    return updatedTasks;
  },

  /**
   * Toggles the alert status for a specific task.
   */
  toggleAlert: async (userId: string, taskId: string): Promise<LifestyleTask[]> => {
    const currentTasks = await apiService.getLifestyleTasks(userId);
    const updatedTasks = currentTasks.map(t => {
      if (t.id === taskId) {
        const newState = !t.reminderEnabled;
        if (newState) alertService.scheduleAlert(t);
        else alertService.cancelAlert(t.id);
        return { ...t, reminderEnabled: newState };
      }
      return t;
    });
    await apiService.updateLifestyleTasks(userId, updatedTasks);
    return updatedTasks;
  },

  /**
   * Bulk updates reminder status for all tasks.
   */
  toggleAllAlerts: async (userId: string, enabled: boolean): Promise<LifestyleTask[]> => {
    const currentTasks = await apiService.getLifestyleTasks(userId);
    const updatedTasks = currentTasks.map(t => ({ ...t, reminderEnabled: enabled }));
    await apiService.updateLifestyleTasks(userId, updatedTasks);
    
    if (enabled) {
      updatedTasks.forEach(t => alertService.scheduleAlert(t));
    } else {
      updatedTasks.forEach(t => alertService.cancelAlert(t.id));
    }
    
    return updatedTasks;
  },

  /**
   * Updates a single task property immutably.
   */
  updateTask: async (userId: string, taskId: string, updates: Partial<LifestyleTask>): Promise<LifestyleTask[]> => {
    const currentTasks = await apiService.getLifestyleTasks(userId);
    const updatedTasks = currentTasks.map(t => t.id === taskId ? { ...t, ...updates } : t);
    await apiService.updateLifestyleTasks(userId, updatedTasks);
    return updatedTasks;
  }
};
