// ============================================
// Admin Panel Page
// ============================================

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/useAuth';
import { departmentApi, levelApi, authApi } from '@/api/client';
import type { Department, Level } from '@/types';

// UI Components
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';

// Icons
import {
  Shield,
  Building2,
  Layers,
  Users,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  Search,
  Loader2,
  UserCheck,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Types
// ============================================

interface ActiveUser {
  id: number;
  username: string;
  first_name: string;
  last_name: string;
  email: string;
  is_active: boolean;
  is_staff: boolean;
}

// ============================================
// Admin Page Component
// ============================================

const AdminPage: React.FC = () => {
  const { hasRole, user } = useAuth();
  
  // Data states
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isDeptModalOpen, setIsDeptModalOpen] = useState(false);
  const [isLevelModalOpen, setIsLevelModalOpen] = useState(false);
  const [editingDept, setEditingDept] = useState<Department | null>(null);

  // Form states
  const [deptForm, setDeptForm] = useState({ name: '', faculty: '' });
  const [levelForm, setLevelForm] = useState({ name: '' });
  const [userSearch, setUserSearch] = useState('');

  // Users tab state
  const [activeUsers, setActiveUsers] = useState<ActiveUser[]>([]);
  const [isUsersLoading, setIsUsersLoading] = useState(false);
  const [promotingUserId, setPromotingUserId] = useState<number | null>(null);

  // ============================================
  // Load Data
  // ============================================

  useEffect(() => {
    loadData();
    loadActiveUsers();
  }, []);

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [depts, lvls] = await Promise.all([
        departmentApi.getAll(),
        levelApi.getAll(),
      ]);
      setDepartments(depts);
      setLevels(lvls);
    } catch (error) {
      console.error('Failed to load admin data:', error);
      toast.error('Failed to load data');
    } finally {
      setIsLoading(false);
    }
  };

  const loadActiveUsers = async () => {
    setIsUsersLoading(true);
    try {
      const users = await authApi.getActiveUsers();
      setActiveUsers(users);
    } catch (error: any) {
      console.error('Failed to load users:', error);
      toast.error(error.message || 'Failed to load users');
    } finally {
      setIsUsersLoading(false);
    }
  };

  // ============================================
  // Department Actions
  // ============================================

  const handleCreateDepartment = async () => {
    try {
      await departmentApi.create(deptForm);
      toast.success('Department created!');
      setIsDeptModalOpen(false);
      setDeptForm({ name: '', faculty: '' });
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create department');
    }
  };

  const handleUpdateDepartment = async () => {
    if (!editingDept) return;
    try {
      await departmentApi.update(editingDept.id, deptForm);
      toast.success('Department updated!');
      setIsDeptModalOpen(false);
      setEditingDept(null);
      setDeptForm({ name: '', faculty: '' });
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update department');
    }
  };

  const handleDeleteDepartment = async (id: number) => {
    if (!confirm('Are you sure? This will delete all associated courses.')) return;
    try {
      await departmentApi.delete(id);
      toast.success('Department deleted!');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete department');
    }
  };

  // ============================================
  // Level Actions
  // ============================================

  const handleCreateLevel = async () => {
    try {
      await levelApi.create(levelForm);
      toast.success('Level created!');
      setIsLevelModalOpen(false);
      setLevelForm({ name: '' });
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create level');
    }
  };

  const handleDeleteLevel = async (id: number) => {
    if (!confirm('Are you sure?')) return;
    try {
      await levelApi.delete(id);
      toast.success('Level deleted!');
      loadData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete level');
    }
  };

  // ============================================
  // Make Admin Action
  // ============================================

  const handleMakeAdmin = async (user: ActiveUser) => {
    if (!confirm(`Are you sure you want to make "${user.username}" an admin?`)) return;
    setPromotingUserId(user.id);
    try {
      await authApi.makeAdmin(user.id);
      toast.success(`${user.username} is now an admin!`);
      // Remove the promoted user from the list since they are now staff
      setActiveUsers((prev) => prev.filter((u) => u.id !== user.id));
    } catch (error: any) {
      toast.error(error.message || 'Failed to promote user');
    } finally {
      setPromotingUserId(null);
    }
  };

  // ============================================
  // Open Edit Modals
  // ============================================

  const openEditDept = (dept: Department) => {
    setEditingDept(dept);
    setDeptForm({ name: dept.name, faculty: dept.faculty });
    setIsDeptModalOpen(true);
  };

  const openCreateDept = () => {
    setEditingDept(null);
    setDeptForm({ name: '', faculty: '' });
    setIsDeptModalOpen(true);
  };

  // ============================================
  // Filtered users by search
  // ============================================

  const filteredUsers = activeUsers.filter((u) => {
    const q = userSearch.toLowerCase();
    return (
      u.username.toLowerCase().includes(q) ||
      u.first_name.toLowerCase().includes(q) ||
      u.last_name.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q)
    );
  });

  // ============================================
  // Render
  // ============================================

  if (!hasRole('admin')) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Access Denied</h3>
        <p className="text-slate-500 mt-1">This page is only available for administrators.</p>
      </div>
    );
  }

  return (
    <div className="space-y-10 max-w-5xl">
      {/* Welcome */}
      <div className="rounded-2xl border border-slate-200/80 bg-gradient-to-br from-primary/[0.07] via-white to-slate-50 px-6 py-8 shadow-sm">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl bg-primary/15">
            <Shield className="h-7 w-7 text-primary" />
          </div>
          <div className="min-w-0 space-y-1">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">Admin Panel</h1>
            <p className="text-slate-600">
              Welcome
              {user?.first_name ? `, ${user.first_name}` : user?.username ? `, ${user.username}` : ''}. Use the
              sections below to manage departments, academic levels, and promote users to admin.
            </p>
          </div>
        </div>
      </div>

      {/* Departments */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-primary" />
            Departments
          </h2>
          <Button onClick={openCreateDept} className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            Add Department
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-48 rounded-lg" />
        ) : departments.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Faculty</TableHead>
                  <TableHead className="w-32">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {departments.map((dept) => (
                  <TableRow key={dept.id}>
                    <TableCell className="font-medium">{dept.name}</TableCell>
                    <TableCell>{dept.faculty}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button variant="ghost" size="icon" onClick={() => openEditDept(dept)}>
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteDepartment(dept.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No departments yet</p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Levels */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
            <Layers className="w-5 h-5 text-primary" />
            Academic levels
          </h2>
          <Button onClick={() => setIsLevelModalOpen(true)} variant="secondary" className="w-full sm:w-auto">
            <Plus className="w-4 h-4 mr-2" />
            Add level
          </Button>
        </div>

        {isLoading ? (
          <Skeleton className="h-40 rounded-lg" />
        ) : levels.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
            {levels.map((level) => (
              <Card key={level.id} className="relative group border-slate-200">
                <CardContent className="p-4 text-center">
                  <Layers className="w-8 h-8 mx-auto text-primary mb-2" />
                  <p className="font-medium text-sm">{level.name}</p>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute top-2 right-2 h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity"
                    onClick={() => handleDeleteLevel(level.id)}
                  >
                    <Trash2 className="w-4 h-4 text-red-500" />
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Layers className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No levels yet</p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Users */}
      <section className="space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2 flex-wrap">
            <Users className="w-5 h-5 text-primary" />
            Active users
            {!isUsersLoading && (
              <Badge variant="secondary" className="font-normal">
                {filteredUsers.length}
              </Badge>
            )}
          </h2>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search users..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="pl-10"
              />
            </div>
            <Button variant="outline" size="sm" onClick={loadActiveUsers} disabled={isUsersLoading} className="shrink-0">
              {isUsersLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Refresh'}
            </Button>
          </div>
        </div>

        <p className="text-sm text-slate-500">
          Non-admin accounts only. Use <span className="font-medium text-slate-700">Make Admin</span> to grant admin access.
        </p>

        {isUsersLoading ? (
          <div className="space-y-2">
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
            <Skeleton className="h-12 w-full rounded-lg" />
          </div>
        ) : filteredUsers.length > 0 ? (
          <div className="overflow-hidden rounded-lg border border-slate-200">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Username</TableHead>
                  <TableHead>Full Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead className="w-36 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((u) => (
                  <TableRow key={u.id}>
                    <TableCell className="font-medium">{u.username}</TableCell>
                    <TableCell>
                      {[u.first_name, u.last_name].filter(Boolean).join(' ') || (
                        <span className="text-slate-400 italic">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-slate-500">{u.email || '—'}</TableCell>
                    <TableCell className="text-right">
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-1.5 text-primary border-primary hover:bg-primary hover:text-primary-foreground"
                        onClick={() => handleMakeAdmin(u)}
                        disabled={promotingUserId === u.id}
                      >
                        {promotingUserId === u.id ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UserCheck className="w-3.5 h-3.5" />
                        )}
                        Make Admin
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        ) : (
          <Card className="border-dashed">
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">
                {userSearch ? 'No users match your search' : 'No active non-admin users found'}
              </p>
            </CardContent>
          </Card>
        )}
      </section>

      {/* Department Modal */}
      <Dialog open={isDeptModalOpen} onOpenChange={setIsDeptModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingDept ? 'Edit Department' : 'Create Department'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={deptForm.name}
                onChange={(e) => setDeptForm({ ...deptForm, name: e.target.value })}
                placeholder="e.g., Computer Science"
              />
            </div>
            <div className="space-y-2">
              <Label>Faculty</Label>
              <Input
                value={deptForm.faculty}
                onChange={(e) => setDeptForm({ ...deptForm, faculty: e.target.value })}
                placeholder="e.g., Faculty of Science"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeptModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={editingDept ? handleUpdateDepartment : handleCreateDepartment}
              disabled={!deptForm.name || !deptForm.faculty}
            >
              {editingDept ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Level Modal */}
      <Dialog open={isLevelModalOpen} onOpenChange={setIsLevelModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Level</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Name</Label>
              <Input
                value={levelForm.name}
                onChange={(e) => setLevelForm({ name: e.target.value })}
                placeholder="e.g., 100L"
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsLevelModalOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateLevel} disabled={!levelForm.name}>
              Create
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default AdminPage;
