// ============================================
// Course Detail Page
// ============================================

import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { courseApi, topicApi, examApi, materialApi } from '@/api/client';
import type { Course, Topic, Exam, Material } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';

// Icons
import {
  BookOpen,
  FileQuestion,
  FileText,
  Plus,
  CheckCircle2,
  Download,
  Clock,
  Award,
  ChevronLeft,
  Play,
  Edit,
  Trash2,
  Upload,
  Check,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Course Detail Page Component
// ============================================

const CourseDetailPage: React.FC = () => {
  const { courseId } = useParams<{ courseId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { hasRole } = useAuth();
  
  const levelId = searchParams.get('level') || '';
  const deptId = searchParams.get('dept') || '';

  const [course, setCourse] = useState<Course | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [exams, setExams] = useState<Exam[]>([]);
  const [materials, setMaterials] = useState<Record<number, Material[]>>({});
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('topics');
  const [completedTopics, setCompletedTopics] = useState<number[]>([]);

  // Modals
  const [isTopicModalOpen, setIsTopicModalOpen] = useState(false);
  const [isExamModalOpen, setIsExamModalOpen] = useState(false);
  const [isMaterialModalOpen, setIsMaterialModalOpen] = useState(false);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);

  // Form data
  const [newTopic, setNewTopic] = useState({ name: '' });
  const [newExam, setNewExam] = useState({
    title: '',
    exam_type: 'practice' as 'practice' | 'test' | 'exam',
    duration_mins: 60,
    total_marks: 100,
  });
  const [newMaterial, setNewMaterial] = useState({
    title: '',
    file: null as File | null,
    is_downloadable: true,
  });

  // ============================================
  // Load Data
  // ============================================

  useEffect(() => {
    if (courseId && levelId && deptId) {
      loadCourseData();
    }
  }, [courseId, levelId, deptId]);

  const loadCourseData = async () => {
    if (!levelId || !deptId || !courseId) return;
    
    setIsLoading(true);
    try {
      const lvlId = parseInt(levelId);
      const dptId = parseInt(deptId);
      const crsId = parseInt(courseId);
      
      const [courseData, topicsData, examsData] = await Promise.all([
        courseApi.getById(lvlId, dptId, crsId),
        topicApi.getByCourse(crsId),
        examApi.getByCourse(lvlId, dptId, crsId),
      ]);

      setCourse(courseData);
      setTopics(topicsData);
      setExams(examsData);

      // Load materials for each topic
      const materialsMap: Record<number, Material[]> = {};
      for (const topic of topicsData) {
        try {
          const topicMaterials = await materialApi.getByTopic(topic.id);
          materialsMap[topic.id] = topicMaterials;
        } catch (error) {
          materialsMap[topic.id] = [];
        }
      }
      setMaterials(materialsMap);
    } catch (error) {
      console.error('Failed to load course data:', error);
      toast.error('Failed to load course details');
    } finally {
      setIsLoading(false);
    }
  };

  // ============================================
  // Topic Actions
  // ============================================

  const handleCreateTopic = async () => {
    try {
      await topicApi.create(parseInt(courseId!), newTopic);
      toast.success('Topic created successfully!');
      setIsTopicModalOpen(false);
      setNewTopic({ name: '' });
      loadCourseData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create topic');
    }
  };

  const handleDeleteTopic = async (topicId: number) => {
    if (!confirm('Are you sure you want to delete this topic?')) return;
    
    try {
      await topicApi.delete(parseInt(courseId!), topicId);
      toast.success('Topic deleted successfully!');
      loadCourseData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete topic');
    }
  };

  const handleCompleteTopic = async (topicId: number) => {
    try {
      await topicApi.complete(parseInt(courseId!), topicId);
      setCompletedTopics([...completedTopics, topicId]);
      toast.success('Topic marked as complete!');
    } catch (error: any) {
      toast.error(error.message || 'Failed to complete topic');
    }
  };

  // ============================================
  // Exam Actions
  // ============================================

  const handleCreateExam = async () => {
    try {
      await examApi.create(
        parseInt(levelId),
        parseInt(deptId),
        parseInt(courseId!),
        newExam
      );
      toast.success('Exam created successfully!');
      setIsExamModalOpen(false);
      setNewExam({
        title: '',
        exam_type: 'practice',
        duration_mins: 60,
        total_marks: 100,
      });
      loadCourseData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to create exam');
    }
  };

  const handleDeleteExam = async (examId: number) => {
    if (!confirm('Are you sure you want to delete this exam?')) return;
    
    try {
      await examApi.delete(parseInt(courseId!), examId);
      toast.success('Exam deleted successfully!');
      loadCourseData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to delete exam');
    }
  };

  // ============================================
  // Material Actions
  // ============================================

  const handleCreateMaterial = async () => {
    if (!selectedTopicId || !newMaterial.file) return;

    try {
      const formData = new FormData();
      formData.append('title', newMaterial.title);
      formData.append('file', newMaterial.file);
      formData.append('is_downloadable', newMaterial.is_downloadable.toString());

      await materialApi.create(parseInt(courseId!, 10), selectedTopicId, formData);
      toast.success('Material uploaded successfully!');
      setIsMaterialModalOpen(false);
      setNewMaterial({ title: '', file: null, is_downloadable: true });
      loadCourseData();
    } catch (error: any) {
      toast.error(error.message || 'Failed to upload material');
    }
  };

  // ============================================
  // Render Helpers
  // ============================================

  const getExamTypeColor = (type: string) => {
    switch (type) {
      case 'practice':
        return 'bg-green-100 text-green-700 border-green-200';
      case 'test':
        return 'bg-blue-100 text-blue-700 border-blue-200';
      case 'exam':
        return 'bg-red-100 text-red-700 border-red-200';
      default:
        return 'bg-slate-100 text-slate-700 border-slate-200';
    }
  };

  const progressPercentage = topics.length > 0
    ? (completedTopics.length / topics.length) * 100
    : 0;

  // ============================================
  // Render
  // ============================================

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-32" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!course) {
    return (
      <div className="text-center py-16">
        <BookOpen className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Course not found</h3>
        <Button onClick={() => navigate('/courses')} className="mt-4">
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Courses
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Back Button */}
      <Button variant="ghost" onClick={() => navigate('/courses')}>
        <ChevronLeft className="w-4 h-4 mr-2" />
        Back to Courses
      </Button>

      {/* Course Header */}
      <div>
        <div className="flex items-center gap-3 mb-2">
          <h1 className="text-2xl font-bold text-slate-900">{course.code}</h1>
          <Badge variant="outline" className={course.semester === 'FIRST' 
            ? 'bg-blue-100 text-blue-700' 
            : 'bg-green-100 text-green-700'}>
            {course.semester === 'FIRST' ? '1st' : '2nd'} Semester
          </Badge>
        </div>
        <p className="text-slate-600">{course.title}</p>
        <div className="flex items-center gap-4 mt-2 text-sm text-slate-500">
          <span>{course.level.name}</span>
          <span>•</span>
          <span>{course.department.name}</span>
          {course.teacher && (
            <>
              <span>•</span>
              <span>Instructor: {course.teacher.user.first_name} {course.teacher.user.last_name}</span>
            </>
          )}
        </div>
      </div>

      {/* Progress Bar (Students only) */}
      {hasRole('student') && topics.length > 0 && (
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-slate-700">Course Progress</span>
              <span className="text-sm text-slate-500">{completedTopics.length} of {topics.length} topics</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </CardContent>
        </Card>
      )}

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList>
          <TabsTrigger value="topics">
            <BookOpen className="w-4 h-4 mr-2" />
            Topics ({topics.length})
          </TabsTrigger>
          <TabsTrigger value="exams">
            <FileQuestion className="w-4 h-4 mr-2" />
            Exams ({exams.length})
          </TabsTrigger>
        </TabsList>

        {/* Topics Tab */}
        <TabsContent value="topics" className="space-y-4">
          {hasRole('teacher') && (
            <Button onClick={() => setIsTopicModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Add Topic
            </Button>
          )}

          {topics.length > 0 ? (
            <Accordion type="multiple" className="space-y-2">
              {topics.map((topic, index) => (
                <AccordionItem key={topic.id} value={topic.id.toString()} className="border rounded-lg px-4">
                  <AccordionTrigger className="hover:no-underline">
                    <div className="flex items-center gap-3 text-left">
                      <span className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center text-sm font-medium text-primary">
                        {index + 1}
                      </span>
                      <span className="font-medium">{topic.name}</span>
                      {completedTopics.includes(topic.id) && (
                        <CheckCircle2 className="w-5 h-5 text-green-500" />
                      )}
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="pl-11 space-y-4">
                      {/* Materials */}
                      <div>
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="text-sm font-medium text-slate-700">Materials</h4>
                          {hasRole('teacher') && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedTopicId(topic.id);
                                setIsMaterialModalOpen(true);
                              }}
                            >
                              <Upload className="w-4 h-4 mr-1" />
                              Upload
                            </Button>
                          )}
                        </div>
                        
                        {materials[topic.id]?.length > 0 ? (
                          <div className="space-y-2">
                            {materials[topic.id].map((material) => (
                              <div
                                key={material.id}
                                className="flex items-center justify-between p-2 bg-slate-50 rounded-lg"
                              >
                                <div className="flex items-center gap-2">
                                  <FileText className="w-4 h-4 text-slate-400" />
                                  <span className="text-sm">{material.title}</span>
                                </div>
                                {material.is_downloadable && (
                                  <Button variant="ghost" size="sm" asChild>
                                    <a href={material.file} download>
                                      <Download className="w-4 h-4" />
                                    </a>
                                  </Button>
                                )}
                              </div>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-slate-500">No materials available</p>
                        )}
                      </div>

                      {/* Actions */}
                      <div className="flex gap-2">
                        {hasRole('student') && !completedTopics.includes(topic.id) && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => handleCompleteTopic(topic.id)}
                          >
                            <Check className="w-4 h-4 mr-1" />
                            Mark Complete
                          </Button>
                        )}
                        {hasRole('teacher') && (
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => handleDeleteTopic(topic.id)}
                          >
                            <Trash2 className="w-4 h-4 mr-1" />
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No topics available yet</p>
            </div>
          )}
        </TabsContent>

        {/* Exams Tab */}
        <TabsContent value="exams" className="space-y-4">
          {hasRole('teacher') && (
            <Button onClick={() => setIsExamModalOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Exam
            </Button>
          )}

          {exams.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {exams.map((exam) => (
                <Card key={exam.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{exam.title}</CardTitle>
                        <CardDescription>
                          <Badge variant="outline" className={getExamTypeColor(exam.exam_type)}>
                            {exam.exam_type}
                          </Badge>
                        </CardDescription>
                      </div>
                      {hasRole('teacher') && (
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => handleDeleteExam(exam.id)}
                        >
                          <Trash2 className="w-4 h-4 text-red-500" />
                        </Button>
                      )}
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="flex items-center gap-4 text-sm text-slate-500 mb-4">
                      <div className="flex items-center gap-1">
                        <Clock className="w-4 h-4" />
                        {exam.duration_mins} mins
                      </div>
                      <div className="flex items-center gap-1">
                        <Award className="w-4 h-4" />
                        {exam.total_marks} marks
                      </div>
                    </div>
                    
                    {hasRole('student') && (
                      <Link to={`/courses/${courseId}/exam/${exam.id}?level=${levelId}&dept=${deptId}`}>
                        <Button className="w-full">
                          <Play className="w-4 h-4 mr-2" />
                          Start Exam
                        </Button>
                      </Link>
                    )}
                    
                    {hasRole('teacher') && (
                      <Link to={`/courses/${courseId}/exam/${exam.id}/edit?level=${levelId}&dept=${deptId}`}>
                        <Button variant="outline" className="w-full">
                          <Edit className="w-4 h-4 mr-2" />
                          Manage Questions
                        </Button>
                      </Link>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center py-12">
              <FileQuestion className="w-12 h-12 mx-auto text-slate-300 mb-4" />
              <p className="text-slate-500">No exams available yet</p>
            </div>
          )}
        </TabsContent>
      </Tabs>

      {/* Create Topic Modal */}
      <Dialog open={isTopicModalOpen} onOpenChange={setIsTopicModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add New Topic</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Topic Name</Label>
              <Input
                value={newTopic.name}
                onChange={(e) => setNewTopic({ name: e.target.value })}
                placeholder="e.g., Introduction to..."
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsTopicModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateTopic} disabled={!newTopic.name}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Exam Modal */}
      <Dialog open={isExamModalOpen} onOpenChange={setIsExamModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Exam</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={newExam.title}
                onChange={(e) => setNewExam({ ...newExam, title: e.target.value })}
                placeholder="e.g., Midterm Exam"
              />
            </div>
            <div className="space-y-2">
              <Label>Type</Label>
              <Select
                value={newExam.exam_type}
                onValueChange={(v) => setNewExam({ ...newExam, exam_type: v as 'practice' | 'test' | 'exam' })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="practice">Practice</SelectItem>
                  <SelectItem value="test">Test</SelectItem>
                  <SelectItem value="exam">Exam</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Duration (mins)</Label>
                <Input
                  type="number"
                  value={newExam.duration_mins}
                  onChange={(e) => setNewExam({ ...newExam, duration_mins: parseInt(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label>Total Marks</Label>
                <Input
                  type="number"
                  value={newExam.total_marks}
                  onChange={(e) => setNewExam({ ...newExam, total_marks: parseInt(e.target.value) })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsExamModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateExam} disabled={!newExam.title}>Create</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upload Material Modal */}
      <Dialog open={isMaterialModalOpen} onOpenChange={setIsMaterialModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Material</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label>Title</Label>
              <Input
                value={newMaterial.title}
                onChange={(e) => setNewMaterial({ ...newMaterial, title: e.target.value })}
                placeholder="e.g., Lecture Notes"
              />
            </div>
            <div className="space-y-2">
              <Label>File</Label>
              <Input
                type="file"
                onChange={(e) => setNewMaterial({ ...newMaterial, file: e.target.files?.[0] || null })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsMaterialModalOpen(false)}>Cancel</Button>
            <Button onClick={handleCreateMaterial} disabled={!newMaterial.title || !newMaterial.file}>Upload</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CourseDetailPage;
