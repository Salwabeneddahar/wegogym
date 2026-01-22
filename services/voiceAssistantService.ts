

import { communityService } from './communityService';
import { todoService } from './todoService';
import { apiService } from './apiService';
import { User } from '../types';

export const voiceAssistantService = {
  dispatchAction: async (intent: any, user: User, onUpdateUser: (u: User) => void, onNavigate?: (v: any) => void) => {
    const { action, value, message } = intent;

    switch (action) {
      case 'SHARE_COMMUNITY_POST':
        await communityService.addPost(user, value || "Sharing my progress with the collective.", 'lifestyle', true);
        return { message: "Transmitted to the community feed." };

      case 'SHARE_DAILY_WIN':
        await communityService.generateDailyWinPost(user, value);
        return { message: "Daily win recorded and shared." };

      case 'READ_COMMUNITY_FEED':
        // getPublicFeed is async
        try {
          const posts = await communityService.getPublicFeed();
          if (!posts || posts.length === 0) return { message: "The feed is currently silent. Be the first to transmit." };
          const summary = posts.slice(0, 2).map(p => p.content).join(". Also, ");
          return { message: `Current transmissions: ${summary}` };
        } catch (e) {
          return { message: "Unable to read community feed at this time." };
        }

      case 'READ_DAILY_MOTIVATION':
        const motivation = communityService.getDailyMotivation();
        return { message: `Today's protocol inspiration: ${motivation}` };

      case 'ADD_TASK':
      case 'ADD_HABIT': {
        const title = (value && value.title) || value || 'New habit';
        try {
          // Persist habit
          const habitPayload = { title, description: '', priority: 'medium', userId: user.id } as any;
          const saved = await apiService.createHabit(habitPayload);
          // Add to lifestyle tasks with ID reuse when possible
          const task = await todoService.addTask(user.id, {
            id: saved?.id,
            text: title,
            priority: 'medium',
            reminderEnabled: true
          } as any);
          const mergedTasks = [...(user.lifestyleTasks || [])].filter(Boolean);
          if (!mergedTasks.find(t => t.id === task.id)) mergedTasks.push(task);
          onUpdateUser({ ...user, lifestyleTasks: mergedTasks });
          if (onNavigate) onNavigate('LIFESTYLE_TODO');
          return { message: `Added to your daily habits: ${title}. Redirecting you to Habits.` };
        } catch (e) {
          return { message: 'I could not add that habit right now.' };
        }
      }

      case 'LOG_WATER':
        try {
          const amount = (value && value.ml) || 250;
          await apiService.addHydration({ ml: amount, timestamp: new Date().toISOString() });
          return { message: `Logged ${amount}ml of water.` };
        } catch (e) {
          return { message: 'Could not log water right now.' };
        }

      default:
        return null;
    }
  }
};