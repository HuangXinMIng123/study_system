/**
 * 课程 CRUD 操作往返一致性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 4: CRUD 操作往返一致性
 * 
 * **Validates: Requirements 6.1, 6.2, 6.3**
 * 
 * 验证对于任何课程数据，通过 UI 执行 CRUD 操作后，
 * 数据库中的数据应该准确反映该操作的结果。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';
import { LoginPage } from '../pages/LoginPage';

test.describe('课程 CRUD 操作往返一致性 - Property-Based Tests', () => {
    let testDataManager: TestDataManager;

    test.beforeEach(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
    });

    test.afterEach(async () => {
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });

    /**
     * Property 4: CRUD 操作往返一致性 - 创建课程后能正确读取（Create → Read）
     * 
     * 对于任何有效的课程数据，通过 API 创建课程后：
     * 1. 课程应该被持久化到数据库
     * 2. 数据库中的课程数据应该与创建时的数据一致
     * 3. 课程应该出现在课程列表中
     * 4. UI 显示的课程数据应该与数据库一致
     */
    test('Property 4: 创建课程后能正确读取（Create → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    name: fc.string({ minLength: 2, maxLength: 50 })
                        .filter(s => s.trim().length >= 2),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季', '2025秋季'),
                    courseType: fc.constantFrom('必修', '选修', '实验'),
                    credit: fc.integer({ min: 1, max: 8 }),
                    totalHours: fc.integer({ min: 16, max: 128 })
                }),
                async (courseData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        // 为每次迭代创建独立的测试数据管理器
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户（使用短用户名避免数据库字段长度限制）
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }]
                        });

                        const testUser = testData.users[0];

                        // 初始化 Playwright 包装器和验证器
                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 通过 API 创建课程（模拟 UI 操作）
                        const createRes = await page.evaluate(async (data) => {
                            const res = await fetch('http://localhost:8081/api/courses', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify(data)
                            });
                            const json = await res.json();
                            return { ok: res.ok, status: res.status, data: json.data };
                        }, courseData);

                        // 验证：创建成功
                        expect(createRes.ok).toBe(true);
                        const createdCourseId = createRes.data.id;

                        // 验证：课程已持久化到数据库
                        const dbCourse = await localTestDataManager.selectById('course', createdCourseId);
                        expect(dbCourse).toBeTruthy();
                        expect(dbCourse).not.toBeNull();

                        // 验证：数据库中的课程数据与创建时一致
                        expect(dbCourse.name).toContain(courseData.name);
                        expect(dbCourse.semester).toBe(courseData.semester);
                        expect(dbCourse.course_type).toBe(courseData.courseType);
                        expect(dbCourse.credit).toBe(courseData.credit);
                        expect(dbCourse.total_hours).toBe(courseData.totalHours);

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000); // 等待数据加载

                        // 验证：课程出现在列表中
                        const courseCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: courseData.name })
                            .first();
                        await expect(courseCard).toBeVisible({ timeout: 10000 });

                        // 验证：UI 显示的数据与数据库一致
                        await expect(courseCard).toContainText(courseData.semester);

                        console.log(`✓ Create → Read 一致 [name=${courseData.name}, semester=${courseData.semester}]: ID=${createdCourseId}`);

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
                numRuns: 30, // 运行 30 次迭代
                verbose: true,
                endOnFailure: true
            }
        );
    });

    /**
     * Property 4: CRUD 操作往返一致性 - 更新课程后能正确读取（Update → Read）
     * 
     * 对于任何已存在的课程，通过 API 更新课程后：
     * 1. 数据库中的课程数据应该被更新
     * 2. 更新后的数据应该与请求的更新数据一致
     * 3. UI 显示的课程数据应该反映更新
     */
    test('Property 4: 更新课程后能正确读取（Update → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    originalName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    updatedName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    originalSemester: fc.constantFrom('2024春季', '2024秋季'),
                    updatedSemester: fc.constantFrom('2025春季', '2025秋季'),
                    originalCredit: fc.integer({ min: 1, max: 4 }),
                    updatedCredit: fc.integer({ min: 5, max: 8 })
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户（使用短用户名）
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }]
                        });

                        const testUser = userData.users[0];

                        // 创建初始课程
                        const courseData = await localTestDataManager.createTestData({
                            courses: [{
                                name: testData.originalName,
                                semester: testData.originalSemester,
                                course_type: '必修',
                                credit: testData.originalCredit,
                                total_hours: 48,
                                teacher_id: testUser.id
                            }]
                        });

                        const originalCourse = courseData.courses[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 通过 API 更新课程
                        const updateRes = await page.evaluate(async (args) => {
                            const res = await fetch(`http://localhost:8081/api/courses/${args.courseId}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    name: args.updatedName,
                                    semester: args.updatedSemester,
                                    credit: args.updatedCredit
                                })
                            });
                            return { ok: res.ok, status: res.status };
                        }, {
                            courseId: originalCourse.id,
                            updatedName: testData.updatedName,
                            updatedSemester: testData.updatedSemester,
                            updatedCredit: testData.updatedCredit
                        });

                        // 验证：更新成功
                        expect(updateRes.ok).toBe(true);

                        // 验证：数据库中的课程已更新
                        const dbCourse = await localTestDataManager.selectById('course', originalCourse.id!);
                        expect(dbCourse).toBeTruthy();
                        expect(dbCourse.name).toContain(testData.updatedName);
                        expect(dbCourse.semester).toBe(testData.updatedSemester);
                        expect(dbCourse.credit).toBe(testData.updatedCredit);

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000); // 等待数据刷新

                        // 验证：UI 显示更新后的课程名称
                        const updatedCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: testData.updatedName })
                            .first();
                        await expect(updatedCard).toBeVisible({ timeout: 10000 });

                        // 验证：旧名称不再显示
                        const oldCard = page.locator('h3', { hasText: testData.originalName });
                        await expect(oldCard).toHaveCount(0);

                        console.log(`✓ Update → Read 一致 [${testData.originalName} → ${testData.updatedName}]: ID=${originalCourse.id}`);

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
                numRuns: 30,
                verbose: true,
                endOnFailure: true
            }
        );
    });

    /**
     * Property 4: CRUD 操作往返一致性 - 创建、更新、读取的完整往返（Create → Update → Read）
     * 
     * 对于任何课程数据，执行完整的 CRUD 操作序列：
     * 1. 创建课程
     * 2. 更新课程
     * 3. 读取课程
     * 4. 每一步的数据都应该在数据库中正确持久化
     * 5. 最终的数据应该反映所有操作的结果
     */
    test('Property 4: 创建、更新、读取的完整往返（Create → Update → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    initialName: fc.string({ minLength: 2, maxLength: 25 })
                        .filter(s => s.trim().length >= 2),
                    updatedName: fc.string({ minLength: 2, maxLength: 25 })
                        .filter(s => s.trim().length >= 2),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                    courseType: fc.constantFrom('必修', '选修', '实验'),
                    initialCredit: fc.integer({ min: 1, max: 4 }),
                    updatedCredit: fc.integer({ min: 5, max: 8 }),
                    initialHours: fc.integer({ min: 16, max: 64 }),
                    updatedHours: fc.integer({ min: 65, max: 128 })
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户（使用短用户名）
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }]
                        });

                        const testUser = userData.users[0];

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 步骤 1: 创建课程
                        const createRes = await page.evaluate(async (data) => {
                            const res = await fetch('http://localhost:8081/api/courses', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    name: data.initialName,
                                    semester: data.semester,
                                    courseType: data.courseType,
                                    credit: data.initialCredit,
                                    totalHours: data.initialHours
                                })
                            });
                            const json = await res.json();
                            return { ok: res.ok, data: json.data };
                        }, testData);

                        expect(createRes.ok).toBe(true);
                        const courseId = createRes.data.id;

                        // 验证：创建后数据库状态
                        let dbCourse = await localTestDataManager.selectById('course', courseId);
                        expect(dbCourse).toBeTruthy();
                        expect(dbCourse.name).toContain(testData.initialName);
                        expect(dbCourse.credit).toBe(testData.initialCredit);
                        expect(dbCourse.total_hours).toBe(testData.initialHours);

                        // 步骤 2: 更新课程
                        const updateRes = await page.evaluate(async (args) => {
                            const res = await fetch(`http://localhost:8081/api/courses/${args.courseId}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    name: args.updatedName,
                                    credit: args.updatedCredit,
                                    totalHours: args.updatedHours
                                })
                            });
                            return { ok: res.ok };
                        }, {
                            courseId: courseId,
                            updatedName: testData.updatedName,
                            updatedCredit: testData.updatedCredit,
                            updatedHours: testData.updatedHours
                        });

                        expect(updateRes.ok).toBe(true);

                        // 验证：更新后数据库状态
                        dbCourse = await localTestDataManager.selectById('course', courseId);
                        expect(dbCourse).toBeTruthy();
                        expect(dbCourse.name).toContain(testData.updatedName);
                        expect(dbCourse.credit).toBe(testData.updatedCredit);
                        expect(dbCourse.total_hours).toBe(testData.updatedHours);

                        // 步骤 3: 读取课程（通过 UI）
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 验证：UI 显示最终状态
                        const courseCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: testData.updatedName })
                            .first();
                        await expect(courseCard).toBeVisible({ timeout: 10000 });

                        // 验证：完整往返一致性
                        const finalDbCourse = await localTestDataManager.selectById('course', courseId);
                        expect(finalDbCourse.name).toContain(testData.updatedName);
                        expect(finalDbCourse.semester).toBe(testData.semester);
                        expect(finalDbCourse.course_type).toBe(testData.courseType);
                        expect(finalDbCourse.credit).toBe(testData.updatedCredit);
                        expect(finalDbCourse.total_hours).toBe(testData.updatedHours);

                        console.log(`✓ Create → Update → Read 完整往返一致 [${testData.initialName} → ${testData.updatedName}]: ID=${courseId}`);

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
                numRuns: 30,
                verbose: true,
                endOnFailure: true
            }
        );
    });

    /**
     * Property 4: CRUD 操作往返一致性 - 删除课程后数据库中不存在
     * 
     * 对于任何已存在的课程，通过 API 删除课程后：
     * 1. 课程应该从数据库中移除
     * 2. 课程不应该出现在课程列表中
     * 3. 查询该课程应该返回 null
     */
    test('Property 4: 删除课程后数据库中不存在（Delete）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    courseName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季'),
                    courseType: fc.constantFrom('必修', '选修', '实验')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和课程（使用短用户名）
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: testData.courseName,
                                semester: testData.semester,
                                course_type: testData.courseType,
                                credit: 3,
                                total_hours: 48
                            }]
                        });

                        const testUser = userData.users[0];
                        const testCourse = userData.courses[0];

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 验证：删除前课程存在
                        let dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                        expect(dbCourse).toBeTruthy();

                        // 通过 API 删除课程
                        const deleteRes = await page.evaluate(async (courseId) => {
                            const res = await fetch(`http://localhost:8081/api/courses/${courseId}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                }
                            });
                            return { ok: res.ok, status: res.status };
                        }, testCourse.id);

                        // 验证：删除成功
                        expect(deleteRes.ok).toBe(true);

                        // 验证：数据库中课程已删除
                        dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                        expect(dbCourse).toBeNull();

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 验证：UI 中课程不再显示
                        const courseCard = page.locator('h3', { hasText: testData.courseName });
                        await expect(courseCard).toHaveCount(0);

                        console.log(`✓ Delete 一致 [name=${testData.courseName}]: 课程已从数据库删除`);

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
                numRuns: 30,
                verbose: true,
                endOnFailure: true
            }
        );
    });
});
