import { IMealService, IMealRepository } from './types';
import { MealItem } from '../types';
import { apiMealService } from './apiMealService';
import { authService } from './authService';

export class MealService implements IMealService {
  constructor(private readonly repository: IMealRepository) {}

  async getMeals(date?: string): Promise<MealItem[]> {
    if (authService.getToken()) {
      try {
        const apiMeals = await apiMealService.getMeals(date);
        return apiMeals;
      } catch (err) {
        console.warn('apiMealService.getMeals failed, falling back to repository:', err);
      }
    }
    return this.repository.getMeals();
  }

  async addMeal(meal: Omit<MealItem, 'id'>, customPayload?: any): Promise<MealItem> {
    if (authService.getToken()) {
      try {
        const quantityMatch = meal.portion?.match(/\d+/);
        const quantityNum = customPayload?.quantity || (quantityMatch ? parseInt(quantityMatch[0], 10) : 100);

        const created = await apiMealService.addMeal({
          foodId: customPayload?.foodId || meal.foodId,
          mealType: customPayload?.mealType || meal.category || 'Lunch',
          quantity: quantityNum,
          customName: meal.name,
          customCalories: meal.calories,
          customProtein: meal.protein,
          customCarbs: meal.carbs,
          customFat: meal.fat,
          icon: meal.icon,
          time: meal.time,
          date: customPayload?.date,
        });
        return created;
      } catch (err) {
        console.warn('apiMealService.addMeal failed, falling back to repository:', err);
      }
    }
    return this.repository.createMeal(meal);
  }

  async editMeal(id: string, updates: any): Promise<MealItem> {
    if (authService.getToken()) {
      try {
        const updated = await apiMealService.editMeal(id, updates);
        return updated;
      } catch (err) {
        console.warn('apiMealService.editMeal failed:', err);
        throw err;
      }
    }

    if (this.repository.updateMeal) {
      const updated = await this.repository.updateMeal(id, updates);
      if (updated) return updated;
    }
    throw new Error('Meal update not supported in offline storage');
  }

  async deleteMeal(id: string): Promise<boolean> {
    if (authService.getToken()) {
      try {
        const success = await apiMealService.deleteMeal(id);
        if (success) return true;
      } catch (err) {
        console.warn('apiMealService.deleteMeal failed, falling back:', err);
      }
    }
    return this.repository.deleteMeal(id);
  }

  calculateMacroTotals(meals: MealItem[]): {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
  } {
    return meals.reduce(
      (totals, m) => ({
        calories: totals.calories + (m.calories || 0),
        protein: Math.round((totals.protein + (m.protein || 0)) * 10) / 10,
        carbs: Math.round((totals.carbs + (m.carbs || 0)) * 10) / 10,
        fat: Math.round((totals.fat + (m.fat || 0)) * 10) / 10,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
  }
}

