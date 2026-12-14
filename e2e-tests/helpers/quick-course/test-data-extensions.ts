/**
 * TestDataManager 快速课程扩展
 * 
 * 为快速课程测试提供额外的数据管理方法
 */

import { TestDataManager, CourseData, StudentData, UserData } from '../test-data-manager';
import { CourseDataGenerator, CourseCreateData } from './course-data-generator';

/**
 * 课程-学生关联数据接口
 */
export interface CourseStudentData {
    id?: number;
    course_id: number;
    student_id: number;
    enrollment_date?: Date | string;
    status?: string;
}

/**
 * TestDataManager 快速课程扩展类
 */
export class QuickCourseTestDataExtensions {
    private manager: TestDataManager;

    constructor(manager: TestDataManager) {
        this.manager = manager;
    }

    // ========== 快速课程数据管理方法 ==========

    /**
     * 创建测试课程（直接插入数据库）
     * @param courseData 课程数据
     * @returns 创建的课程 ID
     */
    async createTestCourse(courseData: Partial<CourseData>): Promise<number> {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const data = {
            name: courseData.name || CourseDataGenerator.generateCourseName(),
            course_code: courseData.course_code || CourseDataGenerator.generateCourseCode(),
            teacher_id: courseData.teacher_id || 1,
            semester: courseData.semester || CourseDataGenerator.generateSemester(),
            course_type: courseData.course_type || CourseDataGenerator.generateCourseType(),
            credit: courseData.credit || 3,
            total_hours: courseData.total_hours || 48,
            template_id: courseData.template_id,
            status: courseData.status || 'DRAFT',
            create_time: now,
            update_time: now
        };

        return await this.manager.insert('course', data);
    }

    /**
     * 批量创建测试课程
     * @param count 课程数量
     * @param teacherId 教师 ID
     * @returns 创建的课程 ID 数组
     */
    async createTestCourses(count: number, teacherId: number): Promise<number[]> {
        const courseIds: number[] = [];

        for (let i = 0; i < count; i++) {
            const courseData: Partial<CourseData> = {
                name: CourseDataGenerator.generateCourseName(),
                course_code: CourseDataGenerator.generateCourseCode(),
                teacher_id: teacherId,
                semester: CourseDataGenerator.generateSemester(),
                course_type: CourseDataGenerator.generateCourseType(),
                credit: Math.floor(Math.random() * 5) + 1,
                total_hours: (Math.floor(Math.random() * 8) + 1) * 8
            };

            const courseId = await this.createTestCourse(courseData);
            courseIds.push(courseId);
        }

        return courseIds;
    }

    /**
     * 创建测试教师账号
     * @param username 用户名（可选）
     * @returns 创建的教师 ID
     */
    async createTestTeacher(username?: string): Promise<number> {
        // 生成短用户名以避免超过数据库列限制
        // TestDataManager 会添加前缀 "test_{timestamp}_{random}_"，所以这里保持简短
        const shortId = Math.random().toString(36).substr(2, 6);
        const userData: Partial<UserData> = {
            username: username || `t${shortId}`,
            password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // 默认密码哈希
            real_name: '测试教师',
            role: 'TEACHER',
            email: `teacher_${Date.now()}@test.com`,
            status: 'ACTIVE'
        };

        return await this.manager.insert('user', userData);
    }

    /**
     * 创建测试学生
     * @param studentData 学生数据（可选）
     * @returns 创建的学生 ID
     */
    async createTestStudent(studentData?: Partial<StudentData>): Promise<number> {
        const data: Partial<StudentData> = {
            student_id: studentData?.student_id || `STU${Date.now()}${Math.floor(Math.random() * 1000)}`,
            name: studentData?.name || '测试学生',
            email: studentData?.email || `student_${Date.now()}@test.com`,
            phone: studentData?.phone,
            class_name: studentData?.class_name || '测试班级',
            major: studentData?.major || '计算机科学',
            grade: studentData?.grade || '2024'
        };

        return await this.manager.insert('student', data);
    }

    /**
     * 批量创建测试学生
     * @param count 学生数量
     * @returns 创建的学生 ID 数组
     */
    async createTestStudents(count: number): Promise<number[]> {
        const studentIds: number[] = [];

        for (let i = 0; i < count; i++) {
            const studentData: Partial<StudentData> = {
                student_id: `STU${Date.now()}${Math.floor(Math.random() * 10000)}`,
                name: `测试学生${i + 1}`,
                email: `student${i + 1}_${Date.now()}@test.com`,
                class_name: '测试班级',
                major: '计算机科学',
                grade: '2024'
            };

            const studentId = await this.createTestStudent(studentData);
            studentIds.push(studentId);
        }

        return studentIds;
    }

    /**
     * 创建课程-学生关联
     * @param courseId 课程 ID
     * @param studentId 学生 ID
     * @returns 创建的关联 ID
     */
    async enrollStudentInCourse(courseId: number, studentId: number): Promise<number> {
        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');

        const data: Partial<CourseStudentData> = {
            course_id: courseId,
            student_id: studentId,
            enrollment_date: now,
            status: 'ACTIVE'
        };

        return await this.manager.insert('course_student', data);
    }

