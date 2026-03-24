// ============================================
// Performance Analytics Page (Student Only)
// ============================================

import React, { useEffect, useState } from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsApi } from '@/api/client';
import type { Performance } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';

// Charts
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from 'recharts';

// Icons
import {
  TrendingUp,
  Award,
  BookOpen,
  Target,
  AlertCircle,
} from 'lucide-react';

// ============================================
// Performance Page Component
// ============================================

const PerformancePage: React.FC = () => {
  const { hasRole } = useAuth();
  const [performanceData, setPerformanceData] = useState<Performance[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // ============================================
  // Load Data
  // ============================================

  useEffect(() => {
    const loadPerformance = async () => {
      setIsLoading(true);
      try {
        const data = await analyticsApi.getPerformance();
        setPerformanceData(data);
      } catch (error) {
        console.error('Failed to load performance:', error);
      } finally {
        setIsLoading(false);
      }
    };

    if (hasRole('student')) {
      loadPerformance();
    }
  }, [hasRole]);

  // ============================================
  // Stats Calculation
  // ============================================

  const stats = {
    totalCourses: performanceData.length,
    overallAverage: performanceData.length > 0
      ? performanceData.reduce((sum, p) => sum + p.average_score, 0) / performanceData.length
      : 0,
    personalBest: performanceData.length > 0
      ? Math.max(...performanceData.map(p => p.best_score))
      : 0,
    totalAttempts: performanceData.reduce((sum, p) => sum + p.total_attempts, 0),
  };

  // ============================================
  // Chart Data
  // ============================================

  const chartData = performanceData.map((p) => ({
    name: p.course.code,
    average: p.average_score,
    best: p.best_score,
  }));

  // ============================================
  // Render Helpers
  // ============================================

  const getStatusBadge = (score: number) => {
    if (score >= 70) {
      return <Badge className="bg-green-100 text-green-700 border-green-200">Excellent</Badge>;
    } else if (score >= 50) {
      return <Badge className="bg-blue-100 text-blue-700 border-blue-200">Passing</Badge>;
    } else {
      return <Badge className="bg-red-100 text-red-700 border-red-200">Needs Work</Badge>;
    }
  };

  const formatDate = (dateString: string | null) => {
    if (!dateString) return 'Never';
    return new Date(dateString).toLocaleDateString();
  };

  // ============================================
  // Render
  // ============================================

  if (!hasRole('student')) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Access Denied</h3>
        <p className="text-slate-500 mt-1">This page is only available for students.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Performance Analytics</h1>
        <p className="text-slate-500 mt-1">Track your academic progress across all courses</p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          title="Courses Attempted"
          value={stats.totalCourses}
          icon={BookOpen}
          color="blue"
          isLoading={isLoading}
        />
        <StatCard
          title="Overall Average"
          value={`${stats.overallAverage.toFixed(1)}%`}
          icon={TrendingUp}
          color="green"
          isLoading={isLoading}
        />
        <StatCard
          title="Personal Best"
          value={`${stats.personalBest.toFixed(1)}%`}
          icon={Award}
          color="purple"
          isLoading={isLoading}
        />
        <StatCard
          title="Total Attempts"
          value={stats.totalAttempts}
          icon={Target}
          color="orange"
          isLoading={isLoading}
        />
      </div>

      {/* Charts */}
      {performanceData.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-primary" />
                Average vs Best Scores
              </CardTitle>
              <CardDescription>Compare your average and best performance</CardDescription>
            </CardHeader>
            <CardContent>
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
                    }}
                  />
                  <Bar dataKey="average" name="Average Score" fill="#3b82f6" radius={[4, 4, 0, 0]} />
                  <Bar dataKey="best" name="Best Score" fill="#22c55e" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Award className="w-5 h-5 text-primary" />
                Score Trend
              </CardTitle>
              <CardDescription>Your performance trend over time</CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={256}>
                <LineChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 12 }} stroke="#64748b" />
                  <YAxis tick={{ fontSize: 12 }} stroke="#64748b" domain={[0, 100]} />
                  <Tooltip 
                    contentStyle={{ 
                      backgroundColor: 'white', 
                      border: '1px solid #e2e8f0',
                      borderRadius: '8px',
                    }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="average" 
                    name="Average Score" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    dot={{ fill: '#3b82f6' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="best" 
                    name="Best Score" 
                    stroke="#22c55e" 
                    strokeWidth={2}
                    dot={{ fill: '#22c55e' }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Performance Table */}
      <Card>
        <CardHeader>
          <CardTitle>Course Performance Details</CardTitle>
          <CardDescription>Detailed breakdown of your performance per course</CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : performanceData.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Course</TableHead>
                    <TableHead>Average Score</TableHead>
                    <TableHead>Best Score</TableHead>
                    <TableHead>Attempts</TableHead>
                    <TableHead>Last Attempt</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {performanceData.map((performance) => (
                    <TableRow key={performance.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{performance.course.code}</p>
                          <p className="text-sm text-slate-500">{performance.course.title}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Progress 
                            value={performance.average_score} 
                            className="w-20 h-2"
                          />
                          <span className="text-sm">{performance.average_score.toFixed(1)}%</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{performance.best_score.toFixed(1)}%</span>
                      </TableCell>
                      <TableCell>
                        <span className="font-medium">{performance.total_attempts}</span>
                      </TableCell>
                      <TableCell>
                        <span className="text-sm text-slate-500">
                          {formatDate(performance.last_attempt_date)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {getStatusBadge(performance.average_score)}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <TrendingUp className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No performance data available yet</p>
              <p className="text-sm text-slate-400">Take some exams to see your analytics</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

// ============================================
// Stat Card Component
// ============================================

interface StatCardProps {
  title: string;
  value: string | number;
  icon: React.ElementType;
  color: 'blue' | 'green' | 'orange' | 'purple';
  isLoading?: boolean;
}

const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color, isLoading }) => {
  const colorClasses = {
    blue: 'bg-blue-50 text-blue-600',
    green: 'bg-green-50 text-green-600',
    orange: 'bg-orange-50 text-orange-600',
    purple: 'bg-purple-50 text-purple-600',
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

export default PerformancePage;
