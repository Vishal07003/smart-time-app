import React, { createContext, useContext, useEffect, useState } from 'react';
import { setOnSessionExpired } from '../api/client';
import { authApi } from '../api/auth';
import { notificationService } from './notificationService';
import { storage } from '../storage';
import { StudentProfile, User } from '../types';


export interface CompleteProfileData {
  roll_number: string;
  student_code: string;
  division: string;
  batch?: string | null;
  admission_year?: number;
  first_name?: string;
  last_name?: string;
  phone?: string;
}

interface AuthContextType {
  user: User | null;
  studentProfile: StudentProfile | null;
  isProfileCompleted: boolean;
  isLoading: boolean;
  isInitializingAuth: boolean;
  isAuthenticated: boolean;
  login: (identifier: string, password: string) => Promise<void>;
  completeSession: (user: User, tokens: { access: string; refresh: string }) => Promise<void>;
  logout: () => Promise<void>;
  completeProfile: (data: CompleteProfileData) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  studentProfile: null,
  isProfileCompleted: false,
  isLoading: true,
  isInitializingAuth: true,
  isAuthenticated: false,
  login: async () => {},
  completeSession: async () => {},
  logout: async () => {},
  completeProfile: async () => {},
  refreshProfile: async () => {},
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [isProfileCompleted, setIsProfileCompleted] = useState<boolean>(false);
  const [isInitializingAuth, setIsInitializingAuth] = useState<boolean>(true);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Helper to determine whether profile has the necessary academic details:
  // Must have student profile ID, non-empty roll_number, and division
  const checkProfileCompleteness = (s: StudentProfile | null): boolean => {
    if (!s) return false;
    const hasId = Boolean(s.id);
    const hasRoll = Boolean(s.roll_number && s.roll_number.toString().trim().length > 0);
    const hasDivision = Boolean(s.division);
    return hasId && hasRoll && hasDivision;
  };

  const refreshProfile = async () => {
    try {
      // 1. Fetch updated student profile from GET /api/v1/students/me/
      const profileRes = await authApi.getStudentProfile();
      if (profileRes.success && profileRes.student) {
        setStudentProfile(profileRes.student);
        const isDone = checkProfileCompleteness(profileRes.student);
        setIsProfileCompleted(isDone);
        await storage.setStudentProfile(profileRes.student);
        await storage.setProfileCompleted(isDone);
        if (profileRes.student.user) {
          setUser(profileRes.student.user);
          await storage.setUser(profileRes.student.user);
        }
      } else {
        // Profile does not exist (404)
        setStudentProfile(null);
        setIsProfileCompleted(false);
        await storage.setStudentProfile(null);
        await storage.setProfileCompleted(false);
      }

      // 2. Fetch fresh user account data
      try {
        const meRes = await authApi.getMe();
        if (meRes?.user) {
          setUser(meRes.user);
          await storage.setUser(meRes.user);
        }
      } catch (meErr) {
        console.log('User info refresh info:', meErr);
      }
    } catch (e: any) {
      console.log('Profile refresh info:', e);
      // If 404, explicitly clear profile state
      if (e?.status === 404) {
        setStudentProfile(null);
        setIsProfileCompleted(false);
        await storage.setStudentProfile(null);
        await storage.setProfileCompleted(false);
      }
    }
  };

  useEffect(() => {
    const bootstrap = async () => {
      try {
        const token = await storage.getAccessToken();
        const savedUser = await storage.getUser();
        const cachedProfile = await storage.getStudentProfile<StudentProfile>();

        if (token && savedUser) {
          setUser(savedUser);

          // Seed with cached profile if valid so UI does not flicker
          if (cachedProfile) {
            setStudentProfile(cachedProfile);
            const cachedIsDone = checkProfileCompleteness(cachedProfile);
            setIsProfileCompleted(cachedIsDone);
          }

          // Only fetch student academic profile when the authenticated user is a STUDENT.
          // Calling GET /api/v1/students/me/ for TEACHER/STAFF correctly returns HTTP 403.
          if (savedUser.role !== 'STUDENT') {
            setStudentProfile(null);
            setIsProfileCompleted(false);
          } else try {
            const profileRes = await authApi.getStudentProfile();
            const student = profileRes.student || null;

            if (profileRes.success && student) {
              setStudentProfile(student);
              const isDone = checkProfileCompleteness(student);
              setIsProfileCompleted(isDone);
              await storage.setStudentProfile(student);
              await storage.setProfileCompleted(isDone);
              if (student.user) {
                setUser(student.user);
                await storage.setUser(student.user);
              }
            } else {
              // 404 response: profile does not exist
              setStudentProfile(null);
              setIsProfileCompleted(false);
              await storage.setStudentProfile(null);
              await storage.setProfileCompleted(false);
            }
          } catch (profileErr: any) {
            console.log('Initial profile fetch info:', profileErr);
            if (profileErr?.status === 404) {
              // Profile definitely does not exist on server
              setStudentProfile(null);
              setIsProfileCompleted(false);
              await storage.setStudentProfile(null);
              await storage.setProfileCompleted(false);
            } else if (cachedProfile) {
              // Network error / timeout: maintain cached profile state
              const isDone = checkProfileCompleteness(cachedProfile);
              setStudentProfile(cachedProfile);
              setIsProfileCompleted(isDone);
            } else {
              // No cached profile and request failed
              const storedCompleted = await storage.getProfileCompleted();
              setIsProfileCompleted(storedCompleted);
            }
          }
        } else {
          // No active session
          setUser(null);
          setStudentProfile(null);
          setIsProfileCompleted(false);
        }
      } catch (e) {
        console.error('Auth bootstrap failed', e);
      } finally {
        setIsInitializingAuth(false);
        setIsLoading(false);
      }
    };

    bootstrap();
  }, []);

