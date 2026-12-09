import { IGoalsRepository } from '../../types';
import { UserGoal } from '../../../types';
import { initialGoals } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const STORAGE_KEY = 'user_goals';

export class LocalGoalsRepository implements IGoalsRepository {
  async getGoals(): Promise<UserGoal> {
    return storageAdapter.getItem<UserGoal>(STORAGE_KEY, initialGoals);
  }

  async updateGoals(updates: Partial<UserGoal>): Promise<UserGoal> {
    const current = await this.getGoals();
    const updated: UserGoal = {
      ...current,
      ...updates,
    };
    storageAdapter.setItem(STORAGE_KEY, updated);
    return updated;
  }
}
