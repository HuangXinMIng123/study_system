/**
 * 快速课程并发操作最终一致性 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 11: 并发操作最终一致性
 * 
 * **Validates: Requirements 8.2, 8.3, 8.4, 8.5**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何并发操作序列，
 * 等待所有操作完成后，数据库应该保持一致性，所有完整性约束应该被满足。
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

test.describe('快速课程并发操作 - Property-Based Tests @pbt', () => {
    /**
     * Property 11: 并发创建课程后数据库保持一致性
     * 
     * 对于任何数量的并发课程创建操作（2-5个），
     * 等待所有操作完成后：
     * 1. 所有课程都应该被成功创建
     * 2. 所有课程代码应该是唯一的
     * 3. 数据库中不应该有重复或损坏的数据
     */
    test('Property 11: 并发创建课程后数据库保持一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
                async (courseCount) => {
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

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 生成课程数据
                        const courseDataList = Array.from({ length: courseCount }, () =>
                            CourseDataGenerator.generateCourseCreateData(teacherId)
                        );

                        // 并发创建课程
                        const createPromises = courseDataList.map(courseData =>
                            quickCourseHelper!.createCourse(courseData)
                        );
                        const courses = await Promise.all(createPromises);

                        // 验证：所有课程都被成功创建
                        expect(courses.length).toBe(courseCount);
                        courses.forEach(course => {
                            expect(course).toBeTruthy();
                            expect(course.id).toBeGreaterThan(0);
                        });

                        // 验证：所有课程代码都是唯一的
                        const courseCodes = courses.map(c => c.courseCode);
                        const uniqueCourseCodes = new Set(courseCodes);
                        expect(uniqueCourseCodes.size).toBe(courseCount);

                        // 验证：数据库中的课程数量正确
                        const dbCourses = await db.query(
                            'SELECT * FROM course WHERE teacher_id = ?',
                            [teacherId]
                        );
                        expect(dbCourses.rows.length).toBeGreaterThanOrEqual(courseCount);

                        // 验证：每个课程在数据库中都存在且数据正确
                        for (const course of courses) {
                            const dbCourse = await db.query(
                                'SELECT * FROM course WHERE id = ?',
                                [course.id]
                            );
                            expect(dbCourse.rows.length).toBe(1);
                            expect(dbCourse.rows[0].course_code).toBe(course.courseCode);
                            expect(dbCourse.rows[0].teacher_id).toBe(teacherId);
                        }

                        // 验证：没有重复的课程代码
                        for (const courseCode of courseCodes) {
                            const result = await db.query(
                                'SELECT * FROM course WHERE course_code = ?',
                                [courseCode]
                            );
                            expect(result.rows.length).toBe(1);
                        }

                        console.log(`✓ 并发创建课程一致性验证通过 [count=${courseCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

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
     * Property 11: 并发更新课程后数据库保持一致性
     * 
     * 对于任何课程和多个并发更新操作（2-5个），
     * 等待所有操作完成后：
     * 1. 课程应该存在且数据有效
     * 2. 最终状态应该反映某个更新操作的结果
     * 3. 数据库中不应该有损坏的数据
     */
    test('Property 11: 并发更新课程后数据库保持一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
                async (updateCount) => {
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
                            name: '并发更新测试课程',
                            teacher_id: teacherId
                        });

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 生成多个更新数据
                        const updateDataList = Array.from({ length: updateCount }, (_, i) => ({
                            name: `并发更新课程${i + 1}`,
                            semester: `2024-2025-${(i % 2) + 1}`
                        }));

                        // 并发更新课程
                        const updatePromises = updateDataList.map(updateData =>
                            quickCourseHelper!.updateCourse(courseId, updateData)
                        );
                        await Promise.all(updatePromises);

                        // 验证：课程仍然存在
                        const course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        expect(course!.id).toBe(courseId);

                        // 验证：课程名称是某个更新操作的结果
                        const updatedNames = updateDataList.map(u => u.name);
                        expect(updatedNames).toContain(course!.name);

                        // 验证：数据库中的数据一致
                        const dbCourse = await db.query(
                            'SELECT * FROM course WHERE id = ?',
                            [courseId]
                        );
                        expect(dbCourse.rows.length).toBe(1);
                        expect(dbCourse.rows[0].name).toBe(course!.name);

                        console.log(`✓ 并发更新课程一致性验证通过 [updates=${updateCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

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
     * Property 11: 并发添加学生后数据库保持一致性
     * 
     * 对于任何课程和多个并发学生添加操作（2-5个），
     * 等待所有操作完成后：
     * 1. 所有学生都应该被成功添加
     * 2. 没有重复的学生注册记录
     * 3. 外键完整性应该被维护
     */
    test('Property 11: 并发添加学生后数据库保持一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }),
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

                        // 创建测试教师、课程和学生
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '并发添加学生测试课程',
                            teacher_id: teacherId
                        });

                        const studentIds: number[] = [];
                        for (let i = 0; i < studentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent();
                            studentIds.push(studentId);
                        }

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 并发添加学生
                        const addPromises = studentIds.map(studentId =>
                            quickCourseHelper!.addStudentToCourse(courseId, studentId)
                        );
                        await Promise.all(addPromises);

                        // 验证：所有学生都被添加
                        const courseStudents = await quickCourseHelper.getCourseStudents(courseId);
                        expect(courseStudents.length).toBe(studentCount);

                        // 验证：没有重复的学生
                        const studentIdSet = new Set(courseStudents.map(s => s.id));
                        expect(studentIdSet.size).toBe(studentCount);

                        // 验证：数据库中的注册记录正确
                        for (const studentId of studentIds) {
                            const enrollment = await db.query(
                                'SELECT * FROM course_student WHERE course_id = ? AND student_id = ?',
                                [courseId, studentId]
                            );
                            expect(enrollment.rows.length).toBe(1);
                        }

                        // 验证：外键完整性
                        const enrollments = await db.query(
                            'SELECT * FROM course_student WHERE course_id = ?',
                            [courseId]
                        );
                        expect(enrollments.rows.length).toBe(studentCount);

                        console.log(`✓ 并发添加学生一致性验证通过 [students=${studentCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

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
     * Property 11: 混合并发操作后数据库保持一致性
     * 
     * 对于任何混合的并发操作序列（创建、更新、添加学生），
     * 等待所有操作完成后：
     * 1. 所有操作都应该成功完成
     * 2. 数据库应该处于一致状态
     * 3. 所有完整性约束应该被满足
     */
    test('Property 11: 混合并发操作后数据库保持一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    createCount: fc.integer({ min: 1, max: 3 }),
                    updateCount: fc.integer({ min: 1, max: 3 }),
                    addStudentCount: fc.integer({ min: 1, max: 3 })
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

                        // 创建测试教师和初始课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const existingCourseId = await dataExtensions.createTestCourse({
                            name: '混合操作测试课程',
                            teacher_id: teacherId
                        });

                        // 创建测试学生
                        const studentIds: number[] = [];
                        for (let i = 0; i < testData.addStudentCount; i++) {
                            const studentId = await dataExtensions.createTestStudent();
                            studentIds.push(studentId);
                        }

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 准备混合操作
                        const operations: Promise<any>[] = [];

                        // 创建操作
                        for (let i = 0; i < testData.createCount; i++) {
                            const courseData = CourseDataGenerator.generateCourseCreateData(teacherId);
                            operations.push(quickCourseHelper!.createCourse(courseData));
                        }

                        // 更新操作
                        for (let i = 0; i < testData.updateCount; i++) {
                            operations.push(
                                quickCourseHelper!.updateCourse(existingCourseId, {
                                    name: `混合更新${i + 1}`
                                })
                            );
                        }

                        // 添加学生操作
                        for (const studentId of studentIds) {
                            operations.push(
                                quickCourseHelper!.addStudentToCourse(existingCourseId, studentId)
                            );
                        }

                        // 并发执行所有操作
                        await Promise.all(operations);

                        // 验证：所有新课程都被创建
                        const allCourses = await db.query(
                            'SELECT * FROM course WHERE teacher_id = ?',
                            [teacherId]
                        );
                        expect(allCourses.rows.length).toBeGreaterThanOrEqual(testData.createCount + 1);

                        // 验证：现有课程仍然存在
                        const existingCourse = await quickCourseHelper.getCourseById(existingCourseId);
                        expect(existingCourse).toBeTruthy();

                        // 验证：所有学生都被添加
                        const courseStudents = await quickCourseHelper.getCourseStudents(existingCourseId);
                        expect(courseStudents.length).toBe(testData.addStudentCount);

                        // 验证：没有重复的学生注册
                        for (const studentId of studentIds) {
                            const enrollment = await db.query(
                                'SELECT * FROM course_student WHERE course_id = ? AND student_id = ?',
                                [existingCourseId, studentId]
                            );
                            expect(enrollment.rows.length).toBe(1);
                        }

                        // 验证：所有课程代码都是唯一的
                        const courseCodes = allCourses.rows.map((c: any) => c.course_code);
                        const uniqueCodes = new Set(courseCodes);
                        expect(uniqueCodes.size).toBe(allCourses.rows.length);

                        console.log(`✓ 混合并发操作一致性验证通过 [create=${testData.createCount}, update=${testData.updateCount}, addStudent=${testData.addStudentCount}]`);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);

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
