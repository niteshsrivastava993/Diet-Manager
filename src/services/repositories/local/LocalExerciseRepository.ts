import { IExerciseRepository } from '../../types';
import { ExerciseLog } from '../../../types';
import { initialExercises } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const STORAGE_KEY = 'user_exercises';

export class LocalExerciseRepository implements IExerciseRepository {
  async getExercises(): Promise<ExerciseLog[]> {
    return storageAdapter.getItem<ExerciseLog[]>(STORAGE_KEY, initialExercises);
  }

  async createExercise(exerciseData: Omit<ExerciseLog, 'id'>): Promise<ExerciseLog> {
    const exercises = await this.getExercises();
    const newExercise: ExerciseLog = {
      ...exerciseData,
      id: 'e_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
    };
    const updated = [newExercise, ...exercises];
    storageAdapter.setItem(STORAGE_KEY, updated);
    return newExercise;
  }

  async deleteExercise(id: string): Promise<boolean> {
    const exercises = await this.getExercises();
    const filtered = exercises.filter(e => e.id !== id);
    if (filtered.length !== exercises.length) {
      storageAdapter.setItem(STORAGE_KEY, filtered);
      return true;
    }
    return false;
  }

  async getTodayTotalBurned(): Promise<number> {
    const exercises = await this.getExercises();
    return exercises.reduce((sum, item) => sum + item.caloriesBurned, 0);
  }
}
