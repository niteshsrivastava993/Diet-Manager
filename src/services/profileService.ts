import { IUserProfileService, IUserProfileRepository } from './types';
import { UserProfile } from '../types';

export class UserProfileService implements IUserProfileService {
  constructor(private readonly repository: IUserProfileRepository) {}

  async getProfile(): Promise<UserProfile> {
    return this.repository.getProfile();
  }

  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    return this.repository.updateProfile(updates);
  }
}
