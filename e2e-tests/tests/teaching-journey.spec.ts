import { test, expect } from '@playwright/test';
import { LoginPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';

/**
 * 教师教学端 E2E 全链路拟人化测试
 * 对应 `implementation_plan.md` 中的剧本 A: 完整教学闭环
 * 涵盖：登录、工作台、课堂控制台、学情分析、作业管理、消息中心、系统设置
 */
test.describe('教师完整教学闭环验证 (Teacher Full User Journey)', () => {
    test.setTimeout(120000); // 完整流测试需要较长时间
    let testDataManager: TestDataManager;
    let testUser: any;

    test.beforeEach(async ({ page }) => {
        // 设置屏幕大小（桌面端体验）
        await page.setViewportSize({ width: 1440, height: 900 });

        // 初始化模拟数据
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        const testData = await testDataManager.createTestData({
            users: [{
                username: 'teacher_journey',
                password: '$2a$10$tmFy.xAg6ylPl3u4vq3CP.zIK8nJzkRkp9sjdMv1.xYDVvBiOlPwW', // admin123
                real_name: '长链路测试教师',
                role: 'TEACHER'
            }],
            courses: [{
                name: 'E2E全链路模拟课程',
                semester: '2026秋季',
                course_type: '必修',
                credit: 4,
                total_hours: 64,
                status: 'PUBLISHED'
            }]
        });
        testUser = testData.users[0];
    });

    test.afterEach(async () => {
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('模拟完整教师工作日流转', async ({ page }) => {
        // 1. 登录系统 (Auth)
        await test.step('1. Login', async () => {
            const loginPage = new LoginPage(page);
            await loginPage.goto('/login');
            await loginPage.login(testUser.username, 'admin123');
            // 注意前端使用的是 Hash Router
            await page.waitForURL('**/#/dashboard', { timeout: 30000 });
        });

        // 2. 工作台体验 (Dashboard)
        await test.step('2. 验证工作台', async () => {
            await expect(page.locator('h2', { hasText: '上午好' }).or(page.locator('h2', { hasText: '下午好' })).or(page.locator('h2', { hasText: '晚上好' })).or(page.locator('h2', { hasText: '长老师' }))).toBeVisible({ timeout: 15000 });
            await expect(page.locator('text=快捷操作')).toBeVisible();
            await expect(page.locator('text=今日课程')).toBeVisible();
        });

        // 3. 导航至 课堂控制台 (Classroom)
        await test.step('3. 进入课堂控制台', async () => {
            await page.click('text=课堂控制台');
            await page.waitForURL('**/#/classroom', { timeout: 10000 });
            await expect(page.locator('text=签到').first()).toBeVisible();
            await expect(page.locator('text=答题').first()).toBeVisible();
            await expect(page.locator('text=讨论').first()).toBeVisible();
        });

        // 4. 导航至 学情分析 (Analytics)
        await test.step('4. 查看学情分析', async () => {
            // 从全屏课堂控制台返回工作台，然后再导航
            await page.click('text=返回工作台');
            await page.waitForURL('**/#/dashboard', { timeout: 10000 });
            await page.click('text=综合数据');
            await page.click('text=学情分析');
            await page.waitForURL('**/#/analytics', { timeout: 10000 });
            await expect(page.locator('text=班级学情分析报告').first()).toBeVisible();
            await expect(page.locator('text=知识点掌握雷达图')).toBeVisible(); // 雷达图区域
            await expect(page.locator('text=成绩分布直方图')).toBeVisible(); // 直方图区域
        });

        // 5. 导航至 作业管理 (Homework)
        await test.step('5. 派发作业测试', async () => {
             await page.click('text=作业与出题');
             await page.click('text=作业管理');
             await page.waitForURL('**/#/homework', { timeout: 10000 });
             await expect(page.locator('text=布置作业').first()).toBeVisible();

             // 展开布置作业弹窗
             await page.click('button:has-text("布置作业")');
             const hwModal = page.locator('.fixed', { hasText: '发布新作业' }).first(); // 或其他特征
             await expect(page.locator('h3', { hasText: '发布新作业' })).toBeVisible({ timeout: 5000 });
             
             // 关闭弹窗
             await page.locator('button:has-text("取消")').first().click();
        });

        // 6. 导航至 消息中心 (Messages)
        await test.step('6. 检查消息通知', async () => {
            await page.click('text=消息中心');
            await page.waitForURL('**/#/messages', { timeout: 10000 });
            await expect(page.locator('text=消息中心').first()).toBeVisible();
            
            // 验证分类 Tab
            await expect(page.locator('button:has-text("系统通知")')).toBeVisible();
            await expect(page.locator('button:has-text("学生消息")')).toBeVisible();
            await expect(page.locator('button:has-text("全部已读")')).toBeVisible();
        });

        // 7. 导航至 系统设置 (Settings)
        await test.step('7. 进入系统设置', async () => {
            await page.click('text=系统设置');
            // 注意此路由可能叫 /settings，如果报错我们需要调整路由
            await page.waitForURL('**/#/settings', { timeout: 10000 });
            await expect(page.locator('text=系统设置').first().or(page.locator('text=界面设置').first())).toBeVisible();
            
            // 验证主题设置与修改开关
            await expect(page.locator('text=界面设置')).toBeVisible();
            await expect(page.locator('text=默认考勤时长')).toBeVisible();
            
            // 点击主题开关（跟随系统 改为 浅色）
            const themeLightRadio = page.locator('text=浅色').first();
            if (await themeLightRadio.isVisible()) {
                await themeLightRadio.click();
            }
        });

        // 8. 流程结束返回工作台
        await test.step('8. 验证完成返回工作台', async () => {
             await page.click('text=工作台');
             await page.waitForURL('**/#/dashboard', { timeout: 10000 });
        });
    });
});
