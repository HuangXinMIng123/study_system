/**
 * @file shared/api/modules/homework.ts
 * @description 用途：作业管理 API 模块，包含发布、提交、批改全流程
 * @lastModified 2026-04-04 19:35
 *
 * 注意事项：
 *   - 修改本文件前请确认相关 API 接口是否同步更新
 *   - 确保 TypeScript 类型定义与后端 DTO 保持一致
 */
import { request } from '../client';

export interface Homework {
  id: number;
  courseId: number;
  chapterId?: number;
  title: string;
  description?: string;
  deadline?: string;
  totalScore?: number;
  status: string;
  createTime: string;
  updateTime: string;
  totalSubmissions?: number;
  gradedSubmissions?: number;
  averageScore?: number;
}

export interface HomeworkSubmission {
  id: number;
  homeworkId: number;
  studentId: number;
  content?: string;
  fileUrl?: string;
  score?: number;
  feedback?: string;
  status: string;
  submitTime?: string;
  gradeTime?: string;
  createTime: string;
  updateTime: string;
  studentName?: string;
  studentNumber?: string;
  homeworkTitle?: string;
}

export async function createHomework(data: Omit<Homework, 'id' | 'createTime' | 'updateTime'>): Promise<Homework> {
  return request<Homework>('/homework', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function getHomework(homeworkId: number): Promise<Homework> {
  return request<Homework>(`/homework/${homeworkId}`);
}

export async function getCourseHomeworks(courseId: number): Promise<Homework[]> {
  return request<Homework[]>(`/homework/course/${courseId}`);
}

export async function updateHomework(homeworkId: number, data: Partial<Homework>): Promise<Homework> {
  return request<Homework>(`/homework/${homeworkId}`, {
    method: 'PUT',
    body: JSON.stringify(data),
  });
}

export async function deleteHomework(homeworkId: number): Promise<void> {
  return request<void>(`/homework/${homeworkId}`, {
    method: 'DELETE',
  });
}

export async function submitHomework(data: Omit<HomeworkSubmission, 'id' | 'createTime' | 'updateTime'>): Promise<HomeworkSubmission> {
  return request<HomeworkSubmission>('/homework/submit', {
    method: 'POST',
    body: JSON.stringify(data),
  });
}

export async function gradeHomework(submissionId: number, score: number, feedback: string): Promise<HomeworkSubmission> {
  return request<HomeworkSubmission>(`/homework/submissions/${submissionId}/grade`, {
    method: 'PUT',
    body: JSON.stringify({ score, feedback }),
  });
}

export async function getHomeworkSubmissions(homeworkId: number): Promise<HomeworkSubmission[]> {
  return request<HomeworkSubmission[]>(`/homework/${homeworkId}/submissions`);
}

export async function getStudentHomeworkSubmission(homeworkId: number, studentId: number): Promise<HomeworkSubmission> {
  return request<HomeworkSubmission>(`/homework/${homeworkId}/submissions/student/${studentId}`);
}
