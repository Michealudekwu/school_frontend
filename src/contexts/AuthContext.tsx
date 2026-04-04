// ============================================
// Auth Context - Global Authentication State
// ============================================

import React, { createContext, useState, useEffect, useCallback } from 'react';
import type { User, UserRole, Student, Teacher } from '@/types';
import { authApi, getToken, setTokens, setUserData, getUserData, clearToken } from '@/api/client';
import { toast } from 'sonner';

/** Map API/user payloads to a known role so sidebar `hasRole` checks never miss (e.g. casing). */
function normalizeRole(r: string | undefined | null): UserRole {
  const v = String(r ?? '')
    .toLowerCase()
    .trim();
  if (v === 'student' || v === 'teacher' || v === 'admin') return v;
  return 'student'; // kept as last-resort; profileToUser no longer relies on this
}

// ============================================
// Context Types
// ============================================

export interface AuthContextType {
  user: User | null;
  studentProfile: Student | null;
  teacherProfile: Teacher | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (username: string, password: string) => Promise<User>;
  registerStudent: (data: {
    user: {
      username: string;
      password: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    matric_number: string;
    department_name: string;
    level_name: string;
  }) => Promise<void>;
  registerTeacher: (data: {
    user: {
      username: string;
      password: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    staff_id: string;
    department_name: string;
    level_name: string[];
  }) => Promise<void>;
  registerAdmin: (data: {
    username: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }) => Promise<void>;
  logout: () => void;
  updateProfile: (data: { first_name?: string; last_name?: string; email?: string }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

export const AuthContext = createContext<AuthContextType | undefined>(undefined);

function profileToUser(profile: Student | Teacher): User {
  const u = profile.user;
  // Use the profile shape as the authoritative role source.
  // The backend may omit or miscapitalise `user.role`, so we don't rely on it.
  const role: UserRole = 'matric_number' in profile ? 'student' : 'teacher';
  return {
    id: u.id,
    username: u.username,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    role,
  };
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [studentProfile, setStudentProfile] = useState<Student | null>(null);
  const [teacherProfile, setTeacherProfile] = useState<Teacher | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const isAuthenticated = !!user && !!getToken();

  const fetchCurrentUser = useCallback(async () => {
    try {
      const token = getToken();
      if (!token) {
        setIsLoading(false);
        return;
      }

      try {
        const profile = await authApi.getCurrentUser();
        setUser(profileToUser(profile));

        if ('matric_number' in profile) {
          setStudentProfile(profile);
          setTeacherProfile(null);
        } else {
          setTeacherProfile(profile);
          setStudentProfile(null);
        }

        const u = profile.user;
        setUserData(u.id, u.username);
      } catch {
        // /users/me/ only serves student/teacher profiles.
        // Admins will always land here — restore from localStorage if we have it.
        const { userId, username } = getUserData();
        const savedRole = localStorage.getItem('aesa_role') as UserRole | null;
        if (userId && username) {
          setUser({
            id: userId,
            username,
            first_name: '',
            last_name: '',
            email: '',
            role: savedRole ?? 'admin',
          });
        } else {
          clearToken();
          setUser(null);
          setStudentProfile(null);
          setTeacherProfile(null);
        }
      }
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (username: string, password: string): Promise<User> => {
    try {
      // Do not toggle global isLoading here: PublicRoute uses it and would unmount
      // AuthPage while login runs, causing errors when the form updates state.
      const response = await authApi.login({ username, password });
      setTokens(response.access, response.refresh);

      let nextUser: User;

      try {
        const profile = await authApi.getCurrentUser();
        nextUser = profileToUser(profile);
        setUser(nextUser);
        if ('matric_number' in profile) {
          setStudentProfile(profile);
          setTeacherProfile(null);
        } else {
          setTeacherProfile(profile);
          setStudentProfile(null);
        }
        const u = profile.user;
        setUserData(u.id, u.username);
        localStorage.setItem('aesa_role', nextUser.role);
      } catch {
        // /users/me/ is not available for admin accounts — treat as admin.
        // We only have the username at this point; generate a placeholder user.
        nextUser = {
          id: 0,
          username,
          first_name: '',
          last_name: '',
          email: '',
          role: 'admin' as UserRole,
        };
        setUser(nextUser);
        // Persist so fetchCurrentUser can restore the session on reload.
        localStorage.setItem('aesa_username', username);
        localStorage.setItem('aesa_user_id', '0');
        localStorage.setItem('aesa_role', 'admin');
      }

      toast.success('Login successful!');
      return nextUser;
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      toast.error(message);
      throw error;
    }
  };

  const registerStudent = async (data: {
    user: {
      username: string;
      password: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    matric_number: string;
    department_name: string;
    level_name: string;
  }) => {
    try {
      await authApi.registerStudent({
        username: data.user.username,
        password: data.user.password,
        email: data.user.email,
        first_name: data.user.first_name,
        last_name: data.user.last_name,
        matric_number: data.matric_number,
        department_name: data.department_name,
        level_name: data.level_name,
      });
      await login(data.user.username, data.user.password);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      toast.error(message);
      throw error;
    }
  };

  const registerTeacher = async (data: {
    user: {
      username: string;
      password: string;
      first_name: string;
      last_name: string;
      email: string;
    };
    staff_id: string;
    department_name: string;
    level_name: string[];
  }) => {
    try {
      await authApi.registerTeacher({
        username: data.user.username,
        password: data.user.password,
        email: data.user.email,
        first_name: data.user.first_name,
        last_name: data.user.last_name,
        staff_id: data.staff_id,
        department_name: data.department_name,
        level_name: data.level_name,
      });
      await login(data.user.username, data.user.password);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      toast.error(message);
      throw error;
    }
  };

  const registerAdmin = async (data: {
    username: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }) => {
    try {
      const adminUser = await authApi.registerAdmin(data);

      const response = await authApi.login({ username: data.username, password: data.password });
      setTokens(response.access, response.refresh);

      const newAdminUser: User = {
        id: adminUser.id,
        username: data.username,
        first_name: data.first_name ?? '',
        last_name: data.last_name ?? '',
        email: '',
        role: 'admin' as UserRole,
      };
      setUser(newAdminUser);
      // Persist identity + role so fetchCurrentUser can restore session on reload.
      localStorage.setItem('aesa_user_id', adminUser.id.toString());
      localStorage.setItem('aesa_username', data.username);
      localStorage.setItem('aesa_role', 'admin');

      toast.success('Admin account created!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Registration failed';
      toast.error(message);
      throw error;
    }
  };

  const logout = () => {
    clearToken();
    setUser(null);
    setStudentProfile(null);
    setTeacherProfile(null);
    toast.info('You have been logged out');
    window.location.href = '/login';
  };

  const updateProfile = async (data: { first_name?: string; last_name?: string; email?: string }) => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (user.role === 'student') {
        const updated = await authApi.updateStudentProfile(data as never);
        setStudentProfile(updated);
      } else if (user.role === 'teacher') {
        const updated = await authApi.updateTeacherProfile(data as never);
        setTeacherProfile(updated);
      }
      await fetchCurrentUser();
      toast.success('Profile updated successfully!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to update profile';
      toast.error(message);
      throw error;
    }
  };

  const deleteAccount = async () => {
    try {
      if (!user) throw new Error('Not authenticated');
      if (user.role === 'student') {
        await authApi.deleteStudentAccount();
      } else if (user.role === 'teacher') {
        await authApi.deleteTeacherAccount();
      }
      clearToken();
      setUser(null);
      toast.success('Account deleted successfully');
      window.location.href = '/login';
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete account';
      toast.error(message);
      throw error;
    }
  };

  const refreshUser = async () => {
    await fetchCurrentUser();
  };

  const hasRole = (role: UserRole | UserRole[]): boolean => {
    if (!user) return false;
    const ur = normalizeRole(user.role);
    if (Array.isArray(role)) return role.includes(ur);
    return ur === role;
  };

  const value: AuthContextType = {
    user,
    studentProfile,
    teacherProfile,
    isAuthenticated,
    isLoading,
    login,
    registerStudent,
    registerTeacher,
    registerAdmin,
    logout,
    updateProfile,
    deleteAccount,
    refreshUser,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};
