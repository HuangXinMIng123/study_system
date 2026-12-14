import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * DashboardPage 页面对象测试（使用真实数据）
 * 
 * 验证 DashboardPage 页面对象的基本功能:
 * - 统计数据获取
 * - 快速操作点击
 * - 数据加载验证
 * 
 * 验证需求: 2.1, 2.2, 2.3, 1.1, 1.2
 * 迁移说明: 已移除 page.route() 拦截，使用真实数据库数据
 */
test.describe('DashboardPage 页面对象', () => {
    let dashboardPage: DashboardPage;
    let loginPage: LoginPage;
    let testDataManager: TestDataManager;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        dashboardPage = new DashboardPage(page);
        loginPage = new LoginPage(page);

        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 创建测试用户和课程数据
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'dashboard_page_test',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                real_name: 'Dashboard Page Test User',
                role: 'TEACHER'
            }],
            courses: [
                {
                    name: 'Dashboard-课程A',
                    semester: '2024春季',
                    course_type: '必修',
                    credit: 4,
                    total_hours: 64,
                    status: 'PUBLISHED'
                },
                {
                    name: 'Dashboard-课程B',
                    semester: '2024春季',
                    course_type: '选修',
                    credit: 2,
                    total_hours: 32,
                    status: 'PUBLISHED'
                }
            ]
        });

        testUser = testData.users[0];

        // 登录到系统（使用真实凭据）
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 10000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('应该能够获取统计数据', async () => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取统计数据
        const stats = await dashboardPage.getStatistics();

        // 验证统计数据结构
        expect(stats).toHaveProperty('totalCourses');
        expect(stats).toHaveProperty('totalStudents');
        expect(stats).toHaveProperty('totalHomework');
        expect(stats).toHaveProperty('attendanceRate');

        // 验证数据类型
        expect(typeof stats.totalCourses).toBe('number');
        expect(typeof stats.totalStudents).toBe('number');
        expect(typeof stats.totalHomework).toBe('number');
        expect(typeof stats.attendanceRate).toBe('string');

        // 验证数据为非负数
        expect(stats.totalCourses).toBeGreaterThanOrEqual(0);
        expect(stats.totalStudents).toBeGreaterThanOrEqual(0);
        expect(stats.totalHomework).toBeGreaterThanOrEqual(0);
    });

    test('应该能够验证数据已加载', async () => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 验证数据加载状态
        const isLoaded = await dashboardPage.verifyDataLoaded();
        expect(isLoaded).toBe(true);
    });

    test('应该能够获取可用的快速操作列表', async () => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取快速操作列表
        const actions = await dashboardPage.getAvailableQuickActions();

        // 验证返回的是数组
        expect(Array.isArray(actions)).toBe(true);

        // 如果有快速操作，验证它们是字符串
        if (actions.length > 0) {
            actions.forEach(action => {
                expect(typeof action).toBe('string');
            });
        }
    });

    test.skip('应该能够点击快速操作按钮', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取可用的快速操作
        const actions = await dashboardPage.getAvailableQuickActions();

        // 如果有可用的快速操作，测试第一个
        if (actions.length > 0) {
            const firstAction = actions[0];
            const currentUrl = page.url();

            // 点击快速操作
            await dashboardPage.clickQuickAction(firstAction);

            // 验证URL已改变（导航发生）
            const newUrl = page.url();
            expect(newUrl).not.toBe(currentUrl);
        } else {
            test.skip();
        }
    });
});
