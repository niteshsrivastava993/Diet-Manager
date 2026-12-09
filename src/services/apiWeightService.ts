import { authService } from './authService';
import { buildApiUrl } from './apiClient';
import { WeightLog, UserGoal } from '../types';

export interface WeightRecordResponse {
  _id: string;
  id?: string;
  userId: string;
  weight: number;
  date: string;
  notes?: string;
  change?: number;
  createdAt: string;
  updatedAt: string;
}

export interface GoalDataResponse {
  currentWeight: number;
  targetWeight: number;
  startingWeight: number;
  goalType: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
  bmi?: number;
  dailyCalorieTarget?: number;
  progressPercentage: number;
  remainingWeight: number;
  statusText: string;
  isCompleted: boolean;
  dailyStreak?: number;
  proteinTarget?: number;
  carbsTarget?: number;
  fatTarget?: number;
  waterTargetMl?: number;
  exerciseCalorieTarget?: number;
}

export class ApiWeightService {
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

  async getWeights(): Promise<WeightLog[]> {
    const res = await fetch(buildApiUrl('/api/weights'), {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch weights: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) {
      return [];
    }

    return json.data.map((item: WeightRecordResponse) => ({
      id: item._id || item.id,
      date: item.date,
      weightKg: item.weight,
      notes: item.notes,
      change: item.change,
      timestamp: new Date(item.createdAt).getTime(),
    }));
  }

  async addWeight(weightKg: number, date?: string, notes?: string): Promise<{ record: WeightLog; goal?: GoalDataResponse }> {
    const res = await fetch(buildApiUrl('/api/weights'), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        weight: weightKg,
        date: date || new Date().toISOString().split('T')[0],
        notes,
      }),
    });

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.message || `Failed to record weight: ${res.statusText}`);
    }

    const json = await res.json();
    const created = json.data;

    return {
      record: {
        id: created._id || created.id,
        date: created.date,
        weightKg: created.weight,
        notes: created.notes,
        change: created.change || 0,
        timestamp: new Date(created.createdAt).getTime(),
      },
      goal: json.goal,
    };
  }

  async editWeight(
    id: string,
    updates: { weight?: number; date?: string; notes?: string }
  ): Promise<WeightLog> {
    const res = await fetch(buildApiUrl(`/api/weights/${id}`), {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const errorJson = await res.json().catch(() => ({}));
      throw new Error(errorJson.message || `Failed to update weight: ${res.statusText}`);
    }

    const json = await res.json();
    const updated = json.data;

    return {
      id: updated._id || updated.id,
      date: updated.date,
      weightKg: updated.weight,
      notes: updated.notes,
      change: updated.change,
      timestamp: new Date(updated.createdAt).getTime(),
    };
  }

  async deleteWeight(id: string): Promise<boolean> {
    const res = await fetch(buildApiUrl(`/api/weights/${id}`), {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to delete weight entry: ${res.statusText}`);
    }

    const json = await res.json();
    return json.success === true;
  }

  async getGoal(): Promise<GoalDataResponse> {
    const res = await fetch(buildApiUrl('/api/goals'), {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch goal: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  }

  async updateGoal(updates: {
    currentWeight?: number;
    targetWeight?: number;
    goalType?: 'Weight Loss' | 'Maintain Weight' | 'Weight Gain';
    startingWeight?: number;
  }): Promise<GoalDataResponse> {
    const res = await fetch(buildApiUrl('/api/goals'), {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });

    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || `Failed to update goals: ${res.statusText}`);
    }

    const json = await res.json();
    return json.data;
  }
}

export const apiWeightService = new ApiWeightService();
