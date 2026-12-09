import { authService } from './authService';
import { buildApiUrl } from './apiClient';
import { WeeklyReport } from '../types';

export class ApiReportService {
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
   * Fetch authenticated user's weekly report covering the last 7 days
   */
  async getWeeklyReport(): Promise<WeeklyReport> {
    const res = await fetch(buildApiUrl('/api/reports/weekly'), {
      method: 'GET',
      headers: this.getHeaders(),
    });

    if (!res.ok) {
      let errorMsg = `HTTP Error ${res.status}`;
      try {
        const errorJson = await res.json();
        if (errorJson.message) errorMsg = errorJson.message;
      } catch {}
      throw new Error(errorMsg);
    }

    const json = await res.json();
    if (!json.success || !json.data) {
      throw new Error(json.message || 'Failed to parse weekly report');
    }

    return json.data as WeeklyReport;
  }
}

export const apiReportService = new ApiReportService();
