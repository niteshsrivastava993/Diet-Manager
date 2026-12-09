import { IReportRepository } from '../../types';
import { DayReport, WeightLog } from '../../../types';
import { initialWeeklyReports, initialWeightHistory } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const REPORTS_KEY = 'user_weekly_reports';
const WEIGHT_KEY = 'user_weight_history';

export class LocalReportRepository implements IReportRepository {
  async getWeeklyReports(): Promise<DayReport[]> {
    return storageAdapter.getItem<DayReport[]>(REPORTS_KEY, initialWeeklyReports);
  }

  async getWeightHistory(): Promise<WeightLog[]> {
    return storageAdapter.getItem<WeightLog[]>(WEIGHT_KEY, initialWeightHistory);
  }

  async addWeightLog(record: Omit<WeightLog, 'id'>): Promise<WeightLog> {
    const history = await this.getWeightHistory();
    const newRecord: WeightLog = {
      ...record,
      id: 'wt_' + Date.now(),
      timestamp: Date.now(),
    };
    const updated = [...history, newRecord];
    storageAdapter.setItem(WEIGHT_KEY, updated);
    return newRecord;
  }
}
