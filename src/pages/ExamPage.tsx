// ============================================
// Exam Page - 3 Phases: Ready, Taking, Results
// ============================================

import { useEffect, useState, type FC } from 'react';
import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { examApi, attemptApi, questionApi } from '@/api/client';
import type { Exam, Question, Attempt, ExamResultRow } from '@/types';

// UI Components
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Skeleton } from '@/components/ui/skeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { ScrollArea } from '@/components/ui/scroll-area';

// Icons
import {
  Clock,
  Play,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Award,
  RotateCcw,
  BookOpen,
} from 'lucide-react';
import { toast } from 'sonner';

// ============================================
// Types
// ============================================

type ExamPhase = 'ready' | 'taking' | 'results';

// ============================================
// Exam Page Component
// ============================================

const ExamPage: FC = () => {
  const { courseId, examId } = useParams<{ courseId: string; examId: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const levelId = searchParams.get('level') || '';
  const deptId = searchParams.get('dept') || '';

  // State
  const [phase, setPhase] = useState<ExamPhase>('ready');
  const [exam, setExam] = useState<Exam | null>(null);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [, setAttempt] = useState<Attempt | null>(null);
  const [resultRows, setResultRows] = useState<ExamResultRow[]>([]);
  const [lastScore, setLastScore] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Exam taking state
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // ============================================
  // Load Exam Data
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
      setTimeRemaining(examData.duration_mins * 60); // Convert to seconds
    } catch (error) {
      console.error('Failed to load exam:', error);
      toast.error('Failed to load exam');
    } finally {
      setIsLoading(false);
    }
  };

  // ============================================
  // Phase 1: Ready - Start Exam
  // ============================================

  const handleStartExam = async () => {
    if (!courseId || !examId) return;
    try {
      const attemptData = await attemptApi.startExam(parseInt(courseId, 10), parseInt(examId, 10));
      setAttempt(attemptData);

      if (attemptData.is_submitted && exam?.exam_type === 'exam') {
        await loadResults();
        return;
      }

      setPhase('taking');
      toast.success('Exam started! Good luck!');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to start exam';
      toast.error(message);
    }
  };

  // ============================================
  // Phase 2: Taking - Timer & Auto-submit
  // ============================================

  // Timer effect
  useEffect(() => {
    if (phase !== 'taking') return;

    const timer = setInterval(() => {
      setTimeRemaining((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          handleSubmitExam();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [phase]);

  const formatTime = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleAnswerSelect = (questionId: number, optionId: number) => {
    setAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleSubmitExam = async () => {
    if (isSubmitting) return;
    
    setIsSubmitting(true);
    try {
      const answerArray = Object.entries(answers).map(([question, option]) => ({
        question: parseInt(question),
        option: option,
      }));

      const submitRes = await attemptApi.submitExam(parseInt(courseId!, 10), parseInt(examId!, 10), {
        answers: answerArray,
      });
      setLastScore(submitRes.score);
      toast.success('Exam submitted successfully!');

      await loadResults();
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to submit exam';
      toast.error(message);
    } finally {
      setIsSubmitting(false);
    }
  };

  // ============================================
  // Phase 3: Results
  // ============================================

  const loadResults = async () => {
    if (!courseId || !examId) return;
    try {
      const resultsData = await attemptApi.getResults(parseInt(courseId, 10), parseInt(examId, 10));
      setResultRows(resultsData);
      setPhase('results');
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to load results';
      toast.error(message);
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

  const getQuestionStatus = (index: number): 'unanswered' | 'answered' | 'current' => {
    if (index === currentQuestionIndex) return 'current';
    const question = questions[index];
    return answers[question.id] ? 'answered' : 'unanswered';
  };

  // ============================================
  // Render Loading
  // ============================================

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-48" />
      </div>
    );
  }

  if (!exam) {
    return (
      <div className="text-center py-16">
        <AlertCircle className="w-16 h-16 mx-auto text-slate-300 mb-4" />
        <h3 className="text-lg font-medium text-slate-900">Exam not found</h3>
        <Button onClick={() => navigate(`/courses/${courseId}?level=${levelId}&dept=${deptId}`)} className="mt-4">
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Course
        </Button>
      </div>
    );
  }

  // ============================================
  // Phase 1: Ready Screen
  // ============================================

  if (phase === 'ready') {
    return (
      <div className="max-w-2xl mx-auto space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate(`/courses/${courseId}?level=${levelId}&dept=${deptId}`)}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Course
        </Button>

        <Card className="text-center">
          <CardHeader>
            <div className="mx-auto w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mb-4">
              <Award className="w-10 h-10 text-primary" />
            </div>
            <CardTitle className="text-2xl">{exam.title}</CardTitle>
            <CardDescription>
              <Badge variant="outline" className={getExamTypeColor(exam.exam_type)}>
                {exam.exam_type}
              </Badge>
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-3 gap-4">
              <div className="p-4 bg-slate-50 rounded-lg">
                <Clock className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                <p className="text-2xl font-bold">{exam.duration_mins}</p>
                <p className="text-sm text-slate-500">Minutes</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <BookOpen className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                <p className="text-2xl font-bold">{questions.length}</p>
                <p className="text-sm text-slate-500">Questions</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <Award className="w-6 h-6 mx-auto text-slate-400 mb-2" />
                <p className="text-2xl font-bold">{exam.total_marks}</p>
                <p className="text-sm text-slate-500">Total Marks</p>
              </div>
            </div>

            <Alert>
              <AlertCircle className="w-4 h-4" />
              <AlertDescription>
                Once you start, the timer cannot be paused. Make sure you have a stable internet connection.
                {exam.exam_type === 'exam' && ' You can only attempt this exam once.'}
              </AlertDescription>
            </Alert>

            <Button size="lg" onClick={handleStartExam} className="w-full">
              <Play className="w-5 h-5 mr-2" />
              Begin Exam
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ============================================
  // Phase 2: Taking Exam
  // ============================================

  if (phase === 'taking' && questions.length > 0) {
    const currentQuestion = questions[currentQuestionIndex];
    const answeredCount = Object.keys(answers).length;
    const progress = ((currentQuestionIndex + 1) / questions.length) * 100;

    return (
      <div className="h-[calc(100vh-2rem)] flex flex-col">
        {/* Top Bar */}
        <div className="flex items-center justify-between p-4 bg-white border rounded-lg mb-4">
          <div>
            <h2 className="font-semibold">{exam.title}</h2>
            <p className="text-sm text-slate-500">
              Question {currentQuestionIndex + 1} of {questions.length}
            </p>
          </div>
          <div className={`text-2xl font-mono font-bold ${timeRemaining < 300 ? 'text-red-500 animate-pulse' : ''}`}>
            {formatTime(timeRemaining)}
          </div>
        </div>

        <div className="flex-1 flex gap-4 overflow-hidden">
          {/* Sidebar - Question Navigator */}
          <Card className="w-64 hidden md:flex flex-col">
            <CardHeader className="pb-3">
              <CardTitle className="text-sm">Progress</CardTitle>
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-slate-500">
                {answeredCount} of {questions.length} answered
              </p>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto">
              <div className="grid grid-cols-5 gap-2">
                {questions.map((q, index) => {
                  const status = getQuestionStatus(index);
                  return (
                    <button
                      key={q.id}
                      onClick={() => setCurrentQuestionIndex(index)}
                      className={`
                        w-8 h-8 rounded-lg text-sm font-medium transition-colors
                        ${status === 'current' 
                          ? 'bg-primary text-primary-foreground' 
                          : status === 'answered'
                          ? 'bg-green-100 text-green-700'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }
                      `}
                    >
                      {index + 1}
                    </button>
                  );
                })}
              </div>
            </CardContent>
            <CardContent className="pt-0">
              <Button 
                variant="destructive" 
                className="w-full"
                onClick={handleSubmitExam}
                disabled={isSubmitting}
              >
                {isSubmitting ? 'Submitting...' : 'Submit Exam'}
              </Button>
            </CardContent>
          </Card>

          {/* Main Question Area */}
          <Card className="flex-1 flex flex-col overflow-hidden">
            <CardHeader className="border-b">
              <div className="flex items-center justify-between">
                <Badge variant="outline">
                  {currentQuestion.questin_type === 'mcq' ? 'Multiple Choice' : 'True/False'}
                </Badge>
                <Badge variant="secondary">{currentQuestion.mark} marks</Badge>
              </div>
            </CardHeader>
            <CardContent className="flex-1 overflow-auto p-6">
              <h3 className="text-lg font-medium mb-6">{currentQuestion.question_text}</h3>
              
              <div className="space-y-3">
                {currentQuestion.options?.map((option, idx) => (
                  <button
                    key={option.id}
                    onClick={() => handleAnswerSelect(currentQuestion.id, option.id)}
                    className={`
                      w-full p-4 text-left rounded-lg border-2 transition-all
                      ${answers[currentQuestion.id] === option.id
                        ? 'border-primary bg-primary/5'
                        : 'border-slate-200 hover:border-slate-300'
                      }
                    `}
                  >
                    <div className="flex items-center gap-3">
                      <span className={`
                        w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium
                        ${answers[currentQuestion.id] === option.id
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-slate-100 text-slate-600'
                        }
                      `}>
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span>{option.option_value}</span>
                    </div>
                  </button>
                ))}
              </div>
            </CardContent>
            <CardContent className="border-t pt-4">
              <div className="flex items-center justify-between">
                <Button
                  variant="outline"
                  onClick={() => setCurrentQuestionIndex(Math.max(0, currentQuestionIndex - 1))}
                  disabled={currentQuestionIndex === 0}
                >
                  <ChevronLeft className="w-4 h-4 mr-2" />
                  Previous
                </Button>
                <Button
                  onClick={() => setCurrentQuestionIndex(Math.min(questions.length - 1, currentQuestionIndex + 1))}
                  disabled={currentQuestionIndex === questions.length - 1}
                >
                  Next
                  <ChevronRight className="w-4 h-4 ml-2" />
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Mobile Submit Button */}
        <div className="md:hidden mt-4">
          <Button 
            variant="destructive" 
            className="w-full"
            onClick={handleSubmitExam}
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Submitting...' : 'Submit Exam'}
          </Button>
        </div>
      </div>
    );
  }

  // ============================================
  // Phase 3: Results
  // ============================================

  if (phase === 'results') {
    const correctCount = resultRows.filter((r) => r.is_correct).length;
    const score =
      lastScore !== null
        ? lastScore
        : Math.round((correctCount / Math.max(resultRows.length, 1)) * exam.total_marks);
    const percentage = (score / exam.total_marks) * 100;
    const isPassing = percentage >= 50;

    return (
      <div className="max-w-4xl mx-auto space-y-6">
        <Button 
          variant="ghost" 
          onClick={() => navigate(`/courses/${courseId}?level=${levelId}&dept=${deptId}`)}
        >
          <ChevronLeft className="w-4 h-4 mr-2" />
          Back to Course
        </Button>

        {/* Score Summary */}
        <Card className="text-center">
          <CardHeader>
            <div className={`
              mx-auto w-24 h-24 rounded-full flex items-center justify-center mb-4
              ${isPassing ? 'bg-green-100' : 'bg-red-100'}
            `}>
              {isPassing ? (
                <CheckCircle2 className="w-12 h-12 text-green-600" />
              ) : (
                <XCircle className="w-12 h-12 text-red-600" />
              )}
            </div>
            <CardTitle className="text-3xl">{score} / {exam.total_marks}</CardTitle>
            <CardDescription>
              <span className={`text-lg font-semibold ${isPassing ? 'text-green-600' : 'text-red-600'}`}>
                {percentage.toFixed(1)}%
              </span>
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-4 max-w-md mx-auto">
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold">{correctCount}</p>
                <p className="text-sm text-slate-500">Correct</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold">{resultRows.length - correctCount}</p>
                <p className="text-sm text-slate-500">Incorrect</p>
              </div>
              <div className="p-4 bg-slate-50 rounded-lg">
                <p className="text-2xl font-bold">{resultRows.length}</p>
                <p className="text-sm text-slate-500">Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Question Review */}
        <Card>
          <CardHeader>
            <CardTitle>Question Review</CardTitle>
            <CardDescription>Review your answers</CardDescription>
          </CardHeader>
          <CardContent>
            <ScrollArea className="h-96">
              <div className="space-y-4">
                {resultRows.map((row, index) => (
                  <div
                    key={`${index}-${row.question.slice(0, 24)}`}
                    className={`
                      p-4 rounded-lg border
                      ${row.is_correct ? 'border-green-200 bg-green-50' : 'border-red-200 bg-red-50'}
                    `}
                  >
                    <div className="flex items-start gap-3">
                      <div
                        className={`
                        w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0
                        ${row.is_correct ? 'bg-green-500 text-white' : 'bg-red-500 text-white'}
                      `}
                      >
                        {row.is_correct ? <CheckCircle2 className="w-4 h-4" /> : <XCircle className="w-4 h-4" />}
                      </div>
                      <div className="flex-1">
                        <p className="font-medium mb-2">
                          {index + 1}. {row.question}
                        </p>
                        <div className="space-y-1 text-sm">
                          <p>
                            <span className="text-slate-500">Your answer:</span>{' '}
                            <span className={row.is_correct ? 'text-green-700' : 'text-red-700'}>
                              {row.selected_option}
                            </span>
                          </p>
                          {!row.is_correct && (
                            <p>
                              <span className="text-slate-500">Correct answer:</span>{' '}
                              <span className="text-green-700">{row.correct_answer}</span>
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </ScrollArea>
          </CardContent>
        </Card>

        {/* Actions */}
        <div className="flex gap-4">
          {exam.exam_type !== 'exam' && (
            <Button onClick={() => {
              setPhase('ready');
              setAnswers({});
              setCurrentQuestionIndex(0);
              setLastScore(null);
              setResultRows([]);
            }}>
              <RotateCcw className="w-4 h-4 mr-2" />
              Retake Exam
            </Button>
          )}
          <Button variant="outline" onClick={() => navigate('/dashboard')}>
            Go to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  return null;
};

export default ExamPage;
