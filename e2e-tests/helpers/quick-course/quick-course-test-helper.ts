/**
 * 快速课程测试辅助类
 * 
 * 提供课程创建、查询、更新、删除、学生管理等测试辅助方法
 */

import { Page } from '@playwright/test';
import { DatabaseHelper } from '../database';
import { CourseCreateData, CourseUpdateData } from './course-data-generator';
import { QuickCoursePage } from '../../pages/QuickCoursePage';
import { CoursesPage } from '../../pages/CoursesPage';

/**
 * 课程对象接口
 */
export interface Course {
    id: number;
    name: string;
    courseCode: string;
    teacherId: number;
    semester: string;
    courseType: string;
    credit?: number;
    totalHours: number;
    templateId?: number;
    status: string;
    createTime: Date;
    updateTime: Date;
}

/**
 * 课程详情接口（包含聚合数据）
 */
export interface CourseDetails extends Course {
    studentCount: number;
    chapterCount: number;
    resourceCount: number;
}

/**
 * 快速课程测试辅助类
 */
export class QuickCourseTestHelper {
    private page: Page;
    private db: DatabaseHelper;
    private quickCoursePage: QuickCoursePage;
    private coursesPage: CoursesPage;

    constructor(page: Page, db: DatabaseHelper) {
        this.page = page;
        this.db = db;
        this.quickCoursePage = new QuickCoursePage(page);
        this.coursesPage = new CoursesPage(page);
    }

    // ========== 课程创建相关方法 ==========

    /**
     * 通过 UI 创建课程并返回课程对象
     */
    async createCourse(courseData: CourseCreateData, templateName?: string): Promise<Course> {
        // 导航到快速建课页面
        await this.navigateToQuickCourseCreate();

        // 如果指定了模板，选择模板
        if (templateName) {
            await this.quickCoursePage.selectTemplateByName(templateName);
            await this.quickCoursePage.next();
        }

        // 填写课程表单
        await this.fillCourseForm(courseData);

        // 提交表单
        await this.submitCourseForm();

        // 从数据库查询创建的课程
        const course = await this.getCourseByCode(courseData.courseCode);
        if (!course) {
            throw new Error(`课程创建失败：无法在数据库中找到课程代码 ${courseData.courseCode}`);
        }

        return course;
    }

    /**
     * 从模板创建课程
     */
    async createCourseFromTemplate(courseData: CourseCreateData, templateName: string): Promise<Course> {
        return this.createCourse(courseData, templateName);
    }

    /**
     * 导航到课程创建页面
     */
    async navigateToQuickCourseCreate(): Promise<void> {
        await this.page.goto('/quick-course');
        await this.quickCoursePage.waitForLoad();
    }

    /**
     * 填写课程表单
     */
    async fillCourseForm(courseData: CourseCreateData): Promise<void> {
        await this.quickCoursePage.fillCourseInfo({
            name: courseData.name,
            semester: courseData.semester,
            hours: courseData.totalHours,
            credit: courseData.credit
        });
    }

    /**
     * 提交课程表单
     */
    async submitCourseForm(): Promise<void> {
        await this.quickCoursePage.createCourse();
        await this.quickCoursePage.closeSuccessModalAndGoToCourses();
    }

    // ========== 课程查询相关方法 ==========

    /**
     * 从数据库查询课程（通过 ID）
     */
    async getCourseById(courseId: number): Promise<Course | null> {
        const result = await this.db.query(
            'SELECT * FROM course WHERE id = ?',
            [courseId]
        );

        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToCourse(result.rows[0]);
    }

    /**
     * 从数据库查询课程（通过课程代码）
     */
    async getCourseByCode(courseCode: string): Promise<Course | null> {
        const result = await this.db.query(
            'SELECT * FROM course WHERE course_code = ?',
            [courseCode]
        );

        if (result.rows.length === 0) {
            return null;
        }

        return this.mapRowToCourse(result.rows[0]);
    }

    /**
     * 查询教师的课程列表
     */
    async getCourseList(teacherId: number): Promise<Course[]> {
        const result = await this.db.query(
            'SELECT * FROM course WHERE teacher_id = ? ORDER BY create_time DESC',
            [teacherId]
        );

        return result.rows.map(row => this.mapRowToCourse(row));
    }

    /**
     * 查询课程详情（包含学生数量、章节数量等）
     */
    async getCourseDetails(courseId: number): Promise<CourseDetails | null> {
        const course = await this.getCourseById(courseId);
        if (!course) {
            return null;
        }

        // 查询学生数量
        const studentCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM course_student WHERE course_id = ?',
            [courseId]
        );
        const studentCount = studentCountResult.rows[0].count;

