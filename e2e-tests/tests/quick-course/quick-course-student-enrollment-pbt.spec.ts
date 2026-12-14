/**
 * 快速课程学生注册 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Properties 4, 5, 6, 7: 学生注册相关属性
 * 
 * **Validates: Requirements 4.1, 4.2, 4.3, 4.4, 4.5, 5.1, 5.2, 5.4, 5.5**
 * 
 * 使用 fast-check 进行基于属性的测试，验证学生注册到课程的各种场景。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../../helpers/test-data-manager';
import { DatabaseHelper } from '../../helpers/database';
import { LoginPage } from '../../pages/LoginPage';
import {
    CourseDataGenerator,
    QuickCourseTestHelper,
    QuickCourseTestDataExtensions
} from '../../helpers/quick-course';

test.describe('快速课程学生注册 - Property-Based Tests @pbt', () => {
    /**
     * Property 4: 学生注册往返一致性
     * 
     * 对于任何课程和学生，将学生添加到课程后查询课程的学生列表应该包含该学生，
     * 且数据库中应该存在对应的课程-学生关联记录。
     */
    test('Property 4: 学生注册往返一致性 - 添加学生后能查询到', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据
                async () => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师、课程和学生
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '学生注册测试课程',
                            teacher_id: teacherId
                        });
                        const studentId = await dataExtensions.createTestStudent({
                            name: '测试学生'
                        });

                        // 添加学生到课程
                        await quickCourseHelper.addStudentToCourse(courseId, studentId);

                        // 验证：查询课程学生列表包含该学生
                        const courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        const foundStudent = courseStudents.find(s => s.student_id === studentId);
                        expect(foundStudent).toBeTruthy();

                        // 验证：数据库中存在关联记录
                        const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                        expect(isEnrolled).toBe(true);

                        console.log(`✓ 学生注册往返一致性验证通过 [courseId=${courseId}, studentId=${studentId}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        await dataExtensions.cleanupStudent(studentId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 100, verbose: true }
        );
    });

    /**
     * Property 5: 学生移除往返一致性
     * 
     * 对于任何课程和已注册的学生，移除学生后查询课程的学生列表应该不再包含该学生，
     * 且数据库中应该不再存在对应的课程-学生关联记录。
     */
    test('Property 5: 学生移除往返一致性 - 移除学生后查询不到', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据
                async () => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师、课程和学生
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '学生移除测试课程',
                            teacher_id: teacherId
                        });
                        const studentId = await dataExtensions.createTestStudent({
                            name: '测试学生'
                        });

                        // 添加学生到课程
                        await quickCourseHelper.addStudentToCourse(courseId, studentId);

                        // 验证学生已添加
                        let isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                        expect(isEnrolled).toBe(true);

                        // 移除学生
                        await quickCourseHelper.removeStudentFromCourse(courseId, studentId);

                        // 验证：查询课程学生列表不再包含该学生
                        const courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        const foundStudent = courseStudents.find(s => s.student_id === studentId);
                        expect(foundStudent).toBeUndefined();

                        // 验证：数据库中不再存在关联记录
                        isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                        expect(isEnrolled).toBe(false);

                        console.log(`✓ 学生移除往返一致性验证通过 [courseId=${courseId}, studentId=${studentId}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        await dataExtensions.cleanupStudent(studentId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 100, verbose: true }
        );
    });

    /**
     * Property 6: 学生注册完整性约束
     * 
     * 对于任何课程-学生注册关系，数据库中应该同时存在有效的课程记录和学生记录（外键完整性），
     * 且注册时间戳应该被正确记录且不为空。
     */
    test('Property 6: 学生注册完整性约束 - 外键和时间戳正确', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据
                async () => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师、课程和学生
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '完整性约束测试课程',
                            teacher_id: teacherId
                        });
                        const studentId = await dataExtensions.createTestStudent({
                            name: '测试学生'
                        });

                        // 添加学生到课程
                        await quickCourseHelper.addStudentToCourse(courseId, studentId);

                        // 验证：课程存在
                        const course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();

                        // 验证：学生存在
                        const students = await testDataManager.select('student', { id: studentId });
                        expect(students.length).toBe(1);

                        // 验证：注册关系存在且时间戳不为空
                        const enrollments = await db.query(
                            'SELECT * FROM course_student WHERE course_id = ? AND student_id = ?',
                            [courseId, studentId]
                        );
                        expect(enrollments.rows.length).toBe(1);
                        expect(enrollments.rows[0].enrollment_date).toBeTruthy();
                        expect(enrollments.rows[0].enrollment_date).not.toBeNull();

                        console.log(`✓ 学生注册完整性约束验证通过 [courseId=${courseId}, studentId=${studentId}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        await dataExtensions.cleanupStudent(studentId);

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 7: 批量导入学生完整性
     * 
     * 对于任何有效的学生 ID 列表，批量导入到课程后，课程的学生列表应该包含所有导入的学生，
     * 且数量应该与导入列表的长度一致，每个学生都应该有对应的数据库关联记录。
     */
    test('Property 7: 批量导入学生完整性 - 所有学生都被正确添加', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 20 }), // 生成 1-20 个学生
                async (studentCount) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '批量导入测试课程',
                            teacher_id: teacherId
                        });

                        // 创建学生列表
                        const studentIds: number[] = [];
                        for (let i = 0; i < studentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent({
                                name: `批量测试学生${i + 1}`
                            });
                            studentIds.push(studentId);
                        }

                        // 批量导入学生
                        await quickCourseHelper.batchImportStudents(courseId, studentIds);

                        // 验证：课程学生列表包含所有导入的学生
                        const courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        expect(courseStudents.length).toBe(studentCount);

                        // 验证：每个学生都有对应的数据库关联记录
                        for (const studentId of studentIds) {
                            const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                            expect(isEnrolled).toBe(true);

                            const foundStudent = courseStudents.find(s => s.student_id === studentId);
                            expect(foundStudent).toBeTruthy();
                        }

                        console.log(`✓ 批量导入学生完整性验证通过 [studentCount=${studentCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        for (const studentId of studentIds) {
                            await dataExtensions.cleanupStudent(studentId);
                        }

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });

    /**
     * Property 4-7: 综合测试 - 多个学生的添加和移除
     * 
     * 测试多个学生的添加、查询、移除操作的完整流程。
     */
    test('Properties 4-7: 多个学生的添加和移除综合测试', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    addCount: fc.integer({ min: 2, max: 10 }),
                    removeCount: fc.integer({ min: 1, max: 5 })
                }),
                async (testData) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '综合测试课程',
                            teacher_id: teacherId
                        });

                        // 创建并添加学生
                        const studentIds: number[] = [];
                        for (let i = 0; i < testData.addCount; i++) {
                            const studentId = await dataExtensions.createTestStudent({
                                name: `综合测试学生${i + 1}`
                            });
                            studentIds.push(studentId);
                            await quickCourseHelper.addStudentToCourse(courseId, studentId);
                        }

                        // 验证：所有学生都已添加
                        let courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        expect(courseStudents.length).toBe(testData.addCount);

                        // 移除部分学生
                        const removeCount = Math.min(testData.removeCount, testData.addCount);
                        const studentsToRemove = studentIds.slice(0, removeCount);
                        for (const studentId of studentsToRemove) {
                            await quickCourseHelper.removeStudentFromCourse(courseId, studentId);
                        }

                        // 验证：移除后的学生数量正确
                        courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        expect(courseStudents.length).toBe(testData.addCount - removeCount);

                        // 验证：被移除的学生不在列表中
                        for (const studentId of studentsToRemove) {
                            const foundStudent = courseStudents.find(s => s.student_id === studentId);
                            expect(foundStudent).toBeUndefined();

                            const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                            expect(isEnrolled).toBe(false);
                        }

                        // 验证：未被移除的学生仍在列表中
                        const remainingStudents = studentIds.slice(removeCount);
                        for (const studentId of remainingStudents) {
                            const foundStudent = courseStudents.find(s => s.student_id === studentId);
                            expect(foundStudent).toBeTruthy();

                            const isEnrolled = await quickCourseHelper.verifyStudentEnrollment(courseId, studentId);
                            expect(isEnrolled).toBe(true);
                        }

                        console.log(`✓ 多学生添加和移除综合测试通过 [added=${testData.addCount}, removed=${removeCount}, remaining=${testData.addCount - removeCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                        for (const studentId of studentIds) {
                            await dataExtensions.cleanupStudent(studentId);
                        }

                        return true;
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50, verbose: true }
        );
    });
});
