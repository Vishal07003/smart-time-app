import { storage } from '../storage';
import { API_CONFIG } from '../utils/constants';

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

export class ApiError extends Error {
  status: number;
  data: any;

  constructor(status: number, message: string, data?: any) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (reason?: any) => void;
}> = [];

type SessionExpiredHandler = () => void;
let sessionExpiredHandler: SessionExpiredHandler | null = null;

export const setOnSessionExpired = (handler: SessionExpiredHandler | null) => {
  sessionExpiredHandler = handler;
};

const processQueue = (error: any, token: string | null = null) => {
  failedQueue.forEach(prom => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });
  failedQueue = [];
};

// Endpoints that must NEVER trigger token refresh or be retried
const EXCLUDED_REFRESH_ENDPOINTS = [
  '/api/v1/auth/login/',
  '/api/v1/auth/refresh/',
  '/api/v1/auth/logout/',
  '/api/v1/auth/student-register/',
  '/api/v1/auth/student-verify-email/',
  '/api/v1/auth/student-resend-otp/',
];

const isExcludedEndpoint = (endpoint: string): boolean => {
  const clean = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  return EXCLUDED_REFRESH_ENDPOINTS.some(ex => clean.startsWith(ex) || clean === ex);
};

export async function getBaseUrl(): Promise<string> {
  if (__DEV__) {
    // Temporary USB diagnostic override for `adb reverse tcp:8000 tcp:8000`.
    // Release builds continue using API_CONFIG.DEFAULT_BASE_URL / stored URL.
    return 'http://127.0.0.1:8000';
  }
  const customUrl = await storage.getApiBaseUrl();
  const raw = (customUrl || API_CONFIG.DEFAULT_BASE_URL).trim();
  return raw.replace(/\/+$/, '');
}

export async function apiClient<T = any>(
  endpoint: string,
  options: RequestOptions = {},
  isRetry: boolean = false
): Promise<T> {
  const { requiresAuth = true, headers = {}, ...customConfig } = options;
  const baseUrl = await getBaseUrl();
  const cleanEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const url = `${baseUrl}${cleanEndpoint}`;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(headers as Record<string, string>),
  };

  if (requiresAuth) {
    const token = await storage.getAccessToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const config: RequestInit = {
    ...customConfig,
    headers: requestHeaders,
  };

  try {
    if (__DEV__) {
      console.log(`[API] -> ${config.method || 'GET'} ${url}`);
    }
    let response = await fetch(url, config);
    if (__DEV__) {
      console.log(`[API] <- ${config.method || 'GET'} ${url} (${response.status})`);
    }

    // Handle token refresh on 401 Unauthorized
    // Never refresh if:
    // 1. Not an authenticated request
    // 2. Already a retry attempt
    // 3. Excluded auth endpoint (login, refresh, logout, register, verify)
    if (response.status === 401 && requiresAuth && !isRetry && !isExcludedEndpoint(cleanEndpoint)) {
      if (!isRefreshing) {
        isRefreshing = true;
        const refreshToken = await storage.getRefreshToken();

        if (refreshToken) {
          try {
            const refreshResponse = await fetch(`${baseUrl}/api/v1/auth/refresh/`, {
              method: 'POST',
              headers: {
                'Content-Type': 'application/json',
                Accept: 'application/json',
              },
              body: JSON.stringify({ refresh: refreshToken }),
            });

            if (refreshResponse.ok) {
              const refreshData = await refreshResponse.json();
              const newAccessToken = refreshData.access;
              if (newAccessToken) {
                await storage.setAccessToken(newAccessToken);
                if (refreshData.refresh) {
                  await storage.setRefreshToken(refreshData.refresh);
                }
                processQueue(null, newAccessToken);

                // Retry original request exactly once with new token
                return await apiClient<T>(
                  endpoint,
                  {
                    ...options,
                    headers: {
                      ...headers,
                      Authorization: `Bearer ${newAccessToken}`,
                    },
                  },
                  true
                );
              } else {
                throw new Error('Refresh response missing access token');
              }
            } else {
              // Refresh token invalid or expired
              const refreshErr = new ApiError(refreshResponse.status, 'Session expired. Please log in again.');
              processQueue(refreshErr, null);
              await storage.clearAuth();
              if (sessionExpiredHandler) {
                sessionExpiredHandler();
              }
              throw refreshErr;
            }
          } catch (err: any) {
            processQueue(err, null);
            // Only clear authentication when the server actually rejected the refresh token.
            // A temporary network failure during refresh must NOT log the user out.
            if (err instanceof ApiError && (err.status === 401 || err.status === 403)) {
              await storage.clearAuth();
              if (sessionExpiredHandler) {
                sessionExpiredHandler();
              }
            }
            throw err;
          } finally {
            isRefreshing = false;
          }
        } else {
          isRefreshing = false;
          const noTokenErr = new ApiError(401, 'No refresh token available');
          processQueue(noTokenErr, null);
          await storage.clearAuth();
          if (sessionExpiredHandler) {
            sessionExpiredHandler();
          }
          throw noTokenErr;
        }
      } else {
        // Queue parallel requests until refresh finishes
        return new Promise<T>((resolve, reject) => {
          failedQueue.push({
            resolve: async (newToken: string) => {
              try {
                // Retry once with new token
                const retryRes = await apiClient<T>(
                  endpoint,
                  {
                    ...options,
                    headers: {
                      ...headers,
                      Authorization: `Bearer ${newToken}`,
                    },
                  },
                  true
                );
                resolve(retryRes);
              } catch (retryErr) {
                reject(retryErr);
              }
            },
            reject: (err: any) => reject(err),
          });
        });
      }
    }

    let responseData: any = null;
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.includes('application/json')) {
      responseData = await response.json();
    } else {
      responseData = await response.text();
    }

    if (!response.ok) {
      let rawError =
        (typeof responseData === 'object' &&
          (responseData?.detail ||
            responseData?.message ||
            (Array.isArray(responseData?.non_field_errors)
              ? responseData.non_field_errors[0]
              : null) ||
            Object.values(responseData || {})[0])) ||
        `HTTP Error ${response.status}`;

      if (Array.isArray(rawError) && rawError.length > 0) {
        rawError = rawError[0];
      }

      const errorMessage = typeof rawError === 'string' ? rawError : JSON.stringify(rawError);

      throw new ApiError(response.status, errorMessage, responseData);
    }

    return responseData as T;
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    if (__DEV__) {
      console.warn(`[API] Network error for ${config.method || 'GET'} ${url}:`, err?.message || err);
    }
    throw new ApiError(0, err.message || 'Network request failed. Please check connection.', err);
  }
}
