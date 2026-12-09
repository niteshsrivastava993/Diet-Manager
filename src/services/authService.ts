import { AuthUser, AuthResponse, RegisterPayload, LoginPayload } from '../types';
import { buildApiUrl } from './apiClient';

const TOKEN_KEY = 'diet_manager_jwt_token';

class AuthService {
  private token: string | null = null;

  constructor() {
    try {
      this.token = localStorage.getItem(TOKEN_KEY);
    } catch {
      this.token = null;
    }
  }

  public getToken(): string | null {
    if (!this.token) {
      try {
        this.token = localStorage.getItem(TOKEN_KEY);
      } catch {
        this.token = null;
      }
    }
    return this.token;
  }

  public setToken(token: string | null): void {
    this.token = token;
    try {
      if (token) {
        localStorage.setItem(TOKEN_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_KEY);
      }
    } catch (e) {
      console.warn('Could not access localStorage for auth token:', e);
    }
  }

  private getAuthHeaders(): HeadersInit {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  /**
   * Register a new user
   */
  public async register(payload: RegisterPayload): Promise<AuthResponse> {
    try {
      const response = await fetch(buildApiUrl('/api/auth/register'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data: AuthResponse = await response.json();

      if (response.ok && data.success && data.token) {
        this.setToken(data.token);
      }

      return data;
    } catch (error) {
      console.error('Registration network error:', error);
      return {
        success: false,
        message: 'Network error during registration. Please ensure backend is running.',
        error: (error as Error).message,
      };
    }
  }

  /**
   * Login existing user
   */
  public async login(payload: LoginPayload): Promise<AuthResponse> {
    try {
      const response = await fetch(buildApiUrl('/api/auth/login'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data: AuthResponse = await response.json();

      if (response.ok && data.success && data.token) {
        this.setToken(data.token);
      }

      return data;
    } catch (error) {
      console.error('Login network error:', error);
      return {
        success: false,
        message: 'Network error during login. Please try again.',
        error: (error as Error).message,
      };
    }
  }

  /**
   * Get Current User (Protected route)
   */
  public async getCurrentUser(): Promise<AuthUser | null> {
    const token = this.getToken();
    if (!token) return null;

    try {
      const response = await fetch(buildApiUrl('/api/auth/me'), {
        method: 'GET',
        headers: this.getAuthHeaders(),
      });

      if (!response.ok) {
        if (response.status === 401) {
          // Token expired or invalid
          this.setToken(null);
        }
        return null;
      }

      const data = await response.json();
      if (data.success && data.user) {
        return data.user;
      }
      return null;
    } catch (error) {
      console.error('Get current user error:', error);
      return null;
    }
  }

  /**
   * Update Profile (Protected route)
   */
  public async updateProfile(updates: Partial<AuthUser>): Promise<AuthResponse> {
    try {
      const response = await fetch(buildApiUrl('/api/auth/profile'), {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(updates),
      });

      const data: AuthResponse = await response.json();
      return data;
    } catch (error) {
      console.error('Update profile network error:', error);
      return {
        success: false,
        message: 'Failed to update profile due to network issue',
        error: (error as Error).message,
      };
    }
  }

  /**
   * Logout user
   */
  public async logout(): Promise<void> {
    try {
      await fetch(buildApiUrl('/api/auth/logout'), {
        method: 'POST',
        headers: this.getAuthHeaders(),
      });
    } catch {
      // ignore
    } finally {
      this.setToken(null);
    }
  }
}

export const authService = new AuthService();
