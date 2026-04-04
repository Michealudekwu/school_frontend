// ============================================
// Dashboard Page
// ============================================

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, Navigate } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { analyticsApi, courseApi, examApi, departmentApi, levelApi, enrollmentApi } from '@/api/client';
import type { Performance, Progress, Course, Department, Level } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress as ProgressBar } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { ScrollArea } from '@/components/ui/scroll-area';

// Charts
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';

// Icons
import {
  BookOpen,
  FileQuestion,
  TrendingUp,
  Award,
  Clock,
  CheckCircle2,
  Download,
  ChevronRight,
  AlertCircle,
  Users,
  GraduationCap,
  Edit,
  Plus,
  LayoutDashboard,
  ClipboardList,
} from 'lucide-react';

// ============================================
// Types
// ============================================

interface ActivityItem {
  id: number;
  type: 'exam_completed' | 'topic_completed' | 'material_downloaded' | 'enrolled';
  description: string;
  timestamp: string;
  courseName?: string;
}

interface StudentStats {
  enrolledCourses: number;
  pendingExams: number;
  averageScore: number;
  progressPercentage: number;
}

interface TeacherStats {
  totalCourses: number;
  totalExams: number;
  departments: number;
  levels: number;
}

// ============================================
// Dashboard Page Component
// ============================================

