/**
 * 快速课程发布状态 - 属性测试
 * 
 * Feature: quick-course-e2e-testing, Property 9: 课程发布状态往返一致性
 * 
 * **Validates: Requirements 7.1, 7.3, 7.5**
 * 
 * 使用 fast-check 进行基于属性的测试，验证对于任何课程，
 * 发布课程后查询状态应该为"已发布"，取消发布后查询状态应该为"未发布"，
 * 且 UI 和数据库中的状态应该始终保持一致。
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

test.describe('快速课程发布状态 - Property-Based Tests @pbt', () => {
    /**
     * Property 9: 课程发布状态往返一致性 - 发布后状态为已发布
     * 
     * 对于任何课程，发布课程后查询状态应该为"已发布"（PUBLISHED），
     * 且数据库中的状态应该与查询结果一致。
     */
    test('Property 9: 发布课程后状态为已发布', async ({ page }) => {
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

                        // 创建测试教师和课程（初始状态为 DRAFT）
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '发布测试课程',
                            teacher_id: teacherId,
                            status: 'DRAFT'
                        });

                        // 验证初始状态为 DRAFT
                        let course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        expect(course!.status).toBe('DRAFT');

                        // 发布课程
                        await quickCourseHelper.publishCourse(courseId);

                        // 验证：查询状态为 PUBLISHED
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        expect(course!.status).toBe('PUBLISHED');

                        // 验证：数据库中的状态为 PUBLISHED
                        const dbCourse = await db.query(
                            'SELECT * FROM course WHERE id = ?',
                            [courseId]
                        );
                        expect(dbCourse.rows.length).toBe(1);
                        expect(dbCourse.rows[0].status).toBe('PUBLISHED');

                        console.log(`✓ 发布课程状态验证通过 [courseId=${courseId}]`);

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
     * Property 9: 课程发布状态往返一致性 - 取消发布后状态为未发布
     * 
     * 对于任何已发布的课程，取消发布后查询状态应该为"未发布"（DRAFT），
     * 且数据库中的状态应该与查询结果一致。
     */
    test('Property 9: 取消发布课程后状态为未发布', async ({ page }) => {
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

                        // 创建测试教师和课程（初始状态为 PUBLISHED）
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '取消发布测试课程',
                            teacher_id: teacherId,
                            status: 'PUBLISHED'
                        });

                        // 验证初始状态为 PUBLISHED
                        let course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        expect(course!.status).toBe('PUBLISHED');

                        // 取消发布课程
                        await quickCourseHelper.unpublishCourse(courseId);

                        // 验证：查询状态为 DRAFT
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course).toBeTruthy();
                        expect(course!.status).toBe('DRAFT');

                        // 验证：数据库中的状态为 DRAFT
                        const dbCourse = await db.query(
                            'SELECT * FROM course WHERE id = ?',
                            [courseId]
                        );
                        expect(dbCourse.rows.length).toBe(1);
                        expect(dbCourse.rows[0].status).toBe('DRAFT');

                        console.log(`✓ 取消发布课程状态验证通过 [courseId=${courseId}]`);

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
     * Property 9: 课程发布状态往返一致性 - 完整往返测试
     * 
     * 对于任何课程，执行 DRAFT → PUBLISHED → DRAFT 的完整状态转换，
     * 每次转换后的状态都应该与预期一致。
     */
    test('Property 9: 课程发布状态完整往返一致性', async ({ page }) => {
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

                        // 创建测试教师和课程（初始状态为 DRAFT）
                        const teacherId = await dataExtensions.createTestTeacher();
                        const courseId = await dataExtensions.createTestCourse({
                            name: '往返测试课程',
                            teacher_id: teacherId,
                            status: 'DRAFT'
                        });

                        // 1. 验证初始状态为 DRAFT
                        let course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe('DRAFT');

                        // 2. 发布课程
                        await quickCourseHelper.publishCourse(courseId);
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe('PUBLISHED');

                        // 3. 取消发布课程
                        await quickCourseHelper.unpublishCourse(courseId);
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe('DRAFT');

                        // 4. 再次发布课程
                        await quickCourseHelper.publishCourse(courseId);
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe('PUBLISHED');

                        console.log(`✓ 课程发布状态完整往返验证通过 [courseId=${courseId}]`);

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
     * Property 9: 课程发布状态往返一致性 - 多个课程状态独立
     * 
     * 对于多个课程，每个课程的发布状态应该独立管理，
     * 修改一个课程的状态不应该影响其他课程。
     */
    test('Property 9: 多个课程的发布状态独立管理', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.integer({ min: 2, max: 5 }), // 生成 2-5 个课程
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

                        // 创建多个课程（初始状态为 DRAFT）
                        const courseIds: number[] = [];
                        for (let i = 0; i < courseCount; i++) {
                            const courseId = await dataExtensions.createTestCourse({
                                name: `独立状态测试课程${i + 1}`,
                                teacher_id: teacherId,
                                status: 'DRAFT'
                            });
                            courseIds.push(courseId);
                        }

                        // 发布第一个课程
                        await quickCourseHelper.publishCourse(courseIds[0]);

                        // 验证：第一个课程状态为 PUBLISHED
                        let course = await quickCourseHelper.getCourseById(courseIds[0]);
                        expect(course!.status).toBe('PUBLISHED');

                        // 验证：其他课程状态仍为 DRAFT
                        for (let i = 1; i < courseCount; i++) {
                            course = await quickCourseHelper.getCourseById(courseIds[i]);
                            expect(course!.status).toBe('DRAFT');
                        }

                        // 发布所有课程
                        for (const courseId of courseIds) {
                            await quickCourseHelper.publishCourse(courseId);
                        }

                        // 验证：所有课程状态都为 PUBLISHED
                        for (const courseId of courseIds) {
                            course = await quickCourseHelper.getCourseById(courseId);
                            expect(course!.status).toBe('PUBLISHED');
                        }

                        // 取消发布第一个课程
                        await quickCourseHelper.unpublishCourse(courseIds[0]);

                        // 验证：第一个课程状态为 DRAFT
                        course = await quickCourseHelper.getCourseById(courseIds[0]);
                        expect(course!.status).toBe('DRAFT');

                        // 验证：其他课程状态仍为 PUBLISHED
                        for (let i = 1; i < courseCount; i++) {
                            course = await quickCourseHelper.getCourseById(courseIds[i]);
                            expect(course!.status).toBe('PUBLISHED');
                        }

                        console.log(`✓ 多课程状态独立性验证通过 [count=${courseCount}]`);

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
     * Property 9: 课程发布状态往返一致性 - 状态持久化
     * 
     * 对于任何课程，修改发布状态后，状态应该被持久化到数据库，
     * 重新查询时应该返回最新的状态。
     */
    test('Property 9: 课程发布状态持久化验证', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.constantFrom('DRAFT', 'PUBLISHED'), // 随机选择初始状态
                async (initialStatus) => {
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
                            name: '持久化测试课程',
                            teacher_id: teacherId,
                            status: initialStatus
                        });

                        // 验证初始状态
                        let course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe(initialStatus);

                        // 切换状态
                        if (initialStatus === 'DRAFT') {
                            await quickCourseHelper.publishCourse(courseId);
                        } else {
                            await quickCourseHelper.unpublishCourse(courseId);
                        }

                        // 验证状态已切换
                        const expectedStatus = initialStatus === 'DRAFT' ? 'PUBLISHED' : 'DRAFT';
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe(expectedStatus);

                        // 再次查询验证持久化
                        course = await quickCourseHelper.getCourseById(courseId);
                        expect(course!.status).toBe(expectedStatus);

                        // 从数据库直接查询验证
                        const dbCourse = await db.query(
                            'SELECT * FROM course WHERE id = ?',
                            [courseId]
                        );
                        expect(dbCourse.rows[0].status).toBe(expectedStatus);

                        console.log(`✓ 课程状态持久化验证通过 [initial=${initialStatus}, final=${expectedStatus}]`);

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
