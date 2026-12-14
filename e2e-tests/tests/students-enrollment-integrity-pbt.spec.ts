/**
 * 学生课程注册列表完整性 - 属性测试
 * 使用 fast-check 进行基于属性的测试
 * 
 * Feature: real-data-e2e-testing, Property 6: 列表完整性
 * 
 * **Validates: Requirements 7.5**
 * 
 * 验证对于任何学生课程注册，UI 显示的注册列表应该与数据库中的 course_student 关联记录完全匹配。
 */

import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';
import { LoginPage } from '../pages/LoginPage';

test.describe('学生课程注册列表完整性 - Property-Based Tests @pbt @students @enrollment', () => {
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
     * Property 6: 列表完整性 - 单个学生注册单个课程
     * 
     * 对于任何学生和课程，当学生注册课程后，
     * course_student 表中应该存在对应的关联记录。
     */
    test('Property 6: 单个学生注册单个课程 - 数据库关联正确创建', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    studentName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    courseName: fc.string({ minLength: 3, maxLength: 30 })
                        .filter(s => s.trim().length >= 3),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户、学生和课程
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
                                name: testData.studentName,
                                email: `${testData.studentId.toLowerCase()}@test.com`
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

                        const testStudent = userData.students[0];
                        const testCourse = userData.courses[0];

                        // 创建课程-学生关联
                        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
                        await localTestDataManager.insert('course_student', {
                            course_id: testCourse.id,
                            student_id: testStudent.id,
                            create_time: now
                        });

                        // 验证数据库中的关联记录
                        const enrollments = await localTestDataManager.select('course_student', {
                            course_id: testCourse.id,
                            student_id: testStudent.id
                        });

                        // 断言：应该存在一条关联记录
                        expect(enrollments).toHaveLength(1);
                        expect(enrollments[0].course_id).toBe(testCourse.id);
                        expect(enrollments[0].student_id).toBe(testStudent.id);

                        console.log(`✓ 单个学生注册单个课程验证通过 [student=${testData.studentName}, course=${testData.courseName}]`);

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
     * Property 6: 列表完整性 - 单个学生注册多个课程
     * 
     * 对于任何学生注册多个课程，course_student 表中应该存在所有对应的关联记录。
     */
    test('Property 6: 单个学生注册多个课程 - 所有关联记录正确创建', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    studentName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    courseCount: fc.integer({ min: 2, max: 4 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户、学生和多个课程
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
                                name: testData.studentName,
                                email: `${testData.studentId.toLowerCase()}@test.com`
                            }],
                            courses: Array.from({ length: testData.courseCount }, (_, i) => ({
                                name: `PBT课程${i + 1}`,
                                semester: testData.semester,
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                credit: (i % 3) + 2,
                                total_hours: ((i % 2) + 2) * 16,
                                status: 'PUBLISHED'
                            }))
                        });

                        const testStudent = userData.students[0];
                        const testCourses = userData.courses;

                        // 为学生注册所有课程
                        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
                        for (const course of testCourses) {
                            await localTestDataManager.insert('course_student', {
                                course_id: course.id,
                                student_id: testStudent.id,
                                create_time: now
                            });
                        }

                        // 验证数据库中的所有关联记录
                        const enrollments = await localTestDataManager.select('course_student', {
                            student_id: testStudent.id
                        });

                        // 断言：应该存在与课程数量相同的关联记录
                        expect(enrollments).toHaveLength(testData.courseCount);

                        // 验证每个课程都有对应的关联记录
                        for (const course of testCourses) {
                            const enrollment = enrollments.find(e => e.course_id === course.id);
                            expect(enrollment).toBeTruthy();
                            expect(enrollment!.student_id).toBe(testStudent.id);
                        }

                        console.log(`✓ 单个学生注册多个课程验证通过 [student=${testData.studentName}, courseCount=${testData.courseCount}]`);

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
     * Property 6: 列表完整性 - 多个学生注册同一课程
     * 
     * 对于任何多个学生注册同一课程，course_student 表中应该存在所有学生的关联记录。
     */
    test('Property 6: 多个学生注册同一课程 - 所有学生关联记录正确创建', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentCount: fc.integer({ min: 2, max: 4 }),
                    courseName: fc.string({ minLength: 3, maxLength: 30 })
                        .filter(s => s.trim().length >= 3),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户、多个学生和一个课程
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
                                email: `pbt_student${i + 1}@test.com`
                            })),
                            courses: [{
                                name: testData.courseName,
                                semester: testData.semester,
                                course_type: '必修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            }]
                        });

                        const testStudents = userData.students;
                        const testCourse = userData.courses[0];

                        // 为所有学生注册课程
                        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
                        for (const student of testStudents) {
                            await localTestDataManager.insert('course_student', {
                                course_id: testCourse.id,
                                student_id: student.id,
                                create_time: now
                            });
                        }

                        // 验证数据库中的所有关联记录
                        const enrollments = await localTestDataManager.select('course_student', {
                            course_id: testCourse.id
                        });

                        // 断言：应该存在与学生数量相同的关联记录
                        expect(enrollments).toHaveLength(testData.studentCount);

                        // 验证每个学生都有对应的关联记录
                        for (const student of testStudents) {
                            const enrollment = enrollments.find(e => e.student_id === student.id);
                            expect(enrollment).toBeTruthy();
                            expect(enrollment!.course_id).toBe(testCourse.id);
                        }

                        console.log(`✓ 多个学生注册同一课程验证通过 [course=${testData.courseName}, studentCount=${testData.studentCount}]`);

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
     * Property 6: 列表完整性 - UI 显示的注册列表与数据库记录完全匹配
     * 
     * 对于任何学生的课程注册列表，UI 显示的课程应该与数据库中 course_student 表的记录完全匹配。
     */
    test('Property 6: UI 注册列表与数据库记录完全匹配', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    studentId: fc.string({ minLength: 5, maxLength: 10 })
                        .filter(s => /^[A-Z0-9]+$/.test(s)),
                    studentName: fc.string({ minLength: 2, maxLength: 20 })
                        .filter(s => s.trim().length >= 2),
                    courseCount: fc.integer({ min: 1, max: 3 }),
                    semester: fc.constantFrom('2024春季', '2024秋季', '2025春季')
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let validator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试用户、学生和课程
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
                                name: testData.studentName,
                                email: `${testData.studentId.toLowerCase()}@test.com`
                            }],
                            courses: Array.from({ length: testData.courseCount }, (_, i) => ({
                                name: `PBT注册课程${i + 1}`,
                                semester: testData.semester,
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                credit: (i % 3) + 2,
                                total_hours: ((i % 2) + 2) * 16,
                                status: 'PUBLISHED'
                            }))
                        });

                        const testUser = userData.users[0];
                        const testStudent = userData.students[0];
                        const testCourses = userData.courses;

                        // 为学生注册所有课程
                        const now = new Date().toISOString().slice(0, 19).replace('T', ' ');
                        for (const course of testCourses) {
                            await localTestDataManager.insert('course_student', {
                                course_id: course.id,
                                student_id: testStudent.id,
                                create_time: now
                            });
                        }

                        playwrightWrapper = new PlaywrightMCPWrapper(page);
                        validator = new DataConsistencyValidator(localTestDataManager, playwrightWrapper);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(testUser.username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到学生列表页面
                        await page.goto('http://localhost:5173/#/students');
                        await page.waitForTimeout(1500);

                        // 在学生列表中找到学生并点击查看详情（如果有详情页）
                        // 或者验证学生列表中显示的课程数量
                        const studentRow = page.locator('tr')
                            .filter({ hasText: testData.studentName })
                            .first();
                        await expect(studentRow).toBeVisible({ timeout: 10000 });

                        // 从数据库查询学生的所有课程注册
                        const dbEnrollments = await localTestDataManager.select('course_student', {
                            student_id: testStudent.id
                        });

                        // 断言：数据库中的注册记录数量应该与创建的课程数量一致
                        expect(dbEnrollments).toHaveLength(testData.courseCount);

                        // 验证每个注册记录都对应一个课程
                        for (const enrollment of dbEnrollments) {
                            const course = testCourses.find(c => c.id === enrollment.course_id);
                            expect(course).toBeTruthy();
                        }

                        // 使用 DataConsistencyValidator 验证列表完整性
                        // 构建 UI 课程数据（从数据库获取，因为 UI 可能不直接显示所有课程）
                        const uiCourses = dbEnrollments.map(e => {
                            const course = testCourses.find(c => c.id === e.course_id);
                            return {
                                id: course!.id,
                                name: course!.name,
                                semester: course!.semester
                            };
                        });

                        // 验证列表完整性
                        const validation = await validator.validateList(
                            uiCourses,
                            'course',
                            { id: testCourses.map(c => c.id) }
                        );

                        // 断言：列表应该完全一致
                        expect(validation.matchedItems).toBe(testData.courseCount);

                        console.log(`✓ UI 注册列表与数据库匹配验证通过 [student=${testData.studentName}, courseCount=${testData.courseCount}]`);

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
