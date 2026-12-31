import { apiClient, ApiError, getBaseUrl } from '../api/client';
import { storage } from '../storage';
import {
  ExaminationInfo,
  ExamScheduleInfo,
  PublishedExamResult,
  StudentDashboardData,
  TimetableSlotInfo,
} from '../types';

export const timetableService = {
  /**
   * Fetch complete student dashboard data
   * Aggregates today's schedule, weekly timetable, rescheduled classes, and notifications
   */
  async getDashboardData(): Promise<StudentDashboardData> {
    return apiClient<StudentDashboardData>('/api/v1/student/dashboard/', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  /**
   * Fetch complete timetable slot details by ID
   */
  async getSlotById(slotId: string): Promise<TimetableSlotInfo> {
    const cleanId = typeof slotId === 'string' ? slotId.trim() : '';
    if (!cleanId) {
      throw new Error('Invalid timetable slot ID.');
    }
    const raw = await apiClient<any>(
      `/api/v1/timetable-slots/${encodeURIComponent(cleanId)}/`,
      {
        method: 'GET',
        requiresAuth: true,
      }
    );

    return {
      id: String(raw.id),
      day: raw.day,
      start_time: String(raw.start_time || '').slice(0, 5),
      end_time: String(raw.end_time || '').slice(0, 5),
      session_type: raw.session_type,
      status: raw.status,
      teacher_name: raw.teacher_name || undefined,
      subject:
        raw.subject && typeof raw.subject === 'object'
          ? raw.subject
          : raw.subject_name || raw.subject_code
          ? {
              id: String(raw.subject || ''),
              name: raw.subject_name || '',
              code: raw.subject_code || '',
            }
          : undefined,
      division:
        raw.division && typeof raw.division === 'object'
          ? raw.division
          : raw.division_name
          ? {
              id: String(raw.division || ''),
              name: raw.division_name,
            }
          : undefined,
      classroom:
        raw.classroom && typeof raw.classroom === 'object'
          ? raw.classroom
          : raw.classroom_name
          ? {
              id: String(raw.classroom || ''),
              name: raw.classroom_name,
              building: '',
              room_number: raw.classroom_name,
            }
          : null,
      laboratory:
        raw.laboratory && typeof raw.laboratory === 'object'
          ? raw.laboratory
          : raw.laboratory_name
          ? {
              id: String(raw.laboratory || ''),
              name: raw.laboratory_name,
              building: '',
              lab_number: raw.laboratory_name,
            }
          : null,
    };
  },

  /**
   * Mark a notification as read
   */
  async markNotificationRead(notificationId: string): Promise<any> {
    return apiClient(`/api/v1/notifications/${notificationId}/read/`, {
      method: 'POST',
      requiresAuth: true,
    });
  },

  async markAllNotificationsRead(): Promise<{ updated: number }> {
    return apiClient<{ updated: number }>('/api/v1/notifications/mark-all-read/', {
      method: 'POST',
      requiresAuth: true,
    });
  },

  async deleteNotification(notificationId: string): Promise<void> {
    await apiClient(`/api/v1/notifications/${encodeURIComponent(notificationId)}/`, {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  async clearAllNotifications(): Promise<{ deleted: number }> {
    return apiClient<{ deleted: number }>('/api/v1/notifications/clear-all/', {
      method: 'DELETE',
      requiresAuth: true,
    });
  },

  /**
   * Fetch all notifications for the current authenticated student
   */
  async getNotifications(isRead?: boolean): Promise<{ results: any[] } | any[]> {
    const query = typeof isRead === 'boolean' ? `?is_read=${isRead}` : '';
    return apiClient(`/api/v1/notifications/${query}`, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  /**
   * Register or update FCM device token with backend
   */
  async registerFCMDevice(token: string, deviceId?: string): Promise<{ success: boolean }> {
    return apiClient('/api/v1/notifications/devices/', {
      method: 'POST',
      requiresAuth: true,
      body: JSON.stringify({
        registration_token: token,
        device_type: 'ANDROID',
        device_id: deviceId || undefined,
      }),
    });
  },

  /**
   * Unregister FCM device token from backend on logout
   */
  async unregisterFCMDevice(token: string): Promise<{ success: boolean }> {
    return apiClient('/api/v1/notifications/devices/unregister/', {
      method: 'POST',
      requiresAuth: true,
      body: JSON.stringify({
        registration_token: token,
      }),
    });
  },

  async getExaminations(): Promise<ExaminationInfo[]> {
    const res = await apiClient<any>('/api/v1/examinations/', {
      method: 'GET',
      requiresAuth: true,
    });
    return Array.isArray(res) ? res : res?.results || [];
  },

  async getExamSchedules(examinationId: string): Promise<ExamScheduleInfo[]> {
    const res = await apiClient<any>(
      `/api/v1/exam-schedules/?examination=${encodeURIComponent(examinationId)}`,
      {
        method: 'GET',
        requiresAuth: true,
      }
    );
    return Array.isArray(res) ? res : res?.results || [];
  },

  async getPublishedResults(): Promise<PublishedExamResult[]> {
    const res = await apiClient<{ results: PublishedExamResult[] }>(
      '/api/v1/student/results/',
      {
        method: 'GET',
        requiresAuth: true,
      }
    );
    return res?.results || [];
  },

  async getMarksheetPdfUrl(examinationId: string): Promise<string> {
    const baseUrl = await getBaseUrl();
    return `${baseUrl}/api/v1/student/marksheets/${encodeURIComponent(examinationId)}/pdf/`;
  },

  async downloadMarksheetPdf(
    examinationId: string,
    isRetry: boolean = false
  ): Promise<{ sizeBytes: number; contentType: string; filename: string; filePath?: string }> {
    const cleanId = typeof examinationId === 'string' ? examinationId.trim() : '';
    if (!cleanId) {
      throw new ApiError(400, 'Invalid examination ID.');
    }

    const baseUrl = await getBaseUrl();
    const url = `${baseUrl}/api/v1/student/marksheets/${encodeURIComponent(cleanId)}/pdf/`;
    const accessToken = await storage.getAccessToken();

    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/pdf',
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
      },
    });

    if (response.status === 401 && !isRetry) {
      const refreshToken = await storage.getRefreshToken();
      if (refreshToken) {
        const refreshRes = await fetch(`${baseUrl}/api/v1/auth/refresh/`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
          body: JSON.stringify({ refresh: refreshToken }),
        });
        if (refreshRes.ok) {
          const refreshData = await refreshRes.json();
          if (refreshData?.access) {
            await storage.setAccessToken(refreshData.access);
            if (refreshData.refresh) {
              await storage.setRefreshToken(refreshData.refresh);
            }
            return this.downloadMarksheetPdf(cleanId, true);
          }
        }
      }
      throw new ApiError(401, 'Session expired. Please log in again.');
    }

    if (!response.ok) {
      throw new ApiError(response.status, 'Unable to download marksheet PDF.');
    }

    const contentType = response.headers.get('content-type') || 'application/pdf';
    const buf = await response.arrayBuffer();
    const filename = `marksheet_${cleanId.slice(0, 8)}.pdf`;
    let filePath: string | undefined;

    try {
      const ReactNativeBlobUtil = require('react-native-blob-util').default;
      if (ReactNativeBlobUtil?.fs?.dirs?.DocumentDir && ReactNativeBlobUtil?.fs?.writeFile) {
        const bytes = new Uint8Array(buf);
        let binary = '';
        for (let i = 0; i < bytes.byteLength; i += 1) {
          binary += String.fromCharCode(bytes[i]);
        }
        const btoaFn = (globalThis as any)?.btoa;
        const BufferCls = (globalThis as any)?.Buffer;
        const base64Data =
          typeof btoaFn === 'function'
            ? btoaFn(binary)
            : typeof BufferCls?.from === 'function'
              ? BufferCls.from(bytes).toString('base64')
              : '';
        filePath = `${ReactNativeBlobUtil.fs.dirs.DocumentDir}/${filename}`;
        await ReactNativeBlobUtil.fs.writeFile(filePath, base64Data, 'base64');
      }
    } catch {
      // Fallback: if native FS is unavailable in test/non-native env, still return metadata.
    }

    return {
      sizeBytes: buf.byteLength,
      contentType,
      filename,
      filePath,
    };
  },
};