    /**
     * 批量注册学生到课程
     * @param courseId 课程 ID
     * @param studentIds 学生 ID 数组
     * @returns 创建的关联 ID 数组
     */
    async enrollStudentsInCourse(courseId: number, studentIds: number[]): Promise<number[]> {
        const enrollmentIds: number[] = [];

        for (const studentId of studentIds) {
            const enrollmentId = await this.enrollStudentInCourse(courseId, studentId);
            enrollmentIds.push(enrollmentId);
        }

        return enrollmentIds;
    }

    // ========== 数据清理方法 ==========

    /**
     * 清理单个课程及其关联数据
     * @param courseId 课程 ID
     */
    async cleanupCourse(courseId: number): Promise<void> {
        // 按依赖关系逆序删除
        // 1. 删除课程-学生关联
        await this.manager.query('DELETE FROM course_student WHERE course_id = ?', [courseId]);

        // 2. 删除作业提交
        await this.manager.query(
            'DELETE FROM homework_submission WHERE homework_id IN (SELECT id FROM homework WHERE course_id = ?)',
            [courseId]
        );

        // 3. 删除作业
        await this.manager.query('DELETE FROM homework WHERE course_id = ?', [courseId]);

        // 4. 删除章节
        await this.manager.query('DELETE FROM chapter WHERE course_id = ?', [courseId]);

        // 5. 删除资源
        await this.manager.query('DELETE FROM resource WHERE course_id = ?', [courseId]);

        // 6. 删除考勤
        await this.manager.query('DELETE FROM attendance WHERE course_id = ?', [courseId]);

        // 7. 删除成绩
        await this.manager.query('DELETE FROM grade WHERE course_id = ?', [courseId]);

        // 8. 删除课程
        await this.manager.delete('course', courseId);
    }

    /**
     * 清理多个课程及其关联数据
     * @param courseIds 课程 ID 数组
     */
    async cleanupCourses(courseIds: number[]): Promise<void> {
        for (const courseId of courseIds) {
            await this.cleanupCourse(courseId);
        }
    }

    /**
     * 清理测试教师及其课程
     * @param teacherId 教师 ID
     */
    async cleanupTeacher(teacherId: number): Promise<void> {
        // 1. 查询教师的所有课程
        const courses = await this.manager.select('course', { teacher_id: teacherId });

        // 2. 清理每个课程
        for (const course of courses) {
            await this.cleanupCourse(course.id);
        }

        // 3. 删除教师账号
        await this.manager.delete('user', teacherId);
    }

    /**
     * 清理测试学生及其关联数据
     * @param studentId 学生 ID
     */
    async cleanupStudent(studentId: number): Promise<void> {
        // 1. 删除课程-学生关联
        await this.manager.query('DELETE FROM course_student WHERE student_id = ?', [studentId]);

        // 2. 删除作业提交
        await this.manager.query('DELETE FROM homework_submission WHERE student_id = ?', [studentId]);

        // 3. 删除考勤
        await this.manager.query('DELETE FROM attendance WHERE student_id = ?', [studentId]);

        // 4. 删除成绩
        await this.manager.query('DELETE FROM grade WHERE student_id = ?', [studentId]);

        // 5. 删除学生
        await this.manager.delete('student', studentId);
    }

    /**
     * 清理多个学生及其关联数据
     * @param studentIds 学生 ID 数组
     */
    async cleanupStudents(studentIds: number[]): Promise<void> {
        for (const studentId of studentIds) {
            await this.cleanupStudent(studentId);
        }
    }

    /**
     * 清理课程-学生关联
     * @param courseId 课程 ID
     * @param studentId 学生 ID（可选，如果不提供则删除该课程的所有学生关联）
     */
    async cleanupCourseStudentEnrollment(courseId: number, studentId?: number): Promise<void> {
        if (studentId) {
            await this.manager.query(
                'DELETE FROM course_student WHERE course_id = ? AND student_id = ?',
                [courseId, studentId]
            );
        } else {
            await this.manager.query('DELETE FROM course_student WHERE course_id = ?', [courseId]);
        }
    }

    // ========== 查询辅助方法 ==========

    /**
     * 查询课程的学生数量
     * @param courseId 课程 ID
     * @returns 学生数量
     */
    async getCourseStudentCount(courseId: number): Promise<number> {
        const result = await this.manager.query(
            'SELECT COUNT(*) as count FROM course_student WHERE course_id = ?',
            [courseId]
        );
        return result[0].count;
    }

    /**
     * 查询课程的所有学生
     * @param courseId 课程 ID
     * @returns 学生列表
     */
    async getCourseStudents(courseId: number): Promise<any[]> {
        return await this.manager.query(
            `SELECT s.*, cs.enrollment_date, cs.status as enrollment_status
       FROM course_student cs
       JOIN student s ON cs.student_id = s.id
       WHERE cs.course_id = ?
       ORDER BY cs.enrollment_date DESC`,
            [courseId]
        );
    }

    /**
     * 检查学生是否已注册课程
     * @param courseId 课程 ID
     * @param studentId 学生 ID
     * @returns 是否已注册
     */
    async isStudentEnrolled(courseId: number, studentId: number): Promise<boolean> {
        const result = await this.manager.query(
            'SELECT COUNT(*) as count FROM course_student WHERE course_id = ? AND student_id = ?',
            [courseId, studentId]
        );
        return result[0].count > 0;
    }

    /**
     * 查询教师的所有课程
     * @param teacherId 教师 ID
     * @returns 课程列表
     */
    async getTeacherCourses(teacherId: number): Promise<CourseData[]> {
        return await this.manager.select('course', { teacher_id: teacherId });
    }
}
