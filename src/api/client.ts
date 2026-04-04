// ============================================
// AESA API Client — Django REST + Simple JWT
// ============================================

import type {
  LoginRequest,
  LoginResponse,
  RegisterStudentRequest,
  RegisterTeacherRequest,
  Department,
  Level,
  Course,
  Topic,
  Material,
  Exam,
  Question,
  Option,
  Attempt,
  Performance,
  Progress,
  ForumPost,
  ForumReply,
  SubmitExamRequest,
  SubmitExamResponse,
  ExamResultRow,
  Enrollment,
  Student,
  Teacher,
} from '@/types';

const API_BASE_URL =
  (typeof import.meta !== 'undefined' && import.meta.env?.VITE_API_BASE_URL) ||
  'http://localhost:8000/api';

const ACCESS_KEY = 'aesa_access';
const REFRESH_KEY = 'aesa_refresh';
const USERNAME_KEY = 'aesa_username';
const USER_ID_KEY = 'aesa_user_id';

// ============================================
// Token Management (JWT access + refresh)
// ============================================

export const getToken = (): string | null => {
  return localStorage.getItem(ACCESS_KEY);
};

export const setTokens = (access: string, refresh: string): void => {
  localStorage.setItem(ACCESS_KEY, access);
  localStorage.setItem(REFRESH_KEY, refresh);
};

export const setToken = (access: string): void => {
  localStorage.setItem(ACCESS_KEY, access);
};

export const clearToken = (): void => {
  localStorage.removeItem(ACCESS_KEY);
  localStorage.removeItem(REFRESH_KEY);
  localStorage.removeItem(USERNAME_KEY);
  localStorage.removeItem(USER_ID_KEY);
  localStorage.removeItem('aesa_role');
};

export const setUserData = (userId: number, username: string): void => {
  localStorage.setItem(USER_ID_KEY, userId.toString());
  localStorage.setItem(USERNAME_KEY, username);
};

export const getUserData = (): { userId: number | null; username: string | null } => {
  const userId = localStorage.getItem(USER_ID_KEY);
  const username = localStorage.getItem(USERNAME_KEY);
  return {
    userId: userId ? parseInt(userId, 10) : null,
    username,
  };
};

// ============================================
// HTTP Client
// ============================================

interface RequestOptions extends RequestInit {
  requiresAuth?: boolean;
}

async function apiRequest<T>(
  endpoint: string,
  options: RequestOptions = {}
): Promise<T> {
  const { requiresAuth = true, ...fetchOptions } = options;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((fetchOptions.headers as Record<string, string>) || {}),
  };

  if (requiresAuth) {
    const token = getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers,
  });

  if (response.status === 401) {
    clearToken();
    window.location.href = '/login';
    throw new Error('Session expired. Please login again.');
  }

  if (!response.ok) {
    const errorData = await response.json().catch(() => ({}));
    const errorMessage =
      (errorData as { detail?: string }).detail ||
      (errorData as { message?: string }).message ||
      (errorData as { error?: string }).error ||
      Object.values(errorData)
        .flat()
        .filter((v) => typeof v === 'string')
        .join(', ') ||
      `Request failed with status ${response.status}`;
    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return {} as T;
  }

  return response.json();
}

// ============================================
// Auth API
// ============================================

