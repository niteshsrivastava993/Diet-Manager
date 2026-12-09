import { IUserProfileRepository } from '../../types';
import { UserProfile } from '../../../types';
import { initialProfile } from '../../../data';
import { storageAdapter } from '../../storage/storageAdapter';

const STORAGE_KEY = 'user_profile';

export class LocalUserProfileRepository implements IUserProfileRepository {
  async getProfile(): Promise<UserProfile> {
    return storageAdapter.getItem<UserProfile>(STORAGE_KEY, initialProfile);
  }

  async updateProfile(updates: Partial<UserProfile>): Promise<UserProfile> {
    const current = await this.getProfile();
    const updated: UserProfile = {
      ...current,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    storageAdapter.setItem(STORAGE_KEY, updated);
    return updated;
  }
}
