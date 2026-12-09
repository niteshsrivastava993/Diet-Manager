/**
 * StorageAdapter provides a robust, fail-safe key-value persistence layer.
 * It uses localStorage when accessible and gracefully falls back to an in-memory
 * dictionary if the environment restricts storage (e.g., in cross-origin iframes).
 */
class StorageAdapter {
  private inMemoryStore: Map<string, string> = new Map();
  private prefix = 'diet_manager_';

  private isLocalStorageAvailable(): boolean {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return false;
      const testKey = '__storage_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return true;
    } catch {
      return false;
    }
  }

  public getItem<T>(key: string, defaultValue: T): T {
    const fullKey = this.prefix + key;
    try {
      let raw: string | null = null;
      if (this.isLocalStorageAvailable()) {
        raw = window.localStorage.getItem(fullKey);
      } else {
        raw = this.inMemoryStore.get(fullKey) || null;
      }

      if (raw === null) return defaultValue;
      return JSON.parse(raw) as T;
    } catch (e) {
      console.warn(`StorageAdapter: Failed to get key "${key}", using default`, e);
      return defaultValue;
    }
  }

  public setItem<T>(key: string, value: T): void {
    const fullKey = this.prefix + key;
    try {
      const serialized = JSON.stringify(value);
      if (this.isLocalStorageAvailable()) {
        window.localStorage.setItem(fullKey, serialized);
      } else {
        this.inMemoryStore.set(fullKey, serialized);
      }
    } catch (e) {
      console.warn(`StorageAdapter: Failed to set key "${key}"`, e);
      this.inMemoryStore.set(fullKey, JSON.stringify(value));
    }
  }

  public removeItem(key: string): void {
    const fullKey = this.prefix + key;
    try {
      if (this.isLocalStorageAvailable()) {
        window.localStorage.removeItem(fullKey);
      }
      this.inMemoryStore.delete(fullKey);
    } catch (e) {
      console.warn(`StorageAdapter: Failed to remove key "${key}"`, e);
    }
  }

  public clearAll(): void {
    try {
      if (this.isLocalStorageAvailable()) {
        const keysToRemove: string[] = [];
        for (let i = 0; i < window.localStorage.length; i++) {
          const k = window.localStorage.key(i);
          if (k && k.startsWith(this.prefix)) {
            keysToRemove.push(k);
          }
        }
        keysToRemove.forEach(k => window.localStorage.removeItem(k));
      }
      this.inMemoryStore.clear();
    } catch (e) {
      console.warn('StorageAdapter: Failed to clear all keys', e);
    }
  }
}

export const storageAdapter = new StorageAdapter();
