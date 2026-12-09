import { authService } from './authService';
import { buildApiUrl } from './apiClient';
import { MealItem, CategoryType } from '../types';

export interface CreateMealDto {
  foodId?: string;
  mealType: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner' | string;
  quantity: number; // in grams
  customName?: string;
  customCalories?: number;
  customProtein?: number;
  customCarbs?: number;
  customFat?: number;
  icon?: string;
  date?: string;
  time?: string;
}

export interface UpdateMealDto {
  mealType?: 'Breakfast' | 'Lunch' | 'Snack' | 'Dinner' | string;
  quantity?: number;
  foodId?: string;
  date?: string;
  time?: string;
}

export interface DailySummaryResponse {
  success: boolean;
  date: string;
  consumedCalories: number;
  calorieTarget: number;
  remainingCalories: number;
  protein: number;
  carbs: number;
  fat: number;
  mealCount: number;
}

function mapApiMealToMealItem(apiMeal: any): MealItem {
  const categoryLower = (apiMeal.mealType || apiMeal.category || 'lunch').toLowerCase() as CategoryType;
  return {
    id: apiMeal._id || apiMeal.id,
    name: apiMeal.foodName || apiMeal.name || 'Logged Meal',
    category: categoryLower,
    calories: Number(apiMeal.calories) || 0,
    protein: Number(apiMeal.protein) || 0,
    carbs: Number(apiMeal.carbs) || 0,
    fat: Number(apiMeal.fat) || 0,
    portion: `${apiMeal.quantity || 100}g portion`,
    icon: apiMeal.icon || '🥗',
    time: apiMeal.time || '12:00 PM',
    foodId: apiMeal.foodId,
    servings: apiMeal.quantity ? apiMeal.quantity / 100 : 1,
  };
}

export class ApiMealService {
  private getHeaders(): HeadersInit {
    const token = authService.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  async getMeals(date?: string): Promise<MealItem[]> {
    const token = authService.getToken();
    if (!token) return [];

    try {
      const url = date ? buildApiUrl(`/api/meals?date=${encodeURIComponent(date)}`) : buildApiUrl('/api/meals');
      const res = await fetch(url, {
        headers: this.getHeaders(),
      });

      if (!res.ok) {
        throw new Error(`Failed to fetch meals: ${res.statusText}`);
      }

      const data = await res.json();
      if (data.success && Array.isArray(data.meals)) {
        return data.meals.map(mapApiMealToMealItem);
      }
      return [];
    } catch (err) {
      console.warn('ApiMealService getMeals error:', err);
      return [];
    }
  }

  async getDailySummary(date?: string): Promise<DailySummaryResponse | null> {
    const token = authService.getToken();
    if (!token) return null;

    try {
      const url = date ? buildApiUrl(`/api/meals/daily-summary?date=${encodeURIComponent(date)}`) : buildApiUrl('/api/meals/daily-summary');
      const res = await fetch(url, {
        headers: this.getHeaders(),
      });

      if (!res.ok) return null;
      const data = await res.json();
      if (data.success) {
        return data;
      }
      return null;
    } catch (err) {
      console.warn('ApiMealService getDailySummary error:', err);
      return null;
    }
  }

  async addMeal(payload: CreateMealDto): Promise<MealItem> {
    const res = await fetch(buildApiUrl('/api/meals'), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(errorData.message || 'Failed to add meal');
    }

    const data = await res.json();
    if (data.success && data.meal) {
      return mapApiMealToMealItem(data.meal);
    }
    throw new Error('Unexpected response format when creating meal');
  }

  async editMeal(id: string, updates: UpdateMealDto): Promise<MealItem> {
    const res = await fetch(buildApiUrl(`/api/meals/${id}`), {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const errorData = await res.json().catch(() => ({ message: res.statusText }));
      throw new Error(errorData.message || 'Failed to update meal');
    }

    const data = await res.json();
    if (data.success && data.meal) {
      return mapApiMealToMealItem(data.meal);
    }
    throw new Error('Unexpected response format when editing meal');
  }

  async deleteMeal(id: string): Promise<boolean> {
    const res = await fetch(buildApiUrl(`/api/meals/${id}`), {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    if (!res.ok) return false;
    const data = await res.json();
    return !!data.success;
  }
}

export const apiMealService = new ApiMealService();
