/**
 * 快速课程 UI 与数据库实时同步一致性 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 10: UI 与数据库实时同步一致性
 * 
 * **Validates: Requirements 2.4, 3.3, 3.4, 6.4**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何 CRUD 操作序列，
 * 执行每个操作后，UI 显示的数据应该立即与数据库中的数据保持一致。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../../helpers/test-data-manager';
import { DatabaseHelper } from '../../helpers/database';
import { LoginPage } from '../../pages/LoginPage';
import { QuickCoursePage } from '../../pages/QuickCoursePage';
import {
    CourseDataGenerator,
    QuickCourseTestHelper,
    QuickCourseTestDataExtensions,
    CourseConsistencyValidator
} from '../../helpers/quick-course';

// 定义操作类型
type OperationType = 'create' | 'update' | 'delete' | 'addStudent' | 'removeStudent';

interface Operation {
    type: OperationType;
    data?: any;
}

test.describe('快速课程 UI-DB 实时同步 - Property-Based Tests', () => {
    /**
     * Property 10: 创建课程后 UI 与数据库立即同步
     * 
     * 对于任何有效的课程数据，创建课程后：
     * 1. UI 课程列表应该立即显示新课程
     * 2. UI 显示的课程数据应该与数据库一致
     * 3. 不应该有延迟或不同步
     */
    test('Property 10: 创建课程后 UI 与数据库立即同步', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                CourseDataGenerator.courseCreateDataArbitrary(1),
                async (courseData) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;
                    let validator: CourseConsistencyValidator | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);
                        validator = new CourseConsistencyValidator(page, db);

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

                        // 立即验证：UI 与数据库同步
                        await quickCourseHelper.navigateToCourseList();

                        // 验证课程在列表中
                        const quickCoursePage = new QuickCoursePage(page);
                        const courseInList = await quickCoursePage.findCourseInList(course.courseCode);
                        expect(courseInList).toBeTruthy();

                        // 验证 UI 与数据库一致性
                        const isConsistent = await validator.validateCourseListConsistency(teacherId);
                        expect(isConsistent).toBe(true);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: 更新课程后 UI 与数据库立即同步
     * 
     * 对于任何有效的课程更新数据，更新课程后：
     * 1. UI 课程列表应该立即显示更新后的数据
     * 2. UI 课程详情应该立即显示更新后的数据
     * 3. UI 显示的数据应该与数据库一致
     */
    test('Property 10: 更新课程后 UI 与数据库立即同步', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                CourseDataGenerator.courseUpdateDataArbitrary(),
                async (updateData) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;
                    let validator: CourseConsistencyValidator | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);
                        validator = new CourseConsistencyValidator(page, db);

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '原始课程',
                            teacher_id: teacherId
                        });

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 更新课程
                        await quickCourseHelper.updateCourse(courseId, updateData);

                        // 立即验证：UI 列表与数据库同步
                        await quickCourseHelper.navigateToCourseList();
                        const listConsistent = await validator.validateCourseListConsistency(teacherId);
                        expect(listConsistent).toBe(true);

                        // 立即验证：UI 详情与数据库同步
                        await quickCourseHelper.navigateToCourseDetails(courseId);
                        const detailsConsistent = await validator.validateCourseDetailsConsistency(courseId);
                        expect(detailsConsistent).toBe(true);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: 删除课程后 UI 与数据库立即同步
     * 
     * 对于任何课程，删除后：
     * 1. UI 课程列表应该立即不再显示该课程
     * 2. UI 列表应该与数据库一致
     */
    test('Property 10: 删除课程后 UI 与数据库立即同步', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constant(null),
                async () => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;
                    let validator: CourseConsistencyValidator | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);
                        validator = new CourseConsistencyValidator(page, db);

                        // 创建测试教师和课程
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '待删除课程',
                            teacher_id: teacherId
                        });

                        // 获取课程代码
                        const course = await quickCourseHelper.getCourseById(courseId);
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

                        // 立即验证：UI 列表不再显示该课程
                        await quickCourseHelper.navigateToCourseList();
                        const quickCoursePage = new QuickCoursePage(page);
                        const courseInList = await quickCoursePage.findCourseInList(courseCode);
                        expect(courseInList).toBeFalsy();

                        // 立即验证：UI 与数据库同步
                        const isConsistent = await validator.validateCourseListConsistency(teacherId);
                        expect(isConsistent).toBe(true);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: 添加学生后 UI 与数据库立即同步
     * 
     * 对于任何课程和学生，添加学生后：
     * 1. UI 学生列表应该立即显示新学生
     * 2. UI 课程详情的学生数量应该立即更新
     * 3. UI 显示的数据应该与数据库一致
     */
    test('Property 10: 添加学生后 UI 与数据库立即同步', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 1, max: 5 }),
                async (studentCount) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;
                    let validator: CourseConsistencyValidator | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);
                        validator = new CourseConsistencyValidator(page, db);

                        // 创建测试教师、课程和学生
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '测试课程',
                            teacher_id: teacherId
                        });
                        const studentIds = await dataExtensions.createTestStudents(studentCount);

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 添加学生到课程
                        for (const studentId of studentIds) {
                            await quickCourseHelper.addStudentToCourse(courseId, studentId);
                        }

                        // 立即验证：UI 学生列表与数据库同步
                        await quickCourseHelper.navigateToCourseDetails(courseId);
                        const studentListConsistent = await validator.validateStudentListConsistency(courseId);
                        expect(studentListConsistent).toBe(true);

                        // 立即验证：UI 课程详情与数据库同步
                        const detailsConsistent = await validator.validateCourseDetailsConsistency(courseId);
                        expect(detailsConsistent).toBe(true);

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50 }
        );
    });

    /**
     * Property 10: CRUD 操作序列后 UI 与数据库始终同步
     * 
     * 对于任何 CRUD 操作序列，执行每个操作后：
     * 1. UI 应该立即反映操作结果
     * 2. UI 显示的数据应该与数据库一致
     * 3. 不应该有延迟或不同步
     */
    test('Property 10: CRUD 操作序列后 UI 与数据库始终同步', async ({ page }) => {
        // 生成操作序列的 arbitrary
        const operationSequenceArbitrary = fc.array(
            fc.oneof(
                fc.constant({ type: 'create' as OperationType }),
                fc.constant({ type: 'update' as OperationType }),
                fc.constant({ type: 'addStudent' as OperationType })
            ),
            { minLength: 2, maxLength: 5 }
        );

        await fc.assert(
            fc.asyncProperty(
                operationSequenceArbitrary,
                async (operations) => {
                    let testDataManager: TestDataManager | null = null;
                    let db: DatabaseHelper | null = null;
                    let dataExtensions: QuickCourseTestDataExtensions | null = null;
                    let quickCourseHelper: QuickCourseTestHelper | null = null;
                    let validator: CourseConsistencyValidator | null = null;

                    try {
                        // 初始化
                        db = new DatabaseHelper();
                        await db.connect();

                        testDataManager = new TestDataManager();
                        await testDataManager.initialize();

                        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);
                        quickCourseHelper = new QuickCourseTestHelper(page, db);
                        validator = new CourseConsistencyValidator(page, db);

                        // 创建测试教师
                        const teacherId = await dataExtensions.createTestTeacher();

                        // 登录
                        const users = await testDataManager.select('user', { id: teacherId });
                        const testUser = users[0];

                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        let courseId: number | null = null;
                        const createdCourseIds: number[] = [];

                        // 执行操作序列
                        for (const operation of operations) {
                            switch (operation.type) {
                                case 'create':
                                    const courseData = CourseDataGenerator.generateCourseCreateData(teacherId);
                                    const course = await quickCourseHelper.createCourse(courseData);
                                    courseId = course.id;
                                    createdCourseIds.push(courseId);
                                    break;

                                case 'update':
                                    if (courseId) {
                                        const updateData = CourseDataGenerator.generateCourseUpdateData();
                                        await quickCourseHelper.updateCourse(courseId, updateData);
                                    }
                                    break;

                                case 'addStudent':
                                    if (courseId) {
                                        const studentId = await dataExtensions.createTestStudent();
                                        await quickCourseHelper.addStudentToCourse(courseId, studentId);
                                    }
                                    break;
                            }

                            // 每个操作后立即验证 UI 与数据库同步
                            await quickCourseHelper.navigateToCourseList();
                            const isConsistent = await validator.validateCourseListConsistency(teacherId);
                            expect(isConsistent).toBe(true);
                        }

                        // 清理
                        await dataExtensions.cleanupTeacher(teacherId);
                    } finally {
                        if (testDataManager) await testDataManager.close();
                        if (db) await db.disconnect();
                    }
                }
            ),
            { numRuns: 50 }
        );
    });
});
