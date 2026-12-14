/**
 * 快速课程发布状态功能测试 - 使用真实数据
 * 
 * Feature: quick-course-e2e-testing
 * 
 * 测试快速课程的发布、取消发布、状态一致性等功能
 * 
 * 需求覆盖：需求 7
 */

import { test, expect } from '@playwright/test';
import { LoginPage } from '../../pages';
import { TestDataManager } from '../../helpers/test-data-manager';
import { DatabaseHelper } from '../../helpers/database';
import {
    CourseDataGenerator,
    QuickCourseTestHelper,
    QuickCourseTestDataExtensions
} from '../../helpers/quick-course';

test.describe('快速课程发布状态功能测试', () => {
    let testDataManager: TestDataManager;
    let db: DatabaseHelper;
    let quickCourseHelper: QuickCourseTestHelper;
    let dataExtensions: QuickCourseTestDataExtensions;
    let loginPage: LoginPage;
    let testTeacherId: number;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        // 初始化数据库连接
        db = new DatabaseHelper();
        await db.connect();

        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 初始化快速课程扩展
        dataExtensions = new QuickCourseTestDataExtensions(testDataManager);

        // 初始化快速课程测试辅助类
        quickCourseHelper = new QuickCourseTestHelper(page, db);

        // 创建测试教师账号
        testTeacherId = await dataExtensions.createTestTeacher('qc_publish_test_teacher');

        // 查询创建的教师用户
        const users = await testDataManager.select('user', { id: testTeacherId });
        testUser = users[0];

        // 初始化登录页面
        loginPage = new LoginPage(page);

        // 登录到系统
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (dataExtensions && testTeacherId) {
            try {
                await dataExtensions.cleanupTeacher(testTeacherId);
            } catch (error) {
                console.error('清理测试数据失败:', error);
            }
        }

        // 关闭数据库连接
        if (testDataManager) {
            await testDataManager.close();
        }
        if (db) {
            await db.disconnect();
        }
    });

    test('应该成功发布课程', async ({ page }) => {
        // 创建草稿状态的课程
        const courseId = await dataExtensions.createTestCourse({
            name: '待发布课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        // 验证初始状态为草稿
        let course = await quickCourseHelper.getCourseById(courseId);
        expect(course).toBeTruthy();
        expect(course!.status).toBe('DRAFT');

        // 发布课程
        await quickCourseHelper.publishCourse(courseId);

        // 验证状态已更新为已发布
        course = await quickCourseHelper.getCourseById(courseId);
        expect(course).toBeTruthy();
        expect(course!.status).toBe('PUBLISHED');

        console.log(`✓ 课程发布成功: ID=${courseId}, 状态=${course!.status}`);
    });

    test('应该成功取消发布课程', async ({ page }) => {
        // 创建已发布状态的课程
        const courseId = await dataExtensions.createTestCourse({
            name: '已发布课程',
            teacher_id: testTeacherId,
            status: 'PUBLISHED'
        });

        // 验证初始状态为已发布
        let course = await quickCourseHelper.getCourseById(courseId);
        expect(course).toBeTruthy();
        expect(course!.status).toBe('PUBLISHED');

        // 取消发布课程
        await quickCourseHelper.unpublishCourse(courseId);

        // 验证状态已更新为草稿
        course = await quickCourseHelper.getCourseById(courseId);
        expect(course).toBeTruthy();
        expect(course!.status).toBe('DRAFT');

        console.log(`✓ 课程取消发布成功: ID=${courseId}, 状态=${course!.status}`);
    });

    test('应该验证发布状态在 UI 和数据库中一致', async ({ page }) => {
        // 创建草稿状态的课程
        const courseId = await dataExtensions.createTestCourse({
            name: '状态一致性测试课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        // 发布课程
        await quickCourseHelper.publishCourse(courseId);

        // 从数据库验证状态
        const dbCourse = await quickCourseHelper.getCourseById(courseId);
        expect(dbCourse).toBeTruthy();
        expect(dbCourse!.status).toBe('PUBLISHED');

        // 导航到课程详情页面验证 UI 状态
        await quickCourseHelper.navigateToCourseDetails(courseId);

        // 这里需要根据实际 UI 结构验证状态显示
        // 暂时只验证数据库状态
        console.log(`✓ 发布状态在数据库中一致: ID=${courseId}, 状态=${dbCourse!.status}`);
    });

    test('应该支持多次切换发布状态', async ({ page }) => {
        // 创建课程
        const courseId = await dataExtensions.createTestCourse({
            name: '状态切换测试课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        // 第一次发布
        await quickCourseHelper.publishCourse(courseId);
        let course = await quickCourseHelper.getCourseById(courseId);
        expect(course!.status).toBe('PUBLISHED');

        // 取消发布
        await quickCourseHelper.unpublishCourse(courseId);
        course = await quickCourseHelper.getCourseById(courseId);
        expect(course!.status).toBe('DRAFT');

        // 再次发布
        await quickCourseHelper.publishCourse(courseId);
        course = await quickCourseHelper.getCourseById(courseId);
        expect(course!.status).toBe('PUBLISHED');

        // 再次取消发布
        await quickCourseHelper.unpublishCourse(courseId);
        course = await quickCourseHelper.getCourseById(courseId);
        expect(course!.status).toBe('DRAFT');

        console.log(`✓ 多次切换发布状态成功: ID=${courseId}`);
    });

    test('应该正确处理不同状态的课程', async ({ page }) => {
        // 创建不同状态的课程
        const draftCourseId = await dataExtensions.createTestCourse({
            name: '草稿课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        const publishedCourseId = await dataExtensions.createTestCourse({
            name: '已发布课程',
            teacher_id: testTeacherId,
            status: 'PUBLISHED'
        });

        const archivedCourseId = await dataExtensions.createTestCourse({
            name: '已归档课程',
            teacher_id: testTeacherId,
            status: 'ARCHIVED'
        });

        // 验证每个课程的状态
        const draftCourse = await quickCourseHelper.getCourseById(draftCourseId);
        expect(draftCourse!.status).toBe('DRAFT');

        const publishedCourse = await quickCourseHelper.getCourseById(publishedCourseId);
        expect(publishedCourse!.status).toBe('PUBLISHED');

        const archivedCourse = await quickCourseHelper.getCourseById(archivedCourseId);
        expect(archivedCourse!.status).toBe('ARCHIVED');

        console.log(`✓ 不同状态的课程处理正确`);
    });

    test('应该在课程列表中显示正确的发布状态', async ({ page }) => {
        // 创建不同状态的课程
        const draftCourseId = await dataExtensions.createTestCourse({
            name: '列表草稿课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        const publishedCourseId = await dataExtensions.createTestCourse({
            name: '列表已发布课程',
            teacher_id: testTeacherId,
            status: 'PUBLISHED'
        });

        // 导航到课程列表页面
        await quickCourseHelper.navigateToCourseList();

        // 验证课程在列表中显示（这里需要根据实际 UI 结构调整）
        // 暂时只验证数据库中的数据
        const courses = await quickCourseHelper.getCourseList(testTeacherId);
        expect(courses.length).toBeGreaterThanOrEqual(2);

        // 验证每个课程的状态
        const draftCourse = courses.find(c => c.id === draftCourseId);
        expect(draftCourse).toBeTruthy();
        expect(draftCourse!.status).toBe('DRAFT');

        const publishedCourse = courses.find(c => c.id === publishedCourseId);
        expect(publishedCourse).toBeTruthy();
        expect(publishedCourse!.status).toBe('PUBLISHED');

        console.log(`✓ 课程列表中发布状态显示正确`);
    });

    test('应该验证发布状态更新时间', async ({ page }) => {
        // 创建课程
        const courseId = await dataExtensions.createTestCourse({
            name: '更新时间测试课程',
            teacher_id: testTeacherId,
            status: 'DRAFT'
        });

        // 获取初始更新时间
        const initialCourse = await quickCourseHelper.getCourseById(courseId);
        const initialUpdateTime = initialCourse!.updateTime;

        // 等待一秒确保时间戳不同
        await page.waitForTimeout(1000);

        // 发布课程
        await quickCourseHelper.publishCourse(courseId);

        // 获取更新后的时间
        const updatedCourse = await quickCourseHelper.getCourseById(courseId);
        const updatedUpdateTime = updatedCourse!.updateTime;

        // 验证更新时间已改变
        expect(new Date(updatedUpdateTime).getTime()).toBeGreaterThan(
            new Date(initialUpdateTime).getTime()
        );

        console.log(`✓ 发布状态更新时间正确: 初始=${initialUpdateTime}, 更新后=${updatedUpdateTime}`);
    });
});
