import { apiClient, setOnSessionExpired, ApiError } from '../src/api/client';
import { storage } from '../src/storage';

// Mock storage
jest.mock('../src/storage', () => {
  let store: Record<string, any> = {};
  return {
    storage: {
      getAccessToken: jest.fn(async () => store.access || null),
      setAccessToken: jest.fn(async (t: string) => {
        store.access = t;
      }),
      getRefreshToken: jest.fn(async () => store.refresh || null),
      setRefreshToken: jest.fn(async (t: string) => {
        store.refresh = t;
      }),
      getApiBaseUrl: jest.fn(async () => 'http://127.0.0.1:8000'),
      clearAuth: jest.fn(async () => {
        store = {};
      }),
      __setStore: (s: Record<string, any>) => {
        store = { ...s };
      },
      __getStore: () => store,
    },
  };
});

describe('Token Refresh and API Client Test Suite', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    jest.clearAllMocks();
    (storage as any).__setStore({});
    setOnSessionExpired(null);
  });

  afterAll(() => {
    global.fetch = originalFetch;
  });

  // Test Case A: Normal authenticated API request
  test('Test Case A: Normal authenticated API request succeeds without refresh', async () => {
    (storage as any).__setStore({ access: 'valid_access_token', refresh: 'valid_refresh_token' });

    global.fetch = jest.fn(async (url: any, options: any) => {
      expect(options.headers.Authorization).toBe('Bearer valid_access_token');
      return {
        ok: true,
        status: 200,
        headers: { get: () => 'application/json' },
        json: async () => ({ success: true, data: 'test' }),
      } as any;
    });

    const res = await apiClient('/api/v1/student/dashboard/');
    expect(res).toEqual({ success: true, data: 'test' });
    expect(global.fetch).toHaveBeenCalledTimes(1);
  });

  // Test Case B: Expired access token -> refresh -> original request succeeds
  test('Test Case B: Expired access token triggers refresh and retries original request', async () => {
    (storage as any).__setStore({ access: 'expired_access_token', refresh: 'valid_refresh_token' });

    let callCount = 0;
    global.fetch = jest.fn(async (url: any, options: any) => {
      callCount++;
      const urlStr = String(url);

      if (urlStr.includes('/api/v1/auth/refresh/')) {
        expect(options.body).toBe(JSON.stringify({ refresh: 'valid_refresh_token' }));
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ access: 'new_access_token', refresh: 'new_refresh_token' }),
        } as any;
      }

      if (urlStr.includes('/api/v1/student/dashboard/')) {
        if (options.headers.Authorization === 'Bearer expired_access_token') {
          return {
            ok: false,
            status: 401,
            headers: { get: () => 'application/json' },
            json: async () => ({ detail: 'Given token not valid for any token type' }),
          } as any;
        }
        if (options.headers.Authorization === 'Bearer new_access_token') {
          return {
            ok: true,
            status: 200,
            headers: { get: () => 'application/json' },
            json: async () => ({ success: true, refreshed: true }),
          } as any;
        }
      }

      throw new Error(`Unexpected request to ${url}`);
    });

    const res = await apiClient('/api/v1/student/dashboard/');
    expect(res).toEqual({ success: true, refreshed: true });
    expect(storage.setAccessToken).toHaveBeenCalledWith('new_access_token');
    expect(storage.setRefreshToken).toHaveBeenCalledWith('new_refresh_token');
  });

  // Test Case C: Invalid refresh token -> logout / session expired
  test('Test Case C: Invalid refresh token triggers session expired handler and clears auth', async () => {
    (storage as any).__setStore({ access: 'expired_access_token', refresh: 'expired_refresh_token' });
    const sessionExpiredCallback = jest.fn();
    setOnSessionExpired(sessionExpiredCallback);

    global.fetch = jest.fn(async (url: any) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/v1/auth/refresh/')) {
        return {
          ok: false,
          status: 401,
          headers: { get: () => 'application/json' },
          json: async () => ({ detail: 'Token is invalid or expired' }),
        } as any;
      }
      return {
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'Token expired' }),
      } as any;
    });

    await expect(apiClient('/api/v1/student/dashboard/')).rejects.toThrow();
    expect(storage.clearAuth).toHaveBeenCalled();
    expect(sessionExpiredCallback).toHaveBeenCalled();
  });

  // Test Case D: Multiple simultaneous 401 responses -> only one refresh request
  test('Test Case D: Multiple simultaneous 401 responses queue and trigger only one refresh request', async () => {
    (storage as any).__setStore({ access: 'expired_access_token', refresh: 'valid_refresh_token' });

    let refreshCallCount = 0;
    global.fetch = jest.fn(async (url: any, options: any) => {
      const urlStr = String(url);

      if (urlStr.includes('/api/v1/auth/refresh/')) {
        refreshCallCount++;
        // Small delay to simulate network latency
        await new Promise(r => setTimeout(r, 20));
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ access: 'brand_new_token' }),
        } as any;
      }

      if (options.headers.Authorization === 'Bearer expired_access_token') {
        return {
          ok: false,
          status: 401,
          headers: { get: () => 'application/json' },
          json: async () => ({ detail: 'Token expired' }),
        } as any;
      }

      if (options.headers.Authorization === 'Bearer brand_new_token') {
        return {
          ok: true,
          status: 200,
          headers: { get: () => 'application/json' },
          json: async () => ({ url: urlStr, success: true }),
        } as any;
      }

      throw new Error(`Unexpected url: ${urlStr}`);
    });

    const [res1, res2, res3] = await Promise.all([
      apiClient('/api/v1/student/dashboard/'),
      apiClient('/api/v1/notifications/'),
      apiClient('/api/v1/students/me/'),
    ]);

    expect(refreshCallCount).toBe(1);
    expect(res1.success).toBe(true);
    expect(res2.success).toBe(true);
    expect(res3.success).toBe(true);
  });

  // Test Case E: Login endpoint 401 -> no refresh loop
  test('Test Case E: Login endpoint receiving 401 never triggers refresh or retry loop', async () => {
    let refreshAttempted = false;
    global.fetch = jest.fn(async (url: any) => {
      const urlStr = String(url);
      if (urlStr.includes('/api/v1/auth/refresh/')) {
        refreshAttempted = true;
      }
      return {
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'No active account found with the given credentials' }),
      } as any;
    });

    await expect(
      apiClient('/api/v1/auth/login/', {
        method: 'POST',
        requiresAuth: false,
        body: JSON.stringify({ identifier: 'wrong', password: 'wrong' }),
      })
    ).rejects.toThrow();

    expect(refreshAttempted).toBe(false);
  });

  // Test Case F: Refresh endpoint 401 -> no refresh loop
  test('Test Case F: Direct call to refresh endpoint receiving 401 does not loop', async () => {
    let refreshCalls = 0;
    global.fetch = jest.fn(async () => {
      refreshCalls++;
      return {
        ok: false,
        status: 401,
        headers: { get: () => 'application/json' },
        json: async () => ({ detail: 'Token is blacklisted' }),
      } as any;
    });

    await expect(
      apiClient('/api/v1/auth/refresh/', {
        method: 'POST',
        requiresAuth: false,
        body: JSON.stringify({ refresh: 'bad_token' }),
      })
    ).rejects.toThrow();

    expect(refreshCalls).toBe(1);
  });
});
