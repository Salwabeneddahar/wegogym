
import { User, NutritionTargets, MealLog } from '../types';

export const nutritionService = {
  getDailyTotals: (meals: MealLog[]): { calories: number; protein: number; carbs: number; fat: number } => {
    const today = new Date().toISOString().split('T')[0];
    const todaysMeals = meals.filter(m => m.date === today);
    
    return todaysMeals.reduce(
      (acc, meal) => ({
        calories: acc.calories + (meal.calories || 0),
        protein: acc.protein + (meal.protein || 0),
        carbs: acc.carbs + (meal.carbs || 0),
        fat: acc.fat + (meal.fat || 0),
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  },

  getDefaultTargets: (goal: string): NutritionTargets => {
    switch (goal) {
      case 'Bulking':
        return { calories: 3000, protein: 180, carbs: 350, fat: 80 };
      case 'Cutting':
        return { calories: 2000, protein: 160, carbs: 150, fat: 50 };
      default:
        return { calories: 2500, protein: 150, carbs: 250, fat: 70 };
    }
  }
};
