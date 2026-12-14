/**
 * @file shared/api/modules/courses.ts
 * @description 用途：课程管理 API 模块，提供课程 CRUD 操作
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface Course {
  id: number;
  name: string;
  courseCode?: string;
  semester: string;
  courseType: string;
  credit?: number;
  totalHours: number;
  templateId?: number;
  status: string;
  teacherId?: number;
  studentCount?: number;
  weekDay?: number;
  startTime?: string;
  endTime?: string;
  classroom?: string;
  createTime: string;
  updateTime: string;
}

export interface CreateCourseRequest {
  name: string;
  semester: string;
  totalHours: number;
  courseCode?: string;
  courseType?: string;
  credit?: number;
  templateId?: number;
}

export async function getCourses(teacherId?: number): Promise<Course[]> {
  const query = teacherId ? `?teacherId=${teacherId}` : '';
  return request<Course[]>(`/courses${query}`);
}

export async function getCourse(courseId: number): Promise<Course> {
  return request<Course>(`/courses/${courseId}`);
}

export async function createCourse(data: CreateCourseRequest): Promise<Course> {
  return request<Course>('/courses', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createCourseFromTemplate(templateId: number, data: CreateCourseRequest): Promise<Course> {
  return request<Course>('/courses/from-template', {
    method: 'POST',
    body: JSON.stringify({ ...data, templateId }),
  });
}

export interface UpdateCoursePayload extends Partial<CreateCourseRequest> {
  status?: string;
}

export async function updateCourse(courseId: number, data: UpdateCoursePayload): Promise<Course> {
  return request<Course>(`/courses/${courseId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteCourse(courseId: number): Promise<void> {
  return request<void>(`/courses/${courseId}`, {
    method: 'DELETE',
  });
}
