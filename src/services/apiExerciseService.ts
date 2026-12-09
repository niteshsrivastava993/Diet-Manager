import { authService } from './authService';
import { buildApiUrl } from './apiClient';
import { ExerciseLog, ExerciseTodaySummary } from '../types';

export class ApiExerciseService {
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

  private mapLog(l: any): ExerciseLog {
    const act = l.activity || l.name || 'Walking';
    const dur = Number(l.duration || l.durationMin || 0);
    return {
      id: l._id || l.id,
      _id: l._id || l.id,
      userId: l.userId ? String(l.userId) : undefined,
      activity: act,
      duration: dur,
      durationMin: dur,
      caloriesBurned: Number(l.caloriesBurned || 0),
      date: l.date || new Date().toISOString().split('T')[0],
      time: l.time || new Date(l.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      name: act,
      category: act === 'Gym' ? 'Strength' : act === 'Yoga' ? 'Flexibility' : 'Cardio',
      intensity: l.intensity || 'Moderate',
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
    };
  }

  /**
   * Fetch today's exercise summary and logs for the authenticated user
   */
  async getToday(date?: string): Promise<ExerciseTodaySummary> {
    const url = date ? buildApiUrl(`/api/exercises/today?date=${encodeURIComponent(date)}`) : buildApiUrl('/api/exercises/today');
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch today's exercises: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.message || 'Invalid exercise summary response');
    }

    const d = json.data;
    const mappedLogs: ExerciseLog[] = Array.isArray(d.logs) ? d.logs.map((l: any) => this.mapLog(l)) : [];

    return {
      date: d.date || new Date().toISOString().split('T')[0],
      totalCaloriesBurned: d.totalCaloriesBurned || 0,
      totalDurationMin: d.totalDurationMin || 0,
      targetCalories: d.targetCalories || 500,
      percentage: d.percentage || 0,
      remainingCalories: d.remainingCalories !== undefined ? d.remainingCalories : Math.max(0, (d.targetCalories || 500) - (d.totalCaloriesBurned || 0)),
      count: d.count || mappedLogs.length,
      logs: mappedLogs,
    };
  }

  /**
   * Fetch exercise history list (sorted newest first)
   */
  async getHistory(limit = 60): Promise<ExerciseLog[]> {
    const res = await fetch(buildApiUrl(`/api/exercises/history?limit=${limit}`), {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch exercise history: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) {
      return [];
    }

    return json.data.map((l: any) => this.mapLog(l));
  }

  /**
   * Log an exercise session
   */
  async addExercise(
    activity: string,
    duration: number,
    date?: string,
    time?: string
  ): Promise<{ log: ExerciseLog; summary: ExerciseTodaySummary }> {
    const res = await fetch(buildApiUrl('/api/exercises'), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        activity,
        duration,
        date: date || new Date().toISOString().split('T')[0],
        time: time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      }),
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to record workout session');
    }

    const log = this.mapLog(json.data.log);
    const sum = json.data.summary;
    const summary: ExerciseTodaySummary = {
      date: sum.date,
      totalCaloriesBurned: sum.totalCaloriesBurned,
      totalDurationMin: sum.totalDurationMin,
      targetCalories: sum.targetCalories,
      percentage: sum.percentage,
      remainingCalories: sum.remainingCalories,
      count: sum.count,
      logs: Array.isArray(sum.logs) ? sum.logs.map((l: any) => this.mapLog(l)) : [log],
    };

    return { log, summary };
  }

  /**
   * Edit an existing workout session
   */
  async updateExercise(
    id: string,
    updates: { activity?: string; duration?: number; date?: string; time?: string }
  ): Promise<{ log: ExerciseLog; summary: ExerciseTodaySummary }> {
    const res = await fetch(buildApiUrl(`/api/exercises/${encodeURIComponent(id)}`), {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to update workout record');
    }

    const log = this.mapLog(json.data.log);
    const sum = json.data.summary;
    const summary: ExerciseTodaySummary = {
      date: sum.date,
      totalCaloriesBurned: sum.totalCaloriesBurned,
      totalDurationMin: sum.totalDurationMin,
      targetCalories: sum.targetCalories,
      percentage: sum.percentage,
      remainingCalories: sum.remainingCalories,
      count: sum.count,
      logs: Array.isArray(sum.logs) ? sum.logs.map((l: any) => this.mapLog(l)) : [log],
    };

    return { log, summary };
  }

  /**
   * Delete an exercise record
   */
  async deleteExercise(id: string): Promise<ExerciseTodaySummary> {
    const res = await fetch(buildApiUrl(`/api/exercises/${encodeURIComponent(id)}`), {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    const json = await res.json();
    if (!res.ok || !json.success) {
      throw new Error(json.message || 'Failed to delete workout record');
    }

    const sum = json.data.summary;
    return {
      date: sum.date,
      totalCaloriesBurned: sum.totalCaloriesBurned,
      totalDurationMin: sum.totalDurationMin,
      targetCalories: sum.targetCalories,
      percentage: sum.percentage,
      remainingCalories: sum.remainingCalories,
      count: sum.count,
      logs: Array.isArray(sum.logs) ? sum.logs.map((l: any) => this.mapLog(l)) : [],
    };
  }
}

export const apiExerciseService = new ApiExerciseService();
