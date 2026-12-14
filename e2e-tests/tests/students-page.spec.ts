import { test, expect } from '@playwright/test';
import { LoginPage, StudentsPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * StudentsPage 页面对象测试 - 使用真实数据
 * 
 * 已从模拟数据迁移到真实数据库数据
 */

test.describe('StudentsPage 页面对象 - 真实数据', () => {
    let testDataManager: TestDataManager;
    let loginPage: LoginPage;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 创建测试用户用于登录
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'student_page_test_teacher',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
                real_name: '学生页面测试教师',
                role: 'TEACHER',
                email: 'student_page_teacher@test.com',
                phone: '13800138002',
                status: 'ACTIVE'
            }]
        });

        testUser = testData.users[0];

        loginPage = new LoginPage(page);

        // 登录到系统
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('should navigate to students page', async ({ page }) => {
        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        expect(page.url()).toContain('#/students');
    });

    test('should list students rows (may be empty)', async ({ page }) => {
        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        const rows = await studentsPage.getVisibleStudents();
        expect(Array.isArray(rows)).toBe(true);
    });
});
