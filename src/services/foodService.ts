import { IFoodService, IFoodRepository } from './types';
import { Food } from '../types';
import { apiFoodService } from './apiFoodService';

export class FoodService implements IFoodService {
  constructor(private readonly repository: IFoodRepository) {}

  async getFoodSuggestions(): Promise<Food[]> {
    try {
      const apiFoods = await apiFoodService.searchFoods();
      if (apiFoods.length > 0) return apiFoods;
    } catch {
      // fallback
    }
    return this.repository.getAllFoods();
  }

  async searchFoods(query: string): Promise<Food[]> {
    try {
      const apiFoods = await apiFoodService.searchFoods(query);
      if (apiFoods.length > 0) return apiFoods;
    } catch {
      // fallback
    }
    return this.repository.searchFoods(query);
  }

  async addCustomFood(food: Omit<Food, 'id'>): Promise<Food> {
    return this.repository.addCustomFood(food);
  }
}

