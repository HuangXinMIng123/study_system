import { test, expect } from '@playwright/test';
import * as fc from 'fast-check';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 仪表板统计聚合属性测试
 * 
 * **属性 7：聚合统计一致性**
 * 对于任何统计指标（计数、总和、平均值等），UI 显示的聚合值应该等于从数据库原始数据计算得出的值。
 * 
 * **验证：需求 5.2**
 * 
 * 测试策略：
 * - 生成随机数量的课程、学生、作业数据
 * - 验证 UI 显示的统计数据与数据库聚合计算一致
 * - 测试各种数据组合（0个、少量、大量）
 */
test.describe('仪表板统计聚合属性测试 @pbt', () => {
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;

    test.beforeAll(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterAll(async () => {
        if (testDataManager) {
            await testDataManager.close();
        }
    });

    test('属性 7: 课程统计聚合一致性', async ({ page, browser }) => {
        // 定义属性测试
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的课程 (0-10)
                fc.integer({ min: 0, max: 10 }),
                async (courseCount) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        // 为每次迭代创建独立的测试数据管理器
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: Array.from({ length: courseCount }, (_, i) => ({
                                name: `PBT课程${i + 1}`,
                                semester: '2024春季',
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            }))
                        });

                        const testUser = testData.users[0];

                        // 初始化 Playwright 包装器和验证器
                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 等待仪表板加载
                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取 UI 统计数据
                        const stats = await dashboardPage.getStatistics();

                        // 从数据库查询课程数量
                        const dbCourses = await localTestDataManager.getTestData('course', {});
                        const expectedCourseCount = dbCourses.length;

                        // 验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalCourses: stats.totalCourses },
                            'course',
                            'count'
                        );

                        // 断言
                        expect(validation.isConsistent).toBe(true);
                        expect(stats.totalCourses).toBe(expectedCourseCount);
                        expect(stats.totalCourses).toBe(courseCount);

                        console.log(`✓ 课程统计一致 [courseCount=${courseCount}]: UI=${stats.totalCourses}, DB=${expectedCourseCount}`);

                        return true;
                    } finally {
                        // 清理测试数据
                        if (localTestDataManager) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            {
                numRuns: 20,
                verbose: true,
                endOnFailure: true
            }
        );
    });

    test('属性 7: 学生统计聚合一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的学生 (0-15)
                fc.integer({ min: 0, max: 15 }),
                async (studentCount) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试数据
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: Array.from({ length: studentCount }, (_, i) => ({
                                student_id: `PBT${String(i + 1).padStart(4, '0')}`,
                                name: `PBT学生${i + 1}`,
                                email: `pbt_student${i + 1}@test.com`
                            }))
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 等待仪表板加载
                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取 UI 统计数据
                        const stats = await dashboardPage.getStatistics();

                        // 从数据库查询学生数量
                        const dbStudents = await localTestDataManager.getTestData('student', {});
                        const expectedStudentCount = dbStudents.length;

                        // 验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalStudents: stats.totalStudents },
                            'student',
                            'count'
                        );

                        // 断言
                        expect(validation.isConsistent).toBe(true);
                        expect(stats.totalStudents).toBe(expectedStudentCount);
                        expect(stats.totalStudents).toBe(studentCount);

                        console.log(`✓ 学生统计一致 [studentCount=${studentCount}]: UI=${stats.totalStudents}, DB=${expectedStudentCount}`);

                        return true;
                    } finally {
                        if (localTestDataManager) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            {
                numRuns: 20,
                verbose: true,
                endOnFailure: true
            }
        );
    });

    test('属性 7: 作业统计聚合一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的作业 (0-8)
                fc.integer({ min: 0, max: 8 }),
                async (homeworkCount) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试数据（需要先创建课程，因为作业依赖课程）
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: 'PBT测试课程',
                                semester: '2024春季',
                                course_type: '必修',
                                status: 'PUBLISHED'
                            }],
                            homework: Array.from({ length: homeworkCount }, (_, i) => ({
                                title: `PBT作业${i + 1}`,
                                description: `测试作业描述${i + 1}`,
                                status: 'PUBLISHED',
                                total_score: 100
                            }))
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 等待仪表板加载
                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取 UI 统计数据
                        const stats = await dashboardPage.getStatistics();

                        // 从数据库查询作业数量
                        const dbHomework = await localTestDataManager.getTestData('homework', {});
                        const expectedHomeworkCount = dbHomework.length;

                        // 验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalHomework: stats.totalHomework },
                            'homework',
                            'count'
                        );

                        // 断言
                        expect(validation.isConsistent).toBe(true);
                        expect(stats.totalHomework).toBe(expectedHomeworkCount);
                        expect(stats.totalHomework).toBe(homeworkCount);

                        console.log(`✓ 作业统计一致 [homeworkCount=${homeworkCount}]: UI=${stats.totalHomework}, DB=${expectedHomeworkCount}`);

                        return true;
                    } finally {
                        if (localTestDataManager) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            {
                numRuns: 20,
                verbose: true,
                endOnFailure: true
            }
        );
    });

    test('属性 7: 综合统计聚合一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的各类数据
                fc.record({
                    courseCount: fc.integer({ min: 0, max: 8 }),
                    studentCount: fc.integer({ min: 0, max: 12 }),
                    homeworkCount: fc.integer({ min: 0, max: 6 })
                }),
                async ({ courseCount, studentCount, homeworkCount }) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建综合测试数据
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: Array.from({ length: courseCount }, (_, i) => ({
                                name: `PBT课程${i + 1}`,
                                semester: '2024春季',
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                status: 'PUBLISHED'
                            })),
                            students: Array.from({ length: studentCount }, (_, i) => ({
                                student_id: `PBT${String(i + 1).padStart(4, '0')}`,
                                name: `PBT学生${i + 1}`
                            })),
                            homework: courseCount > 0 ? Array.from({ length: homeworkCount }, (_, i) => ({
                                title: `PBT作业${i + 1}`,
                                status: 'PUBLISHED',
                                total_score: 100
                            })) : []
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 等待仪表板加载
                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取 UI 统计数据
                        const stats = await dashboardPage.getStatistics();

                        // 验证所有统计数据
                        expect(stats.totalCourses).toBe(courseCount);
                        expect(stats.totalStudents).toBe(studentCount);
                        expect(stats.totalHomework).toBe(courseCount > 0 ? homeworkCount : 0);

                        // 使用验证器验证聚合一致性
                        const courseValidation = await localValidator.validateAggregation(
                            { totalCourses: stats.totalCourses },
                            'course',
                            'count'
                        );
                        expect(courseValidation.isConsistent).toBe(true);

                        const studentValidation = await localValidator.validateAggregation(
                            { totalStudents: stats.totalStudents },
                            'student',
                            'count'
                        );
                        expect(studentValidation.isConsistent).toBe(true);

                        const homeworkValidation = await localValidator.validateAggregation(
                            { totalHomework: stats.totalHomework },
                            'homework',
                            'count'
                        );
                        expect(homeworkValidation.isConsistent).toBe(true);

                        console.log(`✓ 综合统计一致 [courses=${courseCount}, students=${studentCount}, homework=${homeworkCount}]`);

                        return true;
                    } finally {
                        if (localTestDataManager) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            {
                numRuns: 20,
                verbose: true,
                endOnFailure: true
            }
        );
    });
});
