import { Food } from '../types';
import { buildApiUrl } from './apiClient';

export interface FoodApiResponse {
  success: boolean;
  count?: number;
  foods?: Array<{
    _id: string;
    id?: string;
    name: string;
    category: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    icon?: string;
    servingUnit?: string;
  }>;
  food?: {
    _id: string;
    id?: string;
    name: string;
    category: string;
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    icon?: string;
    servingUnit?: string;
  };
  message?: string;
}

export class ApiFoodService {
  async searchFoods(query: string = '', category?: string): Promise<Food[]> {
    try {
      const params = new URLSearchParams();
      if (query.trim()) params.append('q', query.trim());
      if (category && category !== 'all') params.append('category', category);

      const res = await fetch(buildApiUrl(`/api/foods?${params.toString()}`));
      if (!res.ok) {
        throw new Error(`Failed to fetch foods: ${res.statusText}`);
      }
      const data: FoodApiResponse = await res.json();
      if (data.success && data.foods) {
        return data.foods.map(f => ({
          id: f._id || f.id || '',
          name: f.name,
          category: (f.category.toLowerCase() as any) || 'lunch',
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          servingSize: '100g',
          icon: f.icon || '🥑',
        }));
      }
      return [];
    } catch (err) {
      console.warn('ApiFoodService searchFoods error:', err);
      return [];
    }
  }

  async getFoodById(id: string): Promise<Food | null> {
    try {
      const res = await fetch(buildApiUrl(`/api/foods/${id}`));
      if (!res.ok) return null;
      const data: FoodApiResponse = await res.json();
      if (data.success && data.food) {
        const f = data.food;
        return {
          id: f._id || f.id || '',
          name: f.name,
          category: (f.category.toLowerCase() as any) || 'lunch',
          calories: f.calories,
          protein: f.protein,
          carbs: f.carbs,
          fat: f.fat,
          servingSize: '100g',
          icon: f.icon || '🥑',
        };
      }
      return null;
    } catch {
      return null;
    }
  }
}

export const apiFoodService = new ApiFoodService();
