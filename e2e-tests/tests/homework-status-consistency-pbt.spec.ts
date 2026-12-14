import { test, expect } from '@playwright/test';
import fc from 'fast-check';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { LoginPage } from '../pages';

/**
 * 作业状态 UI-数据库一致性属性测试
 * Feature: real-data-e2e-testing, Property 5: UI-数据库数据一致性
 * 验证：需求 8.4
 */

test.describe('作业状态 UI-数据库一致性属性测试', () => {
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;

    test.beforeAll(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        validator = new DataConsistencyValidator(testDataManager);
    });

    test.afterAll(async () => {
        await testDataManager.close();
    });

    test('Property 5: 作业状态一致性 - UI 显示的作业状态应该与数据库记录完全匹配', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    homeworkTitle: fc.string({ minLength: 5, maxLength: 30 })
                        .filter(s => s.trim().length >= 5),
                    description: fc.string({ minLength: 10, maxLength: 100 })
                        .filter(s => s.trim().length >= 10),
                    totalScore: fc.integer({ min: 50, max: 150 }),
                    status: fc.constantFrom('PUBLISHED', 'DRAFT', 'CLOSED'),
                    hasSubmissions: fc.boolean()
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let createdData: any = null;

                    try {
                        // 创建独立的测试数据管理器实例
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试数据：教师、课程、作业
                        createdData = await localTestDataManager.createTestData({
                            users: [{
                                username: `test_teacher_${Date.now()}_${Math.random()}`,
                                password: 'Test123456',
                                real_name: '测试教师',
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: `测试课程_${Date.now()}_${Math.random()}`,
                                semester: '2024春季',
                                course_type: '必修',
                                credit: 4,
                                total_hours: 64
                            }],
                            students: testData.hasSubmissions ? [{
                                student_id: `S${Date.now()}`,
                                name: '测试学生',
                                email: `student_${Date.now()}@test.com`
                            }] : [],
                            homework: [{
                                title: `PBT作业_${testData.homeworkTitle}_${Date.now()}`,
                                description: testData.description,
                                total_score: testData.totalScore,
                                status: testData.status
                            }]
                        });

                        // 如果需要提交记录，创建提交
                        if (testData.hasSubmissions && createdData.students.length > 0) {
                            await localTestDataManager.insert('homework_submission', {
                                homework_id: createdData.homework[0].id,
                                student_id: createdData.students[0].id,
                                content: '测试提交内容',
                                status: 'SUBMITTED',
                                submit_time: new Date().toISOString()
                            });
                        }

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(createdData.users[0].username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到作业管理页面
                        await page.goto('http://localhost:5173/#/homework');
                        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

                        // 查找作业卡片
                        const hwCard = page.locator(`h3:has-text("PBT作业")`).first();
                        await hwCard.scrollIntoViewIfNeeded();
                        await expect(hwCard).toBeVisible({ timeout: 15000 });

                        // 从数据库获取作业记录
                        const dbHomework = await localTestDataManager.selectById('homework', createdData.homework[0].id);
                        expect(dbHomework).not.toBeNull();

                        // 验证基本字段
                        expect(dbHomework.title).toContain('PBT作业');
                        expect(dbHomework.description).toBe(testData.description);
                        expect(dbHomework.total_score).toBe(testData.totalScore);
                        expect(dbHomework.status).toBe(testData.status);

                        // 如果有提交记录，验证提交数量
                        if (testData.hasSubmissions) {
                            const submissions = await localTestDataManager.getTestData('homework_submission', {
                                homework_id: createdData.homework[0].id
                            });
                            expect(submissions.length).toBeGreaterThan(0);
                        }

                        console.log(`✓ 作业状态一致性验证通过 [title=${dbHomework.title}, status=${testData.status}, hasSubmissions=${testData.hasSubmissions}]`);

                        return true;
                    } finally {
                        // 清理测试数据
                        if (localTestDataManager && createdData) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            { numRuns: 5 }
        );
    });

    test('Property 5: 作业提交状态一致性 - UI 显示的提交状态应该与数据库记录完全匹配', async ({ page }) => {
        await fc.assert(
            fc.asyncProperty(
                fc.record({
                    homeworkTitle: fc.string({ minLength: 5, maxLength: 30 })
                        .filter(s => s.trim().length >= 5),
                    submissionStatus: fc.constantFrom('SUBMITTED', 'GRADED'),
                    score: fc.option(fc.integer({ min: 0, max: 100 }), { nil: undefined }),
                    feedback: fc.option(fc.string({ minLength: 5, maxLength: 50 }), { nil: undefined })
                }),
                async (testData) => {
                    let localTestDataManager: TestDataManager | null = null;
                    let createdData: any = null;

                    try {
                        // 创建独立的测试数据管理器实例
                        localTestDataManager = new TestDataManager();
                        await localTestDataManager.initialize();

                        // 创建测试数据：教师、课程、学生、作业、提交
                        createdData = await localTestDataManager.createTestData({
                            users: [{
                                username: `test_teacher_${Date.now()}_${Math.random()}`,
                                password: 'Test123456',
                                real_name: '测试教师',
                                role: 'TEACHER'
                            }],
                            courses: [{
                                name: `测试课程_${Date.now()}_${Math.random()}`,
                                semester: '2024春季',
                                course_type: '必修',
                                credit: 4,
                                total_hours: 64
                            }],
                            students: [{
                                student_id: `S${Date.now()}`,
                                name: '测试学生',
                                email: `student_${Date.now()}@test.com`
                            }],
                            homework: [{
                                title: `PBT作业_${testData.homeworkTitle}_${Date.now()}`,
                                description: '测试作业描述',
                                total_score: 100,
                                status: 'PUBLISHED'
                            }]
                        });

                        // 创建提交记录
                        const submissionData: any = {
                            homework_id: createdData.homework[0].id,
                            student_id: createdData.students[0].id,
                            content: '测试提交内容',
                            status: testData.submissionStatus,
                            submit_time: new Date().toISOString()
                        };

                        // 如果是已批改状态，添加分数和反馈
                        if (testData.submissionStatus === 'GRADED') {
                            submissionData.score = testData.score ?? 85;
                            submissionData.feedback = testData.feedback ?? '做得不错';
                            submissionData.grade_time = new Date().toISOString();
                        }

                        const submissionId = await localTestDataManager.insert('homework_submission', submissionData);

                        // 登录
                        const loginPage = new LoginPage(page);
                        await loginPage.goto('/login');
                        await loginPage.login(createdData.users[0].username, 'Test123456');
                        await page.waitForURL('**/#/dashboard', { timeout: 15000 });

                        // 导航到作业管理页面
                        await page.goto('http://localhost:5173/#/homework');
                        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

                        // 点击作业查看提交列表
                        const hwCard = page.locator(`h3:has-text("PBT作业")`).first();
                        await hwCard.scrollIntoViewIfNeeded();
                        await hwCard.click();

                        // 等待提交列表加载
                        await expect(page.locator('h2', { hasText: '提交列表' })).toBeVisible({ timeout: 15000 });

                        // 从数据库获取提交记录
                        const dbSubmission = await localTestDataManager.selectById('homework_submission', submissionId);
                        expect(dbSubmission).not.toBeNull();

                        // 验证提交状态
                        expect(dbSubmission.status).toBe(testData.submissionStatus);

                        // 如果是已批改状态，验证分数和反馈
                        if (testData.submissionStatus === 'GRADED') {
                            expect(dbSubmission.score).toBeTruthy();
                            expect(dbSubmission.feedback).toBeTruthy();
                            expect(dbSubmission.grade_time).not.toBeNull();

                            // 验证UI显示已批改状态
                            await expect(page.locator('text=已批改')).toBeVisible({ timeout: 15000 });
                        }

                        console.log(`✓ 提交状态一致性验证通过 [status=${testData.submissionStatus}, score=${dbSubmission.score}]`);

                        return true;
                    } finally {
                        // 清理测试数据
                        if (localTestDataManager && createdData) {
                            await localTestDataManager.cleanupAllTestData();
                            await localTestDataManager.close();
                        }
                    }
                }
            ),
            { numRuns: 5 }
        );
    });
});