  // Listen for session expiration from API client
  useEffect(() => {
    setOnSessionExpired(async () => {
      setUser(null);
      setStudentProfile(null);
      setIsProfileCompleted(false);
      try {
        await notificationService.unregister();
      } catch (err) {
        console.log('Error unregistering notifications on session expiry:', err);
      }
    });

    return () => {
      setOnSessionExpired(null);
    };
  }, []);

  // Initialize notifications whenever authenticated
  useEffect(() => {
    if (user && !isLoading) {
      notificationService.init(true);
    }
  }, [user, isLoading]);

  const hydrateStudentProfile = async (loggedUser: User) => {
    if (loggedUser.role !== 'STUDENT') {
      setStudentProfile(null);
      setIsProfileCompleted(false);
      await storage.setStudentProfile(null);
      await storage.setProfileCompleted(false);
      return;
    }

    let student: StudentProfile | null = null;
    let profileConfirmedMissing = false;
    try {
      const profileRes = await authApi.getStudentProfile();
      student = profileRes.student || null;
      if (student) {
        setStudentProfile(student);
        await storage.setStudentProfile(student);
        if (student.user) {
          setUser(student.user);
          await storage.setUser(student.user);
        }
      } else {
        profileConfirmedMissing = true;
        setStudentProfile(null);
        await storage.setStudentProfile(null);
      }
    } catch (e: any) {
      if (e?.status === 404) {
        profileConfirmedMissing = true;
        setStudentProfile(null);
        await storage.setStudentProfile(null);
      } else {
        console.warn('Student profile lookup failed (keeping authenticated):', e?.status || 'network');
      }
    }

    if (student) {
      const isDone = checkProfileCompleteness(student);
      setIsProfileCompleted(isDone);
      await storage.setProfileCompleted(isDone);
    } else if (profileConfirmedMissing) {
      setIsProfileCompleted(false);
      await storage.setProfileCompleted(false);
    } else {
      setIsProfileCompleted(true);
    }
  };

  const login = async (identifier: string, password: string) => {
    const res = await authApi.login(identifier, password);
    const loggedUser = res.user;
    setUser(loggedUser);
    await hydrateStudentProfile(loggedUser);
  };

  const completeSession = async (
    loggedUser: User,
    tokens: { access: string; refresh: string }
  ) => {
    await storage.saveTokens(tokens);
    await storage.setUser(loggedUser);
    setUser(loggedUser);
    await hydrateStudentProfile(loggedUser);
  };

  const completeProfile = async (data: CompleteProfileData) => {
    // If student profile already exists, update it via PATCH; otherwise create via POST
    const payload = {
      roll_number: data.roll_number,
      student_code: data.student_code,
      division: data.division,
      admission_year: data.admission_year,
      first_name: data.first_name,
      last_name: data.last_name,
      phone: data.phone,
    };

    let updatedProfile: StudentProfile | null = null;
    if (studentProfile && studentProfile.id) {
      const res = await authApi.updateStudentProfile(payload);
      updatedProfile = res.student;
    } else {
      try {
        const res = await authApi.createStudentProfile(payload);
        updatedProfile = res.student;
      } catch (err: any) {
        const msg = String(err?.message || '').toLowerCase();
        // If backend reports profile already exists (e.g. Staff-created or stale client state),
        // fetch and adopt the existing profile instead of failing with a raw duplicate error.
        if (msg.includes('already exists')) {
          const existingRes = await authApi.getStudentProfile();
          if (existingRes.success && existingRes.student) {
            updatedProfile = existingRes.student;
          } else {
            throw err;
          }
        } else {
          throw err;
        }
      }
    }

    // Update local user and studentProfile state immediately
    if (updatedProfile) {
      setStudentProfile(updatedProfile);
      await storage.setStudentProfile(updatedProfile);
      if (updatedProfile.user) {
        setUser(updatedProfile.user);
        await storage.setUser(updatedProfile.user);
      }
    }

    // Mark profile as completed
    const isDone = checkProfileCompleteness(updatedProfile);
    setIsProfileCompleted(isDone);
    await storage.setProfileCompleted(isDone);
  };

  const logout = async () => {
    try {
      await notificationService.unregister();
    } catch (e) {
      console.log('Error unregistering notifications on logout:', e);
    }

    try {
      await authApi.logout();
    } catch (e) {
      console.log('Error during logout api call:', e);
    } finally {
      setUser(null);
      setStudentProfile(null);
      setIsProfileCompleted(false);
      await storage.clearAuth();
    }
  };


  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        isProfileCompleted,
        isLoading,
        isInitializingAuth,
        isAuthenticated: !!user,
        login,
        completeSession,
        logout,
        completeProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);

