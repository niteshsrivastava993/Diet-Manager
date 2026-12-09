import { IFoodRepository } from '../../types';
import { Food } from '../../../types';
import { foodDatabaseSuggestions } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const FOOD_KEY = 'master_food_database';

export class LocalFoodRepository implements IFoodRepository {
  async getAllFoods(): Promise<Food[]> {
    return storageAdapter.getItem<Food[]>(FOOD_KEY, foodDatabaseSuggestions);
  }

  async searchFoods(query: string): Promise<Food[]> {
    const foods = await this.getAllFoods();
    const q = query.toLowerCase().trim();
    if (!q) return foods;
    return foods.filter(f => 
      f.name.toLowerCase().includes(q) || 
      f.category.toLowerCase().includes(q)
    );
  }

  async addCustomFood(foodData: Omit<Food, 'id'>): Promise<Food> {
    const foods = await this.getAllFoods();
    const newFood: Food = {
      ...foodData,
      id: 'f_custom_' + Date.now(),
      isCustom: true,
    };
    const updated = [newFood, ...foods];
    storageAdapter.setItem(FOOD_KEY, updated);
    return newFood;
  }
}
