// ============================================
// Auth Page - Login & Register
// ============================================

import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { departmentApi, levelApi } from '@/api/client';
import type { Department, Level } from '@/types';

// UI Components
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Separator } from '@/components/ui/separator';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { GraduationCap, BookOpen, User, Lock, Mail, Hash, AlertCircle, Loader2, Shield } from 'lucide-react';

type UserRole = 'student' | 'teacher' | 'admin';

const AuthPage: React.FC = () => {
  const navigate = useNavigate();
  const { login, registerStudent, registerTeacher, registerAdmin, isAuthenticated, user, isLoading: authLoading } = useAuth();

  // Redirect if already authenticated
  useEffect(() => {
    if (isAuthenticated && user) {
      navigate(user.role === 'admin' ? '/admin' : '/dashboard');
    }
  }, [isAuthenticated, user, navigate]);

  // ============================================
  // State
  // ============================================
  
  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [registerRole, setRegisterRole] = useState<UserRole>('student');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  
  // Form data
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [isDataLoading, setIsDataLoading] = useState(false);
  
  // Login form
  const [loginData, setLoginData] = useState({
    username: '',
    password: '',
  });
  
  // Common register fields
  const [commonRegisterData, setCommonRegisterData] = useState({
    username: '',
    password: '',
    first_name: '',
    last_name: '',
    email: '',
  });
  
  // Student-specific fields
  const [studentData, setStudentData] = useState({
    matric_number: '',
    department: '',
    level: '',
  });
  
  // Teacher-specific fields
  const [teacherData, setTeacherData] = useState({
    staff_id: '',
    department: '',
    level: '',
  });

  // ============================================
  // Load Departments and Levels (not needed for admin)
  // ============================================
  
  useEffect(() => {
    const loadData = async () => {
      if (activeTab === 'register' && registerRole !== 'admin') {
        setIsDataLoading(true);
        try {
          const [depts, lvls] = await Promise.all([
            departmentApi.getAll(),
            levelApi.getAll(),
          ]);
          setDepartments(depts);
          setLevels(lvls);
        } catch (err: any) {
          console.error('Failed to load departments/levels:', err);
        } finally {
          setIsDataLoading(false);
        }
      }
    };
    
    loadData();
  }, [activeTab, registerRole]);

  // ============================================
  // Handlers
  // ============================================
  
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      const loggedIn = await login(loginData.username, loginData.password);
      navigate(loggedIn.role === 'admin' ? '/admin' : '/dashboard');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please check your credentials.');
    } finally {
      setIsLoading(false);
    }
  };
  
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    
    try {
      if (registerRole === 'admin') {
        await registerAdmin({
          username: commonRegisterData.username,
          password: commonRegisterData.password,
          first_name: commonRegisterData.first_name,
          last_name: commonRegisterData.last_name,
        });
        navigate('/admin');
      } else if (registerRole === 'student') {
        const dept = departments.find((d) => d.id.toString() === studentData.department);
        const lvl = levels.find((l) => l.id.toString() === studentData.level);
        if (!dept || !lvl) {
          setError('Please select department and level.');
          return;
        }
        await registerStudent({
          user: commonRegisterData,
          matric_number: studentData.matric_number,
          department_name: dept.name,
          level_name: lvl.name,
        });
        navigate('/dashboard');
      } else {
        const dept = departments.find((d) => d.id.toString() === teacherData.department);
        const lvl = levels.find((l) => l.id.toString() === teacherData.level);
        if (!dept || !lvl) {
          setError('Please select department and at least one level.');
          return;
        }
        await registerTeacher({
          user: commonRegisterData,
          staff_id: teacherData.staff_id,
          department_name: dept.name,
          level_name: [lvl.name],
        });
        navigate('/dashboard');
      }
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // ============================================
  // Render
  // ============================================
  
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 to-slate-100 p-4">
      <div className="w-full max-w-lg">
        {/* Logo Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-primary rounded-xl mb-4 shadow-lg">
            <GraduationCap className="w-10 h-10 text-primary-foreground" />
          </div>
          <h1 className="text-3xl font-bold text-slate-900">AESA Study Platform</h1>
          <p className="text-slate-500 mt-2">Adaptive E-Learning & Study Assessment</p>
        </div>
        
        <Card className="shadow-xl border-0">
          <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as 'login' | 'register')}>
            <CardHeader className="pb-0">
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="login">Login</TabsTrigger>
                <TabsTrigger value="register">Register</TabsTrigger>
              </TabsList>
            </CardHeader>
            
            <CardContent className="pt-6">
              {/* Error Alert */}
              {error && (
                <Alert variant="destructive" className="mb-6">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              {/* Login Form */}
              <TabsContent value="login" className="mt-0">
                <form onSubmit={handleLogin} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="login-username">Username</Label>
                    <div className="relative">
                      <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-username"
                        placeholder="Enter your username"
                        value={loginData.username}
                        onChange={(e) => setLoginData({ ...loginData, username: e.target.value })}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <Input
                        id="login-password"
                        type="password"
                        placeholder="Enter your password"
                        value={loginData.password}
                        onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                        className="pl-10"
                        required
                      />
                    </div>
                  </div>
                  
                  <Button 
                    type="submit" 
                    className="w-full" 
                    disabled={isLoading || authLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Logging in...
                      </>
                    ) : (
                      'Login'
                    )}
                  </Button>
                </form>
              </TabsContent>
              
              {/* Register Form */}
              <TabsContent value="register" className="mt-0">
                {/* Role Selector */}
                <div className="mb-6">
                  <Label className="mb-3 block">I am a:</Label>
                  <RadioGroup
                    value={registerRole}
                    onValueChange={(v) => {
                      setRegisterRole(v as UserRole);
                      setError(null);
                    }}
                    className="flex gap-4"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="student" id="student" />
                      <Label htmlFor="student" className="cursor-pointer flex items-center gap-2">
                        <BookOpen className="w-4 h-4" />
                        Student
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="teacher" id="teacher" />
                      <Label htmlFor="teacher" className="cursor-pointer flex items-center gap-2">
                        <GraduationCap className="w-4 h-4" />
                        Teacher
                      </Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="admin" id="admin" />
                      <Label htmlFor="admin" className="cursor-pointer flex items-center gap-2">
                        <Shield className="w-4 h-4" />
                        Admin
                      </Label>
                    </div>
                  </RadioGroup>
                </div>
                
                <form onSubmit={handleRegister} className="space-y-4">
                  {/* Common Fields — always shown */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-username">Username *</Label>
                      <div className="relative">
                        <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-username"
                          placeholder="Username"
                          value={commonRegisterData.username}
                          onChange={(e) => setCommonRegisterData({ ...commonRegisterData, username: e.target.value })}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="reg-password">Password *</Label>
                      <div className="relative">
                        <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-password"
                          type="password"
                          placeholder="Password"
                          value={commonRegisterData.password}
                          onChange={(e) => setCommonRegisterData({ ...commonRegisterData, password: e.target.value })}
                          className="pl-10"
                          required
                        />
                      </div>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="reg-firstname">First Name</Label>
                      <Input
                        id="reg-firstname"
                        placeholder="First name"
                        value={commonRegisterData.first_name}
                        onChange={(e) => setCommonRegisterData({ ...commonRegisterData, first_name: e.target.value })}
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label htmlFor="reg-lastname">Last Name</Label>
                      <Input
                        id="reg-lastname"
                        placeholder="Last name"
                        value={commonRegisterData.last_name}
                        onChange={(e) => setCommonRegisterData({ ...commonRegisterData, last_name: e.target.value })}
                      />
                    </div>
                  </div>

                  {/* Email — hidden for admin */}
                  {registerRole !== 'admin' && (
                    <div className="space-y-2">
                      <Label htmlFor="reg-email">Email</Label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                        <Input
                          id="reg-email"
                          type="email"
                          placeholder="email@university.edu"
                          value={commonRegisterData.email}
                          onChange={(e) => setCommonRegisterData({ ...commonRegisterData, email: e.target.value })}
                          className="pl-10"
                        />
                      </div>
                    </div>
                  )}
                  
                  {/* Role-Specific Fields — hidden for admin */}
                  {registerRole !== 'admin' && (
                    <>
                      <Separator className="my-4" />

                      {registerRole === 'student' ? (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="reg-matric">Matric Number *</Label>
                            <div className="relative">
                              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                              <Input
                                id="reg-matric"
                                placeholder="e.g., 2020/001"
                                value={studentData.matric_number}
                                onChange={(e) => setStudentData({ ...studentData, matric_number: e.target.value })}
                                className="pl-10"
                                required
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="reg-dept">Department *</Label>
                              <Select
                                value={studentData.department}
                                onValueChange={(v) => setStudentData({ ...studentData, department: v })}
                                disabled={isDataLoading}
                              >
                                <SelectTrigger id="reg-dept" className="w-full">
                                  <SelectValue placeholder="Select department" />
                                </SelectTrigger>
                                <SelectContent>
                                  {departments.map((dept) => (
                                    <SelectItem key={dept.id} value={dept.id.toString()}>
                                      {dept.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            
                            <div className="space-y-2">
                              <Label htmlFor="reg-level">Level *</Label>
                              <Select
                                value={studentData.level}
                                onValueChange={(v) => setStudentData({ ...studentData, level: v })}
                                disabled={isDataLoading}
                              >
                                <SelectTrigger id="reg-level" className="w-full">
                                  <SelectValue placeholder="Select level" />
                                </SelectTrigger>
                                <SelectContent>
                                  {levels.map((lvl) => (
                                    <SelectItem key={lvl.id} value={lvl.id.toString()}>
                                      {lvl.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <div className="space-y-2">
                            <Label htmlFor="reg-staffid">Staff ID *</Label>
                            <div className="relative">
                              <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                              <Input
                                id="reg-staffid"
                                placeholder="e.g., TCH-001"
                                value={teacherData.staff_id}
                                onChange={(e) => setTeacherData({ ...teacherData, staff_id: e.target.value })}
                                className="pl-10"
                                required
                              />
                            </div>
                          </div>
                          
                          <div className="grid grid-cols-2 gap-4">
                            <div className="space-y-2">
                              <Label htmlFor="reg-teacher-dept">Department *</Label>
                              <Select
                                value={teacherData.department}
                                onValueChange={(v) => setTeacherData({ ...teacherData, department: v })}
                                disabled={isDataLoading}
                              >
                                <SelectTrigger id="reg-teacher-dept" className="w-full">
                                  <SelectValue placeholder="Select department" />
                                </SelectTrigger>
                                <SelectContent>
                                  {departments.map((dept) => (
                                    <SelectItem key={dept.id} value={dept.id.toString()}>
                                      {dept.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor="reg-teacher-level">Level *</Label>
                              <Select
                                value={teacherData.level}
                                onValueChange={(v) => setTeacherData({ ...teacherData, level: v })}
                                disabled={isDataLoading}
                              >
                                <SelectTrigger id="reg-teacher-level" className="w-full">
                                  <SelectValue placeholder="Select level" />
                                </SelectTrigger>
                                <SelectContent>
                                  {levels.map((lvl) => (
                                    <SelectItem key={lvl.id} value={lvl.id.toString()}>
                                      {lvl.name}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  )}
                  
                  <Button 
                    type="submit" 
                    className="w-full mt-6" 
                    disabled={isLoading || authLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Creating account...
                      </>
                    ) : (
                      `Register as ${registerRole === 'student' ? 'Student' : registerRole === 'teacher' ? 'Teacher' : 'Admin'}`
                    )}
                  </Button>
                </form>
              </TabsContent>
            </CardContent>
          </Tabs>
        </Card>
        
        {/* Footer */}
        <p className="text-center text-slate-400 text-sm mt-8">
          AESA Study Platform v1.0 • Django + React
        </p>
      </div>
    </div>
  );
};

export default AuthPage;
