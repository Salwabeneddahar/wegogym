
import { User, NutritionTargets, MealLog } from '../types';
import { nutritionService } from './nutritionService';

export interface NutritionAdvice {
  analysis: string;
  suggestions: string[];
  foodsToIncrease: string[];
  foodsToDecrease: string[];
}

// Generate advice based on macro totals vs targets (works client-side or server-side)
const generateMacroAdvice = (totals: any, targets: NutritionTargets, userGoal: string): NutritionAdvice => {
  const calsRatio = totals.calories / targets.calories;
  const proteinRatio = totals.protein / targets.protein;
  const carbsRatio = totals.carbs / targets.carbs;
  const fatRatio = totals.fat / targets.fat;

  let analysis = '';
  const suggestions: string[] = [];
  const foodsToIncrease: string[] = [];
  const foodsToDecrease: string[] = [];

  // Calorie analysis
  if (calsRatio < 0.8) {
    analysis += 'You are under your calorie target. ';
    suggestions.push('Add more nutrient-dense foods to reach your daily calorie goal.');
    if (userGoal === 'Bulking') foodsToIncrease.push('Calorie-dense foods like nuts, oils, avocados');
  } else if (calsRatio > 1.2) {
    analysis += 'You are over your calorie target. ';
    suggestions.push('Consider lighter meals or portions for the rest of the day.');
    foodsToDecrease.push('High-calorie snacks and fried foods');
  } else {
    analysis += 'You are on track with your calorie intake. ';
    suggestions.push('Maintain your current eating pace.');
  }

  // Protein analysis
  if (proteinRatio < 0.85) {
    analysis += 'Protein intake is below target. ';
    suggestions.push('Increase protein-rich foods to support muscle recovery.');
    foodsToIncrease.push('Chicken, fish, eggs, Greek yogurt, lean beef, lentils');
  } else if (proteinRatio > 1.15) {
    analysis += 'Protein intake exceeds target. ';
    foodsToDecrease.push('Excessive protein supplements');
  }

  // Carbs analysis
  if (carbsRatio < 0.8) {
    analysis += 'Carbs are below target. ';
    suggestions.push('Add more whole grain carbs for sustained energy.');
    foodsToIncrease.push('Oats, brown rice, sweet potatoes, whole wheat bread');
  } else if (carbsRatio > 1.2) {
    analysis += 'Carbs exceed target. ';
    suggestions.push('Focus on complex carbs only.');
    foodsToDecrease.push('Simple sugars, refined grains');
  }

  // Fat analysis
  if (fatRatio < 0.85) {
    analysis += 'Fat intake is low. ';
    suggestions.push('Include healthy fats for hormone production.');
    foodsToIncrease.push('Olive oil, nuts, fatty fish, seeds');
  } else if (fatRatio > 1.15) {
    analysis += 'Fat intake is high. ';
    foodsToDecrease.push('Saturated and trans fats');
  }

  if (!suggestions.length) suggestions.push('Continue your balanced nutrition plan.');
  if (!foodsToIncrease.length) foodsToIncrease.push('Whole grains', 'Lean proteins', 'Vegetables');
  if (!foodsToDecrease.length) foodsToDecrease.push('Processed foods', 'Sugary drinks');

  return { analysis: analysis || 'Your nutrition is balanced.', suggestions, foodsToIncrease, foodsToDecrease };
};

export const nutritionAIService = {
  analyzeDailyMacros: async (user: User): Promise<NutritionAdvice> => {
    try {
      if (!user) {
        console.warn('[nutritionAIService] No user provided');
        return {
          analysis: 'Please log meals to get nutrition advice.',
          suggestions: ['Start by logging your meals'],
          foodsToIncrease: ['Whole grains', 'Lean proteins', 'Vegetables'],
          foodsToDecrease: ['Processed foods', 'Sugary drinks']
        };
      }
      const totals = nutritionService.getDailyTotals(user.meals || []);
      const targets = user.nutritionTargets || nutritionService.getDefaultTargets(user.goal || 'Maintenance');
      const advice = generateMacroAdvice(totals, targets, user.goal || 'Maintenance');
      console.log('[nutritionAIService] Generated advice:', advice);
      return advice;
    } catch (error) {
      console.error('[nutritionAIService] analyzeDailyMacros failed', error);
      return {
        analysis: 'Your nutrition is balanced.',
        suggestions: ['Stay consistent with your meals', 'Monitor your hydration'],
        foodsToIncrease: ['Vegetables', 'Lean proteins'],
        foodsToDecrease: ['Processed foods']
      };
    }
  },

  analyzeMealWithUSDA: async (foodName: string): Promise<Partial<MealLog>> => {
    try {
      // Query USDA FoodData Central API (free, no key needed for search)
      const searchUrl = `https://fdc.nal.usda.gov/api/foods/search?query=${encodeURIComponent(foodName)}&pageSize=1`;
      const searchRes = await fetch(searchUrl);
      if (!searchRes.ok) throw new Error(`USDA search failed: ${searchRes.status}`);
      
      const searchData = await searchRes.json();
      if (!searchData.foods || searchData.foods.length === 0) {
        console.warn(`[nutritionAIService] No USDA match for "${foodName}"`);
        return { name: foodName, calories: 0, protein: 0, carbs: 0, fat: 0 };
      }

      const food = searchData.foods[0];
      const fdcId = food.fdcId;

      // Fetch detailed nutrients (100g serving default)
      const detailUrl = `https://fdc.nal.usda.gov/api/foods/${fdcId}`;
      const detailRes = await fetch(detailUrl);
      if (!detailRes.ok) throw new Error(`USDA detail fetch failed: ${detailRes.status}`);

      const detailData = await detailRes.json();
      const nutrients = detailData.foodNutrients || [];

      // Extract macro nutrients (per 100g)
      let calories = 0, protein = 0, carbs = 0, fat = 0;
      nutrients.forEach((n: any) => {
        const nutrient = n.nutrient || {};
        const value = n.value || 0;
        if (nutrient.id === 1008) calories = value; // ENERC_KCAL
        if (nutrient.id === 1003) protein = value;  // PROCNT
        if (nutrient.id === 1005) carbs = value;    // CHOCDF
        if (nutrient.id === 1004) fat = value;      // LIPID
      });

      // Estimate health score
      const healthScore = Math.min(100, Math.max(0, 
        (protein > 5 ? 20 : 0) + 
        (carbs > 30 ? 20 : 10) + 
        (fat > 0 && fat < 20 ? 30 : 10) + 
        (calories > 0 && calories < 400 ? 30 : 10)
      ));

      return {
        name: food.description || foodName,
        calories: Math.round(calories),
        protein: Math.round(protein * 10) / 10,
        carbs: Math.round(carbs * 10) / 10,
        fat: Math.round(fat * 10) / 10,
        healthScore
      };
    } catch (error) {
      console.error('[nutritionAIService] USDA analysis failed', error);
      // Return zero-nutrition fallback so the UI doesn't crash
      return { name: foodName, calories: 0, protein: 0, carbs: 0, fat: 0, healthScore: 0 };
    }
  }
};