const DashboardPage: React.FC = () => {
  const { user, teacherProfile, studentProfile } = useAuth();

  if (!user) {
    return (
      <div className="space-y-4 max-w-4xl mx-auto">
        <Skeleton className="h-10 w-64" />
        <Skeleton className="h-48 w-full" />
      </div>
    );
  }

  if (user.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  // Prefer profiles from login / session restore — they match API (student vs teacher) exactly.
  const showTeacher =
    teacherProfile != null ||
    (user.role === 'teacher' && studentProfile == null);

  return showTeacher ? (
    <TeacherDashboard key={`teacher-${user.id}`} />
  ) : (
    <StudentDashboard key={`student-${user.id}`} />
  );
};

// ============================================
// Student Dashboard
// ============================================

const StudentDashboard: React.FC = () => {
  const { user } = useAuth();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<StudentStats>({
    enrolledCourses: 0,
    pendingExams: 0,
    averageScore: 0,
    progressPercentage: 0,
  });
  const [performanceData, setPerformanceData] = useState<Performance[]>([]);
  const [progressData, setProgressData] = useState<Progress[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);

  useEffect(() => {
    const load = async () => {
      if (!user) return;
      setIsLoading(true);
      try {
        const [performance, progress, enrollments] = await Promise.all([
          analyticsApi.getPerformance(),
          analyticsApi.getProgress(),
          enrollmentApi.getMyEnrollments(),
        ]);

        setPerformanceData(performance);
        setProgressData(progress);

        const avgScore =
          performance.length > 0
            ? performance.reduce((sum, p) => sum + p.average_score, 0) / performance.length
            : 0;
        const avgProgress =
          progress.length > 0
            ? progress.reduce((sum, p) => sum + p.progress_percentage, 0) / progress.length
            : 0;

        setStats({
          enrolledCourses: enrollments.length,
          pendingExams: 0,
          averageScore: Math.round(avgScore * 10) / 10,
          progressPercentage: Math.round(avgProgress * 10) / 10,
        });

        setActivities(generateMockActivities(performance));
      } catch (error) {
        console.error('Failed to load student dashboard:', error);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, [user]);

  const generateMockActivities = (performance: Performance[]): ActivityItem[] => {
    const items: ActivityItem[] = [];
    performance.forEach((p, index) => {
      if (p.last_attempt_date) {
        items.push({
          id: index * 2,
          type: 'exam_completed',
          description: `Completed exam in ${p.course.title}`,
          timestamp: p.last_attempt_date,
          courseName: p.course.title,
        });
      }
    });
    return items
      .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
      .slice(0, 5);
  };

  const getActivityIcon = (type: ActivityItem['type']) => {
    switch (type) {
      case 'exam_completed':
        return <CheckCircle2 className="w-4 h-4 text-green-500" />;
      case 'topic_completed':
        return <BookOpen className="w-4 h-4 text-blue-500" />;
      case 'material_downloaded':
        return <Download className="w-4 h-4 text-purple-500" />;
      case 'enrolled':
        return <Award className="w-4 h-4 text-orange-500" />;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffDays = Math.floor((now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24));
    if (diffDays === 0) return 'Today';
    if (diffDays === 1) return 'Yesterday';
    if (diffDays < 7) return `${diffDays} days ago`;
    return date.toLocaleDateString();
  };

  const chartData = performanceData.slice(0, 5).map((p) => ({
    name: p.course.code,
    score: p.average_score,
    best: p.best_score,
  }));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">
          Welcome back, {user?.first_name || user?.username}!
        </h1>
        <p className="text-slate-500 mt-1">Here's what's happening with your studies today.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Enrolled Courses" value={stats.enrolledCourses} icon={BookOpen} color="blue" isLoading={isLoading} />
        <StatCard title="Pending Exams" value={stats.pendingExams} icon={FileQuestion} color="orange" isLoading={isLoading} />
        <StatCard title="Average Score" value={`${stats.averageScore}%`} icon={TrendingUp} color="green" isLoading={isLoading} />
        <StatCard title="Overall Progress" value={`${stats.progressPercentage}%`} icon={Award} color="purple" isLoading={isLoading} />
      </div>

      {/* Chart + Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-primary" />
              Score History
            </CardTitle>
            <CardDescription>Your average scores across recent courses</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <Skeleton className="h-64 w-full" />
            ) : chartData.length > 0 ? (
              <ResponsiveContainer width="100%" height={256}>
                <BarChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#64748b" domain={[0, 100]} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'white',
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                      boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)',
                    }}
                  />
                  <Bar dataKey="score" name="Average Score" radius={[4, 4, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={entry.score >= 70 ? '#22c55e' : entry.score >= 50 ? '#f59e0b' : '#ef4444'}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400">
                <AlertCircle className="w-12 h-12 mb-4" />
                <p>No exam data available yet</p>
                <p className="text-sm">Take some exams to see your progress</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5 text-primary" />
              Recent Activity
            </CardTitle>
            <CardDescription>Your latest actions</CardDescription>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
              </div>
            ) : activities.length > 0 ? (
              <ScrollArea className="h-64">
                <div className="space-y-4">
                  {activities.map((activity) => (
                    <div key={activity.id} className="flex items-start gap-3">
                      <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center flex-shrink-0">
                        {getActivityIcon(activity.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-900">{activity.description}</p>
                        <p className="text-xs text-slate-500">{formatDate(activity.timestamp)}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="h-64 flex flex-col items-center justify-center text-slate-400">
                <Clock className="w-12 h-12 mb-4" />
                <p>No recent activity</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Course Progress */}
      {progressData.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <BookOpen className="w-5 h-5 text-primary" />
              Course Progress
            </CardTitle>
            <CardDescription>Your learning progress across enrolled courses</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {progressData.slice(0, 5).map((progress) => (
                <div key={progress.id} className="flex items-center gap-4">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-1">
                      <span className="font-medium text-slate-900">{progress.course.title}</span>
                      <span className="text-sm text-slate-500">
                        {progress.progress_percentage.toFixed(0)}%
                      </span>
                    </div>
                    <ProgressBar value={progress.progress_percentage} className="h-2" />
                  </div>
                  <Link to={`/courses/${progress.course.id}`}>
                    <Button variant="ghost" size="sm">
                      <ChevronRight className="w-4 h-4" />
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <QuickActionCard title="Browse Courses" description="Explore available courses" icon={BookOpen} link="/courses" color="blue" />
        <QuickActionCard title="View Performance" description="Check your analytics" icon={TrendingUp} link="/performance" color="green" />
        <QuickActionCard title="Join Discussion" description="Participate in forums" icon={Award} link="/forum" color="purple" />
      </div>
    </div>
  );
};

// ============================================
// Teacher Dashboard
// ============================================

const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<TeacherStats>({
    totalCourses: 0,
    totalExams: 0,
    departments: 0,
    levels: 0,
  });
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [recentCourses, setRecentCourses] = useState<Course[]>([]);

  useEffect(() => {
    const load = async () => {
      setIsLoading(true);
      try {
        const [depts, lvls] = await Promise.all([
          departmentApi.getAll(),
          levelApi.getAll(),
        ]);
        setDepartments(depts);
        setLevels(lvls);

        // Load courses from first available level + dept combo to populate recent courses
        let courses: Course[] = [];
        if (lvls.length > 0 && depts.length > 0) {
          try {
            courses = await courseApi.getByLevelAndDepartment(lvls[0].id, depts[0].id);
          } catch {
            // silently ignore if no courses for this combination
          }
        }
        setRecentCourses(courses.slice(0, 5));

        let examCount = 0;
        try {
          const res = await examApi.getMyExamCount();
          examCount = res.count;
        } catch (err) {
          console.error('Error fetching exam count', err);
        }

        setStats({
          totalCourses: courses.length,
          totalExams: examCount,
          departments: depts.length,
          levels: lvls.length,
        });
      } catch (error) {
        console.error('Failed to load teacher dashboard:', error);
      } finally {
        setIsLoading(false);
      }
    };
    load();
  }, []);

  const formatSemester = (semester: string) =>
    semester === 'FIRST' ? '1st Semester' : '2nd Semester';

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            Welcome, {user?.first_name || user?.username}!
          </h1>
          <p className="text-slate-500 mt-1">
            Manage your courses and exams from here.
          </p>
        </div>
        <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200 flex items-center gap-1.5 px-3 py-1.5">
          <GraduationCap className="w-4 h-4" />
          Teacher
        </Badge>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard title="Courses" value={stats.totalCourses} icon={BookOpen} color="blue" isLoading={isLoading} />
        <StatCard title="Exams Created" value={stats.totalExams} icon={ClipboardList} color="orange" isLoading={isLoading} />
        <StatCard title="Departments" value={stats.departments} icon={LayoutDashboard} color="purple" isLoading={isLoading} />
        <StatCard title="Levels" value={stats.levels} icon={Users} color="green" isLoading={isLoading} />
      </div>

      {/* Main content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Courses */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <BookOpen className="w-5 h-5 text-primary" />
                  Courses
                </CardTitle>
                <CardDescription>Courses in the first level and department</CardDescription>
              </div>
              <Button size="sm" onClick={() => navigate('/courses')}>
                <ChevronRight className="w-4 h-4 mr-1" />
                View All
              </Button>
            </div>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => <Skeleton key={i} className="h-16 w-full" />)}
              </div>
            ) : recentCourses.length > 0 ? (
              <div className="space-y-2">
                {recentCourses.map((course) => (
                  <div
                    key={course.id}
                    className="flex items-center justify-between p-3 rounded-lg border border-slate-100 hover:border-slate-200 hover:bg-slate-50 transition-colors"
                  >
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-0.5">
                        <span className="font-medium text-slate-900 text-sm">{course.title}</span>
                        <Badge variant="outline" className="text-xs px-1.5 py-0">{course.code}</Badge>
                      </div>
                      <p className="text-xs text-slate-400">{formatSemester(course.semester)}</p>
                    </div>
                    <div className="flex items-center gap-1 ml-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs h-7"
                        onClick={() => navigate(`/courses/${course.id}`)}
                      >
                        <Edit className="w-3.5 h-3.5 mr-1" />
                        Manage
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="py-10 flex flex-col items-center justify-center text-slate-400">
                <BookOpen className="w-10 h-10 mb-3" />
                <p className="text-sm font-medium">No courses found</p>
                <p className="text-xs mt-1">Go to Courses to create your first one</p>
                <Button size="sm" variant="outline" className="mt-4" onClick={() => navigate('/courses')}>
                  <Plus className="w-4 h-4 mr-1" />
                  Go to Courses
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Departments & Levels Reference */}
        <div className="space-y-4">
          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <LayoutDashboard className="w-4 h-4 text-primary" />
                Departments
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                </div>
              ) : departments.length > 0 ? (
                <ScrollArea className="h-36">
                  <div className="space-y-1.5">
                    {departments.map((dept) => (
                      <div key={dept.id} className="flex items-center gap-2 p-2 rounded-md bg-slate-50 text-sm">
                        <div className="w-1.5 h-1.5 rounded-full bg-blue-400 flex-shrink-0" />
                        <span className="text-slate-700 truncate">{dept.name}</span>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              ) : (
                <p className="text-xs text-slate-400 py-2">No departments available</p>
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle className="text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-primary" />
                Levels
              </CardTitle>
            </CardHeader>
            <CardContent>
              {isLoading ? (
                <div className="space-y-2">
                  {[1, 2].map((i) => <Skeleton key={i} className="h-8 w-full" />)}
                </div>
              ) : levels.length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {levels.map((level) => (
                    <Badge key={level.id} variant="secondary" className="text-xs">
                      {level.name}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-400 py-2">No levels available</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Quick Actions */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <QuickActionCard title="Manage Courses" description="View, create and edit courses" icon={BookOpen} link="/courses" color="blue" />
        <QuickActionCard title="Admin Panel" description="Manage departments and levels" icon={LayoutDashboard} link="/admin" color="purple" />
        <QuickActionCard title="Forum" description="Respond to student questions" icon={Award} link="/forum" color="green" />
      </div>
    </div>
  );
};

// ============================================
// Shared Sub-Components
// ============================================

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'orange' | 'purple' | 'red';
  isLoading?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, isLoading }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-purple-50 text-purple-600',
    red: 'bg-red-50 text-red-600',
  };

  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-slate-500">{title}</p>
            {isLoading ? (
              <Skeleton className="h-8 w-16 mt-1" />
            ) : (
              <p className="text-2xl font-bold text-slate-900 mt-1">{value}</p>
            )}
          </div>
          <div className={`w-12 h-12 rounded-lg flex items-center justify-center ${colorClasses[color]}`}>
            <Icon className="w-6 h-6" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

interface QuickActionCardProps {
  title: string;
  description: string;
  icon: React.ElementType;
  link: string;
  color: 'blue' | 'green' | 'purple';
}

const QuickActionCard: React.FC<QuickActionCardProps> = ({
  title,
  description,
  icon: Icon,
  link,
  color,
}) => {
  const colorClasses = {
    blue: 'hover:border-blue-300 hover:bg-blue-50/50',
    green: 'hover:border-green-300 hover:bg-green-50/50',
    purple: 'hover:border-purple-300 hover:bg-purple-50/50',
  };

  return (
    <Link to={link}>
      <Card className={`cursor-pointer transition-all ${colorClasses[color]}`}>
        <CardContent className="p-4 flex items-center gap-4">
          <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-${color}-100`}>
            <Icon className={`w-5 h-5 text-${color}-600`} />
          </div>
          <div className="flex-1">
            <h3 className="font-medium text-slate-900">{title}</h3>
            <p className="text-sm text-slate-500">{description}</p>
          </div>
          <ChevronRight className="w-5 h-5 text-slate-400" />
        </CardContent>
      </Card>
    </Link>
  );
};

export default DashboardPage;
