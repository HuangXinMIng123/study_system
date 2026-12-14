/**
 * 快速课程 CRUD 操作往返一致性 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 1: 课程 CRUD 完整往返一致性
 * 
 * **Validates: Requirements 2.1, 2.2, 2.3, 2.5**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何课程数据，
 * 通过 CRUD 操作后，数据库中的数据应该准确反映该操作的结果。
 * 
 * 注意：使用加速版本（5 次迭代而非 100 次）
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

test.describe('快速课程 CRUD 往返一致性 - Property-Based Tests', () => {
    /**
     * Property 1: 创建课程后能正确读取（Create → Read）
     * 
     * 对于任何有效的课程数据，创建课程后：
     * 1. 课程应该被持久化到数据库
     * 2. 数据库中的课程数据应该与创建时的数据一致
     * 3. 可以通过 ID 和课程代码查询到课程
     */
    test('Property 1: 创建课程后能正确读取（Create → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                CourseDataGenerator.courseCreateDataArbitrary(1), // teacherId 将在测试中替换
                async (courseData) => {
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
                        courseData.teacherId = teacherId;

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 创建课程
                        const course = await quickCourseHelper.createCourse(courseData);

                        // 验证：课程已持久化
                        expect(course).toBeTruthy();
                        expect(course.id).toBeGreaterThan(0);

                        // 验证：通过 ID 查询课程
                        const courseById = await quickCourseHelper.getCourseById(course.id);
                        expect(courseById).toBeTruthy();
                        expect(courseById!.name).toContain(courseData.name);
                        expect(courseById!.courseCode).toBe(courseData.courseCode);

                        // 验证：通过课程代码查询课程
                        const courseByCode = await quickCourseHelper.getCourseByCode(courseData.courseCode);
                        expect(courseByCode).toBeTruthy();
                        expect(courseByCode!.id).toBe(course.id);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 5 } // 加速版本：5 次迭代
        );
    });

    /**
     * Property 1: 更新课程后能正确读取（Update → Read）
     * 
     * 对于任何有效的课程更新数据，更新课程后：
     * 1. 数据库中的课程数据应该反映更新
     * 2. 更新的字段应该与输入一致
     * 3. 未更新的字段应该保持不变
     */
    test('Property 1: 更新课程后能正确读取（Update → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                CourseDataGenerator.courseUpdateDataArbitrary(),
                async (updateData) => {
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
                            name: '原始课程名称',
                            teacher_id: teacherId
                        });

                        // 获取原始课程数据
                        const originalCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(originalCourse).toBeTruthy();

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 更新课程
                        await quickCourseHelper.updateCourse(courseId, updateData);

                        // 验证：更新后的课程数据
                        const updatedCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(updatedCourse).toBeTruthy();

                        // 验证：更新的字段应该与输入一致
                        if (updateData.name) {
                            expect(updatedCourse!.name).toContain(updateData.name);
                        }
                        if (updateData.semester) {
                            expect(updatedCourse!.semester).toBe(updateData.semester);
                        }
                        if (updateData.courseType) {
                            expect(updatedCourse!.courseType).toBe(updateData.courseType);
                        }
                        if (updateData.credit !== undefined) {
                            expect(updatedCourse!.credit).toBe(updateData.credit);
                        }
                        if (updateData.totalHours !== undefined) {
                            expect(updatedCourse!.totalHours).toBe(updateData.totalHours);
                        }

                        // 验证：未更新的字段应该保持不变
                        if (!updateData.name) {
                            expect(updatedCourse!.name).toBe(originalCourse!.name);
                        }
                        if (!updateData.courseCode) {
                            expect(updatedCourse!.courseCode).toBe(originalCourse!.courseCode);
                        }

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 5 } // 加速版本：5 次迭代
        );
    });

    /**
     * Property 1: 删除课程后无法查询（Delete → Query）
     * 
     * 对于任何课程，删除后：
     * 1. 通过 ID 查询应该返回 null
     * 2. 通过课程代码查询应该返回 null
     * 3. 课程不应该出现在列表中
     */
    test('Property 1: 删除课程后无法查询（Delete → Query）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null), // 不需要随机数据，只测试删除操作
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

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '待删除课程',
                            teacher_id: teacherId
                        });

                        // 获取课程代码
                        const course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        const courseCode = course!.courseCode;

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 删除课程
                        await quickCourseHelper.deleteCourse(courseId);

                        // 验证：通过 ID 查询返回 null
                        const deletedCourseById = await quickCourseHelper.getCourseById(courseId);
                        expect(deletedCourseById).toBeNull();

                        // 验证：通过课程代码查询返回 null
                        const deletedCourseByCode = await quickCourseHelper.getCourseByCode(courseCode);
                        expect(deletedCourseByCode).toBeNull();

                        // 验证：课程不在列表中
                        const courseList = await quickCourseHelper.getCourseList(teacherId);
                        const foundInList = courseList.some(c => c.id === courseId);
                        expect(foundInList).toBe(false);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 5 } // 加速版本：5 次迭代
        );
    });

    /**
     * Property 1: 完整 CRUD 往返一致性（Create → Read → Update → Read → Delete）
     * 
     * 对于任何有效的课程数据，执行完整的 CRUD 操作后：
     * 1. 每个操作都应该成功
     * 2. 每个操作后的数据应该与预期一致
     * 3. 最终删除后课程不应该存在
     */
    test('Property 1: 完整 CRUD 往返一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.tuple(
                    CourseDataGenerator.courseCreateDataArbitrary(1),
                    CourseDataGenerator.courseUpdateDataArbitrary()
                ),
                async ([createData, updateData]) => {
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
                        createData.teacherId = teacherId;

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 1. Create
                        const course = await quickCourseHelper.createCourse(createData);
                        expect(course).toBeTruthy();
                        const courseId = course.id;

                        // 2. Read (after create)
                        const createdCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(createdCourse).toBeTruthy();
                        expect(createdCourse!.name).toContain(createData.name);

                        // 3. Update
                        await quickCourseHelper.updateCourse(courseId, updateData);

                        // 4. Read (after update)
                        const updatedCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(updatedCourse).toBeTruthy();
                        if (updateData.name) {
                            expect(updatedCourse!.name).toContain(updateData.name);
                        }

                        // 5. Delete
                        await quickCourseHelper.deleteCourse(courseId);

                        // 6. Query (after delete)
                        const deletedCourse = await quickCourseHelper.getCourseById(courseId);
                        expect(deletedCourse).toBeNull();

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 3 } // 加速版本：3 次迭代（完整流程较慢）
        );
    });
});
