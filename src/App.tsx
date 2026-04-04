// ============================================
// AESA Study Platform - Main App
// ============================================

import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider} from '@/contexts/AuthContext';
import { useAuth } from './contexts/useAuth';

// Components
import Layout from '@/components/Layout';

// Pages
import AuthPage from '@/pages/AuthPage';
import DashboardPage from '@/pages/DashboardPage';
import CoursesPage from '@/pages/CoursesPage';
import CourseDetailPage from '@/pages/CourseDetailPage';
import ExamPage from '@/pages/ExamPage';
import PerformancePage from '@/pages/PerformancePage';
import ForumPage from '@/pages/ForumPage';
import ForumThreadPage from '@/pages/ForumThreadPage';
import AdminPage from '@/pages/AdminPage';
import ProfilePage from '@/pages/ProfilePage';
import ExamEditPage from '@/pages/ExamEditPage';

// ============================================
// Public Route Component
// ============================================

const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && user) {
    const home = user.role === 'admin' ? '/admin' : '/dashboard';
    return <Navigate to={home} replace />;
  }

  return <>{children}</>;
};

/** Root and catch-all: send admins to /admin, everyone else to /dashboard. */
const RoleHomeRedirect: React.FC = () => {
  const { user, isLoading } = useAuth();
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="w-10 h-10 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
      </div>
    );
  }
  const to = user?.role === 'admin' ? '/admin' : '/dashboard';
  return <Navigate to={to} replace />;
};

// ============================================
// Main App Component
// ============================================

const App: React.FC = () => {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          {/* Public Routes */}
          <Route 
            path="/login" 
            element={
              <PublicRoute>
                <AuthPage />
              </PublicRoute>
            } 
          />

          {/* Protected Routes */}
          <Route element={<Layout />}>
            {/* Dashboard */}
            <Route path="/dashboard" element={<DashboardPage />} />
            
            {/* Courses */}
            <Route path="/courses" element={<CoursesPage />} />
            <Route path="/courses/:courseId" element={<CourseDetailPage />} />
            <Route path="/courses/:courseId/exam/:examId" element={<ExamPage />} />
            <Route path="/courses/:courseId/exam/:examId/edit" element={<ExamEditPage />} />
            
            {/* Performance (Student Only) */}
            <Route path="/performance" element={<PerformancePage />} />
            
            {/* Forum */}
            <Route path="/forum" element={<ForumPage />} />
            <Route path="/forum/:courseId/:postId" element={<ForumThreadPage />} />
            
            {/* Admin (Admin Only) */}
            <Route path="/admin" element={<AdminPage />} />
            
            {/* Profile */}
            <Route path="/profile" element={<ProfilePage />} />
          </Route>

          {/* Default Redirect */}
          <Route path="/" element={<RoleHomeRedirect />} />
          <Route path="*" element={<RoleHomeRedirect />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
};

export default App;
