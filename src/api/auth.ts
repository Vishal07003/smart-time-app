import { apiClient } from './client';
import { storage } from '../storage';
import {
  BaseApiResponse,
  Division,
  LoginResponse,
  Program,
  RegisterResponse,
  Semester,
  StudentProfile,
  User,
} from '../types';

export const authApi = {
  /**
   * Authenticate student with email/username and password
   */
  async login(identifier: string, password: string): Promise<LoginResponse> {
    const data = await apiClient<LoginResponse>('/api/v1/auth/login/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify({
        identifier,
        password,
      }),
    });

    if (data.tokens) {
      await storage.saveTokens(data.tokens);
    }
    if (data.user) {
      await storage.setUser(data.user);
    }

    return data;
  },

  /**
   * Register a new student account
   */
  async register(
    username: string,
    email: string,
    password: string,
    confirmPassword: string,
    fullName?: string
  ): Promise<RegisterResponse> {
    const body: Record<string, string> = {
      username,
      email,
      password,
      confirm_password: confirmPassword,
    };
    if (fullName && fullName.trim()) {
      body.full_name = fullName.trim();
    }
    return apiClient<RegisterResponse>('/api/v1/auth/student-register/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify(body),
    });
  },

  /**
   * Verify student email using 6-digit OTP
   */
  async verifyEmail(
    email: string,
    otp: string
  ): Promise<BaseApiResponse & { user?: User; tokens?: { access: string; refresh: string } }> {
    const data = await apiClient<
      BaseApiResponse & { user?: User; tokens?: { access: string; refresh: string } }
    >('/api/v1/auth/student-verify-email/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify({
        email,
        otp,
      }),
    });

    if (data.tokens) {
      await storage.saveTokens(data.tokens);
    }
    if (data.user) {
      await storage.setUser(data.user);
    }

    return data;
  },

  /**
   * Resend 6-digit OTP verification code
   */
  async resendOtp(email: string): Promise<BaseApiResponse> {
    return apiClient<BaseApiResponse>('/api/v1/auth/student-resend-otp/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify({
        email,
      }),
    });
  },

  /**
   * Get current authenticated user details
   */
  async getMe(): Promise<{ user: User }> {
    return apiClient<{ user: User }>('/api/v1/auth/me/', {
      method: 'GET',
      requiresAuth: true,
    });
  },

  /**
   * Update current authenticated user details (first_name, last_name, phone)
   */
  async updateMe(data: {
    first_name?: string;
    last_name?: string;
    phone?: string;
  }): Promise<{ success: boolean; user: User }> {
    return apiClient<{ success: boolean; user: User }>('/api/v1/auth/me/', {
      method: 'PATCH',
      requiresAuth: true,
      body: JSON.stringify(data),
    });
  },

  /**
   * Get student's academic profile (roll number, division, batch, etc.)
   * If profile does not exist (404), returns null instead of throwing an error.
   */
  async getStudentProfile(): Promise<{ success: boolean; student: StudentProfile | null }> {
    try {
      return await apiClient<{ success: boolean; student: StudentProfile }>('/api/v1/students/me/', {
        method: 'GET',
        requiresAuth: true,
      });
    } catch (err: any) {
      if (err?.status === 404) {
        return { success: false, student: null };
      }
      throw err;
    }
  },

  /**
   * Create student profile for self-registered student
   */
  async createStudentProfile(data: {
    roll_number: string;
    student_code: string;
    division: string;
    batch?: string | null;
    admission_year?: number;
    first_name?: string;
    last_name?: string;
    phone?: string;
  }): Promise<{ success: boolean; message: string; student: StudentProfile }> {
    return apiClient<{ success: boolean; message: string; student: StudentProfile }>(
      '/api/v1/students/me/',
      {
        method: 'POST',
        requiresAuth: true,
        body: JSON.stringify(data),
      }
    );
  },

  /**
   * Fetch available academic programs from master data
   */
  async getPrograms(): Promise<Program[]> {
    const res = await apiClient<any>('/api/v1/programs/', {
      method: 'GET',
      requiresAuth: true,
    });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.results)) return res.results;
    if (res && Array.isArray(res.programs)) return res.programs;
    return [];
  },

  /**
   * Fetch semesters optionally filtered by program
   */
  async getSemesters(programId?: string): Promise<Semester[]> {
    const url = programId ? `/api/v1/semesters/?program=${programId}` : '/api/v1/semesters/';
    const res = await apiClient<any>(url, {
      method: 'GET',
      requiresAuth: true,
    });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.results)) return res.results;
    if (res && Array.isArray(res.semesters)) return res.semesters;
    return [];
  },

  /**
   * Fetch available divisions optionally filtered by semester
   */
  async getDivisions(semesterId?: string): Promise<Division[]> {
    const url = semesterId ? `/api/v1/divisions/?semester=${semesterId}` : '/api/v1/divisions/';
    const res = await apiClient<any>(url, {
      method: 'GET',
      requiresAuth: true,
    });
    if (Array.isArray(res)) return res;
    if (res && Array.isArray(res.results)) return res.results;
    if (res && Array.isArray(res.divisions)) return res.divisions;
    return [];
  },

  /**
   * Update student personal & academic profile details
   */
  async updateStudentProfile(data: {
    first_name?: string;
    last_name?: string;
    phone?: string;
    student_code?: string;
    roll_number?: string;
    division?: string;
    admission_year?: number;
  }): Promise<{ success: boolean; student: StudentProfile }> {
    return apiClient<{ success: boolean; student: StudentProfile }>('/api/v1/students/me/', {
      method: 'PATCH',
      requiresAuth: true,
      body: JSON.stringify(data),
    });
  },

  /**
   * Request a password reset email (generic anti-enumeration response)
   */
  async forgotPassword(email: string): Promise<BaseApiResponse> {
    return apiClient<BaseApiResponse>('/api/v1/auth/forgot-password/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify({ email }),
    });
  },

  /**
   * Verify 6-digit password reset OTP and obtain transient single-use reset_token
   */
  async verifyPasswordResetOtp(
    email: string,
    otp: string
  ): Promise<BaseApiResponse & { reset_token?: string }> {
    return apiClient<BaseApiResponse & { reset_token?: string }>(
      '/api/v1/auth/verify-password-reset-otp/',
      {
        method: 'POST',
        requiresAuth: false,
        body: JSON.stringify({ email, otp }),
      }
    );
  },

  /**
   * Complete password reset using verified single-use reset_token
   */
  async resetPasswordWithToken(
    resetToken: string,
    newPassword: string,
    confirmPassword: string
  ): Promise<BaseApiResponse> {
    return apiClient<BaseApiResponse>('/api/v1/auth/reset-password/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify({
        reset_token: resetToken,
        new_password: newPassword,
        confirm_password: confirmPassword,
      }),
    });
  },

  /**
   * Logout user and invalidate refresh token
   */
  async logout(): Promise<void> {
    try {
      const refreshToken = await storage.getRefreshToken();
      if (refreshToken) {
        await apiClient('/api/v1/auth/logout/', {
          method: 'POST',
          requiresAuth: true,
          body: JSON.stringify({ refresh: refreshToken }),
        });
      }
    } catch (e) {
      console.warn('Logout API warning (clearing local session anyway):', e);
    } finally {
      await storage.clearAuth();
    }
  },
};
