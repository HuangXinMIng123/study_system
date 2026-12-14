/**
 * 学生端 API 请求封装，对接教师端核心课程与作业数据表
 */

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

async function requestJson<T>(path: string, init?: RequestInit): Promise<T> {
  const token = localStorage.getItem('student_token');
  const response = await fetch(`${API_BASE_URL}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(token && !token.startsWith('token_') ? { Authorization: `Bearer ${token}` } : {}),
      ...(init?.headers || {}),
    },
  });

  if (response.status === 401) {
    localStorage.removeItem('student_token');
    localStorage.removeItem('student_info');
    window.location.reload();
    throw new Error('登录状态已失效，请重新登录');
  }

  const text = await response.text();
  if (!text) {
    if (!response.ok) {
      throw new Error(`请求失败 (${response.status})`);
    }
    return undefined as unknown as T;
  }

  const payload = JSON.parse(text);
  if (payload && typeof payload === 'object' && 'code' in payload && 'data' in payload) {
    if (payload.code !== 200) {
      throw new Error(payload.message || '接口处理失败');
    }
    return payload.data as T;
  }

  if (!response.ok) {
    throw new Error(payload?.message || `请求失败 (${response.status})`);
  }
  return payload as T;
}

async function fetchOptional<T>(path: string): Promise<T | null> {
  try {
    return await requestJson<T>(path);
  } catch (err) {
    console.warn(`请求 ${path} 失败:`, err);
    return null;
  }
}

export interface CourseData {
  id: number;
  code: string;
  name: string;
  professor: string;
  room: string;
  time: string;
  semester: string;
  courseType: string;
  totalHours?: number;
  enrolled: boolean;
  progress: number;
  status: string;
}

export interface TodoData {
  id: number;
  title: string;
  subtitle: string;
  deadline: string;
  urgent: boolean;
  completed: boolean;
  courseId: number;
}

export interface HomeworkData {
  id: number;
  courseId: number;
  course: string;
  title: string;
  description?: string;
  deadline: string;
  totalScore: number;
  status: 'pending' | 'submitted' | 'graded';
  score?: number;
  feedback?: string;
  submittedContent?: string;
  submitTime?: string;
  gradeTime?: string;
}

export interface ProfileData {
  id: number;
  userId: number;
  name: string;
  username: string;
  studentId: string;
  className: string;
  major: string;
  year: string;
  stats: {
    enrolledCourses: number;
    submittedHomework: number;
    averageScore: number;
  };
}

export interface WeeklyStatData {
  name: string;
  count: number;
}

export interface StudentMessageData {
  id: string;
  sender: string;
  title?: string;
  content: string;
  time: string;
  isRead: boolean;
  type: 'system' | 'student' | 'qa';
}

export async function fetchCourses(scope: 'all' | 'enrolled' = 'all'): Promise<CourseData[] | null> {
  return fetchOptional<CourseData[]>(`/student/courses?scope=${scope}`);
}

export async function enrollCourse(courseId: number): Promise<void> {
  await requestJson(`/student/courses/${courseId}/enroll`, { method: 'POST' });
}

export async function dropCourse(courseId: number): Promise<void> {
  await requestJson(`/student/courses/${courseId}/enroll`, { method: 'DELETE' });
}

export async function fetchTodos(): Promise<TodoData[] | null> {
  return fetchOptional<TodoData[]>('/student/todos');
}

export async function fetchHomework(): Promise<HomeworkData[] | null> {
  return fetchOptional<HomeworkData[]>('/student/homework');
}

export async function submitStudentHomework(homeworkId: number, content: string): Promise<void> {
  await requestJson(`/student/homework/${homeworkId}/submit`, {
    method: 'POST',
    body: JSON.stringify({ content }),
  });
}

export async function fetchProfile(): Promise<ProfileData | null> {
  return fetchOptional<ProfileData>('/student/profile');
}

export async function fetchWeeklyStats(): Promise<WeeklyStatData[] | null> {
  return fetchOptional<WeeklyStatData[]>('/student/weekly-stats');
}

export async function fetchStudentMessages(): Promise<StudentMessageData[] | null> {
  return fetchOptional<StudentMessageData[]>('/messages');
}

export async function markStudentMessageRead(id: string): Promise<void> {
  await requestJson(`/messages/${id}/read`, { method: 'PUT' });
}

export async function markAllStudentMessagesRead(): Promise<void> {
  await requestJson('/messages/read-all', { method: 'PUT' });
}