        // 查询章节数量
        const chapterCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM chapter WHERE course_id = ?',
            [courseId]
        );
        const chapterCount = chapterCountResult.rows[0].count;

        // 查询资源数量
        const resourceCountResult = await this.db.query(
            'SELECT COUNT(*) as count FROM resource WHERE course_id = ?',
            [courseId]
        );
        const resourceCount = resourceCountResult.rows[0].count;

        return {
            ...course,
            studentCount,
            chapterCount,
            resourceCount
        };
    }

    /**
     * 导航到课程列表页面
     */
    async navigateToCourseList(): Promise<void> {
        await this.page.goto('/courses');
        await this.coursesPage.waitForLoad();
    }

    /**
     * 导航到课程详情页面
     */
    async navigateToCourseDetails(courseId: number): Promise<void> {
        await this.page.goto(`/courses/${courseId}`);
        await this.page.waitForLoadState('networkidle');
    }

    // ========== 课程更新和删除方法 ==========

    /**
     * 更新课程信息
     */
    async updateCourse(courseId: number, updateData: CourseUpdateData): Promise<void> {
        const fields: string[] = [];
        const values: any[] = [];

        // 构建 UPDATE 语句
        Object.entries(updateData).forEach(([key, value]) => {
            if (value !== undefined) {
                // 将驼峰命名转换为下划线命名
                const columnName = key.replace(/([A-Z])/g, '_$1').toLowerCase();
                fields.push(`${columnName} = ?`);
                values.push(value);
            }
        });

        if (fields.length === 0) {
            return;
        }

        // 添加 update_time
        fields.push('update_time = NOW()');
        values.push(courseId);

        const sql = `UPDATE course SET ${fields.join(', ')} WHERE id = ?`;
        await this.db.query(sql, values);
    }

    /**
     * 发布课程
     */
    async publishCourse(courseId: number): Promise<void> {
        await this.updateCourse(courseId, { status: 'PUBLISHED' });
    }

    /**
     * 取消发布课程
     */
    async unpublishCourse(courseId: number): Promise<void> {
        await this.updateCourse(courseId, { status: 'DRAFT' });
    }

    /**
     * 删除课程
     */
    async deleteCourse(courseId: number): Promise<void> {
        // 先删除关联数据
        await this.db.query('DELETE FROM course_student WHERE course_id = ?', [courseId]);
        await this.db.query('DELETE FROM chapter WHERE course_id = ?', [courseId]);
        await this.db.query('DELETE FROM resource WHERE course_id = ?', [courseId]);
        await this.db.query('DELETE FROM homework WHERE course_id = ?', [courseId]);

        // 删除课程
        await this.db.query('DELETE FROM course WHERE id = ?', [courseId]);
    }

    // ========== 学生管理方法 ==========

    /**
     * 添加学生到课程
     */
    async addStudentToCourse(courseId: number, studentId: number): Promise<void> {
        await this.db.query(
            `INSERT INTO course_student (course_id, student_id, enrollment_date, status, create_time, update_time)
       VALUES (?, ?, NOW(), 'ACTIVE', NOW(), NOW())`,
            [courseId, studentId]
        );
    }

    /**
     * 从课程移除学生
     */
    async removeStudentFromCourse(courseId: number, studentId: number): Promise<void> {
        await this.db.query(
            'DELETE FROM course_student WHERE course_id = ? AND student_id = ?',
            [courseId, studentId]
        );
    }

    /**
     * 批量导入学生
     */
    async batchImportStudents(courseId: number, studentIds: number[]): Promise<void> {
        if (studentIds.length === 0) {
            return;
        }

        const values = studentIds.map(studentId =>
            `(${courseId}, ${studentId}, NOW(), 'ACTIVE', NOW(), NOW())`
        ).join(', ');

        const sql = `INSERT INTO course_student (course_id, student_id, enrollment_date, status, create_time, update_time)
                 VALUES ${values}`;
        await this.db.query(sql);
    }

    /**
     * 查询课程的学生列表
     */
    async getCourseStudents(courseId: number): Promise<any[]> {
        const result = await this.db.query(
            `SELECT cs.*, s.name as student_name, s.student_number
       FROM course_student cs
       LEFT JOIN student s ON cs.student_id = s.id
       WHERE cs.course_id = ?
       ORDER BY cs.enrollment_date DESC`,
            [courseId]
        );

        return result.rows;
    }

    // ========== 数据验证方法 ==========

    /**
     * 验证课程在数据库中的数据
     */
    async verifyCourseInDatabase(courseId: number, expectedData: Partial<Course>): Promise<boolean> {
        const course = await this.getCourseById(courseId);
        if (!course) {
            return false;
        }

        // 验证每个字段
        for (const [key, expectedValue] of Object.entries(expectedData)) {
            const actualValue = (course as any)[key];
            if (actualValue !== expectedValue) {
                console.log(`字段 ${key} 不匹配: 期望 ${expectedValue}, 实际 ${actualValue}`);
                return false;
            }
        }

        return true;
    }

    /**
     * 验证课程在 UI 中的显示
     */
    async verifyCourseInUI(courseId: number, expectedData: Partial<Course>): Promise<boolean> {
        await this.navigateToCourseDetails(courseId);

        // 从 UI 提取课程信息
        const uiData = await this.extractCourseDataFromUI();

        // 验证每个字段
        for (const [key, expectedValue] of Object.entries(expectedData)) {
            const actualValue = (uiData as any)[key];
            if (actualValue !== expectedValue) {
                console.log(`UI 字段 ${key} 不匹配: 期望 ${expectedValue}, 实际 ${actualValue}`);
                return false;
            }
        }

        return true;
    }

    /**
     * 验证学生注册关系
     */
    async verifyStudentEnrollment(courseId: number, studentId: number): Promise<boolean> {
        const result = await this.db.query(
            'SELECT * FROM course_student WHERE course_id = ? AND student_id = ?',
            [courseId, studentId]
        );

        return result.rows.length > 0;
    }

    // ========== 私有辅助方法 ==========

    /**
     * 将数据库行映射为 Course 对象
     */
    private mapRowToCourse(row: any): Course {
        return {
            id: row.id,
            name: row.name,
            courseCode: row.course_code,
            teacherId: row.teacher_id,
            semester: row.semester,
            courseType: row.course_type,
            credit: row.credit,
            totalHours: row.total_hours,
            templateId: row.template_id,
            status: row.status,
            createTime: row.create_time,
            updateTime: row.update_time
        };
    }

    /**
     * 从 UI 提取课程数据
     */
    private async extractCourseDataFromUI(): Promise<Partial<Course>> {
        // 这里需要根据实际的 UI 结构来提取数据
        // 暂时返回空对象，具体实现需要根据前端页面结构调整
        const name = await this.page.locator('h1, h2').first().textContent();

        return {
            name: name || ''
        };
    }
}
