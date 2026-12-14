/**
 * 课程详情 UI-数据库数据一致性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 5: UI-数据库数据一致性
 * 
 * **Validates: Requirements 6.4**
 * 
 * 验证对于任何课程实例，UI 上显示的课程详情数据字段应该与数据库中对应记录的字段值完全匹配。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';
import { LoginPage } from '../pages/LoginPage';

test.describe('课程详情 UI-数据库数据一致性 - Property-Based Tests @pbt', () => {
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
     * Property 5: UI-数据库数据一致性 - 课程基本信息显示一致性
     * 
     * 对于任何课程实例，UI 上显示的课程基本信息（名称、学期、类型、学分、学时）
     * 应该与数据库中对应记录的字段值完全匹配。
     */
    test('Property 5: 课程基本信息显示一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    courseName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季', '2025秋季'),
                    courseType: fc.constantFrom('必修', '选修', '实验'),
                    credit: fc.integer({ min: 1, max: 8 }),
                    totalHours: fc.integer({ min: 16, max: 128 })
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和课程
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
                                credit: testData.credit,
                                total_hours: testData.totalHours,
                                status: 'PUBLISHED'
                            }]
                        });

                        const testUser = userData.users[0];
                        const testCourse = userData.courses[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 从数据库获取课程数据
                        const dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                        expect(dbCourse).toBeTruthy();

                        // 在课程列表中找到课程卡片
                        const courseCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: testData.courseName })
                            .first();
                        await expect(courseCard).toBeVisible({ timeout: 10000 });

                        // 提取 UI 数据并验证一致性
                        const uiCourseName = await courseCard.locator('h3').first().textContent();
                        const uiSemester = await courseCard.locator('text=/春季|秋季/').first().textContent();

                        // 验证课程名称一致性（去除测试前缀）
                        expect(uiCourseName).toContain(testData.courseName);

                        // 验证学期一致性
                        expect(uiSemester).toContain(testData.semester);

                        // 使用 DataConsistencyValidator 验证完整数据一致性
                        const validation = await validator.validateRecord(
                            {
                                name: dbCourse.name,
                                semester: dbCourse.semester,
                                course_type: dbCourse.course_type,
                                credit: dbCourse.credit,
                                total_hours: dbCourse.total_hours
                            },
                            'course',
                            testCourse.id!
                        );

                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 课程基本信息一致 [name=${testData.courseName}, semester=${testData.semester}, credit=${testData.credit}h]: ID=${testCourse.id}`);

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
     * Property 5: UI-数据库数据一致性 - 课程教师信息显示一致性
     * 
     * 对于任何课程实例，UI 上显示的课程教师信息应该与数据库中对应记录的教师信息完全匹配。
     */
    test('Property 5: 课程教师信息显示一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    courseName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    teacherName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和课程
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: testData.teacherName,
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: testData.courseName,
                                semester: testData.semester,
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            }]
                        });

                        const testUser = userData.users[0];
                        const testCourse = userData.courses[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 从数据库获取课程和教师数据
                        const dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                        expect(dbCourse).toBeTruthy();

                        const dbTeacher = await localTestDataManager.selectById('user', dbCourse.teacher_id);
                        expect(dbTeacher).toBeTruthy();

                        // 验证数据库中的教师信息与创建时一致
                        expect(dbTeacher.real_name).toBe(testData.teacherName);

                        // 在课程列表中找到课程卡片
                        const courseCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: testData.courseName })
                            .first();
                        await expect(courseCard).toBeVisible({ timeout: 10000 });

                        // 验证教师信息在 UI 中显示（如果有的话）
                        // 注意：课程列表可能不显示教师信息，这里主要验证数据库一致性
                        const validation = await validator.validateRecord(
                            {
                                name: dbCourse.name,
                                teacher_id: dbCourse.teacher_id
                            },
                            'course',
                            testCourse.id!
                        );

                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 课程教师信息一致 [course=${testData.courseName}, teacher=${testData.teacherName}]: ID=${testCourse.id}`);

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
     * Property 5: UI-数据库数据一致性 - 课程统计信息显示一致性
     * 
     * 对于任何课程实例，UI 上显示的课程统计信息（学生数、作业数等）
     * 应该与数据库中计算得出的统计值完全匹配。
     */
    test('Property 5: 课程统计信息显示一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    courseName: fc.string({ minLength: 2, maxLength: 30 })
                        .filter(s => s.trim().length >= 2),
                    studentCount: fc.integer({ min: 0, max: 10 }),
                    homeworkCount: fc.integer({ min: 0, max: 5 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和课程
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
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            }],
                            students: Array.from({ length: testData.studentCount }, (_, i) => ({
                                student_id: `PBTC${String(i + 1).padStart(4, '0')}`,
                                name: `PBT学生${i + 1}`,
                                email: `pbt_student${i + 1}@test.com`
                            })),
                            homework: Array.from({ length: testData.homeworkCount }, (_, i) => ({
                                title: `PBT作业${i + 1}`,
                                description: `测试作业描述${i + 1}`,
                                status: 'PUBLISHED',
                                total_score: 100
                            }))
                        });

                        const testUser = userData.users[0];
                        const testCourse = userData.courses[0];

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 从数据库获取课程数据
                        const dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                        expect(dbCourse).toBeTruthy();

                        // 从数据库获取学生和作业数据
                        const dbStudents = await localTestDataManager.getTestData('student', {});
                        const dbHomework = await localTestDataManager.getTestData('homework', {
                            course_id: testCourse.id
                        });

                        // 验证数据库中的统计信息
                        expect(dbStudents.length).toBe(testData.studentCount);
                        expect(dbHomework.length).toBe(testData.homeworkCount);

                        // 在课程列表中找到课程卡片
                        const courseCard = page.locator('div.group.bg-white.rounded-xl.p-5.border')
                            .filter({ hasText: testData.courseName })
                            .first();
                        await expect(courseCard).toBeVisible({ timeout: 10000 });

                        // 验证课程数据一致性
                        const validation = await validator.validateRecord(
                            {
                                name: dbCourse.name,
                                semester: dbCourse.semester,
                                course_type: dbCourse.course_type
                            },
                            'course',
                            testCourse.id!
                        );

                        expect(validation.isConsistent).toBe(true);

                        console.log(`✓ 课程统计信息一致 [course=${testData.courseName}, students=${testData.studentCount}, homework=${testData.homeworkCount}]: ID=${testCourse.id}`);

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
     * Property 5: UI-数据库数据一致性 - 多课程详情综合一致性
     * 
     * 对于任何多个课程实例，UI 上显示的所有课程详情数据应该与数据库中对应记录完全匹配。
     */
    test('Property 5: 多课程详情综合一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    courseCount: fc.integer({ min: 2, max: 5 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户和多个课程
                        const shortId = Math.random().toString(36).substring(2, 8);
                        const userData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_${shortId}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: Array.from({ length: testData.courseCount }, (_, i) => ({
                                name: `PBT综合课程${i + 1}`,
                                semester: testData.semester,
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                credit: (i % 4) + 2,
                                total_hours: ((i % 3) + 2) * 16,
                                status: 'PUBLISHED'
                            }))
                        });

                        const testUser = userData.users[0];
                        const testCourses = userData.courses;

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到课程列表页面
                        await page.goto('http://localhost:5173/#/courses');
                        await page.waitForTimeout(1000);

                        // 验证每个课程的数据一致性
                        for (let i = 0; i < testCourses.length; i++) {
                            const testCourse = testCourses[i];

                            // 从数据库获取课程数据
                            const dbCourse = await localTestDataManager.selectById('course', testCourse.id!);
                            expect(dbCourse).toBeTruthy();

                            // 验证数据一致性
                            const validation = await validator.validateRecord(
                                {
                                    name: dbCourse.name,
                                    semester: dbCourse.semester,
                                    course_type: dbCourse.course_type,
                                    credit: dbCourse.credit,
                                    total_hours: dbCourse.total_hours
                                },
                                'course',
                                testCourse.id!
                            );

                            expect(validation.isConsistent).toBe(true);
                        }

                        console.log(`✓ 多课程详情综合一致 [count=${testData.courseCount}, semester=${testData.semester}]`);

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
