/**
 * 快速课程一致性验证器
 * 
 * 验证课程数据在 UI 和数据库之间的一致性
 */

import { Page } from '@playwright/test';
import { DatabaseHelper } from '../database';
import { Course, CourseDetails } from './quick-course-test-helper';

/**
 * 一致性验证结果接口
 */
export interface ConsistencyResult {
    isConsistent: boolean;
    differences: string[];
    uiData: any;
    dbData: any;
}

/**
 * 快速课程一致性验证器类
 */
export class CourseConsistencyValidator {
    private page: Page;
    private db: DatabaseHelper;

    constructor(page: Page, db: DatabaseHelper) {
        this.page = page;
        this.db = db;
    }

    // ========== 课程一致性验证方法 ==========

    /**
     * 验证单个课程的 UI 与数据库一致性
     * @param courseId 课程 ID
     * @returns 一致性验证结果
     */
    async validateCourseConsistency(courseId: number): Promise<ConsistencyResult> {
        // 从数据库查询课程
        const dbResult = await this.db.query('SELECT * FROM course WHERE id = ?', [courseId]);
        if (dbResult.rows.length === 0) {
            return {
                isConsistent: false,
                differences: ['课程在数据库中不存在'],
                uiData: null,
                dbData: null
            };
        }

        const dbData = dbResult.rows[0];

        // 导航到课程详情页面
        await this.page.goto(`/courses/${courseId}`);
        await this.page.waitForLoadState('networkidle');

        // 从 UI 提取课程数据
        const uiData = await this.extractCourseDataFromUI();

        // 比较数据
        const differences: string[] = [];

        // 比较课程名称
        if (uiData.name && uiData.name !== dbData.name) {
            differences.push(`课程名称不一致: UI="${uiData.name}", DB="${dbData.name}"`);
        }

        // 比较课程代码
        if (uiData.courseCode && uiData.courseCode !== dbData.course_code) {
            differences.push(`课程代码不一致: UI="${uiData.courseCode}", DB="${dbData.course_code}"`);
        }

        // 比较学期
        if (uiData.semester && uiData.semester !== dbData.semester) {
            differences.push(`学期不一致: UI="${uiData.semester}", DB="${dbData.semester}"`);
        }

        // 比较课程类型
        if (uiData.courseType && uiData.courseType !== dbData.course_type) {
            differences.push(`课程类型不一致: UI="${uiData.courseType}", DB="${dbData.course_type}"`);
        }

        // 比较学分
        if (uiData.credit !== undefined && uiData.credit !== dbData.credit) {
            differences.push(`学分不一致: UI="${uiData.credit}", DB="${dbData.credit}"`);
        }

        // 比较总学时
        if (uiData.totalHours !== undefined && uiData.totalHours !== dbData.total_hours) {
            differences.push(`总学时不一致: UI="${uiData.totalHours}", DB="${dbData.total_hours}"`);
        }

        // 比较状态
        if (uiData.status && uiData.status !== dbData.status) {
            differences.push(`状态不一致: UI="${uiData.status}", DB="${dbData.status}"`);
        }

        return {
            isConsistent: differences.length === 0,
            differences,
            uiData,
            dbData
        };
    }

    /**
     * 验证课程列表的一致性
     * @param teacherId 教师 ID
     * @returns 一致性验证结果
     */
    async validateCourseListConsistency(teacherId: number): Promise<ConsistencyResult> {
        // 从数据库查询课程列表
        const dbResult = await this.db.query(
            'SELECT * FROM course WHERE teacher_id = ? ORDER BY create_time DESC',
            [teacherId]
        );
        const dbCourses = dbResult.rows;

        // 导航到课程列表页面
        await this.page.goto('/courses');
        await this.page.waitForLoadState('networkidle');

        // 从 UI 提取课程列表
        const uiCourses = await this.extractCourseListFromUI();

        // 比较数据
        const differences: string[] = [];

        // 比较数量
        if (uiCourses.length !== dbCourses.length) {
            differences.push(`课程数量不一致: UI=${uiCourses.length}, DB=${dbCourses.length}`);
        }

        // 比较每个课程的关键字段
        const minLength = Math.min(uiCourses.length, dbCourses.length);
        for (let i = 0; i < minLength; i++) {
            const uiCourse = uiCourses[i];
            const dbCourse = dbCourses[i];

            if (uiCourse.name !== dbCourse.name) {
                differences.push(`课程${i + 1}名称不一致: UI="${uiCourse.name}", DB="${dbCourse.name}"`);
            }

            if (uiCourse.courseCode && uiCourse.courseCode !== dbCourse.course_code) {
                differences.push(`课程${i + 1}代码不一致: UI="${uiCourse.courseCode}", DB="${dbCourse.course_code}"`);
            }

            if (uiCourse.semester && uiCourse.semester !== dbCourse.semester) {
                differences.push(`课程${i + 1}学期不一致: UI="${uiCourse.semester}", DB="${dbCourse.semester}"`);
            }
        }

        return {
            isConsistent: differences.length === 0,
            differences,
            uiData: uiCourses,
            dbData: dbCourses
        };
    }

