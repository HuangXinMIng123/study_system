import { test, expect } from '@playwright/test';
import { LoginPage, StudentsPage } from '../pages';
import { TestDataManager } from '../helpers/test-data-manager';
import { DataConsistencyValidator } from '../helpers/data-consistency-validator';
import { PlaywrightMCPWrapper } from '../helpers/playwright-mcp-wrapper';

/**
 * 学生管理功能测试 - 使用真实数据
 * 
 * 已从模拟数据迁移到真实数据库数据：
 * - 移除了所有 page.route() 拦截
 * - 使用 TestDataManager 创建真实测试学生和课程注册
 * - 使用 DataConsistencyValidator 验证 CRUD 操作
 * 
 * 验证需求：1.1, 1.2, 7.1, 7.2, 7.3, 7.4, 7.5
 * 属性：4 (CRUD 操作往返一致性), 5 (UI-数据库数据一致性), 6 (列表完整性)
 */

test.describe('学生管理功能测试 - 真实数据', () => {
    let testDataManager: TestDataManager;
    let validator: DataConsistencyValidator;
    let playwrightWrapper: PlaywrightMCPWrapper;
    let loginPage: LoginPage;
    let testUser: any;
    let testCourse: any;

    test.beforeEach(async ({ page }) => {
        // 初始化测试数据管理器
        testDataManager = new TestDataManager();
        await testDataManager.initialize();

        // 初始化 Playwright MCP 包装器
        playwrightWrapper = new PlaywrightMCPWrapper(page);

        // 初始化数据一致性验证器
        validator = new DataConsistencyValidator(testDataManager, playwrightWrapper);

        // 创建测试用户和课程用于登录和关联
        const testData = await testDataManager.createTestData({
            users: [{
                username: 'student_test_teacher',
                password: '$2a$10$N.zmdr9k7uOCQb376NoUnuTJ8iAt6Z5EHsM8lE9lBOsl7iAt6Z5EH', // Test123456
                real_name: '学生测试教师',
                role: 'TEACHER',
                email: 'student_teacher@test.com',
                phone: '13800138001',
                status: 'ACTIVE'
            }],
            courses: [{
                name: '测试课程',
                semester: '2024春季',
                course_type: '必修',
                credit: 4,
                total_hours: 64
            }]
        });

        testUser = testData.users[0];
        testCourse = testData.courses[0];

        // 初始化页面对象
        loginPage = new LoginPage(page);

        // 登录到系统
        await loginPage.goto('/login');
        await loginPage.login(testUser.username, 'Test123456');

        // 等待跳转到仪表板
        await page.waitForURL('**/#/dashboard', { timeout: 15000 });
    });

    test.afterEach(async () => {
        // 清理测试数据
        if (testDataManager) {
            await testDataManager.cleanupAllTestData();
            await testDataManager.close();
        }
    });


    test('9.1 should load and display student list', async ({ page }) => {
        // 创建测试学生数据
        const testData = await testDataManager.createTestData({
            students: [
                {
                    student_id: 'STU001',
                    name: '张三',
                    email: 'stu001@example.com',
                    phone: '13800000001',
                    class_name: '一班',
                    major: '数学',
                    grade: '2024'
                },
                {
                    student_id: 'STU002',
                    name: '李四',
                    email: 'stu002@example.com',
                    phone: '13800000002',
                    class_name: '二班',
                    major: '物理',
                    grade: '2024'
                }
            ]
        });

        const student1 = testData.students[0];
        const student2 = testData.students[1];

        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        // 验证表格显示
        await expect(page.locator('table')).toBeVisible();
        await expect(page.getByRole('cell', { name: student1.student_id, exact: true })).toBeVisible();
        await expect(page.getByRole('cell', { name: '张三', exact: true })).toBeVisible();
        await expect(page.getByRole('cell', { name: student2.student_id, exact: true })).toBeVisible();
        await expect(page.getByRole('cell', { name: '李四', exact: true })).toBeVisible();

        // 验证数据库中的学生数据
        const dbStudent1 = await testDataManager.selectById('student', student1.id);
        const dbStudent2 = await testDataManager.selectById('student', student2.id);

        expect(dbStudent1).toBeTruthy();
        expect(dbStudent1.name).toBe('张三');
        expect(dbStudent2).toBeTruthy();
        expect(dbStudent2.name).toBe('李四');

        console.log(`✓ 学生列表显示正确，与数据库一致`);
    });


    test('9.3 should batch import students and all appear in list', async ({ page }) => {
        // 创建初始学生
        const initialData = await testDataManager.createTestData({
            students: [{
                student_id: 'STU001',
                name: '张三',
                class_name: '一班',
                major: '数学',
                grade: '2024'
            }]
        });

        // 通过 API 批量导入学生（模拟 UI 操作）
        const batchResult = await page.evaluate(async () => {
            const res = await fetch('http://localhost:8081/api/students/batch', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${localStorage.getItem('token')}`
                },
                body: JSON.stringify([
                    { studentId: 'STU101', name: '批量学生1', className: '三班', major: '化学', grade: '2024' },
                    { studentId: 'STU102', name: '批量学生2', className: '三班', major: '化学', grade: '2024' }
                ])
            });
            const json = await res.json();
            return { ok: res.ok, status: res.status, data: json.data };
        });

        expect(batchResult.ok).toBe(true);

        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        // 验证批量导入的学生显示在列表中
        await expect(page.getByRole('cell', { name: 'STU101', exact: true })).toBeVisible({ timeout: 15000 });
        await expect(page.getByRole('cell', { name: '批量学生1', exact: true })).toBeVisible();
        await expect(page.getByRole('cell', { name: 'STU102', exact: true })).toBeVisible();
        await expect(page.getByRole('cell', { name: '批量学生2', exact: true })).toBeVisible();

        // 验证数据库中的学生数据
        const allStudents = await testDataManager.getTestData('student');
        expect(allStudents.length).toBeGreaterThanOrEqual(3); // 至少有3个学生

        console.log(`✓ 批量导入学生成功并持久化到数据库`);
    });


    test('9.2 should add a new student and appear in list', async ({ page }) => {
        // 创建初始学生
        const initialData = await testDataManager.createTestData({
            students: [{
                student_id: 'STU001',
                name: '张三',
                class_name: '一班',
                major: '数学',
                grade: '2024'
            }]
        });

        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        // 打开添加学生对话框
        await page.locator('button:has-text("添加学生")').click();
        await expect(page.locator('h2:has-text("添加学生")')).toBeVisible();

        const form = page.locator('form').first();
        const requiredInputs = form.locator('input[required]');

        // 填写学生信息
        await requiredInputs.nth(0).fill('STU999');
        await requiredInputs.nth(1).fill('新同学');

        // 提交表单
        await form.locator('button[type="submit"]').click();

        // 验证新学生出现在列表中
        await expect(page.getByRole('cell', { name: 'STU999', exact: true })).toBeVisible({ timeout: 15000 });
        await expect(page.getByRole('cell', { name: '新同学', exact: true })).toBeVisible();

        // 验证数据库中的学生数据
        const allStudents = await testDataManager.getTestData('student');
        const newStudent = allStudents.find(s => s.name === '新同学');

        expect(newStudent).toBeTruthy();
        expect(newStudent.student_id).toContain('STU999');

        console.log(`✓ 学生添加成功并持久化到数据库: ID=${newStudent.id}`);
    });


    test('9.4 should edit a student name and reflect in list', async ({ page }) => {
        // 创建测试学生
        const testData = await testDataManager.createTestData({
            students: [{
                student_id: 'STU001',
                name: '张三',
                class_name: '一班',
                major: '数学',
                grade: '2024'
            }]
        });

        const testStudent = testData.students[0];

        const studentsPage = new StudentsPage(page);
        await studentsPage.goto('/students');
        await studentsPage.waitForLoad();

        // 点击编辑按钮
        await page.locator(`tr:has(td:has-text("${testStudent.student_id}")) button:has-text("编辑")`).click();
        await expect(page.locator('h2:has-text("编辑学生")')).toBeVisible();

        const form = page.locator('form').first();
        const nameInput = form.locator('input[required]').nth(1);
        await nameInput.fill('张三(已修改)');

        // 提交表单
        await form.locator('button[type="submit"]').click();

        // 验证更新后的学生名称显示在列表中
        await expect(page.getByRole('cell', { name: '张三(已修改)', exact: true })).toBeVisible({ timeout: 15000 });

        // 验证数据库中的学生已更新
        const dbStudent = await testDataManager.selectById('student', testStudent.id);
        expect(dbStudent).toBeTruthy();
        expect(dbStudent.name).toBe('张三(已修改)');

        console.log(`✓ 学生更新成功并在数据库中持久化: ID=${testStudent.id}`);
    });
});
