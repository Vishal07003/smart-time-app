import { apiClient } from '../api/client';

export interface TeacherClassSlot {
  id: string;
  day: string;
  start_time: string;
  end_time: string;
  session_type: string;
  status?: string;
  subject?: { id: string; name: string; code: string } | null;
  division?: { id: string; name: string } | null;
  classroom?: { id: string; room_number: string; building?: string } | null;
  laboratory?: { id: string; lab_number: string; name?: string } | null;
}

export interface TeacherNotificationItem {
  id: string;
  title: string;
  message: string;
  is_read: boolean;
  created_at: string;
}

export interface TeacherSubstituteItem {
  id: string;
  role: 'SUBSTITUTE' | 'ABSENT';
  timetable_slot: {
    id: string;
    day: string;
    start_time: string;
    end_time: string;
    subject: string | null;
    division: string | null;
    room: string | null;
  } | null;
  reason: string | null;
  status: string;
  assigned_at: string | null;
}

export interface TeacherLeaveItem {
  id: string;
  start_date: string;
  end_date: string;
  reason: string;
  status: string;
  created_at: string;
}

export interface TeacherAssignmentsResponse {
  subjects: Array<{ id: string; code: string; name: string; program: string }>;
  divisions: Array<{
    id: string;
    name: string;
    semester_id: string;
    semester_number: number;
    academic_year: string;
  }>;
}

export interface TeacherDashboardResponse {
  summary: {
    today_classes_count: number;
    current_class: TeacherClassSlot | null;
    upcoming_classes_count: number;
    completed_classes_count: number;
    unread_notifications: number;
  };
  today: {
    day: string;
    date: string;
    classes: TeacherClassSlot[];
  };
  weekly_timetable: TeacherClassSlot[];
  substitute_classes?: TeacherSubstituteItem[];
  notifications: {
    unread_count: number;
    items: TeacherNotificationItem[];
  };
}

export function formatTeacherRoom(slot: TeacherClassSlot): string {
  if (slot.laboratory) {
    return `Lab ${slot.laboratory.lab_number || slot.laboratory.name || ''}`.trim();
  }
  if (slot.classroom) {
    return `Room ${slot.classroom.room_number}`;
  }
  return 'TBA';
}

export const teacherTimetableService = {
  async getDashboard(): Promise<TeacherDashboardResponse> {
    return apiClient<TeacherDashboardResponse>('/api/v1/teacher/dashboard/', {
      method: 'GET',
      requiresAuth: true,
    });
  },
  async getLeaves(): Promise<TeacherLeaveItem[]> {
    const res = await apiClient<TeacherLeaveItem[] | { results: TeacherLeaveItem[] }>(
      '/api/v1/teacher-leaves/',
      { method: 'GET', requiresAuth: true }
    );
    return Array.isArray(res) ? res : res?.results || [];
  },
  async createLeave(payload: {
    start_date: string;
    end_date: string;
    reason: string;
  }): Promise<TeacherLeaveItem> {
    return apiClient<TeacherLeaveItem>('/api/v1/teacher-leaves/', {
      method: 'POST',
      body: JSON.stringify(payload),
      requiresAuth: true,
    });
  },
  async getAssignments(): Promise<TeacherAssignmentsResponse> {
    return apiClient<TeacherAssignmentsResponse>('/api/v1/teacher/assignments/', {
      method: 'GET',
      requiresAuth: true,
    });
  },
};
