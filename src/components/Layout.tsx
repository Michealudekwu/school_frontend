// ============================================
// Layout Component - Main App Layout
// ============================================

import React, { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import Sidebar from './Sidebar';

/** Admins may only access /admin and /profile; redirect everything else to /admin. */
const AdminRouteGuard: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  if (user?.role !== 'admin') return null;
  const path = location.pathname;
  if (path === '/admin' || path.startsWith('/admin/')) return null;
  if (path === '/profile' || path.startsWith('/profile/')) return null;
  return <Navigate to="/admin" replace />;
};

// UI Components
import { Toaster } from '@/components/ui/sonner';
import { Spinner } from '@/components/ui/spinner';

// ============================================
// Protected Layout Component
// ============================================

const Layout: React.FC = () => {
  const { isAuthenticated, isLoading } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const location = useLocation();

  // Show loading spinner while checking auth
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <div className="text-center">
          <Spinner className="w-10 h-10 mx-auto mb-4" />
          <p className="text-slate-500">Loading...</p>
        </div>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <AdminRouteGuard />
      {/* Sidebar */}
      <Sidebar 
        isMobileOpen={isMobileSidebarOpen} 
        setIsMobileOpen={setIsMobileSidebarOpen} 
      />

      {/* Main Content */}
      <main className="flex-1 overflow-auto">
        <div className="p-4 lg:p-8 lg:ml-0">
          {/* Mobile Header Spacer */}
          <div className="h-12 lg:hidden" />
          
          {/* Page Content */}
          <Outlet />
        </div>
      </main>

      {/* Toast Notifications */}
      <Toaster position="top-right" richColors />
    </div>
  );
};

export default Layout;
