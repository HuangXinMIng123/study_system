import { test, expect } from '@playwright/test';
import * as fc from 'fast-check';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 仪表板数据刷新响应性属性测试
 * 
 * **属性 8：数据刷新响应性**
 * 对于任何数据修改操作，如果数据库中的数据发生变化，则 UI 应该在刷新或重新加载后显示更新后的数据。
 * 
 * **验证：需求 5.4**
 * 
 * 测试策略：
 * - 创建初始数据并加载仪表板
 * - 修改数据库中的数据（添加、更新、删除）
 * - 刷新页面
 * - 验证 UI 显示更新后的数据
 */
test.describe('仪表板数据刷新响应性属性测试 @pbt', () => {
    let testDataManager: TestDataManager;

    test.beforeAll(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterAll(async () => {
        if (testDataManager) {
            await testDataManager.close();
        }
    });

    test('属性 8: 添加新课程后刷新显示', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成初始课程数量和新增课程数量
                fc.record({
                    initialCount: fc.integer({ min: 1, max: 5 }),
                    additionalCount: fc.integer({ min: 1, max: 3 })
                }),
                async ({ initialCount, additionalCount }) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建初始测试数据
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: Array.from({ length: initialCount }, (_, i) => ({
                                name: `PBT初始课程${i + 1}`,
                                semester: '2024春季',
                                course_type: '必修',
                                status: 'PUBLISHED'
                            }))
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录并加载仪表板
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取初始统计数据
                        const initialStats = await dashboardPage.getStatistics();
                        expect(initialStats.totalCourses).toBe(initialCount);

                        // 在数据库中添加新课程
                        await localTestDataManager.createTestData({
                            courses: Array.from({ length: additionalCount }, (_, i) => ({
                                name: `PBT新增课程${i + 1}`,
                                semester: '2024春季',
                                course_type: '选修',
                                status: 'PUBLISHED',
                                teacher_id: testUser.id
                            }))
                        });

                        // 刷新页面
                        await page.reload();
                        await dashboardPage.waitForDataLoad();

                        // 获取刷新后的统计数据
                        const updatedStats = await dashboardPage.getStatistics();
                        const expectedTotal = initialCount + additionalCount;

                        // 验证数据已更新
                        expect(updatedStats.totalCourses).toBe(expectedTotal);

                        // 使用验证器验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalCourses: updatedStats.totalCourses },
                            'course',
                            'count'
                        );
                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 添加课程后刷新显示正确 [initial=${initialCount}, added=${additionalCount}, total=${expectedTotal}]`);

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

    test('属性 8: 添加新学生后刷新显示', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    initialCount: fc.integer({ min: 1, max: 6 }),
                    additionalCount: fc.integer({ min: 1, max: 4 })
                }),
                async ({ initialCount, additionalCount }) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建初始测试数据
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: Array.from({ length: initialCount }, (_, i) => ({
                                student_id: `PBTR${String(i + 1).padStart(4, '0')}`,
                                name: `PBT初始学生${i + 1}`
                            }))
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录并加载仪表板
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取初始统计数据
                        const initialStats = await dashboardPage.getStatistics();
                        expect(initialStats.totalStudents).toBe(initialCount);

                        // 在数据库中添加新学生
                        await localTestDataManager.createTestData({
                            students: Array.from({ length: additionalCount }, (_, i) => ({
                                student_id: `PBTN${String(i + 1).padStart(4, '0')}`,
                                name: `PBT新增学生${i + 1}`
                            }))
                        });

                        // 刷新页面
                        await page.reload();
                        await dashboardPage.waitForDataLoad();

                        // 获取刷新后的统计数据
                        const updatedStats = await dashboardPage.getStatistics();
                        const expectedTotal = initialCount + additionalCount;

                        // 验证数据已更新
                        expect(updatedStats.totalStudents).toBe(expectedTotal);

                        // 使用验证器验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalStudents: updatedStats.totalStudents },
                            'student',
                            'count'
                        );
                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 添加学生后刷新显示正确 [initial=${initialCount}, added=${additionalCount}, total=${expectedTotal}]`);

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

    test('属性 8: 删除数据后刷新显示', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    initialCount: fc.integer({ min: 3, max: 8 }),
                    deleteCount: fc.integer({ min: 1, max: 2 })
                }),
                async ({ initialCount, deleteCount }) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建初始测试数据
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
                            homework: Array.from({ length: initialCount }, (_, i) => ({
                                title: `PBT作业${i + 1}`,
                                status: 'PUBLISHED',
                                total_score: 100
                            }))
                        });

                        const testUser = testData.users[0];
                        const testHomework = testData.homework;

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录并加载仪表板
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取初始统计数据
                        const initialStats = await dashboardPage.getStatistics();
                        expect(initialStats.totalHomework).toBe(initialCount);

                        // 从数据库中删除部分作业
                        for (let i = 0; i < deleteCount; i++) {
                            await localTestDataManager.deleteTestData('homework', testHomework[i].id);
                        }

                        // 刷新页面
                        await page.reload();
                        await dashboardPage.waitForDataLoad();

                        // 获取刷新后的统计数据
                        const updatedStats = await dashboardPage.getStatistics();
                        const expectedTotal = initialCount - deleteCount;

                        // 验证数据已更新
                        expect(updatedStats.totalHomework).toBe(expectedTotal);

                        // 使用验证器验证聚合一致性
                        const validation = await localValidator.validateAggregation(
                            { totalHomework: updatedStats.totalHomework },
                            'homework',
                            'count'
                        );
                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 删除作业后刷新显示正确 [initial=${initialCount}, deleted=${deleteCount}, remaining=${expectedTotal}]`);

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

    test('属性 8: 综合数据修改后刷新显示', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    initialCourses: fc.integer({ min: 2, max: 5 }),
                    initialStudents: fc.integer({ min: 2, max: 6 }),
                    addCourses: fc.integer({ min: 1, max: 2 }),
                    addStudents: fc.integer({ min: 1, max: 3 })
                }),
                async ({ initialCourses, initialStudents, addCourses, addStudents }) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建初始测试数据
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: Array.from({ length: initialCourses }, (_, i) => ({
                                name: `PBT初始课程${i + 1}`,
                                semester: '2024春季',
                                course_type: '必修',
                                status: 'PUBLISHED'
                            })),
                            students: Array.from({ length: initialStudents }, (_, i) => ({
                                student_id: `PBTM${String(i + 1).padStart(4, '0')}`,
                                name: `PBT初始学生${i + 1}`
                            }))
                        });

                        const testUser = testData.users[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        localValidator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录并加载仪表板
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        const dashboardPage = new DashboardPage(page);
                        await dashboardPage.waitForDataLoad();

                        // 获取初始统计数据
                        const initialStats = await dashboardPage.getStatistics();
                        expect(initialStats.totalCourses).toBe(initialCourses);
                        expect(initialStats.totalStudents).toBe(initialStudents);

                        // 在数据库中添加新数据
                        await localTestDataManager.createTestData({
                            courses: Array.from({ length: addCourses }, (_, i) => ({
                                name: `PBT新增课程${i + 1}`,
                                semester: '2024春季',
                                course_type: '选修',
                                status: 'PUBLISHED',
                                teacher_id: testUser.id
                            })),
                            students: Array.from({ length: addStudents }, (_, i) => ({
                                student_id: `PBTA${String(i + 1).padStart(4, '0')}`,
                                name: `PBT新增学生${i + 1}`
                            }))
                        });

                        // 刷新页面
                        await page.reload();
                        await dashboardPage.waitForDataLoad();

                        // 获取刷新后的统计数据
                        const updatedStats = await dashboardPage.getStatistics();
                        const expectedCourses = initialCourses + addCourses;
                        const expectedStudents = initialStudents + addStudents;

                        // 验证所有数据已更新
                        expect(updatedStats.totalCourses).toBe(expectedCourses);
                        expect(updatedStats.totalStudents).toBe(expectedStudents);

                        // 使用验证器验证聚合一致性
                        const courseValidation = await localValidator.validateAggregation(
                            { totalCourses: updatedStats.totalCourses },
                            'course',
                            'count'
                        );
                        expect(courseValidation.isConsistent).toBe(true);

                        const studentValidation = await localValidator.validateAggregation(
                            { totalStudents: updatedStats.totalStudents },
                            'student',
                            'count'
                        );
                        expect(studentValidation.isConsistent).toBe(true);

                        console.log(`✓ 综合数据修改后刷新显示正确 [courses: ${initialCourses}+${addCourses}=${expectedCourses}, students: ${initialStudents}+${addStudents}=${expectedStudents}]`);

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
