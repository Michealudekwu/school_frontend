// ============================================
// Exam Edit Page - Create & Manage Questions
// ============================================

import React, { useEffect, useState, type FC } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { examApi, questionApi, optionApi } from '@/api/client';
import type { Exam, Question, Option } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';

// Icons
import {
  ChevronLeft,
  Plus,
  Edit,
  Trash2,
  AlertCircle,
  BookOpen,
  Award,
  CheckCircle2,
  ListChecks,
  ToggleLeft,
  Save,
  X,
  HelpCircle,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Local Types
// ============================================

interface QuestionFormData {
  question_text: string;
  questin_type: 'mcq' | 'true_false';
  mark: number;
}

interface OptionFormData {
  option_value: string;
  is_answer: boolean;
}

const defaultQuestionForm: QuestionFormData = {
  question_text: '',
  questin_type: 'mcq',
  mark: 1,
};

const defaultOptionForm: OptionFormData = {
  option_value: '',
  is_answer: false,
};

// ============================================
// Exam Edit Page Component
// ============================================

const ExamEditPage: FC = () => {
  const { courseId, examId } = useParams<{ courseId: string; examId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const levelId = searchParams.get('level') || '';
  const deptId = searchParams.get('dept') || '';

  // Core data
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Selected question for option management
  const [selectedQuestion, setSelectedQuestion] = useState<Question | null>(null);
  const [questionOptions, setQuestionOptions] = useState<Option[]>([]);
  const [isLoadingOptions, setIsLoadingOptions] = useState(false);

  // Question modal
  const [isQuestionModalOpen, setIsQuestionModalOpen] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState<Question | null>(null);
  const [questionForm, setQuestionForm] = useState<QuestionFormData>(defaultQuestionForm);
  const [isSavingQuestion, setIsSavingQuestion] = useState(false);

  // Option modal
  const [isOptionModalOpen, setIsOptionModalOpen] = useState(false);
  const [editingOption, setEditingOption] = useState<Option | null>(null);
  const [optionForm, setOptionForm] = useState<OptionFormData>(defaultOptionForm);
  const [isSavingOption, setIsSavingOption] = useState(false);

  // Delete confirmations
  const [deletingQuestionId, setDeletingQuestionId] = useState<number | null>(null);
  const [deletingOptionId, setDeletingOptionId] = useState<number | null>(null);

  // ============================================
  // Load Data
  // ============================================

  useEffect(() => {
    if (courseId && examId) {
      loadExamData();
    }
  }, [courseId, examId]);

  const loadExamData = async () => {
    setIsLoading(true);
    try {
      const [examData, questionsData] = await Promise.all([
        examApi.getById(parseInt(courseId!), parseInt(examId!)),
        questionApi.getByExam(parseInt(courseId!), parseInt(examId!)),
      ]);
      setExam(examData);
      setQuestions(questionsData);

      // Auto-select first question if available
      if (questionsData.length > 0 && !selectedQuestion) {
        handleSelectQuestion(questionsData[0]);
      }
    } catch (error) {
      console.error('Failed to load exam:', error);
      toast.error('Failed to load exam data');
    } finally {
      setIsLoading(false);
    }
  };

  const handleSelectQuestion = async (question: Question) => {
    setSelectedQuestion(question);
    setIsLoadingOptions(true);
    try {
      const options = await optionApi.getByQuestion(
        parseInt(courseId!),
        parseInt(examId!),
        question.id
      );
      setQuestionOptions(options);
    } catch (error) {
      console.error('Failed to load options:', error);
      toast.error('Failed to load options');
    } finally {
      setIsLoadingOptions(false);
    }
  };

  // ============================================
  // Question CRUD
  // ============================================

  const openCreateQuestion = () => {
    setEditingQuestion(null);
    setQuestionForm(defaultQuestionForm);
    setIsQuestionModalOpen(true);
  };

  const openEditQuestion = (question: Question, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingQuestion(question);
    setQuestionForm({
      question_text: question.question_text,
      questin_type: question.questin_type,
      mark: question.mark,
    });
    setIsQuestionModalOpen(true);
  };

  const handleSaveQuestion = async () => {
    if (!questionForm.question_text.trim()) {
      toast.error('Question text is required');
      return;
    }
    if (questionForm.mark <= 0) {
      toast.error('Mark must be greater than 0');
      return;
    }

    setIsSavingQuestion(true);
    try {
      if (editingQuestion) {
        const updated = await questionApi.update(
          parseInt(courseId!),
          parseInt(examId!),
          editingQuestion.id,
          questionForm
        );
        setQuestions((prev) => prev.map((q) => (q.id === updated.id ? updated : q)));
        if (selectedQuestion?.id === updated.id) {
          setSelectedQuestion(updated);
        }
        toast.success('Question updated');
      } else {
        const created = await questionApi.create(
          parseInt(courseId!),
          parseInt(examId!),
          questionForm
        );
        setQuestions((prev) => [...prev, created]);
        toast.success('Question created');
        // Auto-select the new question
        handleSelectQuestion(created);
      }
      setIsQuestionModalOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save question';
      toast.error(message);
    } finally {
      setIsSavingQuestion(false);
    }
  };

  const handleDeleteQuestion = async (questionId: number) => {
    try {
      await questionApi.delete(parseInt(courseId!), parseInt(examId!), questionId);
      setQuestions((prev) => prev.filter((q) => q.id !== questionId));
      if (selectedQuestion?.id === questionId) {
        setSelectedQuestion(null);
        setQuestionOptions([]);
      }
      toast.success('Question deleted');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete question';
      toast.error(message);
    } finally {
      setDeletingQuestionId(null);
    }
  };

  // ============================================
  // Option CRUD
  // ============================================

  const openCreateOption = () => {
    setEditingOption(null);
    setOptionForm(defaultOptionForm);
    setIsOptionModalOpen(true);
  };

  const openEditOption = (option: Option) => {
    setEditingOption(option);
    setOptionForm({
      option_value: option.option_value,
      is_answer: option.is_answer,
    });
    setIsOptionModalOpen(true);
  };

  const handleSaveOption = async () => {
    if (!optionForm.option_value.trim()) {
      toast.error('Option text is required');
      return;
    }
    if (!selectedQuestion) return;

    setIsSavingOption(true);
    try {
      if (editingOption) {
        const updated = await optionApi.update(
          parseInt(courseId!),
          parseInt(examId!),
          selectedQuestion.id,
          editingOption.id,
          optionForm
        );
        setQuestionOptions((prev) => prev.map((o) => (o.id === updated.id ? updated : o)));
        toast.success('Option updated');
      } else {
        const created = await optionApi.create(
          parseInt(courseId!),
          parseInt(examId!),
          selectedQuestion.id,
          optionForm
        );
        setQuestionOptions((prev) => [...prev, created]);
        toast.success('Option added');
      }
      setIsOptionModalOpen(false);
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to save option';
      toast.error(message);
    } finally {
      setIsSavingOption(false);
    }
  };

  const handleDeleteOption = async (optionId: number) => {
    if (!selectedQuestion) return;
    try {
      await optionApi.delete(
        parseInt(courseId!),
        parseInt(examId!),
        selectedQuestion.id,
        optionId
      );
      setQuestionOptions((prev) => prev.filter((o) => o.id !== optionId));
      toast.success('Option deleted');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to delete option';
      toast.error(message);
    } finally {
      setDeletingOptionId(null);
    }
  };

  // ============================================
  // Helpers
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

  const totalMarks = questions.reduce((sum, q) => sum + q.mark, 0);

  // ============================================
  // Render Loading
  // ============================================

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96" />
          <Skeleton className="h-96 lg:col-span-2" />
        </div>
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Exam not found</h3>
        <Button
          onClick={() => navigate(`/courses/${courseId}?level=${levelId}&dept=${deptId}`)}
          className="mt-4"
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Course
        </Button>
      </div>
    );
  }

  // ============================================
  // Main Render
  // ============================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => navigate(`/courses/${courseId}?level=${levelId}&dept=${deptId}`)}
          >
            <ChevronLeft className="w-4 h-4 mr-1" />
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold text-slate-900">{exam.title}</h1>
              <Badge variant="outline" className={getExamTypeColor(exam.exam_type)}>
                {exam.exam_type}
              </Badge>
            </div>
            <p className="text-sm text-slate-500 mt-0.5">
              Manage questions and answer options
            </p>
          </div>
        </div>

        {/* Exam Stats */}
        <div className="hidden md:flex items-center gap-4 text-sm">
          <div className="flex items-center gap-1.5 text-slate-600">
            <BookOpen className="w-4 h-4" />
            <span>{questions.length} questions</span>
          </div>
          <div className="flex items-center gap-1.5 text-slate-600">
            <Award className="w-4 h-4" />
            <span>{totalMarks} / {exam.total_marks} marks assigned</span>
          </div>
        </div>
      </div>

      {/* Marks Warning */}
      {totalMarks !== exam.total_marks && questions.length > 0 && (
        <Alert>
          <AlertCircle className="w-4 h-4" />
          <AlertDescription>
            Total marks assigned ({totalMarks}) {totalMarks > exam.total_marks ? 'exceeds' : 'is less than'} the exam total ({exam.total_marks}). Adjust question marks accordingly.
          </AlertDescription>
        </Alert>
      )}

      {/* Main Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">

        {/* LEFT: Questions List */}
        <div className="lg:col-span-2 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700 uppercase tracking-wide">
              Questions ({questions.length})
            </h2>
            <Button size="sm" onClick={openCreateQuestion}>
              <Plus className="w-4 h-4 mr-1" />
              Add Question
            </Button>
          </div>

          {questions.length === 0 ? (
            <Card className="border-dashed">
              <CardContent className="py-12 text-center">
                <HelpCircle className="w-10 h-10 mx-auto text-slate-300 mb-3" />
                <p className="text-sm font-medium text-slate-600">No questions yet</p>
                <p className="text-xs text-slate-400 mt-1 mb-4">
                  Add your first question to get started
                </p>
                <Button size="sm" onClick={openCreateQuestion}>
                  <Plus className="w-4 h-4 mr-1" />
                  Add Question
                </Button>
              </CardContent>
            </Card>
          ) : (
            <ScrollArea className="h-[calc(100vh-16rem)]">
              <div className="space-y-2 pr-2">
                {questions.map((question, index) => (
                  <Card
                    key={question.id}
                    className={`cursor-pointer transition-all hover:shadow-md ${
                      selectedQuestion?.id === question.id
                        ? 'ring-2 ring-primary border-primary'
                        : 'hover:border-slate-300'
                    }`}
                    onClick={() => handleSelectQuestion(question)}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1.5">
                            <span className="text-xs font-semibold text-slate-400">Q{index + 1}</span>
                            <Badge variant="outline" className="text-xs px-1.5 py-0">
                              {question.questin_type === 'mcq' ? (
                                <><ListChecks className="w-3 h-3 mr-1" />MCQ</>
                              ) : (
                                <><ToggleLeft className="w-3 h-3 mr-1" />T/F</>
                              )}
                            </Badge>
                            <Badge variant="secondary" className="text-xs px-1.5 py-0">
                              {question.mark}pt
                            </Badge>
                          </div>
                          <p className="text-sm text-slate-700 line-clamp-2">
                            {question.question_text}
                          </p>
                          {question.options && (
                            <p className="text-xs text-slate-400 mt-1.5">
                              {question.options.length} option{question.options.length !== 1 ? 's' : ''}
                              {question.options.some((o) => o.is_answer) ? (
                                <span className="text-green-600 ml-1">· answer set</span>
                              ) : (
                                <span className="text-amber-500 ml-1">· no answer set</span>
                              )}
                            </p>
                          )}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={(e) => openEditQuestion(question, e)}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={(e) => {
                              e.stopPropagation();
                              setDeletingQuestionId(question.id);
                            }}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </div>

        {/* RIGHT: Options Panel */}
        <div className="lg:col-span-3">
          {!selectedQuestion ? (
            <Card className="border-dashed h-full">
              <CardContent className="flex flex-col items-center justify-center h-full py-20 text-center">
                <ListChecks className="w-12 h-12 text-slate-200 mb-3" />
                <p className="text-sm font-medium text-slate-500">
                  Select a question to manage its options
                </p>
                <p className="text-xs text-slate-400 mt-1">
                  Click any question on the left to view and edit its answer choices
                </p>
              </CardContent>
            </Card>
          ) : (
            <Card className="h-full flex flex-col">
              <CardHeader className="border-b pb-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-2">
                      <Badge variant="outline" className="text-xs">
                        {selectedQuestion.questin_type === 'mcq' ? 'Multiple Choice' : 'True / False'}
                      </Badge>
                      <Badge variant="secondary" className="text-xs">
                        {selectedQuestion.mark} mark{selectedQuestion.mark !== 1 ? 's' : ''}
                      </Badge>
                    </div>
                    <CardTitle className="text-base leading-snug">
                      {selectedQuestion.question_text}
                    </CardTitle>
                    <CardDescription className="mt-1 text-xs">
                      {selectedQuestion.questin_type === 'true_false'
                        ? 'True/False question — add "True" and "False" as options and mark the correct one.'
                        : 'Add answer options below and mark the correct answer.'}
                    </CardDescription>
                  </div>
                  <Button size="sm" onClick={openCreateOption}>
                    <Plus className="w-4 h-4 mr-1" />
                    Add Option
                  </Button>
                </div>
              </CardHeader>

              <CardContent className="flex-1 pt-4">
                {isLoadingOptions ? (
                  <div className="space-y-3">
                    {[1, 2, 3].map((i) => (
                      <Skeleton key={i} className="h-14" />
                    ))}
                  </div>
                ) : questionOptions.length === 0 ? (
                  <div className="text-center py-12">
                    <ListChecks className="w-10 h-10 mx-auto text-slate-200 mb-3" />
                    <p className="text-sm text-slate-500 font-medium">No options yet</p>
                    <p className="text-xs text-slate-400 mt-1 mb-4">
                      Add answer choices for this question
                    </p>
                    <Button size="sm" variant="outline" onClick={openCreateOption}>
                      <Plus className="w-4 h-4 mr-1" />
                      Add First Option
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {questionOptions.map((option, idx) => (
                      <div
                        key={option.id}
                        className={`flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                          option.is_answer
                            ? 'border-green-200 bg-green-50'
                            : 'border-slate-200 bg-slate-50'
                        }`}
                      >
                        {/* Letter Badge */}
                        <span
                          className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-semibold flex-shrink-0 ${
                            option.is_answer
                              ? 'bg-green-500 text-white'
                              : 'bg-slate-200 text-slate-600'
                          }`}
                        >
                          {String.fromCharCode(65 + idx)}
                        </span>

                        {/* Option Text */}
                        <span className="flex-1 text-sm text-slate-800">{option.option_value}</span>

                        {/* Correct Badge */}
                        {option.is_answer && (
                          <div className="flex items-center gap-1 text-green-600 text-xs font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Correct
                          </div>
                        )}

                        {/* Actions */}
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => openEditOption(option)}
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-500 hover:text-red-600 hover:bg-red-50"
                            onClick={() => setDeletingOptionId(option.id)}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}

                    {/* Validation hint */}
                    {!questionOptions.some((o) => o.is_answer) && (
                      <Alert className="mt-3">
                        <AlertCircle className="w-4 h-4" />
                        <AlertDescription className="text-xs">
                          No correct answer has been marked for this question. Edit an option and toggle "Mark as correct answer".
                        </AlertDescription>
                      </Alert>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* ============================================
          Question Modal (Create / Edit)
          ============================================ */}
      <Dialog open={isQuestionModalOpen} onOpenChange={setIsQuestionModalOpen}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingQuestion ? 'Edit Question' : 'New Question'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Question Text */}
            <div className="space-y-2">
              <Label htmlFor="question_text">Question Text *</Label>
              <Textarea
                id="question_text"
                placeholder="Enter the question..."
                rows={3}
                value={questionForm.question_text}
                onChange={(e) =>
                  setQuestionForm((prev) => ({ ...prev, question_text: e.target.value }))
                }
              />
            </div>

            {/* Question Type */}
            <div className="space-y-2">
              <Label htmlFor="question_type">Question Type *</Label>
              <Select
                value={questionForm.questin_type}
                onValueChange={(value: 'mcq' | 'true_false') =>
                  setQuestionForm((prev) => ({ ...prev, questin_type: value }))
                }
              >
                <SelectTrigger id="question_type">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="mcq">
                    <div className="flex items-center gap-2">
                      <ListChecks className="w-4 h-4" />
                      Multiple Choice (MCQ)
                    </div>
                  </SelectItem>
                  <SelectItem value="true_false">
                    <div className="flex items-center gap-2">
                      <ToggleLeft className="w-4 h-4" />
                      True / False
                    </div>
                  </SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Mark */}
            <div className="space-y-2">
              <Label htmlFor="mark">Mark *</Label>
              <Input
                id="mark"
                type="number"
                min={1}
                value={questionForm.mark}
                onChange={(e) =>
                  setQuestionForm((prev) => ({ ...prev, mark: parseInt(e.target.value) || 1 }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsQuestionModalOpen(false)}
              disabled={isSavingQuestion}
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
            <Button onClick={handleSaveQuestion} disabled={isSavingQuestion}>
              <Save className="w-4 h-4 mr-1" />
              {isSavingQuestion ? 'Saving...' : editingQuestion ? 'Update' : 'Create'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================
          Option Modal (Create / Edit)
          ============================================ */}
      <Dialog open={isOptionModalOpen} onOpenChange={setIsOptionModalOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {editingOption ? 'Edit Option' : 'New Option'}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-2">
            {/* Option Value */}
            <div className="space-y-2">
              <Label htmlFor="option_value">Option Text *</Label>
              <Input
                id="option_value"
                placeholder={
                  selectedQuestion?.questin_type === 'true_false'
                    ? 'e.g. True or False'
                    : 'Enter the answer option...'
                }
                value={optionForm.option_value}
                onChange={(e) =>
                  setOptionForm((prev) => ({ ...prev, option_value: e.target.value }))
                }
              />
            </div>

            {/* Is Answer */}
            <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg border">
              <div>
                <Label htmlFor="is_answer" className="font-medium cursor-pointer">
                  Mark as correct answer
                </Label>
                <p className="text-xs text-slate-500 mt-0.5">
                  Toggle this on if this option is the correct answer
                </p>
              </div>
              <Switch
                id="is_answer"
                checked={optionForm.is_answer}
                onCheckedChange={(checked) =>
                  setOptionForm((prev) => ({ ...prev, is_answer: checked }))
                }
              />
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsOptionModalOpen(false)}
              disabled={isSavingOption}
            >
              <X className="w-4 h-4 mr-1" />
              Cancel
            </Button>
            <Button onClick={handleSaveOption} disabled={isSavingOption}>
              <Save className="w-4 h-4 mr-1" />
              {isSavingOption ? 'Saving...' : editingOption ? 'Update' : 'Add Option'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================
          Delete Question Confirmation
          ============================================ */}
      <Dialog
        open={deletingQuestionId !== null}
        onOpenChange={() => setDeletingQuestionId(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Question?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 py-2">
            This will permanently delete the question and all its answer options. This action cannot
            be undone.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingQuestionId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingQuestionId && handleDeleteQuestion(deletingQuestionId)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ============================================
          Delete Option Confirmation
          ============================================ */}
      <Dialog
        open={deletingOptionId !== null}
        onOpenChange={() => setDeletingOptionId(null)}
      >
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle>Delete Option?</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-slate-600 py-2">
            This will permanently remove this answer option from the question.
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeletingOptionId(null)}>
              Cancel
            </Button>
            <Button
              variant="destructive"
              onClick={() => deletingOptionId && handleDeleteOption(deletingOptionId)}
            >
              <Trash2 className="w-4 h-4 mr-1" />
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ExamEditPage;
