import { apiClient } from '../api/client';
import { StudentDashboardData, TimetableSlotInfo } from '../types';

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
      batch:
        raw.batch && typeof raw.batch === 'object'
          ? raw.batch
          : raw.batch_name
          ? {
              id: String(raw.batch || ''),
              name: raw.batch_name,
            }
          : null,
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
};

