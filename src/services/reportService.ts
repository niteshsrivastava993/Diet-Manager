import { IReportService, IReportRepository } from './types';
import { DayReport, WeightLog } from '../types';

export class ReportService implements IReportService {
  constructor(private readonly repository: IReportRepository) {}

  async getWeeklyReports(): Promise<DayReport[]> {
    return this.repository.getWeeklyReports();
  }

  async getWeightHistory(): Promise<WeightLog[]> {
    return this.repository.getWeightHistory();
  }

  async logWeight(weightKg: number, date: string = 'Today', notes?: string): Promise<WeightLog> {
    return this.repository.addWeightLog({
      weightKg,
      date,
      notes,
    });
  }

  async getSummaryStats(): Promise<{
    avgCalories: number;
    avgBurn: number;
    avgWater: number;
    complianceScore: number;
  }> {
    const reports = await this.getWeeklyReports();
    if (!reports.length) {
      return { avgCalories: 0, avgBurn: 0, avgWater: 0, complianceScore: 0 };
    }

    const totalCal = reports.reduce((s, r) => s + (r.caloriesIn || 0), 0);
    const totalBurn = reports.reduce((s, r) => s + (r.caloriesBurned || 0), 0);
    const totalWater = reports.reduce((s, r) => s + (r.waterMl || 0), 0);
    const totalScore = reports.reduce((s, r) => s + (r.score || 0), 0);

    return {
      avgCalories: Math.round(totalCal / reports.length),
      avgBurn: Math.round(totalBurn / reports.length),
      avgWater: Math.round(totalWater / reports.length),
      complianceScore: Math.round(totalScore / reports.length),
    };
  }
}
