import { test, expect } from '@playwright/test';
import * as fc from 'fast-check';
import { DashboardPage } from '../pages/DashboardPage';
import { LoginPage } from '../pages/LoginPage';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 仪表板活动数据一致性属性测试
 * 
 * **属性 5：UI-数据库数据一致性**
 * 对于任何实体类型和任何实体实例，UI 上显示的数据字段应该与数据库中对应记录的字段值完全匹配。
 * 
 * **验证：需求 5.3**
 * 
 * 测试策略：
 * - 生成随机的活动数据（课程、作业、学生）
 * - 验证 UI 显示的活动数据与数据库记录完全一致
 * - 测试各种活动类型和数量组合
 */
test.describe('仪表板活动数据一致性属性测试 @pbt', () => {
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

    test('属性 5: 最近课程活动数据一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的课程 (1-8)
                fc.integer({ min: 1, max: 8 }),
                async (courseCount) => {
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
                            courses: Array.from({ length: courseCount }, (_, i) => ({
                                name: `PBT活动课程${i + 1}`,
                                semester: '2024春季',
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                credit: 3,
                                total_hours: 48,
                                status: 'PUBLISHED'
                            }))
                        });

                        const testUser = testData.users[0];
                        const testCourses = testData.courses;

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

                        // 从数据库获取课程数据
                        const dbCourses = await localTestDataManager.getTestData('course', {});

                        // 验证每个课程的数据一致性
                        for (let i = 0; i < Math.min(courseCount, 5); i++) {
                            const dbCourse = dbCourses[i];

                            // 使用 DataConsistencyValidator 验证课程数据
                            const validation = await localValidator.validateRecord(
                                {
                                    name: dbCourse.name,
                                    semester: dbCourse.semester,
                                    course_type: dbCourse.course_type
                                },
                                'course',
                                dbCourse.id
                            );

                            expect(validation.isConsistent).toBe(true);
                        }

                        console.log(`✓ 课程活动数据一致 [courseCount=${courseCount}]`);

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

    test('属性 5: 最近作业活动数据一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的作业 (1-6)
                fc.integer({ min: 1, max: 6 }),
                async (homeworkCount) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let playwrightWrapper: PlaywrightMCPWrapper | null = null;
                    let localValidator: DataConsistencyValidator | null = null;

                    try {
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试数据（需要先创建课程）
                        const testData = await localTestDataManager.createTestData({
                            users: [{
                                username: `pbt_teacher_${Date.now()}`,
                                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH',
                                real_name: 'PBT测试教师',
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: 'PBT活动测试课程',
                                semester: '2024春季',
                                course_type: '必修',
                                status: 'PUBLISHED'
                            }],
                            homework: Array.from({ length: homeworkCount }, (_, i) => ({
                                title: `PBT活动作业${i + 1}`,
                                description: `测试作业描述${i + 1}`,
                                status: 'PUBLISHED',
                                total_score: 100,
                                deadline: new Date(Date.now() + (i + 1) * 24 * 60 * 60 * 1000)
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

                        // 从数据库获取作业数据
                        const dbHomework = await localTestDataManager.getTestData('homework', {});

                        // 验证每个作业的数据一致性
                        for (let i = 0; i < Math.min(homeworkCount, 5); i++) {
                            const dbHw = dbHomework[i];

                            // 使用 DataConsistencyValidator 验证作业数据
                            const validation = await localValidator.validateRecord(
                                {
                                    title: dbHw.title,
                                    status: dbHw.status,
                                    total_score: dbHw.total_score
                                },
                                'homework',
                                dbHw.id
                            );

                            expect(validation.isConsistent).toBe(true);
                        }

                        console.log(`✓ 作业活动数据一致 [homeworkCount=${homeworkCount}]`);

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

    test('属性 5: 学生活动数据一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机数量的学生 (1-10)
                fc.integer({ min: 1, max: 10 }),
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
                                student_id: `PBTA${String(i + 1).padStart(4, '0')}`,
                                name: `PBT活动学生${i + 1}`,
                                email: `pbt_activity_student${i + 1}@test.com`,
                                class_name: `测试班级${(i % 3) + 1}`,
                                major: '计算机科学',
                                grade: '2024'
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

                        // 从数据库获取学生数据
                        const dbStudents = await localTestDataManager.getTestData('student', {});

                        // 验证每个学生的数据一致性
                        for (let i = 0; i < Math.min(studentCount, 5); i++) {
                            const dbStudent = dbStudents[i];

                            // 使用 DataConsistencyValidator 验证学生数据
                            const validation = await localValidator.validateRecord(
                                {
                                    student_id: dbStudent.student_id,
                                    name: dbStudent.name,
                                    email: dbStudent.email
                                },
                                'student',
                                dbStudent.id
                            );

                            expect(validation.isConsistent).toBe(true);
                        }

                        console.log(`✓ 学生活动数据一致 [studentCount=${studentCount}]`);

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

    test('属性 5: 综合活动数据一致性', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                // 生成随机组合的活动数据
                fc.record({
                    courseCount: fc.integer({ min: 1, max: 5 }),
                    studentCount: fc.integer({ min: 1, max: 8 }),
                    homeworkCount: fc.integer({ min: 1, max: 4 })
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
                                name: `PBT综合课程${i + 1}`,
                                semester: '2024春季',
                                course_type: i % 2 === 0 ? '必修' : '选修',
                                status: 'PUBLISHED'
                            })),
                            students: Array.from({ length: studentCount }, (_, i) => ({
                                student_id: `PBTC${String(i + 1).padStart(4, '0')}`,
                                name: `PBT综合学生${i + 1}`
                            })),
                            homework: Array.from({ length: homeworkCount }, (_, i) => ({
                                title: `PBT综合作业${i + 1}`,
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

                        // 验证课程数据一致性
                        const dbCourses = await localTestDataManager.getTestData('course', {});
                        expect(dbCourses.length).toBe(courseCount);

                        // 验证学生数据一致性
                        const dbStudents = await localTestDataManager.getTestData('student', {});
                        expect(dbStudents.length).toBe(studentCount);

                        // 验证作业数据一致性
                        const dbHomework = await localTestDataManager.getTestData('homework', {});
                        expect(dbHomework.length).toBe(homeworkCount);

                        // 随机验证几条记录的详细数据一致性
                        if (dbCourses.length > 0) {
                            const courseValidation = await localValidator.validateRecord(
                                { name: dbCourses[0].name },
                                'course',
                                dbCourses[0].id
                            );
                            expect(courseValidation.isConsistent).toBe(true);
                        }

                        if (dbStudents.length > 0) {
                            const studentValidation = await localValidator.validateRecord(
                                { student_id: dbStudents[0].student_id },
                                'student',
                                dbStudents[0].id
                            );
                            expect(studentValidation.isConsistent).toBe(true);
                        }

                        if (dbHomework.length > 0) {
                            const homeworkValidation = await localValidator.validateRecord(
                                { title: dbHomework[0].title },
                                'homework',
                                dbHomework[0].id
                            );
                            expect(homeworkValidation.isConsistent).toBe(true);
                        }

                        console.log(`✓ 综合活动数据一致 [courses=${courseCount}, students=${studentCount}, homework=${homeworkCount}]`);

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
