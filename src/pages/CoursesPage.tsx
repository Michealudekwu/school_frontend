// ============================================
// Courses List Page
// ============================================

import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/contexts/useAuth';
import { courseApi, departmentApi, levelApi, enrollmentApi } from '@/api/client';
import type { Course, Department, Level } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';

// Icons
import {
  BookOpen,
  Plus,
  Search,
  User,
  ChevronRight,
  Building2,
  Layers,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Courses Page Component
// ============================================

const CoursesPage: React.FC = () => {
  const { teacherProfile, studentProfile, user } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [levels, setLevels] = useState<Level[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedSemester, setSelectedSemester] = useState<'ALL' | 'FIRST' | 'SECOND'>('ALL');
  const [selectedLevel, setSelectedLevel] = useState<string>('');
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [enrolledCourseIds, setEnrolledCourseIds] = useState<Set<number>>(new Set());

  // Create course modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [newCourse, setNewCourse] = useState({
    code: '',
    title: '',
    semester: 'FIRST' as 'FIRST' | 'SECOND',
    level: '',
    department: '',
  });

  // ============================================
  // Load Data
  // ============================================

  const fetchCoursesForFilters = useCallback(async () => {
    if (!selectedLevel || !selectedDepartment) return;
    setIsLoading(true);
    try {
      const raw = await courseApi.getByLevelAndDepartment(
        parseInt(selectedLevel, 10),
        parseInt(selectedDepartment, 10)
      );
      setCourses(
        teacherProfile
          ? raw.filter((c) => c.teacher?.id === teacherProfile.id)
          : raw
      );
    } catch (error) {
      console.error('Failed to load courses:', error);
      toast.error('Failed to load courses');
    } finally {
      setIsLoading(false);
    }
  }, [selectedLevel, selectedDepartment, teacherProfile?.id]);

  // Departments, levels, and student enrollments only (never call /enrollments/ unless studentProfile exists).
  useEffect(() => {
    if (!user) return;

    const loadMeta = async () => {
      try {
        const [depts, lvls] = await Promise.all([departmentApi.getAll(), levelApi.getAll()]);
        setDepartments(depts);
        setLevels(lvls);

        if (studentProfile != null) {
          const enrollments = await enrollmentApi.getMyEnrollments();
          setEnrolledCourseIds(new Set(enrollments.map((e) => e.course.id)));
        } else {
          setEnrolledCourseIds(new Set());
        }

        if (depts.length > 0) setSelectedDepartment(depts[0].id.toString());
        if (lvls.length > 0) setSelectedLevel(lvls[0].id.toString());
      } catch (error) {
        console.error('Failed to load courses metadata:', error);
        toast.error('Failed to load courses');
      }
    };

    void loadMeta();
  }, [user?.id, studentProfile?.id]);

  useEffect(() => {
    if (!user || !selectedLevel || !selectedDepartment) return;
    void fetchCoursesForFilters();
  }, [user?.id, selectedLevel, selectedDepartment, fetchCoursesForFilters]);

  // ============================================
  // Create Course
  // ============================================

  const handleCreateCourse = async () => {
    try {
      await courseApi.create(
        parseInt(newCourse.level),
        parseInt(newCourse.department),
        {
          code: newCourse.code,
          title: newCourse.title,
          semester: newCourse.semester,
          level: parseInt(newCourse.level),
          department: parseInt(newCourse.department),
        }
      );
      toast.success('Course created successfully!');
      setIsCreateModalOpen(false);
      void fetchCoursesForFilters();
      setNewCourse({
        code: '',
        title: '',
        semester: 'FIRST',
        level: '',
        department: '',
      });
    } catch (error: any) {
      toast.error(error.message || 'Failed to create course');
    }
  };

  // ============================================
  // Filter Courses
  // ============================================

  const filteredCourses = courses.filter((course) => {
    const matchesSearch = 
      course.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
      course.title.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesSemester = selectedSemester === 'ALL' || course.semester === selectedSemester;
    
    return matchesSearch && matchesSemester;
  });

  // ============================================
  // Enroll in Course
  // ============================================

  const handleEnroll = async (courseId: number) => {
    try {
      await courseApi.enroll(courseId);
      setEnrolledCourseIds((prev) => new Set([...prev, courseId]));
      toast.success('Successfully enrolled in course!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to enroll in course');
    }
  };

  // ============================================
  // Render
  // ============================================

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Courses</h1>
          <p className="text-slate-500 mt-1">Browse and manage your courses</p>
        </div>
        
        {teacherProfile && (
          <Button onClick={() => setIsCreateModalOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            New Course
          </Button>
        )}
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col md:flex-row gap-4">
            {/* Search */}
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input
                placeholder="Search courses..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Level Filter */}
            <div className="w-full md:w-48">
              <Select value={selectedLevel} onValueChange={setSelectedLevel}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Level" />
                </SelectTrigger>
                <SelectContent>
                  {levels.map((level) => (
                    <SelectItem key={level.id} value={level.id.toString()}>
                      {level.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Department Filter */}
            <div className="w-full md:w-48">
              <Select value={selectedDepartment} onValueChange={setSelectedDepartment}>
                <SelectTrigger>
                  <SelectValue placeholder="Select Department" />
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
          </div>
        </CardContent>
      </Card>

      {/* Semester Tabs */}
      <Tabs value={selectedSemester} onValueChange={(v) => setSelectedSemester(v as 'ALL' | 'FIRST' | 'SECOND')}>
        <TabsList className="grid w-full grid-cols-3 md:w-auto">
          <TabsTrigger value="ALL">All</TabsTrigger>
          <TabsTrigger value="FIRST">First Semester</TabsTrigger>
          <TabsTrigger value="SECOND">Second Semester</TabsTrigger>
        </TabsList>

        <TabsContent value={selectedSemester} className="mt-6">
          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[1, 2, 3, 4, 5, 6].map((i) => (
                <Skeleton key={i} className="h-48" />
              ))}
            </div>
          ) : filteredCourses.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredCourses.map((course) => (
                <CourseCard
                  key={course.id}
                  course={course}
                  isEnrolled={enrolledCourseIds.has(course.id)}
                  onEnroll={studentProfile ? handleEnroll : undefined}
                />
              ))}
            </div>
          ) : (
            <div className="text-center py-16">
              <BookOpen className="w-16 h-16 mx-auto text-slate-300 mb-4" />
              <h3 className="text-lg font-medium text-slate-900">No courses found</h3>
              <p className="text-slate-500 mt-1">
                {searchQuery 
                  ? 'Try adjusting your search query' 
                  : 'No courses available for the selected filters'}
              </p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Course Modal */}
      <Dialog open={isCreateModalOpen} onOpenChange={setIsCreateModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Create New Course</DialogTitle>
            <DialogDescription>
              Add a new course to the platform
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="course-code">Course Code *</Label>
              <Input
                id="course-code"
                placeholder="e.g., CSC401"
                value={newCourse.code}
                onChange={(e) => setNewCourse({ ...newCourse, code: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="course-title">Course Title *</Label>
              <Input
                id="course-title"
                placeholder="e.g., Data Structures"
                value={newCourse.title}
                onChange={(e) => setNewCourse({ ...newCourse, title: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="course-semester">Semester *</Label>
              <Select
                value={newCourse.semester}
                onValueChange={(v) => setNewCourse({ ...newCourse, semester: v as 'FIRST' | 'SECOND' })}
              >
                <SelectTrigger id="course-semester">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="FIRST">First Semester</SelectItem>
                  <SelectItem value="SECOND">Second Semester</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="course-level">Level *</Label>
              <Select
                value={newCourse.level}
                onValueChange={(v) => setNewCourse({ ...newCourse, level: v })}
              >
                <SelectTrigger id="course-level">
                  <SelectValue placeholder="Select level" />
                </SelectTrigger>
                <SelectContent>
                  {levels.map((level) => (
                    <SelectItem key={level.id} value={level.id.toString()}>
                      {level.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="course-dept">Department *</Label>
              <Select
                value={newCourse.department}
                onValueChange={(v) => setNewCourse({ ...newCourse, department: v })}
              >
                <SelectTrigger id="course-dept">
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
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateModalOpen(false)}>
              Cancel
            </Button>
            <Button 
              onClick={handleCreateCourse}
              disabled={!newCourse.code || !newCourse.title || !newCourse.level || !newCourse.department}
            >
              Create Course
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

// ============================================
// Course Card Component
// ============================================

interface CourseCardProps {
  course: Course;
  isEnrolled?: boolean;
  onEnroll?: (courseId: number) => void;
}

const CourseCard: React.FC<CourseCardProps> = ({ course, isEnrolled = false, onEnroll }) => {
  const [enrolling, setEnrolling] = useState(false);

  const getSemesterColor = (semester: string) => {
    return semester === 'FIRST' 
      ? 'bg-blue-100 text-blue-700 border-blue-200' 
      : 'bg-green-100 text-green-700 border-green-200';
  };

  const handleEnrollClick = async (e: React.MouseEvent) => {
    e.preventDefault(); // prevent Link navigation
    if (!onEnroll || isEnrolled || enrolling) return;
    setEnrolling(true);
    try {
      await onEnroll(course.id);
    } finally {
      setEnrolling(false);
    }
  };

  return (
    <Link to={`/courses/${course.id}?level=${course.level.id}&dept=${course.department.id}`}>
      <Card className="h-full cursor-pointer hover:shadow-lg transition-shadow group">
        <CardHeader className="pb-3">
          <div className="flex items-start justify-between">
            <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center group-hover:bg-primary group-hover:text-primary-foreground transition-colors">
              <BookOpen className="w-6 h-6 text-primary group-hover:text-primary-foreground" />
            </div>
            <Badge variant="outline" className={getSemesterColor(course.semester)}>
              {course.semester === 'FIRST' ? '1st' : '2nd'} Sem
            </Badge>
          </div>
          <CardTitle className="text-lg mt-3">{course.code}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-slate-600 line-clamp-2 mb-3">{course.title}</p>
          
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Layers className="w-4 h-4" />
              <span>{course.level.name}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <Building2 className="w-4 h-4" />
              <span className="truncate">{course.department.name}</span>
            </div>
            {course.teacher && (
              <div className="flex items-center gap-2 text-sm text-slate-500">
                <User className="w-4 h-4" />
                <span>{course.teacher.user.first_name} {course.teacher.user.last_name}</span>
              </div>
            )}
          </div>

          <div className="mt-4 pt-4 border-t flex items-center justify-between">
            <span className="text-sm text-slate-500">View Details</span>
            <div className="flex items-center gap-2">
              {onEnroll && (
                <Button
                  size="sm"
                  variant={isEnrolled ? 'outline' : 'default'}
                  disabled={isEnrolled || enrolling}
                  onClick={handleEnrollClick}
                  className="text-xs"
                >
                  {isEnrolled ? 'Enrolled' : enrolling ? 'Enrolling...' : 'Enroll'}
                </Button>
              )}
              <ChevronRight className="w-4 h-4 text-slate-400 group-hover:text-primary transition-colors" />
            </div>
          </div>
        </CardContent>
      </Card>
    </Link>
  );
};

export default CoursesPage;
