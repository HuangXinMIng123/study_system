/**
 * 学生列表 UI-数据库数据一致性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 5: UI-数据库数据一致性
 * 
 * **Validates: Requirements 7.4**
 * 
 * 验证对于任何学生列表，UI 上显示的学生列表数据字段应该与数据库中对应记录的字段值完全匹配。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';
import { LoginPage } from '../pages/LoginPage';

test.describe('学生列表 UI-数据库数据一致性 - Property-Based Tests @pbt @students @list', () => {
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
     * Property 5: UI-数据库数据一致性 - 学生基本信息一致性
     * 
     * 对于任何学生实例，UI 上显示的学生基本信息（学号、姓名）
     * 应该与数据库中对应记录的字段值完全匹配。
     */
    test('Property 5: 学生基本信息一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    name: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    email: fc.emailAddress()
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和学生
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: [{
                                student_id: testData.studentId,
                                name: testData.name,
                                email: testData.email
                            }]
                        });

                        const testUser = userData.users[0];
                        const testStudent = userData.students[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000);

                        // 从数据库获取学生数据
                        const dbStudent = await localTestDataManager.selectById('student', testStudent.id!);
                        expect(dbStudent).toBeTruthy();

                        // 在学生列表中找到学生行
                        const studentRow = page.locator('tr')
                            .filter({ hasText: testData.name })
                            .first();
                        await expect(studentRow).toBeVisible({ timeout: 10000 });

                        // 提取 UI 数据并验证一致性
                        const uiStudentName = await studentRow.locator('td').nth(1).textContent();
                        const uiStudentId = await studentRow.locator('td').nth(0).textContent();

                        // 验证学生姓名一致性
                        expect(uiStudentName?.trim()).toBe(testData.name);

                        // 验证学号一致性（去除测试前缀）
                        expect(uiStudentId).toContain(testData.studentId);

                        // 使用 DataConsistencyValidator 验证完整数据一致性
                        const validation = await validator.validateRecord(
                            {
                                student_id: dbStudent.student_id,
                                name: dbStudent.name,
                                email: dbStudent.email
                            },
                            'student',
                            testStudent.id!
                        );

                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 学生基本信息一致 [name=${testData.name}, studentId=${testData.studentId}]: ID=${testStudent.id}`);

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
     * Property 5: UI-数据库数据一致性 - 学生详细信息一致性
     * 
     * 对于任何学生实例，UI 上显示的学生详细信息（班级、专业、年级）
     * 应该与数据库中对应记录的字段值完全匹配。
     */
    test('Property 5: 学生详细信息一致性', async ({ page }) => {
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
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和学生
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: [{
                                student_id: testData.studentId,
                                name: testData.name,
                                email: `${testData.studentId.toLowerCase()}@test.com`,
                                class_name: testData.className,
                                major: testData.major,
                                grade: testData.grade
                            }]
                        });

                        const testUser = userData.users[0];
                        const testStudent = userData.students[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000);

                        // 从数据库获取学生数据
                        const dbStudent = await localTestDataManager.selectById('student', testStudent.id!);
                        expect(dbStudent).toBeTruthy();

                        // 验证数据库中的详细信息与创建时一致
                        expect(dbStudent.class_name).toBe(testData.className);
                        expect(dbStudent.major).toBe(testData.major);
                        expect(dbStudent.grade).toBe(testData.grade);

                        // 在学生列表中找到学生行
                        const studentRow = page.locator('tr')
                            .filter({ hasText: testData.name })
                            .first();
                        await expect(studentRow).toBeVisible({ timeout: 10000 });

                        // 使用 DataConsistencyValidator 验证完整数据一致性
                        const validation = await validator.validateRecord(
                            {
                                student_id: dbStudent.student_id,
                                name: dbStudent.name,
                                class_name: dbStudent.class_name,
                                major: dbStudent.major,
                                grade: dbStudent.grade
                            },
                            'student',
                            testStudent.id!
                        );

                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 学生详细信息一致 [name=${testData.name}, class=${testData.className}, major=${testData.major}, grade=${testData.grade}]: ID=${testStudent.id}`);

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
     * Property 5: UI-数据库数据一致性 - 多学生列表一致性
     * 
     * 对于任何多个学生实例，UI 上显示的所有学生列表数据应该与数据库中对应记录完全匹配。
     * 验证列表显示所有学生，且每个学生的数据都正确。
     */
    test('Property 5: 多学生列表一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentCount: fc.integer({ min: 1, max: 5 })
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和多个学生
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            students: Array.from({ length: testData.studentCount }, (_, i) => ({
                                student_id: `STU${String(i + 1).padStart(4, '0')}`,
                                name: `PBT学生${i + 1}`,
                                email: `pbt_student${i + 1}@test.com`,
                                class_name: ['一班', '二班', '三班'][i % 3],
                                major: ['数学', '物理', '化学'][i % 3],
                                grade: ['2023', '2024', '2025'][i % 3]
                            }))
                        });

                        const testUser = userData.users[0];
                        const testStudents = userData.students;

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1000);

                        // 验证每个学生的数据一致性
                        for (let i = 0; i < testStudents.length; i++) {
                            const testStudent = testStudents[i];

                            // 从数据库获取学生数据
                            const dbStudent = await localTestDataManager.selectById('student', testStudent.id!);
                            expect(dbStudent).toBeTruthy();

                            // 验证数据一致性
                            const validation = await validator.validateRecord(
                                {
                                    student_id: dbStudent.student_id,
                                    name: dbStudent.name,
                                    email: dbStudent.email,
                                    class_name: dbStudent.class_name,
                                    major: dbStudent.major,
                                    grade: dbStudent.grade
                                },
                                'student',
                                testStudent.id!
                            );

                            expect(validation.isConsistent).toBe(true);

                            // 验证学生在 UI 列表中可见
                            const studentRow = page.locator('tr')
                                .filter({ hasText: `PBT学生${i + 1}` })
                                .first();
                            await expect(studentRow).toBeVisible({ timeout: 10000 });
                        }

                        console.log(`✓ 多学生列表一致 [count=${testData.studentCount}]`);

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
     * Property 5: UI-数据库数据一致性 - 空列表一致性（可选）
     * 
     * 当数据库中没有学生时，UI 应该显示空列表或适当的空状态消息。
     */
    test('Property 5: 空列表一致性', async ({ page }) => {
        let localTestDataManager: TestDataManager | null = null;

        try {
            localTestDataManager = new TestDataManager();
            await localTestDataManager.initialize();

            // 创建测试用户（不创建学生）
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

            // 导航到学生列表页面
            await page.goto('http://localhost:5173/#/students');
            await page.waitForTimeout(1000);

            // 从数据库验证没有学生
            const dbStudents = await localTestDataManager.getTestData('student', {});
            expect(dbStudents.length).toBe(0);

            // 验证 UI 显示空状态（可能是空表格或空状态消息）
            // 注意：具体的空状态 UI 取决于前端实现
            const tableRows = page.locator('tbody tr');
            const rowCount = await tableRows.count();

            // 如果有行，应该是空状态提示行，而不是数据行
            if (rowCount > 0) {
                // 检查是否有"暂无数据"或类似的提示
                const emptyMessage = page.locator('text=/暂无|无数据|没有学生/i');
                await expect(emptyMessage).toBeVisible({ timeout: 5000 });
            }

            console.log(`✓ 空列表一致 [studentCount=0]`);
        } finally {
            if (localTestDataManager) {
                await localTestDataManager.cleanupAllTestData();
                await localTestDataManager.close();
            }
        }
    });
});
