import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * 登录功能测试 - 使用真实数据
 * 覆盖 tasks.md: 5.1, 5.3
 * 验证需求：1.1, 1.2, 4.1, 4.2
 * 
 * 此测试已从模拟数据迁移到真实数据库数据：
 * - 移除了所有 page.route() 拦截
 * - 使用 TestDataManager 创建真实测试用户
 * - 针对真实后端 API 进行身份验证
 */

test.describe('登录功能测试 - 真实数据', () => {
    let testDataManager: TestDataManager;

    test.beforeEach(async () => {
        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 创建测试用户用于登录测试
        // 密码使用明文 'Test123456'，数据库中存储的是 bcrypt 哈希值
        await testDataManager.createTestData({
            users: [
                {
                    username: 'testadmin',
                    password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
                    real_name: '测试管理员',
                    role: 'TEACHER',
                    email: 'testadmin@example.com',
                    status: 'ACTIVE'
                }
            ]
        });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('5.1 should login successfully with valid credentials', async ({ page }) => {
        const loginPage = new LoginPage(page);

        // 导航到登录页面
        await loginPage.goto('/login');

        // 使用真实数据库中的测试用户凭据登录
        // 用户名会被 TestDataManager 添加前缀，需要获取实际的用户名
        const users = await testDataManager.getTestData('user', {});
        const testUser = users[0];
        const actualUsername = testUser.username;

        // 使用真实凭据登录（密码是 Test123456）
        await loginPage.login(actualUsername, 'Test123456');

        // 等待导航到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

        // 验证身份验证令牌已正确存储
        const token = await loginPage.getToken();
        expect(token).toBeTruthy();
        expect(token).not.toBeNull();

        // 验证用户信息已正确存储
        const userInfo = await loginPage.getUserInfo();
        expect(userInfo).toBeTruthy();
        expect(userInfo).not.toBeNull();
        expect(userInfo?.username).toBeTruthy();

        // 验证登录状态
        const isLoggedIn = await loginPage.isLoggedIn();
        expect(isLoggedIn).toBe(true);
    });

    test('5.3 should show error message on invalid credentials', async ({ page }) => {
        const loginPage = new LoginPage(page);

        // 导航到登录页面
        await loginPage.goto('/login');

        // 获取真实用户名但使用错误密码
        const users = await testDataManager.getTestData('user', {});
        const testUser = users[0];
        const actualUsername = testUser.username;

        // 使用错误密码尝试登录
        await loginPage.login(actualUsername, 'wrongpassword');

        // 验证显示错误消息
        await expect(page.locator('text=登录失败')).toBeVisible({ timeout: 15000 });

        // 验证仍然停留在登录页面
        expect(page.url()).toContain('#/login');

        // 验证未存储身份验证令牌
        const token = await loginPage.getToken();
        expect(token).toBeNull();

        // 验证未登录状态
        const isLoggedIn = await loginPage.isLoggedIn();
        expect(isLoggedIn).toBe(false);
    });
});
