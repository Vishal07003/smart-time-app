export interface User {
  id: string;
  username: string;
  email: string;
  first_name?: string;
  last_name?: string;
  phone?: string;
  role: 'STUDENT' | 'TEACHER' | 'STAFF' | string;
  email_verified: boolean;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuthTokens {
  access: string;
  refresh: string;
}

export interface LoginResponse {
  success: boolean;
  message: string;
  user: User;
  tokens: AuthTokens;
}

export interface RegisterResponse {
  success: boolean;
  message: string;
  user: User;
}

export interface BaseApiResponse {
  success: boolean;
  message?: string;
  detail?: string;
}

export interface Program {
  id: string;
  name: string;
  code: string;
  department?: string;
  department_name?: string;
  duration_years?: number;
}

export interface Semester {
  id: string;
  program?: string;
  program_name?: string;
  program_code?: string;
  number: number;
  academic_year: string;
}

export interface Division {
  id: string;
  name: string;
  semester?: string;
  semester_number?: number;
  program_code?: string;
  academic_year?: string;
}

export interface Batch {
  id: string;
  name: string;
  division?: string;
}

export interface StudentProfile {
  id: string;
  student_code?: string;
  roll_number: string;
  enrollment_number?: string;
  admission_year?: number;
  current_semester?: number;
  division?: Division | string | null;
  division_name?: string;
  batch?: Batch | string | null;
  batch_name?: string;
  semester_id?: string;
  semester_number?: number;
  program_id?: string;
  program_name?: string;
  program_code?: string;
  status?: string;
  user: User;
  created_at?: string;
  updated_at?: string;
}

export interface SubjectInfo {
  id: string;
  name: string;
  code: string;
}

export interface ClassroomInfo {
  id: string;
  name: string;
  building: string;
  room_number: string;
}

export interface LaboratoryInfo {
  id: string;
  name: string;
  building: string;
  lab_number: string;
}

export interface TimetableSlotInfo {
  id: string;
  day: 'MONDAY' | 'TUESDAY' | 'WEDNESDAY' | 'THURSDAY' | 'FRIDAY' | 'SATURDAY' | string;
  start_time: string;
  end_time: string;
  session_type: 'THEORY' | 'PRACTICAL' | 'TUTORIAL' | string;
  status: 'SCHEDULED' | 'RESCHEDULED' | 'CANCELLED' | 'COMPLETED' | string;
  subject?: SubjectInfo | null;
  teacher_name?: string | null;
  division?: Division | null;
  batch?: Batch | null;
  classroom?: ClassroomInfo | null;
  laboratory?: LaboratoryInfo | null;
  timetable?: {
    id: string;
    academic_year: string;
    version: number;
    status: string;
  } | null;
}

export interface NotificationItem {
  id: string;
  title: string;
  message: string;
  notification_type: string;
  is_read: boolean;
  created_at: string;
  read_at?: string | null;
}

export interface RescheduledClassItem {
  id: string;
  status: string;
  original_slot?: TimetableSlotInfo | null;
  new_day: string;
  new_start_time: string;
  new_end_time: string;
  new_teacher_name?: string | null;
  new_room?: string | null;
  reason?: string;
  created_at: string;
}

export interface ChangeLogItem {
  id: string;
  action: string;
  timetable_id: string;
  slot_id?: string | null;
  subject?: string | null;
  reason?: string;
  old_data?: any;
  new_data?: any;
  created_at: string;
}

export interface StudentDashboardSummary {
  today_classes_count: number;
  current_class: TimetableSlotInfo | null;
  upcoming_classes_count: number;
  completed_classes_count: number;
  unread_notifications: number;
  today_rescheduled_classes_count: number;
}

export interface StudentDashboardData {
  summary: StudentDashboardSummary;
  today: {
    day: string;
    date: string;
    current_time: string;
    classes: TimetableSlotInfo[];
    current: TimetableSlotInfo[];
    upcoming: TimetableSlotInfo[];
    completed: TimetableSlotInfo[];
  };
  weekly_timetable: TimetableSlotInfo[];
  rescheduled_classes: RescheduledClassItem[];
  notifications: {
    unread_count: number;
    items: NotificationItem[];
  };
  recent_changes: ChangeLogItem[];
}

export interface ExaminationInfo {
  id: string;
  name: string;
  exam_type: string;
  semester: string;
  semester_number: number;
  program_code: string;
  academic_year: string;
  start_date: string;
  end_date: string;
  status: string;
}

export interface ExamScheduleInfo {
  id: string;
  examination: string;
  examination_name: string;
  subject: string;
  subject_code: string;
  subject_name: string;
  exam_date: string;
  start_time: string;
  end_time: string;
  classroom_name?: string | null;
  laboratory_name?: string | null;
  max_marks: number;
  passing_marks: number;
}

export interface SubjectMarkResult {
  mark_id: string;
  subject_code: string;
  subject_name: string;
  marks_obtained: number;
  max_marks: number;
  passing_marks: number;
  is_absent: boolean;
  grade: string;
  is_pass: boolean;
}

export interface PublishedExamResult {
  examination_id: string;
  examination_name: string;
  exam_type: string;
  semester_number: number;
  academic_year: string;
  subjects: SubjectMarkResult[];
  total_obtained: number;
  total_max: number;
  percentage: number;
  result_status: 'PASS' | 'FAIL' | string;
}