export const authApi = {
  login: (data: LoginRequest): Promise<LoginResponse> =>
    apiRequest<LoginResponse>('/user/login/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify(data),
    }),

  registerStudent: (data: RegisterStudentRequest): Promise<Student> =>
    apiRequest<Student>('/users/register/student/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify(data),
    }),

  registerTeacher: (data: RegisterTeacherRequest): Promise<Teacher> =>
    apiRequest<Teacher>('/users/register/teacher/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify(data),
    }),

  registerAdmin: (data: {
    username: string;
    password: string;
    first_name?: string;
    last_name?: string;
  }): Promise<{ id: number; username: string }> =>
    apiRequest<{ id: number; username: string }>('/users/register/admin/', {
      method: 'POST',
      requiresAuth: false,
      body: JSON.stringify(data),
    }),

  /** Returns Student or Teacher profile (nested `user` + role fields). */
  getCurrentUser: (): Promise<Student | Teacher> =>
    apiRequest<Student | Teacher>('/users/me/'),

  updateStudentProfile: (data: Partial<RegisterStudentRequest>): Promise<Student> =>
    apiRequest<Student>('/users/update/student/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  updateTeacherProfile: (data: Partial<RegisterTeacherRequest>): Promise<Teacher> =>
    apiRequest<Teacher>('/users/update/teacher/', {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  deleteStudentAccount: (): Promise<void> =>
    apiRequest<void>('/users/delete/student/', {
      method: 'DELETE',
    }),

  deleteTeacherAccount: (): Promise<void> =>
    apiRequest<void>('/users/delete/teacher/', {
      method: 'DELETE',
    }),

  /** GET — returns all active non-staff users */
  getActiveUsers: (): Promise<{
    id: number;
    username: string;
    first_name: string;
    last_name: string;
    email: string;
    is_active: boolean;
    is_staff: boolean;
  }[]> =>
    apiRequest('/users/makeadmin/'),

  /** POST — promotes user to admin; user_id sent in request body */
  makeAdmin: (userId: number): Promise<{ message: string }> =>
    apiRequest<{ message: string }>('/users/makeadmin/', {
      method: 'POST',
      body: JSON.stringify({ user_id: userId }),
    }),
};

// ============================================
// Departments API
// ============================================

export const departmentApi = {
  getAll: (): Promise<Department[]> => apiRequest<Department[]>('/departments/'),

  getById: (id: number): Promise<Department> =>
    apiRequest<Department>(`/department/${id}/`),

  create: (data: { name: string; faculty: string }): Promise<Department> =>
    apiRequest<Department>('/department/create/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<Department>): Promise<Department> =>
    apiRequest<Department>(`/department/${id}/update/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    apiRequest<void>(`/department/${id}/delete/`, {
      method: 'DELETE',
    }),
};

// ============================================
// Levels API
// ============================================

export const levelApi = {
  getAll: (): Promise<Level[]> => apiRequest<Level[]>('/levels/'),

  getById: (id: number): Promise<Level> => apiRequest<Level>(`/level/${id}/`),

  create: (data: { name: string }): Promise<Level> =>
    apiRequest<Level>('/level/create/', {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  update: (id: number, data: Partial<Level>): Promise<Level> =>
    apiRequest<Level>(`/level/${id}/update/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (id: number): Promise<void> =>
    apiRequest<void>(`/level/${id}/delete/`, {
      method: 'DELETE',
    }),
};

// ============================================
// Courses API
// ============================================

export const courseApi = {
  getByLevelAndDepartment: (levelId: number, deptId: number): Promise<Course[]> =>
    apiRequest<Course[]>(`/level/${levelId}/department/${deptId}/course/`),

  create: (
    levelId: number,
    deptId: number,
    data: {
      code: string;
      title: string;
      semester: 'FIRST' | 'SECOND';
      level: number;
      department: number;
    }
  ): Promise<Course> =>
    apiRequest<Course>(`/level/${levelId}/department/${deptId}/course/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (levelId: number, deptId: number, courseId: number): Promise<Course> =>
    apiRequest<Course>(`/level/${levelId}/department/${deptId}/course/${courseId}/`),

  update: (
    levelId: number,
    deptId: number,
    courseId: number,
    data: Partial<Course>
  ): Promise<Course> =>
    apiRequest<Course>(`/level/${levelId}/department/${deptId}/course/${courseId}/update/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (levelId: number, deptId: number, courseId: number): Promise<void> =>
    apiRequest<void>(`/level/${levelId}/department/${deptId}/course/${courseId}/delete/`, {
      method: 'DELETE',
    }),

  enroll: (courseId: number): Promise<Enrollment> =>
    apiRequest<Enrollment>(`/course/${courseId}/enroll/`, {
      method: 'POST',
    }),
};

// ============================================
// Enrollment API
// ============================================

export const enrollmentApi = {
  getMyEnrollments: (): Promise<Enrollment[]> =>
    apiRequest<Enrollment[]>('/enrollments/'),
};

// ============================================
// Topics API
// ============================================

export const topicApi = {
  getByCourse: (courseId: number): Promise<Topic[]> =>
    apiRequest<Topic[]>(`/course/${courseId}/topics/`),

  create: (courseId: number, data: { name: string }): Promise<Topic> =>
    apiRequest<Topic>(`/course/${courseId}/topic/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (courseId: number, topicId: number): Promise<Topic> =>
    apiRequest<Topic>(`/course/${courseId}/topic/${topicId}/`),

  update: (courseId: number, topicId: number, data: Partial<{ name: string }>): Promise<Topic> =>
    apiRequest<Topic>(`/course/${courseId}/topic/${topicId}/update/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (courseId: number, topicId: number): Promise<void> =>
    apiRequest<void>(`/course/${courseId}/topic/${topicId}/delete/`, {
      method: 'DELETE',
    }),

  complete: (courseId: number, topicId: number): Promise<{ detail: string; progress_percentage: number }> =>
    apiRequest(`/course/${courseId}/topic/${topicId}/complete/`, {
      method: 'POST',
    }),
};

// ============================================
// Materials API
// ============================================

function authHeadersMultipart(): HeadersInit {
  const token = getToken();
  const h: Record<string, string> = {};
  if (token) h['Authorization'] = `Bearer ${token}`;
  return h;
}

export const materialApi = {
  getByTopic: (topicId: number): Promise<Material[]> =>
    apiRequest<Material[]>(`/topic/${topicId}/materials/`),

  create: (courseId: number, topicId: number, data: FormData): Promise<Material> =>
    fetch(`${API_BASE_URL}/course/${courseId}/topic/${topicId}/material/create/`, {
      method: 'POST',
      headers: authHeadersMultipart(),
      body: data,
    }).then(async (response) => {
      if (response.status === 401) {
        clearToken();
        window.location.href = '/login';
        throw new Error('Session expired. Please login again.');
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error((errorData as { detail?: string }).detail || 'Failed to upload material');
      }
      return response.json();
    }),

  getById: (topicId: number, materialId: number): Promise<Material> =>
    apiRequest<Material>(`/topic/${topicId}/material/${materialId}/`),

  update: (topicId: number, materialId: number, data: FormData): Promise<Material> =>
    fetch(`${API_BASE_URL}/topic/${topicId}/material/${materialId}/update/`, {
      method: 'PATCH',
      headers: authHeadersMultipart(),
      body: data,
    }).then(async (response) => {
      if (response.status === 401) {
        clearToken();
        window.location.href = '/login';
        throw new Error('Session expired. Please login again.');
      }
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error((errorData as { detail?: string }).detail || 'Failed to update material');
      }
      return response.json();
    }),

  delete: (topicId: number, materialId: number): Promise<void> =>
    apiRequest<void>(`/topic/${topicId}/material/${materialId}/delete/`, {
      method: 'DELETE',
    }),
};

// ============================================
// Exams API
// ============================================

export const examApi = {
  getByCourse: (levelId: number, deptId: number, courseId: number): Promise<Exam[]> =>
    apiRequest<Exam[]>(`/level/${levelId}/department/${deptId}/course/${courseId}/exam/`),

  create: (
    levelId: number,
    deptId: number,
    courseId: number,
    data: {
      title: string;
      exam_type: 'practice' | 'test' | 'exam';
      duration_mins: number;
      total_marks: number;
    }
  ): Promise<Exam> =>
    apiRequest<Exam>(`/level/${levelId}/department/${deptId}/course/${courseId}/exam/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (courseId: number, examId: number): Promise<Exam> =>
    apiRequest<Exam>(`/course/${courseId}/exam/${examId}/`),

  update: (courseId: number, examId: number, data: Partial<Exam>): Promise<Exam> =>
    apiRequest<Exam>(`/course/${courseId}/exam/${examId}/`, {
      method: 'PUT',
      body: JSON.stringify(data),
    }),

  delete: (courseId: number, examId: number): Promise<void> =>
    apiRequest<void>(`/course/${courseId}/exam/${examId}/`, {
      method: 'DELETE',
    }),

  getMyExamCount: (): Promise<{ count: number }> =>
    apiRequest<{ count: number }>(`/exams/count/`),
};

// ============================================
// Questions API
// ============================================

export const questionApi = {
  getByExam: (courseId: number, examId: number): Promise<Question[]> =>
    apiRequest<Question[]>(`/course/${courseId}/exam/${examId}/questions/`),

  create: (
    courseId: number,
    examId: number,
    data: {
      question_text: string;
      questin_type: 'mcq' | 'true_false';
      mark: number;
    }
  ): Promise<Question> =>
    apiRequest<Question>(`/course/${courseId}/exam/${examId}/question/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (courseId: number, examId: number, questionId: number): Promise<Question> =>
    apiRequest<Question>(`/course/${courseId}/exam/${examId}/question/${questionId}/`),

  update: (
    courseId: number,
    examId: number,
    questionId: number,
    data: Partial<Question>
  ): Promise<Question> =>
    apiRequest<Question>(`/course/${courseId}/exam/${examId}/question/${questionId}/update/`, {
      method: 'PATCH',
      body: JSON.stringify(data),
    }),

  delete: (courseId: number, examId: number, questionId: number): Promise<void> =>
    apiRequest<void>(`/course/${courseId}/exam/${examId}/question/${questionId}/delete/`, {
      method: 'DELETE',
    }),
};

// ============================================
// Options API (nested under course/exam/question)
// ============================================

export const optionApi = {
  getByQuestion: (courseId: number, examId: number, questionId: number): Promise<Option[]> =>
    apiRequest<Option[]>(
      `/course/${courseId}/exam/${examId}/question/${questionId}/option/`
    ),

  create: (
    courseId: number,
    examId: number,
    questionId: number,
    data: { option_value: string; is_answer: boolean }
  ): Promise<Option> =>
    apiRequest<Option>(`/course/${courseId}/exam/${examId}/question/${questionId}/option/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getById: (courseId: number, examId: number, questionId: number, optionId: number): Promise<Option> =>
    apiRequest<Option>(
      `/course/${courseId}/exam/${examId}/question/${questionId}/option/${optionId}/`
    ),

  update: (
    courseId: number,
    examId: number,
    questionId: number,
    optionId: number,
    data: Partial<Option>
  ): Promise<Option> =>
    apiRequest<Option>(
      `/course/${courseId}/exam/${examId}/question/${questionId}/option/${optionId}/update/`,
      {
        method: 'PATCH',
        body: JSON.stringify(data),
      }
    ),

  delete: (courseId: number, examId: number, questionId: number, optionId: number): Promise<void> =>
    apiRequest<void>(
      `/course/${courseId}/exam/${examId}/question/${questionId}/option/${optionId}/delete/`,
      {
        method: 'DELETE',
      }
    ),
};

// ============================================
// Exam Attempt API
// ============================================

export const attemptApi = {
  startExam: (courseId: number, examId: number): Promise<Attempt> =>
    apiRequest<Attempt>(
      `/course/${courseId}/exam/${examId}/start_stop/start_exam/`,
      { method: 'POST' }
    ),

  getQuestions: (courseId: number, examId: number): Promise<Question[]> =>
    apiRequest<Question[]>(`/course/${courseId}/exam/${examId}/start_stop/begin_exam/`),

  submitExam: (courseId: number, examId: number, data: SubmitExamRequest): Promise<SubmitExamResponse> =>
    apiRequest<SubmitExamResponse>(`/course/${courseId}/exam/${examId}/start_stop/stop_exam/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  /** Backend returns a list of plain result rows (not nested Question/Option objects). */
  getResults: (courseId: number, examId: number): Promise<ExamResultRow[]> =>
    apiRequest<ExamResultRow[]>(`/course/${courseId}/exam/${examId}/start_stop/results/`),
};

// ============================================
// Analytics API
// ============================================

export const analyticsApi = {
  getPerformance: (): Promise<Performance[]> =>
    apiRequest<Performance[]>('/analytics/performance'),

  getProgress: (): Promise<Progress[]> =>
    apiRequest<Progress[]>('/analytics/progress_view'),
};

// ============================================
// Forum API (Q&A — question_forum / answer_forum)
// ============================================

export const forumApi = {
  getQuestions: (courseId: number): Promise<ForumPost[]> =>
    apiRequest<ForumPost[]>(`/course/${courseId}/question_forum/`),

  createQuestion: (courseId: number, data: { title: string; body: string }): Promise<ForumPost> =>
    apiRequest<ForumPost>(`/course/${courseId}/question_forum/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),

  getQuestion: (courseId: number, questionId: number): Promise<ForumPost> =>
    apiRequest<ForumPost>(`/course/${courseId}/question_forum/${questionId}/`),

  getAnswers: (questionId: number): Promise<ForumReply[]> =>
    apiRequest<ForumReply[]>(`/question_forum/${questionId}/answer_forum/`),

  createAnswer: (questionId: number, data: { answer: string }): Promise<ForumReply> =>
    apiRequest<ForumReply>(`/question_forum/${questionId}/answer_forum/create/`, {
      method: 'POST',
      body: JSON.stringify(data),
    }),
};

export default {
  auth: authApi,
  departments: departmentApi,
  levels: levelApi,
  courses: courseApi,
  topics: topicApi,
  materials: materialApi,
  exams: examApi,
  questions: questionApi,
  options: optionApi,
  attempts: attemptApi,
  analytics: analyticsApi,
  forum: forumApi,
};
