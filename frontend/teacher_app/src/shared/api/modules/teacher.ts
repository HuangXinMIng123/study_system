/**
 * @file shared/api/modules/teacher.ts
 * @description 用途：教师信息 API 模块，包含个人信息、学期、今日课程、待办事项
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

// ==================== 类型定义 ====================

export interface TeacherProfile {
  id: number;
  username: string;
  realName: string;
  role: string;
  status: string;
}

export interface SemesterInfo {
  configured: boolean;
  message: string;
  id?: number;
  semesterName?: string;
  startDate?: string;
  endDate?: string;
  totalWeeks?: number;
  currentWeek?: number;
  status?: 'NOT_STARTED' | 'IN_PROGRESS' | 'ENDED';
}

export interface SemesterConfigRequest {
  semesterName: string;
  startDate: string;
  totalWeeks: number;
}

export interface TodayCourse {
  id: number;
  name: string;
  courseCode: string;
  semester: string;
  weekDay: number;
  startTime: string | null;
  endTime: string | null;
  classroom: string | null;
  status: string;
  studentCount: number;
}

export interface TeacherTaskItem {
  id: number;
  teacherId: number;
  title: string;
  description: string | null;
  deadline: string | null;
  priority: 'high' | 'medium' | 'low';
  status: 'pending' | 'completed';
  createTime: string;
}

export interface CreateTaskRequest {
  title: string;
  description?: string;
  deadline?: string;
  priority?: 'high' | 'medium' | 'low';
}

export interface CreateCourseWithScheduleRequest {
  teacherId: number;
  name: string;
  semester: string;
  totalHours: number;
  courseCode?: string;
  courseType?: string;
  credit?: number;
  weekDay?: number;
  startTime?: string;
  endTime?: string;
  classroom?: string;
}

// ==================== 教师信息 ====================

export async function getTeacherProfile(): Promise<TeacherProfile> {
  return request<TeacherProfile>('/teacher/profile');
}

// ==================== 学期配置 ====================

export async function getSemesterInfo(): Promise<SemesterInfo> {
  return request<SemesterInfo>('/teacher/semester');
}

export async function saveSemesterConfig(data: SemesterConfigRequest): Promise<any> {
  return request('/teacher/semester', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

// ==================== 今日课程 ====================

export async function getTodayCoursesList(): Promise<TodayCourse[]> {
  return request<TodayCourse[]>('/teacher/today-courses');
}

// ==================== 待办事项 ====================

export async function getTeacherTasks(): Promise<TeacherTaskItem[]> {
  return request<TeacherTaskItem[]>('/teacher/tasks');
}

export async function createTeacherTask(data: CreateTaskRequest): Promise<TeacherTaskItem> {
  return request<TeacherTaskItem>('/teacher/tasks', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function updateTeacherTask(id: number, data: Partial<CreateTaskRequest>): Promise<TeacherTaskItem> {
  return request<TeacherTaskItem>(`/teacher/tasks/${id}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function completeTeacherTask(id: number): Promise<TeacherTaskItem> {
  return request<TeacherTaskItem>(`/teacher/tasks/${id}/complete`, {
    method: 'PUT',
  });
}

export async function deleteTeacherTask(id: number): Promise<void> {
  return request<void>(`/teacher/tasks/${id}`, {
    method: 'DELETE',
  });
}

// ==================== 创建课程（增强版） ====================

export async function createCourseWithSchedule(data: CreateCourseWithScheduleRequest): Promise<any> {
  return request('/courses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}
