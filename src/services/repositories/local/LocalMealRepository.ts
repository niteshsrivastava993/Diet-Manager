import { IMealRepository } from '../../types';
import { MealItem } from '../../../types';
import { initialMeals } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const STORAGE_KEY = 'user_meals';

export class LocalMealRepository implements IMealRepository {
  async getMeals(): Promise<MealItem[]> {
    return storageAdapter.getItem<MealItem[]>(STORAGE_KEY, initialMeals);
  }

  async getMealById(id: string): Promise<MealItem | null> {
    const meals = await this.getMeals();
    return meals.find(m => m.id === id) || null;
  }

  async createMeal(mealData: Omit<MealItem, 'id'>): Promise<MealItem> {
    const meals = await this.getMeals();
    const newMeal: MealItem = {
      ...mealData,
      id: 'm_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    };
    const updatedMeals = [newMeal, ...meals];
    storageAdapter.setItem(STORAGE_KEY, updatedMeals);
    return newMeal;
  }

  async deleteMeal(id: string): Promise<boolean> {
    const meals = await this.getMeals();
    const filtered = meals.filter(m => m.id !== id);
    if (filtered.length !== meals.length) {
      storageAdapter.setItem(STORAGE_KEY, filtered);
      return true;
    }
    return false;
  }

  async getMealsByCategory(category: string): Promise<MealItem[]> {
    const meals = await this.getMeals();
    return meals.filter(m => m.category === category);
  }
}
