import { IExerciseService, IExerciseRepository } from './types';
import { ExerciseLog } from '../types';

export class ExerciseService implements IExerciseService {
  constructor(private readonly repository: IExerciseRepository) {}

  async getExercises(): Promise<ExerciseLog[]> {
    return this.repository.getExercises();
  }

  async addExercise(exercise: Omit<ExerciseLog, 'id'>): Promise<ExerciseLog> {
    return this.repository.createExercise(exercise);
  }

  async updateExercise(id: string, updates: Partial<ExerciseLog>): Promise<ExerciseLog | null> {
    if ((this.repository as any).updateExercise) {
      return (this.repository as any).updateExercise(id, updates);
    }
    return null;
  }

  async deleteExercise(id: string): Promise<boolean> {
    return this.repository.deleteExercise(id);
  }

  calculateBurnTotals(exercises: ExerciseLog[]): {
    totalBurned: number;
    totalMinutes: number;
  } {
    const totalBurned = exercises.reduce((sum, item) => sum + (item.caloriesBurned || 0), 0);
    const totalMinutes = exercises.reduce((sum, item) => sum + (item.durationMin || 0), 0);
    return { totalBurned, totalMinutes };
  }
}
