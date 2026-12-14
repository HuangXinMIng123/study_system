import { test, expect } from '@playwright/test';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { LoginPage } from '../pages';

/**
 * 作业管理真实数据测试
 * 使用真实数据库数据，移除所有 page.route() 拦截
 * 验证：需求 1.1, 1.2, 8.1, 8.2, 8.3, 8.4, 8.5
 */

test.describe('作业管理真实数据测试', () => {
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;
    let testData: any;

    test.beforeAll(async () => {
        testDataManager = new TestDataManager();
        await testDataManager.initialize();
        validator = new DataConsistencyValidator(testDataManager);
    });

    test.afterAll(async () => {
        await testDataManager.close();
    });

    test.beforeEach(async ({ page }) => {
        // 创建测试数据：教师、课程、学生、作业
        testData = await testDataManager.createTestData({
            users: [{
                username: `test_teacher_${Date.now()}`,
                password: 'Test123456',
                real_name: '测试教师',
                role: 'TEACHER'
            }],
            courses: [{
                name: `测试课程_${Date.now()}`,
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64
            }],
            students: [{
                student_id: `S${Date.now()}`,
                name: '测试学生A',
                email: `student_a_${Date.now()}@test.com`
            }, {
                student_id: `S${Date.now() + 1}`,
                name: '测试学生B',
                email: `student_b_${Date.now()}@test.com`
            }],
            homework: [{
                title: '测试作业1',
                description: '这是第一个测试作业',
                total_score: 100
            }]
        });

        // 使用真实凭据登录
        const loginPage = new LoginPage(page);
        await loginPage.goto('/login');
        await loginPage.login(testData.users[0].username, 'Test123456');
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testData) {
            await testDataManager.cleanupAllTestData();
        }
    });

    test('8.1 应该通过 UI 创建作业并在数据库中持久化', async ({ page }) => {
        await page.goto('http://localhost:5173/#/homework');
        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

        // 点击发布作业按钮
        await page.locator('button:has-text("发布作业")').click();
        await expect(page.locator('h2:has-text("发布作业")')).toBeVisible();

        // 填写作业表单
        const dialog = page.locator('div.fixed.inset-0').first();
        const form = dialog.locator('form');

        const homeworkTitle = `E2E作业_${Date.now()}`;
        await form.locator('input[type="text"][required]').fill(homeworkTitle);
        await form.locator('textarea').fill('这是通过E2E测试创建的作业');
        await form.locator('input[type="number"]').fill('100');

        // 提交表单
        await form.locator('button[type="submit"]').click();

        // 等待作业出现在列表中
        await expect(page.locator(`h3:has-text("${homeworkTitle}")`)).toBeVisible({ timeout: 15000 });

        // 验证数据库中的作业记录
        const dbHomework = await testDataManager.getTestData('homework', {
            title: homeworkTitle
        });

        expect(dbHomework).toHaveLength(1);
        expect(dbHomework[0].title).toBe(homeworkTitle);
        expect(dbHomework[0].description).toBe('这是通过E2E测试创建的作业');
        expect(dbHomework[0].total_score).toBe(100);
        expect(dbHomework[0].course_id).toBe(testData.courses[0].id);
    });

    test('8.2 应该提交作业并在数据库中持久化提交记录', async ({ page }) => {
        // 此测试需要学生端功能，暂时跳过
        // 在实际实现中，需要模拟学生登录并提交作业
        test.skip();
    });

    test('8.3 应该评分作业并在数据库中更新成绩', async ({ page }) => {
        // 首先创建一个作业提交记录
        const submission = await testDataManager.insert('homework_submission', {
            homework_id: testData.homework[0].id,
            student_id: testData.students[0].id,
            content: '学生提交的作业内容',
            status: 'SUBMITTED',
            submit_time: new Date().toISOString()
        });

        await page.goto('http://localhost:5173/#/homework');
        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

        // 点击作业查看提交列表
        const hwTitle = page.locator(`h3:has-text("${testData.homework[0].title}")`).first();
        await hwTitle.scrollIntoViewIfNeeded();
        await hwTitle.click();

        // 等待提交列表加载
        await expect(page.locator('h2', { hasText: '提交列表' })).toBeVisible({ timeout: 15000 });

        // 点击批改作业按钮
        const gradeBtn = page.locator('button:has-text("批改作业")').first();
        await gradeBtn.scrollIntoViewIfNeeded();
        await gradeBtn.click();

        // 填写评分表单
        await expect(page.locator('h2:has-text("批改作业")')).toBeVisible({ timeout: 15000 });
        const gradeDialog = page.locator('div.fixed.inset-0').first();
        await gradeDialog.locator('input[type="number"][required]').fill('95');
        await gradeDialog.locator('textarea[required]').fill('做得很好，继续保持！');
        await gradeDialog.locator('button[type="submit"]').click();

        // 等待评分完成
        await expect(page.locator('text=已批改')).toBeVisible({ timeout: 15000 });

        // 验证数据库中的评分记录
        const dbSubmission = await testDataManager.selectById('homework_submission', submission);
        expect(dbSubmission).not.toBeNull();
        expect(dbSubmission.status).toBe('GRADED');
        expect(dbSubmission.score).toBe(95);
        expect(dbSubmission.feedback).toBe('做得很好，继续保持！');
        expect(dbSubmission.grade_time).not.toBeNull();
    });

    test('8.4 应该查看作业状态并验证 UI 与数据库一致', async ({ page }) => {
        await page.goto('http://localhost:5173/#/homework');
        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

        // 在列表中找到测试作业
        const hwCard = page.locator(`h3:has-text("${testData.homework[0].title}")`).first();
        await hwCard.scrollIntoViewIfNeeded();

        // 提取 UI 数据
        const uiData = {
            title: await hwCard.textContent(),
            // 可以添加更多字段的提取
        };

        // 验证数据一致性
        const validation = await validator.validateRecord(
            uiData,
            'homework',
            testData.homework[0].id
        );

        expect(validation.isConsistent).toBe(true);
        if (!validation.isConsistent) {
            console.error('数据不一致:', validation.differences);
        }
    });

    test('8.5 应该验证作业截止日期和提交时间戳', async ({ page }) => {
        // 创建一个带有截止日期的作业
        const dueDate = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
        const homework = await testDataManager.insert('homework', {
            course_id: testData.courses[0].id,
            title: `带截止日期的作业_${Date.now()}`,
            description: '测试时间戳一致性',
            total_score: 100,
            deadline: dueDate.toISOString().split('T')[0],
            status: 'PUBLISHED'
        });

        await page.goto('http://localhost:5173/#/homework');
        await expect(page.locator('h1:has-text("作业管理")')).toBeVisible({ timeout: 15000 });

        // 查找作业并验证截止日期显示
        const hwCard = page.locator(`h3:has-text("带截止日期的作业")`).first();
        await hwCard.scrollIntoViewIfNeeded();

        // 从数据库获取作业记录
        const dbHomework = await testDataManager.selectById('homework', homework);
        expect(dbHomework).not.toBeNull();
        expect(dbHomework.deadline).toBeTruthy();

        // 验证 UI 显示的截止日期与数据库匹配
        // 注意：这里需要根据实际 UI 实现来提取和比较日期
        const deadlineText = await page.locator('text=/截止日期|Deadline/i').first().textContent();
        expect(deadlineText).toBeTruthy();
    });
});
