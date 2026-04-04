// ============================================
// Sidebar Navigation Component
// ============================================

import React from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import type { UserRole } from '@/types';

// UI Components
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Sheet, SheetContent, SheetTrigger } from '@/components/ui/sheet';
import { Separator } from '@/components/ui/separator';

// Icons
import {
  LayoutDashboard,
  BookOpen,
  BarChart3,
  MessageSquare,
  Settings,
  Shield,
  LogOut,
  Menu,
  GraduationCap,
  ChevronRight,
} from 'lucide-react';

// ============================================
// Navigation Items
// ============================================

interface NavItem {
  label: string;
  path: string;
  icon: React.ElementType;
  roles: UserRole[];
}

const navItems: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, roles: ['student', 'teacher'] },
  { label: 'Courses', path: '/courses', icon: BookOpen, roles: ['student', 'teacher'] },
  { label: 'Performance', path: '/performance', icon: BarChart3, roles: ['student'] },
  { label: 'Forum', path: '/forum', icon: MessageSquare, roles: ['student', 'teacher'] },
  { label: 'Admin Panel', path: '/admin', icon: Shield, roles: ['admin'] },
  { label: 'Profile', path: '/profile', icon: Settings, roles: ['student', 'teacher', 'admin'] },
];

// ============================================
// Helper Functions
// ============================================

const getRoleBadgeColor = (role: UserRole): string => {
  switch (role) {
    case 'admin':
      return 'bg-red-100 text-red-700 border-red-200';
    case 'teacher':
      return 'bg-blue-100 text-blue-700 border-blue-200';
    case 'student':
      return 'bg-green-100 text-green-700 border-green-200';
    default:
      return 'bg-slate-100 text-slate-700 border-slate-200';
  }
};

const getInitials = (firstName: string, lastName: string, username: string): string => {
  if (firstName && lastName) {
    return `${firstName[0]}${lastName[0]}`.toUpperCase();
  }
  return username.slice(0, 2).toUpperCase();
};

// ============================================
// Sidebar Content Component
// ============================================

interface SidebarContentProps {
  onNavigate?: () => void;
}

const SidebarContent: React.FC<SidebarContentProps> = ({ onNavigate }) => {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const homePath = hasRole('admin') ? '/admin' : '/dashboard';

  if (!user) return null;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const filteredNavItems = navItems.filter((item) => hasRole(item.roles));

  return (
    <div className="flex flex-col h-full">
      {/* Logo */}
      <div className="p-6">
        <Link 
          to={homePath} 
          className="flex items-center gap-3"
          onClick={onNavigate}
        >
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center shadow-md">
            <GraduationCap className="w-6 h-6 text-primary-foreground" />
          </div>
          <div>
            <h1 className="font-bold text-lg text-slate-900">AESA</h1>
            <p className="text-xs text-slate-500">Study Platform</p>
          </div>
        </Link>
      </div>

      <Separator />

      {/* Navigation — flex-1 + min-h-0 + overflow so links stay visible (ScrollArea alone can collapse height) */}
      <nav className="flex-1 min-h-0 overflow-y-auto py-4">
        <div className="px-3 space-y-1">
          {filteredNavItems.map((item) => {
            const isActive =
              location.pathname === item.path ||
              (item.path !== '/dashboard' &&
                item.path !== '/admin' &&
                location.pathname.startsWith(`${item.path}/`));
            const Icon = item.icon;
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={onNavigate}
                className={`
                  flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all
                  ${isActive 
                    ? 'bg-primary text-primary-foreground shadow-sm' 
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }
                `}
              >
                <Icon className="w-5 h-5" />
                <span className="flex-1">{item.label}</span>
                {isActive && <ChevronRight className="w-4 h-4" />}
              </Link>
            );
          })}
        </div>
      </nav>

      <Separator />

      {/* User Profile */}
      <div className="p-4">
        <div className="flex items-center gap-3 mb-4">
          <Avatar className="w-10 h-10 border-2 border-slate-100">
            <AvatarFallback className="bg-primary/10 text-primary font-semibold">
              {getInitials(user.first_name, user.last_name, user.username)}
            </AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-900 truncate">
              {user.first_name && user.last_name 
                ? `${user.first_name} ${user.last_name}` 
                : user.username}
            </p>
            <Badge 
              variant="outline" 
              className={`text-xs capitalize ${getRoleBadgeColor(user.role)}`}
            >
              {user.role}
            </Badge>
          </div>
        </div>

        <Button
          variant="outline"
          className="w-full justify-start gap-2 text-slate-600 hover:text-red-600 hover:border-red-200 hover:bg-red-50"
          onClick={handleLogout}
        >
          <LogOut className="w-4 h-4" />
          Logout
        </Button>
      </div>
    </div>
  );
};

// ============================================
// Main Sidebar Component
// ============================================

interface SidebarProps {
  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean) => void;
}

const Sidebar: React.FC<SidebarProps> = ({ isMobileOpen, setIsMobileOpen }) => {
  return (
    <>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 h-screen sticky top-0 border-r bg-white">
        <SidebarContent />
      </aside>

      {/* Mobile Sidebar */}
      <Sheet open={isMobileOpen} onOpenChange={setIsMobileOpen}>
        <SheetTrigger asChild className="lg:hidden">
          <Button 
            variant="ghost" 
            size="icon" 
            className="fixed top-4 left-4 z-40 bg-white shadow-md"
          >
            <Menu className="w-5 h-5" />
          </Button>
        </SheetTrigger>
        <SheetContent side="left" className="w-64 p-0">
          <SidebarContent onNavigate={() => setIsMobileOpen(false)} />
        </SheetContent>
      </Sheet>
    </>
  );
};

export default Sidebar;
