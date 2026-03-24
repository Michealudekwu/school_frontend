// ============================================
// Admin Panel Page
// ============================================

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { departmentApi, levelApi } from '@/api/client';
import type { Department, Level } from '@/types';

// UI Components
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';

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
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Admin Page Component
// ============================================

const AdminPage: React.FC = () => {
  const { hasRole } = useAuth();
  const [activeTab, setActiveTab] = useState('departments');
  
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

  // ============================================
  // Load Data
  // ============================================

  useEffect(() => {
    loadData();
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
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <Shield className="w-6 h-6 text-primary" />
          Admin Panel
        </h1>
        <p className="text-slate-500 mt-1">Manage departments, levels, and users</p>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3 md:w-auto">
          <TabsTrigger value="departments">
            <Building2 className="w-4 h-4 mr-2" />
            Departments
          </TabsTrigger>
          <TabsTrigger value="levels">
            <Layers className="w-4 h-4 mr-2" />
            Levels
          </TabsTrigger>
          <TabsTrigger value="users">
            <Users className="w-4 h-4 mr-2" />
            Users
          </TabsTrigger>
        </TabsList>

        {/* Departments Tab */}
        <TabsContent value="departments" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Departments</h2>
            <Button onClick={openCreateDept}>
              <Plus className="w-4 h-4 mr-2" />
              Add Department
            </Button>
          </div>

          {isLoading ? (
            <Skeleton className="h-64" />
          ) : departments.length > 0 ? (
            <div className="border rounded-lg">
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
            <Card>
              <CardContent className="py-12 text-center">
                <Building2 className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">No departments yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Levels Tab */}
        <TabsContent value="levels" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">Academic Levels</h2>
            <Button onClick={() => setIsLevelModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Level
            </Button>
          </div>

          {isLoading ? (
            <Skeleton className="h-64" />
          ) : levels.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
              {levels.map((level) => (
                <Card key={level.id} className="relative group">
                  <CardContent className="p-4 text-center">
                    <Layers className="w-8 h-8 mx-auto text-primary mb-2" />
                    <p className="font-medium">{level.name}</p>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={() => handleDeleteLevel(level.id)}
                    >
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="py-12 text-center">
                <Layers className="w-12 h-12 mx-auto text-slate-300 mb-4" />
                <p className="text-slate-500">No levels yet</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          <div className="flex justify-between items-center">
            <h2 className="text-lg font-semibold">User Management</h2>
            <div className="relative w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search users..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>

          <Alert>
            <AlertCircle className="w-4 h-4" />
            <AlertDescription>
              Only the user with username &quot;sk&quot; can promote users to admin.
            </AlertDescription>
          </Alert>

          <Card>
            <CardContent className="py-12 text-center">
              <Users className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">User management coming soon</p>
              <p className="text-sm text-slate-400">
                This feature requires the backend users endpoint
              </p>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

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
