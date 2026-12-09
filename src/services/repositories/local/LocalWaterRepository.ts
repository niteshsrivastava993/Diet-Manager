import { IWaterRepository } from '../../types';
import { WaterLog } from '../../../types';
import { initialWaterLogs } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const STORAGE_KEY = 'user_water_logs';

export class LocalWaterRepository implements IWaterRepository {
  async getLogs(): Promise<WaterLog[]> {
    return storageAdapter.getItem<WaterLog[]>(STORAGE_KEY, initialWaterLogs);
  }

  async createLog(logData: Omit<WaterLog, 'id'>): Promise<WaterLog> {
    const logs = await this.getLogs();
    const newLog: WaterLog = {
      ...logData,
      id: 'w_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
      timestamp: Date.now(),
    };
    const updated = [newLog, ...logs];
    storageAdapter.setItem(STORAGE_KEY, updated);
    return newLog;
  }

  async deleteLog(id: string): Promise<boolean> {
    const logs = await this.getLogs();
    const filtered = logs.filter(l => l.id !== id);
    if (filtered.length !== logs.length) {
      storageAdapter.setItem(STORAGE_KEY, filtered);
      return true;
    }
    return false;
  }

  async getTodayTotalMl(): Promise<number> {
    const logs = await this.getLogs();
    return logs.reduce((sum, item) => sum + item.amountMl, 0);
  }
}
