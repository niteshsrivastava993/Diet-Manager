import { IGoalService, IGoalsRepository } from './types';
import { UserGoal } from '../types';

export class GoalService implements IGoalService {
  constructor(private readonly repository: IGoalsRepository) {}

  async getGoals(): Promise<UserGoal> {
    return this.repository.getGoals();
  }

  async updateGoals(updates: Partial<UserGoal>): Promise<UserGoal> {
    return this.repository.updateGoals(updates);
  }
}
