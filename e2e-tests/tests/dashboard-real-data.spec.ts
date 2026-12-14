import { test, expect } from '@playwright/test';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 仪表板真实数据测试
 * 
 * 使用真实数据库数据验证仪表板功能:
 * - 统计数据显示与数据库一致
 * - 活动数据显示与数据库一致
 * - 数据刷新功能
 * 
 * 验证需求: 1.1, 1.2, 5.1, 5.2, 5.3
 * 属性: 5 (UI-数据库数据一致性), 7 (聚合统计一致性)
 */
test.describe('仪表板真实数据测试', () => {
    test.setTimeout(60000); // 仪表板加载较慢，单测 60s（BUG-003）
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;
    let playwrightWrapper: PlaywrightMCPWrapper;
    let dashboardPage: DashboardPage;
    let loginPage: LoginPage;
    let testUser: any;
    let testCourses: any[];
    let testStudents: any[];
    let testHomework: any[];

    test.beforeEach(async ({ page }) => {
        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 初始化 Playwright MCP 包装器
        playwrightWrapper = new PlaywrightMCPWrapper(page);

        // 初始化数据一致性验证器
        validator = new DataConsistencyValidator(testDataManager, playwrightWrapper);

        // 创建测试数据
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'dashboard_teacher',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
                real_name: '仪表板测试教师',
                role: 'TEACHER',
                email: 'dashboard_teacher@test.com'
            }],
            courses: [
                {
                    name: '仪表板课程A',
                    semester: '2024春季',
                    course_type: '必修',
                    credit: 4,
                    total_hours: 64,
                    status: 'PUBLISHED'
                },
                {
                    name: '仪表板课程B',
                    semester: '2024春季',
                    course_type: '选修',
                    credit: 2,
                    total_hours: 32,
                    status: 'PUBLISHED'
                }
            ],
            students: [
                {
                    student_id: 'DASH001',
                    name: '仪表板学生1',
                    email: 'dash_student1@test.com'
                },
                {
                    student_id: 'DASH002',
                    name: '仪表板学生2',
                    email: 'dash_student2@test.com'
                }
            ],
            homework: [
                {
                    title: '仪表板作业1',
                    description: '测试作业描述',
                    status: 'PUBLISHED',
                    total_score: 100
                }
            ]
        });

        testUser = testData.users[0];
        testCourses = testData.courses;
        testStudents = testData.students;
        testHomework = testData.homework;

        // 初始化页面对象
        dashboardPage = new DashboardPage(page);
        loginPage = new LoginPage(page);

        // 登录到系统（使用真实凭据）
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板（延长超时，缓解 BUG-003 仪表板超时）
        await page.waitForURL('**/#/dashboard', { timeout: 30000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    test('9.1.1 应该显示与数据库一致的课程统计', async ({ page }) => {
        // 等待数据加载（使用 30s 超时）
        await dashboardPage.waitForDataLoad(30000);

        // 获取 UI 统计数据
        const stats = await dashboardPage.getStatistics();

        // 从数据库查询课程数量
        const dbCourses = await testDataManager.getTestData('course', {});
        const expectedCourseCount = dbCourses.length;

        // 验证课程统计一致性
        expect(stats.totalCourses).toBe(expectedCourseCount);

        console.log(`✓ 课程统计一致: UI=${stats.totalCourses}, DB=${expectedCourseCount}`);
    });

    test('9.1.2 应该显示与数据库一致的学生统计', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取 UI 统计数据
        const stats = await dashboardPage.getStatistics();

        // 从数据库查询学生数量
        const dbStudents = await testDataManager.getTestData('student', {});
        const expectedStudentCount = dbStudents.length;

        // 验证学生统计一致性
        expect(stats.totalStudents).toBe(expectedStudentCount);

        console.log(`✓ 学生统计一致: UI=${stats.totalStudents}, DB=${expectedStudentCount}`);
    });

    test('9.1.3 应该显示与数据库一致的作业统计', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取 UI 统计数据
        const stats = await dashboardPage.getStatistics();

        // 从数据库查询待批改作业数量
        const dbHomework = await testDataManager.getTestData('homework', {
            status: 'PUBLISHED'
        });
        const expectedHomeworkCount = dbHomework.length;

        // 验证作业统计一致性
        expect(stats.totalHomework).toBe(expectedHomeworkCount);

        console.log(`✓ 作业统计一致: UI=${stats.totalHomework}, DB=${expectedHomeworkCount}`);
    });

    test('9.1.4 应该使用 DataConsistencyValidator 验证统计聚合', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 获取 UI 统计数据
        const stats = await dashboardPage.getStatistics();

        // 使用 DataConsistencyValidator 验证课程数量聚合
        const courseValidation = await validator.validateAggregation(
            { totalCourses: stats.totalCourses },
            'course',
            'count'
        );

        expect(courseValidation.isConsistent).toBe(true);
        console.log(validator.generateAggregationValidationReport(courseValidation));

        // 使用 DataConsistencyValidator 验证学生数量聚合
        const studentValidation = await validator.validateAggregation(
            { totalStudents: stats.totalStudents },
            'student',
            'count'
        );

        expect(studentValidation.isConsistent).toBe(true);
        console.log(validator.generateAggregationValidationReport(studentValidation));

        // 使用 DataConsistencyValidator 验证作业数量聚合
        const homeworkValidation = await validator.validateAggregation(
            { totalHomework: stats.totalHomework },
            'homework',
            'count'
        );

        expect(homeworkValidation.isConsistent).toBe(true);
        console.log(validator.generateAggregationValidationReport(homeworkValidation));
    });

    test('9.1.5 应该显示统计卡片和快速操作', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 验证统计卡片可见
        await expect(page.locator('text=课程总数')).toBeVisible({ timeout: 30000 });
        await expect(page.locator('text=学生总数')).toBeVisible();
        await expect(page.locator('text=待批改作业')).toBeVisible();
        await expect(page.locator('text=平均出勤率')).toBeVisible();

        // 验证快速操作区域可见
        await expect(page.locator('text=快捷操作')).toBeVisible({ timeout: 30000 });
        await expect(page.locator('button:has-text("创建课程")')).toBeVisible();
        await expect(page.locator('button:has-text("发布作业")')).toBeVisible();
        await expect(page.locator('button:has-text("学情分析")')).toBeVisible();
        await expect(page.locator('button:has-text("资源库")')).toBeVisible();
    });

    test('9.1.6 应该验证数据已正确加载', async ({ page }) => {
        // 等待数据加载
        await dashboardPage.waitForDataLoad();

        // 验证数据加载状态
        const isLoaded = await dashboardPage.verifyDataLoaded();
        expect(isLoaded).toBe(true);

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
});