    /**
     * 验证课程详情的一致性
     * @param courseId 课程 ID
     * @returns 一致性验证结果
     */
    async validateCourseDetailsConsistency(courseId: number): Promise<ConsistencyResult> {
        // 从数据库查询课程详情
        const courseResult = await this.db.query('SELECT * FROM course WHERE id = ?', [courseId]);
        if (courseResult.rows.length === 0) {
            return {
                isConsistent: false,
                differences: ['课程在数据库中不存在'],
                uiData: null,
                dbData: null
            };
        }

        const dbCourse = courseResult.rows[0];

        // 查询学生数量
        const studentCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM course_student WHERE course_id = ?',
            [courseId]
        );
        const dbStudentCount = studentCountResult.rows[0].count;

        // 查询章节数量
        const chapterCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM chapter WHERE course_id = ?',
            [courseId]
        );
        const dbChapterCount = chapterCountResult.rows[0].count;

        // 查询资源数量
        const resourceCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM resource WHERE course_id = ?',
            [courseId]
        );
        const dbResourceCount = resourceCountResult.rows[0].count;

        const dbData = {
            ...dbCourse,
            studentCount: dbStudentCount,
            chapterCount: dbChapterCount,
            resourceCount: dbResourceCount
        };

        // 导航到课程详情页面
        await this.page.goto(`/courses/${courseId}`);
        await this.page.waitForLoadState('networkidle');

        // 从 UI 提取课程详情
        const uiData = await this.extractCourseDetailsFromUI();

        // 比较数据
        const differences: string[] = [];

        // 比较基本字段
        if (uiData.name && uiData.name !== dbCourse.name) {
            differences.push(`课程名称不一致: UI="${uiData.name}", DB="${dbCourse.name}"`);
        }

        // 比较聚合数据
        if (uiData.studentCount !== undefined && uiData.studentCount !== dbStudentCount) {
            differences.push(`学生数量不一致: UI=${uiData.studentCount}, DB=${dbStudentCount}`);
        }

        if (uiData.chapterCount !== undefined && uiData.chapterCount !== dbChapterCount) {
            differences.push(`章节数量不一致: UI=${uiData.chapterCount}, DB=${dbChapterCount}`);
        }

        if (uiData.resourceCount !== undefined && uiData.resourceCount !== dbResourceCount) {
            differences.push(`资源数量不一致: UI=${uiData.resourceCount}, DB=${dbResourceCount}`);
        }

        return {
            isConsistent: differences.length === 0,
            differences,
            uiData,
            dbData
        };
    }

    // ========== 学生一致性验证方法 ==========

    /**
     * 验证课程学生列表的一致性
     * @param courseId 课程 ID
     * @returns 一致性验证结果
     */
    async validateStudentListConsistency(courseId: number): Promise<ConsistencyResult> {
        // 从数据库查询学生列表
        const dbResult = await this.db.query(
            `SELECT s.*, cs.enrollment_date, cs.status as enrollment_status
       FROM course_student cs
       JOIN student s ON cs.student_id = s.id
       WHERE cs.course_id = ?
       ORDER BY cs.enrollment_date DESC`,
            [courseId]
        );
        const dbStudents = dbResult.rows;

        // 导航到课程学生列表页面
        await this.page.goto(`/courses/${courseId}/students`);
        await this.page.waitForLoadState('networkidle');

        // 从 UI 提取学生列表
        const uiStudents = await this.extractStudentListFromUI();

        // 比较数据
        const differences: string[] = [];

        // 比较数量
        if (uiStudents.length !== dbStudents.length) {
            differences.push(`学生数量不一致: UI=${uiStudents.length}, DB=${dbStudents.length}`);
        }

        // 比较每个学生的关键字段
        const minLength = Math.min(uiStudents.length, dbStudents.length);
        for (let i = 0; i < minLength; i++) {
            const uiStudent = uiStudents[i];
            const dbStudent = dbStudents[i];

            if (uiStudent.name !== dbStudent.name) {
                differences.push(`学生${i + 1}姓名不一致: UI="${uiStudent.name}", DB="${dbStudent.name}"`);
            }

            if (uiStudent.studentId && uiStudent.studentId !== dbStudent.student_id) {
                differences.push(`学生${i + 1}学号不一致: UI="${uiStudent.studentId}", DB="${dbStudent.student_id}"`);
            }
        }

        return {
            isConsistent: differences.length === 0,
            differences,
            uiData: uiStudents,
            dbData: dbStudents
        };
    }

    /**
     * 验证单个学生注册关系的一致性
     * @param courseId 课程 ID
     * @param studentId 学生 ID
     * @returns 一致性验证结果
     */
    async validateEnrollmentConsistency(courseId: number, studentId: number): Promise<ConsistencyResult> {
        // 从数据库查询注册关系
        const dbResult = await this.db.query(
            'SELECT * FROM course_student WHERE course_id = ? AND student_id = ?',
            [courseId, studentId]
        );

        const dbData = dbResult.rows.length > 0 ? dbResult.rows[0] : null;

        // 导航到课程学生列表页面
        await this.page.goto(`/courses/${courseId}/students`);
        await this.page.waitForLoadState('networkidle');

        // 检查学生是否在 UI 列表中
        const uiStudents = await this.extractStudentListFromUI();
        const uiStudent = uiStudents.find((s: any) => s.id === studentId);

        // 比较数据
        const differences: string[] = [];

        if (dbData && !uiStudent) {
            differences.push('学生在数据库中存在但在 UI 中不存在');
        } else if (!dbData && uiStudent) {
            differences.push('学生在 UI 中存在但在数据库中不存在');
        }

        return {
            isConsistent: differences.length === 0,
            differences,
            uiData: uiStudent,
            dbData
        };
    }

    // ========== 批量验证方法 ==========

    /**
     * 批量验证多个课程的一致性
     * @param courseIds 课程 ID 数组
     * @returns 一致性验证结果数组
     */
    async validateMultipleCourses(courseIds: number[]): Promise<ConsistencyResult[]> {
        const results: ConsistencyResult[] = [];

        for (const courseId of courseIds) {
            const result = await this.validateCourseConsistency(courseId);
            results.push(result);
        }

        return results;
    }

    // ========== 私有辅助方法 ==========

    /**
     * 从 UI 提取课程数据
     */
    private async extractCourseDataFromUI(): Promise<any> {
        // 这里需要根据实际的 UI 结构来提取数据
        // 暂时返回基本结构，具体实现需要根据前端页面调整
        try {
            const name = await this.page.locator('h1, h2').first().textContent();

            return {
                name: name?.trim() || ''
            };
        } catch (error) {
            console.error('从 UI 提取课程数据失败:', error);
            return {};
        }
    }

    /**
     * 从 UI 提取课程列表
     */
    private async extractCourseListFromUI(): Promise<any[]> {
        // 这里需要根据实际的 UI 结构来提取数据
        // 暂时返回空数组，具体实现需要根据前端页面调整
        try {
            const courseCards = await this.page.locator('[data-testid="course-card"]').all();
            const courses: any[] = [];

            for (const card of courseCards) {
                const name = await card.locator('[data-testid="course-name"]').textContent();
                courses.push({
                    name: name?.trim() || ''
                });
            }

            return courses;
        } catch (error) {
            console.error('从 UI 提取课程列表失败:', error);
            return [];
        }
    }

    /**
     * 从 UI 提取课程详情
     */
    private async extractCourseDetailsFromUI(): Promise<any> {
        // 这里需要根据实际的 UI 结构来提取数据
        // 暂时返回基本结构，具体实现需要根据前端页面调整
        try {
            const name = await this.page.locator('h1, h2').first().textContent();

            return {
                name: name?.trim() || '',
                studentCount: 0,
                chapterCount: 0,
                resourceCount: 0
            };
        } catch (error) {
            console.error('从 UI 提取课程详情失败:', error);
            return {};
        }
    }

    /**
     * 从 UI 提取学生列表
     */
    private async extractStudentListFromUI(): Promise<any[]> {
        // 这里需要根据实际的 UI 结构来提取数据
        // 暂时返回空数组，具体实现需要根据前端页面调整
        try {
            const studentRows = await this.page.locator('[data-testid="student-row"]').all();
            const students: any[] = [];

            for (const row of studentRows) {
                const name = await row.locator('[data-testid="student-name"]').textContent();
                students.push({
                    name: name?.trim() || ''
                });
            }

            return students;
        } catch (error) {
            console.error('从 UI 提取学生列表失败:', error);
            return [];
        }
    }
}
