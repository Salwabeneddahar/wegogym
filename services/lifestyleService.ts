import { LifestyleTask, Priority, User } from '../types';

export const lifestyleService = {
  calculatePoints: (task: LifestyleTask): number => {
    const basePoints = 10;
    const multipliers: Record<Priority, number> = { low: 1, medium: 1.5, high: 2.5 };
    return Math.floor(basePoints * multipliers[task.priority]);
  },

  toggleTask: (tasks: LifestyleTask[], taskId: string): { updatedTasks: LifestyleTask[], pointDelta: number } => {
    let pointDelta = 0;
    const updatedTasks = tasks.map(t => {
      if (t.id === taskId) {
        const completed = !t.completed;
        const pts = completed ? lifestyleService.calculatePoints(t) : 0;
        pointDelta = (completed ? 1 : -1) * (completed ? pts : t.pointsAwarded);
        return { ...t, completed, pointsAwarded: pts };
      }
      return t;
    });
    return { updatedTasks, pointDelta };
  },

  checkDailyCompletion: (tasks: LifestyleTask[]): boolean => {
    if (tasks.length === 0) return false;
    return tasks.every(t => t.completed);
  },

  getMotivationalQuote: (): string => {
    const quotes = [
      "Your lifestyle is the foundation of your legacy.",
      "Consistency beats intensity every single day.",
      "Small habits lead to massive neural optimization.",
      "The best version of you is one habit away.",
      "Excellence is not an act, but a routine."
    ];
    return quotes[Math.floor(Math.random() * quotes.length)];
  },

  createHabit: (tasks: LifestyleTask[], newTask: LifestyleTask): LifestyleTask[] => {
    return [...tasks, newTask];
  },
};
