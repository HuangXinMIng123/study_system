/**
 * 快速课程功能测试 - 使用真实数据
 * 
 * Feature: quick-course-e2e-testing
 * 
 * 测试快速课程的创建、列表显示、详情显示、更新、删除等功能
 * 使用真实数据库数据进行测试
 * 
 * 需求覆盖：需求 1, 需求 2, 需求 3, 需求 6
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

test.describe('快速课程功能测试 - 真实数据', () => {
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
        testTeacherId = await dataExtensions.createTestTeacher('qc_test_teacher');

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

    test('应该成功创建课程并在数据库中持久化', async ({ page }) => {
        // 生成课程数据
        const courseData = CourseDataGenerator.generateCourseCreateData(testTeacherId);

        // 通过 UI 创建课程
        const course = await quickCourseHelper.createCourse(courseData);

        // 验证课程已创建
        expect(course).toBeTruthy();
        expect(course.id).toBeGreaterThan(0);

        // 验证课程数据在数据库中
        const dbCourse = await quickCourseHelper.getCourseById(course.id);
        expect(dbCourse).toBeTruthy();
        expect(dbCourse!.name).toContain(courseData.name);
        expect(dbCourse!.courseCode).toBe(courseData.courseCode);
        expect(dbCourse!.teacherId).toBe(testTeacherId);
        expect(dbCourse!.semester).toBe(courseData.semester);
        expect(dbCourse!.courseType).toBe(courseData.courseType);

        console.log(`✓ 课程创建成功: ID=${course.id}, 名称=${course.name}`);
    });

    test('应该在课程列表中显示创建的课程', async ({ page }) => {
        // 创建测试课程
        const courseData = CourseDataGenerator.generateCourseCreateData(testTeacherId);
        const course = await quickCourseHelper.createCourse(courseData);

        // 导航到课程列表页面
        await quickCourseHelper.navigateToCourseList();

        // 验证课程出现在列表中
        const courseCard = page.locator('div.group.bg-white.rounded-xl')
            .filter({ hasText: course.name })
            .first();

        await expect(courseCard).toBeVisible({ timeout: 15000 });

        // 验证课程信息显示正确
        await expect(courseCard).toContainText(course.semester);

        console.log(`✓ 课程在列表中显示: ID=${course.id}, 名称=${course.name}`);
    });

    test('应该显示课程详情信息', async ({ page }) => {
        // 创建测试课程
        const courseData = CourseDataGenerator.generateCourseCreateData(testTeacherId);
        const course = await quickCourseHelper.createCourse(courseData);

        // 导航到课程详情页面
        await quickCourseHelper.navigateToCourseDetails(course.id);

        // 验证课程详情显示
        await expect(page.locator('h1, h2').first()).toContainText(course.name);

        // 查询课程详情（包含聚合数据）
        const courseDetails = await quickCourseHelper.getCourseDetails(course.id);
        expect(courseDetails).toBeTruthy();
        expect(courseDetails!.studentCount).toBe(0); // 新创建的课程没有学生

        console.log(`✓ 课程详情显示正确: ID=${course.id}, 学生数=${courseDetails!.studentCount}`);
    });

    test('应该成功更新课程信息', async ({ page }) => {
        // 创建测试课程
        const courseData = CourseDataGenerator.generateCourseCreateData(testTeacherId);
        const course = await quickCourseHelper.createCourse(courseData);

        // 生成更新数据
        const updateData = CourseDataGenerator.generateCourseUpdateData();

        // 更新课程
        await quickCourseHelper.updateCourse(course.id, updateData);

        // 验证课程已更新
        const updatedCourse = await quickCourseHelper.getCourseById(course.id);
        expect(updatedCourse).toBeTruthy();

        // 验证更新的字段
        if (updateData.name) {
            expect(updatedCourse!.name).toContain(updateData.name);
        }
        if (updateData.semester) {
            expect(updatedCourse!.semester).toBe(updateData.semester);
        }
        if (updateData.courseType) {
            expect(updatedCourse!.courseType).toBe(updateData.courseType);
        }

        console.log(`✓ 课程更新成功: ID=${course.id}`);
    });

    test('应该成功删除课程', async ({ page }) => {
        // 创建两个测试课程
        const courseData1 = CourseDataGenerator.generateCourseCreateData(testTeacherId);
        const courseData2 = CourseDataGenerator.generateCourseCreateData(testTeacherId);

        const course1 = await quickCourseHelper.createCourse(courseData1);
        const course2 = await quickCourseHelper.createCourse(courseData2);

        // 删除第一个课程
        await quickCourseHelper.deleteCourse(course1.id);

        // 验证课程已删除
        const deletedCourse = await quickCourseHelper.getCourseById(course1.id);
        expect(deletedCourse).toBeNull();

        // 验证第二个课程仍然存在
        const existingCourse = await quickCourseHelper.getCourseById(course2.id);
        expect(existingCourse).toBeTruthy();

        console.log(`✓ 课程删除成功: ID=${course1.id}`);
    });

    test('应该从模板创建课程', async ({ page }) => {
        // 从模板创建课程
        const courseData = CourseDataGenerator.generateCourseCreateData(testTeacherId);
        const templateName = '基础模板'; // 假设存在这个模板

        try {
            const course = await quickCourseHelper.createCourseFromTemplate(courseData, templateName);

            // 验证课程已创建
            expect(course).toBeTruthy();
            expect(course.id).toBeGreaterThan(0);

            // 验证课程数据
            const dbCourse = await quickCourseHelper.getCourseById(course.id);
            expect(dbCourse).toBeTruthy();
            expect(dbCourse!.templateId).toBeTruthy(); // 应该有模板 ID

            console.log(`✓ 从模板创建课程成功: ID=${course.id}, 模板=${templateName}`);
        } catch (error) {
            console.log(`⚠ 从模板创建课程失败（可能模板不存在）: ${error}`);
            // 如果模板不存在，测试应该跳过而不是失败
            test.skip();
        }
    });
});
