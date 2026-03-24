// ============================================
// Auth Context - Global Authentication State
// ============================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User, UserRole, Student, Teacher } from '@/types';
import { authApi, getToken, setTokens, setUserData, clearToken } from '@/api/client';
import { toast } from 'sonner';

// ============================================
// Context Types
// ============================================

interface AuthContextType {
  user: User | null;
  studentProfile: Student | null;
  teacherProfile: Teacher | null;
  isAuthenticated: boolean;
  isLoading: boolean;

  login: (username: string, password: string) => Promise<void>;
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
  logout: () => void;
  updateProfile: (data: { first_name?: string; last_name?: string; email?: string }) => Promise<void>;
  deleteAccount: () => Promise<void>;
  refreshUser: () => Promise<void>;
  hasRole: (role: UserRole | UserRole[]) => boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

function profileToUser(profile: Student | Teacher): User {
  const u = profile.user;
  return {
    id: u.id,
    username: u.username,
    first_name: u.first_name,
    last_name: u.last_name,
    email: u.email,
    role: u.role as UserRole,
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
    } catch (error) {
      console.error('Failed to fetch user:', error);
      clearToken();
      setStudentProfile(null);
      setTeacherProfile(null);
      setUser(null);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  const login = async (username: string, password: string) => {
    try {
      setIsLoading(true);
      const response = await authApi.login({ username, password });
      setTokens(response.access, response.refresh);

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

      toast.success('Login successful!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Login failed';
      toast.error(message);
      throw error;
    } finally {
      setIsLoading(false);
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
      setIsLoading(true);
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
    } finally {
      setIsLoading(false);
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
      setIsLoading(true);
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
    } finally {
      setIsLoading(false);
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

    if (Array.isArray(role)) {
      return role.includes(user.role);
    }

    return user.role === role;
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
    logout,
    updateProfile,
    deleteAccount,
    refreshUser,
    hasRole,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = (): AuthContextType => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
