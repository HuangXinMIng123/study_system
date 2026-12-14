import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * 仪表板功能测试（基础UI存在性，使用真实数据）
 * 覆盖 tasks.md: 6.1, 6.3（只做入口/区域存在性，避免依赖具体数据）
 * 
 * 验证需求: 1.1, 1.2
 * 迁移说明: 已移除 page.route() 拦截，使用真实数据库数据
 */

test.describe('仪表板功能测试', () => {
    test.setTimeout(60000); // 仪表板加载较慢（BUG-003）
    let testDataManager: TestDataManager;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        const loginPage = new LoginPage(page);

        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 创建测试用户和课程数据
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'dashboard_func_test',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                real_name: 'Dashboard Functional Test User',
                role: 'TEACHER'
            }],
            courses: [{
                name: 'Dashboard-课程A',
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64,
                status: 'PUBLISHED'
            }]
        });

        testUser = testData.users[0];

        // 登录到系统（使用真实凭据）
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');
        await page.waitForURL('**/#/dashboard', { timeout: 30000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('6.1 should show statistics cards', async ({ page }) => {
        await expect(page.locator('text=课程总数')).toBeVisible({ timeout: 30000 });
        await expect(page.locator('text=学生总数')).toBeVisible();
        await expect(page.locator('text=待批改作业')).toBeVisible();
        await expect(page.locator('text=平均出勤率')).toBeVisible();
    });

    test('6.3 should show quick actions section', async ({ page }) => {
        await expect(page.locator('text=快捷操作')).toBeVisible({ timeout: 30000 });

        // Quick actions in DashboardPage.ts
        await expect(page.locator('button:has-text("创建课程")')).toBeVisible();
        await expect(page.locator('button:has-text("发布作业")')).toBeVisible();
        await expect(page.locator('button:has-text("学情分析")')).toBeVisible();
        await expect(page.locator('button:has-text("资源库")')).toBeVisible();
    });
});
