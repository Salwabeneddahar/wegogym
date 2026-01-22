
import { Goal, NutritionTargets } from '../types';

export const validationService = {
  // 1. USER IDENTITY
  validateEmail: (email: string): string | null => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) return "Enter a valid email (e.g. user@domain.com)";
    return null;
  },

  validatePassword: (password: string): string | null => {
    if (password.length < 8) return "Password must be at least 8 characters";
    if (!/[A-Z]/.test(password)) return "Password must contain at least one uppercase letter";
    if (!/[a-z]/.test(password)) return "Password must contain at least one lowercase letter";
    if (!/\d/.test(password)) return "Password must contain at least one number";
    if (/^\d+$/.test(password)) return "Password cannot be all numbers";
    if (/^[a-zA-Z]+$/.test(password)) return "Password cannot be only letters";
    return null;
  },

  validateUsername: (username: string): string | null => {
    if (!username || username.trim().length === 0) return "Username cannot be empty";
    if (username.length < 3 || username.length > 20) return "Username must be between 3 and 20 characters";
    if (!/^[a-zA-Z0-9_]+$/.test(username)) return "Username can only contain letters, numbers, and underscores";
    return null;
  },

  // 2. PERSONAL METRICS
  validateAge: (age: number): string | null => {
    if (!Number.isInteger(age)) return "Age must be a whole number";
    if (age < 5 || age > 99) return "Age must be between 5 and 99";
    return null;
  },

  validateHeight: (height: number): string | null => {
    if (height < 80 || height > 260) return "Height must be between 80cm and 260cm";
    return null;
  },

  validateWeight: (weight: number): string | null => {
    if (weight < 20 || weight > 400) return "Weight must be between 20kg and 400kg";
    return null;
  },

  // 3. NUTRITION
  validateNutritionTargets: (targets: NutritionTargets): string | null => {
    if (targets.calories < 800 || targets.calories > 10000) return "Daily calorie target must be between 800 and 10,000 kcal";
    if (targets.protein < 0 || targets.protein > 500) return "Protein must be between 0g and 500g";
    if (targets.carbs < 0 || targets.carbs > 1000) return "Carbohydrates must be between 0g and 1000g";
    if (targets.fat < 0 || targets.fat > 300) return "Fat must be between 0g and 300g";

    const macroCalories = (targets.protein * 4) + (targets.carbs * 4) + (targets.fat * 9);
    if (macroCalories > targets.calories * 1.1) {
      return "Macro calories exceed total calorie target by more than 10%";
    }
    return null;
  },

  validateMeal: (name: string, calories: number, protein: number, carbs: number, fat: number): string | null => {
    if (name.length < 2 || name.length > 100) return "Meal name must be between 2 and 100 characters";
    if (calories < 0 || calories > 5000) return "Meal calories must be between 0 and 5000";
    if (protein < 0 || protein > 500) return "Protein must be between 0g and 500g";
    if (carbs < 0 || carbs > 1000) return "Carbs must be between 0g and 1000g";
    if (fat < 0 || fat > 300) return "Fat must be between 0g and 300g";
    return null;
  },

  // 4. HYDRATION
  validateWaterIntake: (amount: number, current: number, goal: number = 3000): string | null => {
    const nextVal = current + amount;
    if (nextVal < 0) return "Hydration cannot be negative";
    if (nextVal > goal * 2) return `Intake cannot exceed double the daily goal (${goal * 2}ml)`;
    return null;
  }
};
