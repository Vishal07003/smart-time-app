import { apiClient } from '../api/client';

export type AttendanceStatus = 'PRESENT' | 'ABSENT';

export interface AttendanceStudent {
  id: string;
  student_code: string;
  roll_number: string;
  full_name: string;
}

export interface SlotStudentsResponse {
  slot: {
    id: string;
    subject_name: string;
    division_name: string;
    start_time: string;
    end_time: string;
  };
  date: string;
  already_submitted: boolean;
  session_id: string | null;
  students: AttendanceStudent[];
}

export interface AttendanceSessionItem {
  id: string;
  timetable_slot: string;
  subject_name: string;
  division_name: string;
  date: string;
  present_count: number;
  absent_count: number;
  submitted_at: string;
}

export const teacherAttendanceService = {
  async getSlotStudents(slotId: string, date?: string): Promise<SlotStudentsResponse> {
    const query = date ? `?date=${encodeURIComponent(date)}` : '';
    return apiClient<SlotStudentsResponse>(
      `/api/v1/teacher/attendance/slots/${encodeURIComponent(slotId)}/students/${query}`,
      {
        method: 'GET',
        requiresAuth: true,
      }
    );
  },

  async submitAttendance(payload: {
    timetable_slot: string;
    date: string;
    records: Array<{ student: string; status: AttendanceStatus }>;
  }): Promise<{ success: boolean; session: AttendanceSessionItem }> {
    return apiClient<{ success: boolean; session: AttendanceSessionItem }>(
      '/api/v1/teacher/attendance/submit/',
      {
        method: 'POST',
        requiresAuth: true,
        body: JSON.stringify(payload),
      }
    );
  },

  async getSessions(): Promise<{ sessions: AttendanceSessionItem[] }> {
    return apiClient<{ sessions: AttendanceSessionItem[] }>(
      '/api/v1/teacher/attendance/sessions/',
      {
        method: 'GET',
        requiresAuth: true,
      }
    );
  },
};
