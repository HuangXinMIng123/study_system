/**
 * @file shared/api/modules/students.ts
 * @description 用途：学生管理 API 模块，支持单个/批量操作和课程绑定
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface Student {
  id: number;
  studentId: string;
  name: string;
  className?: string;
  major?: string;
  grade?: string;
  createTime?: string;
  updateTime?: string;
}

export interface CourseStudent {
  id: number;
  courseId: number;
  studentId: number;
  enrollTime: string;
  student?: Student;
}

export async function getAllStudents(): Promise<Student[]> {
  return request<Student[]>('/students');
}

export async function getStudent(studentId: number): Promise<Student> {
  return request<Student>(`/students/${studentId}`);
}

export async function createStudent(data: Omit<Student, 'id' | 'createTime' | 'updateTime'>): Promise<Student> {
  return request<Student>('/students', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function createStudentsBatch(students: Omit<Student, 'id' | 'createTime' | 'updateTime'>[]): Promise<Student[]> {
  return request<Student[]>('/students/batch', {
    method: 'POST',
    body: JSON.stringify(students),
  });
}

export async function updateStudent(studentId: number, data: Partial<Student>): Promise<Student> {
  return request<Student>(`/students/${studentId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteStudent(studentId: number): Promise<void> {
  return request<void>(`/students/${studentId}`, {
    method: 'DELETE',
  });
}

export async function getCourseStudents(courseId: number): Promise<Student[]> {
  return request<Student[]>(`/courses/${courseId}/students`);
}

export async function addStudentToCourse(courseId: number, studentId: number): Promise<void> {
  return request<void>(`/students/${studentId}/courses/${courseId}`, {
    method: 'POST',
  });
}

export async function removeStudentFromCourse(courseId: number, studentId: number): Promise<void> {
  return request<void>(`/students/${studentId}/courses/${courseId}`, {
    method: 'DELETE',
  });
}
