/**
 * 学生 CRUD 操作往返一致性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 4: CRUD 操作往返一致性
 * 
 * **Validates: Requirements 7.1, 7.2, 7.3**
 * 
 * 验证对于任何学生数据，通过 UI 执行 CRUD 操作后，
 * 数据库中的数据应该准确反映该操作的结果。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';
import { LoginPage } from '../pages/LoginPage';

test.describe('学生 CRUD 操作往返一致性 - Property-Based Tests', () => {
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
     * Property 4: CRUD 操作往返一致性 - 创建学生后能正确读取（Create → Read）
     * 
     * 对于任何有效的学生数据，通过 API 创建学生后：
     * 1. 学生应该被持久化到数据库
     * 2. 数据库中的学生数据应该与创建时的数据一致
     * 3. 学生应该出现在学生列表中
     * 4. UI 显示的学生数据应该与数据库一致
     */
    test('Property 4: 创建学生后能正确读取（Create → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    name: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    className: fc.constantFrom('一班', '二班', '三班', '四班'),
                    major: fc.constantFrom('数学', '物理', '化学', '生物', '计算机'),
                    grade: fc.constantFrom('2023', '2024', '2025')
                }),
                async (studentData) => {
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

                        // 通过 API 创建学生（模拟 UI 操作）
                        const createRes = await page.evaluate(async (data) => {
                            const res = await fetch('http://localhost:8081/api/students', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify(data)
                            });
                            const json = await res.json();
                            return { ok: res.ok, status: res.status, data: json.data };
                        }, studentData);

                        // 验证：创建成功
                        expect(createRes.ok).toBe(true);
                        const createdStudentId = createRes.data.id;

                        // 验证：学生已持久化到数据库
                        const dbStudent = await localTestDataManager.selectById('student', createdStudentId);
                        expect(dbStudent).toBeTruthy();
                        expect(dbStudent).not.toBeNull();

                        // 验证：数据库中的学生数据与创建时一致
                        expect(dbStudent.student_id).toContain(studentData.studentId);
                        expect(dbStudent.name).toBe(studentData.name);
                        expect(dbStudent.class_name).toBe(studentData.className);
                        expect(dbStudent.major).toBe(studentData.major);
                        expect(dbStudent.grade).toBe(studentData.grade);

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000); // 等待数据加载

                        // 验证：学生出现在列表中
                        const studentRow = page.locator('tr')
                            .filter({ hasText: studentData.name })
                            .first();
                        await expect(studentRow).toBeVisible({ timeout: 10000 });

                        // 验证：UI 显示的数据与数据库一致
                        await expect(studentRow).toContainText(studentData.studentId);

                        console.log(`✓ Create → Read 一致 [name=${studentData.name}, studentId=${studentData.studentId}]: ID=${createdStudentId}`);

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
                numRuns: 20, // 运行 20 次迭代
                verbose: true,
                endOnFailure: true
            }
        );
    });

    /**
     * Property 4: CRUD 操作往返一致性 - 更新学生后能正确读取（Update → Read）
     * 
     * 对于任何已存在的学生，通过 API 更新学生后：
     * 1. 数据库中的学生数据应该被更新
     * 2. 更新后的数据应该与请求的更新数据一致
     * 3. UI 显示的学生数据应该反映更新
     */
    test('Property 4: 更新学生后能正确读取（Update → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    originalName: fc.string({ minLength: 2, maxLength: 15 })
                        .filter(s => s.trim().length >= 2),
                    updatedName: fc.string({ minLength: 2, maxLength: 15 })
                        .filter(s => s.trim().length >= 2),
                    originalMajor: fc.constantFrom('数学', '物理'),
                    updatedMajor: fc.constantFrom('化学', '生物', '计算机'),
                    originalGrade: fc.constantFrom('2023', '2024'),
                    updatedGrade: fc.constantFrom('2025', '2026')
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

                        // 创建初始学生
                        const studentData = await localTestDataManager.createTestData({
                            students: [{
                                student_id: `STU${shortId}`,
                                name: testData.originalName,
                                class_name: '一班',
                                major: testData.originalMajor,
                                grade: testData.originalGrade
                            }]
                        });

                        const originalStudent = studentData.students[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 通过 API 更新学生
                        const updateRes = await page.evaluate(async (args) => {
                            const res = await fetch(`http://localhost:8081/api/students/${args.studentId}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    name: args.updatedName,
                                    major: args.updatedMajor,
                                    grade: args.updatedGrade
                                })
                            });
                            return { ok: res.ok, status: res.status };
                        }, {
                            studentId: originalStudent.id,
                            updatedName: testData.updatedName,
                            updatedMajor: testData.updatedMajor,
                            updatedGrade: testData.updatedGrade
                        });

                        // 验证：更新成功
                        expect(updateRes.ok).toBe(true);

                        // 验证：数据库中的学生已更新
                        const dbStudent = await localTestDataManager.selectById('student', originalStudent.id!);
                        expect(dbStudent).toBeTruthy();
                        expect(dbStudent.name).toBe(testData.updatedName);
                        expect(dbStudent.major).toBe(testData.updatedMajor);
                        expect(dbStudent.grade).toBe(testData.updatedGrade);

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000); // 等待数据刷新

                        // 验证：UI 显示更新后的学生名称
                        const updatedRow = page.locator('tr')
                            .filter({ hasText: testData.updatedName })
                            .first();
                        await expect(updatedRow).toBeVisible({ timeout: 10000 });

                        // 验证：旧名称不再显示
                        const oldRow = page.locator('td', { hasText: testData.originalName });
                        await expect(oldRow).toHaveCount(0);

                        console.log(`✓ Update → Read 一致 [${testData.originalName} → ${testData.updatedName}]: ID=${originalStudent.id}`);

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

    /**
     * Property 4: CRUD 操作往返一致性 - 创建、更新、读取的完整往返（Create → Update → Read）
     * 
     * 对于任何学生数据，执行完整的 CRUD 操作序列：
     * 1. 创建学生
     * 2. 更新学生
     * 3. 读取学生
     * 4. 每一步的数据都应该在数据库中正确持久化
     * 5. 最终的数据应该反映所有操作的结果
     */
    test('Property 4: 创建、更新、读取的完整往返（Create → Update → Read）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    initialName: fc.string({ minLength: 2, maxLength: 15 })
                        .filter(s => s.trim().length >= 2),
                    updatedName: fc.string({ minLength: 2, maxLength: 15 })
                        .filter(s => s.trim().length >= 2),
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    initialClassName: fc.constantFrom('一班', '二班'),
                    updatedClassName: fc.constantFrom('三班', '四班'),
                    initialMajor: fc.constantFrom('数学', '物理'),
                    updatedMajor: fc.constantFrom('化学', '生物'),
                    initialGrade: fc.constantFrom('2023', '2024'),
                    updatedGrade: fc.constantFrom('2025', '2026')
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

                        // 步骤 1: 创建学生
                        const createRes = await page.evaluate(async (data) => {
                            const res = await fetch('http://localhost:8081/api/students', {
                                method: 'POST',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    studentId: data.studentId,
                                    name: data.initialName,
                                    className: data.initialClassName,
                                    major: data.initialMajor,
                                    grade: data.initialGrade
                                })
                            });
                            const json = await res.json();
                            return { ok: res.ok, data: json.data };
                        }, testData);

                        expect(createRes.ok).toBe(true);
                        const studentId = createRes.data.id;

                        // 验证：创建后数据库状态
                        let dbStudent = await localTestDataManager.selectById('student', studentId);
                        expect(dbStudent).toBeTruthy();
                        expect(dbStudent.name).toBe(testData.initialName);
                        expect(dbStudent.class_name).toBe(testData.initialClassName);
                        expect(dbStudent.major).toBe(testData.initialMajor);
                        expect(dbStudent.grade).toBe(testData.initialGrade);

                        // 步骤 2: 更新学生
                        const updateRes = await page.evaluate(async (args) => {
                            const res = await fetch(`http://localhost:8081/api/students/${args.studentId}`, {
                                method: 'PUT',
                                headers: {
                                    'Content-Type': 'application/json',
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                },
                                body: JSON.stringify({
                                    name: args.updatedName,
                                    className: args.updatedClassName,
                                    major: args.updatedMajor,
                                    grade: args.updatedGrade
                                })
                            });
                            return { ok: res.ok };
                        }, {
                            studentId: studentId,
                            updatedName: testData.updatedName,
                            updatedClassName: testData.updatedClassName,
                            updatedMajor: testData.updatedMajor,
                            updatedGrade: testData.updatedGrade
                        });

                        expect(updateRes.ok).toBe(true);

                        // 验证：更新后数据库状态
                        dbStudent = await localTestDataManager.selectById('student', studentId);
                        expect(dbStudent).toBeTruthy();
                        expect(dbStudent.name).toBe(testData.updatedName);
                        expect(dbStudent.class_name).toBe(testData.updatedClassName);
                        expect(dbStudent.major).toBe(testData.updatedMajor);
                        expect(dbStudent.grade).toBe(testData.updatedGrade);

                        // 步骤 3: 读取学生（通过 UI）
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000);

                        // 验证：UI 显示最终状态
                        const studentRow = page.locator('tr')
                            .filter({ hasText: testData.updatedName })
                            .first();
                        await expect(studentRow).toBeVisible({ timeout: 10000 });

                        // 验证：完整往返一致性
                        const finalDbStudent = await localTestDataManager.selectById('student', studentId);
                        expect(finalDbStudent.student_id).toContain(testData.studentId);
                        expect(finalDbStudent.name).toBe(testData.updatedName);
                        expect(finalDbStudent.class_name).toBe(testData.updatedClassName);
                        expect(finalDbStudent.major).toBe(testData.updatedMajor);
                        expect(finalDbStudent.grade).toBe(testData.updatedGrade);

                        console.log(`✓ Create → Update → Read 完整往返一致 [${testData.initialName} → ${testData.updatedName}]: ID=${studentId}`);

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

    /**
     * Property 4: CRUD 操作往返一致性 - 删除学生后数据库中不存在
     * 
     * 对于任何已存在的学生，通过 API 删除学生后：
     * 1. 学生应该从数据库中移除
     * 2. 学生不应该出现在学生列表中
     * 3. 查询该学生应该返回 null
     */
    test('Property 4: 删除学生后数据库中不存在（Delete）', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentName: fc.string({ minLength: 2, maxLength: 15 })
                        .filter(s => s.trim().length >= 2),
                    className: fc.constantFrom('一班', '二班', '三班'),
                    major: fc.constantFrom('数学', '物理', '化学')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和学生（使用短用户名）
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: [{
                                student_id: `STU${shortId}`,
                                name: testData.studentName,
                                class_name: testData.className,
                                major: testData.major,
                                grade: '2024'
                            }]
                        });

                        const testUser = userData.users[0];
                        const testStudent = userData.students[0];

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 验证：删除前学生存在
                        let dbStudent = await localTestDataManager.selectById('student', testStudent.id!);
                        expect(dbStudent).toBeTruthy();

                        // 通过 API 删除学生
                        const deleteRes = await page.evaluate(async (studentId) => {
                            const res = await fetch(`http://localhost:8081/api/students/${studentId}`, {
                                method: 'DELETE',
                                headers: {
                                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                                }
                            });
                            return { ok: res.ok, status: res.status };
                        }, testStudent.id);

                        // 验证：删除成功
                        expect(deleteRes.ok).toBe(true);

                        // 验证：数据库中学生已删除
                        dbStudent = await localTestDataManager.selectById('student', testStudent.id!);
                        expect(dbStudent).toBeNull();

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000);

                        // 验证：UI 中学生不再显示
                        const studentRow = page.locator('td', { hasText: testData.studentName });
                        await expect(studentRow).toHaveCount(0);

                        console.log(`✓ Delete 一致 [name=${testData.studentName}]: 学生已从数据库删除`);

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
