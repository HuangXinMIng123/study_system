/**
 * 教师工作台教学汇总统计接口
 */
import { request } from '../client';

export interface CourseStats {
  totalCourses: number;
  activeCourses: number;
  totalStudents: number;
  pendingHomework: number;
  homeworkSubmissionRate: number;
}

export async function getTeacherStats(): Promise<CourseStats> {
  try {
    const data = await request<{
      totalCourses: number;
      totalStudents: number;
      pendingHomework: number;
      homeworkSubmissionRate?: number;
      averageAttendance?: number;
    }>('/teacher/stats');

    const rate = data.homeworkSubmissionRate ?? data.averageAttendance ?? 0;
    return {
      totalCourses: data.totalCourses || 0,
      activeCourses: data.totalCourses || 0,
      totalStudents: data.totalStudents || 0,
      pendingHomework: data.pendingHomework || 0,
      homeworkSubmissionRate: rate,
    };
  } catch (error) {
    console.error('Failed to get teacher stats:', error);
    return {
      totalCourses: 0,
      activeCourses: 0,
      totalStudents: 0,
      pendingHomework: 0,
      homeworkSubmissionRate: 0,
    };
  }
}
