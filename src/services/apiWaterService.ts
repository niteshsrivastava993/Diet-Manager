import { authService } from './authService';
import { buildApiUrl } from './apiClient';
import { WaterLog } from '../types';

export interface TodayWaterSummary {
  date: string;
  totalMl: number;
  targetMl: number;
  totalL: string;
  targetL: string;
  display: string;
  percentage: number;
  remainingMl: number;
  count: number;
  logs: WaterLog[];
}

export interface DailyWaterHistoryItem {
  date: string;
  totalMl: number;
  totalL: string;
  count: number;
}

export class ApiWaterService {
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

  /**
   * Fetch today's water summary and logs for the authenticated user
   */
  async getToday(date?: string): Promise<TodayWaterSummary> {
    const url = date ? buildApiUrl(`/api/water/today?date=${encodeURIComponent(date)}`) : buildApiUrl('/api/water/today');
    const res = await fetch(url, {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch today's water: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.message || 'Invalid water summary response');
    }

    const d = json.data;
    const mappedLogs: WaterLog[] = Array.isArray(d.logs)
      ? d.logs.map((l: any) => ({
          id: l._id || l.id,
          amountMl: l.amount || l.amountMl || 0,
          amount: l.amount || l.amountMl || 0,
          beverage: l.beverage || 'water',
          date: l.date,
          time: l.time || new Date(l.createdAt || Date.now()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          createdAt: l.createdAt,
          updatedAt: l.updatedAt,
          timestamp: l.createdAt ? new Date(l.createdAt).getTime() : Date.now(),
        }))
      : [];

    return {
      date: d.date,
      totalMl: d.totalMl || 0,
      targetMl: d.targetMl || 3000,
      totalL: d.totalL || `${((d.totalMl || 0) / 1000).toFixed(2)} L`,
      targetL: d.targetL || `${((d.targetMl || 3000) / 1000).toFixed(2)} L`,
      display: d.display || `${((d.totalMl || 0) / 1000).toFixed(2)} L / ${((d.targetMl || 3000) / 1000).toFixed(2)} L`,
      percentage: d.percentage || 0,
      remainingMl: d.remainingMl !== undefined ? d.remainingMl : Math.max(0, (d.targetMl || 3000) - (d.totalMl || 0)),
      count: d.count || mappedLogs.length,
      logs: mappedLogs,
    };
  }

  /**
   * Fetch water history grouped by day
   */
  async getHistory(limit = 30): Promise<DailyWaterHistoryItem[]> {
    const res = await fetch(buildApiUrl(`/api/water/history?limit=${limit}`), {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      throw new Error(`Failed to fetch water history: ${res.statusText}`);
    }

    const json = await res.json();
    if (!json.success || !Array.isArray(json.data)) {
      return [];
    }

    return json.data.map((item: any) => ({
      date: item.date,
      totalMl: item.totalMl || 0,
      totalL: item.totalL || `${((item.totalMl || 0) / 1000).toFixed(2)} L`,
      count: item.count || 0,
    }));
  }

  /**
   * Log a new water intake entry
   */
  async addWater(
    amount: number,
    beverage = 'water',
    date?: string,
    time?: string
  ): Promise<{ log: WaterLog; summary?: TodayWaterSummary }> {
    const res = await fetch(buildApiUrl('/api/water'), {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({
        amount,
        beverage,
        date,
        time,
      }),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.message || `Failed to log water: ${res.statusText}`);
    }

    const json = await res.json();
    const l = json.data;
    const log: WaterLog = {
      id: l._id || l.id,
      amountMl: l.amount || amount,
      amount: l.amount || amount,
      beverage: l.beverage || beverage,
      date: l.date || date || new Date().toISOString().split('T')[0],
      time: l.time || time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      createdAt: l.createdAt,
      updatedAt: l.updatedAt,
      timestamp: l.createdAt ? new Date(l.createdAt).getTime() : Date.now(),
    };

    let summary: TodayWaterSummary | undefined;
    if (json.summary) {
      const s = json.summary;
      summary = {
        date: s.date,
        totalMl: s.totalMl,
        targetMl: s.targetMl,
        totalL: s.totalL,
        targetL: s.targetL,
        display: s.display,
        percentage: s.percentage,
        remainingMl: s.remainingMl,
        count: s.count,
        logs: Array.isArray(s.logs)
          ? s.logs.map((item: any) => ({
              id: item._id || item.id,
              amountMl: item.amount,
              amount: item.amount,
              beverage: item.beverage || 'water',
              date: item.date,
              time: item.time,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            }))
          : [],
      };
    }

    return { log, summary };
  }

  /**
   * Delete an existing water intake entry
   */
  async deleteWater(id: string): Promise<TodayWaterSummary | null> {
    const res = await fetch(buildApiUrl(`/api/water/${id}`), {
      method: 'DELETE',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      const errJson = await res.json().catch(() => null);
      throw new Error(errJson?.message || `Failed to delete water: ${res.statusText}`);
    }

    const json = await res.json();
    if (json.summary) {
      const s = json.summary;
      return {
        date: s.date,
        totalMl: s.totalMl,
        targetMl: s.targetMl,
        totalL: s.totalL,
        targetL: s.targetL,
        display: s.display,
        percentage: s.percentage,
        remainingMl: s.remainingMl,
        count: s.count,
        logs: Array.isArray(s.logs)
          ? s.logs.map((item: any) => ({
              id: item._id || item.id,
              amountMl: item.amount,
              amount: item.amount,
              beverage: item.beverage || 'water',
              date: item.date,
              time: item.time,
              createdAt: item.createdAt,
              updatedAt: item.updatedAt,
            }))
          : [],
      };
    }
    return null;
  }
}

export const apiWaterService = new ApiWaterService();
