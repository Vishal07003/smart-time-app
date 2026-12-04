import AsyncStorage from '@react-native-async-storage/async-storage';
import { AuthTokens, User } from '../types';

const ACCESS_TOKEN_KEY = '@smart_time_access_token';
const REFRESH_TOKEN_KEY = '@smart_time_refresh_token';
const USER_KEY = '@smart_time_user';
const API_URL_KEY = '@smart_time_api_url';

const PROFILE_COMPLETED_KEY = '@smart_time_profile_completed';
const STUDENT_PROFILE_KEY = '@smart_time_student_profile';
const FCM_TOKEN_KEY = '@smart_time_fcm_token';
const FCM_PERMISSION_REQUESTED_KEY = '@smart_time_fcm_perm_requested';

export const storage = {

  // Access Token
  async getAccessToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(ACCESS_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setAccessToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(ACCESS_TOKEN_KEY, token);
    } catch (e) {
      console.error('Error saving access token', e);
    }
  },

  // Refresh Token
  async getRefreshToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(REFRESH_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setRefreshToken(token: string): Promise<void> {
    try {
      await AsyncStorage.setItem(REFRESH_TOKEN_KEY, token);
    } catch (e) {
      console.error('Error saving refresh token', e);
    }
  },

  // Save Both Tokens
  async saveTokens(tokens: AuthTokens): Promise<void> {
    try {
      if (typeof AsyncStorage.setMany === 'function') {
        await AsyncStorage.setMany({
          [ACCESS_TOKEN_KEY]: tokens.access,
          [REFRESH_TOKEN_KEY]: tokens.refresh,
        });
      } else {
        await Promise.all([
          AsyncStorage.setItem(ACCESS_TOKEN_KEY, tokens.access),
          AsyncStorage.setItem(REFRESH_TOKEN_KEY, tokens.refresh),
        ]);
      }
    } catch (e) {
      console.error('Error saving tokens', e);
    }
  },

  // User details
  async getUser(): Promise<User | null> {
    try {
      const data = await AsyncStorage.getItem(USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setUser(user: User): Promise<void> {
    try {
      await AsyncStorage.setItem(USER_KEY, JSON.stringify(user));
    } catch (e) {
      console.error('Error saving user info', e);
    }
  },

  // Student Profile details
  async getStudentProfile<T = any>(): Promise<T | null> {
    try {
      const data = await AsyncStorage.getItem(STUDENT_PROFILE_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  },

  async setStudentProfile(profile: any | null): Promise<void> {
    try {
      if (profile) {
        await AsyncStorage.setItem(STUDENT_PROFILE_KEY, JSON.stringify(profile));
      } else {
        await AsyncStorage.removeItem(STUDENT_PROFILE_KEY);
      }
    } catch (e) {
      console.error('Error saving student profile info', e);
    }
  },

  // Profile Completed Flag
  async getProfileCompleted(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(PROFILE_COMPLETED_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  },

  async setProfileCompleted(completed: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(PROFILE_COMPLETED_KEY, completed ? 'true' : 'false');
    } catch (e) {
      console.error('Error saving profile completed status', e);
    }
  },

  // Custom API URL override (for developers testing with real phone or emulator)
  async getApiBaseUrl(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(API_URL_KEY);
    } catch {
      return null;
    }
  },

  async setApiBaseUrl(url: string): Promise<void> {
    try {
      await AsyncStorage.setItem(API_URL_KEY, url);
    } catch (e) {
      console.error('Error saving API URL', e);
    }
  },

  // FCM Token
  async getFCMToken(): Promise<string | null> {
    try {
      return await AsyncStorage.getItem(FCM_TOKEN_KEY);
    } catch {
      return null;
    }
  },

  async setFCMToken(token: string | null): Promise<void> {
    try {
      if (token) {
        await AsyncStorage.setItem(FCM_TOKEN_KEY, token);
      } else {
        await AsyncStorage.removeItem(FCM_TOKEN_KEY);
      }
    } catch (e) {
      console.error('Error saving FCM token', e);
    }
  },

  // FCM Permission requested flag
  async getFCMPermissionRequested(): Promise<boolean> {
    try {
      const val = await AsyncStorage.getItem(FCM_PERMISSION_REQUESTED_KEY);
      return val === 'true';
    } catch {
      return false;
    }
  },

  async setFCMPermissionRequested(requested: boolean): Promise<void> {
    try {
      await AsyncStorage.setItem(FCM_PERMISSION_REQUESTED_KEY, requested ? 'true' : 'false');
    } catch (e) {
      console.error('Error saving FCM permission state', e);
    }
  },

  // Clear session on logout
  async clearAuth(): Promise<void> {
    try {
      if (typeof AsyncStorage.removeMany === 'function') {
        await AsyncStorage.removeMany([
          ACCESS_TOKEN_KEY,
          REFRESH_TOKEN_KEY,
          USER_KEY,
          STUDENT_PROFILE_KEY,
          PROFILE_COMPLETED_KEY,
          FCM_TOKEN_KEY,
        ]);
      } else {
        await Promise.all([
          AsyncStorage.removeItem(ACCESS_TOKEN_KEY),
          AsyncStorage.removeItem(REFRESH_TOKEN_KEY),
          AsyncStorage.removeItem(USER_KEY),
          AsyncStorage.removeItem(STUDENT_PROFILE_KEY),
          AsyncStorage.removeItem(PROFILE_COMPLETED_KEY),
          AsyncStorage.removeItem(FCM_TOKEN_KEY),
        ]);
      }
    } catch (e) {
      console.error('Error clearing auth storage', e);
    }
  },
};


