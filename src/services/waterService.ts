import { IWaterService, IWaterRepository } from './types';
import { WaterLog } from '../types';

export class WaterService implements IWaterService {
  constructor(private readonly repository: IWaterRepository) {}

  async getWaterLogs(): Promise<WaterLog[]> {
    return this.repository.getLogs();
  }

  async addWaterLog(log: Omit<WaterLog, 'id'>): Promise<WaterLog> {
    return this.repository.createLog(log);
  }

  async deleteWaterLog(id: string): Promise<boolean> {
    return this.repository.deleteLog(id);
  }

  calculateHydration(logs: WaterLog[], targetMl: number): {
    totalMl: number;
    percent: number;
    remainingMl: number;
  } {
    const totalMl = logs.reduce((sum, item) => sum + (item.amountMl || 0), 0);
    const percent = targetMl > 0 ? Math.min(100, Math.round((totalMl / targetMl) * 100)) : 0;
    const remainingMl = Math.max(0, targetMl - totalMl);
    return { totalMl, percent, remainingMl };
  }
}
